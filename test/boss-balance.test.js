import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { TYPES } from '../public/rules.js';

const source = await readFile(new URL('../public/solo.js', import.meta.url), 'utf8');

test('Dragon King damage and reach are constrained to a beatable leadership threat', () => {
  assert.ok(TYPES.dragonking.hp <= 750);
  assert.ok(TYPES.dragonking.flameDmg <= 26);
  assert.ok(TYPES.dragonking.flameBurn <= 5);
  assert.ok(TYPES.dragonking.flameRange <= 240);
});

test('Engine 32 carries and prioritizes a freeze counter against an enemy leader', () => {
  assert.match(source, /id: 'engine32'[\s\S]*?deck: \['queen', 'rook', 'bishop', 'wizard', 'knight', 'freeze'\]/);
  assert.match(source, /counterFreeze = counterLeader \? aiHand\.findIndex\(\(type, index\) => type === 'freeze' && affordable\.includes\(index\)\)/);
  assert.match(source, /type === 'freeze' && counterLeader\s*\?\s*counterLeader/);
  assert.match(source, /counterLeader && counterLeader\.frozenT <= 100[\s\S]*?zoneBurst\(counterLeader\.x, counterLeader\.y, 'freeze', 'black'\)/);
});

test('boss attacks prioritize active enemy leaders over random low-value targets', () => {
  assert.match(source, /foes\.find\(\(unit\) => isLeader\(unit\.type\)\) \|\| Phaser\.Utils\.Array\.GetRandom\(foes\)/);
});
