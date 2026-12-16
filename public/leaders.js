import { LEADERS } from './rules.js';

export const LEADER_DROP_CHANCE = 0.03;

export function normalizeLeaderInventory(value) {
  const owned = new Set(Array.isArray(value) ? value.filter((type) => LEADERS.includes(type)) : []);
  owned.add('king');
  return [...LEADERS.filter((type) => owned.has(type))];
}

export function equippedLeader(value, ownedLeaders) {
  return ownedLeaders.includes(value) ? value : 'king';
}

export function rollLeaderReward(ownedLeaders, random = Math.random) {
  const candidates = LEADERS.filter((type) => type !== 'king' && !ownedLeaders.includes(type));
  if (!candidates.length || random() >= LEADER_DROP_CHANCE) return null;
  return candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))];
}
