import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../public/battle.js';
import { Match } from '../server/match.js';
import { CELL, MAX_MANA, cellX, cellY, FOUR_PLAYER_SIDES } from '../public/rules.js';

const deck = ['pawn', 'peasant', 'rook'];
const makeFour = (format) => new Battle({
  mode: 'standard',
  format,
  players: Object.fromEntries(FOUR_PLAYER_SIDES.map((side) => [side, { deck }])),
});

test('four-player battles create four corner towers, private hands, and diagonal teams', () => {
  const ffa = makeFour('ffa4');
  const teams = makeFour('teams4');
  assert.deepEqual(ffa.sides, ['nw', 'ne', 'se', 'sw']);
  assert.equal(ffa.towers.length, 4);
  assert.equal(new Set(ffa.towers.map((tower) => `${tower.x},${tower.y}`)).size, 4);
  assert.deepEqual(teams.sides.filter((side) => teams.isAlly(side, 'nw')), ['nw', 'se']);
  assert.deepEqual(teams.sides.filter((side) => teams.isEnemy(side, 'nw')), ['ne', 'sw']);
  for (const side of FOUR_PLAYER_SIDES) {
    const frame = teams.frame(side);
    assert.equal(frame.side, side);
    assert.equal(frame.format, 'teams4');
    assert.equal(frame.hand.length, 3);
    assert.equal(frame.towers.length, 4);
  }
});

test('four-player placement is restricted to each corner and retains ally targeting rules', () => {
  const battle = makeFour('teams4');
  const player = battle.players.nw;
  player.mana = MAX_MANA;
  const card = player.hand.find((type) => type === 'pawn');
  const slot = player.hand.indexOf(card);
  assert.ok(card);
  assert.equal(battle.play('nw', { rev: player.rev, slot, card, c: 9, r: 9 }), 'half');
  assert.equal(battle.play('nw', { rev: player.rev, slot, card, c: 2, r: 2 }), null);
  assert.equal(battle.units[0].side, 'nw');

  const ally = battle.addUnit(cellX(3), cellY(3), 'se', 'bishop');
  ally.frozenT = 10000;
  assert.equal(ally.enemy(), null, 'the diagonal teammate is never a combat target');
  const opponent = battle.addUnit(ally.x + CELL * 0.2, ally.y, 'ne', 'bishop');
  opponent.frozenT = 10000;
  const allyHp = ally.hp;
  battle.blast({ side: 'nw', dmg: 40, aoe: CELL, src: null, crit: false }, ally.x, ally.y);
  assert.equal(ally.hp, allyHp, 'friendly splash does not hurt the diagonal teammate');
  assert.ok(opponent.hp < opponent.max, 'the same spell still damages an enemy player');
  assert.ok(battle.isEnemy('ne', 'nw'));
});

test('a four-player forfeit removes only that seat and emits a normal loss result', () => {
  const seats = FOUR_PLAYER_SIDES.map(() => ({
    deck,
    masters: [],
    mode: 'standard',
    send(message) { this.lastMessage = message; },
  }));
  const match = new Match(seats[0], seats[1], 0, () => {}, 'teams4', seats.slice(2));
  match.phase = 'playing';
  match.leave(seats[0], 1000);
  assert.equal(match.seats.length, 3);
  assert.equal(match.phase, 'playing');
  assert.equal(seats[0].match, null);
  assert.equal(seats[0].result.winnerTeam, 'moon');
  assert.ok(seats[0].result.reward);
  assert.equal(seats[0].result.reason, 'surrender');
});

test('2v2 results and rewards are shared by both surviving teammates', () => {
  const seats = FOUR_PLAYER_SIDES.map((side) => ({
    deck,
    masters: [],
    mode: 'standard',
    send(message) { this.lastMessage = message; },
  }));
  const match = new Match(seats[0], seats[1], 0, () => {}, 'teams4', seats.slice(2));
  match.battle.eliminate('nw');
  match.battle.eliminate('se');
  match.finish(match.battle.winner, 'king', 10000);
  assert.equal(seats[1].result.winnerTeam, 'moon');
  assert.ok(seats[1].result.reward.delta > 0);
  assert.ok(seats[3].result.reward.delta > 0);
  assert.ok(seats[0].result.reward.delta < 0);
  assert.ok(seats[2].result.reward.delta < 0);
});

test('FFA and 2v2 end only after the last opposing player or team is eliminated', () => {
  const ffa = makeFour('ffa4');
  ffa.eliminate('nw');
  ffa.eliminate('ne');
  assert.equal(ffa.winner, null);
  ffa.eliminate('se');
  assert.equal(ffa.winner, 'sw');
  assert.equal(ffa.draw, false);

  const teams = makeFour('teams4');
  teams.eliminate('nw');
  assert.equal(teams.winner, null, 'a teammate remains alive');
  teams.eliminate('se');
  assert.equal(teams.winnerTeam, 'moon');
  assert.equal(teams.winner, 'ne');
  assert.equal(teams.draw, false);
});
