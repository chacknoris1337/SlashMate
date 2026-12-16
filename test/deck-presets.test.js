import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_DECK_PRESETS, DECK_PRESET_COUNT, normalizeDeckPresets } from '../public/deck-presets.js';

const owned = new Set(['pawn', 'knight', 'bishop', 'rook', 'queen', 'peasant']);
const starter = ['pawn', 'knight', 'bishop', 'rook', 'queen'];

test('first launch puts all five starter figures in deck one and leaves the other presets empty', () => {
  const state = normalizeDeckPresets(null, null, owned, starter, 3, 6);
  assert.equal(state.decks.length, DECK_PRESET_COUNT);
  assert.deepEqual(state.decks[0], starter);
  assert.deepEqual(state.decks[1], []);
  assert.deepEqual(state.decks[2], []);
  assert.deepEqual(DEFAULT_DECK_PRESETS, [starter, [], []]);
});

test('legacy deck migrates into deck one without filling empty presets', () => {
  const migrated = normalizeDeckPresets(null, ['bishop', 'pawn', 'rook'], owned, starter, 3, 6);
  assert.deepEqual(migrated.decks[0], ['bishop', 'pawn', 'rook']);
  assert.deepEqual(migrated.decks[1], []);
  assert.deepEqual(migrated.decks[2], []);
});

test('saved presets accept zero to six unique owned figures and preserve the active slot', () => {
  const state = normalizeDeckPresets({
    active: 2,
    decks: [['pawn', 'pawn', 'locked'], ['queen'], ['bishop', 'peasant', 'pawn', 'knight', 'rook', 'queen', 'extra']],
  }, starter, owned, starter, 3, 6);
  assert.equal(state.active, 2);
  assert.deepEqual(state.decks[0], ['pawn']);
  assert.deepEqual(state.decks[1], ['queen']);
  assert.equal(state.decks[2].length, 6);
  assert.equal(new Set(state.decks[2]).size, 6);
});

test('invalid active preset falls back to the first while empty and one-card decks remain valid', () => {
  const state = normalizeDeckPresets({ active: 9, decks: [[], ['pawn'], ['locked']] }, [], owned, starter, 3, 6);
  assert.equal(state.active, 0);
  assert.equal(state.decks.length, DECK_PRESET_COUNT);
  assert.deepEqual(state.decks, [[], ['pawn'], []]);
  assert.ok(state.decks.every((deck) => deck.length <= 6));
});
