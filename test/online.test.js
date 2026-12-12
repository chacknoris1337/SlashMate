import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Online } from '../public/online.js';

test('the standalone file connects to the public authoritative WebSocket', () => {
  const originals = new Map(
    ['location', 'window', 'WebSocket'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  );
  const opened = [];
  class FakeWebSocket {
    static OPEN = 1;
    readyState = 0;
    constructor(url) {
      opened.push(String(url));
    }
    close() {
      this.readyState = 3;
    }
  }

  try {
    globalThis.location = { protocol: 'file:', href: 'file:///tmp/SlashMate.html' };
    globalThis.window = { location: globalThis.location };
    globalThis.WebSocket = FakeWebSocket;
    const online = new Online();
    online.search([], [], 'standard');
    online.disconnect();
    assert.deepEqual(opened, ['wss://slashmate.chackercooldy.workers.dev/ws']);
  } finally {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
