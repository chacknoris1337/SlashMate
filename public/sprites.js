import { CELL, TOWER, cardConfig, isLeader } from './rules.js';
import { SFX } from './audio.js';
const WEAPON_DEF = {
  katana: ['w_katana', 0.32, 1.55],
  sword: ['w_sword', 0.42, 1.2],
  longsword: ['w_sword', 0.52, 1.7],
  stick: ['w_stick', 0.3, 0.95],
  saber: ['w_saber', 0.46, 1.15],
  knife: ['w_knife', 0.24, 0.62],
  dagger: ['w_knife', 0.24, 0.62],
};
const SWING_PITCH = {
  katana: 1.45,
  saber: 1.3,
  knife: 1.6,
  stick: 0.6,
  longsword: 0.8,
  sword: 1,
  sword_pistol: 1,
  dagger: 1.6,
};

// These Phaser containers have no combat logic. Their life, position and HP
// are reconciled from the model, including on the first frame after reconnect.
export class PieceSprite extends Phaser.GameObjects.Container {
  constructor(s, x, y, side, type, master) {
    super(s, x, y);
    this.type = type;
    this.side = side;
    this.cfg = cardConfig(type, master);
    this.landed = true;
    this.phase = Math.random() * 6;
    this.look = 1;
    this.age = 0;
    this.dustT = 0;
    this.ghostT = 0;
    this.hp = this.cfg.hp;
    this.damageWobbleT = 0;
    this.damageWobbleAmp = 0;
    this.appliedDamageAngle = 0;
    this.falling = false;
    const isKing = isLeader(type),
      key = side + '_' + (this.cfg.sprite || type),
      feet = CELL * 0.4,
      size = isKing ? 1.08 : this.cfg.size || 0.9,
      hMul = this.cfg.hMul || 1,
      sw = this.cfg.shadowW || 1;
    this.pieceSize = size;
    this.pieceHMul = hMul;
    const hy = isKing ? -CELL * 0.86 : this.cfg.hMul ? feet - CELL * size * hMul - 8 : -CELL * 0.66;
    this.shadowOuter = s.add.ellipse(0, feet, CELL * (isKing ? 1.15 : 0.92) * sw, CELL * 0.32, 0x000000, 0.15);
    this.cast = s.add
      .image(CELL * 0.22, feet + 1, key)
      .setOrigin(0.5, 1)
      .setDisplaySize(CELL * size, CELL * size * 0.34)
      .setTintFill(0x000000)
      .setAlpha(0.22);
    if (this.cfg.hMul) this.cast.setVisible(false);
    this.shadow = s.add.ellipse(0, feet, CELL * (isKing ? 0.8 : 0.62) * sw, CELL * 0.2, 0x000000, 0.34);
    this.shadows = [this.shadowOuter, this.cast, this.shadow];
    this.body = s.add.container(0, feet);
    this.masterOutline = master
      ? s.add.image(0, 0, key)
          .setOrigin(0.5, 1)
          .setDisplaySize(CELL * size + 6, CELL * size * hMul + 6)
          .setTintFill(0xb36cff)
          .setAlpha(0.88)
      : null;
    this.sprite = s.add
      .image(0, 0, key)
      .setOrigin(0.5, 1)
      .setDisplaySize(CELL * size, CELL * size * hMul);

    this.weapon = this.makeWeapon(s);
    this.masterAdornment = master ? this.makeMasterAdornment(s, size, hMul) : null;
    this.body.add([
      ...(this.masterOutline ? [this.masterOutline] : []),
      this.sprite,
      ...this.weapon.parts,
      ...(this.masterAdornment ? [this.masterAdornment] : []),
    ]);
    if (s.mode === 'blind') {
      this.sprite.setVisible(false);
      for (const part of this.weapon.parts) part.setVisible(false);
      this.blindToken = s.add.circle(0, -CELL * 0.28, CELL * 0.24, side === 'white' ? 0xf0e7d5 : 0x171a20)
        .setStrokeStyle(4, side === 'white' ? 0x171a20 : 0xf0e7d5);
      this.body.add(this.blindToken);
      this.masterOutline?.setVisible(false);
      this.masterAdornment?.setVisible(false);
    }
    const bwid = isKing ? 0.96 : this.cfg.barW || 0.76;
    this.bg = s.add.rectangle(0, hy, CELL * (bwid + 0.04), 8, 0x111318).setStrokeStyle(1, 0x000000);
    const bw = CELL * bwid;
    this.barW = bw;
    this.bar = s.add
      .rectangle(-bw / 2, hy, bw, 6, isKing ? 0xffd166 : side === 'white' ? 0x59d98a : 0xe46a6a)
      .setOrigin(0, 0.5);
    this.ice = s.add
      .rectangle(0, feet - CELL * 0.5 * hMul, (CELL * 0.85 * size) / 0.9, CELL * 0.95 * hMul, 0x8fd3ff, 0.4)
      .setStrokeStyle(3, 0xdff4ff)
      .setVisible(false);
    this.add([this.shadowOuter, this.cast, this.shadow, this.body, this.bg, this.bar, this.ice]);
    s.add.existing(this);
    this.setDepth(10);
    if (this.cfg.noBar) {
      this.bg.setVisible(false);
      this.bar.setVisible(false);
    }
  }
  makeWeapon(s) {
    const parts = [],
      w = this.cfg.weapon,
      sd = this.side;
    if (WEAPON_DEF[w]) {
      const d = WEAPON_DEF[w];
      this.sword = s.add
        .image(CELL * 0.36, -CELL * 0.22, d[0] + '_' + sd)
        .setOrigin(0.5, 0.9)
        .setDisplaySize(CELL * d[1], CELL * d[2]);
      this.rest = 32;
      this.sword.angle = this.rest;
      parts.push(this.sword);
      if (w === 'dagger') this.sword.setAlpha(0);
    }
    if (w === 'flail') {
      const chain = s.add.graphics();
      chain.lineStyle(4, sd === 'white' ? 0x20232a : 0xe8ecf3, 1);
      chain.beginPath(); chain.moveTo(CELL * 0.34, -CELL * 0.3); chain.lineTo(CELL * 0.72, -CELL * 0.47); chain.strokePath();
      chain.fillStyle(sd === 'white' ? 0xd3d6dd : 0x30343e, 1);
      chain.fillCircle(CELL * 0.82, -CELL * 0.5, CELL * 0.19);
      chain.lineStyle(3, sd === 'white' ? 0x20232a : 0xe8ecf3, 1);
      chain.strokeCircle(CELL * 0.82, -CELL * 0.5, CELL * 0.19);
      this.flail = chain;
      parts.push(chain);
    }
    if (w === 'dualKatana') {
      this.sword = s.add.image(CELL * 0.32, -CELL * 0.2, 'w_katana_' + sd)
        .setOrigin(0.5, 0.9).setDisplaySize(CELL * 0.34, CELL * 1.05);
      this.sword2 = s.add.image(-CELL * 0.25, -CELL * 0.2, 'w_katana_' + sd)
        .setOrigin(0.5, 0.9).setDisplaySize(CELL * 0.34, CELL * 1.05);
      this.sword.angle = 32; this.sword2.angle = -32;
      this.rest = 32;
      parts.push(this.sword, this.sword2);
    }
    if (w === 'flamethrower') {
      this.flamer = s.add.image(CELL * 0.34, -CELL * 0.23, 'w_shotgun_' + sd)
        .setOrigin(0.2, 0.55).setDisplaySize(CELL * 0.92, CELL * 0.26);
      const nozzle = s.add.graphics();
      nozzle.fillStyle(sd === 'white' ? 0xff9e45 : 0xff6a22, 1);
      nozzle.fillTriangle(CELL * 0.9, -CELL * 0.36, CELL * 1.2, -CELL * 0.23, CELL * 0.9, -CELL * 0.1);
      parts.push(this.flamer, nozzle);
    }
    if (w === 'staff') {
      this.staff = s.add
        .image(CELL * 0.34, -CELL * 0.15, 'w_staff_' + sd)
        .setOrigin(0.5, 0.92)
        .setDisplaySize(CELL * 0.26, CELL * 1.0);
      this.staff.angle = 6;
      parts.push(this.staff);
    }
    if (w === 'sword_pistol') {
      const d = WEAPON_DEF.sword;
      this.sword = s.add
        .image(CELL * 0.36, -CELL * 0.22, d[0] + '_' + sd)
        .setOrigin(0.5, 0.9)
        .setDisplaySize(CELL * d[1], CELL * d[2]);
      this.rest = 32;
      this.sword.angle = this.rest;
      parts.push(this.sword);
      this.pistol = s.add
        .image(CELL * 0.3, -CELL * 0.1, 'w_pistol_' + sd)
        .setOrigin(0.2, 0.45)
        .setDisplaySize(CELL * 0.42, CELL * 0.21);
      parts.push(this.pistol);
    }
    if (w === 'bow') {
      this.bow = s.add
        .image(CELL * 0.32, -CELL * 0.2, 'w_bow_' + sd)
        .setOrigin(0.5, 0.5)
        .setDisplaySize(CELL * 0.42, CELL * 0.95);
      parts.push(this.bow);
    }
    if (this.cfg.offhand) {
      this.sword2 = s.add
        .image(CELL * 0.3, -CELL * 0.18, 'w_saber_' + sd)
        .setOrigin(0.5, 0.9)
        .setDisplaySize(CELL * 0.46, CELL * 1.15);
      this.sword2.angle = -14;
      parts.push(this.sword2);
    }
    if (w === 'lance') {
      this.lance = s.add
        .image(CELL * 0.3, -CELL * 0.2, 'w_spear_' + sd)
        .setOrigin(0.2, 0.5)
        .setDisplaySize(CELL * (this.cfg.lanceLen || 1.2), CELL * 0.23);
      parts.push(this.lance);
    }
    if (w === 'rifle' || w === 'machinegun') {
      this.rifle = s.add
        .image(CELL * 0.26, -CELL * 0.24, (w === 'machinegun' ? 'w_machinegun_' : 'w_rifle_') + sd)
        .setOrigin(0.25, 0.55)
        .setDisplaySize(CELL * (w === 'machinegun' ? 1.05 : 1.0), CELL * 0.25);
      parts.push(this.rifle);
      if (this.cfg.bayonet) {
        const g = s.add.graphics();
        g.lineStyle(3, sd === 'white' ? 0x101116 : 0xffffff, 1);
        g.beginPath();
        g.moveTo(CELL * 1.02, -CELL * 0.21);
        g.lineTo(CELL * 1.35, -CELL * 0.15);
        g.lineTo(CELL * 1.02, -CELL * 0.09);
        g.strokePath();
        parts.push(g);
      }
    }
    if (w === 'pistol') {
      this.pistol = s.add
        .image(CELL * 0.3, -CELL * 0.1, 'w_pistol_' + sd)
        .setOrigin(0.2, 0.45)
        .setDisplaySize(CELL * 0.6, CELL * 0.3);
      parts.push(this.pistol);
    }
    if (w === 'sling') {
      this.sling = s.add
        .image(CELL * 0.32, -CELL * 0.2, 'w_bow_' + sd)
        .setOrigin(0.5, 0.5)
        .setDisplaySize(CELL * 0.42, CELL * 0.72);
      parts.push(this.sling);
    }
    if (w === 'shotgun') {
      this.shotgun = s.add
        .image(CELL * 0.34, -CELL * 0.3, 'w_shotgun_' + sd)
        .setOrigin(0.25, 0.55)
        .setDisplaySize(CELL * 1.15, CELL * 0.3);
      parts.push(this.shotgun);
    }
    if (this.type === 'dabbaba') {
      this.turretHead = s.add
        .image(0, -CELL * 0.72, 'turret_head_' + sd)
        .setOrigin(0.5, 0.66)
        .setDisplaySize(CELL * 1.08, CELL * 0.65);
      parts.push(this.turretHead);
    }
    return { parts };
  }
  makeMasterAdornment(s, size, hMul) {
    const g = s.add.graphics();
    const top = -CELL * size * hMul;
    const gem = CELL * 0.075;
    g.fillStyle(0xb36cff, 1);
    if (this.type === 'queen') {
      g.fillPoints([
        { x: -CELL * 0.2, y: top + CELL * 0.13 },
        { x: -CELL * 0.17, y: top - CELL * 0.02 },
        { x: -CELL * 0.04, y: top + CELL * 0.08 },
        { x: CELL * 0.04, y: top - CELL * 0.04 },
        { x: CELL * 0.15, y: top + CELL * 0.08 },
        { x: CELL * 0.19, y: top + CELL * 0.13 },
      ], true);
      g.fillStyle(0xffd166, 1);
      g.fillCircle(0, top + CELL * 0.08, gem * 0.42);
    } else if (['bishop', 'wizard', 'mage', 'dragonbishop', 'archbishop'].includes(this.type)) {
      const x = CELL * 0.34,
        y = top + CELL * 0.18;
      g.fillCircle(x, y, gem * 1.6);
      g.lineStyle(2, 0xe0a8ff, 0.95);
      g.strokeCircle(x, y, gem * 2.1);
    } else if (['knight', 'amazon', 'samurai', 'camel'].includes(this.type)) {
      g.fillPoints([
        { x: -CELL * 0.12, y: top + CELL * 0.2 },
        { x: -CELL * 0.22, y: top - CELL * 0.04 },
        { x: -CELL * 0.03, y: top + CELL * 0.06 },
        { x: CELL * 0.03, y: top - CELL * 0.12 },
        { x: CELL * 0.1, y: top + CELL * 0.2 },
      ], true);
      g.fillStyle(0xe0a8ff, 1);
      g.fillCircle(CELL * 0.015, top + CELL * 0.09, gem * 0.45);
    } else if (this.type === 'clone') {
      const y = top + CELL * 0.43;
      g.fillPoints([
        { x: -CELL * 0.12, y },
        { x: 0, y: y - gem },
        { x: CELL * 0.12, y },
        { x: 0, y: y + gem },
      ], true);
      g.fillStyle(0xe0a8ff, 1);
      g.fillCircle(0, y, gem * 0.38);
    } else if (this.type === 'rook') {
      const x = CELL * 0.19,
        y = top + CELL * 0.17;
      g.fillPoints([
        { x: x - gem, y: y + gem },
        { x, y: y - gem },
        { x: x + gem, y: y + gem },
      ], true);
    } else {
      g.destroy();
      return null;
    }
    return g;
  }
  drop() {
    this.landed = false;
    this.landY = this.y;
    this.shadows.forEach((v) => v.setVisible(false));
    this.setDepth(60);
    const s = this.scene,
      w = this.side === 'white';
    SFX.play('chute');
    this.marker = s.add
      .ellipse(this.x, this.landY + CELL * 0.4, CELL * 0.7, CELL * 0.24, 0x000000, 0.3)
      .setDepth(1);
    const g = s.add.graphics();
    g.fillStyle(w ? 0xffffff : 0x0d0d0d, 1);
    g.lineStyle(4, w ? 0x0d0d0d : 0xffffff, 1);
    g.beginPath();
    g.arc(0, -CELL * 0.78, CELL * 0.58, Math.PI, 0, false);
    g.closePath();
    g.fillPath();
    g.strokePath();
    g.lineStyle(2, w ? 0x0d0d0d : 0xffffff, 1);
    g.beginPath();
    g.moveTo(-CELL * 0.58, -CELL * 0.78);
    g.lineTo(-CELL * 0.04, -CELL * 0.32);
    g.moveTo(CELL * 0.58, -CELL * 0.78);
    g.lineTo(CELL * 0.04, -CELL * 0.32);
    g.moveTo(-CELL * 0.2, -CELL * 0.8);
    g.lineTo(-CELL * 0.02, -CELL * 0.32);
    g.moveTo(CELL * 0.2, -CELL * 0.8);
    g.lineTo(CELL * 0.02, -CELL * 0.32);
    g.strokePath();
    this.chute = g;
    this.add(g);
    this.sway = s.tweens.add({
      targets: this.body,
      angle: { from: -7, to: 7 },
      duration: 380,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
  land() {
    const s = this.scene;
    this.landed = true;
    this.shadows.forEach((v) => v.setVisible(true));
    this.setDepth(10);
    if (this.sway) this.sway.stop();
    this.body.angle = 0;
    if (this.marker) this.marker.destroy();
    s.tweens.add({
      targets: this.chute,
      alpha: 0,
      scaleY: 0.1,
      duration: 300,
      onComplete: () => this.chute.destroy(),
    });
  }
  setLook(f) {
    if (f === this.look) return;
    this.look = f;
    for (const p of this.weapon.parts) {
      p.x = Math.abs(p.x) * f;
      p.scaleX = Math.abs(p.scaleX) * f;
    }
    if (this.sword) {
      this.rest = f * 32;
      if (!this.swinging) this.sword.angle = this.rest;
    }
    if (this.sword2) this.sword2.angle = -f * 14;
    if (this.hatG) this.hatG.scaleX = Math.abs(this.hatG.scaleX) * f;
    if (this.cfg.flip) this.sprite.scaleX = Math.abs(this.sprite.scaleX) * f;
  }
  // New Year hat: a floppy red cone with a white brim and pompom, drawn on
  // top of the figure the moment the frame says this summon rolled one.
  setHat() {
    this.hatOn = true;
    if (this.blindToken) return;
    const s = this.scene,
      sw = CELL * this.pieceSize,
      sh = sw * this.pieceHMul,
      y0 = -sh + sh * 0.16,
      halfW = sw * 0.17;
    const g = s.add.graphics();
    // Phaser Graphics has no curve methods, so the floppy cone outline is a
    // quadratic bezier sampled into short line segments.
    const q = (p0, p1, p2, t) => {
      const u = 1 - t;
      return [
        u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
        u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
      ];
    };
    const tip = [halfW * 1.5, y0 - sh * 0.34];
    g.fillStyle(0xd8342c, 1);
    g.beginPath();
    g.moveTo(-halfW, y0);
    g.lineTo(halfW, y0);
    for (let i = 1; i <= 5; i++) {
      const [px, py] = q([halfW, y0], [halfW * 1.1, y0 - sh * 0.2], tip, i / 5);
      g.lineTo(px, py);
    }
    for (let i = 1; i <= 5; i++) {
      const [px, py] = q(tip, [halfW * 0.3, y0 - sh * 0.24], [-halfW, y0], i / 5);
      g.lineTo(px, py);
    }
    g.closePath();
    g.fillPath();
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(
      -halfW - halfW * 0.2,
      y0 - sh * 0.02,
      halfW * 2 + halfW * 0.4,
      Math.max(4, sh * 0.09),
      Math.max(2, sh * 0.04),
    );
    g.fillCircle(halfW * 1.5, y0 - sh * 0.34, Math.max(3, halfW * 0.45));
    g.scaleX = this.look;
    this.hatG = g;
    this.body.add(g);
  }
  swing() {
    if (this.swinging) {
      return;
    }
    if (!this.sword || !this.scene) return;
    this.swinging = true;
    const f = this.look,
      self = this,
      sc = this.scene;
    const alive = () => self.sword && self.sword.scene && sc.sys && sc.sys.isActive();
    const done = () => {
      self.swinging = false;
      if (self.cfg.weapon === 'dagger' && self.sword && self.sword.scene) self.sword.setAlpha(0);
    };
    if (this.cfg.weapon === 'dagger') this.sword.setAlpha(1);
    SFX.play('swing', SWING_PITCH[this.cfg.weapon] || 1);
    sc.tweens.add({
      targets: this.sword,
      angle: f * -55,
      duration: 120,
      ease: 'Sine.easeOut',
      onComplete: function () {
        if (!alive()) {
          done();
          return;
        }
        sc.tweens.add({
          targets: self.sword,
          angle: f * 155,
          duration: 110,
          ease: 'Quad.easeIn',
          onComplete: function () {
            if (!alive()) {
              done();
              return;
            }
            sc.tweens.add({
              targets: self.sword,
              angle: self.rest,
              duration: 220,
              ease: 'Sine.easeInOut',
              onComplete: done,
            });
          },
        });
      },
    });
  }
  dualSwing(hand = 0) {
    const weapon = hand ? this.sword2 : this.sword;
    if (!weapon || !weapon.scene || !this.scene) return;
    const f = this.look, rest = (hand ? -1 : 1) * f * 32, scene = this.scene;
    scene.tweens.add({
      targets: weapon,
      angle: f * (hand ? 55 : -55),
      duration: 85,
      ease: 'Sine.easeOut',
      onComplete: () => {
        if (!weapon.scene) return;
        scene.tweens.add({ targets: weapon, angle: f * (hand ? -150 : 150), duration: 100, yoyo: true, ease: 'Quad.easeIn',
          onComplete: () => { if (weapon.scene) weapon.angle = rest; } });
      },
    });
  }
  walk(dt) {
    if (this.cfg.flying) {
      this.body.y = CELL * 0.4 - CELL * 0.3 + Math.sin(this.age * 0.006) * 3;
      this.body.scaleX = 1 + Math.sin(this.age * 0.03) * 0.05;
      this.body.scaleY = 1;
      if (!this.dashing) this.body.angle = this.moving ? this.look * 6 : 0;
      this.shadow.scaleX = 0.7;
      this.shadowOuter.scaleX = 0.8;
      return;
    }
    if (this.moving) {
      this.phase += dt * (this.type === 'camel' ? 0.02 : 0.012);
      const s = Math.sin(this.phase);
      this.body.angle = this.dashing ? this.body.angle : s * 8;
      this.body.scaleY = 1 - 0.03 * Math.abs(Math.cos(this.phase));
      this.body.scaleX = 1 + 0.02 * Math.abs(Math.cos(this.phase));
      this.shadow.scaleX = 1 - 0.1 * Math.abs(Math.cos(this.phase));
      this.dustT -= dt;
      if (this.dustT <= 0 && this.landed) {
        this.dustT = this.type === 'camel' ? 110 : 300;
        this.scene.dust(this.x, this.y + CELL * 0.42, 1, 5);
      }
    } else {
      this.body.angle *= 0.8;
      this.body.scaleY += (1 - this.body.scaleY) * 0.2;
      this.body.scaleX += (1 - this.body.scaleX) * 0.2;
      this.shadow.scaleX += (1 - this.shadow.scaleX) * 0.2;
    }
  }
  applyDamageWobble(dt) {
    if (this.damageWobbleT <= 0) return;
    this.damageWobbleT = Math.max(0, this.damageWobbleT - dt);
    const fade = this.damageWobbleT / 420;
    this.appliedDamageAngle = Math.sin(this.age * 0.075) * this.damageWobbleAmp * fade;
    this.body.angle += this.appliedDamageAngle;
  }
  hookLine(x2, y2) {
    const g = this.scene.add.graphics().setDepth(65);
    g.lineStyle(4, 0xffd166, 1);
    g.lineBetween(this.x, this.y - CELL * 0.3, x2, y2 - CELL * 0.2);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(x2, y2 - CELL * 0.2, 6);
    this.scene.tweens.add({ targets: g, alpha: 0, duration: 380, onComplete: () => g.destroy() });
  }

  fall(event = {}) {
    if (this.falling) return;
    this.falling = true;
    if (this.marker) this.marker.destroy();
    SFX.play('die');
    const airborne = !!event.airborne,
      mega = this.type === 'megaknight',
      dir = event.fallDir || (Math.random() < 0.5 ? -1 : 1),
      s = this.scene,
      x = this.x,
      y = this.y,
      lethalForce = Phaser.Math.Clamp((Number(event.deathDamage) || 0) / Math.max(1, this.cfg.hp), 0, 3) / 3,
      travel = mega ? 0.7 : 2.2 + lethalForce * 2.4,
      duration = Math.round(300 - lethalForce * 80),
      fadeDelay = Math.round(90 + lethalForce * 20),
      fadeDuration = 170;
    s.dust(x, y + CELL * 0.38, airborne ? 7 : 5, airborne ? 18 : 12, this.side === 'white' ? 0xe7edf6 : 0x363946);
    if (airborne) s.shock(x, y, CELL * 0.55, this.side === 'white' ? 0xdce8f7 : 0x262a33);
    if (s.say && s.challenger && !this.cfg.obstacle) {
      if (this.side === 'white' && Math.random() < 0.35) s.say('kill');
      else if (this.side === 'black' && Math.random() < 0.3) s.say('loss');
    }
    this.setDepth(60);
    s.tweens.add({
      targets: this,
      x: x + dir * CELL * travel,
      y: y + (airborne ? -CELL * (1.05 + lethalForce * 0.5) : CELL * (0.12 + lethalForce * 0.12)),
      scale: airborne ? 0.76 : mega ? 0.94 : 0.82,
      duration,
      ease: 'Expo.easeOut',
    });
    s.tweens.add({
      targets: this,
      alpha: 0,
      delay: fadeDelay,
      duration: fadeDuration,
      ease: 'Quad.easeIn',
      onComplete: () => {
        if (s.poof) s.poof(this.x, this.y, this.side);
        this.destroy();
      },
    });
    s.tweens.add({
      targets: this.body,
      angle: mega ? dir * 96 : dir * (airborne ? 720 + lethalForce * 360 : 220 + lethalForce * 140),
      duration,
      ease: 'Expo.easeOut',
    });
    for (const shadow of this.shadows) s.tweens.add({ targets: shadow, alpha: 0, duration: 180 });
  }
  kingAttack(sx, sy, a) {
    const w = this.side === 'white';
    SFX.play('shotgun');
    this.scene.flash(sx, sy, true);
    this.scene.smoke(sx, sy, 4);
    this.scene.shell(this.x, this.y, this.look);
    for (let i = 0; i < 9; i++) {
      const sp = a + Phaser.Math.FloatBetween(-0.42, 0.42);
      const p = this.scene.add.circle(sx, sy, 4, w ? 0xffffff : 0x0d0d0d, 1);
      p.setStrokeStyle(2, w ? 0x000000 : 0xffffff);
      p.setDepth(30);
      const dist = this.cfg.range * Phaser.Math.FloatBetween(0.8, 1.2);
      this.scene.tweens.add({
        targets: p,
        x: sx + Math.cos(sp) * dist,
        y: sy + Math.sin(sp) * dist,
        alpha: 0,
        duration: 240,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
    this.scene.fx(sx, sy, 0xffd166);
    this.scene.cameras.main.shake(110, 0.005);
    if (this.shotgun)
      this.scene.tweens.add({
        targets: this.shotgun,
        x: this.shotgun.x - this.look * CELL * 0.14,
        duration: 80,
        yoyo: true,
      });
    this.scene.tweens.add({ targets: this.body, angle: -this.look * 10, duration: 90, yoyo: true });
  }

  setState(data) {
    if (data.hat && !this.hatOn) this.setHat();
    this.setLook(data.look);
    if (this.turretHead && Number.isFinite(data.aim)) this.turretHead.setRotation(data.aim);
    if (Number.isFinite(data.hp)) {
      if (data.hp < this.hp) {
        const healthRatio = Phaser.Math.Clamp(data.hp / this.cfg.hp, 0, 1);
        this.damageWobbleAmp = 4 + (1 - healthRatio) * 12;
        this.damageWobbleT = 420;
      }
      this.hp = data.hp;
      this.bar.width = this.barW * (data.hp / this.cfg.hp);
    }
    this.ice.setVisible(!!data.ice);
    if (data.slow) this.sprite.setTint(0xff9a6a);
    else this.sprite.clearTint();
    if (this.stealth !== !!data.stealth) {
      this.stealth = !!data.stealth;
      const opacity = this.stealth ? 0.78 : 1;
      this.sprite.setAlpha(opacity);
      this.masterOutline?.setAlpha(opacity * 0.88);
      this.masterAdornment?.setAlpha(opacity);
      this.hatG?.setAlpha(opacity);
    }
    this.moving = data.moving;
    this.dashing = data.dash;
    if (data.drop !== undefined && this.landed) this.drop();
    if (data.drop === undefined && !this.landed) this.land();
    if (data.jump === undefined && this.jumping) {
      this.body.y = CELL * 0.4;
      this.body.angle = 0;
      this.shadowOuter.setScale(1);
      this.shadow.setScale(1);
      this.cast.setAlpha(0.22);
    }
    this.jumping = data.jump !== undefined;
    this.setDepth(!this.landed ? 60 : this.jumping ? 50 : 10 + this.y / 1000);
  }
  step(dt) {
    this.age += dt;
    if (this.appliedDamageAngle) {
      this.body.angle -= this.appliedDamageAngle;
      this.appliedDamageAngle = 0;
    }
    if (!this.landed) return;
    if (this.jumping) {
      const t = this.jumpProgress,
        k = Math.sin(Math.PI * t);
      this.body.y = CELL * 0.4 - k * CELL * (this.cfg.jumpH || 1.7);
      this.body.angle = this.cfg.noTilt ? 0 : this.look * (t - 0.5) * 40;
      this.shadowOuter.setScale(1 - 0.45 * k);
      this.shadow.setScale(1 - 0.45 * k);
      this.cast.setAlpha(0.22 * (1 - 0.85 * k));
      this.applyDamageWobble(dt);
      return;
    }
    if (this.dashing) {
      this.body.angle = this.look * 16;
      this.ghostT -= dt;
      if (this.ghostT <= 0) {
        this.ghostT = 45;
        this.scene.ghost(this);
      }
    }
    this.walk(dt);
    this.applyDamageWobble(dt);
  }
}
export class TowerSprite extends Phaser.GameObjects.Container {
  constructor(s, x, y, side) {
    super(s, x, y);
    this.side = side;
    this.hp = TOWER.hp;
    this.max = TOWER.hp;
    this.dead = false;
    const accent = side === 'white' ? 0xd8dee9 : 0x141821;
    this.sh0 = s.add.ellipse(6, 36, CELL * 2.1, CELL * 0.8, 0x000000, 0.18);
    this.base = s.add.ellipse(0, 30, CELL * 1.7, CELL * 0.62, 0x2a2f3a);
    this.base.setStrokeStyle(4, accent);
    this.body = s.add.rectangle(0, -4, CELL * 1.05, CELL * 0.95, 0x39404f).setStrokeStyle(4, accent);
    this.top = s.add.rectangle(0, -CELL * 0.62, CELL * 1.25, CELL * 0.3, 0x4a5265).setStrokeStyle(4, accent);
    this.king = s.add
      .image(0, -CELL * 0.55, side + '_king')
      .setOrigin(0.5, 1)
      .setDisplaySize(CELL * 0.95, CELL * 0.95);
    this.bg = s.add.rectangle(0, -CELL * 0.1, CELL * 1.35, 12, 0x111318).setStrokeStyle(1, 0x000000);
    this.bar = s.add
      .rectangle(-CELL * 0.65, -CELL * 0.1, CELL * 1.3, 9, side === 'white' ? 0x59d98a : 0xe46a6a)
      .setOrigin(0, 0.5);
    this.add([this.sh0, this.base, this.body, this.top, this.king, this.bg, this.bar]);
    s.add.existing(this);
    this.setDepth(5);
  }
  hit(n, crit) {
    SFX.play('tower');
    if (this.side === 'black' && this.scene.say && this.scene.challenger && Math.random() < 0.2)
      this.scene.say('hurt');
    this.scene.number(this.x, this.y - CELL * 1.5, n, crit);
    this.scene.chips(this.x, this.y);
    this.scene.tweens.add({
      targets: this.king,
      angle: { from: -6, to: 6 },
      duration: 50,
      yoyo: true,
      repeat: 1,
      onComplete: () => {
        if (this.king && this.king.scene) this.king.angle = 0;
      },
    });
    this.scene.tweens.add({ targets: this.body, x: { from: 3, to: 0 }, duration: 100 });
  }
  fall() {
    this.king.setVisible(false);
    this.bg.setVisible(false);
    this.bar.setVisible(false);
    SFX.play('towerDie');
    this.scene.boom(this.x, this.y);
    this.scene.debris(this.x, this.y, 16);
    this.scene.smoke(this.x, this.y, 8);
    this.scene.shock(this.x, this.y, CELL * 3, 0xffd166);
    this.scene.shock(this.x, this.y, CELL * 2, 0xffffff);
    this.scene.cameras.main.flash(200, 255, 255, 255);
    this.scene.cameras.main.shake(350, 0.012);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scale: 0.7,
      duration: 900,
      ease: 'Quad.easeIn',
      onComplete: () => this.destroy(),
    });

    const corner = { nw: 'северо-западный', ne: 'северо-восточный', se: 'юго-восточный', sw: 'юго-западный' }[this.battleSide];
    this.scene.banner(corner ? `${corner} король вышел мстить!` : this.side === 'white' ? 'Белый король вышел мстить!' : 'Чёрный король вышел мстить!');
  }
}
