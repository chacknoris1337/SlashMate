import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const game = await readFile(new URL('../public/game.js', import.meta.url), 'utf8');
const onlineUi = await readFile(new URL('../public/online-ui.js', import.meta.url), 'utf8');

test('lobby presents one multiplayer button and the picker offers exactly 1v1, FFA4, and 2v2', () => {
  assert.match(game, /startLabel\('Мультиплеер'\),[\s\S]{0,180}openMultiplayerModes\(\)/);
  assert.match(game, /multiplayerModePanel\(this,[\s\S]*?format === 'duel' \? null : \{ format \}/);
  assert.match(onlineUi, /button\(-220, -45, '1 на 1',[\s\S]*?choose\('duel'\)/);
  assert.match(onlineUi, /button\(0, -45, 'FFA · 4 игрока',[\s\S]*?choose\('ffa4'\)/);
  assert.match(onlineUi, /button\(220, -45, '2 на 2',[\s\S]*?choose\('teams4'\)/);
});
