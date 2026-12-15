import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_DECK_PRESETS, DECK_PRESET_COUNT, normalizeDeckPresets } from '../public/deck-presets.js';

const owned = new Set(['pawn', 'knight', 'bishop', 'rook', 'queen', 'peasant']);
const starter = ['pawn', 'knight', 'bishop', 'rook', 'queen'];

test('three deck presets migrate the current deck and provide distinct starter strategies', () => {
  const migrated = normalizeDeckPresets(null, ['bishop', 'pawn', 'rook'], owned, starter, 3, 6);
  assert.equal(migrated.decks.length, DECK_PRESET_COUNT);
  assert.deepEqual(migrated.decks[0], ['bishop', 'pawn', 'rook']);
  assert.deepEqual(migrated.decks[1], DEFAULT_DECK_PRESETS[1]);
  assert.deepEqual(migrated.decks[2], DEFAULT_DECK_PRESETS[2]);
  assert.notDeepEqual(migrated.decks[1], migrated.decks[2]);
});

test('saved active preset and cards are validated against ownership and deck limits', () => {
  const state = normalizeDeckPresets({
    active: 2,
    decks: [['pawn', 'pawn', 'locked'], ['queen', 'rook'], ['bishop', 'peasant', 'pawn', 'knight', 'rook', 'queen', 'extra']],
  }, ['pawn', 'knight', 'bishop'], owned, starter, 3, 6);
  assert.equal(state.active, 2);
  assert.deepEqual(state.decks[0], ['pawn', 'knight', 'bishop']);
  assert.deepEqual(state.decks[1], ['queen', 'rook', 'pawn']);
  assert.equal(state.decks[2].length, 6);
  assert.equal(new Set(state.decks[2]).size, 6);
});

test('invalid active preset falls back to the first and all slots remain playable', () => {
  const state = normalizeDeckPresets({ active: 9, decks: [[], null, ['locked']] }, [], owned, starter, 3, 6);
  assert.equal(state.active, 0);
  assert.equal(state.decks.length, 3);
  assert.ok(state.decks.every((deck) => deck.length >= 3 && deck.length <= 6));
});
