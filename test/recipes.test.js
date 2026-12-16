import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { TYPES } from '../public/rules.js';

const gameSource = await readFile(new URL('../public/game.js', import.meta.url), 'utf8');

test('requested crafting recipes use the specified ingredients', () => {
  const recipes = gameSource.slice(gameSource.indexOf('const RECIPES = ['), gameSource.indexOf('];', gameSource.indexOf('const RECIPES = [')));
  const expected = {
    chancellor: ['queen', 'knight'],
    grasshopper: ['jumper', 'jumppot'],
    dabbaba: ['archer', 'stonegen'],
    torpedo: ['rook', 'fire'],
    dragonbishop: ['angel', 'fire'],
    archbishop: ['bishop', 'peasant'],
  };

  for (const [result, [a, b]] of Object.entries(expected)) {
    assert.match(recipes, new RegExp(`\\{ res: '${result}', a: '${a}', b: '${b}' \\}`), `${result} recipe`);
  }
});

test('Chancellor and Dragonbishop can only be obtained through crafting', () => {
  assert.equal(TYPES.chancellor.craftOnly, true);
  assert.equal(TYPES.dragonbishop.craftOnly, true);
});

test('the crafting lookup delegates to the shared-pair fallthrough', () => {
  assert.match(gameSource, /return findCraftRecipe\(RECIPES, a, b, owned\)/);
  assert.doesNotMatch(gameSource, /RECIPES\.findIndex\(\(r\) => \(r\.a === a && r\.b === b\)/);
});
