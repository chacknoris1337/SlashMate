import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cellAt, placementBlocked, inDeploymentZone, BX, BY, CELL, COLS, ROWS } from '../public/rules.js';

const board = { bx: BX, by: BY, cell: CELL, cols: COLS, rows: ROWS };

test('cellAt maps world points to board cells and rejects everything outside', () => {
  assert.deepEqual(cellAt(BX + 3 * CELL + CELL / 2, BY + 4 * CELL + CELL / 2, board), { c: 3, r: 4 });
  assert.deepEqual(cellAt(BX, BY, board), { c: 0, r: 0 }, 'the top-left corner starts cell 0,0');
  assert.equal(cellAt(BX - 1, BY + CELL, board), null, 'left of the board');
  assert.equal(cellAt(BX + COLS * CELL, BY + CELL, board), null, 'right of the board');
  assert.equal(cellAt(BX + CELL, BY - 1, board), null, 'above the board');
  assert.equal(cellAt(BX + CELL, BY + ROWS * CELL, board), null, 'below the board');
  assert.equal(cellAt(NaN, BY, board), null, 'degenerate pointer');
  assert.equal(cellAt(0, 0, null), null, 'missing board config');
});

test('placementBlocked matches Battle.play occupancy rules', () => {
  const unitAt = (c, r) => [{ x: BX + (c + 0.5) * CELL, y: BY + (r + 0.5) * CELL }];
  assert.equal(placementBlocked([], 5, 5, 'soldier'), false, 'an empty cell is free');
  assert.equal(placementBlocked(unitAt(5, 5), 5, 5, 'soldier'), true, 'a standing unit blocks its cell');
  assert.equal(placementBlocked([{ ...unitAt(5, 5)[0], dead: true }], 5, 5, 'soldier'), false, 'a corpse does not');
  assert.equal(placementBlocked(unitAt(5, 5), 6, 5, 'soldier'), false, 'the neighbour cell stays free');
  assert.equal(placementBlocked(unitAt(5, 5), 5, 5, 'freeze'), false, 'spells ignore occupancy');
  assert.equal(placementBlocked(unitAt(5, 5), 5, 5, 'reserve'), false, 'squad pieces ignore occupancy');
  assert.equal(placementBlocked(unitAt(6, 5), 5, 5, 'wall'), true, 'a wall needs both of its cells clear');
  assert.equal(placementBlocked(unitAt(5, 5), 5, 5, 'wall'), true, 'a wall needs its own cell clear too');
  assert.equal(placementBlocked([], 5, 5, 'wall'), false, 'a wall fits in two empty cells');
  assert.equal(placementBlocked(unitAt(0, 0), COLS - 1, 0, 'wall'), false, 'the edge wall clamps its span');
});

test('inDeploymentZone keeps the exact Battle.play half-board rule', () => {
  assert.equal(inDeploymentZone('duel', 'white', COLS, ROWS, 3, ROWS / 2 - 1), false, 'white cannot deploy on the enemy half');
  assert.equal(inDeploymentZone('duel', 'white', COLS, ROWS, 3, ROWS / 2), true, 'white deploys on its own half');
  assert.equal(inDeploymentZone('duel', 'black', COLS, ROWS, 3, ROWS / 2), false, 'black cannot deploy on the enemy half');
  assert.equal(inDeploymentZone('duel', 'black', COLS, ROWS, 3, ROWS / 2 - 1), true, 'black deploys on its own half');
  assert.equal(inDeploymentZone('ffa4', 'nw', COLS, ROWS, 1, 1), true, 'the nw corner is nw territory');
  assert.equal(inDeploymentZone('ffa4', 'nw', COLS, ROWS, COLS - 1, 1), false, 'the ne corner is not nw territory');
  assert.equal(inDeploymentZone('ffa4', 'se', COLS, ROWS, COLS - 1, ROWS - 1), true, 'the se corner is se territory');
  assert.equal(inDeploymentZone('teams4', 'sw', COLS, ROWS, 1, ROWS - 1), true, 'the sw corner is sw territory');
});

const [gameSource, buttonsSource, indexSource] = await Promise.all([
  readFile(new URL('../public/game.js', import.meta.url), 'utf8'),
  readFile(new URL('../public/buttons.js', import.meta.url), 'utf8'),
  readFile(new URL('../public/index.html', import.meta.url), 'utf8'),
]);

test('a pressed card can turn into a drag-to-place gesture', () => {
  assert.match(gameSource, /this\.cardDrag = \{ id: p\.id, slot: i, x: p\.x, y: p\.y, moved: false, wasSelected \}/);
  assert.match(gameSource, /this\.input\.on\('pointermove', \(p\) => this\.dragMove\(p\)\)/);
  assert.match(gameSource, /this\.input\.on\('pointerup', \(p\) => this\.dragEnd\(p\)\)/);
  assert.match(gameSource, /if \(d\.moved && !onCard && this\.selected === d\.slot\) \{\n\s+\/\/ In strategy mode the tile's own pointerup already placed the order\./);
  assert.match(gameSource, /this\.dragMark[\s\S]{0,160}?setStrokeStyle\(5, ok \? 0x7be39a : 0xff6a6a\)/);
  assert.match(gameSource, /if \(onCard && d\.wasSelected && this\.selected === d\.slot\) \{\n\s+this\.selected = -1;/, 'a second tap on the selected card deselects it');
});

test('legal cells glow for touch players while a card is selected', () => {
  assert.match(gameSource, /this\.cellHi\[r\]\[c\] = this\.add\s+\.rectangle\(bx \+ c \* cell \+ cell \/ 2, by \+ r \* cell \+ cell \/ 2, cell - 10, cell - 10, 0x7be39a, 0\.16\)/);
  assert.match(gameSource, /cellHi\[r\]\[c\]\.setVisible\(enabled && this\.canPlaceHint\(c, r\)\)/);
  assert.match(gameSource, /const cellPos = cellAt\(px, py, this\.boardConfig\);/, 'place() resolves cells through the shared helper');
  assert.match(gameSource, /return !placementBlocked\(frame\.units, c, r, type, cols\);/);
});

test('the camera fits inside the phone safe-area insets', () => {
  assert.match(indexSource, /padding-left: env\(safe-area-inset-left, 0px\)/);
  assert.match(indexSource, /id="safe-probe"/);
  assert.match(gameSource, /function camFit\(s\) \{\n\s+const w = s\.scale\.width,[\s\S]*?SAFE\.l \* dpr/);
  assert.match(gameSource, /cam\.setZoom\(fit\.zoom\);\n\s+cam\.centerOn\(fit\.cx, fit\.cy\);/);
  assert.match(gameSource, /applyStrategyZoom\(\) \{\n\s+const fit = camFit\(this\);/);
});

test('buttons press visibly and grow their touch hit area', () => {
  assert.match(buttonsSource, /box\.setFillStyle\(pressFill\);\n\s+tweenTo\(0\.95\);/);
  assert.match(buttonsSource, /box\.on\('pointerup', \(\) => \{\n\s+if \(!pressed\) return;/);
  // Phaser tests hit areas against origin-normalised coordinates (local +
  // displayOrigin), so the padded rect starts at the pad offset only.
  assert.match(buttonsSource, /new Phaser\.Geom\.Rectangle\(-px, -top, w \+ px \* 2, h \+ top \+ bottom\)/);
  assert.match(
    gameSource,
    /addMute\(this, this\.uiX\(W - 90\), this\.uiY\(653\), \{ x: 10, top: 37, bottom: 11 \}\)/,
    'the battle mute button owns a non-overlapping band',
  );
  assert.match(gameSource, /addMute\(this, W - 90, 26, \{ top: 6, bottom: 2, x: 8 \}\)/, 'the lobby rail is padded too');
});

test('a successful placement gives a short vibration where supported', () => {
  assert.match(gameSource, /const haptic = \(ms\) => \{[\s\S]*?navigator\.vibrate\(ms\)/);
  assert.match(gameSource, /haptic\(10\);\n\s+if \(this\.yandexMatch\)/);
  assert.match(gameSource, /SFX\.play\('deny'\);\n\s+haptic\(18\);/);
});
