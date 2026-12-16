export const DECK_PRESET_COUNT = 3;
export const DEFAULT_DECK_PRESETS = [
  ['pawn', 'knight', 'bishop', 'rook', 'queen'],
  [],
  [],
];

function normalizeDeck(deck, fallback, owned, maxSize) {
  const values = Array.isArray(deck) ? deck : fallback;
  return [...new Set(values.filter((type) => owned.has(type)))].slice(0, maxSize);
}

export function normalizeDeckPresets(saved, legacyDeck, ownedTypes, _starterDeck, _minSize, maxSize) {
  const owned = ownedTypes instanceof Set ? ownedTypes : new Set(ownedTypes || []);
  const defaults = DEFAULT_DECK_PRESETS.map((deck, index) =>
    index === 0 && Array.isArray(legacyDeck) ? legacyDeck : deck,
  );
  const sourceDecks = Array.isArray(saved?.decks) ? saved.decks : [];
  const decks = Array.from({ length: DECK_PRESET_COUNT }, (_, index) =>
    normalizeDeck(sourceDecks[index], defaults[index], owned, maxSize),
  );
  const active = Number.isInteger(saved?.active) && saved.active >= 0 && saved.active < DECK_PRESET_COUNT
    ? saved.active
    : 0;
  return { active, decks };
}
