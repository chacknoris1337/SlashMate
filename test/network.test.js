import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createGameServer } from '../server/node.js';
import { AccountStore } from '../server/accounts.js';
import WebSocket from 'ws';

// Exercise the same standalone Node server used for public deployment.
async function server(t, options = {}) {
  const app = createGameServer(options);
  const address = await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  return `http://127.0.0.1:${address.port}/`;
}

async function guest(url, first) {
  const socket = new WebSocket(new URL('/ws', url));
  const send = (message) => socket.send(JSON.stringify(message));
  const buffer = [];
  let notify;
  socket.addEventListener('message', ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.type === 'ping') return send({ type: 'pong' });
    buffer.push(msg);
    notify?.();
  });
  await once(socket, 'open');
  send(first);
  // Read in wire order, skipping intermediate snapshots.
  function read(type, predicate = () => true, timeout = 9000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for ' + type)), timeout);
      notify = () => {
        while (buffer.length) {
          const message = buffer.shift();
          if (message.type === type && predicate(message)) {
            clearTimeout(timer);
            notify = null;
            resolve(message);
            return;
          }
        }
      };
      notify();
    });
  }
  return { socket, send, read };
}
const join = (mode = 'standard') => ({ type: 'join', mode, deck: ['pawn', 'peasant', 'rook'], masters: [] });
const playing = (s) => s.phase === 'playing' && !s.pause;
async function pair(url, a, b) {
  const white = await guest(url, a);
  await white.read('queued');
  const black = await guest(url, b);
  const [m, n] = await Promise.all([white.read('matched'), black.read('matched')]);
  assert.equal(m.id, n.id);
  assert.equal(m.side, 'white');
  assert.equal(n.side, 'black');
  assert.notEqual(m.ticket, n.ticket);
  white.send({ type: 'ready', id: m.id });
  black.send({ type: 'ready', id: n.id });
  return { white, black, id: m.id, mode: m.mode, blackTicket: n.ticket };
}

test('equipped leaders are validated and included in both online match handshakes', async (t) => {
  const url = await server(t);
  const white = await guest(url, { ...join(), leader: 'general' });
  await white.read('queued');
  const black = await guest(url, { ...join(), leader: 'dragonking' });
  const [whiteInfo, blackInfo] = await Promise.all([white.read('matched'), black.read('matched')]);
  assert.equal(whiteInfo.leader, 'general');
  assert.equal(blackInfo.leader, 'dragonking');
  white.socket.close();
  black.socket.close();
});

test('draw offers can be declined or accepted without changing ELO', async (t) => {
  const url = await server(t);
  const { white, black, id } = await pair(url, join(), join());
  await white.read('state', playing);
  white.send({ type: 'drawOffer', id });
  assert.equal((await black.read('drawOffer')).from, 'white');
  black.send({ type: 'drawReply', id, accept: false });
  assert.equal((await white.read('drawReply')).accepted, false);
  assert.equal((await black.read('drawReply')).accepted, false);
  white.send({ type: 'drawOffer', id });
  await black.read('drawOffer');
  black.send({ type: 'drawReply', id, accept: true });
  const [a, b] = await Promise.all([white.read('result'), black.read('result')]);
  assert.equal(a.reason, 'draw');
  assert.equal(a.winner, null);
  assert.deepEqual(a.reward, { delta: 0, gain: 0, eloB: 0, tokB: 0 });
  assert.deepEqual(b.reward, a.reward);
});

test('Node host serves the web app and standalone HTML beside the WebSocket queue', async (t) => {
  const url = await server(t);
  const home = await (await fetch(url)).text();
  assert.match(home, /src="\/phaser.min.js"/);
  assert.match(home, /src="\/bootstrap\.bundle\.js"/);
  const appBundle = await fetch(new URL('/bootstrap.bundle.js', url));
  assert.equal(appBundle.status, 200);
  assert.match(appBundle.headers.get('content-type'), /javascript/);
  assert.doesNotMatch(await appBundle.text(), /\bimport\s*\(/);
  assert.equal((await fetch(new URL('/phaser.min.js', url))).status, 200);
  const banner = await fetch(new URL('/news-banner.jpg', url));
  assert.equal(banner.status, 200);
  assert.match(banner.headers.get('content-type'), /image\/jpeg/);
  const standalone = await (await fetch(new URL('/SlashMate.html', url))).text();
  assert.match(standalone, /autonomous|автономная/i);
  assert.doesNotMatch(standalone, /src="\/phaser.min.js"/);
  assert.equal((await fetch(new URL('/ws', url))).status, 426);
  assert.equal((await fetch(new URL('/health', url))).status, 200);
  assert.equal((await fetch(new URL('/server/arena.js', url))).status, 404);
});

test('one FIFO, cancellation, separate pairs, authoritative input, reconnect and surrender', async (t) => {
  const url = await server(t);
  const bad = await guest(url, { ...join(), deck: ['king', 'pawn', 'pawn'] });
  assert.equal((await bad.read('error')).code, 'deck');
  const unsupportedStrategyFormat = await guest(url, { ...join('strategy'), format: 'teams4' });
  assert.equal((await unsupportedStrategyFormat.read('error')).code, 'mode');
  unsupportedStrategyFormat.socket.close();
  const cancelled = await guest(url, join());
  await cancelled.read('queued');
  const closed = once(cancelled.socket, 'close');
  cancelled.send({ type: 'cancel' });
  await closed;
  const { white, black, id, mode, blackTicket } = await pair(url, join('duck'), join('blitz'));
  assert.equal(mode, 'standard', 'different mode preferences still match');
  const countdown = await white.read('state', (s) => s.phase === 'countdown');
  assert.equal(countdown.countdown, 3000);
  const play = { type: 'play', id, rev: 0, slot: countdown.hand.indexOf('peasant'), card: 'peasant', c: 4, r: 7 };
  white.send(play);
  assert.equal((await white.read('denied')).code, 'inactive');
  const other = await pair(url, join('strategy'), join('strategy'));
  assert.notEqual(other.id, id);
  assert.equal(other.mode, 'strategy');
  const first = await white.read('state', playing);
  assert.equal(first.mana, 0);
  assert.ok(first.units.every((unit) => unit.side === 'neutral' && unit.terrain), 'strategy begins with neutral terrain only');
  assert.ok(!Object.hasOwn(first, 'enemyHand'));
  white.send({ ...play, slot: first.hand.indexOf('rook'), card: 'rook', mana: 20 });
  assert.equal((await white.read('denied')).code, 'mana');
  white.send({ ...play, r: 2 });
  assert.equal((await white.read('denied')).code, 'half');
  await white.read('state', (s) => s.mana === 1);
  white.send(play);
  white.send(play);
  const f = await white.read('state', (s) => s.rev === 1);
  assert.equal((await white.read('denied')).code, 'hand');
  const g = await black.read('state', (s) => s.units.length === 1);
  assert.equal(f.id, g.id);
  assert.equal(f.time, g.time);
  assert.deepEqual(f.units, g.units);
  assert.equal(f.mana, 0);
  assert.equal(g.enemyMana, 0);
  assert.equal(f.units[0].side, 'white');
  assert.equal(g.rev, 0);
  assert.ok(!g.events.some((e) => e.kind === 'rating'));
  const isolated = await other.white.read('state', (s) => s.time >= f.time);
  assert.ok(isolated.units.every((unit) => unit.side === 'neutral' && unit.terrain), 'other strategy match units remain isolated');
  other.white.send({ type: 'leave' });
  await other.black.read('result');

  black.socket.close();
  const paused = await white.read('state', (s) => s.pause?.side === 'black');
  white.send({ ...play, rev: 1 });
  assert.equal((await white.read('denied')).code, 'inactive');
  const still = await white.read('state', (s) => s.pause);
  assert.equal(still.time, paused.time);
  assert.deepEqual(still.units, paused.units);
  const back = await guest(url, { type: 'resume', ticket: blackTicket });
  const info = await back.read('matched');
  assert.equal(info.id, id);
  assert.equal(info.side, 'black');
  back.send({ type: 'ready', id });
  const restored = await back.read('state', playing);
  assert.deepEqual(restored.hand, g.hand);
  assert.deepEqual(restored.units, paused.units);
  await white.read('state', (s) => s.time > paused.time);
  back.send({ type: 'leave' });
  const [win, loss] = await Promise.all([white.read('result'), back.read('result')]);
  assert.equal(win.reason, 'surrender');
  assert.equal(win.winner, 'white');
  assert.equal(loss.winner, win.winner);
  assert.ok(win.reward.delta > 0 && loss.reward.delta < 0);
  for (const p of [white, back]) p.send({ type: 'ack', id });
});

test('two live matches: natural king defeat and real disconnect grace expiry', { timeout: 55000 }, async (t) => {
  const url = await server(t);
  const game = await pair(
    url,
    { ...join('blitz'), deck: ['bishop', 'queen', 'pawn'], masters: ['bishop'] },
    join('blitz'),
  );
  const away = await pair(url, join(), join());
  await away.white.read('state', playing);
  away.black.socket.close();
  const paused = await away.white.read('state', (s) => s.pause);
  const since = Date.now();
  assert.ok(paused.pause.left > 24000);
  // A normal, funded card is the only input. No test-only combat commands.
  for (let rev = 0; rev < 4; rev++) {
    const f = await game.white.read('state', (s) => s.mana >= 6 && s.rev === rev);
    game.white.send({
      type: 'play',
      id: game.id,
      card: 'bishop',
      slot: f.hand.indexOf('bishop'),
      c: 7 + rev,
      r: 5,
      rev,
    });
  }
  const won = await game.white.read('result');
  const king = await game.black.read('state', (s) => s.units.some((u) => u.type === 'king'));
  assert.equal(king.towers.length, 1);
  const lost = await game.black.read('result');
  assert.equal(won.winner, 'white');
  assert.equal(won.reason, 'king');
  assert.equal(lost.winner, won.winner);
  assert.deepEqual(lost.killer, won.killer);
  assert.deepEqual(won.state.units, lost.state.units);
  const completedSockets = [once(game.white.socket, 'close'), once(game.black.socket, 'close')];
  game.white.send({ type: 'ack', id: game.id });
  game.black.send({ type: 'ack', id: game.id });
  await Promise.all(completedSockets);
  const nextGame = await pair(url, join(), join());
  assert.notEqual(nextGame.id, game.id, 'a completed king-defeat match does not block the next queue pair');
  const timeout = await away.white.read('result', () => true, 30000);
  assert.ok(Date.now() - since >= 24000);
  assert.equal(timeout.reason, 'disconnect');
  assert.equal(timeout.winner, 'white');
  assert.equal(timeout.state.time, paused.time);
  const back = await guest(url, { type: 'resume', ticket: away.blackTicket });
  const saved = await back.read('result');
  assert.equal(saved.id, timeout.id);
  assert.equal(saved.winner, timeout.winner);
  assert.equal(saved.reason, timeout.reason);
  assert.ok(saved.reward.delta < 0);
});
