import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
globalThis.Phaser = {
  Cameras: { Scene2D: { Camera: { prototype: { shake() { return this; } } } } },
  GameObjects: { Container: class {} },
};
globalThis.window = { addEventListener() {} };
const { BattleView } = await import('../public/view.js');

test('rating events are forwarded to the match move-marker renderer', () => {
  const ratings = [],
    scene = { mode: 'standard', showRating: (...args) => ratings.push(args) },
    view = new BattleView(scene, 'white', false);
  const event = { kind: 'rating', x: 340, y: 420, grade: 'best', why: 'Опасная атака', side: 'white' };

  view.effect(event);

  assert.deepEqual(ratings, [[event, event.x, event.y]]);
});

test('move grades appear only as a short-lived board marker, without a top banner', async () => {
  const source = await readFile(new URL('../public/game.js', import.meta.url), 'utf8');
  const method = source.slice(source.indexOf('  showRating(rm, x, y) {'), source.indexOf('  ratingTotal() {'));
  assert.ok(method.includes('const c = this.add.container(cx, cy).setDepth(95)'));
  assert.ok(method.includes('delay: 1400'));
  assert.ok(method.includes('duration: 600'));
  assert.ok(!method.includes('moveRatingNotice'));
  assert.ok(!method.includes('this.add.container(W / 2, 76)'));
});
