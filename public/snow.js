// New Year snowfall: a foreground layer of drifting flakes over the battle
// field and the menu. Each flake is a plain non-interactive circle driven
// by two looping tweens (fall + sway), so taps always pass through to the
// UI underneath and no per-frame code runs in the scene update.
import { W, H } from './rules.js';

export function addSnow(scene, { count = 70, depth = 70 } = {}) {
  const flakes = [];
  for (let i = 0; i < count; i++) {
    const flake = scene.add
      .circle(
        Math.random() * W,
        -24 - Math.random() * H,
        1.6 + Math.random() * 2.6,
        0xffffff,
        0.3 + Math.random() * 0.5,
      )
      .setDepth(depth);
    // The start position sits above the screen, so each loop resets off-canvas.
    scene.tweens.add({
      targets: flake,
      y: H + 24,
      duration: 7000 + Math.random() * 9000,
      ease: 'Linear',
      repeat: -1,
    });
    scene.tweens.add({
      targets: flake,
      x: flake.x + (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 40),
      duration: 1600 + Math.random() * 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    flakes.push(flake);
  }
  return flakes;
}
