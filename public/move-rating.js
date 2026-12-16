export function classifyMove({
  score = 0,
  bestScore = score,
  risk = 0,
  missedOpportunity = false,
  theoretical = false,
  difficult = false,
  swing = false,
  decisive = false,
  bestMove = false,
} = {}) {
  const value = Number.isFinite(score) ? score : 0;
  const best = Number.isFinite(bestScore) ? Math.max(value, bestScore) : value;
  const gap = best - value;

  if (risk >= 1) return 'blunder';
  if (missedOpportunity && gap >= 1.35 && best >= 2.4) return 'missedChance';
  if (value <= -1.5) return 'blunder';
  // Reliable positional/tactical signals and a move confirmed as the best legal
  // option must not be overturned by the heuristic's absolute score baseline.
  if (theoretical) return 'theoretical';
  if (difficult) return 'difficult';
  if (decisive && gap <= 0.12) return 'brilliant';
  if (bestMove && gap <= 0.12) return 'best';
  if (value <= 0.1) return 'mistake';
  if (value < 0.9) return 'inaccuracy';
  if (swing) return 'great';
  if (gap <= 0.12) return 'best';
  if (gap <= 0.7) return 'excellent';
  return 'good';
}
