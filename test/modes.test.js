import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../public/battle.js';
import { CELL, MODES, payout } from '../public/rules.js';

const deck = ['peasant', 'pawn', 'soldier'];
const create = (mode = 'strategy') => new Battle({
  mode,
  white: { deck },
  black: { deck },
});

function advance(battle, ms) {
  for (let elapsed = 0; elapsed < ms && !battle.winner; elapsed += 40) battle.step(Math.min(40, ms - elapsed));
}

test('the standalone fog mode is removed; strategy retains the fog-of-war rules', () => {
  assert.equal(Object.hasOwn(MODES, 'fog'), false);
  const battle = create();
  const hiddenEnemy = battle.addUnit(100, 100, 'black', 'pawn');
  assert.equal(battle.visibleTo('white', hiddenEnemy), false);
});

test('strategy uses repeatable combat-only cards, free summons and per-piece cooldowns', () => {
  const battle = new Battle({
    mode: 'strategy',
    white: { deck: ['peasant', 'pawn', 'wall', 'freeze', 'bishop'], mana: 0 },
    black: { deck: ['peasant', 'pawn', 'wall', 'freeze', 'bishop'], mana: 0 },
  });
  const player = battle.players.white;
  assert.ok(player.hand.every((type) => !['wall', 'freeze'].includes(type)));
  const card = player.hand[0];
  const zone = battle.squadZone('white', 0);
  const c = Math.floor((zone.x - battle.bx) / CELL), r = Math.floor((zone.y - battle.by) / CELL);
  const playCard = (column) => battle.play('white', { rev: player.rev, slot: 0, card, c: column, r, squad: 0 });
  assert.equal(playCard(c), null);
  assert.equal(player.mana, 0);
  assert.equal(player.hand[0], card, 'the card remains available for another summon');
  assert.equal(playCard(c - 1), 'cooldown');
  advance(battle, 3600);
  assert.equal(playCard(c - 1), null);
});

test('strategy exposes two neutral capture points and reports them in authoritative frames', () => {
  const battle = create();
  const frame = battle.frame('white');
  assert.equal(frame.controlPoints.length, 2);
  assert.deepEqual(frame.controlPoints.map(({ owner }) => owner), [null, null]);
  assert.ok(frame.controlPoints.every(({ radius }) => radius > 0));
});

test('strategy wins by holding both central points and does not release a king when a tower falls', () => {
  const battle = create();
  for (const point of battle.controlPoints) battle.addUnit(point.x, point.y, 'white', 'tree');
  advance(battle, 5200);
  assert.equal(battle.winner, 'white');
  assert.equal(battle.killer.name, 'Захват центральных точек');

  const towerBattle = create();
  const blackTower = towerBattle.towers.find((tower) => tower.side === 'black');
  blackTower.hurt(blackTower.hp);
  assert.equal(towerBattle.winner, 'white');
  assert.equal(towerBattle.units.some((unit) => unit.type === 'king'), false);
});

test('capture progress pauses while both sides contest the same point', () => {
  const battle = create();
  const point = battle.controlPoints[0];
  battle.addUnit(point.x, point.y, 'white', 'tree');
  battle.addUnit(point.x, point.y, 'black', 'tree');
  advance(battle, 1000);
  assert.equal(battle.frame('white').controlPoints[0].progress, 0);
  assert.equal(battle.winner, null);
});

test('mode rewards apply the requested multipliers', () => {
  const originalRandom = Math.random;
  Math.random = () => 0.5;
  try {
    const standard = payout(true, 0);
    const blitz = payout(true, 0, false, 'blitz');
    const blind = payout(true, 0, false, 'blind');
    const strategy = payout(true, 0, false, 'strategy');
    assert.equal(blitz.delta, Math.round(standard.delta * 1.5));
    assert.equal(blitz.gain, Math.round(standard.gain * 1.5));
    assert.equal(blind.delta, standard.delta);
    assert.equal(blind.gain, standard.gain * 2);
    assert.equal(strategy.delta, standard.delta * 3);
    assert.equal(strategy.gain, standard.gain * 3);
  } finally {
    Math.random = originalRandom;
  }
});
