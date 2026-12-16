import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Battle } from '../public/battle.js';
import { ALL, CELL, TOWER, LEADERS, LEADER_RARITY, RARITY_WEIGHTS, TYPES, cellX, cellY } from '../public/rules.js';
import { LEADER_DROP_FACTOR, LEADER_PURCHASE_PRICES, equippedLeader, normalizeLeaderInventory, rollLeaderReward, leaderDropWeight, leaderDropProbability, leaderCollectionCounts, leaderPurchasePrice, purchaseLeader } from '../public/leaders.js';

const deck = ['pawn', 'knight', 'bishop'];
const make = (leader = 'king') => new Battle({
  mode: 'standard',
  white: { deck, leader },
  black: { deck },
});

function advance(battle, ms) {
  for (let i = 0; i < ms; i += 40) battle.step(40);
}

test('leader collection starts with the standard king and validates equipped heads', () => {
  assert.deepEqual(normalizeLeaderInventory(null), ['king']);
  assert.deepEqual(normalizeLeaderInventory(['dragonking', 'invalid', 'king']), ['king', 'dragonking']);
  assert.equal(equippedLeader('general', ['king']), 'king');
  assert.equal(equippedLeader('general', ['king', 'general']), 'general');
  assert.deepEqual(LEADERS, ['king', 'general', 'emperor', 'dragonking']);
  assert.deepEqual(LEADER_RARITY, { king: 1, general: 3, emperor: 5, dragonking: 4 });
  assert.deepEqual(LEADERS.map((leader) => TYPES[leader].rarity), [1, 3, 5, 4]);
  assert.equal(TYPES.imperialGuard.rarity, 5);
});

test('leaders are individual entries in collection counts, separate from ordinary figures', () => {
  const counts = leaderCollectionCounts(new Set(['pawn', 'bishop', 'not-a-figure']), ['king', 'general', 'general']);
  assert.deepEqual(counts, { owned: 4, total: ALL.length + LEADERS.length });
});

test('alternative leaders can be bought with tokens at 60–95 token prices', () => {
  assert.deepEqual(LEADER_PURCHASE_PRICES, { general: 60, emperor: 78, dragonking: 95 });
  assert.equal(leaderPurchasePrice('king'), null, 'the default king is not sold');
  const bought = purchaseLeader('general', ['king'], 100);
  assert.deepEqual(bought, { ok: true, owned: ['king', 'general'], balance: 40, price: 60 });
  assert.equal(purchaseLeader('emperor', ['king'], 77).reason, 'funds');
  assert.equal(purchaseLeader('general', ['king', 'general'], 100).reason, 'owned');
  assert.equal(purchaseLeader('unknown', ['king'], 100).reason, 'unavailable');
});

test('the collection renders every leader as a clickable card and shows locked-leader prices', async () => {
  const source = await readFile(new URL('../public/game.js', import.meta.url), 'utf8');
  assert.match(source, /header\(`Главари: \$\{openBosses\.length\} из \$\{LEADERS\.length\}`\)/);
  assert.match(source, /placeLeaders\(LEADERS\)/);
  assert.match(source, /this\.openPieceInfo\(type\)/);
  assert.match(source, /leaderPurchasePrice\(type\)/);
});

test('leaders drop at half the ordinary weight of their rarity and cannot drop twice', () => {
  assert.equal(LEADER_DROP_FACTOR, 0.5);
  for (const type of LEADERS.slice(1)) {
    assert.equal(leaderDropWeight(type), RARITY_WEIGHTS[LEADER_RARITY[type]] / 2);
  }

  const unowned = ['king'];
  assert.ok(leaderDropProbability(unowned) > leaderDropProbability([...unowned, 'general']));
  assert.equal(rollLeaderReward(unowned, () => 0.99), null);
  assert.equal(rollLeaderReward([...unowned, 'general', 'emperor'], () => 0), 'dragonking');
  assert.equal(rollLeaderReward(LEADERS, () => 0), null);
});

test('destroyed tower deploys the equipped General and he throws a piercing returning chain', () => {
  const battle = make('general');
  battle.towers.find((tower) => tower.side === 'white').hurt(TOWER.hp);
  const general = battle.units.find((unit) => unit.type === 'general');
  assert.ok(general);
  general.frozenT = 5000;
  const x = cellX(3), y = cellY(5);
  general.x = x; general.y = y;
  const near = battle.addUnit(x + CELL * 2, y, 'black', 'pawn');
  const far = battle.addUnit(x + CELL * 4, y, 'black', 'bishop');
  near.frozenT = far.frozenT = 5000;
  const nearHp = near.hp, farHp = far.hp;
  battle.throwChain(general, near);
  assert.equal(battle.bullets.some((bullet) => bullet.type === 'chain'), true);
  advance(battle, 2300);
  assert.ok(near.dead || near.hp < nearHp);
  assert.ok(far.dead || far.hp < farHp, 'the flail hits more than one enemy along its path');
  assert.equal(battle.bullets.some((bullet) => bullet.type === 'chain'), false, 'the chain returns to its owner');
});

test('Emperor stays near the ruined tower and the two-katana bodyguard intercepts damage', () => {
  const battle = make('emperor');
  battle.towers.find((tower) => tower.side === 'white').hurt(TOWER.hp);
  const emperor = battle.units.find((unit) => unit.type === 'emperor');
  const guard = battle.units.find((unit) => unit.type === 'imperialGuard');
  assert.ok(emperor && guard);
  const emperorHp = emperor.hp, guardHp = guard.hp;
  emperor.hurt(120, true, true, { side: 'black', x: emperor.x + CELL, y: emperor.y, type: 'queen' });
  assert.equal(emperor.hp, emperorHp);
  assert.equal(guard.hp, guardHp - 120);
  const anchor = emperor.leaderAnchor;
  const distant = battle.addUnit(anchor.x + CELL * 4, anchor.y, 'black', 'pawn');
  distant.frozenT = 5000;
  advance(battle, 400);
  assert.ok(Math.hypot(emperor.x - anchor.x, emperor.y - anchor.y) <= CELL * emperor.cfg.leash + 1);
  assert.equal(battle.inHomeHalf('white', guard.x, guard.y), true);
});

test('Dragon King keeps a strong but counterable stat profile', () => {
  assert.deepEqual(
    Object.fromEntries(['hp', 'speed', 'range', 'cd', 'flameDmg', 'flameBurn', 'flameRange', 'flameArc', 'burnTime']
      .map((key) => [key, TYPES.dragonking[key]])),
    { hp: 740, speed: 45, range: 235, cd: 900, flameDmg: 26, flameBurn: 5, flameRange: 235, flameArc: 0.5, burnTime: 2000 },
  );
  assert.ok(TYPES.dragonking.hp < TYPES.king.hp * 1.2, 'the rare leader should not have almost twice the default king health');
  assert.ok(TYPES.dragonking.flameDmg < TYPES.king.dmg, 'one flame hit should not out-damage the standard king attack');
});

test('Dragon King breathes fire, mounts a nearby Dragonbishop and loses half HP if it dies', () => {
  const battle = make('dragonking');
  battle.towers.find((tower) => tower.side === 'white').hurt(TOWER.hp);
  const dragonking = battle.units.find((unit) => unit.type === 'dragonking');
  const drake = battle.addUnit(dragonking.x + CELL * 0.7, dragonking.y, 'white', 'dragonbishop');
  drake.frozenT = 10000;
  const target = battle.addUnit(dragonking.x + CELL * 2, dragonking.y, 'black', 'bishop');
  target.frozenT = 10000;
  const targetHp = target.hp;
  battle.step(40);
  assert.equal(dragonking.mountedOn, drake);
  dragonking.flameAttack(target.x, target.y);
  assert.ok(target.hp < targetHp);
  assert.ok(target.burnT > 0);
  const mountedHp = dragonking.hp;
  drake.hurt(99999, true, true, { side: 'black', x: drake.x, y: drake.y, type: 'bishop' });
  assert.equal(dragonking.mountedOn, null);
  assert.equal(dragonking.hp, Math.ceil(mountedHp / 2));
});

test('any equipped leader dying ends the match for the opposing side', () => {
  for (const leader of LEADERS) {
    const battle = make(leader),
      tower = battle.towers.find((item) => item.side === 'white');
    tower.hurt(TOWER.hp);
    const head = battle.units.find((unit) => unit.type === leader);
    head.selfHurt(99999);
    assert.equal(battle.winner, 'black', `${leader} defeat ends the match`);
  }
});
