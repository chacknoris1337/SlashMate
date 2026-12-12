import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Online } from '../public/online.js';

function replaceGlobals(values) {
  const originals = new Map(
    Object.keys(values).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  );
  Object.assign(globalThis, values);
  return () => {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  };
}

class FakeWebSocket {
  static OPEN = 1;
  static opened = [];
  readyState = 0;
  constructor(url) {
    FakeWebSocket.opened.push(String(url));
  }
  close() {
    this.readyState = 3;
  }
}

test('a downloaded standalone file never silently depends on a hosted multiplayer provider', () => {
  FakeWebSocket.opened = [];
  const location = { protocol: 'file:', href: 'file:///tmp/SlashMate.html' };
  const restore = replaceGlobals({
    location,
    window: { location },
    WebSocket: FakeWebSocket,
    sessionStorage: { setItem() {}, removeItem() {} },
  });
  try {
    const online = new Online();
    online.search([], [], 'standard');
    assert.equal(online.status, 'error');
    assert.match(online.error, /адреса сервера/);
    assert.deepEqual(FakeWebSocket.opened, []);
  } finally {
    restore();
  }
});

test('the Yandex build fails clearly until a public multiplayer endpoint is configured', () => {
  FakeWebSocket.opened = [];
  const location = { protocol: 'https:', href: 'https://games.example/index.html' };
  const restore = replaceGlobals({
    location,
    window: { location, YaGames: {}, SLASHMATE_WS_URL: '' },
    WebSocket: FakeWebSocket,
    sessionStorage: { setItem() {}, removeItem() {} },
  });
  try {
    const online = new Online();
    online.search([], [], 'standard');
    assert.equal(online.status, 'error');
    assert.match(online.error, /не подключён к серверу/);
    assert.deepEqual(FakeWebSocket.opened, []);
  } finally {
    restore();
  }
});

test('the Yandex build uses the configured public WSS endpoint', () => {
  FakeWebSocket.opened = [];
  const location = { protocol: 'https:', href: 'https://games.example/index.html' };
  const restore = replaceGlobals({
    location,
    window: { location, YaGames: {}, SLASHMATE_WS_URL: 'https://match.example/ws' },
    WebSocket: FakeWebSocket,
    sessionStorage: { setItem() {}, removeItem() {} },
  });
  try {
    const online = new Online();
    online.search([], [], 'standard');
    assert.deepEqual(FakeWebSocket.opened, ['wss://match.example/ws']);
    online.disconnect();
  } finally {
    restore();
  }
});
