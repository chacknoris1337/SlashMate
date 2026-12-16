import test from 'node:test';
import assert from 'node:assert/strict';
import { canStartTestMatch, toggleTestDeckPiece, toggleTestMastery } from '../public/test-range.js';

const figures = ['pawn', 'queen', 'alfil', 'bishop', 'rook', 'knight', 'camel'];

test('test deck accepts any figures and requires three to six unique picks before battle', () => {
  let state = { deck: [], masters: [] };
  for (const type of figures.slice(0, 2)) state = toggleTestDeckPiece(state.deck, state.masters, type);
  assert.equal(canStartTestMatch(state.deck), false);
  state = toggleTestDeckPiece(state.deck, state.masters, figures[2]);
  assert.equal(canStartTestMatch(state.deck), true);
  for (const type of figures.slice(3, 6)) state = toggleTestDeckPiece(state.deck, state.masters, type);
  assert.equal(state.deck.length, 6);
  assert.equal(toggleTestDeckPiece(state.deck, state.masters, figures[6]), null);
});

test('test mastery is independently toggleable and is removed with its figure', () => {
  let state = { deck: ['pawn', 'queen', 'alfil'], masters: [] };
  state.masters = toggleTestMastery(state.deck, state.masters, 'queen', true);
  assert.deepEqual(state.masters, ['queen']);
  state.masters = toggleTestMastery(state.deck, state.masters, 'alfil', false);
  assert.deepEqual(state.masters, ['queen']);
  state = toggleTestDeckPiece(state.deck, state.masters, 'queen');
  assert.deepEqual(state.masters, []);
  assert.equal(canStartTestMatch(state.deck), false);
});

test('test match deck validation rejects duplicates and unsupported sizes', () => {
  assert.equal(canStartTestMatch(['pawn', 'pawn', 'queen']), false);
  assert.equal(canStartTestMatch(['pawn', 'queen']), false);
  assert.equal(canStartTestMatch(['pawn', 'knight', 'bishop', 'rook', 'queen', 'alfil', 'camel']), false);
});
