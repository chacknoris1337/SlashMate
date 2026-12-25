import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('in-game news announces cloud accounts, shared ELO, and immediate match results', async () => {
  const [game, locale] = await Promise.all([
    readFile(new URL('../public/game.js', import.meta.url), 'utf8'),
    readFile(new URL('../public/i18n.js', import.meta.url), 'utf8'),
  ]);
  for (const headline of ['Аккаунты и общий ELO', 'Результат матча без задержки', 'Снег, шапки и подарки', 'НОВОГОДНИЙ ИВЕНТ']) {
    assert.ok(game.includes(headline), `Missing news item: ${headline}`);
    assert.ok(locale.includes(headline), `Missing English translation for: ${headline}`);
  }
  assert.ok(game.includes('Сохраняйте прогресс в облаке'));
  assert.ok(locale.includes('Save your progress in the cloud'));
});
