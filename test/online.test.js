import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Online } from '../public/online.js';

test('a downloaded standalone file never silently depends on a hosted multiplayer provider', () => {
  const originals = new Map(
    ['location', 'window', 'WebSocket', 'sessionStorage'].map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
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
    globalThis.sessionStorage = { setItem() {}, removeItem() {} };
    const online = new Online();
    online.search([], [], 'standard');
    assert.equal(online.status, 'error');
    assert.match(online.error, /адреса сервера/);
    assert.deepEqual(opened, []);
  } finally {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
