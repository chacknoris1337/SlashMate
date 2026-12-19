import { CELL, TOWER, THREAT, clamp, between, distance, isLeader } from './rules.js';
const lerp = (a, b, t) => a + (b - a) * t;
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function wallInfo(w, x, y) {
  const hx = w.cfg.halfW || 0,
    hy = w.cfg.halfH || 0;
  const cx = clamp(x, w.x - hx, w.x + hx),
    cy = clamp(y, w.y - hy, w.y + hy);
  const dx = cx - x,
    dy = cy - y;
  return { d: Math.hypot(dx, dy), dx, dy, cx, cy };
}

// A unit never calls a renderer. Delayed hits and forced movement advance on
// the same battle clock as the rest of the simulation, including during blitz.
export class Unit {
  constructor(world, x, y, side, type) {
    this.world = world;
    this.id = world.nextId++;
    this.x = x;
    this.y = y;
    this.side = side;
    this.type = type;
    this.cfg = world.config(type, side);
    this.hp = this.cfg.hp;
    this.max = this.cfg.hp;
    this.cd = 0;
    this.dead = false;
    this.landed = true;
    this.look = 1;
    this.phase = Math.random() * 6;
    this.moving = false;
    this.swinging = false;
    this.dashing = false;
    this.dashed = !this.cfg.dashDmg;
    this.dashLeft = this.cfg.dashDmg ? this.cfg.dashes || 1 : 0;
    this.nextDash = 0;
    this.slowT = 0;
    this.bowCd = 1500;
    this.hookCd = 3500;
    this.pierceCd = 2500;
    this.pierce = null;
    this.growT = this.cfg.cloneEvery ? this.cfg.cloneEvery * 0.7 : 0;
    this.sCrossed = !!this.cfg.freeRoam;
    this.parentTree = null;
    this.burst = 0;
    this.burstT = 0;
    this.hitLog = [];
    this.diveCd = 3000;
    this.burnT = 0;
    this.burnAcc = 0;
    this.burnDmg = 0;
    this.burnSrc = null;
    this.dodgeCd = 0;
    this.dashT = 0;
    this.dashTarget = null;
    this.kState = 'in';
    this.kOut = 0;
    this.kWait = 0;
    this.heading = 0;
    this.chargeLeft = 0;
    this.hitDone = false;
    this.passLeft = 0;
    this.flank = Math.random() < 0.5 ? -1 : 1;
    this.flanking = true;
    this.chargeSpeed = 0;
    this.ramWait = 0;
    this.pistolCd = 0;
    this.ignoreT = 0;
    this.wp = null;
    this.age = Math.random() * 3000;
    this.cf = 0.0014 + Math.random() * 0.002;
    this.jit = 0;
    this.jitTarget = 0;
    this.jitT = 0;
    this.heldBy = null;
    this.shield = null;
    this.kThink = 0;
    this.wx = 0;
    this.wy = -1;
    this.hasteT = 0;
    this.frozenT = 0;
    this.jumpBuffT = 0;
    this.buffHopT = 0;
    this.jumpVictim = null;
    this.jumpVictimDmg = 0;
    this.blockT = 0;
    this.stealth = !!this.cfg.stealth;
    this.airborne = false;
    this.jumpCd = 1500;
    this.hopCd = 0;
    this.jumpT = 0;
    this.jumpDur = 600;
    this.jtarget = null;
    this.jdmg = 0;
    this.detourT = 0;
    this.wallTarget = null;
    this.vx = 0;
    this.vy = 0;
    this.machineShots = 0;
    this.machineTimer = 0;
    this.machineReload = 0;
    this.machineFired = 0;
    this.turretShots = 0;
    this.turretTimer = 0;
    this.turretReload = 0;
    this.turretAngle = 0;
    this.bayonetCd = 0;
    this.stompCd = 0;
    this.waterCd = 0;
    this.teleportCd = 1800;
    this.chainJumps = 0;
    this.berolinaDodged = false;
    this.evadeT = 0;
    this.torpedoHeading = null;
    this.torpedoExploded = false;
    this.chainCd = 900;
    this.mountedOn = null;
    this.mountRider = null;
    this.dualStrike = 0;
    this.dashCd = 0;
    this.guardDashTarget = null;
  }
  effect(kind, data) {
    this.world.emit(kind, this.x, this.y, { id: this.id, ...data });
  }
  note(text) {
    this.effect('note', { text });
  }
  setLook(f) {
    this.look = f;
  }
  swing(onHit) {
    if (this.swinging) {
      onHit();
      return;
    }
    this.swinging = true;
    this.effect('swing');
    this.world.delay(120, () => {
      if (!this.dead) onHit();
    });
    this.world.delay(450, () => {
      this.swinging = false;
    });
  }
  freeze(ms) {
    if (this.dead || !this.landed || this.cfg.ai === 'static') return;
    if (this.frozenT <= 0) this.effect('freeze');
    this.frozenT = Math.max(this.frozenT, ms);
    this.dashing = false;
  }
  hurt(n, crit, ranged, src) {
    if (this.dead || !this.landed || this.cfg.indestructible) return;
    if (
      this.cfg.thorns &&
      src &&
      src !== this &&
      src.hurt &&
      src.cfg &&
      this.world.isEnemy(src.side, this.side) &&
      !ranged &&
      !src.dead
    )
      src.hurt(this.cfg.thorns, false, true, null);
    if (src && src.side && this.world.isEnemy(src.side, this.side) && (src.type || src.label)) this.lastSrc = src;
    if (this.cfg.berolinaDodge && !this.berolinaDodged && src?.side && this.world.isEnemy(src.side, this.side)) {
      this.berolinaDodged = true;
      const sx = Number.isFinite(src.x) ? src.x : this.x,
        sy = Number.isFinite(src.y) ? src.y : this.y + this.world.forward(this.side).y,
        dx = this.x - sx,
        dy = this.y - sy,
        d = Math.hypot(dx, dy) || 1,
        m = CELL * 0.4;
      this.moveTo(
        clamp(this.x + (dx / d) * CELL * 1.55, this.world.bx + m, this.world.bx + this.world.bw - m),
        clamp(this.y + (dy / d) * CELL * 1.55, this.world.by + m, this.world.by + this.world.bh - m),
        260,
      );
      this.evadeT = 300;
      this.effect('berolinaDodge');
      this.note('Уклонение!');
      return;
    }
    if ((this.airborne || this.cfg.flying || this.mountedOn) && !ranged) return;
    if (
      this.jumpBuffT > 0 &&
      !ranged &&
      !this.airborne &&
      this.cfg.speed > 0 &&
      this.dodgeCd <= 0 &&
      Math.random() < 0.4
    ) {
      this.dodgeCd = 700;
      const sx = src && src.x !== undefined ? src.x : this.x,
        sy = src && src.y !== undefined ? src.y : this.y + 1,
        ux = this.x - sx,
        uy = this.y - sy,
        ud = Math.hypot(ux, uy) || 1,
        m = CELL * 0.4;

      this.moveTo(
        clamp(this.x + (ux / ud) * CELL * 0.9, this.world.bx + m, this.world.bx + this.world.bw - m),
        clamp(this.y + (uy / ud) * CELL * 0.9, this.world.by + m, this.world.by + this.world.bh - m),
        260,
      );
      this.note('Уворот!');
      return;
    }
    if (this.cfg.block && src && (src.x - this.x) * this.look > 0) {
      n *= 1 - this.cfg.block;
      if (this.world.now - this.blockT > 500) {
        this.blockT = this.world.now;
        this.note('Блок!');
      }
    }
    if (this.type === 'emperor' && src?.side && this.world.isEnemy(src.side, this.side)) {
      const guard = this.world.units.find((unit) => unit.type === 'imperialGuard' && unit.side === this.side &&
        !unit.dead && unit.landed && distance(this.x, this.y, unit.x, unit.y) <= CELL * 3.6);
      if (guard) {
        guard.hurt(n, crit, ranged, src);
        return;
      }
    }
    if (this.type === 'king' && this.shield && !this.shield.dead) {
      this.shield.hurt(n, crit, ranged, src);
      return;
    }
    this.selfHurt(n, false, crit);
  }
  selfHurt(n, quiet = false, crit = false) {
    if (this.dead) return;
    this.hp = Math.max(0, this.hp - n);
    if (!quiet) this.effect('hit', { n: Math.round(10 * n) / 10, crit });
    if (this.hp <= 0) this.die(n);
  }
  die(lethalDamage = 0) {
    if (this.dead) return;
    this.dead = true;
    this.deathDamage = Math.max(0, Number(lethalDamage) || 0);
    if (this.type === 'torpedo') this.world.torpedoBlast(this);
    if (this.cfg.crashDmg) {
      // Toppling on its side, the megaknight crushes whoever stands under the corpse.
      this.effect('stomp', { r: this.cfg.stompR * CELL });
      this.world.megaCrush(this, this.x, this.y, this.cfg.stompR, { dmg: this.cfg.crashDmg, obstacles: false });
    }
    if (this.mountedOn?.mountRider === this) this.mountedOn.mountRider = null;
    if (this.heldBy) {
      this.heldBy.shield = null;
      this.heldBy = null;
    }
    if (this.shield) {
      this.shield.heldBy = null;
      this.shield = null;
    }

    this.world.unitDied(this);
  }
  enemy() {
    const w = this.world;
    // One full scan per tick and per position: several AI paths ask for the
    // nearest enemy during the same update. A cached victim that died since
    // (our own strike) or a fresh spawn forces a new scan.
    if (this._enTick === w.now && this._enRev === w.spawnRev && this._enX === this.x && this._enY === this.y) {
      const hit = this._enHit;
      if (hit === null) return null;
      if (!hit.o.dead) return { kind: 'unit', o: hit.o, d: hit.d };
    }
    let b = null,
      bd2 = Infinity;
    const sx = this.x,
      sy = this.y;
    for (const u of w.units) {
      if (
        w.isAlly(u.side, this.side) ||
        u.dead ||
        !u.landed ||
        u.stealth ||
        (u.cfg.obstacle && u !== this.wallTarget) ||
        (w.mode === 'strategy' && !w.visibleTo(this.side, u))
      )
        continue;
      const dx = u.x - sx,
        dy = u.y - sy,
        d2 = dx * dx + dy * dy;
      if (d2 < bd2) {
        bd2 = d2;
        b = u;
      }
    }
    const hit = b ? { o: b, d: Math.sqrt(bd2) } : null;
    this._enTick = w.now;
    this._enRev = w.spawnRev;
    this._enX = sx;
    this._enY = sy;
    this._enHit = hit;
    return hit ? { kind: 'unit', o: hit.o, d: hit.d } : null;
  }
  target() {
    if (this.wallTarget && !this.wallTarget.dead) {
      return { kind: 'unit', o: this.wallTarget, d: wallInfo(this.wallTarget, this.x, this.y).d };
    }
    const e = this.enemy();
    const tw = this.world.enemyTower(this.side, this.x, this.y);
    if (!tw) return e;
    const td = distance(this.x, this.y, tw.x, tw.y);
    // Per-figure priority from rules: 'tower' figures march on the fortress
    // and ignore armies, 'units' figures keep fighting enemies even while
    // standing against the fortress. Default: the fortress within attack
    // reach — hit it rather than enemies that appear beside you. The tower
    // wrapper is only built when it actually wins the pick.
    const prefer = this.cfg.prefer;
    if (prefer === 'tower' || (prefer !== 'units' && td <= this.cfg.range + TOWER.radius) || !e)
      return { kind: 'tower', o: tw, d: td };
    return e;
  }
  separate(mx, my) {
    const r2 = (CELL * 0.72) * (CELL * 0.72);
    for (const o of this.world.units) {
      if (o === this || o.dead || !o.landed || o.cfg.obstacle) continue;
      const ox = this.x - o.x,
        oy = this.y - o.y,
        d2 = ox * ox + oy * oy;
      if (d2 > 0 && d2 < r2) {
        const d = Math.sqrt(d2);
        mx += (ox / d) * 0.8;
        my += (oy / d) * 0.8;
      }
    }
    const ml = Math.hypot(mx, my) || 1,
      dxn = mx / ml,
      dyn = my / ml;
    for (const w of this.world.units) {
      if (!w.cfg.obstacle || w.airborne || w.dead || !w.landed || w === this || this.cfg.flying) continue;
      const inf = wallInfo(w, this.x, this.y);
      let wx = inf.dx,
        wy = inf.dy,
        d = inf.d;
      if (d < 0.01) {
        wx = w.x - this.x;
        wy = w.y - this.y;
        d = Math.hypot(wx, wy) || 1;
      }
      const R = CELL * 1.5;
      if (d < R) {
        const ux = wx / d,
          uy = wy / d;
        if (dxn * ux + dyn * uy > -0.2) {
          let tx = -uy,
            ty = ux;
          if (tx * dxn + ty * dyn < 0) {
            tx = -tx;
            ty = -ty;
          }
          const k = (1 - d / R) * 2.4 + 0.5;
          mx += tx * k * 1.3 - ux * k * 0.5;
          my += ty * k * 1.3 - uy * k * 0.5;
        }
      }
    }
    const l = Math.hypot(mx, my) || 1;
    return [mx / l, my / l];
  }
  chaos(dx, dy, d, amp) {
    const fade = clamp((d - CELL * 0.8) / (CELL * 3.2), 0.2, 1);
    const off = (Math.sin(this.age * this.cf + this.phase) * 0.6 + this.jit * 0.9) * amp * fade;
    const a = Math.atan2(dy, dx) + off;
    return [Math.cos(a), Math.sin(a)];
  }
  clampToBoard() {
    const m = CELL * 0.4;
    this.x = clamp(this.x, this.world.bx + m, this.world.bx + this.world.bw - m);
    this.y = clamp(this.y, this.world.by + m, this.world.by + this.world.bh - m);
  }

  moveTo(x, y, ms, accelerate = false) {
    this.motion = { sx: this.x, sy: this.y, x, y, start: this.world.now, ms, accelerate };
  }
  update(dt) {
    if (this.dead) return;
    if (!this.landed) {
      if (this.world.now < this.landTime) return;
      this.landed = true;
      this.effect('land', { big: !!this.cfg.stompR, smash: !!this.pendingDrop });
      if (this.pendingDrop) {
        this.pendingDrop = false;
        this.world.megaCrush(this, this.x, this.y, this.cfg.stompR, {
          dmg: this.cfg.dropDmg,
          kingDmg: this.cfg.kingDmg,
          towerDmg: this.cfg.towerDmg,
        });
      }
    }
    if (this.motion) {
      const { sx, sy, x, y, start, ms, accelerate } = this.motion;
      const t = Math.min(1, (this.world.now - start) / ms),
        k = accelerate ? t * t : t * (2 - t);
      this.x = lerp(sx, x, k);
      this.y = lerp(sy, y, k);
      if (t === 1) this.motion = null;
    }
    if (this.dodgeCd > 0) this.dodgeCd -= dt;
    if (this.cfg.decay) {
      this.decayAcc = (this.decayAcc || 0) + dt;
      if (this.decayAcc >= 1000) {
        this.decayAcc -= 1000;
        this.selfHurt(this.cfg.decay, true);
        if (this.dead) return;
      }
    }
    if (this.burnT > 0) {
      this.burnT -= dt;
      this.burnAcc += dt;
      if (this.burnAcc >= 500) {
        this.burnAcc -= 500;
        this.hurt(this.burnDmg, false, true, this.burnSrc);
        if (this.dead) return;
      }
    }
    const px = this.x,
      py = this.y;

    let d2 = dt * this.world.timeScale;
    if (this.slowT > 0) {
      this.slowT -= dt;
      d2 *= 0.5;
    }
    if (this.hasteT > 0) {
      this.hasteT -= dt;
      d2 *= 1.5;
    }
    this.updateInner(d2);
    if (this.dead) return;
    if (!this.airborne && this.cfg.ai !== 'static' && !this.cfg.flying) this.collideWalls();
    this.vx = this.x - px;
    this.vy = this.y - py;
  }
  collideWalls() {
    for (const w of this.world.units) {
      if (!w.cfg.obstacle || w.airborne || w.dead || !w.landed || w === this) continue;
      const inf = wallInfo(w, this.x, this.y),
        minD = CELL * 0.3;
      if (inf.d < minD) {
        if (inf.d > 0.01) {
          this.x = inf.cx - (inf.dx / inf.d) * minD;
          this.y = inf.cy - (inf.dy / inf.d) * minD;
        } else {
          const hx = w.cfg.halfW,
            hy = w.cfg.halfH,
            px = this.x - w.x,
            py = this.y - w.y;
          if (Math.abs(px) / hx > Math.abs(py) / hy) this.x = w.x + Math.sign(px || 1) * (hx + minD);
          else this.y = w.y + Math.sign(py || 1) * (hy + minD);
        }
      }
    }
    this.clampToBoard();
  }
  wallLogic(dt) {
    let nw = null,
      nwd = 1e9;
    for (const u of this.world.units) {
      if (!u.cfg.obstacle || u.cfg.indestructible || this.world.isAlly(u.side, this.side) || u.dead) continue;
      const d = wallInfo(u, this.x, this.y).d;
      if (d < nwd) {
        nwd = d;
        nw = u;
      }
    }
    const spd = Math.hypot(this.vx, this.vy) / (dt / 1000 || 1);
    const stalled = nw && (nwd < CELL * 0.42 || (nwd < CELL * 0.9 && spd < this.cfg.speed * 0.55));
    if (stalled) this.detourT += dt;
    else this.detourT = Math.max(0, this.detourT - dt * 2);
    if (this.detourT > 2200 && nw && nwd < CELL * 1.0 && !this.wallTarget) {
      this.wallTarget = nw;
      this.note('Ломает стену!');
    }
    if (this.wallTarget && (this.wallTarget.dead || !nw || nwd > CELL * 2.5)) {
      this.wallTarget = null;
      this.detourT = 0;
    }
  }
  startJump(tx, ty, dmg, target) {
    this.airborne = true;
    this.jumpT = 0;
    this.jumpDur = this.cfg.jumpDur || (dmg ? 640 : 540);
    this.jx0 = this.x;
    this.jy0 = this.y;
    this.jtx = clamp(tx, this.world.bx + CELL * 0.4, this.world.bx + this.world.bw - CELL * 0.4);
    this.jty = clamp(ty, this.world.by + CELL * 0.4, this.world.by + this.world.bh - CELL * 0.4);
    this.jdmg = dmg;
    this.jtarget = target || null;
    this.setLook(tx >= this.x ? 1 : -1);
    this.effect('jump', { tx: this.jtx, ty: this.jty });
  }
  jumpUpdate(dt) {
    this.jumpT += dt;
    const t = Math.min(1, this.jumpT / this.jumpDur);
    if (this.jtarget && !this.jtarget.dead) {
      this.jtx = clamp(this.jtarget.x, this.world.bx + CELL * 0.4, this.world.bx + this.world.bw - CELL * 0.4);
      this.jty = clamp(this.jtarget.y, this.world.by + CELL * 0.4, this.world.by + this.world.bh - CELL * 0.4);
    }
    this.x = lerp(this.jx0, this.jtx, t);
    this.y = lerp(this.jy0, this.jty, t);
    if (this.jumpVictim && t >= 0.5) {
      const v = this.jumpVictim;
      this.jumpVictim = null;
      if (!v.dead) {
        v.hurt(this.jumpVictimDmg, true, false, this);
        this.world.emit('slash', v.x, v.y, { look: this.look, big: true });
        if (v.dead || v.hp <= 0) this.cd = Math.min(this.cd, this.cfg.killJumpCd || 300);
      }
    }
    if (t >= 1) this.land();
  }
  land() {
    this.airborne = false;
    this.effect('land', { big: !!this.cfg.stompR, smash: this.jdmg > 0 });
    if (this.jdmg > 0) {
      const big = !!this.cfg.stompR,
        SR = CELL * (this.cfg.stompR || 1.1);
      for (const u of [...this.world.units]) {
        if (
          u === this ||
          this.world.isAlly(u.side, this.side) ||
          u.dead ||
          !u.landed ||
          (u.stealth && !big) ||
          (u.cfg.obstacle && !big)
        )
          continue;
        if (distance(this.x, this.y, u.x, u.y) <= SR) {
          if (isLeader(u.type) && big) u.hurt(this.cfg.kingDmg || 150, true, true, this);
          else u.hurt(this.jdmg, true, big, this);
          if (big && this.cfg.stompKnock && !u.dead) this.knockOf(u, this.cfg.stompKnock);
        }
      }
      if (big) {
        for (const tw of this.world.towers.slice()) {
          if (distance(this.x, this.y, tw.x, tw.y) <= SR + TOWER.radius) tw.hurt(this.cfg.towerDmg || 90);
        }
      } else this.note('Прыжок!');
    }
    if (this.type === 'grasshopper') {
      const next = this.enemy();
      if (next && next.d <= this.cfg.chainRange && this.chainJumps < this.cfg.maxChain - 1) {
        this.chainJumps++;
        this.jumpVictim = next.o;
        this.jumpVictimDmg = this.cfg.leapDmg;
        this.startJump(next.o.x, next.o.y, 0, next.o);
        return;
      }
      this.chainJumps = 0;
    }
    this.kState = 'in';
    this.flanking = false;
  }
  checkerAI(t, dt) {
    const dx = t.o.x - this.x,
      dy = t.o.y - this.y,
      d = Math.hypot(dx, dy) || 1;
    const reach = this.cfg.jumpReach + (t.kind === 'tower' ? TOWER.radius : 0);
    if (this.cd <= 0 && d <= reach && d > CELL * 0.3) {
      const ux = dx / d,
        uy = dy / d,
        over = t.kind === 'tower' ? TOWER.radius + CELL * 0.9 : CELL * 1.2;
      this.cd = this.cfg.cd;
      this.jumpVictim = t.o;
      this.jumpVictimDmg = this.cfg.dmg;
      this.startJump(t.o.x + ux * over, t.o.y + uy * over, 0, null);
      return;
    }
    let sx = Math.sign(dx) || 1,
      sy = Math.sign(dy) || 1;
    if (Math.abs(dx) < CELL * 0.35) sx = Math.floor(this.age / 800) % 2 ? 1 : -1;
    if (Math.abs(dy) < CELL * 0.35) sy = Math.floor(this.age / 800) % 2 ? 1 : -1;
    const k = Math.SQRT1_2,
      sp = this.cfg.speed;
    this.x += (sx * k * sp * dt) / 1000;
    this.y += (sy * k * sp * dt) / 1000;
    this.moving = true;
    this.setLook(sx);
  }
  jumperAI(t, dt) {
    if (this.jumpCd <= 0) {
      const e = this.enemy();
      if (e && e.d > CELL * 1.5 && e.d <= CELL * 4.3) {
        this.jumpCd = this.cfg.leapCd;
        this.startJump(e.o.x, e.o.y, this.cfg.leapDmg, e.o);
        return;
      }
    }
    if (this.hopCd <= 0) {
      const sp = Math.hypot(this.vx, this.vy);
      if (sp > 0.2) {
        const dx = this.vx / sp,
          dy = this.vy / sp;
        for (const f of this.world.units) {
          if (f === this || f.dead || !f.landed) continue;
          if (!(this.world.isAlly(f.side, this.side) || f.cfg.obstacle)) continue;
          let fx = f.x - this.x,
            fy = f.y - this.y,
            d = Math.hypot(fx, fy);
          if (f.cfg.obstacle) {
            const inf = wallInfo(f, this.x, this.y);
            fx = inf.dx;
            fy = inf.dy;
            d = inf.d;
            if (d < 0.01) {
              fx = f.x - this.x;
              fy = f.y - this.y;
            }
          }
          if (
            d < CELL * (f.cfg.obstacle ? 0.75 : 1.15) &&
            fx * dx + fy * dy > CELL * (f.cfg.obstacle ? 0.1 : 0.35)
          ) {
            this.hopCd = 1400;
            this.startJump(this.x + dx * CELL * 2.3, this.y + dy * CELL * 2.3, 0, null);
            return;
          }
        }
      }
    }
    this.knightAI(t, dt);
  }
  archerAI(t) {
    this.moving = false;
    this.setLook(t.o.x >= this.x ? 1 : -1);
    if (t.d <= this.cfg.range + this.radius(t) && this.cd <= 0) {
      this.cd = this.cfg.cd;
      this.shoot(t, this.cfg.dmg);
      this.selfHurt(this.cfg.selfDmg);
    }
  }
  revealSelf() {
    if (!this.stealth) return;
    this.stealth = false;
    this.note('Копия раскрыта!');
    this.effect('reveal');
  }
  updateInner(dt) {
    if (this.dead || !this.landed) return;
    this.age += dt;
    this.jitT -= dt;
    if (this.jitT <= 0) {
      this.jitT = between(350, 900);
      this.jitTarget = Math.random() * 2 - 1;
    }
    this.jit += (this.jitTarget - this.jit) * Math.min(1, dt * 0.006);
    this.cd = Math.max(0, this.cd - dt);
    this.pistolCd = Math.max(0, this.pistolCd - dt);
    this.jumpCd = Math.max(0, this.jumpCd - dt);
    this.hopCd = Math.max(0, this.hopCd - dt);
    this.machineReload = Math.max(0, this.machineReload - dt);
    this.turretReload = Math.max(0, this.turretReload - dt);
    this.bayonetCd = Math.max(0, this.bayonetCd - dt);
    this.stompCd = Math.max(0, this.stompCd - dt);
    this.waterCd = Math.max(0, this.waterCd - dt);
    this.teleportCd = Math.max(0, this.teleportCd - dt);
    this.chainCd = Math.max(0, this.chainCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.moving = false;
    if (this.airborne) {
      this.jumpUpdate(dt);
      return;
    }
    if (this.cfg.ai === 'static') {
      return;
    }
    if (this.frozenT > 0) {
      this.frozenT -= dt;
      this.moving = false;
      this.dashing = false;
      return;
    }
    if (this.evadeT > 0) {
      this.evadeT = Math.max(0, this.evadeT - dt);
      this.moving = true;
      return;
    }
    if (this.jumpBuffT > 0 && this.cfg.speed > 0 && !this.heldBy) {
      this.jumpBuffT -= dt;
      this.buffHopT -= dt;
      if (this.buffHopT <= 0 && !this.dashing) {
        this.buffHopT = between(1800, 3200);
        const a = Math.random() * Math.PI * 2;
        this.startJump(this.x + Math.cos(a) * CELL * 1.8, this.y + Math.sin(a) * CELL * 1.8, 0, null);
        return;
      }
    }
    if (this.cfg.ai !== 'archer' && !this.cfg.flying) this.wallLogic(dt);
    if (this.world.mode === 'strategy' && this.order && this.cfg.speed > 0) {
      const d = distance(this.x, this.y, this.order.x, this.order.y);
      const nearbyEnemy = this.enemy();
      if (nearbyEnemy && nearbyEnemy.d <= Math.max(CELL * 1.4, this.cfg.range * 0.55)) this.order = null;
      else if (d <= CELL * 0.55) this.order = null;
      else {
        this.advance({ o: this.order }, dt, this.cfg.speed);
        this.clampToBoard();
        return;
      }
    }
    if (this.heldBy) {
      this.moving = true;
      this.clampToBoard();
      return;
    }
    if (this.type === 'emperor') {
      this.emperorAI(dt);
      this.clampToBoard();
      return;
    }
    if (this.type === 'imperialGuard') {
      this.imperialGuardAI(dt);
      this.clampToBoard();
      return;
    }
    if (this.type === 'dragonking') {
      this.dragonkingAI(dt);
      this.clampToBoard();
      return;
    }
    if (isLeader(this.type)) {
      this.kingAI(dt);
      this.clampToBoard();
      return;
    }
    const ai = this.cfg.ai;
    if (ai === 'camel') {
      this.camelAI(dt);
      this.clampToBoard();
      return;
    }
    if (ai === 'soldier') {
      this.soldierAI(dt);
      this.clampToBoard();
      return;
    }
    const t = this.target();
    if (!t) {
      return;
    }
    const dx = t.o.x - this.x;
    if (Math.abs(dx) > 4 && ai !== 'knight' && ai !== 'jumper' && !this.dashing) this.setLook(dx >= 0 ? 1 : -1);
    if (ai === 'pawn') this.pawnAI(t, dt);
    else if (ai === 'knight') this.knightAI(t, dt);
    else if (ai === 'jumper') this.jumperAI(t, dt);
    else if (ai === 'archer') this.archerAI(t);
    else if (ai === 'checker') this.checkerAI(t, dt);
    else if (ai === 'samurai') this.samuraiAI(t, dt);
    else if (ai === 'buffalo') this.buffaloAI(t, dt);
    else if (ai === 'tree') this.treeAI(t, dt);
    else if (ai === 'amazon') this.amazonAI(t, dt);
    else if (ai === 'dknight') this.dknightAI(t, dt);
    else if (ai === 'bishop' || ai === 'dragonbishop') this.bishopAI(t, dt);
    else if (ai === 'rook') this.rookAI(t, dt);
    else if (ai === 'queen') this.queenAI(t, dt);
    else if (ai === 'chancellor') this.chancellorAI(t, dt);
    else if (ai === 'archbishop') this.archbishopAI(t, dt);
    else if (ai === 'alfil') this.alfilAI(t, dt);
    else if (ai === 'grasshopper') this.grasshopperAI(t, dt);
    else if (ai === 'dabbaba') this.dabbabaAI(t, dt);
    else if (ai === 'alibaba') this.alibabaAI(t, dt);
    else if (ai === 'ferz') this.ferzAI(t, dt);
    else if (ai === 'weasel') this.weaselAI(t, dt);
    else if (ai === 'torpedo') this.torpedoAI(t, dt);
    else if (ai === 'megaknight') this.megaknightAI(t, dt);
    this.clampToBoard();
  }
  megaknightAI(t, dt) {
    if (this.megaJumpCd === undefined) this.megaJumpCd = between(5500, 9500);
    this.megaJumpCd -= dt;
    if (this.megaJumpCd <= 0) {
      this.megaJumpCd = between(this.cfg.jumpCdMin, this.cfg.jumpCdMax);
      if (t.kind === 'unit' && t.d > this.cfg.range && t.d <= CELL * 6.5) {
        this.note('МЕГА-ПРЫЖОК!');
        this.startJump(t.o.x, t.o.y, this.cfg.stompDmg, t.o);
        return;
      }
    }
    if (t.d <= this.cfg.range + this.radius(t)) {
      if (this.cd <= 0) {
        this.cd = this.cfg.cd;
        this.hit(t, this.cfg.dmg, 0xffd166);
      }
      return;
    }
    this.advance(t, dt, this.cfg.speed);
  }
  radius(t) {
    return t.kind === 'tower' ? TOWER.radius : 0;
  }
  camelAI(dt) {
    this.kThink -= dt;
    this.ignoreT = Math.max(0, this.ignoreT - dt);
    const m = CELL * 0.6,
      e = this.enemy(),
      et = this.world.enemyTower(this.side, this.x, this.y);
    if (!this.wp || this.kThink <= 0) {
      this.kThink = between(1200, 2200);
      this.wp = { x: between(this.world.bx + m, this.world.bx + this.world.bw - m), y: between(this.world.by + m, this.world.by + this.world.bh - m) };
    }
    let tx = this.wp.x,
      ty = this.wp.y;
    if (e && e.d < CELL * 5 && this.ignoreT <= 0) {
      tx = e.o.x;
      ty = e.o.y;
    }
    let dx = tx - this.x,
      dy = ty - this.y,
      d = Math.hypot(dx, dy) || 1;
    if (e && e.d < CELL * 0.6 && this.ignoreT <= 0) {
      this.wp = {
        x: clamp(this.x + (dx / d) * CELL * 4, this.world.bx + m, this.world.bx + this.world.bw - m),
        y: clamp(this.y + (dy / d) * CELL * 4, this.world.by + m, this.world.by + this.world.bh - m),
      };
      this.ignoreT = 900;
      this.kThink = 1500;
    }
    if (d < CELL * 0.4) this.kThink = 0;
    this.x += ((dx / d) * this.cfg.speed * dt) / 1000;
    this.y += ((dy / d) * this.cfg.speed * dt) / 1000;
    this.moving = true;
    if (Math.abs(dx) > 3) this.setLook(dx >= 0 ? 1 : -1);
    if (this.cd <= 0) {
      const dd = et ? distance(this.x, this.y, et.x, et.y) : Infinity;
      // The fortress within attack reach beats any enemy standing next to you.
      if (et && dd <= this.cfg.range + TOWER.radius) {
        this.cd = this.cfg.cd;
        this.hit({ kind: 'tower', o: et, d: dd }, this.cfg.dmg, 0xffd166);
      } else if (e && e.d <= this.cfg.range) {
        this.cd = this.cfg.cd;
        if (this.cfg.circleDmg) this.circleAttack(e);
        else this.hit(e, this.cfg.dmg, 0xffd166);
      }
    }
  }
  soldierAI(dt) {
    if (this.dashing) {
      this.dash(dt);
      return;
    }
    let goal = null;
    const et = this.world.enemyTower(this.side, this.x, this.y);
    if (et) goal = { kind: 'tower', o: et };
    else {
      const k = this.world.units
        .filter((u) => this.world.isEnemy(u.side, this.side) && isLeader(u.type) && !u.dead)
        .sort((a, b) => distance(this.x, this.y, a.x, a.y) - distance(this.x, this.y, b.x, b.y))[0];
      if (k) goal = { kind: 'unit', o: k };
    }
    // The shared pick applies the proximity and priority rules: hugging the
    // fortress means hitting the fortress, otherwise enemies are cut en route.
    const tg = this.target();
    if (tg && tg.d <= this.cfg.range + this.radius(tg) && this.cd <= 0) {
      this.cd = this.cfg.cd;
      this.setLook(tg.o.x >= this.x ? 1 : -1);
      this.hit(tg, this.cfg.dmg, 0xffd166);
    }
    if (!goal) {
      if (tg) goal = { kind: tg.kind, o: tg.o };
      else return;
    }
    const dx = goal.o.x - this.x,
      dy = goal.o.y - this.y,
      d = Math.hypot(dx, dy) || 1;
    if (
      this.cfg.towerDash &&
      !this.dashed &&
      goal.kind === 'tower' &&
      d <= CELL * 3.6 &&
      this.world.now >= this.nextDash
    ) {
      this.startDash({ kind: 'tower', o: goal.o, d });
      return;
    }
    const stop = this.cfg.range * 0.8 + (goal.kind === 'tower' ? TOWER.radius : 0);
    if (Math.abs(dx) > 4) this.setLook(dx >= 0 ? 1 : -1);
    if (d <= stop) {
      if (this.cd <= 0) {
        this.cd = this.cfg.cd;
        this.hit({ kind: goal.kind, o: goal.o, d }, this.cfg.dmg, 0xffd166);
      }
      return;
    }
    const c = this.chaos(dx, dy, d, 0.6),
      [mx, my] = this.separate(c[0], c[1]);
    this.x += (mx * this.cfg.speed * dt) / 1000;
    this.y += (my * this.cfg.speed * dt) / 1000;
    this.moving = true;
  }
  emperorAI(dt) {
    const anchor = this.leaderAnchor || { x: this.x, y: this.y },
      leash = CELL * this.cfg.leash,
      enemies = this.world.units.filter((unit) => this.world.isEnemy(unit.side, this.side) && !unit.dead && unit.landed &&
        !unit.stealth && !unit.cfg.obstacle && distance(anchor.x, anchor.y, unit.x, unit.y) <= leash),
      target = enemies.sort((a, b) => distance(this.x, this.y, a.x, a.y) - distance(this.x, this.y, b.x, b.y))[0];
    if (!target) return;
    const dx = target.x - this.x, dy = target.y - this.y, d = Math.hypot(dx, dy) || 1;
    if (d <= this.cfg.range && this.cd <= 0) {
      this.cd = this.cfg.cd;
      this.setLook(dx >= 0 ? 1 : -1);
      this.effect('thrust');
      this.hit({ kind: 'unit', o: target, d }, this.cfg.dmg, 0xffd166);
      return;
    }
    if (d > this.cfg.range && d <= leash) {
      const step = Math.min(this.cfg.speed * dt / 1000, d - this.cfg.range * 0.75),
        nx = this.x + dx / d * step,
        ny = this.y + dy / d * step,
        ax = nx - anchor.x,
        ay = ny - anchor.y,
        ad = Math.hypot(ax, ay);
      if (ad <= leash) { this.x = nx; this.y = ny; }
      else { this.x = anchor.x + ax / ad * leash; this.y = anchor.y + ay / ad * leash; }
      this.moving = step > 0;
      this.setLook(dx >= 0 ? 1 : -1);
    }
  }
  guardStrike(target, hand) {
    if (this.dead || target.dead || !this.world.isEnemy(target.side, this.side)) return;
    this.setLook(target.x >= this.x ? 1 : -1);
    this.effect('dualSlash', { hand });
    target.hurt(this.cfg.dmg, true, false, this);
    this.world.emit('slash', target.x, target.y, { look: this.look, big: true });
  }
  imperialGuardAI(dt) {
    if (this.dashing) {
      if (this.motion) return;
      this.dashing = false;
      const target = this.guardDashTarget;
      this.guardDashTarget = null;
      if (target && !target.dead && distance(this.x, this.y, target.x, target.y) <= this.cfg.range * 1.65) {
        this.cd = Math.max(this.cd, this.cfg.cd);
        this.guardStrike(target, 0);
        this.world.delay(260, () => this.guardStrike(target, 1));
      }
    }
    const emperor = this.world.units.find((unit) => unit.id === this.protects && !unit.dead),
      anchor = emperor || this.world.home(this.side),
      foes = this.world.units.filter((unit) => this.world.isEnemy(unit.side, this.side) && !unit.dead && unit.landed &&
        !unit.stealth && !unit.cfg.obstacle && this.world.inHomeHalf(this.side, unit.x, unit.y)),
      target = foes.sort((a, b) => {
        const threatA = emperor ? distance(a.x, a.y, emperor.x, emperor.y) : 0,
          threatB = emperor ? distance(b.x, b.y, emperor.x, emperor.y) : 0;
        return threatA - threatB || distance(this.x, this.y, a.x, a.y) - distance(this.x, this.y, b.x, b.y);
      })[0];
    if (target) {
      const d = distance(this.x, this.y, target.x, target.y);
      if (d <= this.cfg.range && this.cd <= 0) {
        this.cd = this.cfg.cd;
        this.guardStrike(target, 0);
        this.world.delay(260, () => this.guardStrike(target, 1));
        return;
      }
      if (d > this.cfg.range && d <= CELL * this.cfg.dashRange && this.dashCd <= 0) {
        const dx = target.x - this.x, dy = target.y - this.y, length = Math.hypot(dx, dy) || 1,
          run = Math.max(0, d - this.cfg.range * 0.7),
          dest = this.world.clampToHomeHalf(this.side, this.x + dx / length * run, this.y + dy / length * run);
        this.dashCd = 2600;
        this.dashing = true;
        this.guardDashTarget = target;
        this.moveTo(dest.x, dest.y, 420, true);
        this.setLook(dx >= 0 ? 1 : -1);
        this.effect('dash');
        return;
      }
      if (d > this.cfg.range) {
        const dx = target.x - this.x, dy = target.y - this.y, length = Math.hypot(dx, dy) || 1,
          step = Math.min(this.cfg.speed * dt / 1000, d - this.cfg.range * 0.8),
          pos = this.world.clampToHomeHalf(this.side, this.x + dx / length * step, this.y + dy / length * step);
        this.x = pos.x; this.y = pos.y; this.moving = step > 0;
        this.setLook(dx >= 0 ? 1 : -1);
      }
      return;
    }
    if (emperor) {
      const d = distance(this.x, this.y, emperor.x, emperor.y);
      if (d > CELL * 1.65) {
        const dx = emperor.x - this.x, dy = emperor.y - this.y, length = Math.hypot(dx, dy) || 1,
          step = Math.min(this.cfg.speed * dt / 1000, d - CELL * 1.2),
          pos = this.world.clampToHomeHalf(this.side, this.x + dx / length * step, this.y + dy / length * step);
        this.x = pos.x; this.y = pos.y; this.moving = step > 0;
      }
    }
  }
  dragonkingAI(dt) {
    if (!this.mountedOn) {
      const dragon = this.world.units.find((unit) => unit.type === 'dragonbishop' && unit.side === this.side &&
        !unit.dead && !unit.mountRider && distance(this.x, this.y, unit.x, unit.y) <= CELL * 1.6);
      if (dragon) {
        this.mountedOn = dragon;
        dragon.mountRider = this;
        this.effect('mount', { target: dragon.id });
      }
    }
    if (this.mountedOn && !this.mountedOn.dead) {
      this.x = this.mountedOn.x;
      this.y = this.mountedOn.y - CELL * 0.62;
      this.moving = this.mountedOn.moving;
      const target = this.enemy();
      if (target && target.d <= this.cfg.flameRange && this.cd <= 0) {
        this.cd = this.cfg.cd;
        this.flameAttack(target.o.x, target.o.y);
      }
      return;
    }
    this.mountedOn = null;
    this.kingAI(dt);
  }
  flameAttack(tx, ty) {
    const a = Math.atan2(ty - this.y, tx - this.x),
      range = this.cfg.flameRange;
    this.setLook(Math.cos(a) >= 0 ? 1 : -1);
    this.effect('flame', { a, range });
    for (const unit of [...this.world.units]) {
      if (unit === this || !this.world.isEnemy(unit.side, this.side) || unit.dead || !unit.landed || unit.stealth) continue;
      const dx = unit.x - this.x, dy = unit.y - this.y, d = Math.hypot(dx, dy) || 1,
        angle = Math.abs(wrapAngle(Math.atan2(dy, dx) - a));
      if (d > range || angle > this.cfg.flameArc) continue;
      unit.hurt(this.cfg.flameDmg, true, true, this);
      if (!unit.dead) {
        if (unit.burnT <= 0) unit.burnAcc = 0;
        unit.burnT = Math.max(unit.burnT, this.cfg.burnTime);
        unit.burnDmg = this.cfg.flameBurn;
        unit.burnSrc = { x: this.x, y: this.y, side: this.side, type: this.type };
      }
    }
    for (const tower of this.world.towers) {
      if (!this.world.isEnemy(tower.side, this.side) || tower.dead) continue;
      const dx = tower.x - this.x, dy = tower.y - this.y, d = Math.hypot(dx, dy) || 1,
        angle = Math.abs(wrapAngle(Math.atan2(dy, dx) - a));
      if (d <= range + TOWER.radius && angle <= this.cfg.flameArc) tower.hurt(this.cfg.flameDmg);
    }
  }
  kingAI(dt) {
    this.kThink -= dt;
    const et = this.world.enemyTower(this.side, this.x, this.y);
    let nearest = null,
      nd = 1e9,
      fx = 0,
      fy = 0,
      enemyKing = null;
    for (const u of [...this.world.units]) {
      if (this.world.isAlly(u.side, this.side) || u.dead || !u.landed || u.stealth || u.cfg.obstacle) continue;
      if (isLeader(u.type) && (!enemyKing || distance(this.x, this.y, u.x, u.y) < distance(this.x, this.y, enemyKing.x, enemyKing.y))) enemyKing = u;
      const dx = this.x - u.x,
        dy = this.y - u.y,
        d = Math.hypot(dx, dy) || 1;
      if (d < nd) {
        nd = d;
        nearest = u;
      }
      const th = THREAT[u.type] || 0,
        R = CELL * 3.4;
      if (th >= 1.2 && d < R) {
        const w = ((R - d) / R) * th * (this.shield ? 0.4 : 1);
        fx += (dx / d) * w;
        fy += (dy / d) * w;
      }
    }
    if (!this.shield) {
      for (const r of this.world.units) {
        if (!this.world.isAlly(r.side, this.side) || r.type !== 'rook' || r.dead || r.heldBy) continue;
        if (distance(this.x, this.y, r.x, r.y) <= CELL * 3.2) {
          this.takeRook(r);
          break;
        }
      }
    }
    if (this.shield && this.shield.dead) this.shield = null;
    let gx, gy, goalDist;
    if (et) {
      gx = et.x - this.x;
      gy = et.y - this.y;
    } else if (enemyKing) {
      gx = enemyKing.x - this.x;
      gy = enemyKing.y - this.y;
    } else if (nearest) {
      gx = nearest.x - this.x;
      gy = nearest.y - this.y;
    } else {
      gx = this.world.bx + this.world.bw / 2 - this.x;
      gy = this.world.by + this.world.bh / 2 - this.y;
    }
    goalDist = Math.hypot(gx, gy) || 1;
    gx /= goalDist;
    gy /= goalDist;
    if (this.shield) {
      let ax = gx,
        ay = gy;
      if (nearest) {
        const l = Math.hypot(nearest.x - this.x, nearest.y - this.y) || 1;
        ax = (nearest.x - this.x) / l;
        ay = (nearest.y - this.y) / l;
      }
      const tx = this.x + ax * CELL * 0.9,
        ty = this.y + ay * CELL * 0.9,
        k = Math.min(1, dt * 0.012);
      this.shield.x += (tx - this.shield.x) * k;
      this.shield.y += (ty - this.shield.y) * k;
    }
    if (this.cd <= 0) {
      if (this.type === 'general') {
        if (nearest && nd <= this.cfg.range) {
          this.cd = this.cfg.cd;
          this.circleAttack();
        } else if (nearest && nd <= CELL * this.cfg.chainRange && this.chainCd <= 0) {
          this.chainCd = this.cfg.chainCd;
          this.world.throwChain(this, nearest);
        } else if (et && goalDist <= this.cfg.range + TOWER.radius) {
          this.cd = this.cfg.cd;
          this.circleAttack();
        }
      } else if (this.type === 'dragonking') {
        if (nearest && nd <= this.cfg.flameRange) {
          this.cd = this.cfg.cd;
          this.flameAttack(nearest.x, nearest.y);
        } else if (et && goalDist <= this.cfg.flameRange + TOWER.radius) {
          this.cd = this.cfg.cd;
          this.flameAttack(et.x, et.y);
        }
      } else if (nearest && nd <= this.cfg.range) this.fireShotgun(nearest.x, nearest.y, et);
      else if (et && goalDist <= this.cfg.range + TOWER.radius) this.fireShotgun(et.x, et.y, et);
    }
    if (this.kThink <= 0) {
      this.kThink = between(500, 1100);
      const a = Math.random() * Math.PI * 2;
      this.wx = Math.cos(a);
      this.wy = Math.sin(a);
    }
    let mx = gx * 1.0 + this.wx * 0.5,
      my = gy * 1.0 + this.wy * 0.5,
      speed = this.cfg.speed;
    const fl = Math.hypot(fx, fy);
    if (fl > 0.12) {
      mx = (fx / fl) * 1.0 + gx * 0.45 + this.wx * 0.25;
      my = (fy / fl) * 1.0 + gy * 0.45 + this.wy * 0.25;
      speed *= 1.25;
    } else if (nearest && (THREAT[nearest.type] || 0) < 1.2 && nd < CELL * 3.5) {
      const ax = (nearest.x - this.x) / nd,
        ay = (nearest.y - this.y) / nd;
      if (nd > this.cfg.range * 0.7) {
        mx = ax * 0.9 + gx * 0.5 + this.wx * 0.3;
        my = ay * 0.9 + gy * 0.5 + this.wy * 0.3;
      } else {
        mx = gx * 0.4 + this.wx * 0.4;
        my = gy * 0.4 + this.wy * 0.4;
      }
    }
    if (et && goalDist < this.cfg.range * 0.8 + TOWER.radius && fl <= 0.12) {
      mx = this.wx * 0.5;
      my = this.wy * 0.5;
    }
    const l = Math.hypot(mx, my) || 1,
      k = Math.min(1, l);
    this.x += ((mx / l) * speed * k * dt) / 1000;
    this.y += ((my / l) * speed * k * dt) / 1000;
    this.moving = true;
    if (nearest && nd < this.cfg.range * 1.2) this.setLook(nearest.x >= this.x ? 1 : -1);
    else if (Math.abs(mx) > 0.05) this.setLook(mx >= 0 ? 1 : -1);
  }
  takeRook(r) {
    r.heldBy = this;
    r.chargeSpeed = 0;
    r.ramWait = 0;
    this.shield = r;
    this.note('Король взял ладью!');
  }
  fireShotgun(tx, ty, et) {
    this.cd = this.cfg.cd;
    const a = Math.atan2(ty - this.y, tx - this.x),
      cs = Math.cos(a),
      sn = Math.sin(a);
    this.setLook(cs >= 0 ? 1 : -1);
    const sx = this.x + cs * CELL * 0.85,
      sy = this.y + CELL * 0.1 + sn * CELL * 0.5;
    this.effect('kingAttack', { sx, sy, a });
    const R = this.cfg.range * 1.15;
    for (const u of [...this.world.units]) {
      if (this.world.isAlly(u.side, this.side) || u.dead || !u.landed || u.stealth || u.cfg.obstacle) continue;
      const d = distance(this.x, this.y, u.x, u.y);
      if (d > R) continue;
      const ang = Math.abs(wrapAngle(Math.atan2(u.y - this.y, u.x - this.x) - a));
      if (ang <= 0.5) {
        u.hurt(Math.round(this.cfg.dmg * (1 - (0.35 * d) / R)), true, true, this);
      }
    }
    if (et && !et.dead) {
      const d = distance(this.x, this.y, et.x, et.y);
      const ang = Math.abs(wrapAngle(Math.atan2(et.y - this.y, et.x - this.x) - a));
      if (d <= this.cfg.range + TOWER.radius && ang <= 0.6) {
        et.hurt(Math.round(this.cfg.dmg * 0.6));
      }
    }
  }
  pawnAI(t, dt) {
    if (this.dashing) {
      this.dash(dt);
      return;
    }
    if (this.cfg.dive && !this.airborne) {
      this.diveCd -= dt;
      if (this.diveCd <= 0 && t.kind === 'unit' && t.d > CELL * 1.8 && t.d <= CELL * 6) {
        this.diveCd = this.cfg.diveCd;
        this.note('Пике!');
        this.startJump(t.o.x, t.o.y, this.cfg.diveDmg, t.o);
        return;
      }
    }
    if (!this.dashed && this.world.now >= this.nextDash && t.d <= CELL * 2.8) {
      this.startDash(t);
      return;
    }
    if (t.d <= this.cfg.range + this.radius(t)) {
      if (this.cd <= 0) {
        this.cd = this.cfg.cd;
        this.hit(t, this.cfg.dmg, 0xffffff);
      }
      return;
    }
    this.advance(t, dt, this.cfg.speed);
  }
  startDash(t) {
    this.dashing = true;
    this.dashLeft--;
    this.dashed = this.dashLeft <= 0;
    this.nextDash = this.world.now + 2800;
    this.dashTarget = t;
    this.dashT = 0;

    this.effect('dash');
    this.note('Рывок!');
  }
  dash(dt) {
    const tg = this.dashTarget;
    if (!tg || !tg.o || tg.o.dead) {
      this.dashing = false;
      this.dashLeft++;
      this.dashed = false;
      return;
    }
    const dx = tg.o.x - this.x,
      dy = tg.o.y - this.y,
      d = Math.hypot(dx, dy) || 1;
    const stop = this.cfg.range * 0.8 + (tg.kind === 'tower' ? TOWER.radius : 0);
    this.setLook(dx >= 0 ? 1 : -1);
    const step = Math.min((430 * dt) / 1000, Math.max(0, d - stop));
    this.x += (dx / d) * step;
    this.y += (dy / d) * step;
    this.moving = true;
    this.dashT += dt;
    if (d - step <= stop + 2 || this.dashT > 900) {
      this.dashing = false;
      this.swing(() => {
        if (!this.dead && tg.o && !tg.o.dead) {
          tg.o.hurt(this.cfg.dashDmg, true, false, this);
          this.world.emit('slash', tg.o.x, tg.o.y, { look: this.look, big: true });
        }
      });
    }
  }
  knightAI(t, dt) {
    const sp = this.cfg.speed;
    if (this.kState === 'in') {
      let tx = t.o.x,
        ty = t.o.y,
        amp = 0.45,
        spd = sp;
      if (this.flanking) {
        if (t.d < CELL * 1.8) this.flanking = false;
        else {
          let px = t.o.x + this.flank * CELL * 3.4;
          if (px < this.world.bx + CELL * 0.5 || px > this.world.bx + this.world.bw - CELL * 0.5) {
            this.flank *= -1;
            px = t.o.x + this.flank * CELL * 3.4;
          }
          tx = clamp(px, this.world.bx + CELL * 0.5, this.world.bx + this.world.bw - CELL * 0.5);
          ty = t.o.y;
          amp = 0.3;
          spd *= 1.15;
          if (Math.hypot(tx - this.x, ty - this.y) < CELL * 1.0) this.flanking = false;
        }
      }
      const fdx = tx - this.x,
        fdy = ty - this.y,
        fd = Math.hypot(fdx, fdy) || 1;
      const c = this.chaos(fdx, fdy, fd, amp),
        [mx, my] = this.separate(c[0], c[1]);
      this.x += (mx * spd * dt) / 1000;
      this.y += (my * spd * dt) / 1000;
      this.moving = true;
      this.setLook(mx >= 0 ? 1 : -1);
      if (!this.flanking && t.d <= CELL * 2.3) {
        this.kState = 'charge';
        this.heading = Math.atan2(t.o.y - this.y, t.o.x - this.x);
        this.chargeLeft = CELL * 5.5;
        this.hitDone = false;
        this.passLeft = 0;
        this.effect('dash');
      }
    } else if (this.kState === 'charge') {
      const e = this.enemy();
      if (!this.hitDone && e) {
        const da = wrapAngle(Math.atan2(e.o.y - this.y, e.o.x - this.x) - this.heading);
        this.heading += clamp(da, (-4 * dt) / 1000, (4 * dt) / 1000);
      }
      const step = (sp * 1.55 * dt) / 1000;
      this.x += Math.cos(this.heading) * step;
      this.y += Math.sin(this.heading) * step;
      this.moving = true;
      this.setLook(Math.cos(this.heading) >= 0 ? 1 : -1);
      this.chargeLeft -= step;
      if (this.cd <= 0) {
        let tg = null;
        if (e && e.d <= this.cfg.range) tg = e;
        else if (!e) {
          const et = this.world.enemyTower(this.side, this.x, this.y);
          if (et) {
            const dd = distance(this.x, this.y, et.x, et.y);
            if (dd <= this.cfg.range + TOWER.radius) tg = { kind: 'tower', o: et, d: dd };
          }
        }
        if (tg) {
          this.cd = this.cfg.cd;
          this.hit(tg, this.cfg.dmg, 0xffd166);
          this.hitDone = true;
          this.passLeft = CELL * 3.2;
        }
      }
      if (this.hitDone) {
        this.passLeft -= step;
        if (this.passLeft <= 0) this.startTurn();
      } else if (this.chargeLeft <= 0) this.startTurn();
    } else {
      this.kWait -= dt;
      const e = this.enemy();
      let want = this.heading;
      if (e) want = Math.atan2(e.o.y - this.y, e.o.x - this.x);
      else {
        const et = this.world.enemyTower(this.side, this.x, this.y);
        if (et) want = Math.atan2(et.y - this.y, et.x - this.x);
      }
      const da = wrapAngle(want - this.heading);
      this.heading += clamp(da, (-3.4 * dt) / 1000, (3.4 * dt) / 1000);
      const step = (sp * 1.2 * dt) / 1000;
      this.x += Math.cos(this.heading) * step;
      this.y += Math.sin(this.heading) * step;
      this.moving = true;
      this.setLook(Math.cos(this.heading) >= 0 ? 1 : -1);
      if ((Math.abs(da) < 0.4 && this.kWait <= 1000) || this.kWait <= 0) {
        this.kState = 'in';
        this.flanking = true;
        this.flank *= -1;
      }
    }
  }
  startTurn() {
    this.kState = 'turn';
    this.kWait = 1300;
    this.effect('turn');
  }
  chancellorAI(t, dt) {
    if (t.d > this.cfg.range + this.radius(t)) {
      this.advance(t, dt, this.cfg.speed);
      return;
    }
    this.setLook(t.o.x >= this.x ? 1 : -1);
    if (this.machineReload > 0) return;
    if (this.machineShots <= 0) {
      this.machineShots = this.cfg.clip;
      this.machineFired = 0;
      this.machineTimer = 0;
    }
    this.machineTimer -= dt;
    if (this.machineTimer > 0) return;
    this.world.shoot(this, t.o, this.cfg.dmg, 'small', 0.7, 0.1);
    this.machineShots--;
    this.machineFired++;
    if (this.machineShots > 0) {
      this.machineTimer = Math.max(100, this.cfg.firstShot - this.machineFired * 70);
    } else {
      this.machineReload = this.cfg.reload;
      this.note('Перезарядка');
    }
  }
  archbishopAI(t, dt) {
    if (t.kind === 'unit' && t.d <= this.cfg.meleeRange) {
      if (this.bayonetCd <= 0) {
        this.bayonetCd = this.cfg.meleeCd;
        this.setLook(t.o.x >= this.x ? 1 : -1);
        this.effect('bayonet');
        this.hit(t, this.cfg.meleeDmg, 0xffd166);
      }
      return;
    }
    if (t.d <= this.cfg.range + this.radius(t)) {
      if (this.cd <= 0) {
        this.cd = this.cfg.cd;
        this.shoot(t, this.cfg.dmg);
      }
      return;
    }
    this.advance(t, dt, this.cfg.speed);
  }
  alfilAI(t, dt) {
    if (t.kind === 'unit' && t.d <= this.cfg.stompRange && this.stompCd <= 0) {
      this.stompCd = this.cfg.stompCd;
      this.effect('stomp', { r: this.cfg.stompRange });
      for (const u of [...this.world.units]) {
        if (this.world.isEnemy(u.side, this.side) && !u.dead && u.landed && !u.cfg.obstacle && distance(this.x, this.y, u.x, u.y) <= this.cfg.stompRange)
          u.hurt(this.cfg.stompDmg, false, false, this);
      }
      const tower = this.world.enemyTower(this.side, this.x, this.y);
      if (tower && distance(this.x, this.y, tower.x, tower.y) <= this.cfg.stompRange + TOWER.radius)
        tower.hurt(this.cfg.stompDmg);
    }
    if (t.d <= this.cfg.range + this.radius(t)) {
      if (this.waterCd <= 0) {
        this.waterCd = this.cfg.cd;
        this.world.shoot(this, t.o, this.cfg.dmg, 'water', 0.58, -0.12);
      }
      return;
    }
    this.advance(t, dt, this.cfg.speed);
  }
  grasshopperAI(t, dt) {
    if (this.cd <= 0 && t.d <= this.cfg.leapRange && (t.kind === 'unit' || t.kind === 'tower')) {
      this.cd = this.cfg.cd;
      this.chainJumps = 0;
      this.jumpVictim = t.o;
      this.jumpVictimDmg = this.cfg.leapDmg;
      const extra = t.kind === 'tower' ? TOWER.radius * 0.8 : 0;
      const dx = t.o.x - this.x, dy = t.o.y - this.y, d = Math.hypot(dx, dy) || 1;
      this.startJump(t.o.x + dx / d * extra, t.o.y + dy / d * extra, 0, t.o);
      return;
    }
    this.advance(t, dt, this.cfg.speed);
  }
  dabbabaAI(t, dt) {
    if (t.d > this.cfg.range + this.radius(t)) {
      this.turretShots = 0;
      this.turretAngle = wrapAngle(this.turretAngle + dt * 0.0018);
      this.moving = false;
      return;
    }
    const wanted = Math.atan2(t.o.y - this.y, t.o.x - this.x);
    this.turretAngle = wrapAngle(this.turretAngle + clamp(wrapAngle(wanted - this.turretAngle), -dt * 0.004, dt * 0.004));
    this.setLook(t.o.x >= this.x ? 1 : -1);
    if (this.turretReload > 0) return;
    if (this.turretShots <= 0) {
      this.turretShots = this.cfg.clip;
      this.turretTimer = 0;
    }
    this.turretTimer -= dt;
    if (this.turretTimer > 0) return;
    this.world.shoot(this, t.o, this.cfg.dmg, 'small', 0.65, -0.05);
    this.turretShots--;
    this.selfHurt(this.cfg.selfDmg, true);
    this.effect('turretKick');
    if (this.turretShots > 0) this.turretTimer = 170;
    else {
      this.turretReload = this.cfg.reload;
      this.note('Остывает');
    }
  }
  alibabaAI(t, dt) {
    if (this.teleportCd <= 0 && t.kind === 'unit' && t.d > this.cfg.range * 1.5 && t.d <= this.cfg.teleportRange) {
      const dx = this.x - t.o.x, dy = this.y - t.o.y, d = Math.hypot(dx, dy) || 1;
      const fromX = this.x, fromY = this.y, m = CELL * 0.5;
      this.x = clamp(t.o.x + dx / d * CELL * 0.9, this.world.bx + m, this.world.bx + this.world.bw - m);
      this.y = clamp(t.o.y + dy / d * CELL * 0.9, this.world.by + m, this.world.by + this.world.bh - m);
      this.teleportCd = this.cfg.teleportCd;
      this.effect('teleport', { fromX, fromY });
      this.note('Телепорт!');
      return;
    }
    if (t.d <= this.cfg.range + this.radius(t)) {
      if (this.cd <= 0) {
        this.cd = this.cfg.cd;
        this.hit(t, this.cfg.dmg, 0xb36cff);
      }
      return;
    }
    this.advance(t, dt, this.cfg.speed);
  }
  ferzAI(t, dt) {
    if (t.d <= this.cfg.pistolRange + this.radius(t)) {
      this.setLook(t.o.x >= this.x ? 1 : -1);
      if (this.pistolCd <= 0) {
        this.pistolCd = this.cfg.pistolCd;
        this.world.shoot(this, t.o, this.cfg.pistolDmg, 'heavy', 0.52, 0.16);
      }
      return;
    }
    this.advance(t, dt, this.cfg.speed);
  }
  weaselAI(t, dt) {
    if (t.d <= this.cfg.range + this.radius(t)) {
      this.setLook(t.o.x >= this.x ? 1 : -1);
      if (this.cd <= 0) {
        this.cd = this.cfg.cd;
        this.world.shoot(this, t.o, this.cfg.dmg, 'bounce', 0.48, -0.12);
      }
      return;
    }
    this.advance(t, dt, this.cfg.speed);
  }
  torpedoAI(t, dt) {
    if (!this.torpedoHeading) {
      const dx = t.o.x - this.x, dy = t.o.y - this.y, d = Math.hypot(dx, dy) || 1;
      this.torpedoHeading = { x: dx / d, y: dy / d };
      this.setLook(dx >= 0 ? 1 : -1);
      this.note('Запуск!');
    }
    const h = this.torpedoHeading, step = (this.cfg.speed * dt) / 1000;
    this.x += h.x * step;
    this.y += h.y * step;
    this.moving = true;
    const hitR2 = (CELL * 0.46) * (CELL * 0.46);
    const collision = this.world.units.some((u) => {
      if (u === this || u.dead || !u.landed) return false;
      const dx = u.x - this.x, dy = u.y - this.y;
      return dx * dx + dy * dy < hitR2;
    });
    const towerTarget = this.world.enemyTower(this.side, this.x, this.y);
    const towerR = TOWER.radius + CELL * 0.4;
    const towerDx = towerTarget ? towerTarget.x - this.x : 0,
      towerDy = towerTarget ? towerTarget.y - this.y : 0;
    const tower = Boolean(towerTarget) && towerDx * towerDx + towerDy * towerDy < towerR * towerR;
    const m = CELL * 0.4;
    if (collision || tower || this.x <= this.world.bx + m || this.x >= this.world.bx + this.world.bw - m || this.y <= this.world.by + m || this.y >= this.world.by + this.world.bh - m)
      this.die();
  }
  bishopAI(t, dt) {
    if (t.d <= this.cfg.range + this.radius(t)) {
      if (this.cd <= 0) {
        this.cd = this.cfg.cd;
        this.shoot(t, this.cfg.dmg);
        if (this.cfg.cannon && this.cfg.selfDmg) this.selfHurt(this.cfg.selfDmg);
      }
      return;
    }
    this.advance(t, dt, this.cfg.speed);
  }
  rookAI(t, dt) {
    if (this.ramWait > 0) {
      this.ramWait -= dt;
      return;
    }
    if (this.chargeSpeed === 0) this.chargeSpeed = this.cfg.speed * 0.5;
    this.chargeSpeed = Math.min(this.cfg.speed * 2.4, this.chargeSpeed + (this.cfg.speed * dt) / 700);
    const dx = t.o.x - this.x,
      dy = t.o.y - this.y,
      d = Math.hypot(dx, dy) || 1,
      c = this.chaos(dx, dy, d, 0.5),
      [mx, my] = this.separate(c[0], c[1]);
    this.x += (mx * this.chargeSpeed * dt) / 1000;
    this.y += (my * this.chargeSpeed * dt) / 1000;
    this.moving = true;

    if (t.d <= this.cfg.range + this.radius(t)) {
      const dmg = Math.round(this.cfg.dmg * (this.chargeSpeed / (this.cfg.speed * 0.5)));

      this.dealDamage(t, dmg, 0xff7b54, dmg >= 40);
      if (this.cfg.knock && t.kind === 'unit') this.knockOf(t.o, this.cfg.knock);
      this.effect('ram');
      this.ramWait = this.cfg.cd;
      this.chargeSpeed = 0;
      const m = CELL * 0.4,
        nx = clamp(this.x - (dx / d) * CELL * 0.9, this.world.bx + m, this.world.bx + this.world.bw - m),
        ny = clamp(this.y - (dy / d) * CELL * 0.9, this.world.by + m, this.world.by + this.world.bh - m);
      this.moveTo(nx, ny, 260);
    }
  }
  queenAI(t, dt) {
    if (this.burst > 0) {
      this.burstT -= dt;
      if (this.burstT <= 0) {
        this.burstT = 85;
        this.burst--;
        if (t.o && !t.o.dead) this.shoot(t, this.cfg.pistolDmg);
      }
    }
    if (t.d <= this.cfg.range + this.radius(t)) {
      if (this.cd <= 0) {
        this.cd = this.cfg.cd;
        this.circleAttack(t);
        this.flanking = true;
        this.flank *= -1;
      }
      return;
    }
    if (t.d <= this.cfg.pistolRange && this.pistolCd <= 0) {
      this.pistolCd = this.cfg.pistolCd;
      if (this.cfg.smg) {
        this.burst = this.cfg.smgBurst || 9;
        this.burstT = 0;
        this.note('Очередь!');
      } else this.shoot(t, this.cfg.pistolDmg);
      return;
    }
    if (this.flanking && t.kind === 'unit' && this.flankMove(t, dt, this.cfg.speed)) return;
    this.advance(t, dt, this.cfg.speed);
  }
  flankMove(t, dt, speed) {
    let px = t.o.x + this.flank * CELL * 3.2;
    if (px < this.world.bx + CELL * 0.5 || px > this.world.bx + this.world.bw - CELL * 0.5) {
      this.flank *= -1;
      px = t.o.x + this.flank * CELL * 3.2;
    }
    px = clamp(px, this.world.bx + CELL * 0.5, this.world.bx + this.world.bw - CELL * 0.5);
    const dx = px - this.x,
      dy = t.o.y - this.y,
      d = Math.hypot(dx, dy) || 1;
    if (d < CELL * 0.9 || t.d < CELL * 2.2) {
      this.flanking = false;
      return false;
    }
    const c = this.chaos(dx, dy, d, 0.5),
      [mx, my] = this.separate(c[0], c[1]);
    this.x += (mx * speed * dt) / 1000;
    this.y += (my * speed * dt) / 1000;
    this.moving = true;
    return true;
  }
  advance(t, dt, speed) {
    const dx = t.o.x - this.x,
      dy = t.o.y - this.y,
      d = Math.hypot(dx, dy) || 1;
    let dir = [dx / d, dy / d];
    if (this.type !== 'pawn' && !this.cfg.straight) dir = this.chaos(dx, dy, d, 0.95);
    const [mx, my] = this.separate(dir[0], dir[1]);
    this.x += (mx * speed * dt) / 1000;
    this.y += (my * speed * dt) / 1000;
    this.moving = true;
  }
  dealDamage(t, dmg, color, crit) {
    if (!t.o || t.o.dead) return;
    if (this.cfg.backstab && this.stealth && t.kind === 'unit' && !isLeader(t.o.type) && !t.o.cfg.obstacle) {
      dmg = Math.min(60, Math.round(dmg * this.cfg.backstab));
      crit = true;
      this.world.emit('note', t.o.x, t.o.y, { text: 'В спину!' });
    }
    if (this.cfg.combo) dmg = this.comboDmg(dmg, t.o);
    t.o.hurt(dmg, crit, false, this);
    if (this.stealth) this.revealSelf();
  }
  comboDmg(d, o) {
    const now = this.world.now;
    this.hitLog = this.hitLog.filter((q) => now - q.t < 1000);
    this.hitLog.push({ t: now, o });
    const n = new Set(this.hitLog.map((q) => q.o)).size,
      m = Math.min(1 + this.cfg.combo * (n - 1), 2.8);
    if (n >= 3) this.note('Комбо ×' + m.toFixed(1));
    return Math.round(d * m);
  }

  hit(t, dmg, color) {
    if (['sword', 'stick', 'longsword', 'katana', 'saber', 'knife', 'dagger'].includes(this.cfg.weapon)) {
      this.swing(() => {
        if (!t.o.dead) {
          this.dealDamage(t, dmg, color);
          this.world.emit('slash', t.o.x, t.o.y, { look: this.look });
        }
      });
    } else {
      this.effect('thrust');
      this.dealDamage(t, dmg, color);
    }
  }
  circleAttack() {
    const RR = CELL * (this.cfg.circleR || 1.15);
    this.effect('spin', { r: RR });
    const dmg = this.cfg.circleDmg;
    for (const u of [...this.world.units]) {
      if (this.world.isAlly(u.side, this.side) || u.dead || !u.landed || u.stealth || u.cfg.obstacle) continue;
      if (distance(this.x, this.y, u.x, u.y) <= RR) {
        u.hurt(isLeader(u.type) ? dmg * (this.cfg.kingMul || 1) : dmg, false, false, this);
      }
    }
    const et = this.world.enemyTower(this.side, this.x, this.y);
    if (et && distance(this.x, this.y, et.x, et.y) <= RR + TOWER.radius) {
      et.hurt(dmg * (this.cfg.towerMul || 1));
    }
  }
  samuraiAI(t, dt) {
    const centerX = this.world.bx + this.world.bw / 2;
    const centerY = this.world.by + this.world.bh / 2;
    const forward = this.world.forward(this.side);
    if (!this.sCrossed && (this.x - centerX) * forward.x + (this.y - centerY) * forward.y >= 0) {
      this.sCrossed = true;
      this.note('Свобода!');
    }
    if (!this.sCrossed) {
      if (t.d <= this.cfg.range + this.radius(t)) {
        if (this.cd <= 0) {
          this.cd = this.cfg.cd;
          this.hit(t, this.cfg.dmg, 0xffffff);
        }
        return;
      }
      const [mx, my] = this.separate(forward.x, forward.y);
      this.x += (mx * this.cfg.speed * dt) / 1000;
      this.y += (my * this.cfg.speed * dt) / 1000;
      this.moving = true;
      return;
    }
    this.pawnAI(t, dt);
  }

  shootArrow(t) {
    this.world.shoot(this, t.o, this.cfg.bowDmg, 'arrow', 0.4, -0.3);
    this.bowCd = this.cfg.bowCd;
  }
  knockOf(o, dist) {
    if (!o || o.dead || !o.cfg || o.cfg.obstacle || isLeader(o.type) || o.airborne) return;
    const ux = o.x - this.x,
      uy = o.y - this.y,
      ud = Math.hypot(ux, uy) || 1,
      m = CELL * 0.4;
    const kx = clamp(o.x + (ux / ud) * dist, this.world.bx + m, this.world.bx + this.world.bw - m),
      ky = clamp(o.y + (uy / ud) * dist, this.world.by + m, this.world.by + this.world.bh - m);
    o.moveTo(kx, ky, 280);
    o.frozenT = Math.max(o.frozenT, 450);
  }
  buffaloAI(t, dt) {
    this.bowCd = Math.max(0, this.bowCd - dt);
    if (this.ramWait > 0) {
      this.ramWait -= dt;
      if (t.d <= this.cfg.bowRange && this.bowCd <= 0) this.shootArrow(t);
      return;
    }
    if (this.chargeSpeed === 0) this.chargeSpeed = this.cfg.speed * 0.5;
    this.chargeSpeed = Math.min(this.cfg.speed * 1.8, this.chargeSpeed + (this.cfg.speed * dt) / 800);
    if (t.d > CELL * 2.5 && t.d <= this.cfg.bowRange && this.bowCd <= 0) this.shootArrow(t);
    const dx = t.o.x - this.x,
      dy = t.o.y - this.y,
      d = Math.hypot(dx, dy) || 1,
      c = this.chaos(dx, dy, d, 0.5),
      [mx, my] = this.separate(c[0], c[1]);
    this.x += (mx * this.chargeSpeed * dt) / 1000;
    this.y += (my * this.chargeSpeed * dt) / 1000;
    this.moving = true;

    if (t.d <= this.cfg.range + this.radius(t)) {
      const k = this.chargeSpeed / (this.cfg.speed * 0.5),
        dmg = Math.round(this.cfg.dmg * Math.min(1.65, k * 0.7));
      this.dealDamage(t, dmg, 0xff7b54, dmg >= 40);
      this.effect('ram');
      if (t.kind === 'unit') this.knockOf(t.o, this.cfg.knock);
      this.ramWait = this.cfg.cd;
      this.chargeSpeed = 0;
      const bm = CELL * 0.4,
        nx = clamp(this.x - (dx / d) * CELL * 0.7, this.world.bx + bm, this.world.bx + this.world.bw - bm),
        ny = clamp(this.y - (dy / d) * CELL * 0.7, this.world.by + bm, this.world.by + this.world.bh - bm);
      this.moveTo(nx, ny, 240);
    }
  }
  treeAI(t, dt) {
    if (this.cfg.cloneEvery) {
      this.growT -= dt;
      if (this.growT <= 0) {
        this.growT = this.cfg.cloneEvery;
        this.growClone();
      }
    }
    if (t.d <= this.cfg.range + this.radius(t)) {
      if (this.cd <= 0) {
        this.cd = this.cfg.cd;
        this.hit(t, this.cfg.dmg, 0x7bd98a);
      }
    }
  }
  growClone() {
    const kids = this.world.units.filter((u) => u.parentTree === this && !u.dead).length;
    if (kids >= this.cfg.maxClones) return;
    for (let k = 0; k < 10; k++) {
      const a = Math.random() * Math.PI * 2,
        m = CELL * 0.4;
      const nx = clamp(this.x + Math.cos(a) * CELL * 1.1, this.world.bx + m, this.world.bx + this.world.bw - m),
        ny = clamp(this.y + Math.sin(a) * CELL * 1.1, this.world.by + m, this.world.by + this.world.bh - m);
      if (
        this.world.units.some(
          (u) => !u.dead && u.landed && !u.cfg.obstacle && distance(u.x, u.y, nx, ny) < CELL * 0.6,
        )
      )
        continue;
      if (this.world.units.some((u) => u.cfg.obstacle && !u.dead && wallInfo(u, nx, ny).d < CELL * 0.5)) continue;

      const child = this.world.addUnit(nx, ny, this.side, 'sapling');
      child.parentTree = this;
      return;
    }
  }
  hookLine(tx, ty) {
    this.effect('hook', { tx, ty });
  }
  amazonAI(t, dt) {
    this.hookCd -= dt;
    if (this.hookCd <= 0 && t.kind === 'unit' && !t.o.dead) {
      const o = t.o,
        pullable = !o.cfg.obstacle && !isLeader(o.type) && !o.airborne;
      if (pullable && t.d > CELL * 2.4 && t.d <= this.cfg.hookRange && Math.random() < 0.65) {
        this.hookCd = this.cfg.hookCd;
        this.hookLine(o.x, o.y);
        this.note('Крюк!');
        const ux = o.x - this.x,
          uy = o.y - this.y,
          ud = Math.hypot(ux, uy) || 1;
        o.moveTo(this.x + (ux / ud) * CELL * 0.9, this.y + (uy / ud) * CELL * 0.9, 260, true);
        o.frozenT = Math.max(o.frozenT, 650);
        return;
      }
      if (t.d > CELL * 4.5) {
        this.hookCd = this.cfg.hookCd;
        const dx = o.x - this.x,
          dy = o.y - this.y,
          d = Math.hypot(dx, dy) || 1,
          run = Math.min(d - CELL * 1.6, CELL * 7),
          m = CELL * 0.5;
        const nx = clamp(this.x + (dx / d) * run, this.world.bx + m, this.world.bx + this.world.bw - m),
          ny = clamp(this.y + (dy / d) * run, this.world.by + m, this.world.by + this.world.bh - m);
        this.hookLine(nx, ny);
        this.note('Рывок крюком!');
        this.moveTo(nx, ny, 280, true);
        return;
      }
    }
    if (t.d <= this.cfg.range + this.radius(t)) {
      if (this.cd <= 0) {
        this.cd = this.cfg.cd;
        this.circleAttack(t);
        this.flanking = true;
        this.flank *= -1;
      }
      return;
    }
    if (this.flanking && t.kind === 'unit' && this.flankMove(t, dt, this.cfg.speed)) return;
    this.advance(t, dt, this.cfg.speed);
  }
  dknightAI(t, dt) {
    this.pierceCd -= dt;
    if (this.pierce) {
      this.pierceStep(dt);
      return;
    }
    if (this.pierceCd <= 0 && t.d >= CELL * 2 && t.d <= CELL * 6.5) {
      const dx = t.o.x - this.x,
        dy = t.o.y - this.y,
        d = Math.hypot(dx, dy) || 1;
      this.pierce = { dx: dx / d, dy: dy / d, left: this.cfg.pierceLen, hit: new Set(), gh: 0 };
      this.setLook(dx >= 0 ? 1 : -1);
      this.note('Пронзающий рывок!');
      return;
    }
    this.knightAI(t, dt);
  }
  pierceStep(dt) {
    const p = this.pierce,
      step = Math.min((560 * dt) / 1000, p.left);
    this.x += p.dx * step;
    this.y += p.dy * step;
    p.left -= step;
    this.moving = true;
    for (const u of [...this.world.units]) {
      if (this.world.isAlly(u.side, this.side) || u.dead || !u.landed || u.stealth || u.cfg.obstacle || p.hit.has(u)) continue;
      if (distance(this.x, this.y, u.x, u.y) <= CELL * 0.8) {
        p.hit.add(u);
        u.hurt(this.cfg.pierceDmg, true, false, this);
        this.world.emit('slash', u.x, u.y, { look: this.look, big: true });
      }
    }
    const et = this.world.enemyTower(this.side, this.x, this.y);
    if (et && !p.hit.has(et) && distance(this.x, this.y, et.x, et.y) <= CELL * 0.9 + TOWER.radius) {
      p.hit.add(et);
      et.hurt(this.cfg.pierceDmg);
    }
    const m = CELL * 0.4;
    if (p.left <= 0 || this.x <= this.world.bx + m || this.x >= this.world.bx + this.world.bw - m || this.y <= this.world.by + m || this.y >= this.world.by + this.world.bh - m) {
      this.pierce = null;
      this.pierceCd = this.cfg.pierceCd;
    }
  }

  shoot(t, dmg) {
    const { cannon, arrow, weapon, freeze, heavy, fireball } = this.cfg;
    if (cannon) this.world.shoot(this, t.o, dmg, 'cannon', 0.4, -0.24);
    else if (arrow) this.world.shoot(this, t.o, dmg, 'arrow', 0.35, -0.9);
    else if (fireball) this.world.shoot(this, t.o, dmg, 'fireball', 0.4, -0.6);
    else if (weapon === 'staff') this.world.shoot(this, t.o, dmg, freeze ? 'ice' : 'magic', 0.4, -0.6);
    else if (weapon === 'rifle') this.world.shoot(this, t.o, dmg, heavy ? 'heavy' : 'shot', 0.75, 0.16);
    else this.world.shoot(this, t.o, dmg, 'small', 0.6, 0.3);
  }
}
