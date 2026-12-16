import test from 'node:test';
import assert from 'node:assert/strict';
import { clearStarterMasteryForCraft, findCraftRecipe } from '../public/crafting.js';

test('shared ingredient pairs fall through to the first unowned result', () => {
  // amazon and chancellor are both craft-only and both use queen + knight;
  // the lookup must not leave the later recipe shadowed by the earlier one.
  const recipes = [
    { res: 'amazon', a: 'queen', b: 'knight' },
    { res: 'chancellor', a: 'queen', b: 'knight' },
    { res: 'dknight', a: 'knight', b: 'knight' },
    { res: 'torpedo', a: 'rook', b: 'fire' },
  ];
  const none = new Set();
  const withAmazon = new Set(['amazon']);
  const withBoth = new Set(['amazon', 'chancellor']);

  assert.equal(findCraftRecipe(recipes, 'queen', 'knight', none), 0, 'fresh profile gets the earliest result');
  assert.equal(findCraftRecipe(recipes, 'knight', 'queen', withAmazon), 1, 'owning amazon unlocks the chancellor fallthrough');
  assert.equal(findCraftRecipe(recipes, 'queen', 'knight', withBoth), 0, 'every result owned keeps the old already-have deny');
  assert.equal(findCraftRecipe(recipes, 'knight', 'knight', none), 2, 'unique pairs behave like findIndex');
  assert.equal(findCraftRecipe(recipes, 'rook', 'fire', none), 3, 'order-independent pair match');
  assert.equal(findCraftRecipe(recipes, 'bishop', 'pawn', none), -1, 'unknown pair stays unmatched');
  assert.equal(findCraftRecipe(recipes, 'queen', 'knight', undefined), 0, 'missing ownership set falls back safely');
});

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
