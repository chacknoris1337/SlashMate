import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../public/battle.js';
import { TYPES, cardConfig, cellX, cellY } from '../public/rules.js';

test('Master Copy has a capped stealth opener instead of an automatic kill', () => {
  const master = cardConfig('clone', true);
  assert.equal(master.hp, 58);
  assert.equal(master.dmg, 19);
  assert.equal(master.cd, 1000);
  assert.equal(master.backstab, 2.2);
  assert.equal(TYPES.clone.hp, 50);

  const battle = new Battle({
    mode: 'standard',
    white: { deck: ['clone'], masters: ['clone'] },
    black: { deck: ['pawn', 'rook'] },
  });
  const copy = battle.addUnit(cellX(7), cellY(7), 'white', 'clone');
  const pawn = battle.addUnit(cellX(8), cellY(7), 'black', 'pawn');
  const rook = battle.addUnit(cellX(8), cellY(8), 'black', 'rook');

  copy.dealDamage({ kind: 'unit', o: pawn }, copy.cfg.dmg, 0xffffff, false);
  assert.equal(pawn.hp, TYPES.pawn.hp - 42, 'the opener is strong, but no longer exceeds a basic pawn\'s health');
  assert.equal(copy.stealth, false, 'the opener still reveals the Copy');

  const secondCopy = battle.addUnit(cellX(6), cellY(7), 'white', 'clone');
  const rookHp = rook.hp;
  secondCopy.dealDamage({ kind: 'unit', o: rook }, secondCopy.cfg.dmg, 0xffffff, false);
  assert.equal(rook.hp, rookHp - 42, 'a durable target takes a meaningful but survivable hit');
  assert.ok(rook.hp > 0, 'a stealth opener can no longer kill a full-health heavy unit');
  assert.equal(secondCopy.stealth, false);
});
