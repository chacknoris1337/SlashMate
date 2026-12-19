import { CELL, TYPES, TOWER, clamp, other, isLeader } from './rules.js';
import { SFX } from './audio.js';
import { PieceSprite, TowerSprite } from './sprites.js';

function aim(sprite, x, y, jump, duration) {
  if (!duration) {
    sprite.setPosition(x, y);
    sprite.jumpProgress = jump;
    sprite.motion = null;
  } else {
    sprite.motion = { x, y, jump, left: duration };
  }
}

function interpolate(sprite, dt) {
  const m = sprite.motion;
  if (!m) return;
  const k = Math.min(1, dt / m.left);
  sprite.x += (m.x - sprite.x) * k;
  sprite.y += (m.y - sprite.y) * k;
  sprite.jumpProgress += (m.jump - sprite.jumpProgress) * k;
  m.left -= dt;
  if (m.left <= 0) sprite.motion = null;
}

// Both players see themselves in white at the bottom. Vertical reflection keeps
// the same column numbers (including the left cell of a two-cell wall).
export class BattleView {
  constructor(scene, side, online, format = 'duel') {
    this.s = scene;
    this.playerSide = side;
    this.format = format;
    this.flip = format === 'duel' && side === 'black';
    this.online = online;
    this.units = new Map();
    this.towers = new Map();
    this.bullets = new Map();
    this.zones = new Map();
    this.controlPoints = new Map();
    this.orderMarkers = new Map();
    this.squadZones = new Map();
    this.terrainViews = new Map();
    this.trails = [];
    this.trailPool = [];
    this.lastTime = null;
    if (scene.mode === 'strategy') scene.setupFog(format, side);
  }

  y(value) {
    if (!this.flip) return value;
    const board = this.s.boardConfig;
    return board.by * 2 + board.rows * board.cell - value;
  }
  side(value) {
    if (this.flip && value !== 'neutral') return other(value);
    if (value === 'nw' || value === 'se') return 'white';
    if (value === 'ne' || value === 'sw') return 'black';
    return value;
  }

  sync(frame) {
    const s = this.s;
    const first = this.lastTime === null;
    const delay =
      this.online && !first && !frame.pause && frame.phase === 'playing'
        ? clamp(frame.time - this.lastTime, 30, 110)
        : 0;
    this.lastTime = frame.time;
    const live = new Set();
    for (const point of frame.controlPoints || []) {
      live.add(point.id);
      let marker = this.controlPoints.get(point.id);
      const y = this.y(point.y);
      if (!marker) {
        const ring = s.add.circle(point.x, y, point.radius, 0x9aa3ad, 0.16)
          .setStrokeStyle(5, 0xdfe5ee, 0.9).setDepth(2);
        const label = s.add.text(point.x, y, 'ЗАХВАТ', {
          fontFamily: 'Georgia, serif', fontSize: '17px', color: '#f4f7fb', stroke: '#141a28', strokeThickness: 4,
        }).setOrigin(0.5).setDepth(3);
        const progress = s.add.rectangle(point.x, y + point.radius + 13, point.radius * 1.35, 8, 0x293241)
          .setDepth(3);
        const fill = s.add.rectangle(point.x - point.radius * 0.675, y + point.radius + 13, 1, 6, 0x8fd3ff)
          .setOrigin(0, 0.5).setDepth(4);
        marker = { ring, label, progress, fill };
        this.controlPoints.set(point.id, marker);
      }
      const color = point.owner === 'white' ? 0x79c8ff : point.owner === 'black' ? 0xff8181 : 0xdfe5ee;
      marker.ring.setPosition(point.x, y).setFillStyle(color, 0.2).setStrokeStyle(5, color, 0.95);
      marker.label.setPosition(point.x, y).setColor(point.owner ? (point.owner === 'white' ? '#9ad7ff' : '#ff9b9b') : '#f4f7fb');
      marker.progress.setPosition(point.x, y + point.radius + 13);
      marker.fill.setPosition(point.x - point.radius * 0.675, y + point.radius + 13)
        .setDisplaySize(Math.max(1, point.radius * 1.35 * Math.min(1, Math.abs(point.progress))), 6)
        .setFillStyle(point.progress < 0 ? 0xff8181 : 0x8fd3ff);
    }
    for (const zone of frame.squadZones || []) {
      let marker = this.squadZones.get(zone.squad);
      const y = this.y(zone.y), color = zone.squad === 0 ? 0x6ecbff : 0xffd166;
      if (!marker) {
        marker = {
          rect: s.add.rectangle(zone.x, y, zone.halfW * 2, zone.halfH * 2, color, 0.09)
            .setStrokeStyle(3, color, 0.7).setDepth(1),
          label: s.add.text(zone.x, y, zone.squad === 0 ? 'ОТРЯД A' : 'ОТРЯД B', {
            fontFamily: 'Georgia, serif', fontSize: '14px', color: zone.squad === 0 ? '#9ad7ff' : '#ffe08a',
            stroke: '#141a28', strokeThickness: 4,
          }).setOrigin(0.5).setDepth(2),
        };
        this.squadZones.set(zone.squad, marker);
      }
      marker.rect.setPosition(zone.x, y);
      marker.label.setPosition(zone.x, y);
    }
    for (const [group, order] of Object.entries(frame.orders || {})) {
      let marker = this.orderMarkers.get(group);
      const y = this.y(order.y),
        color = Number(group) === 0 ? 0x76d7ff : 0xffd166;
      if (!marker) {
        marker = {
          ring: s.add.circle(order.x, y, CELL * 0.28, color, 0.15).setStrokeStyle(4, color, 1).setDepth(8),
          label: s.add.text(order.x, y, Number(group) === 0 ? 'A' : 'B', {
            fontFamily: 'Georgia, serif', fontSize: '19px', fontStyle: 'bold', color: '#ffffff', stroke: '#10151f', strokeThickness: 5,
          }).setOrigin(0.5).setDepth(9),
        };
        this.orderMarkers.set(group, marker);
      }
      marker.ring.setPosition(order.x, y);
      marker.label.setPosition(order.x, y);
    }
    for (const t of frame.towers) {
      live.add(t.id);
      let tower = this.towers.get(t.id);
      if (!tower) {
        tower = new TowerSprite(s, t.x, this.y(t.y), this.side(t.side));
        tower.battleSide = t.side;
        this.towers.set(t.id, tower);
      }
      tower.bar.width = CELL * 1.3 * (t.hp / TOWER.hp);
    }
    for (const data of frame.units) {
      live.add(data.id);
      if (data.terrain) {
        let prop = this.terrainViews.get(data.id);
        if (!prop) {
          const g = s.add.graphics().setDepth(7);
          g.fillStyle(0x10151f, 0.28);
          g.fillEllipse(0, CELL * 0.28, CELL * 1.3, CELL * 0.45);
          if (data.terrainKind === 'tree') {
            g.fillStyle(0x60452d, 1);
            g.fillRoundedRect(-CELL * 0.11, -CELL * 0.02, CELL * 0.22, CELL * 0.7, 5);
            g.fillStyle(0x254c36, 1);
            g.fillCircle(-CELL * 0.2, -CELL * 0.26, CELL * 0.39);
            g.fillCircle(CELL * 0.18, -CELL * 0.32, CELL * 0.42);
            g.fillStyle(0x39764b, 1);
            g.fillCircle(-CELL * 0.03, -CELL * 0.46, CELL * 0.34);
            g.fillStyle(0x76a868, 0.8);
            g.fillCircle(-CELL * 0.15, -CELL * 0.52, CELL * 0.12);
          } else {
            g.fillStyle(0x59616a, 1);
            g.fillPoints([
              { x: -CELL * 0.48, y: CELL * 0.15 }, { x: -CELL * 0.35, y: -CELL * 0.24 },
              { x: -CELL * 0.08, y: -CELL * 0.46 }, { x: CELL * 0.34, y: -CELL * 0.34 },
              { x: CELL * 0.5, y: CELL * 0.12 }, { x: CELL * 0.28, y: CELL * 0.32 },
              { x: -CELL * 0.3, y: CELL * 0.34 },
            ], true);
            g.fillStyle(0x92999d, 0.85);
            g.fillEllipse(-CELL * 0.09, -CELL * 0.18, CELL * 0.5, CELL * 0.18);
          }
          prop = g;
          this.terrainViews.set(data.id, prop);
        }
        prop.setPosition(data.x, this.y(data.y));
        continue;
      }
      let u = this.units.get(data.id);
      const y = this.y(data.y),
        start = !u;
      if (start) {
        u = new PieceSprite(s, data.x, y, this.side(data.side), data.type, data.master);
        u.battleSide = data.side;
        this.units.set(data.id, u);
        if (!first && data.drop === undefined) {
          const king = isLeader(u.type);
          SFX.play(king ? 'king' : 'spawn');
          s.dust(data.x, y + CELL * 0.4, 5, 14);
          s.ring(data.x, y, king ? 0xffd166 : u.side === 'white' ? 0x8fd3ff : 0xff8a8a);
          s.tweens.add({
            targets: u,
            scale: { from: 0.2, to: 1 },
            alpha: { from: 0, to: 1 },
            duration: king ? 500 : 260,
            ease: 'Back.easeOut',
          });
        }
      }
      u.setState(this.flip && Number.isFinite(data.aim) ? { ...data, aim: -data.aim } : data);
      const drop = data.drop ? 340 * (1 - Math.cos(((data.drop / 1150) * Math.PI) / 2)) : 0;
      aim(u, data.x, y - drop, (data.jump ?? 0) / 1000, start ? 0 : delay);
    }
    for (const b of frame.bullets) {
      live.add(b.id);
      let obj = this.bullets.get(b.id);
      const fresh = !obj;
      if (fresh) {
        const white = this.side(b.side) === 'white',
          fill = white ? 0xffffff : 0x0d0d0d;
        const magic = b.type === 'ice' || b.type === 'magic',
          specialColor = b.type === 'fireball' ? 0xff7438 : b.type === 'water' ? 0x58d9ff : b.type === 'bounce' || b.type === 'chain' ? 0xffd166 : null;
        const r = magic ? 10 : b.type === 'heavy' ? 9 : b.type === 'cannon' || b.type === 'fireball' ? 11 : b.type === 'bounce' ? 8 : b.type === 'chain' ? 7 : 5;
        const line = specialColor || (magic ? (b.type === 'ice' ? 0x8fd3ff : 0xb36cff) : white ? 0x000000 : 0xffffff);
        obj = b.type === 'arrow' ? s.add.rectangle(0, 0, 22, 4, fill) : s.add.circle(0, 0, r, specialColor || fill);
        obj.setStrokeStyle(r >= 10 ? 4 : 2, line).setDepth(20);
        obj.trail = specialColor || (magic ? line : 0xffffff);
        this.bullets.set(b.id, obj);
      }
      if (b.angle !== undefined) obj.setRotation(this.flip ? -b.angle : b.angle);
      aim(obj, b.x, this.y(b.y), 0, fresh ? 0 : delay);
    }
    for (const z of frame.zones) {
      live.add(z.id);
      if (!this.zones.has(z.id)) this.zones.set(z.id, s.drawZone(z.x, this.y(z.y), z.type));
    }
    for (const event of frame.events) this.effect(event);
    for (const [id, u] of this.units) {
      if (live.has(id)) continue;
      // Losing sight of a figure in fog is not a kill.
      if (frame.events.some((e) => e.kind === 'die' && e.id === id)) u.fall();
      else {
        u.marker?.destroy();
        u.destroy();
      }
      this.units.delete(id);
    }
    for (const [id, prop] of this.terrainViews)
      if (!live.has(id)) {
        prop.destroy();
        this.terrainViews.delete(id);
      }
    for (const [id, t] of this.towers)
      if (!live.has(id)) {
        t.fall();
        this.towers.delete(id);
      }
    for (const [id, b] of this.bullets)
      if (!live.has(id)) {
        b.destroy();
        this.bullets.delete(id);
      }
    for (const [id, z] of this.zones) {
      if (live.has(id)) continue;
      s.tweens.killTweensOf(z.g);
      s.tweens.add({ targets: z.g, alpha: 0, duration: 300, onComplete: () => z.g.destroy() });
      this.zones.delete(id);
    }
  }

  spawnTrail(x, y, color) {
    const dot = this.trailPool.pop() || this.s.add.circle(0, 0, 3, 0xffffff, 0.5).setDepth(19);
    dot.setFillStyle(color, 0.5).setPosition(x, y).setVisible(true).setAlpha(1).setScale(1);
    this.trails.push({ dot, life: 200 });
  }

  update(dt) {
    const s = this.s;
    for (const u of this.units.values()) {
      interpolate(u, dt);
      u.step(dt);
    }
    for (const b of this.bullets.values()) {
      interpolate(b, dt);
      this.spawnTrail(b.x, b.y, b.trail);
    }
    // Pooled trail dots fade out without per-frame GameObject/tween churn.
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i];
      t.life -= dt;
      if (t.life <= 0) {
        t.dot.setVisible(false);
        this.trailPool.push(t.dot);
        this.trails.splice(i, 1);
      } else {
        const k = t.life / 200;
        t.dot.setAlpha(k).setScale(0.3 + 0.7 * k);
      }
    }
    for (const z of this.zones.values()) s.updateZone(z, dt);
    if (s.mode === 'strategy') {
      const allies = (candidate) => this.format === 'teams4'
        ? (this.playerSide === 'nw' || this.playerSide === 'se'
          ? candidate === 'nw' || candidate === 'se'
          : candidate === 'ne' || candidate === 'sw')
        : candidate === this.playerSide;
      s.fogCache.sources = [...this.units.values(), ...this.towers.values()].filter(
        (u) => (this.format === 'duel' ? u.side === 'white' : allies(u.battleSide)) && !u.cfg?.obstacle && u.landed !== false,
      );
      s.fogUpdate(dt);
    }
  }

  effect(e) {
    const s = this.s,
      u = this.units.get(e.id),
      x = e.x,
      y = this.y(e.y);
    switch (e.kind) {
      case 'rating':
        s.showRating(e, x, y);
        break;
      case 'note':
        s.note(e.text, x, y - CELL);
        break;
      case 'towerHit':
        this.towers.get(e.id)?.hit(e.n, e.crit);
        break;
      case 'hit':
        SFX.play(e.crit ? 'crit' : 'hit');
        s.number(x, y - CELL * 0.7, e.n, e.crit);
        s.fx(x, y - 10, e.crit ? 0xffd166 : 0xffffff);
        if (u) s.tweens.add({ targets: u.sprite, alpha: 0.3, duration: 70, yoyo: true });
        break;
      case 'die':
        if (isLeader(e.type)) s.boom(x, y);
        u?.fall(e);
        break;
      case 'swing':
        u?.swing();
        break;
      case 'slash':
        s.slash(x, y - 10, e.look, e.big);
        if (e.big) s.cameras.main.shake(130, 0.005);
        break;
      case 'thrust':
        if (!u) break;
        if (u.lance) {
          SFX.play('thrust');
          s.streak(x + u.look * CELL * 0.6, y + CELL * 0.1, u.look);
          s.tweens.add({ targets: u.lance, x: u.look * CELL * 0.75, duration: 90, yoyo: true });
        } else s.tweens.add({ targets: u.body, x: u.look * 10, duration: 80, yoyo: true });
        break;
      case 'freeze':
        SFX.play('shield');
        s.fx(x, y - 10, 0xdff4ff);
        break;
      case 'reveal':
        SFX.play('shield');
        if (u) s.poof(x, y, u.side);
        break;
      case 'dash':
        SFX.play('dash');
        s.shock(x, y + CELL * 0.35, CELL * 0.8, 0xffd166);
        s.dust(x, y + CELL * 0.42, 5, 12);
        break;
      case 'turn':
        if (u)
          s.tweens.add({ targets: u.body, angle: { from: -10, to: 10 }, duration: 110, yoyo: true, repeat: 1 });
        break;
      case 'ram':
        SFX.play('ram');
        s.shock(x, y, CELL * 1.5, 0xff7b54);
        s.cameras.main.shake(120, 0.004);
        break;
      case 'hook':
        u?.hookLine(e.tx, this.y(e.ty));
        SFX.play('thrust');
        break;
      case 'spin':
        SFX.play('spin');
        s.sweep(x, y + CELL * 0.25, e.r, 0xffd166);
        if (u)
          s.tweens.add({
            targets: u.body,
            angle: 360,
            duration: 320,
            ease: 'Quad.easeOut',
            onComplete: () => {
              if (u.body.scene) u.body.angle = 0;
            },
          });
        break;
      case 'jump':
        SFX.play('dash');
        s.dust(x, y + CELL * 0.4, 5, 12);
        if (u?.type === 'duck' || u?.type === 'megaknight') {
          const mark = s.add
            .circle(e.tx, this.y(e.ty), CELL * (u.cfg.stompR || TYPES.duck.stompR), 0xffd166, 0.18)
            .setStrokeStyle(5, 0xff4040, 0.9)
            .setDepth(30);
          s.tweens.add({
            targets: mark,
            alpha: { from: 0.4, to: 1 },
            duration: 200,
            yoyo: true,
            repeat: 5,
            onComplete: () => mark.destroy(),
          });
        }
        break;
      case 'land':
        SFX.play(e.smash ? 'ram' : 'land');
        s.dust(x, y + CELL * 0.4, 7, 16);
        s.shock(x, y + CELL * 0.3, CELL * 1.3, 0xffd166);
        if (e.smash) s.cameras.main.shake(e.big ? 420 : 140, e.big ? 0.018 : 0.006);
        if (e.big) {
          s.shock(x, y, CELL * TYPES.duck.stompR * 1.4, 0xff4040);
          s.debris(x, y, 10);
          SFX.play('towerDie');
        }
        break;
      case 'potion':
        s.throwPotion(x, y, this.side(e.side), e.type);
        break;
      case 'blast':
        s.aoeBlast(x, y, e.r);
        break;
      case 'flame': {
        const a = this.flip ? -e.a : e.a, range = e.range || CELL * 4,
          beam = s.add.graphics().setDepth(25);
        beam.fillStyle(0xff6a22, 0.36);
        beam.beginPath();
        beam.moveTo(x, y);
        beam.lineTo(x + Math.cos(a - 0.42) * range, y + Math.sin(a - 0.42) * range);
        beam.lineTo(x + Math.cos(a + 0.42) * range, y + Math.sin(a + 0.42) * range);
        beam.closePath();
        beam.fillPath();
        beam.lineStyle(7, 0xffd166, 0.78);
        beam.beginPath();
        beam.moveTo(x + Math.cos(a) * CELL * 0.7, y + Math.sin(a) * CELL * 0.7);
        beam.lineTo(x + Math.cos(a) * range, y + Math.sin(a) * range);
        beam.strokePath();
        s.tweens.add({ targets: beam, alpha: 0, duration: 360, onComplete: () => beam.destroy() });
        SFX.play('shot');
        s.cameras.main.shake(90, 0.003);
        break;
      }
      case 'dualSlash':
        SFX.play('swing', 1.35);
        u?.dualSwing(e.hand);
        s.slash(x, y, (e.hand ? -1 : 1) * (u?.look || 1), true);
        break;
      case 'mount':
        s.ring(x, y, 0xffd166);
        SFX.play('reveal');
        break;
      case 'mountFall':
        s.dust(x, y + CELL * 0.3, 9, 20);
        s.note('Драконий король упал и потерял половину здоровья!', x, y - CELL);
        SFX.play('hit');
        break;
      case 'kingAttack':
        u?.kingAttack(e.sx, this.y(e.sy), this.flip ? -e.a : e.a);
        break;
      case 'stomp':
        SFX.play('ram');
        s.shock(x, y + CELL * 0.32, e.r || CELL * 1.3, 0xffd166);
        s.cameras.main.shake(100, 0.003);
        break;
      case 'bayonet':
        SFX.play('thrust');
        s.fx(x + (u?.look || 1) * CELL * 0.5, y - CELL * 0.4, 0xffd166);
        break;
      case 'teleport':
        if (Number.isFinite(e.fromX)) s.poof(e.fromX, this.y(e.fromY), u?.side);
        s.ring(x, y, 0xb36cff);
        s.poof(x, y, u?.side);
        SFX.play('dash');
        break;
      case 'berolinaDodge':
        s.ring(x, y, 0x8fd3ff);
        SFX.play('dash');
        break;
      case 'turretKick':
        if (u?.rifle) s.tweens.add({ targets: u.rifle, x: u.rifle.x - u.look * CELL * 0.07, duration: 55, yoyo: true });
        SFX.play('pistol');
        break;
      case 'torpedoBlast':
        s.boom(x, y);
        s.shock(x, y, e.r || CELL, 0xff7b35);
        s.cameras.main.shake(260, 0.012);
        break;
      case 'ricochet':
        s.fx(x, y, 0xffd166);
        break;
      case 'shoot': {
        const large = !['small', 'arrow'].includes(e.type);
        SFX.play(e.type === 'cannon' ? 'shotgun' : u?.staff ? 'spin' : large ? 'shot' : 'pistol');
        s.flash(x, y, large);
        if (large) s.smoke(x, y, 3);
        const weapon = u?.rifle || u?.pistol || u?.bow;
        if (weapon)
          s.tweens.add({ targets: weapon, x: weapon.x - u.look * CELL * 0.08, duration: 70, yoyo: true });
        break;
      }
    }
  }
}
