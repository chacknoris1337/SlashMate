import test from 'node:test';
import assert from 'node:assert/strict';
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
