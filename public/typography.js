// SlashMate's own display treatment: bold Cyrillic display type, warm enamel,
// chunky dark edging and a small raised shadow. Kept to headings and callouts.
export function magicText(scene, x, y, value, style = {}) {
  const size = Number.parseFloat(style.fontSize) || 32;
  const colors = style.magicColors || ['#fff6d7', '#ffd374', '#d88c36'];
  const stroke = style.stroke || '#382116';
  const thickness = style.strokeThickness ?? Math.max(3, Math.round(size * 0.105));
  const rest = { ...style };
  for (const key of ['magicColors', 'fontFamily', 'fontStyle', 'fontSize', 'stroke', 'strokeThickness']) {
    delete rest[key];
  }
  const text = scene.add.text(x, y, value, {
    ...rest,
    fontFamily: 'Russo One',
    fontStyle: 'normal',
    fontSize: size + 'px',
    color: colors[Math.floor(colors.length / 2)],
    stroke,
    strokeThickness: thickness,
  });
  text.setShadow(
    0,
    Math.max(2, size * 0.055),
    style.shadowColor || '#a45125',
    Math.max(2, size * 0.16),
    true,
    true,
  );
  try {
    const fill = text.context.createLinearGradient(0, 0, 0, text.height);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    text.setFill(fill);
  } catch (error) {}
  return text;
}
