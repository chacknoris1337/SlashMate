import { ALL, LEADERS, LEADER_RARITY, RARITY_WEIGHTS, TYPES } from './rules.js';

export const LEADER_DROP_FACTOR = 0.5;
export const LEADER_PURCHASE_PRICES = Object.freeze({ general: 60, emperor: 78, dragonking: 95 });

export function leaderPurchasePrice(type) {
  return LEADER_PURCHASE_PRICES[type] ?? null;
}

export function purchaseLeader(type, ownedLeaders, balance) {
  const owned = normalizeLeaderInventory(ownedLeaders),
    price = leaderPurchasePrice(type);
  if (price === null) return { ok: false, reason: 'unavailable', owned, balance };
  if (owned.includes(type)) return { ok: false, reason: 'owned', owned, balance, price };
  if (!Number.isFinite(balance) || balance < price) return { ok: false, reason: 'funds', owned, balance, price };
  return { ok: true, owned: normalizeLeaderInventory([...owned, type]), balance: balance - price, price };
}

export function normalizeLeaderInventory(value) {
  const owned = new Set(Array.isArray(value) ? value.filter((type) => LEADERS.includes(type)) : []);
  owned.add('king');
  return [...LEADERS.filter((type) => owned.has(type))];
}

export function leaderDropWeight(type) {
  const rarity = LEADER_RARITY[type];
  return type === 'king' || rarity === undefined ? 0 : RARITY_WEIGHTS[rarity] * LEADER_DROP_FACTOR;
}

function ordinaryCardWeight(type) {
  if (TYPES[type].craftOnly) return 0;
  return RARITY_WEIGHTS[TYPES[type].rarity || 0] * (type === 'wall' ? 0.4 : 1);
}

function availableLeaders(ownedLeaders) {
  const owned = new Set(normalizeLeaderInventory(ownedLeaders));
  return LEADERS.filter((type) => !owned.has(type) && leaderDropWeight(type) > 0);
}

export function leaderDropProbability(ownedLeaders) {
  const candidates = availableLeaders(ownedLeaders),
    leaderWeight = candidates.reduce((sum, type) => sum + leaderDropWeight(type), 0),
    cardWeight = ALL.reduce((sum, type) => sum + ordinaryCardWeight(type), 0);
  return leaderWeight / (leaderWeight + cardWeight);
}

// Leaders occupy half the weight of an ordinary card at the same rarity tier.
// The default King is excluded, and owned leaders leave the reward pool entirely.
export function rollLeaderReward(ownedLeaders, random = Math.random) {
  const candidates = availableLeaders(ownedLeaders);
  if (!candidates.length) return null;

  const leaderWeight = candidates.reduce((sum, type) => sum + leaderDropWeight(type), 0),
    cardWeight = ALL.reduce((sum, type) => sum + ordinaryCardWeight(type), 0),
    roll = Math.max(0, Math.min(1 - Number.EPSILON, Number(random()) || 0)) * (leaderWeight + cardWeight);
  let cursor = 0;
  for (const type of candidates) {
    cursor += leaderDropWeight(type);
    if (roll < cursor) return type;
  }
  return null;
}

export function leaderCollectionCounts(ownedFigures, ownedLeaders) {
  const figureList = ownedFigures instanceof Set ? [...ownedFigures] : Array.isArray(ownedFigures) ? ownedFigures : [],
    figures = new Set(figureList.filter((type) => ALL.includes(type))),
    leaders = new Set(normalizeLeaderInventory(ownedLeaders));
  return { owned: figures.size + leaders.size, total: ALL.length + LEADERS.length };
}

export function equippedLeader(value, ownedLeaders) {
  return ownedLeaders.includes(value) ? value : 'king';
}
