import assert from 'node:assert/strict';
import test from 'node:test';
import { GamePushOnline } from '../public/gamepush-online.js';

const greeting = (playerId, name, clanId = '') => ({
  playerId,
  type: 'hello',
  queue: clanId ? 'clan' : 'open',
  name,
  deck: ['pawn', 'peasant', 'rook'],
  masters: [],
  mode: 'standard',
  clanId,
  clanName: clanId ? `${name} clan` : '',
});

test('GamePush host starts an authoritative Match and sends frames through the room', () => {
  const sent = [];
  const host = new GamePushOnline();
  host.localId = 'host-player';
  host.join = { deck: ['pawn', 'peasant', 'rook'], masters: [], mode: 'standard', leader: 'emperor' };
  host.gp = {
    multiplayer: {
      isHost: true,
      sendMessage: (...args) => sent.push(args),
    },
  };
  host.handshakes.set('host-player', { ...greeting('host-player', 'Host'), leader: 'emperor' });
  host.handshakes.set('peer-player', { ...greeting('peer-player', 'Peer'), leader: 'dragonking' });

  host.maybeStartMatch();

  assert.ok(host.match);
  assert.equal(host.info.type, 'matched');
  assert.equal(host.info.side, 'white');
  assert.equal(host.info.leader, 'emperor');
  assert.equal(host.status, 'matched');
  assert.ok(sent.some(([event, payload, target]) =>
    event === 'slashmate-match' && payload.type === 'net' && payload.packet.type === 'matched' &&
    payload.packet.leader === 'dragonking' && target === 'peer-player'));
  assert.ok(sent.some(([event, payload]) =>
    event === 'slashmate-match' && payload.type === 'net' && payload.packet.type === 'state'));
  host.disconnect();
});

test('GamePush clan matchmaking refuses to pair members of the same clan', () => {
  const sent = [];
  const host = new GamePushOnline();
  host.localId = 'host-player';
  host.queueOptions = { queue: 'clan', clanId: 'clan-a', clanName: 'A' };
  host.join = { deck: ['pawn', 'peasant', 'rook'], masters: [], mode: 'standard' };
  host.gp = {
    multiplayer: {
      isHost: true,
      sendMessage: (...args) => sent.push(args),
      disconnect: () => {},
      isConnected: false,
    },
    channels: { leave: () => {} },
  };
  host.handshakes.set('host-player', greeting('host-player', 'Host', 'clan-a'));
  host.handshakes.set('peer-player', greeting('peer-player', 'Peer', 'clan-a'));

  host.maybeStartMatch();

  assert.equal(host.match, null);
  assert.equal(host.status, 'error');
  assert.match(host.error, /двух разных кланов/);
  assert.ok(sent.some(([, payload, target]) => payload.type === 'net' && payload.packet.type === 'error' && target === 'peer-player'));
});
