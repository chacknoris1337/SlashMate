import assert from 'node:assert/strict';
import test from 'node:test';
import { initGamePush } from '../public/gamepush.js';

test('GamePush loader uses the official SDK URL and resolves through onGPInit', async () => {
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  let appendedScript;
  const sdk = { multiplayer: {}, channels: {} };
  globalThis.window = {
    SLASHMATE_GAMEPUSH: { projectId: '35078', publicToken: 'public-token' },
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
  };
  globalThis.document = {
    createElement(tag) {
      assert.equal(tag, 'script');
      return {};
    },
    head: { appendChild(script) { appendedScript = script; } },
  };

  try {
    const ready = initGamePush();
    assert.equal(
      appendedScript.src,
      'https://gamepush.com/sdk/gamepush.js?projectId=35078&publicToken=public-token&callback=onGPInit',
    );
    window.onGPInit(sdk);
    assert.equal(await ready, sdk);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
