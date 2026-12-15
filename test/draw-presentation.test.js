import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const gameSource = await readFile(new URL('../public/game.js', import.meta.url), 'utf8');
const spriteSource = await readFile(new URL('../public/sprites.js', import.meta.url), 'utf8');

test('the draw action is present in the shared match HUD, including solo games', () => {
  const buttonAt = gameSource.indexOf("this.makeHudButton(260, 24, 190, 40, 'Предложить ничью'");
  assert.ok(buttonAt >= 0, 'the draw button is available from the match HUD');
  assert.match(gameSource.slice(buttonAt, buttonAt + 700), /this\.net\.offerDraw\(\)/);
  assert.match(gameSource.slice(buttonAt, buttonAt + 700), /this\.aiDrawDesire/);
});

test('draw offers use a compact top overlay and do not pause local simulation', () => {
  const offerAt = gameSource.indexOf('  showDrawOffer(onAccept, onDecline) {');
  const offerEnd = gameSource.indexOf('\n  updatePanel(', offerAt);
  const offerUi = gameSource.slice(offerAt, offerEnd);
  assert.match(offerUi, /add\.container\(BX \/ 2, -70\)/);
  assert.match(offerUi, /320, 108/);
  assert.match(offerUi, /y: 230/);
  assert.doesNotMatch(offerUi, /setInteractive\(/, 'only its two buttons capture input');
  const localStart = gameSource.indexOf('      if (this.drawPrompt) {', gameSource.indexOf('  update(time, dt)'));
  const localEnd = gameSource.indexOf('      if (!this.yandexOpponent && !this.drawOfferUsed)', localStart);
  assert.doesNotMatch(gameSource.slice(localStart, localEnd), /\breturn\s*;/, 'the local fight keeps updating while the offer is open');
});

test('death knockback is short and sharp rather than a slow glide', () => {
  const fallAt = spriteSource.indexOf('  fall(event = {}) {');
  const fallEnd = spriteSource.indexOf('\n  kingAttack(', fallAt);
  const fall = spriteSource.slice(fallAt, fallEnd);
  assert.match(fall, /duration = Math\.round\(300 - lethalForce \* 80\)/);
  assert.match(fall, /ease: 'Expo\.easeOut'/);
  assert.match(fall, /fadeDuration = 170/);
});
