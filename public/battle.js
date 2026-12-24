import {
  TYPES,
  TOWER,
  W,
  H,
  COLS,
  ROWS,
  CELL,
  BX,
  BY,
  BW,
  BH,
  MANA_INTERVAL,
  MAX_MANA,
  FOUR_PLAYER_SIDES,
  FOUR_PLAYER_TEAMS,
  cardConfig,
  distance,
  between,
  clamp,
  startHand,
  drawFrom,
  pickOf,
  other,
  LEADERS,
  isLeader,
  inDeploymentZone,
} from './rules.js';
import { Unit } from './unit.js';
import { Score } from './score.js';
import { rollHat } from './newyear.js';

const round = (n) => Math.round(n * 10) / 10;
const pos = (obj) => ({ id: obj.id, x: round(obj.x), y: round(obj.y), side: obj.side });
const inZone = (z, u) => Math.abs(u.x - z.x) <= z.half && Math.abs(u.y - z.y) <= z.half;

class Tower {
  constructor(world, side) {
    this.world = world;
    this.id = world.nextId++;
    this.side = side;
    const home = world.home(side);
    this.x = home.x;
    this.y = home.y;
    this.hp = this.max = TOWER.hp;
    this.dead = false;
  }
  hurt(n, crit = false) {
    if (this.dead) return;
    this.hp = Math.max(0, this.hp - n);
    this.world.emit('towerHit', this.x, this.y, { id: this.id, n: round(n), crit, side: this.side });
    if (this.hp === 0) {
      this.dead = true;
      this.world.towers.splice(this.world.towers.indexOf(this), 1);
      if (this.world.mode === 'strategy' && this.world.format === 'duel') {
        this.world.winner = this.world.isEnemy(this.side, 'white') ? 'white' : 'black';
        this.world.killer = { name: 'Башня', side: this.world.winner };
      } else this.world.spawnLeader(this.side, this.x, this.y + CELL * 0.3);
    }
  }
}

function player({ deck, masters = [], mana = 0, energy = 1, mode = 'standard', leader = 'king' }) {
  const cardPool = mode === 'strategy'
    ? deck.filter((type) => TYPES[type] && !TYPES[type].obstacle && !TYPES[type].spell && !TYPES[type].squad && type !== 'king')
    : deck;
  const usableDeck = mode === 'strategy' && cardPool.length < 3 ? ['peasant', 'pawn', 'knight'] : cardPool;
  return {
    deck: usableDeck.slice(),
    masters: new Set(masters),
    leader: LEADERS.includes(leader) ? leader : 'king',
    hand: startHand(usableDeck),
    drawAt: [0, 0, 0],
    cooldowns: {},
    rerollReadyAt: 0,
    buildReadyAt: 0,
    orders: {},
    rev: 0,
    mana,
    energy,
    progress: 0,
    score: new Score(),
  };
}

// The same model runs locally for solo games and exclusively on the worker in PvP.
// The network boundary is play() -> step() -> frame(); no renderer objects cross it.
export class Battle {
  constructor({ mode, white, black, format = 'duel', players: playerSeats = null }) {
    this.mode = mode;
    this.format = format;
    this.cols = mode === 'strategy' ? COLS * 2 : COLS;
    this.rows = mode === 'strategy' ? ROWS * 2 : ROWS;
    this.bw = this.cols * CELL;
    this.bh = this.rows * CELL;
    this.bx = mode === 'strategy' ? W / 2 - this.bw / 2 : BX;
    this.by = mode === 'strategy' ? H / 2 - this.bh / 2 : BY;
    this.cellX = (c) => this.bx + (c + 0.5) * CELL;
    this.cellY = (r) => this.by + (r + 0.5) * CELL;
    this.sides = format === 'ffa4' || format === 'teams4' ? FOUR_PLAYER_SIDES.slice() : ['white', 'black'];
    this.players = format === 'ffa4' || format === 'teams4'
      ? Object.fromEntries(this.sides.map((side) => [side, player({ ...(playerSeats?.[side] || white || black), mode })]))
      : { white: player({ ...white, mode }), black: player({ ...black, mode }) };
    this.manaInterval = mode === 'blitz' ? MANA_INTERVAL / 2 : MANA_INTERVAL;
    this.timeScale = mode === 'blitz' ? 1.5 : 1;
    this.now = 0;
    this.spawnRev = 0;
    this.nextId = 1;
    this.units = [];
    this.bullets = [];
    this.zones = [];
    this.controlPoints = mode === 'strategy' && format === 'duel'
      ? [-1, 1].map((direction) => ({
          id: direction < 0 ? 'west' : 'east',
          x: this.bx + this.bw / 2 + direction * CELL * 4.2,
          y: this.by + this.bh / 2,
          radius: CELL * 0.95,
          owner: null,
          progress: 0,
        }))
      : [];
    this.towers = this.sides.map((side) => new Tower(this, side));
    this.terrain = [];
    if (mode === 'strategy' && format === 'duel') this.createStrategyTerrain();
    this.eliminated = new Set();
    this.winnerTeam = null;
    this.events = [];
    this.playLog = [];
    this.playSequence = 0;
    this.tasks = [];
    this.winner = null;
    this.draw = false;
    this.kingDeaths = {};
    this.killer = null;
    if (mode === 'duck') {
      this.duck = this.addUnit(this.bx + this.bw / 2, this.by + this.bh / 2 + CELL * 0.2, 'neutral', 'duck');
      this.duckCd = 7500;
    }
  }
  createStrategyTerrain() {
    const props = [
      [4, 5, 'tree'], [5, 5, 'tree'], [4, 14, 'tree'], [5, 14, 'tree'],
      [26, 5, 'tree'], [27, 5, 'tree'], [26, 14, 'tree'], [27, 14, 'tree'],
      [15, 4, 'rock'], [16, 4, 'rock'], [15, 15, 'rock'], [16, 15, 'rock'],
    ];
    for (const [c, r, kind] of props) {
      const type = kind === 'tree' ? 'tree' : 'wall';
      const prop = this.addUnit(this.cellX(c), this.cellY(r), 'neutral', type);
      prop.terrain = true;
      prop.terrainKind = kind;
      prop.cfg = {
        ...prop.cfg,
        ai: 'static', speed: 0, obstacle: true, indestructible: true, decay: 0,
        halfW: kind === 'tree' ? CELL * 0.34 : CELL * 0.42,
        halfH: kind === 'tree' ? CELL * 0.34 : CELL * 0.35,
      };
      prop.hp = prop.max = 999999;
      this.terrain.push(prop);
    }
  }
  home(side) {
    if (this.format === 'ffa4' || this.format === 'teams4') {
      const right = side === 'ne' || side === 'se';
      const bottom = side === 'se' || side === 'sw';
      return {
        x: this.bx + (right ? this.cols - 1.1 : 1.1) * CELL,
        y: this.by + (bottom ? this.rows - 1.1 : 1.1) * CELL,
      };
    }
    return { x: this.bx + this.bw / 2, y: this.by + (side === 'white' ? this.rows - 0.9 : 0.9) * CELL };
  }
  inHomeHalf(side, x, y) {
    const home = this.home(side), cx = this.bx + this.bw / 2, cy = this.by + this.bh / 2;
    return (Math.abs(home.x - cx) < 1 || (home.x < cx ? x <= cx : x >= cx)) &&
      (Math.abs(home.y - cy) < 1 || (home.y < cy ? y <= cy : y >= cy));
  }
  clampToHomeHalf(side, x, y) {
    const home = this.home(side), cx = this.bx + this.bw / 2, cy = this.by + this.bh / 2, m = CELL * 0.4;
    const loX = this.bx + m, hiX = this.bx + this.bw - m,
      loY = this.by + m, hiY = this.by + this.bh - m;
    return {
      x: Math.abs(home.x - cx) < 1 ? clamp(x, loX, hiX) : home.x < cx ? clamp(x, loX, cx - m) : clamp(x, cx + m, hiX),
      y: Math.abs(home.y - cy) < 1 ? clamp(y, loY, hiY) : home.y < cy ? clamp(y, loY, cy - m) : clamp(y, cy + m, hiY),
    };
  }
  teamOf(side) {
    if (this.format === 'teams4') return FOUR_PLAYER_TEAMS[side];
    if (this.format === 'ffa4') return side;
    return side;
  }
  isAlly(a, b) {
    if (a === 'neutral' || b === 'neutral') return a === b;
    return this.teamOf(a) === this.teamOf(b);
  }
  isEnemy(a, b) {
    return a !== 'neutral' && b !== 'neutral' && !this.isAlly(a, b);
  }
  eliminate(side) {
    if (!this.sides.includes(side) || this.eliminated.has(side)) return;
    this.eliminated.add(side);
    for (const unit of [...this.units]) {
      if (unit.side !== side) continue;
      unit.dead = true;
      this.units.splice(this.units.indexOf(unit), 1);
      unit.effect('die', { side, type: unit.type, fallDir: unit.look || 1 });
    }
    for (const tower of this.towers.filter((item) => item.side === side)) {
      tower.dead = true;
      this.towers.splice(this.towers.indexOf(tower), 1);
      this.emit('towerDie', tower.x, tower.y, { id: tower.id, side });
    }
    const survivors = this.sides.filter((candidate) => !this.eliminated.has(candidate));
    const teams = new Set(survivors.map((candidate) => this.teamOf(candidate)));
    if (!survivors.length) {
      this.winner = null;
      this.draw = true;
    } else if (this.format === 'ffa4' && survivors.length === 1) {
      this.winner = survivors[0];
      this.winnerTeam = survivors[0];
    } else if (this.format === 'teams4' && teams.size === 1) {
      this.winnerTeam = [...teams][0];
      this.winner = survivors[0];
    }
  }
  forward(side) {
    const home = this.home(side);
    let x = this.bx + this.bw / 2 - home.x;
    let y = this.by + this.bh / 2 - home.y;
    const length = Math.hypot(x, y) || 1;
    return { x: x / length, y: y / length };
  }
  enemySide(side, x = this.home(side).x, y = this.home(side).y) {
    return this.sides
      .filter((candidate) => this.isEnemy(candidate, side) && !this.eliminated.has(candidate))
      .sort((a, b) => distance(x, y, this.home(a).x, this.home(a).y) - distance(x, y, this.home(b).x, this.home(b).y))[0] || null;
  }
  enemyTower(side, x = this.home(side).x, y = this.home(side).y) {
    return this.towers
      .filter((tower) => this.isEnemy(tower.side, side) && !tower.dead && !this.eliminated.has(tower.side))
      .sort((a, b) => distance(x, y, a.x, a.y) - distance(x, y, b.x, b.y))[0] || null;
  }
  squadZone(side, squad) {
    const bottom = side === 'white';
    return {
      x: this.bx + this.bw / 2 + (squad === 0 ? -4.8 : 4.8) * CELL,
      y: this.by + (bottom ? this.rows - 1.25 : 1.25) * CELL,
      halfW: CELL * 1.35,
      halfH: CELL * 0.65,
    };
  }
  deploymentZone(side, c, r) {
    return inDeploymentZone(this.format, side, this.cols, this.rows, c, r);
  }
  delay(ms, fn) {
    this.tasks.push({ at: this.now + ms, fn });
  }
  emit(kind, x, y, data = {}) {
    this.events.push({ kind, x: round(x), y: round(y), ...data });
  }
  config(type, side) {
    return cardConfig(type, this.players[side]?.masters.has(type));
  }
  busy(c, r) {
    const x = this.cellX(c),
      y = this.cellY(r);
    return this.units.some((u) =>
      u.cfg.obstacle
        ? Math.abs(x - u.x) < u.cfg.halfW + CELL * 0.05 && Math.abs(y - u.y) < u.cfg.halfH + CELL * 0.1
        : Math.abs(u.x - x) < CELL * 0.45 && Math.abs(u.y - y) < CELL * 0.45,
    );
  }
  blocked(c, r, type) {
    if (TYPES[type].squad || TYPES[type].spell) return false;
    if (type === 'wall') {
      const left = Math.min(c, this.cols - 2);
      return this.busy(left, r) || this.busy(left + 1, r);
    }
    return this.busy(c, r);
  }

  // Only the connection owner supplies `side`. Never accept stats/energy/targets from a client.
  play(side, { actionType = 'summon', rev, slot, card, c, r, buildType, squad = 0 }) {
    const p = this.players[side];
    if (this.winner || this.draw || !p) return 'inactive';
    if (rev !== p.rev) return 'hand';
    if (this.mode === 'strategy' && actionType === 'command') {
      if (!Number.isInteger(c) || !Number.isInteger(r) || c < 0 || c >= this.cols || r < 0 || r >= this.rows) return 'bounds';
      if (squad !== 0 && squad !== 1) return 'command';
      const units = this.units.filter((u) => u.side === side && u.squad === squad && !u.dead && !u.cfg.obstacle && u.cfg.speed > 0);
      if (!units.length) return 'noUnits';
      const target = { x: this.cellX(c), y: this.cellY(r) };
      p.orders[squad] = target;
      for (const u of units) u.order = { ...target };
      this.emit('order', target.x, target.y, { side, squad });
      return null;
    }
    if (this.mode === 'strategy' && actionType === 'reroll') {
      if (this.now < p.rerollReadyAt) return 'cooldown';
      const next = startHand(p.deck);
      if (next.length !== 3) return 'card';
      p.hand = next;
      p.rev++;
      p.rerollReadyAt = this.now + 8000;
      return null;
    }
    if (this.mode === 'strategy' && actionType === 'build') {
      if (!['wall', 'tree', 'archer', 'cannon'].includes(buildType)) return 'card';
      if (this.now < p.buildReadyAt) return 'cooldown';
      if (!Number.isInteger(c) || !Number.isInteger(r) || c < 0 || c >= this.cols || r < 0 || r >= this.rows) return 'bounds';
      const x = this.cellX(c), y = this.cellY(r);
      const available = this.controlPoints.some((point) => point.owner === side && distance(x, y, point.x, point.y) <= CELL * 2.4);
      if (!available) return 'buildZone';
      if (this.blocked(c, r, buildType)) return 'busy';
      this.spawn(c, r, side, buildType);
      p.buildReadyAt = this.now + 5000;
      p.rev++;
      return null;
    }
    if (actionType !== 'summon') return 'card';
    if (!Number.isInteger(slot) || slot < 0 || slot >= p.hand.length || !p.hand[slot] || card !== p.hand[slot]) return 'hand';
    if (!Number.isInteger(c) || !Number.isInteger(r) || c < 0 || c >= this.cols || r < 0 || r >= this.rows) return 'bounds';
    if (this.mode === 'strategy' && squad !== 0 && squad !== 1) return 'command';
    if (this.mode === 'strategy') {
      const zone = this.squadZone(side, squad);
      if (Math.abs(this.cellX(c) - zone.x) > zone.halfW || Math.abs(this.cellY(r) - zone.y) > zone.halfH) return 'squadZone';
    }
    const cfg = this.config(card, side);
    if (this.mode !== 'strategy' && !cfg.spell && !cfg.squad && !this.deploymentZone(side, c, r)) return 'half';
    if (this.mode === 'strategy' && (cfg.obstacle || cfg.spell || cfg.squad || card === 'king')) return 'card';
    if (this.mode === 'strategy' && (p.cooldowns[card] || 0) > this.now) return 'cooldown';
    if (this.mode !== 'strategy' && p.mana < cfg.cost) return 'mana';
    if (cfg.unique && this.units.some((u) => u.side === side && u.type === card)) return 'unique';
    if (this.blocked(c, r, card)) return 'busy';
    const tempo = p.score.play(this, side, card, c, r, p.mana, cfg, squad);
    if (this.mode === 'strategy') p.cooldowns[card] = this.now + 3500;
    else {
      p.mana -= cfg.cost;
      p.hand[slot] = null;
      p.drawAt[slot] = this.now + 1000;
      this.delay(1000, () => {
        p.hand[slot] = drawFrom(p.deck, p.hand.filter((type, i) => i !== slot && type), card);
        p.drawAt[slot] = 0;
      });
    }
    p.rev++;
    this.playLog.push({ seq: ++this.playSequence, side, rev: p.rev, cost: cfg.cost, tempo });
    if (this.playLog.length > 128) this.playLog.shift();
    this.spawn(c, r, side, card, squad);
    return null;
  }
  addUnit(x, y, side, type) {
    const u = new Unit(this, x, y, side, type);
    this.units.push(u);
    // New combatant: invalidate the per-tick nearest-enemy caches.
    this.spawnRev = (this.spawnRev || 0) + 1;
    return u;
  }
  spawnLeader(side, x, y) {
    const type = this.players[side]?.leader || 'king',
      leader = this.addUnit(x, y, side, type);
    leader.leaderAnchor = { x, y };
    if (type === 'emperor') {
      const home = this.home(side),
        dx = this.bx + this.bw / 2 - home.x,
        dy = this.by + this.bh / 2 - home.y,
        d = Math.hypot(dx, dy) || 1;
      const guard = this.addUnit(
        clamp(x + (dx / d) * CELL * 0.9, this.bx + CELL * 0.4, this.bx + this.bw - CELL * 0.4),
        clamp(y + (dy / d) * CELL * 0.9, this.by + CELL * 0.4, this.by + this.bh - CELL * 0.4),
        side,
        'imperialGuard',
      );
      guard.protects = leader.id;
    }
    return leader;
  }
  spawn(c, r, side, type, squad = 0) {
    const x = type === 'wall' ? this.bx + (Math.min(c, this.cols - 2) + 1) * CELL : this.cellX(c),
      y = this.cellY(r);
    const cfg = this.config(type, side);
    if (cfg.spell) {
      this.emit('potion', x, y, { type, side });
      this.delay(520, () => this.zoneBurst(x, y, type, side));
    } else if (cfg.squad) {
      for (let i = 0; i < cfg.squad; i++) {
        const offset = (i - (cfg.squad - 1) / 2) * CELL * 0.7;
        const u = this.addUnit(clamp(x + offset, this.bx + CELL * 0.4, this.bx + this.bw - CELL * 0.4), y, side, cfg.unit);
        u.hat = rollHat();
        if (this.mode === 'strategy') u.squad = squad;
        u.landed = false;
        u.landTime = this.now + 1150;
      }
    } else {
      const u = this.addUnit(x, y, side, type);
      if (!cfg.obstacle) u.hat = rollHat();
      if (this.mode === 'strategy') {
        u.squad = squad;
        u.order = this.players[side].orders[squad] ? { ...this.players[side].orders[squad] } : null;
      }
      if (cfg.twin && Math.random() < cfg.twin) {
        const twin = this.addUnit(clamp(x + CELL * 0.6, this.bx + CELL * 0.4, this.bx + this.bw - CELL * 0.4), y, side, type);
        if (!cfg.obstacle) twin.hat = rollHat();
        if (this.mode === 'strategy') {
          twin.squad = squad;
          twin.order = this.players[side].orders[squad] ? { ...this.players[side].orders[squad] } : null;
        }
        this.emit('note', x, y, { text: 'Двойня!' });
      }
      if (cfg.dropDmg) {
        // The megaknight arrives from the sky and crushes everything under its hooves.
        u.landed = false;
        u.landTime = this.now + 1150;
        u.pendingDrop = true;
      }
    }
  }
  unitDied(u) {
    this.units.splice(this.units.indexOf(u), 1);
    const source = u.lastSrc;
    const fallDir = source && Number.isFinite(source.x) ? Math.sign(u.x - source.x) || u.look || 1 : u.look || 1;
    u.effect('die', {
      side: u.side,
      type: u.type,
      airborne: u.airborne || u.cfg.flying,
      fallDir,
      deathDamage: round(u.deathDamage || 0),
    });
    if (u.type === 'dragonbishop') {
      for (const rider of this.units.filter((unit) => unit.type === 'dragonking' && unit.mountedOn === u)) {
        rider.mountedOn = null;
        rider.hp = Math.max(1, Math.ceil(rider.hp / 2));
        rider.y = Math.min(this.by + this.bh - CELL * 0.4, rider.y + CELL * 0.65);
        rider.effect('mountFall', { hp: round(rider.hp) });
      }
    }
    if (u.cfg.obstacle || u.type === 'sapling') return;
    const enemy = this.format === 'duel' ? other(u.side) : this.enemySide(u.side, u.x, u.y),
      src = u.lastSrc;
    if (isLeader(u.type)) {
      this.kingDeaths[u.side] = this.now;
      if (this.format === 'ffa4' || this.format === 'teams4') {
        this.eliminate(u.side);
      } else if (this.kingDeaths[enemy] !== undefined && this.kingDeaths[enemy] === this.now) {
        this.winner = null;
        this.draw = true;
      } else this.winner = enemy;
      this.killer = {
        name: src?.label || TYPES[src?.type]?.name || 'неизвестная сила',
        type: src?.type,
        side: src?.side,
      };
      return;
    }
    if (this.winner || this.draw) return;
    this.players[u.side].score.lost++;
    const creditedSide = src?.side && this.isEnemy(src.side, u.side) ? src.side : enemy;
    this.players[creditedSide].score.killed++;
    if (this.format === 'duel' && src?.side === enemy) this.players[enemy].score.kill(this, enemy, u, src);
  }
  visibleTo(side, u) {
    if (u.terrain || this.mode !== 'strategy' || this.isAlly(u.side, side)) return true;
    const home = this.home(side);
    const towardHomeX = home.x - (this.bx + this.bw / 2);
    const towardHomeY = home.y - (this.by + this.bh / 2);
    const ownTerritory = (u.x - (this.bx + this.bw / 2)) * towardHomeX + (u.y - (this.by + this.bh / 2)) * towardHomeY >= 0;
    if (ownTerritory) return true;
    const near = (s) => this.isAlly(s.side, side) && !s.dead && distance(s.x, s.y, u.x, u.y) <= CELL * 3.5;
    return this.towers.some(near) || this.units.some((s) => s.landed && !s.cfg.obstacle && near(s));
  }
  duckUpdate(dt) {
    if (!this.duck || this.duck.airborne) return;
    this.duckCd -= dt;
    if (this.duckCd > 0) return;
    this.duckCd = between(8000, 11000);
    const pool = this.units.filter((u) => !u.cfg.obstacle && u.landed && !isLeader(u.type));
    const target =
      pool.length && Math.random() < 0.55
        ? pickOf(pool)
        : {
            x: between(this.bx + CELL * 2, this.bx + this.bw - CELL * 2),
            y: between(this.by + CELL * 2, this.by + this.bh - CELL * 2),
          };
    this.duck.startJump(target.x, target.y, TYPES.duck.stompDmg, null);
    this.duck.note('КРЯ!');
  }
  zoneBurst(x, y, type, side) {
    const cfg = this.config(type, side);
    const z = { id: this.nextId++, x, y, side, type, half: CELL * 1.5, t: cfg.dur, burn: cfg.burn };
    if (type === 'freeze') z.caught = new Set(this.units.filter((u) => u.landed && inZone(z, u)));
    this.zones.push(z);
  }
  updateZones(dt) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.t -= dt;
      if (z.t <= 0) {
        this.zones.splice(i, 1);
        continue;
      }
      for (const u of this.units) {
        if (!u.landed || u.cfg.ai === 'static' || !inZone(z, u)) continue;
        if (z.type === 'fire') {
          u.slowT = Math.max(u.slowT, 350);
          if (u.burnT <= 0) u.burnAcc = 0;
          u.burnT = 3000;
          u.burnDmg = z.burn;
          u.burnSrc = this.isEnemy(u.side, z.side) ? { x: z.x, y: z.y, type: 'fire', side: z.side } : null;
        } else if (z.type === 'freeze') {
          if (this.isEnemy(u.side, z.side) && z.caught.has(u)) u.freeze(350);
        } else if (this.isAlly(u.side, z.side) && u.cfg.speed > 0) {
          if (u.jumpBuffT <= 0) u.buffHopT = between(500, 1400);
          u.jumpBuffT = Math.max(u.jumpBuffT, 3500);
        }
      }
    }
  }
  shoot(u, target, dmg, type, dx, dy) {
    const x = u.x + u.look * CELL * dx,
      y = u.y + CELL * dy;
    const { aoe, freeze } = u.cfg;
    const speed = type === 'cannon' ? 430 : type === 'arrow' ? 820 : type === 'small' ? 900 : type === 'water' ? 500 : 620;
    const bullet = {
      id: this.nextId++,
      x,
      y,
      target: type === 'bounce' ? null : target,
      type,
      side: u.side,
      ownerId: u.id,
      dmg,
      speed,
      aoe,
      freeze,
      knock: type === 'water' ? u.cfg.waterKnock : 0,
      crit: type !== 'arrow' && type !== 'small' && type !== 'bounce' && type !== 'water',
      src: { x: u.x, y: u.y, side: u.side, type: u.type },
    };
    if (type === 'bounce') {
      const a = Math.atan2(target.y - y, target.x - x);
      bullet.vx = Math.cos(a) * speed;
      bullet.vy = Math.sin(a) * speed;
      bullet.bounces = u.cfg.bounceCount || 5;
      bullet.life = 6500;
      bullet.hitIds = new Set([u.id]);
    }
    this.bullets.push(bullet);
    this.emit('shoot', x, y, { id: u.id, type });
  }
  throwChain(owner, target) {
    const dx = target.x - owner.x, dy = target.y - owner.y, length = Math.hypot(dx, dy) || 1,
      speed = 390;
    this.bullets.push({
      id: this.nextId++, type: 'chain', side: owner.side, ownerId: owner.id,
      x: owner.x + dx / length * CELL * 0.65, y: owner.y + dy / length * CELL * 0.65,
      vx: dx / length * speed, vy: dy / length * speed, speed, travelled: 0,
      maxDistance: CELL * owner.cfg.chainRange, phase: 'out', returnWait: 0,
      dmg: owner.cfg.chainDmg, hitIds: new Set(), src: { x: owner.x, y: owner.y, side: owner.side, type: owner.type },
    });
    owner.setLook?.(dx >= 0 ? 1 : -1);
    owner.note?.('Цеп летит!');
  }
  chainStep(b, dt) {
    const owner = this.units.find((unit) => unit.id === b.ownerId && !unit.dead);
    if (!owner) return true;
    if (b.phase === 'out') {
      const step = Math.min(b.speed * dt / 1000, b.maxDistance - b.travelled);
      b.x += b.vx / b.speed * step;
      b.y += b.vy / b.speed * step;
      b.travelled += step;
      for (const unit of [...this.units]) {
        if (this.isAlly(unit.side, b.side) || unit.dead || !unit.landed || unit.stealth || unit.cfg.obstacle || b.hitIds.has(unit.id)) continue;
        if (distance(b.x, b.y, unit.x, unit.y) <= CELL * 0.58) {
          b.hitIds.add(unit.id);
          unit.hurt(b.dmg, true, true, b.src);
          this.emit('slash', unit.x, unit.y, { look: Math.sign(b.vx) || 1, big: true });
        }
      }
      for (const tower of this.towers) {
        if (this.isAlly(tower.side, b.side) || tower.dead || b.hitIds.has(tower.id)) continue;
        if (distance(b.x, b.y, tower.x, tower.y) <= TOWER.radius * 0.55) {
          b.hitIds.add(tower.id);
          tower.hurt(b.dmg * 0.6);
        }
      }
      if (b.travelled >= b.maxDistance) {
        b.phase = 'wait';
        b.returnWait = 760;
      }
      return false;
    }
    if (b.phase === 'wait') {
      b.returnWait -= dt;
      if (b.returnWait <= 0) b.phase = 'return';
      return false;
    }
    const dx = owner.x - b.x, dy = owner.y - b.y, d = Math.hypot(dx, dy) || 1,
      step = Math.min(b.speed * 1.25 * dt / 1000, d);
    b.x += dx / d * step;
    b.y += dy / d * step;
    return d <= step + CELL * 0.25;
  }
  torpedoBlast(torpedo) {
    if (torpedo.torpedoExploded) return;
    torpedo.torpedoExploded = true;
    const src = { x: torpedo.x, y: torpedo.y, side: torpedo.side, type: torpedo.type };
    const blast = { side: torpedo.side, dmg: torpedo.cfg.dmg, aoe: torpedo.cfg.aoe, crit: true, src };
    this.blast(blast, torpedo.x, torpedo.y);
    this.emit('torpedoBlast', torpedo.x, torpedo.y, { r: torpedo.cfg.aoe });
    for (const [dx, dy] of [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]]) {
      this.zones.push({
        id: this.nextId++, x: torpedo.x + dx * CELL, y: torpedo.y + dy * CELL,
        side: torpedo.side, type: 'fire', half: CELL * 0.52,
        t: torpedo.cfg.fireDur, burn: torpedo.cfg.fireDmg,
      });
    }
  }
  // Heavy area crush used by the megaknight: summon drop, jump stomp and death fall.
  megaCrush(src, x, y, rCells, { dmg, kingDmg = null, towerDmg = null, obstacles = true, knock = 0 }) {
    const SR = CELL * rCells;
    for (const u of [...this.units]) {
      if (u === src || this.isAlly(u.side, src.side) || u.dead || !u.landed || u.stealth) continue;
      if (u.cfg.obstacle && !obstacles) continue;
      if (distance(x, y, u.x, u.y) > SR) continue;
      if (kingDmg != null && isLeader(u.type)) u.hurt(kingDmg, true, true, src);
      else u.hurt(dmg, true, true, src);
      if (knock && !u.dead) src.knockOf(u, knock);
    }
    if (towerDmg != null) {
      for (const tw of this.towers.slice()) {
        if (!this.isEnemy(tw.side, src.side) || distance(x, y, tw.x, tw.y) > SR + TOWER.radius) continue;
        tw.hurt(towerDmg);
      }
    }
  }
  ricochetStep(b, dt) {
    b.life -= dt;
    const step = (b.speed * dt) / 1000;
    const nx = b.x + (b.vx / b.speed) * step;
    const ny = b.y + (b.vy / b.speed) * step;
    let bounced = false;
    const edge = CELL * 0.36;
    if (nx < this.bx + edge || nx > this.bx + this.bw - edge) {
      b.vx *= -1;
      b.x = clamp(nx, this.bx + edge, this.bx + this.bw - edge);
      bounced = true;
    } else b.x = nx;
    if (ny < this.by + edge || ny > this.by + this.bh - edge) {
      b.vy *= -1;
      b.y = clamp(ny, this.by + edge, this.by + this.bh - edge);
      bounced = true;
    } else b.y = ny;
    if (bounced) b.bounces--;

    let hit = null, hitDistance = Infinity;
    for (const unit of this.units) {
      if (unit.dead || !unit.landed || unit.id === b.ownerId || b.hitIds.has(unit.id) || this.isAlly(unit.side, b.side)) continue;
      const d = distance(b.x, b.y, unit.x, unit.y);
      if (d < CELL * 0.34 && d < hitDistance) { hit = unit; hitDistance = d; }
    }
    const tower = this.towers
      .filter((candidate) => this.isEnemy(candidate.side, b.side) && !candidate.dead && !b.hitIds.has(candidate.id))
      .sort((a, c) => distance(b.x, b.y, a.x, a.y) - distance(b.x, b.y, c.x, c.y))[0];
    if (!hit && tower && distance(b.x, b.y, tower.x, tower.y) < TOWER.radius * 0.65) {
      hit = tower;
      hitDistance = distance(b.x, b.y, tower.x, tower.y);
    }
    if (hit) {
      b.hitIds.add(hit.id);
      if (this.isEnemy(hit.side, b.side)) {
        if (hit instanceof Tower) hit.hurt(b.dmg);
        else hit.hurt(b.dmg, false, true, b.src);
      }
      if (hit instanceof Tower) {
        const a = Math.atan2(b.y - hit.y, b.x - hit.x);
        b.vx = Math.cos(a) * b.speed;
        b.vy = Math.sin(a) * b.speed;
      } else {
        const d = Math.hypot(b.x - hit.x, b.y - hit.y) || 1;
        const nx = (b.x - hit.x) / d, ny = (b.y - hit.y) / d;
        const dot = b.vx * nx + b.vy * ny;
        b.vx -= 2 * dot * nx;
        b.vy -= 2 * dot * ny;
      }
      b.bounces--;
      b.x += (b.vx / b.speed) * CELL * 0.38;
      b.y += (b.vy / b.speed) * CELL * 0.38;
      this.emit('ricochet', b.x, b.y, { id: b.id, side: b.side });
    }
    return b.life <= 0 || b.bounces <= 0;
  }
  blast(b, x, y) {
    this.emit('blast', x, y, { r: b.aoe });
    for (const u of [...this.units]) {
      if (!this.isEnemy(u.side, b.side) || !u.landed || u.stealth || u.cfg.obstacle) continue;
      const d = distance(u.x, u.y, x, y);
      if (d <= b.aoe) u.hurt(Math.round(b.dmg * (d < CELL * 0.5 ? 1 : 0.7)), b.crit, true, b.src);
    }
    for (const tower of this.towers) {
      if (!this.isEnemy(tower.side, b.side) || distance(tower.x, tower.y, x, y) > b.aoe + TOWER.radius * 0.5) continue;
      tower.hurt(Math.round(b.dmg * 0.6));
    }
  }
  updateBullets(dt) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      if (b.type === 'chain') {
        if (this.chainStep(b, dt)) this.bullets.splice(i, 1);
        continue;
      }
      if (b.type === 'bounce') {
        if (this.ricochetStep(b, dt)) this.bullets.splice(i, 1);
        continue;
      }
      const t = b.target;
      if (!t || t.dead) {
        this.bullets.splice(i, 1);
        continue;
      }
      const dx = t.x - b.x,
        dy = t.y - b.y,
        d = Math.hypot(dx, dy),
        step = (b.speed * dt) / 1000;
      if (d <= step) {
        if (b.aoe) this.blast(b, t.x, t.y);
        else {
          t.hurt(b.dmg, b.crit, true, b.src);
          if (b.freeze) t.freeze?.(b.freeze);
          if (b.knock && t.moveTo && !t.dead && !isLeader(t.type) && !t.airborne) {
            const ux = t.x - b.src.x, uy = t.y - b.src.y, d = Math.hypot(ux, uy) || 1, m = CELL * 0.4;
            t.moveTo(
              clamp(t.x + (ux / d) * b.knock, this.bx + m, this.bx + this.bw - m),
              clamp(t.y + (uy / d) * b.knock, this.by + m, this.by + this.bh - m),
              280,
            );
            t.frozenT = Math.max(t.frozenT, 380);
          }
        }
        this.bullets.splice(i, 1);
      } else {
        b.x += (dx / d) * step;
        b.y += (dy / d) * step;
      }
    }
  }
  updateControlPoints(dt) {
    if (!this.controlPoints.length) return;
    for (const point of this.controlPoints) {
      const inside = (side) => this.units.some((u) =>
        u.side === side && u.landed && !u.dead && !u.cfg.obstacle && !isLeader(u.type) &&
        distance(u.x, u.y, point.x, point.y) <= point.radius,
      );
      const white = inside('white'), black = inside('black');
      if (white === black) continue;
      const side = white ? 'white' : 'black';
      if (point.owner === side) continue;
      point.progress += (side === 'white' ? 1 : -1) * dt;
      if (point.progress >= 5000) {
        point.owner = 'white';
        point.progress = 5000;
      } else if (point.progress <= -5000) {
        point.owner = 'black';
        point.progress = -5000;
      } else if (point.owner === 'white' && point.progress <= 0) point.owner = null;
      else if (point.owner === 'black' && point.progress >= 0) point.owner = null;
      this.emit('captureProgress', point.x, point.y, { point: point.id, owner: point.owner, progress: point.progress });
    }
    for (const side of this.sides) {
      if (this.controlPoints.every((point) => point.owner === side)) {
        this.winner = side;
        this.killer = { name: 'Захват центральных точек', side };
        return;
      }
    }
  }

  step(dt) {
    if (this.winner || this.draw) return;
    this.now += dt;
    const pending = this.tasks;
    this.tasks = [];
    for (const t of pending) {
      if (t.at > this.now) this.tasks.push(t);
      else t.fn();
    }
    for (const player of Object.values(this.players)) {
      player.progress += dt * player.energy;
      while (player.progress >= this.manaInterval) {
        player.progress -= this.manaInterval;
        player.mana = Math.min(MAX_MANA, player.mana + 1);
      }
    }
    this.duckUpdate(dt);
    for (const u of [...this.units]) u.update(dt);
    this.updateControlPoints(dt);
    this.updateZones(dt);
    this.updateBullets(dt);
  }

  // Full, idempotent world state: a client may join in the middle of a jump or spell.
  // Positions are canonical. Only the presentation layer flips the black perspective.
  frame(side) {
    const p = this.players[side];
    const enemySide = this.format === 'duel' ? other(side) : this.enemySide(side, this.home(side).x, this.home(side).y);
    const visible = (u) => this.visibleTo(side, u);
    // The play log only grows with new plays — snapshot it once per change
    // instead of re-copying up to 128 records on every tick.
    if (this._playRev !== this.playSequence) {
      this._playRev = this.playSequence;
      this._playEvents = this.playLog.map((play) => ({ ...play }));
    }
    return {
      format: this.format,
      side,
      team: this.teamOf(side),
      eliminated: [...this.eliminated],
      time: Math.round(this.now),
      board: { cols: this.cols, rows: this.rows, bx: this.bx, by: this.by, bw: this.bw, bh: this.bh, cell: CELL },
      rev: p.rev,
      leader: p.leader,
      hand: p.hand.slice(),
      drawAt: p.drawAt.slice(),
      cooldowns: { ...p.cooldowns },
      rerollReadyAt: p.rerollReadyAt,
      buildReadyAt: p.buildReadyAt,
      orders: Object.fromEntries(Object.entries(p.orders).map(([group, order]) => [group, { ...order }])),
      squadZones: this.mode === 'strategy' ? [0, 1].map((squad) => ({ squad, ...this.squadZone(side, squad) })) : [],
      mana: p.mana,
      playEvents: this._playEvents,
      enemyMana: this.players[enemySide]?.mana ?? 0,
      progress: Math.round((p.progress / this.manaInterval) * 1000) / 1000,
      towers: this.towers.map((t) => ({ ...pos(t), hp: round(t.hp) })),
      controlPoints: this.controlPoints.map((point) => ({
        id: point.id,
        x: round(point.x),
        y: round(point.y),
        radius: round(point.radius),
        owner: point.owner,
        progress: round(point.progress / 5000),
      })),
      units: this.units.filter(visible).map((u) => ({
        ...pos(u),
        type: u.type,
        mounted: Boolean(u.mountedOn),
        terrain: u.terrain || undefined,
        terrainKind: u.terrain ? u.terrainKind : undefined,
        squad: this.mode === 'strategy' && u.side === side ? u.squad : undefined,
        order: this.mode === 'strategy' && u.side === side && u.order ? { ...u.order } : undefined,
        hp: round(u.hp),
        master: u.cfg.master,
        hat: u.hat || undefined,
        look: u.look,
        aim: u.type === 'dabbaba' ? Math.round(u.turretAngle * 1000) / 1000 : undefined,
        moving: u.moving || undefined,
        dash: u.dashing || !!u.pierce || undefined,
        stealth: u.stealth || undefined,
        ice: u.frozenT > 0 || undefined,
        slow: u.slowT > 0 || undefined,
        jump: u.airborne ? Math.round((1000 * u.jumpT) / u.jumpDur) : undefined,
        drop: u.landed ? undefined : Math.round(u.landTime - this.now),
      })),
      bullets: this.bullets
        .filter(visible)
        .map((b) => ({
          ...pos(b),
          type: b.type,
          angle: b.type === 'arrow' ? Math.atan2(b.target.y - b.y, b.target.x - b.x)
            : b.type === 'bounce' || b.type === 'chain' ? Math.atan2(b.vy, b.vx) : undefined,
          phase: b.type === 'chain' ? b.phase : undefined,
        })),
      zones: this.zones.filter(visible).map((z) => ({ ...pos(z), type: z.type })),
      events: this.events.filter((e) => (e.kind === 'rating' ? e.side === side : visible(e))),
    };
  }
}
