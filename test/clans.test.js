import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { WebSocket } from 'ws';
import { createGameServer } from '../server/node.js';
import { ClanStore } from '../server/clans.js';

async function withGameServer(t) {
  const dir = await mkdtemp(join(tmpdir(), 'slashmate-clans-'));
  const app = createGameServer({ clanFilePath: join(dir, 'clans.json') });
  const address = await app.listen(0, '127.0.0.1');
  t.after(async () => {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  });
  return { base: `http://127.0.0.1:${address.port}`, clans: app.arena.clans };
}

async function api(base, path, body) {
  const response = await fetch(new URL(path, base), {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  return { response, payload: await response.json() };
}

async function createClan(base, playerId, playerName, clanName) {
  const { response, payload } = await api(base, '/api/clans/create', { playerId, playerName, clanName });
  assert.equal(response.status, 200, payload.error);
  return payload.clan;
}

async function connectPlayer(base, playerId) {
  const socket = new WebSocket(new URL('/ws', base));
  const messages = [];
  let notify;
  socket.on('message', (data) => {
    const message = JSON.parse(data.toString());
    if (message.type === 'ping') {
      socket.send(JSON.stringify({ type: 'pong' }));
      return;
    }
    messages.push(message);
    notify?.();
  });
  await once(socket, 'open');
  socket.send(JSON.stringify({
    type: 'join', queue: 'clan', playerId, mode: 'standard',
    deck: ['pawn', 'peasant', 'rook'], masters: [],
  }));
  function read(type, predicate = () => true, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${type}`)), timeout);
      const check = () => {
        for (let index = 0; index < messages.length; index++) {
          const message = messages[index];
          if (message.type === type && predicate(message)) {
            messages.splice(index, 1);
            clearTimeout(timer);
            notify = null;
            resolve(message);
            return;
          }
        }
      };
      notify = check;
      check();
    });
  }
  return { socket, read, send: (data) => socket.send(JSON.stringify(data)) };
}

test('clan API creates, joins, persists profiles and reports failures clearly', async (t) => {
  const { base, clans } = await withGameServer(t);
  const firstId = randomUUID();
  const secondId = randomUUID();
  const first = await createClan(base, firstId, 'Nova', 'North Stars');
  assert.match(first.inviteCode, /^[A-F0-9]{12}$/);
  assert.equal(first.membersCount, 1);
  const joined = await api(base, '/api/clans/join', {
    playerId: secondId, playerName: 'Comet', code: first.inviteCode.toLowerCase(),
  });
  assert.equal(joined.response.status, 200, joined.payload.error);
  assert.equal(joined.payload.clan.membersCount, 2);
  assert.equal(joined.payload.clan.members[1].name, 'Comet');
  const reloaded = new ClanStore(clans.filePath).overview(firstId);
  assert.equal(reloaded.clan.membersCount, 2, 'clan membership survives a server restart');
  const duplicate = await api(base, '/api/clans/create', {
    playerId: secondId, playerName: 'Comet', clanName: 'Another Clan',
  });
  assert.equal(duplicate.response.status, 409);
  assert.equal(duplicate.payload.code, 'already-in-clan');
  const profile = await api(base, `/api/clans?playerId=${firstId}`);
  assert.equal(profile.payload.clan.name, 'North Stars');
  assert.equal(profile.payload.ranking[0].points, 0);
  const cors = await fetch(new URL('/api/clans', base), { method: 'OPTIONS' });
  assert.equal(cors.status, 204);
  assert.equal(cors.headers.get('access-control-allow-origin'), '*');
});

test('clan matchmaking will not pair members of the same clan', { timeout: 10000 }, async (t) => {
  const { base } = await withGameServer(t);
  const leaderId = randomUUID();
  const memberId = randomUUID();
  const clan = await createClan(base, leaderId, 'Leader', 'Same Team');
  const joined = await api(base, '/api/clans/join', {
    playerId: memberId, playerName: 'Member', code: clan.inviteCode,
  });
  assert.equal(joined.response.status, 200);
  const leader = await connectPlayer(base, leaderId);
  const member = await connectPlayer(base, memberId);
  await Promise.all([leader.read('queued'), member.read('queued')]);
  await Promise.all([
    assert.rejects(leader.read('matched', () => true, 250), /Timed out/),
    assert.rejects(member.read('matched', () => true, 250), /Timed out/),
  ]);
  const closedLeader = once(leader.socket, 'close');
  const closedMember = once(member.socket, 'close');
  leader.send({ type: 'cancel' });
  member.send({ type: 'cancel' });
  await Promise.all([closedLeader, closedMember]);
});

test('clan battle queue pairs different clans, uses live PvP and awards clan points', { timeout: 25000 }, async (t) => {
  const { base } = await withGameServer(t);
  const whiteId = randomUUID();
  const blackId = randomUUID();
  const whiteClan = await createClan(base, whiteId, 'Rook', 'Rook Guard');
  const blackClan = await createClan(base, blackId, 'Bishop', 'Bishop Order');
  const white = await connectPlayer(base, whiteId);
  await white.read('queued');
  const black = await connectPlayer(base, blackId);
  const [whiteInfo, blackInfo] = await Promise.all([white.read('matched'), black.read('matched')]);
  assert.equal(whiteInfo.clanBattle, true);
  assert.equal(blackInfo.clanBattle, true);
  assert.equal(whiteInfo.clanName, whiteClan.name);
  assert.equal(whiteInfo.opponentClanName, blackClan.name);
  assert.equal(whiteInfo.side, 'white');
  assert.equal(blackInfo.side, 'black');
  white.send({ type: 'ready', id: whiteInfo.id });
  black.send({ type: 'ready', id: blackInfo.id });
  await white.read('state', (state) => state.phase === 'playing');
  white.send({ type: 'leave' });
  const [whiteResult, blackResult] = await Promise.all([white.read('result'), black.read('result')]);
  assert.equal(whiteResult.winner, 'black');
  assert.equal(blackResult.winner, 'black');
  const [whiteProfile, blackProfile] = await Promise.all([
    api(base, `/api/clans?playerId=${whiteId}`),
    api(base, `/api/clans?playerId=${blackId}`),
  ]);
  assert.equal(whiteProfile.payload.clan.losses, 1);
  assert.equal(whiteProfile.payload.clan.points, 1);
  assert.equal(blackProfile.payload.clan.wins, 1);
  assert.equal(blackProfile.payload.clan.points, 3);
  white.socket.close();
  black.socket.close();
});
