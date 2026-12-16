import { ALL, LEADERS } from './rules.js';

export const LEADER_DROP_CHANCE = 0.03;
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

export function leaderCollectionCounts(ownedFigures, ownedLeaders) {
  const figureList = ownedFigures instanceof Set ? [...ownedFigures] : Array.isArray(ownedFigures) ? ownedFigures : [],
    figures = new Set(figureList.filter((type) => ALL.includes(type))),
    leaders = new Set(normalizeLeaderInventory(ownedLeaders));
  return { owned: figures.size + leaders.size, total: ALL.length + LEADERS.length };
}

export function equippedLeader(value, ownedLeaders) {
  return ownedLeaders.includes(value) ? value : 'king';
}

export function rollLeaderReward(ownedLeaders, random = Math.random) {
  const candidates = LEADERS.filter((type) => type !== 'king' && !ownedLeaders.includes(type));
  if (!candidates.length || random() >= LEADER_DROP_CHANCE) return null;
  return candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))];
}
