import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../public/battle.js';
import { CELL, TYPES, cardConfig, cellX, cellY } from '../public/rules.js';

test('Buffalo has a lower solo carry ceiling while keeping its charge-and-bow role', () => {
  const cfg = TYPES.buffalo;
  assert.equal(cfg.cost, 9);
  assert.equal(cfg.hp, 360);
  assert.equal(cfg.speed, 78);
  assert.equal(cfg.dmg, 32);
  assert.equal(cfg.cd, 2200);
  assert.equal(cfg.bowDmg, 17);
  assert.equal(cfg.bowCd, 2300);
  assert.ok((cfg.bowDmg / cfg.bowCd) * 1000 < 8, 'base bow DPS stays below 8');

  const master = cardConfig('buffalo', true);
  assert.equal(master.bowDmg, 24);
  assert.equal(master.bowCd, 1800);
  assert.ok((master.bowDmg / master.bowCd) * 1000 < 14, 'master bow DPS stays below 14');
  assert.ok(master.knock < 3 * CELL, 'master knockback remains below three cells');

  const battle = new Battle({
    mode: 'standard',
    white: { deck: ['buffalo'] },
    black: { deck: ['rook'] },
  });
  const buffalo = battle.addUnit(cellX(7), cellY(7), 'white', 'buffalo');
  const target = battle.addUnit(cellX(7) + 35, cellY(7), 'black', 'rook');
  buffalo.chargeSpeed = buffalo.cfg.speed * 1.8;
  buffalo.bowCd = 5000;
  buffalo.buffaloAI({ kind: 'unit', o: target, d: 35 }, 40);

  assert.equal(target.hp, TYPES.rook.hp - 53, 'maximum ram hit is capped at 53 instead of 99');
  assert.equal(buffalo.ramWait, cfg.cd, 'the longer charge cooldown applies after contact');
});
