import assert from 'node:assert/strict';
import { test } from 'node:test';
import { translateText } from '../public/i18n.js';

test('English locale translates settings, dynamic HUD text, game pieces and updates', () => {
  assert.equal(translateText('Настройки', 'en'), 'Settings');
  assert.equal(translateText('ТЕМП', 'en'), 'MOMENTUM');
  assert.equal(translateText('Побед: 12', 'en'), 'Wins: 12');
  assert.equal(translateText('Канцлер · Драконбишоп', 'en'), 'Chancellor · Dragonbishop');
  assert.equal(translateText('Новые рецепты крафта', 'en'), 'New crafting recipes');
  assert.equal(
    translateText('Покупайте карточки за жетоны: цена зависит от силы фигуры. Для мастерства нужно 2–4 повтора, в зависимости от редкости.', 'en'),
    'Buy cards with tokens: the price depends on the piece’s strength. Mastery requires 2–4 duplicates, depending on rarity.',
  );
  assert.equal(translateText('Шанс получить 2 карточки из ящика: 25%. Шансы фигур: пешка', 'en'), 'Chance to get 2 cards from a crate: 25%. Piece odds: пешка');
  assert.equal(translateText('Настройки', 'ru'), 'Настройки');
});
