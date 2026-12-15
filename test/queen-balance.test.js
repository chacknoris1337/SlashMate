import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../public/battle.js';
import { TYPES, cardConfig, cellX, cellY } from '../public/rules.js';

test('Master Queen keeps its tank-and-burst identity without overwhelming solo damage', () => {
  const base = TYPES.queen;
  const master = cardConfig('queen', true);

  assert.equal(base.hp, 919);
  assert.equal(base.circleDmg, 44);
  assert.equal(master.hp, 1030);
  assert.equal(master.circleDmg, 46);
  assert.equal(master.pistolRange, 230);
  assert.equal(master.pistolDmg, 9);
  assert.equal(master.pistolCd, 1800);
  assert.equal(master.smgBurst, 6);
  assert.ok((master.circleDmg / base.cd) * 1000 < 52, 'master melee pressure stays below 52 DPS');
  assert.ok((master.pistolDmg * master.smgBurst / master.pistolCd) * 1000 < 31, 'master burst pressure stays below 31 DPS');

  const battle = new Battle({
    mode: 'standard',
    white: { deck: ['queen'], masters: ['queen'] },
    black: { deck: ['rook'] },
  });
  const queen = battle.addUnit(cellX(7), cellY(7), 'white', 'queen');
  const target = battle.addUnit(queen.x + 100, queen.y, 'black', 'rook');
  const shots = [];
  queen.shoot = (_target, damage) => shots.push(damage);

  queen.queenAI({ kind: 'unit', o: target, d: 100 }, 16);
  assert.equal(queen.burst, 6, 'a master burst is limited to six rounds');
  for (let i = 0; i < 6; i++) queen.queenAI({ kind: 'unit', o: target, d: 100 }, 85);
  assert.deepEqual(shots, Array(6).fill(9));
  assert.equal(queen.burst, 0);
  assert.ok(queen.cfg.hp < 1149, 'master health no longer grants the former 25% boost');
  assert.ok(queen.cfg.circleDmg < 55, 'master area damage is restrained');
  assert.ok(queen.cfg.pistolRange < 260, 'opponents can close distance more safely');
});
