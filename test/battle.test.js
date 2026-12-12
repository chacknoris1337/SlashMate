import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../public/battle.js';
import { ALL, MODES, TYPES, cellX, cellY, MAX_MANA } from '../public/rules.js';

const make = (deck, mode = 'standard', masters = []) =>
  new Battle({ mode, white: { deck, masters }, black: { deck, masters } });
function play(b, side, card, c, r) {
  const p = b.players[side];
  return b.play(side, { rev: p.rev, slot: p.hand.indexOf(card), card, c, r });
}
function advance(b, ms) {
  for (let i = 0; i < ms; i += 40) b.step(40);
}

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

test('fog removes remote pieces from the wire; ratings are private', () => {
  const b = make(['pawn', 'rook', 'queen'], 'fog');
  b.players.black.mana = MAX_MANA;
  play(b, 'black', 'pawn', 0, 0);
  assert.equal(b.frame('white').units.length, 0);
  assert.equal(b.frame('white').events.length, 0);
  assert.equal(b.frame('black').units.length, 1);
  assert.equal(b.frame('black').events[0].kind, 'rating');
  b.addUnit(cellX(1), cellY(2), 'white', 'bishop');
  assert.equal(b.frame('white').units.length, 2);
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

test('all 30 cards, both mastery variants and all modes run without a browser', () => {
  for (const mode of Object.keys(MODES)) {
    for (let i = 0; i < ALL.length; i += 3) {
      const deck = ALL.slice(i, i + 3);
      const b = new Battle({ mode, white: { deck }, black: { deck, masters: deck } });
      for (const [idx, card] of deck.entries()) {
        b.players.white.mana = b.players.black.mana = MAX_MANA;
        assert.equal(play(b, 'white', card, 3 + idx * 5, 6), null);
        assert.equal(play(b, 'black', card, 3 + idx * 5, 3), null);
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
