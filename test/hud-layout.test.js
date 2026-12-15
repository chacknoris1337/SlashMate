import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('match logo stays clear of the left-side menu and draw-offer buttons', async () => {
  const source = await readFile(new URL('../public/game.js', import.meta.url), 'utf8');
  assert.match(source, /this\.makeHudButton\(84, 24, 140, 40, '☰ Меню'/);
  assert.match(source, /this\.makeHudButton\(260, 24, 190, 40, 'Предложить ничью'/);
  assert.match(source, /magicText\(this, this\.uiX\(W \/ 2\), this\.uiY\(20\), 'SLASHMATE'/);
});
