// Exercise the actual Phaser UI. Use two clean contexts (one touch, one desktop)
// and an isolated deployment: the test deliberately competes in the live FIFO.
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { TYPES, cellX, cellY } from '../public/rules.js';
import { runtime } from '../scripts/runtime.js';

const args = ['--disable-webgl'];
// Miniflare's local HTTPS is self-signed. Always verify certificates for GAME_URL.
if (!process.env.GAME_URL) args.push('--ignore-certificate-errors');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args });
// Exercise the deployment's HTTPS -> WSS path in the isolated browser test.
const server = process.env.GAME_URL ? null : runtime({ https: true });
const url = process.env.GAME_URL || (await server.ready).href;
const expectedSocket = new URL('/ws', url);
expectedSocket.protocol = expectedSocket.protocol === 'https:' ? 'wss:' : 'ws:';
const errors = [];

async function until(read, label, ms = 15000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (errors.length) throw errors[0];
    const value = read();
    if (value) return value;
    await delay(40);
  }
  throw new Error('Timeout: ' + label);
}

async function client(mobile, gameUrl = url) {
  const viewport = mobile ? { width: 844, height: 390 } : { width: 1280, height: 760 };
  const context = await browser.newContext({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
  });
  const page = await context.newPage();
  const data = { page, context, history: [], closed: 0 };
  page.on('pageerror', (error) => errors.push(error));
  page.on('websocket', (socket) => {
    if (!socket.url().endsWith('/ws')) return;
    if (socket.url() !== expectedSocket.href) errors.push(new Error('Unexpected WebSocket origin or protocol'));
    socket.on('framereceived', ({ payload }) => {
      const message = JSON.parse(payload.toString());
      if (message.type === 'ping') return;
      if (['denied', 'error'].includes(message.type)) errors.push(new Error(message.code));
      data[message.type] = message;
      if (message.type === 'state') data.history.push(message);
    });
    socket.on('close', () => data.closed++);
  });
  // v80 has optional sound samples; exercise its built-in audio fallback in CI.
  await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
  data.click = async (x, y) => {
    const scale = Math.min(viewport.width / 1280, viewport.height / 760);
    const dx = viewport.width / 2 + (x - 640) * scale,
      dy = viewport.height / 2 + (y - 380) * scale;
    if (mobile) await page.touchscreen.tap(dx, dy);
    else await page.mouse.click(dx, dy);
  };
  data.screenshot = async (name) => {
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
  };
  data.play = async (c, r) => {
    const { hand, rev } = data.state;
    const card = hand.reduce((a, b) => (TYPES[a].cost <= TYPES[b].cost ? a : b));
    await until(() => data.state.mana >= TYPES[card].cost, 'energy');
    await delay(160);
    await data.click(440 + hand.indexOf(card) * 200, 690);
    await delay(120);
    await data.click(cellX(c), cellY(r));
    await until(() => data.state.rev === rev + 1, 'play ' + card);
    return card;
  };
  await page.goto(gameUrl);
  await page.waitForSelector('#game canvas');
  assert.ok(
    await page.evaluate(() => document.fonts.check('400 32px "Russo One"', 'SLASHMATE Боссы Игрок')),
    'SlashMate display font must be loaded for Latin and Cyrillic text',
  );
  await delay(1500);
  return data;
}

try {
  const [a, b] = await Promise.all([client(false, new URL('/SlashMate.html', url).href), client(true)]);
  await a.screenshot('home');
  await a.click(640, 621);
  await until(() => a.queued, 'queue');
  await a.screenshot('queue');
  await a.click(640, 556);
  await until(() => a.closed === 1, 'cancel');
  a.queued = null;
  console.log('OK: search & cancel');
  await a.click(640, 621);
  await until(() => a.queued, 'rejoin');
  await b.click(640, 621);
  await until(() => a.state?.phase === 'countdown' && b.state?.phase === 'countdown', 'countdown');
  assert.equal(a.matched.id, b.matched.id);
  assert.notEqual(a.matched.side, b.matched.side);
  await until(() => a.state.phase === 'playing' && b.state.phase === 'playing', 'start');
  console.log('OK: two guests, same match, opposite sides, shared countdown');
  const cards = await Promise.all([a.play(6, 6), b.play(10, 6)]);
  const [left, right] = await until(() => {
    for (const f of a.history) {
      if (f.units.length !== 2) continue;
      const g = b.history.find((h) => h.time === f.time && h.units.length === 2);
      if (g) return [f, g];
    }
  }, 'same two units');
  assert.deepEqual(left.units, right.units);
  assert.equal(left.mana, right.enemyMana);
  assert.equal(right.mana, left.enemyMana);
  assert.equal(left.units.find((u) => u.side === a.matched.side).type, cards[0]);
  assert.equal(left.units.find((u) => u.side === b.matched.side).type, cards[1]);
  console.log('OK: two plays, equal world coordinates, HP and energy', cards);
  await a.screenshot('board');
  await b.screenshot('mobile');

  const before = b.matched,
    hand = b.state.hand;
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await b.page.route(
    '**/game.js',
    async (route) => {
      await gate;
      await route.continue();
    },
    { times: 1 },
  );
  const reload = b.page.reload();
  await until(() => a.state.pause, 'server sees disconnect');
  const stopped = a.state.time;
  await delay(1100);
  assert.equal(a.state.time, stopped);
  await a.screenshot('pause');
  release();
  await reload;
  await until(() => b.matched !== before && a.state.time > stopped && !a.state.pause && !b.state.pause, 'resume');
  assert.equal(b.matched.id, before.id);
  assert.equal(b.matched.side, before.side);
  assert.deepEqual(b.state.hand, hand);
  console.log('OK: reload paused both, restored exact seat and hand, simulation resumed');
  await delay(400);
  await a.click(84, 24);
  await delay(300);
  await a.screenshot('confirm');
  await a.click(775, 462);
  await until(() => a.result && b.result, 'surrender');
  assert.equal(a.result.reason, 'surrender');
  assert.equal(a.result.winner, b.result.winner);
  assert.equal(b.result.winner, b.matched.side);
  await delay(750);
  await a.screenshot('loss');
  await b.screenshot('win');
  for (const player of [a, b]) {
    assert.equal(await player.page.locator('#error').textContent(), '');
    const profile = await player.page.evaluate(() => ({
      rating: Number(localStorage.cr_elo_v25),
      tokens: Number(localStorage.cr_tokens_v28),
      ticket: sessionStorage.getItem('slashmate.match'),
    }));
    const { delta, eloB, gain, tokB } = player.result.reward;
    assert.deepEqual(profile, { rating: 400 + delta + eloB, tokens: gain + tokB, ticket: null });
  }
  console.log('OK: surrender, same result, server rewards applied once');
  b.queued = null;
  await b.click(450, 675);
  await until(() => b.queued, 'search again');
  await b.click(640, 556);
  assert.equal(errors.length, 0);
  console.log('OK: online rematch returns to queue, not a bot');
} finally {
  await browser.close();
  await server?.dispose();
}
