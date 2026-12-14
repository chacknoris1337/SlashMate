import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import WebSocket from 'ws';
import { createGameServer } from '../server/node.js';

async function server(t) {
  const app = createGameServer();
  const address = await app.listen(0, '127.0.0.1');
  t.after(() => app.close());
  return `http://127.0.0.1:${address.port}/`;
}

async function guest(url, format) {
  const socket = new WebSocket(new URL('/ws', url));
  const buffer = [];
  let notify;
  const send = (message) => socket.send(JSON.stringify(message));
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.type === 'ping') return send({ type: 'pong' });
    buffer.push(message);
    notify?.();
  });
  await once(socket, 'open');
  send({ type: 'join', format, mode: 'standard', deck: ['pawn', 'peasant', 'rook'], masters: [] });
  function read(type, timeout = 9000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${type}`)), timeout);
      notify = () => {
        while (buffer.length) {
          const message = buffer.shift();
          if (message.type === type) {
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

test('FFA and 2v2 have independent four-seat matchmaking queues and assign all corners', async (t) => {
  const url = await server(t);
  const ffa = await Promise.all(Array.from({ length: 3 }, () => guest(url, 'ffa4')));
  for (const player of ffa) assert.equal((await player.read('queued')).format, 'ffa4');
  const teamA = await guest(url, 'teams4');
  assert.equal((await teamA.read('queued')).format, 'teams4');

  const fourth = await guest(url, 'ffa4');
  const allFfa = [...ffa, fourth];
  const ffaMatches = await Promise.all(allFfa.map((player) => player.read('matched')));
  assert.equal(new Set(ffaMatches.map((match) => match.id)).size, 1);
  assert.deepEqual(ffaMatches.map((match) => match.side).sort(), ['ne', 'nw', 'se', 'sw']);
  assert.ok(ffaMatches.every((match) => match.format === 'ffa4'));
  const states = await Promise.all(allFfa.map((player) => player.read('state')));
  assert.deepEqual(states.map((state) => state.side).sort(), ['ne', 'nw', 'se', 'sw']);
  assert.ok(states.every((state) => state.towers.length === 4));

  for (const player of allFfa) player.send({ type: 'cancel' });
  const otherTeams = await Promise.all(Array.from({ length: 3 }, () => guest(url, 'teams4')));
  for (const player of otherTeams) assert.equal((await player.read('queued')).format, 'teams4');
  const allTeams = [teamA, ...otherTeams];
  const teamMatches = await Promise.all(allTeams.map((player) => player.read('matched')));
  assert.equal(new Set(teamMatches.map((match) => match.id)).size, 1);
  assert.ok(teamMatches.every((match) => match.format === 'teams4'));
  assert.deepEqual(teamMatches.map((match) => match.side).sort(), ['ne', 'nw', 'se', 'sw']);
});
