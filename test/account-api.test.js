import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { createGameServer } from '../server/node.js';
import { AccountStore } from '../server/accounts.js';

const join = { type: 'join', mode: 'standard', deck: ['pawn', 'peasant', 'rook'], masters: [] };

async function accountSocket(url, cookie) {
  const ws = new WebSocket(new URL('/ws', url), { headers: { cookie } });
  const messages = [];
  let notify;
  ws.on('message', (raw) => {
    const message = JSON.parse(raw.toString());
    if (message.type === 'ping') ws.send(JSON.stringify({ type: 'pong' }));
    else {
      messages.push(message);
      notify?.();
    }
  });
  await new Promise((resolve, reject) => {
    ws.once('open', resolve);
    ws.once('error', reject);
  });
  ws.send(JSON.stringify(join));
  const read = (type) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${type}`)), 5000);
    notify = () => {
      const index = messages.findIndex((message) => message.type === type);
      if (index < 0) return;
      clearTimeout(timer);
      notify = null;
      resolve(messages.splice(index, 1)[0]);
    };
    notify();
  });
  return { ws, read };
}

test('account API creates cloud-backed sessions and WebSocket matches rate authenticated players', async (t) => {
  const store = new AccountStore({ memory: true });
  const app = createGameServer({ accountStore: store });
  const address = await app.listen(0, '127.0.0.1');
  t.after(async () => {
    await app.close();
    await store.close();
  });
  const url = `http://127.0.0.1:${address.port}/`;
  async function register(username) {
    const response = await fetch(new URL('/api/account/register', url), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username, password: 'correct horse battery staple' }),
    });
    assert.equal(response.status, 200);
    const { account } = await response.json();
    const cookie = response.headers.get('set-cookie').split(';', 1)[0];
    return { account, cookie };
  }

  const rejected = await fetch(new URL('/api/account/register', url), {
    method: 'POST',
    headers: { origin: 'https://attacker.example', 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'Attacker', password: 'correct horse battery staple' }),
  });
  assert.equal(rejected.status, 403);
  const first = await register('Alpha');
  const second = await register('Bravo');
  const anonymousSave = await fetch(new URL('/api/account/save', url));
  assert.equal(anonymousSave.status, 401);
  const saved = await fetch(new URL('/api/account/save', url), {
    method: 'PUT',
    headers: { cookie: first.cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ profile: { version: 1, values: { cr_tokens_v28: '23', cr_elo_v25: '99999', not_a_game_key: 'ignored' } } }),
  });
  assert.equal(saved.status, 200);
  const savedProfile = (await saved.json()).profile;
  assert.deepEqual(savedProfile.values, { cr_tokens_v28: '23' });
  const loadedProfile = await fetch(new URL('/api/account/save', url), { headers: { cookie: first.cookie } });
  assert.deepEqual((await loadedProfile.json()).profile.values, { cr_tokens_v28: '23' });
  const me = await fetch(new URL('/api/account/me', url), { headers: { cookie: first.cookie } });
  assert.equal((await me.json()).account.id, first.account.id);
  assert.equal((await (await fetch(new URL('/api/account/leaderboard', url))).json()).entries.length, 2);

  const white = await accountSocket(url, first.cookie);
  await white.read('queued');
  const black = await accountSocket(url, second.cookie);
  const [whiteInfo, blackInfo] = await Promise.all([white.read('matched'), black.read('matched')]);
  assert.equal(whiteInfo.ranked, true);
  assert.equal(blackInfo.ranked, true);
  const match = [...app.arena.matches].find((candidate) => candidate.id === whiteInfo.id);
  assert.ok(match);
  match.finish('white', 'king', Date.now());
  await store.recordRankedMatch(match, 'white');
  assert.equal(store.accounts.get(first.account.id).wins, 1);
  assert.equal(store.accounts.get(second.account.id).losses, 1);
  white.ws.close();
  black.ws.close();
});
