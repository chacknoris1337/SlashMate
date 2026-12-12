import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buyYandexProduct,
  initYandex,
  ownsYandexProduct,
  setYandexGameplay,
  showYandexRewardedVideo,
  yandexLoadingReady,
} from '../public/yandex.js';

test('Yandex Games initializes once and receives loading/gameplay lifecycle calls', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const events = [];
  let rewardedCallbacks;
  let purchaseList = [{ productID: 'season-pass' }];
  const sdk = {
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
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else delete globalThis.window;
  }
});
