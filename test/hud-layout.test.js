import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('match logo stays clear of the left-side menu and draw-offer buttons', async () => {
  const source = await readFile(new URL('../public/game.js', import.meta.url), 'utf8');
  assert.match(source, /this\.makeHudButton\(84, 24, 140, 40, '☰ Меню'/);
  assert.match(source, /this\.makeHudButton\(260, 24, 190, 40, 'Предложить ничью'/);
  assert.match(source, /magicText\(this, this\.uiX\(W \/ 2\), this\.uiY\(20\), 'SLASHMATE'/);
});

test('three saved decks can be switched from play and the inventory editor', async () => {
  const source = await readFile(new URL('../public/game.js', import.meta.url), 'utf8');
  assert.match(source, /DECK_PRESETS_KEY = 'cr_deck_presets_v1'/);
  assert.match(source, /buildDeckSelector\(468, c\)/);
  assert.match(source, /this\.buildDeckSelector\(116, c\)/);
  assert.match(source, /selectDeckPreset\(index\)/);
});

test('the match footer stays below the board and strategy zoom has direct controls', async () => {
  const source = await readFile(new URL('../public/game.js', import.meta.url), 'utf8');
  assert.match(source, /rectangle\(this\.uiX\(W \/ 2\), this\.uiY\(H - 72\), 8000, 144, 0x22262f\)/);
  assert.match(source, /const handCardWidth = 192;\s*const handCardStep = 212;/);
  assert.match(source, /rectangle\(x, y, handCardWidth, 128, 0x333a48\)/);
  assert.match(source, /this\.makeHudButton\(984, 158, 48, 38, '−'/);
  assert.match(source, /this\.makeHudButton\(1040, 158, 48, 38, '\+'/);
  assert.match(source, /this\.makeHudButton\(1132, 158, 128, 38, 'Подогнать'/);
  assert.match(source, /__buttonBaseScale = scale/);
});
