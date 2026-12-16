let sdkPromise = null;
let gameplayActive = false;
let loadingSignalSent = false;

export const YANDEX_ELO_LEADERBOARD = 'slashmateelo';
const CLOUD_SAVE_KEY = 'slashmate_cloud_save_v1';
const CLOUD_LOCAL_UPDATED_KEY = 'cr_cloud_save_updated_v1';
const CLOUD_SAVE_KEYS = [
  'cr_settings_v38', 'cr_mute', 'cr_mode_v43', 'cr_deck_v22', 'cr_wins_v22', 'cr_elo_v25',
  'cr_owned_v28', 'cr_tokens_v28', 'cr_eloclaim_v28', 'cr_crystals_v1', 'cr_season_pass_v1',
  'cr_airoster_v42', 'cr_mastery_v50', 'cr_recipes_v43', 'cr_beaten_v38', 'cr_achievements_v1',
];
const CLOUD_SAVE_KEY_SET = new Set(CLOUD_SAVE_KEYS);
let cloudPlayer = null;
let cloudSaveEnabled = false;
let cloudPreparationGeneration = 0;
let cloudSaveDirty = false;
let cloudSaveTimer = null;
let cloudSaveWrite = Promise.resolve(true);
let cloudStorageHooksInstalled = false;
let cloudLifecycleHooksInstalled = false;

export function initYandex() {
  if (sdkPromise) return sdkPromise;
  if (typeof window === 'undefined' || typeof window.YaGames?.init !== 'function') return Promise.resolve(null);

  sdkPromise = window.YaGames.init()
    .then((sdk) => {
      window.ysdk = sdk;
      if (gameplayActive) sdk.features?.GameplayAPI?.start?.();
      return sdk;
    })
    .catch((error) => {
      console.warn('Yandex Games SDK initialization failed', error);
      sdkPromise = null;
      return null;
    });
  return sdkPromise;
}

export function readYandexSessionTimeline(session) {
  if (!Array.isArray(session?.timeline)) return [];
  return session.timeline
    .map((event) => {
      const payload = event?.payload;
      if (!payload || typeof payload !== 'object') return null;
      return { ...payload, at: Number.isFinite(event.time) ? event.time : payload.at };
    })
    .filter(Boolean);
}

export async function initYandexMultiplayerSessions(elo = 400) {
  const sdk = await initYandex();
  const sessions = sdk?.multiplayer?.sessions;
  if (typeof sessions?.init !== 'function' || typeof sessions?.commit !== 'function' || typeof sessions?.push !== 'function')
    return { ok: false, reason: 'unavailable' };
  const rating = Math.max(0, Math.floor(Number(elo) || 0));
  try {
    const opponents = await sessions.init({
      count: 1,
      isEventBased: false,
      maxOpponentTurnTime: 30000,
      meta: { meta1: { min: Math.max(0, rating - 500), max: rating + 500 } },
    });
    return { ok: true, opponents: Array.isArray(opponents) ? opponents : [] };
  } catch (error) {
    console.warn('Yandex multiplayer sessions initialization failed', error);
    return { ok: false, reason: 'init-failed' };
  }
}

export function commitYandexMultiplayerEvent(payload) {
  if (typeof window === 'undefined') return false;
  const commit = window.ysdk?.multiplayer?.sessions?.commit;
  if (typeof commit !== 'function') return false;
  try {
    const result = commit.call(window.ysdk.multiplayer.sessions, payload);
    if (result && typeof result.catch === 'function') result.catch((error) => console.warn('Yandex multiplayer event commit failed', error));
    return true;
  } catch (error) {
    console.warn('Yandex multiplayer event commit failed', error);
    return false;
  }
}

export async function pushYandexMultiplayerSession(elo, wins) {
  if (typeof window === 'undefined') return false;
  const sessions = window.ysdk?.multiplayer?.sessions;
  if (typeof sessions?.push !== 'function') return false;
  try {
    await sessions.push({ meta1: Math.max(0, Math.floor(Number(elo) || 0)), meta2: Math.max(0, Math.floor(Number(wins) || 0)) });
    return true;
  } catch (error) {
    console.warn('Yandex multiplayer session publish failed', error);
    return false;
  }
}

export async function getYandexEloLeaderboard() {
  const sdk = await initYandex();
  const leaderboards = sdk?.leaderboards;
  if (!leaderboards?.getEntries) return { ok: false, reason: 'unavailable' };
  try {
    const result = await leaderboards.getEntries(YANDEX_ELO_LEADERBOARD, { quantityTop: 10 });
    return {
      ok: true,
      entries: Array.isArray(result?.entries) ? result.entries : [],
      userRank: Number.isFinite(result?.userRank) ? result.userRank : 0,
    };
  } catch (error) {
    console.warn('Yandex ELO leaderboard load failed', error);
    return { ok: false, reason: 'load-failed' };
  }
}

export async function authorizeYandexPlayer() {
  const sdk = await initYandex();
  if (!sdk?.getPlayer) return false;
  try {
    let player = await sdk.getPlayer();
    if (player.isAuthorized?.()) return true;
    if (!sdk.auth?.openAuthDialog) return false;
    await sdk.auth.openAuthDialog();
    player = await sdk.getPlayer();
    return Boolean(player.isAuthorized?.());
  } catch (error) {
    console.warn('Yandex authorization failed', error);
    return false;
  }
}

export async function submitYandexElo(score) {
  const sdk = await initYandex();
  const leaderboards = sdk?.leaderboards;
  const rating = Math.floor(Number(score));
  if (!leaderboards?.setScore || !Number.isSafeInteger(rating) || rating < 0)
    return { ok: false, reason: 'unavailable' };
  try {
    const player = await sdk.getPlayer?.();
    if (!player?.isAuthorized?.()) return { ok: false, reason: 'unauthorized' };
    if (sdk.isAvailableMethod && !(await sdk.isAvailableMethod('leaderboards.setScore')))
      return { ok: false, reason: 'unavailable' };
    let previous = -1;
    try {
      const entry = await leaderboards.getPlayerEntry?.(YANDEX_ELO_LEADERBOARD);
      if (Number.isFinite(entry?.score)) previous = entry.score;
    } catch {
      // A new player has no entry yet; setScore will create the first one.
    }
    if (previous >= rating) return { ok: true, score: previous, improved: false };
    await leaderboards.setScore(YANDEX_ELO_LEADERBOARD, rating);
    return { ok: true, score: rating, improved: true };
  } catch (error) {
    console.warn('Yandex ELO leaderboard submission failed', error);
    return { ok: false, reason: 'submit-failed' };
  }
}

function localStorageRef() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function readLocalCloudValues() {
  const storage = localStorageRef();
  if (!storage) return {};
  const values = {};
  for (const key of CLOUD_SAVE_KEYS) {
    try {
      const value = storage.getItem(key);
      if (typeof value === 'string') values[key] = value;
    } catch {}
  }
  return values;
}

function parseCloudJson(value) {
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function mergeJsonArrayValues(localValue, cloudValue) {
  const local = parseCloudJson(localValue);
  const cloud = parseCloudJson(cloudValue);
  if (!Array.isArray(local) && !Array.isArray(cloud)) return localValue ?? cloudValue;
  return JSON.stringify([...new Set([...(Array.isArray(cloud) ? cloud : []), ...(Array.isArray(local) ? local : [])])]);
}

function mergeQuestMap(a = {}, b = {}) {
  const merged = {};
  for (const key of new Set([...Object.keys(a || {}), ...Object.keys(b || {})]))
    merged[key] = Math.max(Number(a?.[key]) || 0, Number(b?.[key]) || 0);
  return merged;
}

function mergeQuestPeriod(local, cloud, periodKey, progressKey, claimedKey) {
  const localPeriod = typeof local?.[periodKey] === 'string' ? local[periodKey] : '';
  const cloudPeriod = typeof cloud?.[periodKey] === 'string' ? cloud[periodKey] : '';
  const selected = localPeriod >= cloudPeriod ? local : cloud;
  const samePeriod = localPeriod && localPeriod === cloudPeriod;
  return {
    [periodKey]: selected?.[periodKey] || '',
    [progressKey]: samePeriod
      ? mergeQuestMap(local?.[progressKey], cloud?.[progressKey])
      : { ...(selected?.[progressKey] || {}) },
    [claimedKey]: samePeriod
      ? [...new Set([...(local?.[claimedKey] || []), ...(cloud?.[claimedKey] || [])])]
      : [...(selected?.[claimedKey] || [])],
  };
}

function mergeLegacyCloudValues(local, cloud) {
  const merged = { ...cloud, ...local };
  const maxKeys = ['cr_wins_v22', 'cr_elo_v25', 'cr_tokens_v28', 'cr_crystals_v1', 'cr_eloclaim_v28'];
  for (const key of maxKeys) {
    if (local[key] === undefined && cloud[key] === undefined) continue;
    const a = Number.parseInt(local[key], 10);
    const b = Number.parseInt(cloud[key], 10);
    merged[key] = String(Math.max(Number.isFinite(a) ? a : 0, Number.isFinite(b) ? b : 0));
  }
  for (const key of ['cr_owned_v28', 'cr_airoster_v42', 'cr_recipes_v43', 'cr_beaten_v38']) {
    if (local[key] !== undefined || cloud[key] !== undefined)
      merged[key] = mergeJsonArrayValues(local[key], cloud[key]);
  }
  if (local.cr_achievements_v1 !== undefined || cloud.cr_achievements_v1 !== undefined) {
    const a = parseCloudJson(local.cr_achievements_v1) || {},
      b = parseCloudJson(cloud.cr_achievements_v1) || {};
    merged.cr_achievements_v1 = JSON.stringify({
      unlocked: [...new Set([...(b.unlocked || []), ...(a.unlocked || [])])],
      boxesOpened: Math.max(Number(a.boxesOpened) || 0, Number(b.boxesOpened) || 0),
      modesPlayed: [...new Set([...(b.modesPlayed || []), ...(a.modesPlayed || [])])],
      crafted: [...new Set([...(b.crafted || []), ...(a.crafted || [])])],
    });
  }
  if (local['cr_mastery_v50'] !== undefined || cloud['cr_mastery_v50'] !== undefined) {
    const a = parseCloudJson(local['cr_mastery_v50']) || {};
    const b = parseCloudJson(cloud['cr_mastery_v50']) || {};
    const dups = { ...(b.dups || {}), ...(a.dups || {}) };
    for (const key of new Set([...Object.keys(a.dups || {}), ...Object.keys(b.dups || {})]))
      dups[key] = Math.max(Number(a.dups?.[key]) || 0, Number(b.dups?.[key]) || 0);
    merged['cr_mastery_v50'] = JSON.stringify({
      dups,
      done: [...new Set([...(b.done || []), ...(a.done || [])])],
      use: [...new Set([...(b.use || []), ...(a.use || [])])],
    });
  }
  if (local['cr_season_pass_v1'] !== undefined || cloud['cr_season_pass_v1'] !== undefined) {
    const a = parseCloudJson(local['cr_season_pass_v1']) || {};
    const b = parseCloudJson(cloud['cr_season_pass_v1']) || {};
    const localQuests = a.quests && typeof a.quests === 'object' ? a.quests : {};
    const cloudQuests = b.quests && typeof b.quests === 'object' ? b.quests : {};
    const hasQuests = Object.keys(localQuests).length || Object.keys(cloudQuests).length;
    const quests = hasQuests
      ? {
          ...mergeQuestPeriod(localQuests, cloudQuests, 'dailyKey', 'dailyProgress', 'dailyClaimed'),
          ...mergeQuestPeriod(localQuests, cloudQuests, 'weeklyKey', 'weeklyProgress', 'weeklyClaimed'),
          seasonProgress: mergeQuestMap(localQuests.seasonProgress, cloudQuests.seasonProgress),
          seasonClaimed: [...new Set([...(cloudQuests.seasonClaimed || []), ...(localQuests.seasonClaimed || [])])],
        }
      : undefined;
    merged['cr_season_pass_v1'] = JSON.stringify({
      xp: Math.max(Number(a.xp) || 0, Number(b.xp) || 0),
      premium: a.premium === true || b.premium === true,
      claims: [...new Set([...(Array.isArray(b.claims) ? b.claims : []), ...(Array.isArray(a.claims) ? a.claims : [])])],
      adClaimAt: Math.max(Number(a.adClaimAt) || 0, Number(b.adClaimAt) || 0),
      ...(quests ? { quests } : {}),
    });
  }
  return merged;
}

function validCloudSnapshot(value) {
  return Boolean(
    value && typeof value === 'object' && value.version === 1 && Number.isFinite(value.updatedAt) &&
    value.values && typeof value.values === 'object' && !Array.isArray(value.values),
  );
}

function applyCloudValues(values) {
  const storage = localStorageRef();
  if (!storage) return;
  for (const key of CLOUD_SAVE_KEYS) {
    try {
      if (typeof values[key] === 'string') storage.setItem(key, values[key]);
      else storage.removeItem(key);
    } catch {}
  }
}

function setCloudLocalUpdatedAt(time) {
  const storage = localStorageRef();
  if (!storage) return;
  try {
    storage.setItem(CLOUD_LOCAL_UPDATED_KEY, String(time));
  } catch {}
}

function installCloudStorageHooks() {
  if (cloudStorageHooksInstalled) return;
  const storage = localStorageRef();
  if (!storage) return;
  for (const method of ['setItem', 'removeItem']) {
    try {
      const original = storage[method];
      if (typeof original !== 'function') continue;
      const wrapped = function (key, value) {
        const result = original.call(this, key, value);
        if (this === storage && CLOUD_SAVE_KEY_SET.has(String(key))) scheduleCloudSave();
        return result;
      };
      Object.defineProperty(storage, method, { configurable: true, writable: true, value: wrapped });
    } catch (error) {
      console.warn('Cloud save storage hook unavailable', error);
      return;
    }
  }
  cloudStorageHooksInstalled = true;
}

function installCloudLifecycleHooks() {
  if (cloudLifecycleHooksInstalled || typeof window === 'undefined') return;
  try {
    window.addEventListener('pagehide', () => void flushYandexCloudSave(true));
    if (typeof document !== 'undefined')
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') void flushYandexCloudSave(true);
      });
    cloudLifecycleHooksInstalled = true;
  } catch {}
}

function scheduleCloudSave() {
  if (!cloudSaveEnabled || !cloudPlayer) return;
  cloudSaveDirty = true;
  const storage = localStorageRef();
  let previous = 0;
  try {
    previous = Number(storage?.getItem(CLOUD_LOCAL_UPDATED_KEY)) || 0;
  } catch {}
  setCloudLocalUpdatedAt(Math.max(Date.now(), previous + 1));
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer = setTimeout(() => void flushYandexCloudSave(false), 1200);
}

async function writeCloudSnapshot(flush) {
  if (!cloudPlayer?.setData) return false;
  const storage = localStorageRef();
  const values = readLocalCloudValues();
  const remoteTime = Number(storage?.getItem(CLOUD_LOCAL_UPDATED_KEY)) || 0;
  const snapshot = { version: 1, updatedAt: Math.max(Date.now(), remoteTime), values };
  if (JSON.stringify(snapshot).length > 180_000) return false;
  try {
    await cloudPlayer.setData({ [CLOUD_SAVE_KEY]: snapshot }, Boolean(flush));
    setCloudLocalUpdatedAt(snapshot.updatedAt);
    cloudSaveDirty = false;
    return true;
  } catch (error) {
    console.warn('Yandex cloud save failed', error);
    cloudSaveDirty = true;
    return false;
  }
}

export async function flushYandexCloudSave(flush = true) {
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer = null;
  if (!cloudSaveEnabled || !cloudPlayer) return false;
  if (!cloudSaveDirty && !flush) return true;
  cloudSaveWrite = cloudSaveWrite.then(() => writeCloudSnapshot(flush));
  return cloudSaveWrite;
}

async function loadCloudIntoLocalStorage(player, preparationGeneration = null) {
  if (typeof player?.getData !== 'function' || typeof player?.setData !== 'function')
    return { ok: false, reason: 'storage-unavailable' };
  try {
    const result = await player.getData([CLOUD_SAVE_KEY]);
    if (preparationGeneration !== null && preparationGeneration !== cloudPreparationGeneration)
      return { ok: false, enabled: false, reason: 'cancelled' };
    const remote = validCloudSnapshot(result?.[CLOUD_SAVE_KEY]) ? result[CLOUD_SAVE_KEY] : null;
    const local = readLocalCloudValues();
    const storage = localStorageRef();
    const localTime = Number(storage?.getItem(CLOUD_LOCAL_UPDATED_KEY)) || 0;
    let values;
    if (remote && localTime > remote.updatedAt) values = local;
    else if (remote && localTime > 0) values = remote.values;
    else if (remote) values = mergeLegacyCloudValues(local, remote.values);
    else values = local;

    applyCloudValues(values);
    cloudPlayer = player;
    cloudSaveEnabled = true;
    cloudSaveDirty = false;
    installCloudStorageHooks();
    installCloudLifecycleHooks();

    if (!remote || localTime > (remote?.updatedAt || 0) || !localTime) {
      cloudSaveDirty = true;
      const saved = await writeCloudSnapshot(true);
      if (!saved) return { ok: false, reason: 'save-failed' };
    } else setCloudLocalUpdatedAt(remote.updatedAt);
    return { ok: true, enabled: true, restored: Boolean(remote) };
  } catch (error) {
    console.warn('Yandex cloud save restore failed', error);
    return { ok: false, reason: 'load-failed' };
  }
}

export function cancelYandexCloudSavePreparation() {
  cloudPreparationGeneration++;
}

export async function prepareYandexCloudSave() {
  const generation = ++cloudPreparationGeneration;
  try {
    const sdk = await initYandex();
    if (generation !== cloudPreparationGeneration) return { ok: false, enabled: false, reason: 'cancelled' };
    if (!sdk?.getPlayer) return { ok: false, enabled: false, reason: 'unavailable' };
    const player = await sdk.getPlayer();
    if (generation !== cloudPreparationGeneration) return { ok: false, enabled: false, reason: 'cancelled' };
    if (!player?.isAuthorized?.()) return { ok: true, enabled: false, reason: 'unauthorized' };
    return await loadCloudIntoLocalStorage(player, generation);
  } catch (error) {
    console.warn('Yandex player initialization for cloud saves failed', error);
    return { ok: false, enabled: false, reason: 'load-failed' };
  }
}

export async function enableYandexCloudSave() {
  const sdk = await initYandex();
  if (!sdk?.getPlayer) return { ok: false, reason: 'unavailable' };
  try {
    let player = await sdk.getPlayer();
    if (!player?.isAuthorized?.()) {
      if (!sdk.auth?.openAuthDialog) return { ok: false, reason: 'unauthorized' };
      await sdk.auth.openAuthDialog();
      player = await sdk.getPlayer();
    }
    if (!player?.isAuthorized?.()) return { ok: false, reason: 'unauthorized' };
    return await loadCloudIntoLocalStorage(player);
  } catch (error) {
    console.warn('Yandex cloud save authorization failed', error);
    return { ok: false, reason: 'authorization-failed' };
  }
}

export function isYandexCloudSaveEnabled() {
  return cloudSaveEnabled;
}

export function yandexLoadingReady() {
  void initYandex().then((sdk) => {
    if (!sdk || loadingSignalSent) return;
    try {
      sdk.features?.LoadingAPI?.ready?.();
      loadingSignalSent = true;
    } catch (error) {
      console.warn('Yandex loading signal failed', error);
    }
  });
}

export function setYandexGameplay(active) {
  const next = Boolean(active);
  if (next === gameplayActive) return;
  gameplayActive = next;
  void initYandex().then((sdk) => {
    try {
      const gameplay = sdk?.features?.GameplayAPI;
      if (gameplayActive) gameplay?.start?.();
      else gameplay?.stop?.();
    } catch (error) {
      console.warn('Yandex gameplay signal failed', error);
    }
  });
}

export async function showYandexRewardedVideo(onRewarded) {
  const sdk = await initYandex();
  if (!sdk?.adv?.showRewardedVideo)
    return { available: false, rewarded: false };
  return new Promise((resolve) => {
    let rewarded = false,
      settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve({ available: true, rewarded });
    };
    const callbacks = {
      onRewarded: () => {
        if (rewarded) return;
        rewarded = true;
        try {
          onRewarded?.();
        } catch (error) {
          console.warn("Rewarded-video callback failed", error);
        }
      },
      onClose: finish,
      onError: (error) => {
        console.warn("Yandex rewarded video failed", error);
        finish();
      },
    };
    try {
      const result = sdk.adv.showRewardedVideo({ callbacks });
      result?.catch?.((error) => {
        console.warn("Yandex rewarded video failed", error);
        finish();
      });
    } catch (error) {
      console.warn("Yandex rewarded video failed", error);
      finish();
    }
  });
}

export async function buyYandexProduct(productId) {
  if (!productId) return { ok: false, reason: "missing-id" };
  try {
    const sdk = await initYandex();
    if (!sdk?.getPayments) return { ok: false, reason: "unavailable" };
    const payments = await sdk.getPayments({ signed: true });
    const catalog = await payments.getCatalog();
    const products = Array.isArray(catalog)
      ? catalog
      : catalog?.items || catalog?.products || [];
    if (
      products.length &&
      !products.some((product) => product.id === productId)
    ) {
      return { ok: false, reason: "product-not-found" };
    }
    await payments.purchase({ id: productId });
    const purchases = await payments.getPurchases();
    if (
      !purchases.some(
        (purchase) =>
          purchase.productID === productId || purchase.id === productId,
      )
    ) {
      return { ok: false, reason: "unconfirmed" };
    }
    return { ok: true };
  } catch (error) {
    console.warn("Yandex purchase failed", error);
    return { ok: false, reason: "purchase-failed" };
  }
}

export async function ownsYandexProduct(productId) {
  if (!productId) return false;
  try {
    const sdk = await initYandex();
    if (!sdk?.getPayments) return false;
    const payments = await sdk.getPayments({ signed: true });
    const purchases = await payments.getPurchases();
    return purchases.some(
      (purchase) =>
        purchase.productID === productId || purchase.id === productId,
    );
  } catch (error) {
    console.warn("Yandex purchase restore failed", error);
    return false;
  }
}
