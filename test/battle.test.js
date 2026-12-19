import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../public/battle.js';
import { ALL, MODES, TYPES, THREAT, CELL, BX, BY, cellX, cellY, MAX_MANA } from '../public/rules.js';

test('combat pressure rises by cost tier and rarity is independent of mana price', () => {
  const deployableUnits = ALL
    .filter((type) => !TYPES[type].spell && !TYPES[type].obstacle)
    .sort((a, b) => TYPES[a].cost - TYPES[b].cost);
  for (const type of deployableUnits) assert.ok(Number.isFinite(THREAT[type]), `${type} has a combat-pressure rating`);
  for (let i = 1; i < deployableUnits.length; i++) {
    const cheaper = deployableUnits[i - 1];
    const costlier = deployableUnits[i];
    if (TYPES[costlier].cost > TYPES[cheaper].cost)
      assert.ok(THREAT[costlier] > THREAT[cheaper], `${costlier} must be rated stronger than cheaper ${cheaper}`);
  }
  assert.ok(TYPES.clone.cost < TYPES.queen.cost);
  assert.ok(TYPES.clone.rarity > TYPES.queen.rarity, 'a rare tactical piece can remain affordable, while an expensive one can be common');
});

const make = (deck, mode = 'standard', masters = []) =>
  new Battle({ mode, white: { deck, masters }, black: { deck, masters } });
function play(b, side, card, c, r, squad = 0) {
  const p = b.players[side];
  return b.play(side, { rev: p.rev, slot: p.hand.indexOf(card), card, c, r, squad });
}
function advance(b, ms) {
  for (let i = 0; i < ms; i += 40) b.step(40);
}

test('new-figure balance keeps each archetype inside its cost and rarity band', () => {
  const expected = {
    chancellor: { cost: 7, hp: 270, dmg: 13, rarity: 3, clip: 8, reload: 2300, firstShot: 520 },
    archbishop: { cost: 6, hp: 178, dmg: 14, rarity: 2, meleeDmg: 26 },
    alfil: { cost: 8, hp: 430, dmg: 8, rarity: 3, stompDmg: 10 },
    grasshopper: { cost: 6, hp: 135, dmg: 28, rarity: 2, cd: 2500, leapDmg: 24, killJumpCd: 1100, maxChain: 2 },
    dragonbishop: { cost: 8, hp: 190, dmg: 30, rarity: 3 },
    dabbaba: { cost: 5, hp: 230, dmg: 10, rarity: 2, selfDmg: 4 },
    alibaba: { cost: 6, hp: 210, dmg: 30, rarity: 3 },
    ferz: { cost: 7, hp: 330, rarity: 3, pistolDmg: 32 },
    weasel: { cost: 6, hp: 175, dmg: 20, rarity: 2, bounceCount: 4 },
    berolina: { cost: 3, hp: 62, dmg: 9, rarity: 1 },
    torpedo: { cost: 7, hp: 95, dmg: 48, rarity: 2 },
  };
  for (const [type, stats] of Object.entries(expected)) {
    for (const [stat, value] of Object.entries(stats))
      assert.equal(TYPES[type][stat], value, `${type} ${stat} stays on the intended balance target`);
  }
});

test('Grasshopper kills still leave a meaningful cooldown before its next jump', () => {
  const battle = make(['pawn', 'bishop', 'rook']);
  const hopper = battle.addUnit(cellX(2), cellY(5), 'white', 'grasshopper');
  const target = battle.addUnit(cellX(3), cellY(4), 'black', 'peasant');
  target.hp = 1;
  hopper.cd = TYPES.grasshopper.cd;
  hopper.startJump(target.x, target.y, 0, target);
  hopper.jumpVictim = target;
  hopper.jumpVictimDmg = TYPES.grasshopper.leapDmg;
  hopper.jumpT = hopper.jumpDur / 2;

  hopper.jumpUpdate(1);

  assert.equal(target.dead, true);
  assert.equal(hopper.cd, TYPES.grasshopper.killJumpCd);
});

test('the 11 new figures are catalogued and their signature attacks run in the battle model', () => {
  const types = ['chancellor', 'archbishop', 'alfil', 'grasshopper', 'dragonbishop', 'dabbaba', 'alibaba', 'ferz', 'weasel', 'berolina', 'torpedo'];
  assert.equal(ALL.length, 42);
  for (const type of types) {
    assert.ok(ALL.includes(type), `${type} is in the collection`);
    assert.ok(TYPES[type].desc);
    assert.ok(TYPES[type].rarity >= 0);
    assert.ok(TYPES[type].rarity <= 3, `${type} uses a reduced rarity tier`);
  }

  const battle = make(types.slice(0, 3));
  const x = cellX(5), y = cellY(6);
  const addStillTarget = (world, px, py, type = 'bishop') => {
    const target = world.addUnit(px, py, 'black', type);
    target.frozenT = 30000;
    return target;
  };

  const chancellor = battle.addUnit(x, y, 'white', 'chancellor');
  addStillTarget(battle, x + CELL * 2.5, y);
  advance(battle, 2300);
  assert.ok(chancellor.machineReload > 0, 'the improved magazine still has a deliberate reload window');
  assert.ok(chancellor.machineFired >= 8, 'the Chancellor delivers a full, stronger magazine');

  const bayonetBattle = make(['pawn', 'bishop', 'rook']);
  const archbishop = bayonetBattle.addUnit(x, y, 'white', 'archbishop');
  const bayonetTarget = bayonetBattle.addUnit(x + CELL * 0.45, y, 'black', 'bishop');
  bayonetTarget.frozenT = 30000;
  advance(bayonetBattle, 300);
  assert.ok(bayonetTarget.hp < bayonetTarget.max, 'the archibishop stabs nearby targets');
  assert.ok(bayonetBattle.events.some((event) => event.kind === 'bayonet'));

  const alfilBattle = make(['pawn', 'bishop', 'rook']);
  const alfil = alfilBattle.addUnit(x, y, 'white', 'alfil');
  const stompTarget = alfilBattle.addUnit(x + CELL * 0.35, y, 'black', 'bishop');
  stompTarget.frozenT = 30000;
  advance(alfilBattle, 180);
  assert.ok(stompTarget.hp < stompTarget.max, 'the elephant stomp damages nearby units');
  assert.ok(alfilBattle.events.some((event) => event.kind === 'stomp'));
  assert.ok(alfilBattle.events.some((event) => event.kind === 'shoot' && event.type === 'water'));
  advance(alfilBattle, 700);
  assert.ok(Math.hypot(alfil.x - stompTarget.x, alfil.y - stompTarget.y) > CELL,
    'the water stream knocks the target away');

  const hopperBattle = make(['pawn', 'bishop', 'rook']);
  const hopper = hopperBattle.addUnit(x, y, 'white', 'grasshopper');
  addStillTarget(hopperBattle, x + CELL * 2, y);
  addStillTarget(hopperBattle, x + CELL * 3.1, y + CELL * 0.35);
  advance(hopperBattle, 2000);
  assert.ok(hopperBattle.events.filter((event) => event.kind === 'jump' && event.id === hopper.id).length >= 2,
    'a kill-range jump chains into another leap');

  const dragonBattle = make(['pawn', 'bishop', 'rook']);
  const dragon = dragonBattle.addUnit(x, y, 'white', 'dragonbishop');
  const primary = dragonBattle.addUnit(x + CELL * 2.2, y, 'black', 'bishop');
  const splash = dragonBattle.addUnit(primary.x + CELL * 0.2, y, 'black', 'bishop');
  primary.frozenT = splash.frozenT = 30000;
  advance(dragonBattle, 1100);
  assert.ok(dragonBattle.events.some((event) => event.kind === 'shoot' && event.type === 'fireball'));
  assert.ok(splash.hp < splash.max, 'fireballs splash nearby pieces');
  assert.ok(dragon.cfg.flying);

  const turretBattle = make(['pawn', 'bishop', 'rook']);
  const turret = turretBattle.addUnit(x, y, 'white', 'dabbaba');
  const turretTarget = turretBattle.addUnit(x + CELL * 2.2, y, 'black', 'bishop');
  turretTarget.frozenT = 30000;
  advance(turretBattle, 500);
  assert.ok(turret.hp < turret.max, 'the turret pays a small health cost for its bursts');
  assert.ok(turretBattle.events.some((event) => event.kind === 'shoot'));

  const teleportBattle = make(['pawn', 'bishop', 'rook']);
  const alibaba = teleportBattle.addUnit(x, y, 'white', 'alibaba');
  const teleTarget = teleportBattle.addUnit(x + CELL * 4, y, 'black', 'dabbaba');
  advance(teleportBattle, 2100);
  assert.ok(teleportBattle.events.some((event) => event.kind === 'teleport'));
  assert.ok(Math.hypot(alibaba.x - teleTarget.x, alibaba.y - teleTarget.y) < CELL * 1.5);

  const ferzBattle = make(['pawn', 'bishop', 'rook']);
  const ferz = ferzBattle.addUnit(x, y, 'white', 'ferz');
  const ferzTarget = ferzBattle.addUnit(x + CELL * 2, y, 'black', 'bishop');
  ferzTarget.frozenT = 30000;
  advance(ferzBattle, 600);
  assert.ok(ferzTarget.hp < ferzTarget.max, 'the ferz fires its boosted pistol');
  assert.equal(ferz.cfg.weapon, 'pistol');

  const weaselBattle = make(['pawn', 'bishop', 'rook']);
  const weasel = weaselBattle.addUnit(x, y, 'white', 'weasel');
  const weaselTarget = weaselBattle.addUnit(x + CELL * 2, y, 'black', 'bishop');
  const ball = weaselBattle.bullets.length;
  weaselBattle.shoot(weasel, weaselTarget, weasel.cfg.dmg, 'bounce', 0.48, -0.12);
  const bounce = weaselBattle.bullets[ball];
  bounce.x = 20; bounce.y = y; bounce.vx = -bounce.speed; bounce.vy = 0; bounce.bounces = 2;
  advance(weaselBattle, 40);
  assert.ok(bounce.vx > 0 && bounce.bounces < 2, 'the ball reflects off the board edge');

  const berolinaBattle = make(['pawn', 'bishop', 'rook']);
  const berolina = berolinaBattle.addUnit(x, y, 'white', 'berolina');
  const attacker = { x, y: y - CELL, side: 'black', type: 'bishop' };
  berolina.hurt(20, false, true, attacker);
  assert.equal(berolina.hp, berolina.max, 'the first incoming attack is dodged');
  assert.equal(berolina.berolinaDodged, true);
  berolina.hurt(20, false, true, attacker);
  assert.equal(berolina.hp, berolina.max - 20, 'the dodge is once per life');

  const torpedoBattle = make(['pawn', 'bishop', 'rook']);
  const torpedo = torpedoBattle.addUnit(x, y, 'white', 'torpedo');
  // prefer: 'tower' steers the torpedo at the fortress, so the frozen blocker
  // goes onto that line — contact still detonates it.
  const fort = torpedoBattle.towers.find((t) => t.side === 'black');
  const ang = Math.atan2(fort.y - y, fort.x - x);
  const impactTarget = torpedoBattle.addUnit(x + Math.cos(ang) * CELL * 0.8, y + Math.sin(ang) * CELL * 0.8, 'black', 'bishop');
  impactTarget.frozenT = 30000;
  advance(torpedoBattle, 100);
  assert.ok(!torpedoBattle.units.includes(torpedo), 'collision detonates the torpedo');
  assert.equal(torpedoBattle.zones.length, 5, 'the blast lays down a five-cell fire cross');
  assert.ok(impactTarget.hp < impactTarget.max);

  const deathBattle = make(['pawn', 'bishop', 'rook']);
  const doomed = deathBattle.addUnit(x, y, 'white', 'torpedo');
  doomed.hurt(doomed.hp, true, true, { side: 'black', type: 'bishop', x: x + CELL, y });
  assert.equal(deathBattle.zones.length, 5, 'being destroyed also leaves the fire cross');
  assert.ok(deathBattle.events.some((event) => event.kind === 'torpedoBlast'));
  const deathEvent = deathBattle.events.find((event) => event.kind === 'die' && event.id === doomed.id);
  assert.equal(deathEvent.deathDamage, doomed.max, 'death events carry lethal-hit strength to the visual layer');
});

test('summoning clears its hand slot and refills it only after one second', () => {
  const battle = make(['pawn', 'knight', 'bishop']);
  const player = battle.players.white;
  player.mana = MAX_MANA;
  const slot = player.hand.indexOf('pawn');
  assert.notEqual(slot, -1);
  const error = battle.play('white', { rev: player.rev, slot, card: 'pawn', c: 4, r: 7 });
  assert.equal(error, null);
  assert.equal(player.hand[slot], null);
  assert.equal(player.drawAt[slot], 1000);
  advance(battle, 960);
  assert.equal(player.hand[slot], null);
  advance(battle, 40);
  assert.ok(player.hand[slot]);
  assert.equal(player.drawAt[slot], 0);
});

test('placement: board, both sides, hand revision, cost, two-cell obstacles', () => {
  const b = make(['wall', 'pawn', 'knight']);
  const p = b.players.black;
  assert.equal(play(b, 'black', 'pawn', 3, 3), 'mana');
  advance(b, 28000);
  assert.equal(p.mana, MAX_MANA);
  assert.equal(play(b, 'white', 'pawn', 2, 2), 'half');
  assert.equal(play(b, 'black', 'pawn', 2, 5), 'half');
  assert.equal(play(b, 'black', 'pawn', -1, 2), 'bounds');
  assert.equal(play(b, 'white', 'pawn', 1, 6.1), 'bounds');
  assert.equal(play(b, 'black', 'queen', 4, 3), 'hand');
  assert.equal(play(b, 'black', 'wall', 15, 2), null);
  assert.equal(play(b, 'black', 'pawn', 14, 2), 'busy');
  assert.equal(play(b, 'black', 'pawn', 15, 2), 'busy');
  assert.equal(b.play('black', { slot: p.hand.indexOf('pawn'), card: 'pawn', c: 5, r: 3, rev: 0 }), 'hand');
  assert.equal(p.rev, 1);
  assert.equal(p.mana, MAX_MANA - TYPES.wall.cost);
  assert.equal(b.units.length, 1);
});

test('battle frames report each move\'s cost and signed tempo rating to both players', () => {
  const b = new Battle({
    mode: 'standard',
    white: { deck: ['pawn', 'bishop', 'rook'], mana: MAX_MANA },
    black: { deck: ['pawn', 'bishop', 'rook'], mana: MAX_MANA },
  });
  assert.equal(play(b, 'white', 'rook', 2, 6), null);
  const whiteTempo = b.players.white.score.points;
  assert.deepEqual(b.frame('white').playEvents, [{ seq: 1, side: 'white', rev: 1, cost: TYPES.rook.cost, tempo: whiteTempo }]);
  assert.equal(play(b, 'black', 'pawn', 2, 3), null);
  const blackTempo = b.players.black.score.points;
  assert.deepEqual(b.frame('white').playEvents, [
    { seq: 1, side: 'white', rev: 1, cost: TYPES.rook.cost, tempo: whiteTempo },
    { seq: 2, side: 'black', rev: 1, cost: TYPES.pawn.cost, tempo: blackTempo },
  ]);
  assert.deepEqual(b.frame('black').playEvents, b.frame('white').playEvents);
});

test('summons and credited kills publish move-rating markers to the acting player', () => {
  const b = make(['pawn', 'bishop', 'rook']);
  b.players.white.mana = MAX_MANA;
  assert.equal(play(b, 'white', 'pawn', 2, 6), null);
  assert.ok(b.frame('white').events.some((event) => event.kind === 'rating' && event.side === 'white'));
  assert.equal(b.frame('black').events.some((event) => event.kind === 'rating' && event.side === 'white'), false);

  b.events.length = 0;
  const attacker = b.addUnit(cellX(4), cellY(6), 'white', 'rook');
  const victim = b.addUnit(cellX(5), cellY(6), 'black', 'pawn');
  victim.hp = 1;
  victim.hurt(10, true, false, attacker);
  const killRating = b.frame('white').events.find((event) => event.kind === 'rating' && event.side === 'white');
  assert.ok(killRating);
  assert.ok(!['blunder', 'missedChance', 'mistake', 'inaccuracy'].includes(killRating.grade));
});

test('reserve and potions work on either half; freeze only traps figures present at impact', () => {
  const b = make(['reserve', 'freeze', 'pawn'], 'standard', ['reserve']);
  b.players.white.mana = b.players.black.mana = MAX_MANA;
  assert.equal(play(b, 'white', 'reserve', 4, 1), null);
  assert.equal(b.units.length, 4);
  advance(b, 1160);
  assert.ok(b.units.every((u) => u.landed));
  assert.equal(play(b, 'black', 'pawn', 8, 3), null);
  assert.equal(play(b, 'white', 'freeze', 8, 3), null);
  advance(b, 560);
  const caught = b.units.find((u) => u.side === 'black');
  assert.ok(caught.frozenT > 0);
  const late = b.addUnit(cellX(8), cellY(3), 'black', 'pawn');
  advance(b, 120);
  assert.equal(late.frozenT, 0);
  assert.equal(b.frame('black').zones[0].type, 'freeze');
});

test('strategy fog removes remote pieces from the wire; ratings are private', () => {
  const b = make(['pawn', 'rook', 'queen'], 'strategy');
  const zone = b.squadZone('black', 0);
  play(b, 'black', 'pawn', Math.floor((zone.x - b.bx) / CELL), Math.floor((zone.y - b.by) / CELL), 0);
  assert.equal(b.frame('white').units.filter((unit) => !unit.terrain).length, 0);
  assert.equal(b.frame('white').events.length, 0);
  assert.equal(b.frame('black').units.filter((unit) => !unit.terrain).length, 1);
  assert.equal(b.frame('black').events[0].kind, 'rating');
  b.addUnit(b.cellX(11), b.cellY(2), 'white', 'bishop');
  assert.equal(b.frame('white').units.filter((unit) => !unit.terrain).length, 2);
});

test('a destroyed tower releases a king; only the king ends the match', () => {
  const b = make(['pawn', 'bishop', 'queen']);
  b.towers.find((t) => t.side === 'white').hurt(500);
  assert.equal(b.winner, null);
  const king = b.units.find((u) => u.type === 'king');
  assert.equal(king.side, 'white');
  king.hurt(king.hp, false, false, { type: 'pawn', side: 'black' });
  assert.equal(b.winner, 'black');
  assert.equal(b.killer.name, TYPES.pawn.name);
  assert.equal(play(b, 'black', 'pawn', 4, 3), 'inactive');
  advance(b, 2000);
  assert.equal(b.now, 0);
});

test('kings dying in the same simulation moment produce a draw', () => {
  const b = make(['pawn', 'bishop', 'queen']);
  const whiteKing = b.addUnit(cellX(2), cellY(6), 'white', 'king');
  const blackKing = b.addUnit(cellX(2), cellY(1), 'black', 'king');
  whiteKing.hurt(whiteKing.hp, false, false, { type: 'pawn', side: 'black' });
  assert.equal(b.winner, 'black');
  blackKing.hurt(blackKing.hp, false, false, { type: 'pawn', side: 'white' });
  assert.equal(b.winner, null);
  assert.equal(b.draw, true);
});

test('all cards, both mastery variants and all modes run without a browser', () => {
  for (const mode of Object.keys(MODES)) {
    for (let i = 0; i < ALL.length; i += 3) {
      const deck = ALL.slice(i, i + 3);
      const b = new Battle({ mode, white: { deck }, black: { deck, masters: deck } });
      const cards = mode === 'strategy' ? [...new Set(b.players.white.hand)] : deck;
      for (const [idx, card] of cards.entries()) {
        if (mode !== 'strategy') {
          b.players.white.mana = b.players.black.mana = MAX_MANA;
          assert.equal(play(b, 'white', card, 3 + idx * 5, 6), null);
          assert.equal(play(b, 'black', card, 3 + idx * 5, 3), null);
        } else {
          const squad = idx % 2;
          for (const side of ['white', 'black']) {
            const zone = b.squadZone(side, squad),
              c = Math.floor((zone.x - b.bx) / CELL) - (idx > 1 ? 1 : 0),
              r = Math.floor((zone.y - b.by) / CELL);
            assert.equal(play(b, side, card, c, r, squad), null);
          }
        }
      }
      advance(b, 12000);
      for (const side of ['white', 'black']) {
        const frame = b.frame(side);
        assert.ok(frame.units.every((u) => Number.isFinite(u.x + u.y + u.hp)));
        assert.doesNotThrow(() => JSON.stringify(frame));
      }
    }
  }
});
