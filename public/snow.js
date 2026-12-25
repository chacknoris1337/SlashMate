// New Year snowfall: a foreground layer of drifting flakes over the battle
// field and the menu. Each flake is a plain non-interactive circle driven
// by two looping tweens (fall + sway), so taps always pass through to the
// UI underneath and no per-frame code runs in the scene update.
// `size` caps the flake radius, `speed` scales the fall and `alpha` caps the
// opacity, so scenes can layer slow, close-to-the-camera flakes on top.
import { W, H } from './rules.js';

export function addSnow(scene, { count = 70, depth = 70, size = 4.2, speed = 1, alpha = 0.8 } = {}) {
  const flakes = [],
    minR = size * (1.6 / 4.2);
  for (let i = 0; i < count; i++) {
    const flake = scene.add
      .circle(
        Math.random() * W,
        -24 - Math.random() * H,
        minR + Math.random() * (size - minR),
        0xffffff,
        alpha * (0.375 + Math.random() * 0.625),
      )
      .setDepth(depth);
    // The start position sits above the screen, so each loop resets off-canvas.
    scene.tweens.add({
      targets: flake,
      y: H + 24,
      duration: (7000 + Math.random() * 9000) / speed,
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
