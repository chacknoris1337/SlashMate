import { SFX } from './audio.js';
export function makeButton(s, x, y, w, h, label, cb, opts = {}) {
  const fill = opts.fill || 0x3a4560,
    stroke = opts.stroke || 0x8fd3ff,
    fs = opts.size || '28px';
  const box = s.add
    .rectangle(x, y, w, h, fill)
    .setName(label)
    .setStrokeStyle(4, stroke)
    .setInteractive({ useHandCursor: true });
  const txt = s.add
    .text(x, y, label, {
      fontFamily: 'Georgia, serif',
      fontSize: fs,
      color: opts.color || '#f4f7fb',
      stroke: opts.tstroke || '#000000',
      strokeThickness: opts.ts || 0,
    })
    .setOrigin(0.5);
  box.on('pointerover', () => {
    box.setFillStyle(opts.hover || 0x4c5c82);
    const scale = box.__buttonBaseScale ?? box.scaleX ?? 1;
    s.tweens.killTweensOf([box, txt]);
    s.tweens.add({ targets: [box, txt], scale: scale * 1.04, duration: 100 });
  });
  box.on('pointerout', () => {
    box.setFillStyle(fill);
    const scale = box.__buttonBaseScale ?? box.scaleX ?? 1;
    s.tweens.killTweensOf([box, txt]);
    s.tweens.add({ targets: [box, txt], scale, duration: 100 });
  });
  box.on('pointerdown', () => {
    SFX.play('click');
    cb();
  });
  if (opts.parent) opts.parent.add([box, txt]);
  return { box, txt };
}
