import test from 'node:test';
import assert from 'node:assert/strict';
import { clearStarterMasteryForCraft } from '../public/crafting.js';

test('crafting a starter figure clears its mastery unlock and duplicate progress', () => {
  const mastery = {
    dups: { knight: 3, queen: 1, ferz: 2 },
    done: new Set(['knight', 'queen']),
    use: new Set(['knight', 'queen']),
  };

  assert.equal(clearStarterMasteryForCraft(mastery, 'knight', ['pawn', 'knight', 'bishop', 'rook', 'queen']), true);
  assert.equal(mastery.done.has('knight'), false);
  assert.equal(mastery.use.has('knight'), false);
  assert.equal(Object.hasOwn(mastery.dups, 'knight'), false);
  assert.equal(mastery.done.has('queen'), true);
  assert.equal(mastery.use.has('queen'), true);
  assert.equal(mastery.dups.queen, 1);
});

test('non-starter crafting sacrifices do not change mastery', () => {
  const mastery = { dups: { ferz: 2 }, done: new Set(['ferz']), use: new Set(['ferz']) };
  assert.equal(clearStarterMasteryForCraft(mastery, 'ferz', ['pawn', 'knight', 'bishop', 'rook', 'queen']), false);
  assert.equal(mastery.done.has('ferz'), true);
  assert.equal(mastery.use.has('ferz'), true);
  assert.equal(mastery.dups.ferz, 2);
});
