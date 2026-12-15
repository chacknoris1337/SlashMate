import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../public/battle.js';
import { CELL } from '../public/rules.js';

const create = () => new Battle({
  mode: 'strategy',
  white: { deck: ['peasant', 'pawn', 'knight', 'wall', 'freeze'] },
  black: { deck: ['peasant', 'pawn', 'knight', 'wall', 'freeze'] },
});

function advance(battle, ms) {
  for (let elapsed = 0; elapsed < ms; elapsed += 40) battle.step(Math.min(40, ms - elapsed));
}

test('both squad deployment strips accept placements for either player', () => {
  const battle = create();
  for (const side of ['white', 'black']) {
    for (const squad of [0, 1]) {
      const player = battle.players[side], zone = battle.squadZone(side, squad), card = player.hand[0];
      const cells = [];
      for (let r = 0; r < battle.rows; r++) for (let c = 0; c < battle.cols; c++) {
        if (Math.abs(battle.cellX(c) - zone.x) <= zone.halfW && Math.abs(battle.cellY(r) - zone.y) <= zone.halfH)
          cells.push({ c, r });
      }
      assert.ok(cells.length, `${side} squad ${squad} has at least one legal grid cell`);
      const { c, r } = cells.find(({ c, r }) => !battle.busy(c, r));
      assert.equal(battle.play(side, { rev: player.rev, slot: 0, card, c, r, squad }), null);
      advance(battle, 3600);
    }
  }
});

test('strategy rerolls the combat hand with an authoritative cooldown', () => {
  const battle = create();
  const player = battle.players.white;
  assert.equal(battle.play('white', { actionType: 'reroll', rev: player.rev }), null);
  assert.equal(player.hand.length, 3);
  assert.ok(player.hand.every((type) => !['wall', 'freeze'].includes(type)));
  assert.equal(battle.play('white', { actionType: 'reroll', rev: player.rev }), 'cooldown');
});

test('strategy construction is limited to clear cells near owned capture points', () => {
  const battle = create();
  const player = battle.players.white;
  const point = battle.controlPoints[0];
  const c = Math.floor((point.x - battle.bx) / CELL),
    r = Math.floor((point.y - battle.by) / CELL);
  assert.equal(battle.play('white', { actionType: 'build', buildType: 'wall', c, r, rev: player.rev }), 'buildZone');
  point.owner = 'white';
  assert.equal(battle.play('white', { actionType: 'build', buildType: 'wall', c, r, rev: player.rev }), null);
  assert.ok(battle.units.some((unit) => unit.side === 'white' && unit.type === 'wall'));
  assert.equal(battle.play('white', { actionType: 'build', buildType: 'tree', c: c + 1, r, rev: player.rev }), 'cooldown');
});

test('strategy move orders direct one squad and persist for its reinforcements', () => {
  const battle = create();
  const player = battle.players.white;
  const unit = battle.addUnit(battle.cellX(2), battle.cellY(18), 'white', 'peasant');
  unit.squad = 1;
  const x = unit.x;
  assert.equal(battle.play('white', { actionType: 'command', squad: 1, c: 16, r: 10, rev: player.rev }), null);
  assert.equal(battle.frame('white').orders[1].x, battle.cellX(16));
  advance(battle, 400);
  assert.notEqual(unit.x, x);
  const card = player.hand[0], zone = battle.squadZone('white', 1);
  const c = Math.floor((zone.x - battle.bx) / CELL), r = Math.floor((zone.y - battle.by) / CELL);
  assert.equal(battle.play('white', { rev: player.rev, slot: 0, card, c, r, squad: 1 }), null);
  const reinforcement = battle.units.find((candidate) => candidate.side === 'white' && candidate.id !== unit.id && candidate.squad === 1);
  assert.deepEqual(reinforcement.order, { x: battle.cellX(16), y: battle.cellY(10) });
});
