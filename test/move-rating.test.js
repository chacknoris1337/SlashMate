import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyMove } from '../public/move-rating.js';
import { Battle } from '../public/battle.js';
import { GRADE_ORDER, GRADES, MAX_MANA } from '../public/rules.js';

test('the rating taxonomy contains all requested categories and explanations', () => {
  assert.equal(GRADE_ORDER.length, 11);
  assert.ok(GRADE_ORDER.every((grade) => GRADES[grade]?.name && GRADES[grade]?.description));
  assert.equal(GRADES.good.name, 'Неплохой ход');
  assert.equal(GRADES.theoretical.sym, 'book');
  assert.equal(GRADES.theoretical.col, 0xc9a879);
  assert.equal(GRADES.difficult.sym, '!?');
  assert.equal(GRADES.difficult.col, 0xa45de0);
});

test('move grades distinguish blunders, missed tactics, mistakes and inaccuracies', () => {
  assert.equal(classifyMove({ score: -2 }), 'blunder');
  assert.equal(classifyMove({ score: 1, bestScore: 3, missedOpportunity: true }), 'missedChance');
  assert.equal(classifyMove({ score: 0 }), 'mistake');
  assert.equal(classifyMove({ score: 0.5 }), 'inaccuracy');
});

test('top moves receive positional and tactical labels, not only a raw-score bucket', () => {
  assert.equal(classifyMove({ score: 0.5, bestScore: 0.8, theoretical: true }), 'theoretical');
  assert.equal(classifyMove({ score: 2, bestScore: 2.6 }), 'excellent');
  assert.equal(classifyMove({ score: 0.5, bestScore: 0.55, bestMove: true }), 'best');
  assert.equal(classifyMove({ score: 2.4, bestScore: 2.45, difficult: true }), 'difficult');
  assert.equal(classifyMove({ score: 3.8, bestScore: 4, swing: true }), 'great');
  assert.equal(classifyMove({ score: 5.4, bestScore: 5.4, swing: true, decisive: true }), 'brilliant');
  assert.equal(classifyMove({ score: 0.5, bestScore: 0.55, bestMove: true, risk: 1 }), 'blunder');
});

test('the evaluator recognizes a logical opening deployment as a theoretical move', () => {
  const battle = new Battle({
    mode: 'standard',
    white: { deck: ['pawn', 'bishop', 'rook'], mana: MAX_MANA },
    black: { deck: ['pawn', 'bishop', 'rook'] },
  });
  const player = battle.players.white;
  player.hand = ['bishop', 'rook', 'pawn'];
  assert.equal(battle.play('white', { rev: player.rev, slot: 0, card: 'bishop', c: 8, r: 8 }), null);
  assert.equal(battle.events.find((event) => event.kind === 'rating').grade, 'theoretical');
});

test('the evaluator recognizes a missed tactical spell instead of only scoring its empty target', () => {
  const battle = new Battle({
    mode: 'standard',
    white: { deck: ['freeze', 'pawn', 'bishop'], mana: MAX_MANA },
    black: { deck: ['pawn', 'rook', 'bishop'] },
  });
  const player = battle.players.white;
  player.hand = ['freeze', 'pawn', 'bishop'];
  for (const [column, row] of [[7, 4], [8, 4], [7, 5], [8, 5]])
    battle.addUnit(battle.cellX(column), battle.cellY(row), 'black', 'pawn');
  assert.equal(battle.play('white', { rev: player.rev, slot: 0, card: 'freeze', c: 0, r: 9 }), null);
  assert.equal(battle.events.find((event) => event.kind === 'rating').grade, 'missedChance');
});

test('the evaluator marks an unsupported piece under immediate multiple attacks as a blunder', () => {
  const battle = new Battle({
    mode: 'standard',
    white: { deck: ['pawn', 'rook', 'bishop'], mana: MAX_MANA },
    black: { deck: ['pawn', 'rook', 'bishop'] },
  });
  const player = battle.players.white;
  player.hand = ['pawn', 'rook', 'bishop'];
  battle.addUnit(battle.cellX(7), battle.cellY(8), 'black', 'pawn');
  battle.addUnit(battle.cellX(9), battle.cellY(8), 'black', 'pawn');
  assert.equal(battle.play('white', { rev: player.rev, slot: 0, card: 'pawn', c: 8, r: 8 }), null);
  assert.equal(battle.events.find((event) => event.kind === 'rating').grade, 'blunder');
});
