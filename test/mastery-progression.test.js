import test from 'node:test';
import assert from 'node:assert/strict';
import { MASTER, THREAT, TYPES, masterCardPrice, masteryCardsNeeded } from '../public/rules.js';

test('mastery card prices follow combat strength rather than collection rarity', () => {
  for (const type of Object.keys(MASTER)) {
    const threat = THREAT[type] > 0 ? THREAT[type] : (TYPES[type]?.cost || 0) / 5;
    assert.equal(masterCardPrice(type), Math.max(1, Math.round(threat * 3)));
  }
  assert.ok(masterCardPrice('queen') > masterCardPrice('clone'), 'the stronger common Queen card costs more than the rarer but weaker Copy');
  assert.ok(masterCardPrice('amazon') > masterCardPrice('peasant'));
});

test('rarer figures need fewer duplicate cards to evolve into mastery', () => {
  assert.equal(masteryCardsNeeded('pawn'), 4);
  assert.equal(masteryCardsNeeded('camel'), 3);
  assert.equal(masteryCardsNeeded('amazon'), 2);

  const masterable = Object.keys(MASTER).sort((a, b) => TYPES[a].rarity - TYPES[b].rarity);
  for (let i = 1; i < masterable.length; i++) {
    assert.ok(
      masteryCardsNeeded(masterable[i]) <= masteryCardsNeeded(masterable[i - 1]),
      `${masterable[i]} should not need more duplicates than a lower-rarity figure`,
    );
  }
});
