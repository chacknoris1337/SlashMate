import assert from 'node:assert/strict';
import { test } from 'node:test';
import { translateText } from '../public/i18n.js';

test('English locale translates settings, dynamic HUD text, game pieces and updates', () => {
  assert.equal(translateText('Настройки', 'en'), 'Settings');
  assert.equal(translateText('ТЕМП', 'en'), 'MOMENTUM');
  assert.equal(translateText('Побед: 12', 'en'), 'Wins: 12');
  assert.equal(translateText('Канцлер · Драконбишоп', 'en'), 'Chancellor · Dragonbishop');
  assert.equal(translateText('Новые рецепты крафта', 'en'), 'New crafting recipes');
  assert.equal(translateText('Настройки', 'ru'), 'Настройки');
});
