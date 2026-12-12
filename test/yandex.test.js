import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initYandex, setYandexGameplay, yandexLoadingReady } from '../public/yandex.js';

test('Yandex Games initializes once and receives loading/gameplay lifecycle calls', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const events = [];
  const sdk = {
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
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else delete globalThis.window;
  }
});
