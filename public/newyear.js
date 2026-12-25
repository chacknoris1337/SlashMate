// New Year event: santa hats on summoned figures and a gift after every
// finished match. Pure logic shared by the browser and the match server so
// both clients render the same hat from the same frame.
export const HAT_CHANCE = 0.25;
export const GIFT_TOKENS_CHANCE = 0.45;
export const GIFT_CRYSTALS_CHANCE = 0.8;

// The hat a freshly summoned figure wears (25%), or null.
export function rollHat(random = Math.random) {
  return random() < HAT_CHANCE ? 'santa' : null;
}

// What a match gift contains: tokens most of the time, crystals often,
// and a figure one match in five. Figures resolve against the collection
// in the caller (duplicates fall back to tokens there).
export function rollGift(random = Math.random) {
  const roll = random();
  if (roll < GIFT_TOKENS_CHANCE) return { kind: 'tokens', amount: 10 + Math.floor(random() * 15) };
  if (roll < GIFT_CRYSTALS_CHANCE) return { kind: 'crystals', amount: 3 + Math.floor(random() * 5) };
  return { kind: 'figure' };
}
