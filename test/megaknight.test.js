import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Battle } from '../public/battle.js';
import { ALL, TYPES, THREAT, MAX_MANA, CELL, cellX, cellY } from '../public/rules.js';

const read = (name) => readFile(new URL(`../public/${name}`, import.meta.url), 'utf8');

const make = (deck) => new Battle({ mode: 'standard', white: { deck }, black: { deck } });
function play(b, side, card, c, r) {
  const p = b.players[side];
  return b.play(side, { rev: p.rev, slot: p.hand.indexOf(card), card, c, r });
}
function advance(b, ms) {
  for (let i = 0; i < ms; i += 40) b.step(40);
}

test('megaknight is the priciest figure with the biggest health pool', () => {
  const cfg = TYPES.megaknight;
  assert.ok(ALL.includes('megaknight'), 'catalogued');
  assert.ok(cfg.cost > TYPES.amazon.cost, 'dearer than the amazon');
  assert.ok(cfg.hp >= 2000 && cfg.hp > TYPES.amazon.hp * 2, 'very high health');
  assert.ok(cfg.speed <= 35, 'walks slowly');
  assert.ok(cfg.size >= 1.9, 'roughly twice the normal figure');
  assert.ok(THREAT.megaknight > THREAT.amazon, 'combat pressure follows the cost tier');
  assert.equal(cfg.unique, true);
  assert.equal(cfg.craftOnly, true);
  assert.equal(cfg.ai, 'megaknight');
  assert.equal(cfg.rarity, 5);
  assert.ok(cfg.desc);
});

test('a player may keep only one megaknight on the board', () => {
  const b = make(['megaknight', 'pawn', 'bishop']);
  const white = b.players.white;
  white.hand = ['megaknight', 'megaknight', 'pawn'];
  white.mana = MAX_MANA;
  assert.equal(play(b, 'white', 'megaknight', 3, 8), null);
  white.mana = MAX_MANA;
  assert.equal(play(b, 'white', 'megaknight', 6, 8), 'unique');
  const black = b.players.black;
  black.hand = ['megaknight', 'pawn', 'bishop'];
  black.mana = MAX_MANA;
  assert.equal(play(b, 'black', 'megaknight', 3, 1), null);
});

test('summoning drops the megaknight from the sky and crushes everything beneath', () => {
  const b = make(['megaknight', 'pawn', 'bishop']);
  const victim = b.addUnit(cellX(4), cellY(8), 'black', 'amazon');
  victim.freeze(5000);
  const white = b.players.white;
  white.hand = ['megaknight', 'pawn', 'bishop'];
  white.mana = MAX_MANA;
  assert.equal(play(b, 'white', 'megaknight', 3, 8), null);
  const mega = b.units.find((u) => u.type === 'megaknight');
  assert.equal(mega.landed, false, 'falls from the sky first');
  assert.equal(victim.hp, TYPES.amazon.hp, 'no damage while airborne');
  advance(b, 1250);
  assert.equal(mega.landed, true, 'lands after the fall');
  assert.equal(victim.dead, true, 'the invader under the landing spot is crushed');
});

test('the duck-like jump hits hard and flings survivors aside', () => {
  const b = make(['megaknight', 'pawn', 'bishop']);
  const mega = b.addUnit(cellX(4), cellY(5), 'white', 'megaknight');
  const victim = b.addUnit(cellX(7), cellY(5), 'black', 'amazon');
  victim.freeze(6000);
  mega.startJump(victim.x - CELL, victim.y, TYPES.megaknight.stompDmg, null);
  assert.equal(mega.airborne, true);
  advance(b, TYPES.megaknight.jumpDur);
  assert.equal(mega.airborne, false, 'lands after the leap');
  assert.equal(victim.hp, TYPES.amazon.hp - TYPES.megaknight.stompDmg, 'heavy damage, not instant death');
  // The fling plays out as a short 280ms slide; keep the mega frozen so it cannot follow up.
  mega.freeze(1500);
  advance(b, 350);
  assert.ok(victim.x > cellX(7) + 40, 'the survivor is flung away from the impact');
});

test('death topples the megaknight and hurts everyone standing under it', () => {
  const b = make(['megaknight', 'pawn', 'bishop']);
  const mega = b.addUnit(cellX(5), cellY(5), 'white', 'megaknight');
  const enemy = b.addUnit(cellX(5) + 24, cellY(5), 'black', 'amazon');
  const far = b.addUnit(cellX(9), cellY(5), 'black', 'amazon');
  const friend = b.addUnit(cellX(5) - 24, cellY(5), 'white', 'amazon');
  mega.selfHurt(mega.hp, true);
  assert.equal(mega.dead, true);
  assert.equal(enemy.hp, TYPES.amazon.hp - TYPES.megaknight.crashDmg, 'the enemy beside the corpse takes the crash damage');
  assert.equal(far.hp, TYPES.amazon.hp, 'units outside the collapse are untouched');
  assert.equal(friend.hp, TYPES.amazon.hp, 'allies under the corpse are untouched');
  assert.ok(!b.units.includes(mega), 'the corpse leaves the board');
});

test('the recipe, art, denial text and AI are wired up', async () => {
  const [gameSource, battleSource, artSource, unitSource, onlineSource, i18nSource] = await Promise.all([
    read('game.js'),
    read('battle.js'),
    read('art.js'),
    read('unit.js'),
    read('online.js'),
    read('i18n.js'),
  ]);
  assert.match(gameSource, /\{ res: 'megaknight', a: 'knight', b: 'amazon' \}/, 'crafting recipe');
  assert.match(battleSource, /return 'unique';/, 'play() rejects a second one');
  assert.match(
    gameSource,
    /cfg\.unique && frame\.units\.some\(\(u\) => u\.side === side && u\.type === type\)/,
    'the placement hint respects the limit',
  );
  assert.match(unitSource, /ai === 'megaknight'\) this\.megaknightAI/, 'AI dispatcher');
  assert.match(onlineSource, /unique: 'На поле может быть только один мега-конь'/, 'denial message');
  assert.match(artSource, /'megaknight',/, 'texture list');
  assert.match(artSource, /type === 'megaknight'/, 'drawing branch');
  assert.match(i18nSource, /'Мега-конь': 'Mega Knight'/, 'english name');
});
