import { SFX } from './audio.js';
const darken = (hex) => {
  const r = Math.round(((hex >> 16) & 255) * 0.72),
    g = Math.round(((hex >> 8) & 255) * 0.72),
    b = Math.round((hex & 255) * 0.72);
  return (r << 16) | (g << 8) | b;
};
export function makeButton(s, x, y, w, h, label, cb, opts = {}) {
  const fill = opts.fill || 0x3a4560,
    stroke = opts.stroke || 0x8fd3ff,
    fs = opts.size || '28px';
  const box = s.add
    .rectangle(x, y, w, h, fill)
    .setName(label)
    .setStrokeStyle(4, stroke);
  // Touch-friendly hit padding: the visible box stays put while the tappable
  // region grows, without letting neighbouring buttons overlap ambiguously.
  const pad = opts.hitPad;
  if (pad) {
    const px = pad.x || 0,
      top = pad.top ?? pad.y ?? 0,
      bottom = pad.bottom ?? pad.y ?? 0;
    // Phaser tests hit areas against origin-normalised local coordinates
    // (local + displayOrigin), so the rect must start at the pad offset only.
    box.setInteractive(
      new Phaser.Geom.Rectangle(-px, -top, w + px * 2, h + top + bottom),
      Phaser.Geom.Rectangle.Contains,
    );
    box.input.useHandCursor = true;
  } else box.setInteractive({ useHandCursor: true });
  const txt = s.add
    .text(x, y, label, {
      fontFamily: 'Georgia, serif',
      fontSize: fs,
      color: opts.color || '#f4f7fb',
      stroke: opts.tstroke || '#000000',
      strokeThickness: opts.ts || 0,
    })
    .setOrigin(0.5);
  const pressFill = opts.press ?? darken(fill);
  let hover = false,
    pressed = false;
  const baseScale = () => box.__buttonBaseScale ?? box.scaleX ?? 1;
  const tweenTo = (mul) => {
    s.tweens.killTweensOf([box, txt]);
    s.tweens.add({ targets: [box, txt], scale: baseScale() * mul, duration: 80 });
  };
  box.on('pointerover', () => {
    hover = true;
    box.setFillStyle(opts.hover || 0x4c5c82);
    tweenTo(1.04);
  });
  box.on('pointerout', () => {
    hover = false;
    pressed = false;
    box.setFillStyle(fill);
    tweenTo(1);
  });
  box.on('pointerdown', () => {
    pressed = true;
    box.setFillStyle(pressFill);
    tweenTo(0.95);
    SFX.play('click');
    cb();
  });
  box.on('pointerup', () => {
    if (!pressed) return;
    pressed = false;
    box.setFillStyle(hover ? opts.hover || 0x4c5c82 : fill);
    tweenTo(hover ? 1.04 : 1);
  });
  if (opts.parent) opts.parent.add([box, txt]);
  return { box, txt };
}
