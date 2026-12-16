import {
  GRADES,
  GRADE_ORDER,
  TYPES,
  ROLE,
  FAST_MELEE,
  CELL,
  ROWS,
  BX,
  BY,
  BH,
  MAX_MANA,
  isLeader,
  clamp,
  distance,
  other,
  mirrorY,
} from './rules.js';
import { classifyMove } from './move-rating.js';

export class Score {
  constructor() {
    this.ratings = Object.fromEntries(GRADE_ORDER.map((grade) => [grade, 0]));
    this.points = 0;
    this.killed = 0;
    this.lost = 0;
    this.recentPlays = [];
    this.killLog = [];
    this.lastKillShow = -9999;
  }
  play(battle, side, type, c, r, mana, cfg, squad = 0) {
    const { grade, why } = this.evaluate(battle, side, type, c, r, mana, cfg, squad);
    this.ratings[grade]++;
    this.points += GRADES[grade].pts;
    this.recentPlays.push({ t: battle.now, type });
    if (this.recentPlays.length > 12) this.recentPlays.shift();
    battle.emit('rating', battle.cellX(c), battle.cellY(r), { grade, why, side });
    return GRADES[grade].pts;
  }
  summary() {
    const { ratings, points, killed, lost } = this;
    return { ratings, points, killed, lost };
  }
  evaluate(battle, side, type, c, r, manaBefore, cfg, squad = 0, compareAlternatives = true) {
    if (battle.mode === 'strategy') return this.evaluateStrategy(battle, side, type, c, r, cfg, squad, compareAlternatives);
    if (battle.format === 'ffa4' || battle.format === 'teams4') {
      const x = battle.cellX(c), y = battle.cellY(r);
      const enemies = battle.units.filter((unit) => battle.isEnemy(unit.side, side) && unit.landed && !unit.dead && !unit.cfg.obstacle);
      const nearest = Math.min(Infinity, ...enemies.map((unit) => distance(unit.x, unit.y, x, y)));
      const nearbyThreat = enemies.some((unit) => distance(unit.x, unit.y, x, y) < CELL * 2.5);
      const recentRepeat = this.recentPlays.filter((play) => battle.now - play.t < 7000 && play.type === type).length >= 2;
      const score = 1.1 + (nearbyThreat ? 1.8 : nearest < CELL * 4 ? 0.8 : 0) - (recentRepeat ? 1.1 : 0) - (manaBefore >= MAX_MANA - 2 && cfg.cost <= 2 ? 0.8 : 0);
      const grade = classifyMove({ score, bestScore: score + (nearbyThreat ? 0 : 0.45), swing: nearbyThreat && nearest < CELL * 2 });
      return { grade, score, why: nearbyThreat ? 'Подкрепление помогает сдержать ближайшую угрозу' : 'Пополнение армии и занятие пространства' };
    }
    // v80 evaluates the bottom half. Flip the black player's view, not the rules.
    const { mode } = battle;
    const flip = (u) => ({ ...u, side: u.side === 'neutral' ? 'neutral' : other(u.side), y: mirrorY(u.y) });
    const view = (list) => (side === 'white' ? list : list.map(flip));
    const units = view(battle.units),
      towers = view(battle.towers),
      zones = view(battle.zones);
    const duck =
      battle.duck && side === 'black'
        ? { airborne: battle.duck.airborne, jtx: battle.duck.jtx, jty: mirrorY(battle.duck.jty) }
        : battle.duck;
    if (side === 'black') r = ROWS - 1 - r;

    const x = BX + c * CELL + CELL / 2,
      y = BY + r * CELL + CELL / 2,
      role = ROLE[type] || 'melee';
    const foes = units.filter((u) => u.side === 'black' && u.landed && !u.dead && !u.cfg.obstacle);
    const allies = units.filter((u) => u.side === 'white' && u.landed && !u.dead && !u.cfg.obstacle);
    const myWalls = units.filter((u) => u.cfg.obstacle && !u.cfg.indestructible && u.side === 'white' && !u.dead);
    const dist = (u) => distance(u.x, u.y, x, y);
    const roleOf = (u) => ROLE[u.type] || 'melee';
    const foesNear = foes.filter((u) => dist(u) <= CELL * 4.5),
      allyNear = allies.filter((u) => dist(u) <= CELL * 2.8);
    const et = towers.find((t) => t.side === 'black');
    let sc = 1.2;
    const why = [];
    const add = (v, t) => {
      sc += v;
      why.push([v, t]);
    };
    if (cfg.cost <= 2 && manaBefore >= MAX_MANA - 2) add(-0.5, 'Лучше было потратить энергию на дорогую карту');
    else if (manaBefore - cfg.cost <= 1 && cfg.cost >= 5) add(0.3, 'Энергия потрачена с пользой');
    if (this.recentPlays.filter((p) => battle.now - p.t < 7000 && p.type === type).length >= 2)
      add(-1, 'Одинаковые карты подряд');
    const shielded =
      allyNear.some((a) => a.y < y - CELL * 0.2 && roleOf(a) === 'tank') ||
      myWalls.some((w) => Math.abs(w.x - x) < CELL * 2 && w.y < y - CELL * 0.2 && y - w.y < CELL * 3.2);
    if (role === 'spell') {
      const half = CELL * 1.5;
      if (type === 'freeze') {
        const n = foes.filter((u) => Math.abs(u.x - x) <= half && Math.abs(u.y - y) <= half).length;
        if (n === 0) add(-3.2, 'Зелье не задело ни одного врага');
        else if (n === 1) add(-0.6, 'Заморожен всего один враг');
        else if (n === 2) add(1, 'Заморожены двое');
        else if (n === 3) add(2.4, 'Заморожены трое');
        else add(4.4, 'Заморожена целая толпа');
        if (n >= 2 && allies.some((a) => Math.abs(a.x - x) <= CELL * 3.2 && Math.abs(a.y - y) <= CELL * 3.2))
          add(0.8, 'Союзники добьют замороженных');
      } else if (type === 'fire') {
        const n = foes.filter((u) => Math.abs(u.x - x) <= half && Math.abs(u.y - y) <= half).length,
          m = allies.filter((u) => Math.abs(u.x - x) <= half && Math.abs(u.y - y) <= half).length;
        if (n === 0) add(-3.2, 'Огонь не задел ни одного врага');
        else if (n === 1) add(-0.4, 'Подожжён всего один враг');
        else if (n === 2) add(1, 'Подожжены двое');
        else if (n === 3) add(2.2, 'Подожжены трое');
        else add(3.8, 'Горит целая толпа');
        if (m > 0) add(-1.1 * m, 'Огонь задел своих');
      } else {
        const n = allies.filter((u) => Math.abs(u.x - x) <= half && Math.abs(u.y - y) <= half).length;
        const fight = foes.filter((u) => dist(u) <= CELL * 1.9).length;
        if (n === 0) add(-3, 'В области нет союзников');
        else if (n === 1) add(-0.8, 'Усилен всего один союзник');
        else if (n === 2) add(1, 'Усилены двое');
        else add(2.2, 'Усилена группа');
        if (n >= 2 && fight >= 2) add(1.6, 'Зелье брошено в самую гущу боя');
      }
    } else if (role === 'swarm') {
      if (et && distance(et.x, et.y, x, y) <= CELL * 3.2) {
        add(2.2, 'Десант у вражеской башни');
        if (et.hp < et.max * 0.5) add(1.7, 'Башня уже ослаблена');
      } else if (foesNear.length >= 3 && allyNear.length === 0) add(-1.8, 'Десант попал прямо в толпу врагов');
      else if (foesNear.length === 0 && (!et || distance(et.x, et.y, x, y) > CELL * 5))
        add(-0.8, 'Десант в пустом месте');
      else add(0.4, 'Десант в нужном месте');
    } else if (role === 'wall') {
      const ahead = foes.filter((u) => u.y < y && y - u.y < CELL * 4.5 && Math.abs(u.x - x) < CELL * 3.5).length;
      if (ahead >= 2) add(1.6, 'Стена перекрыла путь врагам');
      else if (foes.length === 0) add(-1.3, 'На поле нет врагов, стена пока не нужна');
      else add(0.2, 'Стена на всякий случай');
    } else if (role === 'ranged' || role === 'archer') {
      const meleeNear = foesNear.filter((u) => roleOf(u) === 'melee' || roleOf(u) === 'tank');
      if (shielded) add(role === 'archer' ? 1.8 : 1.4, 'Стрелок прикрыт спереди');
      else if (meleeNear.length > 0) add(-1.8, 'Стрелок оказался впереди без прикрытия');
      if (y > BY + BH * 0.78 && !shielded) add(0.4, 'Безопасная позиция');
      if (foes.some((u) => u.cfg.flying)) add(1.1, 'Против летающих нужен дальний бой');
    } else if (role === 'tank') {
      const rangedBehind = allies.some(
        (a) => (roleOf(a) === 'ranged' || roleOf(a) === 'archer') && a.y > y && dist(a) <= CELL * 3,
      );
      if (rangedBehind) add(1.3, 'Танк прикрывает стрелков');
      if (foesNear.length >= 1) add(0.8, 'Танк встречает врагов');
      else if (foes.length === 0 && !rangedBehind) add(-0.7, 'Нечего защищать и некого атаковать');
    } else {
      const rangedFoe = foes.some(
        (u) => (roleOf(u) === 'ranged' || roleOf(u) === 'archer') && dist(u) <= CELL * 6,
      );
      if (rangedFoe && FAST_MELEE.includes(type)) add(1.5, 'Быстрая фигура контрит стрелков');
      else if (rangedFoe) add(-0.3, 'Медленная фигура будет под обстрелом');
      if (foes.some((u) => u.cfg.flying) && !cfg.flying) add(-1, 'Летающего врага ближним боем не достать');
      if (foesNear.length >= 3 && allyNear.length === 0 && cfg.hp < 90)
        add(-2.3, 'Слабая фигура в одиночку против толпы');
      else if (foesNear.length >= 1 && foesNear.length <= 2 && allyNear.length >= 1)
        add(0.9, 'Поддержка союзников');
      if (foes.length === 0 && cfg.cost <= 3) add(0.6, 'Давление на башню');
      if (cfg.flying && foes.some((u) => roleOf(u) === 'melee'))
        add(0.7, 'Летающую фигуру не достать в ближнем бою');
    }
    const scBefore = sc;
    const pwOf = (c) => {
      const cd = c.cd || 1000;
      let d = ((c.dmg || 0) / cd) * 1000;
      ['circleDmg', 'dashDmg', 'leapDmg', 'pierceDmg', 'bowDmg', 'pistolDmg'].forEach((k) => {
        if (c[k]) d = Math.max(d, (c[k] / cd) * 600);
      });
      return Math.max(1, (c.hp || 50) * (d + 2));
    };
    const pw = (u) => pwOf(Object.assign({}, u.cfg, { hp: u.hp || u.cfg.hp }));
    const myBase = cfg.squad ? TYPES[cfg.unit] : cfg,
      myPw = pwOf(myBase) * (cfg.squad || 1);
    const myT = towers.find((t) => t.side === 'white'),
      myK = units.find((u) => u.side === 'white' && isLeader(u.type) && !u.dead);
    const dT = myT ? distance(myT.x, myT.y, x, y) : 1e9;
    const threat = myT ? foes.filter((u) => distance(u.x, u.y, myT.x, myT.y) <= CELL * 5.5) : [];
    if (role === 'spell') {
      const half2 = CELL * 1.5,
        inA = foes.filter((u) => Math.abs(u.x - x) <= half2 && Math.abs(u.y - y) <= half2);
      if ((type === 'freeze' || type === 'fire') && inA.length > 0) {
        const top = foes.slice().sort((a, b) => pw(b) - pw(a))[0];
        if (type === 'freeze' && top && inA.includes(top) && foes.length >= 3)
          add(1.4, 'Заморожена самая сильная фигура врага');
        if (myT && inA.some((u) => distance(u.x, u.y, myT.x, myT.y) <= CELL * 5.5))
          add(1.1, 'Зелье остановило врагов у башни');
        if (inA.length >= 2 && inA.every((u) => u.cfg.flying) && type === 'fire')
          add(0.4, 'Огонь достаёт летающих');
      }
    } else {
      const R3 = CELL * 3.5,
        lf = foes.filter((u) => dist(u) <= R3),
        la = allies.filter((u) => dist(u) <= R3);
      const fp = lf.reduce((s, u) => s + pw(u), 0),
        ap = la.reduce((s, u) => s + pw(u), 0) + myPw;
      if (lf.length > 0) {
        const ratio = ap / (fp + 1);
        if (ratio >= 2.2) add(1.5, 'Явный перевес сил рядом с фигурой');
        else if (ratio >= 1.3) add(0.8, 'Фигура усиливает бой');
        else if (ratio < 0.45) add(-2, 'Рядом врагов намного больше');
        else if (ratio < 0.8) add(-1, 'Рядом враги сильнее');
      }
      const point = foes.filter((u) => dist(u) <= CELL * 1.5);
      if (point.length >= 2 && role !== 'tank' && !cfg.flying && cfg.hp < 300)
        add(-1.3, 'Фигура появилась прямо между врагами');
      if (myT && threat.length >= 2) {
        if (dT <= CELL * 4.5) add(1.5, 'Фигура защищает башню под атакой');
        else if (dT > CELL * 7 && !FAST_MELEE.includes(type) && !cfg.flying)
          add(-1.2, 'Башня под угрозой, а фигура далеко');
      }
      if (myK) {
        const kt = foes.filter((u) => distance(u.x, u.y, myK.x, myK.y) <= CELL * 4);
        if (kt.length >= 2 && distance(myK.x, myK.y, x, y) <= CELL * 4) add(1.3, 'Фигура прикрывает короля');
      }
      if (
        et &&
        et.hp < et.max * 0.4 &&
        role !== 'archer' &&
        distance(et.x, et.y, x, y) <= CELL * 5 &&
        lf.length <= 1
      )
        add(1.4, 'Фигура добивает ослабленную башню');
      const swarmF = foes.filter((u) => u.hp <= 90 && !u.cfg.flying);
      if (swarmF.length >= 5 && (cfg.aoe || cfg.circleDmg)) add(1.3, 'Урон по области против толпы');
      if (foes.some((u) => u.cfg.hp >= 300) && role === 'melee' && myBase.dmg && myBase.dmg < 8 && cfg.cost <= 3)
        add(-0.6, 'Слабый урон против крепких врагов');
      const totF = foes.reduce((s, u) => s + pw(u), 0),
        totA = allies.reduce((s, u) => s + pw(u), 0) + myPw;
      if (foes.length >= 4 && totA / (totF + 1) < 0.4 && cfg.cost <= 2)
        add(-0.6, 'Слабая фигура, когда враг намного сильнее');
      if (allies.length >= 3 && totA / (totF + 1) > 3 && cfg.cost >= 6 && foes.length <= 1)
        add(-0.5, 'Дорогая фигура, когда и так всё под контролем');
      const fz = zones.find(
        (z) =>
          z.side === 'black' && z.type === 'fire' && Math.abs(z.x - x) <= z.half && Math.abs(z.y - y) <= z.half,
      );
      if (fz) add(-2, 'Фигура появилась в зоне вражеского огня');
    }
    sc = scBefore + clamp(sc - scBefore, -2.6, 2.2);
    if (mode === 'duck' && duck && duck.airborne && distance(duck.jtx, duck.jty, x, y) <= CELL * 2.5)
      add(-3.5, 'Прямо под прыжком утки');
    let top = null;
    const pos = sc >= 1.9;
    why.forEach((w) => {
      if ((pos ? w[0] > 0 : w[0] < 0) && (!top || Math.abs(w[0]) > Math.abs(top[0]))) top = w;
    });
    if (!top)
      why.forEach((w) => {
        if (!top || Math.abs(w[0]) > Math.abs(top[0])) top = w;
      });
    const immediateAttackers = foes.filter((unit) => dist(unit) <= Math.max(CELL * 1.3, (unit.cfg.range || 0) * 0.55));
    const supportCount = allies.filter((unit) => dist(unit) <= CELL * 2.8).length;
    const risk = immediateAttackers.length >= 2 && supportCount === 0 && cfg.hp < 300
      ? 1
      : immediateAttackers.length === 1 && supportCount === 0 && cfg.hp < 45 ? 1 : 0;
    const theoretical = this.recentPlays.length < 3 && foes.length === 0 && role !== 'spell' && sc >= 1 &&
      c >= battle.cols * 0.25 && c < battle.cols * 0.75 && r >= battle.rows / 2;
    const defensiveReason = why.some((entry) => /защищает башню|прикрывает короля|остановило врагов у башни/.test(entry[1]));
    const difficult = threat.length >= 2 && defensiveReason && sc >= 1.2;
    const swing = sc >= 3.6 && why.some((entry) => entry[0] >= 1.1);
    let bestScore = sc;
    if (compareAlternatives) {
      const hand = battle.players[side]?.hand || [type];
      for (const candidateType of new Set([...hand, type])) {
        const candidateCfg = battle.config(candidateType, side);
        if (!candidateCfg || candidateCfg.cost > manaBefore) continue;
        for (let row = 0; row < battle.rows; row++) {
          for (let column = 0; column < battle.cols; column++) {
            if (!candidateCfg.spell && !candidateCfg.squad && !battle.deploymentZone(side, column, row)) continue;
            if (!candidateCfg.spell && !candidateCfg.squad && battle.blocked(column, row, candidateType)) continue;
            const local = this.evaluate(battle, side, candidateType, column, row, manaBefore, candidateCfg, squad, false);
            if (Number.isFinite(local.score)) bestScore = Math.max(bestScore, local.score - (local.risk ? 3 : 0));
          }
        }
      }
    }
    const decisive = swing && sc >= 4.8 && bestScore - sc <= 0.12;
    const grade = classifyMove({
      score: sc,
      bestScore,
      risk,
      missedOpportunity: bestScore - sc >= 1.35,
      theoretical,
      difficult,
      swing,
      decisive,
      bestMove: compareAlternatives && bestScore - sc <= 0.12,
    });
    return { grade, score: sc, bestScore, why: top ? top[1] : '' };
  }
  evaluateStrategy(battle, side, type, c, r, cfg, squad, compareAlternatives) {
    const allies = battle.units.filter((unit) => unit.side === side && unit.landed && !unit.dead && !unit.cfg.obstacle);
    const enemies = battle.units.filter((unit) => battle.isEnemy(unit.side, side) && unit.landed && !unit.dead && !unit.cfg.obstacle);
    const zone = battle.squadZone(side, squad);
    const points = battle.controlPoints || [];
    const cellScore = (candidateType, candidateCfg, column, row) => {
      const x = battle.cellX(column), y = battle.cellY(row), role = ROLE[candidateType] || 'melee';
      const sorted = points.map((point) => ({ point, d: distance(x, y, point.x, point.y) })).sort((a, b) => a.d - b.d);
      const target = sorted[0];
      let score = 0.9;
      const why = [];
      const add = (value, reason) => { score += value; why.push([value, reason]); };
      if (target) {
        const laneFit = clamp(1 - Math.abs(x - target.point.x) / (CELL * 4.8), 0, 1);
        add(laneFit * 2.1, 'Отряд выдвигается к точке захвата');
        if (target.point.owner !== side) add(target.point.owner ? 1.0 : 0.65, target.point.owner ? 'Давление на точку соперника' : 'Нейтральную точку можно захватить');
        const nearbyPointEnemies = enemies.filter((unit) => distance(unit.x, unit.y, target.point.x, target.point.y) <= CELL * 2.5).length;
        const nearbyPointAllies = allies.filter((unit) => distance(unit.x, unit.y, target.point.x, target.point.y) <= CELL * 2.5).length;
        if (nearbyPointEnemies > nearbyPointAllies) add(1.2, 'Нужно оспорить точку под давлением');
        if (nearbyPointEnemies > 0 && nearbyPointAllies === 0 && role === 'tank') add(0.7, 'Тяжёлая фигура поможет удержать точку');
      }
      const nearbyAllies = allies.filter((unit) => distance(unit.x, unit.y, x, y) <= CELL * 3).length;
      const attackers = enemies.filter((unit) => distance(unit.x, unit.y, x, y) <= Math.max(CELL * 1.4, (unit.cfg.range || 0) * 0.5));
      const unprotected = attackers.length > nearbyAllies;
      if (nearbyAllies > 0) add(Math.min(0.75, nearbyAllies * 0.25), 'Подкрепление действует вместе с отрядом');
      if (unprotected) add(-Math.min(2.5, attackers.length * 1.2), 'Фигура рискует погибнуть без поддержки');
      if (role === 'ranged' || role === 'archer') {
        if (nearbyAllies > 0) add(0.35, 'Стрелок поддерживает союзников');
        else if (attackers.length) add(-0.5, 'Стрелка легко достать');
      }
      if (role === 'tank' && attackers.length) add(0.45, 'Тяжёлая фигура принимает удар');
      const risk = unprotected && attackers.length >= 2 && candidateCfg.hp < 300 ? 1 : 0;
      const top = why.slice().sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))[0];
      const contested = target && enemies.some((unit) => distance(unit.x, unit.y, target.point.x, target.point.y) <= CELL * 2.5);
      return {
        score,
        risk,
        why: top?.[1] || 'Отряд занимает выгодную позицию',
        difficult: !!contested && nearbyAllies > 0 && score >= 2.2,
        swing: !!contested && score >= 3.4,
        decisive: !!contested && score >= 4.4,
      };
    };
    const current = cellScore(type, cfg, c, r);
    let bestScore = current.score;
    if (compareAlternatives) {
      const hand = battle.players[side]?.hand || [type];
      for (const candidateType of new Set([...hand, type])) {
        const candidateCfg = battle.config(candidateType, side);
        if (!candidateCfg || candidateCfg.obstacle || candidateCfg.spell || candidateCfg.squad || candidateType === 'king') continue;
        if ((battle.players[side].cooldowns[candidateType] || 0) > battle.now) continue;
        for (let row = 0; row < battle.rows; row++) for (let column = 0; column < battle.cols; column++) {
          if (Math.abs(battle.cellX(column) - zone.x) > zone.halfW || Math.abs(battle.cellY(row) - zone.y) > zone.halfH) continue;
          if (battle.blocked(column, row, candidateType)) continue;
          const alternative = cellScore(candidateType, candidateCfg, column, row);
          bestScore = Math.max(bestScore, alternative.score - (alternative.risk ? 3 : 0));
        }
      }
    }
    const grade = classifyMove({
      score: current.score,
      bestScore,
      risk: current.risk,
      missedOpportunity: bestScore - current.score >= 1.35,
      difficult: current.difficult,
      swing: current.swing,
      decisive: current.decisive && bestScore - current.score <= 0.12,
      bestMove: compareAlternatives && bestScore - current.score <= 0.12,
    });
    return { grade, score: current.score, bestScore, why: current.why };
  }
  kill(battle, side, victim, src) {
    const now = battle.now;
    this.killLog = (this.killLog || []).filter((t) => now - t < 2000);
    this.killLog.push(now);
    const n = this.killLog.length;
    const vt = TYPES[victim.type] || { cost: 2 },
      kt = TYPES[src.type] || { cost: 3, hp: 100, dmg: 10, cd: 1000 };
    const pwOf = (c) => {
      const cd = c.cd || 1000;
      let d = ((c.dmg || 0) / cd) * 1000;
      ['circleDmg', 'dashDmg', 'leapDmg', 'pierceDmg', 'bowDmg', 'pistolDmg'].forEach((k) => {
        if (c[k]) d = Math.max(d, (c[k] / cd) * 600);
      });
      return Math.max(1, (c.hp || 50) * (d + 2));
    };
    let sc = 1.0;
    const why = [];
    const add = (val, t) => {
      sc += val;
      why.push([val, t]);
    };
    const vc = vt.cost || 2,
      kc = kt.cost || 3;
    if (vc >= kc + 3) add(1.8, 'Убита гораздо более дорогая фигура');
    else if (vc >= kc + 1) add(0.9, 'Убита более дорогая фигура');
    else if (vc <= kc - 3) add(-0.4, 'Дорогая фигура убила слабую');
    const ratio = pwOf(Object.assign({}, victim.cfg, { hp: victim.max })) / pwOf(kt);
    if (ratio >= 2.5) add(1.2, 'Убит очень сильный враг');
    else if (ratio >= 1.3) add(0.5, 'Убит сильный враг');
    const rl = ROLE[victim.type];
    if (rl === 'ranged' || rl === 'archer') add(0.6, 'Убит стрелок');
    if (victim.cfg.flying) add(0.6, 'Сбит летающий враг');
    const myT = battle.towers.find((t) => t.side === side);
    if (myT && distance(myT.x, myT.y, victim.x, victim.y) <= CELL * 5) add(0.8, 'Угроза башне устранена');
    if (n >= 4) add(2.6, 'Серия из четырёх убийств');
    else if (n === 3) add(1.6, 'Тройное убийство');
    else if (n === 2) add(0.8, 'Двойное убийство');
    const g2 = classifyMove({
      // A credited kill is a positive outcome; it should never be displayed as a blunder.
      score: Math.max(0.9, sc),
      bestScore: Math.max(0.9, sc) + (n >= 3 ? 0.1 : 0.45),
      swing: n >= 3 || vc >= kc + 3,
      decisive: n >= 4 && sc >= 4.8,
    });
    this.ratings[g2]++;
    let top = null;
    why.forEach((w) => {
      if (w[0] > 0 && (!top || w[0] > top[0])) top = w;
    });
    if (now - this.lastKillShow > 450) {
      this.lastKillShow = now;
      battle.emit('rating', victim.x, victim.y, { side, grade: g2, why: g2 === 'good' ? '' : top ? top[1] : '' });
    }
  }
}
