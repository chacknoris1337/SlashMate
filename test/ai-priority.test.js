import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../public/battle.js';
import { TYPES, TOWER, cellX, cellY } from '../public/rules.js';

const make = () =>
  new Battle({
    mode: 'standard',
    white: { deck: ['pawn', 'soldier', 'knight', 'bishop', 'rook'] },
    black: { deck: ['pawn', 'soldier', 'knight', 'bishop', 'rook'] },
  });

const advance = (b, ms) => {
  for (let i = 0; i < ms; i += 40) b.step(40);
};

const blackTower = (b) => b.towers.find((t) => t.side === 'black');

test('priority flags sit on the intended figures', () => {
  for (const type of ['rook', 'torpedo'])
    assert.equal(TYPES[type].prefer, 'tower', `${type} should march on the fortress`);
  for (const type of ['knight', 'samurai', 'amazon', 'dknight', 'checker', 'buffalo'])
    assert.equal(TYPES[type].prefer, 'units', `${type} should keep fighting enemies`);
  for (const type of ['soldier', 'bishop', 'camel', 'megaknight'])
    assert.equal(TYPES[type].prefer, undefined, `${type} should stay on the automatic rule`);
});

test('a figure hugging the fortress hits it instead of fresh spawns', () => {
  const b = make();
  const tower = blackTower(b);
  // The fortress sits inside the shooter's attack reach — the automatic
  // proximity rule must pick it over the spawn.
  const shooter = b.addUnit(tower.x, tower.y + TYPES.bishop.range + TOWER.radius - 12, 'white', 'bishop');
  const spawn = b.addUnit(shooter.x + 70, shooter.y, 'black', 'amazon');
  spawn.freeze(10000);
  assert.equal(shooter.target().kind, 'tower', 'the fortress right next door is the target');
  const towerHp = tower.hp;
  const spawnHp = spawn.hp;
  advance(b, 3200); // the bishop reloads every 2600 ms — at least one shot lands
  assert.ok(tower.hp < towerHp, 'the fortress takes the shots');
  assert.equal(spawn.hp, spawnHp, 'the spawn beside the shooter is left alone');
  // The same figure far from any fortress fights the army instead.
  const far = b.addUnit(cellX(2), cellY(8), 'white', 'bishop');
  const enemy = b.addUnit(cellX(3), cellY(8), 'black', 'knight');
  assert.equal(far.target().kind, 'unit', 'far from a fortress the enemy wins');
});

test('prefer: units keeps a knight fighting enemies at the fortress walls', () => {
  const b = make();
  const tower = blackTower(b);
  const knight = b.addUnit(tower.x, tower.y + TYPES.knight.range + TOWER.radius - 10, 'white', 'knight');
  const enemy = b.addUnit(knight.x + 60, knight.y, 'black', 'amazon');
  enemy.freeze(10000);
  assert.equal(knight.target().kind, 'unit', 'the enemy beside the knight wins over the fortress');
});

test('prefer: tower sends a rook at the fortress even with an enemy beside it', () => {
  const b = make();
  const rook = b.addUnit(cellX(2), cellY(8), 'white', 'rook');
  const enemy = b.addUnit(cellX(3), cellY(8), 'black', 'amazon');
  enemy.freeze(10000);
  assert.equal(rook.target().kind, 'tower', 'the fortress is hunted from afar');
});

test('a ramming rook strikes the fortress and ignores the guard', () => {
  const b = make();
  const tower = blackTower(b);
  const rook = b.addUnit(tower.x, tower.y + TYPES.rook.range + TOWER.radius - 10, 'white', 'rook');
  const guard = b.addUnit(rook.x + 45, rook.y, 'black', 'amazon');
  guard.freeze(10000);
  const towerHp = tower.hp;
  const guardHp = guard.hp;
  advance(b, 1200);
  assert.ok(tower.hp < towerHp, 'the fortress is rammed');
  assert.equal(guard.hp, guardHp, 'the guard beside the rook is ignored');
});

test('a soldier at the fortress walls strikes the fortress, not the spawn', () => {
  const b = make();
  const tower = blackTower(b);
  const soldier = b.addUnit(tower.x, tower.y + TYPES.soldier.range + TOWER.radius - 4, 'white', 'soldier');
  const spawn = b.addUnit(soldier.x + 50, soldier.y, 'black', 'amazon');
  spawn.freeze(10000);
  const towerHp = tower.hp;
  const spawnHp = spawn.hp;
  advance(b, 400);
  assert.ok(tower.hp < towerHp, 'the fortress is struck');
  assert.equal(spawn.hp, spawnHp, 'the spawn beside the soldier is left alone');
});

test('a camel hugging the fortress slashes it instead of the enemy', () => {
  const b = make();
  const tower = blackTower(b);
  const camel = b.addUnit(tower.x, tower.y + TYPES.camel.range + TOWER.radius - 8, 'white', 'camel');
  const enemy = b.addUnit(camel.x, camel.y - 50, 'black', 'amazon');
  enemy.freeze(10000);
  const towerHp = tower.hp;
  const enemyHp = enemy.hp;
  advance(b, 400);
  assert.ok(tower.hp < towerHp, 'the fortress is slashed first');
  assert.equal(enemy.hp, enemyHp, 'the enemy beside the camel is left alone');
});
