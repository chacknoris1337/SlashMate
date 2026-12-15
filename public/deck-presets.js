export const DECK_PRESET_COUNT = 3;
export const DEFAULT_DECK_PRESETS = [
  ['pawn', 'knight', 'bishop', 'rook'],
  ['pawn', 'knight', 'queen'],
  ['bishop', 'rook', 'queen'],
];

function normalizeDeck(deck, fallback, owned, starter, minSize, maxSize) {
  const unique = (values) => [...new Set((Array.isArray(values) ? values : []).filter((type) => owned.has(type)))];
  const result = unique(deck).slice(0, maxSize);
  for (const type of [...unique(fallback), ...unique(starter)]) {
    if (result.length >= minSize) break;
    if (!result.includes(type)) result.push(type);
  }
  return result.slice(0, maxSize);
}

export function normalizeDeckPresets(saved, legacyDeck, ownedTypes, starterDeck, minSize, maxSize) {
  const owned = ownedTypes instanceof Set ? ownedTypes : new Set(ownedTypes || []);
  const defaults = DEFAULT_DECK_PRESETS.map((deck, index) =>
    index === 0 && Array.isArray(legacyDeck) && legacyDeck.length >= minSize ? legacyDeck : deck,
  );
  const sourceDecks = Array.isArray(saved?.decks) ? saved.decks : [];
  const decks = Array.from({ length: DECK_PRESET_COUNT }, (_, index) =>
    normalizeDeck(sourceDecks[index], defaults[index], owned, starterDeck, minSize, maxSize),
  );
  const active = Number.isInteger(saved?.active) && saved.active >= 0 && saved.active < DECK_PRESET_COUNT
    ? saved.active
    : 0;
  return { active, decks };
}
