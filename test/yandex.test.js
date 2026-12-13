import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  authorizeYandexPlayer,
  buyYandexProduct,
  cancelYandexCloudSavePreparation,
  flushYandexCloudSave,
  getYandexEloLeaderboard,
  initYandex,
  initYandexMultiplayerSessions,
  commitYandexMultiplayerEvent,
  pushYandexMultiplayerSession,
  readYandexSessionTimeline,
  isYandexCloudSaveEnabled,
  ownsYandexProduct,
  prepareYandexCloudSave,
  setYandexGameplay,
  showYandexRewardedVideo,
  submitYandexElo,
  YANDEX_ELO_LEADERBOARD,
  yandexLoadingReady,
} from '../public/yandex.js';

test('Yandex Games initializes once and receives loading/gameplay lifecycle calls', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const events = [];
  let rewardedCallbacks;
  let purchaseList = [{ productID: 'season-pass' }];
  let playerAuthorized = false;
  let leaderboardScore = null;
  let cloudData = {};
  const cloudWrites = [];
  const submittedScores = [];
  const multiplayerCommits = [];
  const multiplayerPublishes = [];
  let multiplayerInitOptions = null;
  let multiplayerSessions = [{ id: 'opponent-session', timeline: [] }];
  let playerGate = null;
  const sdk = {
    getPlayer: async () => {
      if (playerGate) await playerGate;
      return {
        isAuthorized: () => playerAuthorized,
        getData: async (keys) => Object.fromEntries(keys.filter((key) => Object.hasOwn(cloudData, key)).map((key) => [key, cloudData[key]])),
        setData: async (data, flush) => {
          cloudWrites.push({ data, flush });
          cloudData = { ...cloudData, ...data };
        },
      };
    },
    auth: {
      openAuthDialog: async () => {
        playerAuthorized = true;
      },
    },
    isAvailableMethod: async (method) => method === 'leaderboards.setScore',
    leaderboards: {
      getEntries: async (name, options) => {
        assert.equal(name, YANDEX_ELO_LEADERBOARD);
        assert.deepEqual(options, { quantityTop: 10 });
        return { userRank: 2, entries: [{ rank: 1, score: 900, player: { publicName: 'Top player' } }] };
      },
      getPlayerEntry: async () => {
        if (leaderboardScore === null) throw new Error('no existing score');
        return { score: leaderboardScore };
      },
      setScore: async (name, score) => {
        submittedScores.push([name, score]);
        leaderboardScore = score;
      },
    },
    multiplayer: {
      sessions: {
        init: async (options) => {
          multiplayerInitOptions = options;
          return multiplayerSessions;
        },
        commit: (payload) => multiplayerCommits.push(payload),
        push: async (meta) => multiplayerPublishes.push(meta),
      },
    },
    adv: {
      showRewardedVideo: ({ callbacks }) => {
        rewardedCallbacks = callbacks;
      },
    },
    getPayments: async () => ({
      getCatalog: async () => [{ id: 'season-pass' }],
      purchase: async () => {},
      getPurchases: async () => purchaseList,
    }),
    features: {
      LoadingAPI: { ready: () => events.push('loading-ready') },
      GameplayAPI: {
        start: () => events.push('gameplay-start'),
        stop: () => events.push('gameplay-stop'),
      },
    },
  };
  let initCount = 0;
  globalThis.window = {
    YaGames: {
      init: async () => {
        initCount++;
        return sdk;
      },
    },
  };

  try {
    assert.equal(await initYandex(), sdk);
    yandexLoadingReady();
    setYandexGameplay(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    setYandexGameplay(false);
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(initCount, 1);
    assert.equal(globalThis.window.ysdk, sdk);
    assert.deepEqual(events, ['loading-ready', 'gameplay-start', 'gameplay-stop']);
    const multiplayer = await initYandexMultiplayerSessions(650);
    assert.equal(multiplayer.ok, true);
    assert.equal(multiplayer.opponents[0].id, 'opponent-session');
    assert.deepEqual(readYandexSessionTimeline({ timeline: [
      { time: 1250, payload: { kind: 'play', at: 9 } },
      { time: 1500, payload: 'unsupported string event' },
      { payload: { kind: 'legacy', at: 22 } },
    ] }), [
      { kind: 'play', at: 1250 },
      { kind: 'legacy', at: 22 },
    ]);
    assert.deepEqual(readYandexSessionTimeline({ timeline: null }), []);
    assert.deepEqual(multiplayerInitOptions, {
      count: 1,
      isEventBased: false,
      maxOpponentTurnTime: 30000,
      meta: { meta1: { min: 150, max: 1150 } },
    });
    const tx = { kind: 'play', card: 'pawn' };
    assert.equal(commitYandexMultiplayerEvent(tx), true);
    assert.deepEqual(multiplayerCommits, [tx]);
    assert.equal(await pushYandexMultiplayerSession(720, 8), true);
    assert.deepEqual(multiplayerPublishes, [{ meta1: 720, meta2: 8 }]);
    multiplayerSessions = [];
    const noOpponents = await initYandexMultiplayerSessions(650);
    assert.equal(noOpponents.ok, true);
    assert.deepEqual(noOpponents.opponents, [], 'an empty result stays empty instead of creating a local-AI match');

    let rewardCount = 0;
    const adResult = showYandexRewardedVideo(() => rewardCount++);
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(rewardCount, 0, 'no reward before the SDK confirms completion');
    rewardedCallbacks.onRewarded();
    rewardedCallbacks.onRewarded();
    rewardedCallbacks.onClose();
    assert.deepEqual(await adResult, { available: true, rewarded: true });
    assert.equal(rewardCount, 1, 'duplicate reward callbacks are ignored');

    assert.deepEqual(await buyYandexProduct('season-pass'), { ok: true });
    assert.equal(await ownsYandexProduct('season-pass'), true);
    assert.deepEqual(await buyYandexProduct('missing'), { ok: false, reason: 'product-not-found' });
    purchaseList = [];
    assert.deepEqual(await buyYandexProduct('season-pass'), { ok: false, reason: 'unconfirmed' });
    assert.equal(await ownsYandexProduct('season-pass'), false);

    assert.deepEqual(await getYandexEloLeaderboard(), {
      ok: true,
      entries: [{ rank: 1, score: 900, player: { publicName: 'Top player' } }],
      userRank: 2,
    });
    assert.deepEqual(await submitYandexElo(650), { ok: false, reason: 'unauthorized' });
    assert.equal(await authorizeYandexPlayer(), true);
    assert.deepEqual(await submitYandexElo(650), { ok: true, score: 650, improved: true });
    assert.deepEqual(await submitYandexElo(600), { ok: true, score: 650, improved: false });
    assert.deepEqual(submittedScores, [[YANDEX_ELO_LEADERBOARD, 650]]);

    const localValues = new Map([
      ['cr_elo_v25', '500'],
      ['cr_tokens_v28', '20'],
      ['cr_owned_v28', '["knight"]'],
      ['cr_season_pass_v1', JSON.stringify({
        xp: 50, premium: false, claims: [], adClaimAt: 0,
        quests: {
          dailyKey: '2026-01-05', dailyProgress: { 'daily-play-2': 1 }, dailyClaimed: [],
          weeklyKey: '2026-01-05', weeklyProgress: { 'weekly-win-5': 2 }, weeklyClaimed: [],
          seasonProgress: { 'season-win-30': 1 }, seasonClaimed: [],
        },
      })],
    ]);
    globalThis.window.localStorage = {
      getItem: (key) => localValues.has(key) ? localValues.get(key) : null,
      setItem: (key, value) => localValues.set(String(key), String(value)),
      removeItem: (key) => localValues.delete(String(key)),
    };
    globalThis.window.addEventListener = () => {};
    cloudData = {
      slashmate_cloud_save_v1: {
        version: 1,
        updatedAt: 100,
        values: {
          cr_elo_v25: '650',
          cr_tokens_v28: '12',
          cr_owned_v28: '["pawn"]',
          cr_season_pass_v1: JSON.stringify({
            xp: 100, premium: true, claims: ['f1'], adClaimAt: 0,
            quests: {
              dailyKey: '2026-01-05', dailyProgress: { 'daily-win-1': 1 }, dailyClaimed: ['daily-win-1'],
              weeklyKey: '2026-01-05', weeklyProgress: { 'weekly-play-10': 3 }, weeklyClaimed: [],
              seasonProgress: { 'season-play-80': 4 }, seasonClaimed: ['season-win-30'],
            },
          }),
        },
      },
    };
    assert.deepEqual(await prepareYandexCloudSave(), { ok: true, enabled: true, restored: true });
    assert.equal(isYandexCloudSaveEnabled(), true);
    assert.equal(localValues.get('cr_elo_v25'), '650');
    assert.equal(localValues.get('cr_tokens_v28'), '20');
    assert.deepEqual(JSON.parse(localValues.get('cr_owned_v28')), ['pawn', 'knight']);
    assert.deepEqual(JSON.parse(localValues.get('cr_season_pass_v1')), {
      xp: 100, premium: true, claims: ['f1'], adClaimAt: 0,
      quests: {
        dailyKey: '2026-01-05',
        dailyProgress: { 'daily-play-2': 1, 'daily-win-1': 1 },
        dailyClaimed: ['daily-win-1'],
        weeklyKey: '2026-01-05',
        weeklyProgress: { 'weekly-win-5': 2, 'weekly-play-10': 3 },
        weeklyClaimed: [],
        seasonProgress: { 'season-win-30': 1, 'season-play-80': 4 },
        seasonClaimed: ['season-win-30'],
      },
    });
    localValues.set('cr_tokens_v28', '25');
    assert.equal(await flushYandexCloudSave(true), true);
    assert.equal(cloudData.slashmate_cloud_save_v1.values.cr_tokens_v28, '25');
    assert.equal(cloudWrites.at(-1).flush, true);

    localValues.set('cr_tokens_v28', '42');
    cloudData.slashmate_cloud_save_v1.values.cr_tokens_v28 = '999';
    let releasePlayer;
    playerGate = new Promise((resolve) => { releasePlayer = resolve; });
    const pendingRestore = prepareYandexCloudSave();
    await new Promise((resolve) => setTimeout(resolve, 0));
    cancelYandexCloudSavePreparation();
    releasePlayer();
    assert.deepEqual(await pendingRestore, { ok: false, enabled: false, reason: 'cancelled' });
    assert.equal(localValues.get('cr_tokens_v28'), '42', 'a timed-out cloud read cannot overwrite the local game after startup');
    playerGate = null;
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else delete globalThis.window;
  }
});
