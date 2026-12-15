import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('mastery outline is rendered around battlefield models, not collection cards', async () => {
  const [spriteSource, gameSource] = await Promise.all([
    readFile(new URL('../public/sprites.js', import.meta.url), 'utf8'),
    readFile(new URL('../public/game.js', import.meta.url), 'utf8'),
  ]);
  assert.match(spriteSource, /this\.masterOutline = master[\s\S]*setTintFill\(0xb36cff\)/);
  assert.match(spriteSource, /this\.masterAdornment = master \? this\.makeMasterAdornment/);
  assert.match(spriteSource, /this\.type === 'queen'/);
  assert.match(spriteSource, /this\.type === 'clone'/);

  const cardStart = gameSource.indexOf('  card(x, y, w, h, type, o = {}) {');
  const cardEnd = gameSource.indexOf('\n  buildClans()', cardStart);
  const cardSource = gameSource.slice(cardStart, cardEnd);
  assert.doesNotMatch(cardSource, /mst \? 0xb44cff/);
  assert.doesNotMatch(cardSource, /rectangle\(x, y, w \+ 10, h \+ 10\)/);
});
