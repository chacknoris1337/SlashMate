export function toggleTestDeckPiece(deck, masters, type, maxSize = 6) {
  const selected = new Set(deck);
  const mastered = new Set(masters);
  if (selected.has(type)) {
    selected.delete(type);
    mastered.delete(type);
  } else {
    if (selected.size >= maxSize) return null;
    selected.add(type);
  }
  return {
    deck: [...selected],
    masters: [...mastered].filter((piece) => selected.has(piece)),
  };
}

export function toggleTestMastery(deck, masters, type, eligible) {
  if (!eligible || !deck.includes(type)) return [...masters];
  const next = new Set(masters);
  if (next.has(type)) next.delete(type);
  else next.add(type);
  return [...next].filter((piece) => deck.includes(piece));
}

export function canStartTestMatch(deck, minSize = 3, maxSize = 6) {
  return Array.isArray(deck) && deck.length >= minSize && deck.length <= maxSize && new Set(deck).size === deck.length;
}
