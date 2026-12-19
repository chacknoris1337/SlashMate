import { CELL, BX, BY, BW, H, W, ROWS, COLS } from './rules.js';
import { SFX, SETTINGS } from './audio.js';
import { magicText } from './typography.js';

export class Effects extends Phaser.Scene {
  banner(text) {
    const t = magicText(this, W / 2, H / 2 - 40, text, {
      fontSize: '44px',
      magicColors: ['#fff4c2', '#ffd166', '#b5752d'],
      stroke: '#211810',
      strokeThickness: 8,
    })
      .setOrigin(0.5)
      .setDepth(60);
    this.tweens.add({
      targets: t,
      scale: { from: 0.5, to: 1 },
      alpha: { from: 0, to: 1 },
      duration: 300,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: t,
          alpha: 0,
          y: t.y - 30,
          delay: 1100,
          duration: 500,
          onComplete: () => t.destroy(),
        });
      },
    });
  }
  setupFog(format = 'duel', side = 'white') {
    this.fogCells = [];
    this.fogFormat = format;
    this.fogSide = side;
    this.fogBoard = this.boardConfig || { cols: COLS, rows: ROWS, bx: BX, by: BY, cell: CELL };
    const { cols, rows, bx, by, cell } = this.fogBoard;
    const visibleRows = this.mode === 'strategy' ? rows : format === 'duel' ? rows / 2 : rows;
    const startRow = this.mode === 'strategy' ? 0 : 0;
    for (let r = startRow; r < visibleRows; r++)
      for (let c = 0; c < cols; c++) {
        const x = bx + c * cell + cell / 2,
          y = by + r * cell + cell / 2;
        const rc = this.add.rectangle(x, y, cell + 1, cell + 1, 0x0b0f1a, 0.96).setDepth(47);
        this.fogCells.push({ rc, x, y, a: 0.96 });
      }
    this.fogCache = { sources: [] };
  }
  fogUpdate(dt) {
    const srcs = this.fogCache.sources,
      R = CELL * 3.5,
      R2 = R * R,
      k = Math.min(1, dt * 0.01),
      { cols, rows, bx, by, cell } = this.fogBoard,
      cx = bx + (cols * cell) / 2,
      cy = by + (rows * cell) / 2,
      home = this.mode === 'strategy'
        ? [cx, by + rows * cell - CELL * 1.1]
        : this.fogFormat === 'duel' ? null : ({
            nw: [bx + CELL * 1.1, by + CELL * 1.1],
            ne: [bx + cols * cell - CELL * 1.1, by + CELL * 1.1],
            se: [bx + cols * cell - CELL * 1.1, by + rows * cell - CELL * 1.1],
            sw: [bx + CELL * 1.1, by + rows * cell - CELL * 1.1],
          })[this.fogSide];
    const hx = home ? home[0] : null,
      hy = home ? home[1] : null;
    for (const f of this.fogCells) {
      // Own territory depends only on the home point — cached per cell.
      if (f._ownHx !== hx || f._ownHy !== hy) {
        f._ownHx = hx;
        f._ownHy = hy;
        f.own = hx !== null && (f.x - cx) * (hx - cx) + (f.y - cy) * (hy - cy) >= 0;
      }
      let vis = f.own;
      if (!vis) {
        for (const source of srcs) {
          const dx = source.x - f.x,
            dy = source.y - f.y;
          if (dx * dx + dy * dy <= R2) {
            vis = true;
            break;
          }
        }
      }
      f.a += ((vis ? 0 : 0.96) - f.a) * k;
      f.rc.setAlpha(f.a);
    }
  }
  throwPotion(x, y, side, type) {
    const sy = side === 'white' ? H - 150 : 40,
      sx = Phaser.Math.Clamp(x + Phaser.Math.Between(-220, 220), BX, BX + BW);
    const fl = this.add
      .image(sx, sy, 'white_' + type)
      .setDisplaySize(46, 46)
      .setDepth(60);
    SFX.play('thrust');
    this.tweens.add({
      targets: fl,
      x: x,
      y: y,
      angle: 540,
      duration: 520,
      ease: 'Quad.easeOut',
      onComplete: () => {
        fl.destroy();
      },
    });
  }
  drawZone(x, y, type) {
    const col = type === 'freeze' ? 0x4aa8ff : type === 'fire' ? 0xa84dff : 0x4cd964,
      half = CELL * 1.5;
    const g = this.add
      .rectangle(x, y, half * 2, half * 2, col, 0.2)
      .setStrokeStyle(4, col, 0.95)
      .setDepth(3);
    this.tweens.add({ targets: g, alpha: { from: 0.6, to: 1 }, duration: 500, yoyo: true, repeat: -1 });
    this.shock(x, y, half * 1.6, col);
    this.fx(x, y, col);
    SFX.play('crate');
    for (let i = 0; i < 14; i++) {
      const c = this.add
        .circle(
          x + Phaser.Math.Between(-20, 20),
          y + Phaser.Math.Between(-20, 20),
          Phaser.Math.Between(3, 7),
          col,
          0.9,
        )
        .setDepth(45);
      this.tweens.add({
        targets: c,
        x: c.x + Phaser.Math.Between(-90, 90),
        y: c.y + Phaser.Math.Between(-90, 90),
        alpha: 0,
        duration: 600,
        onComplete: () => c.destroy(),
      });
    }
    return { type, x, y, half, g, pt: 0 };
  }
  updateZone(z, dt) {
    z.pt -= dt;
    if (z.pt <= 0) {
      z.pt = 130;
      const col = z.type === 'freeze' ? 0xdff4ff : z.type === 'fire' ? 0xd9a0ff : 0x7bff9a;
      const c = this.add
        .circle(
          z.x + Phaser.Math.Between(-z.half, z.half),
          z.y + Phaser.Math.Between(-z.half, z.half),
          Phaser.Math.Between(2, 5),
          col,
          0.8,
        )
        .setDepth(30);
      this.tweens.add({
        targets: c,
        y: c.y - Phaser.Math.Between(20, 50),
        alpha: 0,
        duration: 700,
        onComplete: () => c.destroy(),
      });
    }
  }
  aoeBlast(x, y, r) {
    SFX.play('spin');
    this.shock(x, y, r * 1.1, 0xb36cff);
    this.shock(x, y, r * 0.65, 0xffffff);
    this.fx(x, y, 0xb36cff);
    for (let i = 0; i < 12; i++) {
      const c = this.add
        .circle(
          x + Phaser.Math.Between(-20, 20),
          y + Phaser.Math.Between(-10, 10),
          Phaser.Math.Between(3, 6),
          Phaser.Math.RND.pick([0xb36cff, 0xe0b0ff, 0xffffff]),
          0.9,
        )
        .setDepth(46);
      this.tweens.add({
        targets: c,
        y: c.y - Phaser.Math.Between(30, 80),
        x: c.x + Phaser.Math.Between(-40, 40),
        alpha: 0,
        duration: Phaser.Math.Between(500, 800),
        onComplete: () => c.destroy(),
      });
    }
    this.cameras.main.shake(100, 0.003);
  }
  fx(x, y, c) {
    const r = this.add.circle(x, y, 5, c, 0.85);
    r.setDepth(40);
    this.tweens.add({ targets: r, radius: 22, alpha: 0, duration: 220, onComplete: () => r.destroy() });
    for (let i = 0; i < 6; i++) {
      const p = this.add.circle(
        x + Phaser.Math.Between(-7, 7),
        y + Phaser.Math.Between(-7, 7),
        Phaser.Math.Between(2, 5),
        c,
        0.9,
      );
      p.setDepth(40);
      this.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-28, 28),
        y: p.y + Phaser.Math.Between(-28, 28),
        alpha: 0,
        scale: 0.2,
        duration: 330,
        onComplete: () => p.destroy(),
      });
    }
  }
  dust(x, y, n, spread, col) {
    n = n || 3;
    spread = spread || 10;
    for (let i = 0; i < n; i++) {
      const c = this.add
        .circle(
          x + Phaser.Math.Between(-spread, spread),
          y + Phaser.Math.Between(-3, 3),
          Phaser.Math.Between(3, 6),
          col || 0xd9cdb5,
          0.5,
        )
        .setDepth(6);
      this.tweens.add({
        targets: c,
        x: c.x + Phaser.Math.Between(-16, 16),
        y: c.y - Phaser.Math.Between(4, 16),
        scale: 2.2,
        alpha: 0,
        duration: Phaser.Math.Between(380, 620),
        onComplete: () => c.destroy(),
      });
    }
  }
  number(x, y, n, crit) {
    if (!SETTINGS.dmg) return;
    const v = Math.round(n * 10) / 10,
      s = '-' + (Number.isInteger(v) ? v : v.toFixed(1));
    const t = this.add
      .text(x + Phaser.Math.Between(-8, 8), y, s, {
        fontFamily: 'Georgia, serif',
        fontSize: crit ? '32px' : '22px',
        color: crit ? '#ffd166' : '#ffffff',
        stroke: '#000',
        strokeThickness: crit ? 6 : 5,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(70);
    if (crit) this.tweens.add({ targets: t, scale: { from: 0.4, to: 1.2 }, duration: 140, ease: 'Back.easeOut' });
    this.tweens.add({
      targets: t,
      y: y - (crit ? 50 : 34),
      alpha: 0,
      delay: crit ? 200 : 80,
      duration: crit ? 700 : 600,
      onComplete: () => t.destroy(),
    });
  }
  slash(x, y, dir, big) {
    const g = this.add.graphics().setDepth(42);
    g.lineStyle(big ? 8 : 4, big ? 0xffd166 : 0xffffff, 0.95);
    const r = big ? 34 : 22;
    g.beginPath();
    if (dir >= 0) g.arc(x - 6, y, r, -1.15, 1.15, false);
    else g.arc(x + 6, y, r, Math.PI - 1.15, Math.PI + 1.15, false);
    g.strokePath();
    this.tweens.add({
      targets: g,
      alpha: 0,
      x: dir * 12,
      duration: big ? 260 : 190,
      onComplete: () => g.destroy(),
    });
  }
  shock(x, y, r, col) {
    const c = this.add.circle(x, y, 6, col, 0).setStrokeStyle(4, col, 0.9).setDepth(41);
    this.tweens.add({
      targets: c,
      radius: r,
      alpha: 0,
      duration: 420,
      ease: 'Quad.easeOut',
      onComplete: () => c.destroy(),
    });
  }
  ghost(u) {
    const g = this.add
      .image(u.x, u.y + CELL * 0.4, u.sprite.texture.key)
      .setOrigin(0.5, 1)
      .setDisplaySize(u.sprite.displayWidth, u.sprite.displayHeight)
      .setTintFill(0xffd166)
      .setAlpha(0.5)
      .setDepth(9);
    this.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
  }
  debris(x, y, n) {
    for (let i = 0; i < n; i++) {
      const s = Phaser.Math.Between(6, 16);
      const r = this.add
        .rectangle(
          x + Phaser.Math.Between(-20, 20),
          y + Phaser.Math.Between(-20, 20),
          s,
          s,
          Phaser.Math.RND.pick([0x4a5265, 0x39404f, 0x2a2f3a, 0x6a7388]),
        )
        .setDepth(45)
        .setStrokeStyle(2, 0x000000, 0.6);
      this.tweens.add({
        targets: r,
        x: r.x + Phaser.Math.Between(-130, 130),
        y: r.y + Phaser.Math.Between(-90, 60),
        angle: Phaser.Math.Between(-360, 360),
        alpha: 0,
        duration: Phaser.Math.Between(600, 1000),
        ease: 'Quad.easeOut',
        onComplete: () => r.destroy(),
      });
    }
  }
  smoke(x, y, n) {
    for (let i = 0; i < n; i++) {
      const c = this.add
        .circle(
          x + Phaser.Math.Between(-8, 8),
          y + Phaser.Math.Between(-6, 6),
          Phaser.Math.Between(5, 10),
          0x8a8f9c,
          0.5,
        )
        .setDepth(35);
      this.tweens.add({
        targets: c,
        x: c.x + Phaser.Math.Between(-18, 18),
        y: c.y - Phaser.Math.Between(16, 40),
        scale: 2.4,
        alpha: 0,
        duration: Phaser.Math.Between(600, 1000),
        onComplete: () => c.destroy(),
      });
    }
  }
  flash(x, y, big) {
    const c = this.add.circle(x, y, big ? 18 : 10, 0xfff1b0, 0.95).setDepth(44);
    this.tweens.add({ targets: c, scale: 0.2, alpha: 0, duration: 130, onComplete: () => c.destroy() });
    const c2 = this.add.circle(x, y, big ? 9 : 5, 0xffffff, 1).setDepth(45);
    this.tweens.add({ targets: c2, scale: 2, alpha: 0, duration: 110, onComplete: () => c2.destroy() });
  }
  poof(x, y, side) {
    this.dust(x, y + CELL * 0.3, 7, 16);
    const w = side === 'white';
    for (let i = 0; i < 4; i++) {
      const c = this.add
        .circle(x + Phaser.Math.Between(-12, 12), y, Phaser.Math.Between(3, 5), w ? 0xffffff : 0x0d0d0d, 1)
        .setStrokeStyle(2, w ? 0x000000 : 0xffffff)
        .setDepth(46);
      this.tweens.add({
        targets: c,
        y: c.y - Phaser.Math.Between(40, 80),
        x: c.x + Phaser.Math.Between(-18, 18),
        alpha: 0,
        duration: Phaser.Math.Between(600, 900),
        delay: i * 60,
        onComplete: () => c.destroy(),
      });
    }
  }
  sweep(x, y, r, col) {
    this.shock(x, y, r * 1.2, col);
    const g = this.add.graphics().setDepth(42);
    g.lineStyle(5, 0xffffff, 0.9);
    g.beginPath();
    g.arc(x, y, r * 0.8, 0, Math.PI * 1.4, false);
    g.strokePath();
    this.tweens.add({ targets: g, alpha: 0, duration: 320, onComplete: () => g.destroy() });
    const g2 = this.add.graphics().setDepth(42);
    g2.lineStyle(4, col, 0.9);
    g2.beginPath();
    g2.arc(x, y, r * 0.55, Math.PI, Math.PI * 2.5, false);
    g2.strokePath();
    this.tweens.add({ targets: g2, alpha: 0, duration: 320, onComplete: () => g2.destroy() });
  }
  streak(x, y, dir) {
    const g = this.add.graphics().setDepth(40);
    g.lineStyle(3, 0xffffff, 0.8);
    for (let i = -1; i <= 1; i++) {
      g.beginPath();
      g.moveTo(x - dir * 10, y + i * 8);
      g.lineTo(x - dir * (36 + Math.abs(i) * -8), y + i * 8);
      g.strokePath();
    }
    this.tweens.add({ targets: g, alpha: 0, x: dir * 14, duration: 200, onComplete: () => g.destroy() });
  }
  chips(x, y) {
    for (let i = 0; i < 4; i++) {
      const s = Phaser.Math.Between(3, 6);
      const r = this.add
        .rectangle(
          x + Phaser.Math.Between(-18, 18),
          y + Phaser.Math.Between(-20, 5),
          s,
          s,
          Phaser.Math.RND.pick([0x6a7388, 0x4a5265]),
        )
        .setDepth(44);
      this.tweens.add({
        targets: r,
        x: r.x + Phaser.Math.Between(-30, 30),
        y: r.y + Phaser.Math.Between(10, 30),
        angle: Phaser.Math.Between(-200, 200),
        alpha: 0,
        duration: 500,
        onComplete: () => r.destroy(),
      });
    }
  }
  shell(x, y, look) {
    const r = this.add.rectangle(x, y, 5, 9, 0xffd166).setDepth(44).setStrokeStyle(1, 0x7a4a00);
    this.tweens.add({
      targets: r,
      x: x - look * Phaser.Math.Between(18, 34),
      y: y + CELL * 0.3,
      angle: Phaser.Math.Between(180, 540),
      alpha: 0,
      duration: 500,
      ease: 'Quad.easeOut',
      onComplete: () => r.destroy(),
    });
  }
  ring(x, y, c) {
    const r = this.add.circle(x, y + CELL * 0.3, 8, c, 0.35);
    r.setStrokeStyle(3, c, 0.9);
    r.setDepth(18);
    this.tweens.add({ targets: r, radius: CELL * 0.55, alpha: 0, duration: 380, onComplete: () => r.destroy() });
  }
  boom(x, y) {
    for (let i = 0; i < 34; i++) {
      const p = this.add.circle(
        x + Phaser.Math.Between(-22, 22),
        y + Phaser.Math.Between(-22, 22),
        Phaser.Math.Between(3, 9),
        Phaser.Math.RND.pick([0xffd166, 0xff7b54, 0xffffff]),
        0.9,
      );
      p.setDepth(45);
      this.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-120, 120),
        y: p.y + Phaser.Math.Between(-120, 120),
        alpha: 0,
        scale: 0.1,
        duration: 780,
        onComplete: () => p.destroy(),
      });
    }
  }
  note(t, x, y) {
    const l = this.add
      .text(x, y, t, { fontSize: '22px', color: '#ffd9a0', stroke: '#000', strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(40);
    this.tweens.add({ targets: l, y: y - 36, alpha: 0, duration: 900, onComplete: () => l.destroy() });
  }
}
