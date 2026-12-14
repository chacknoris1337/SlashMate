export function reconcileTempo(value, sequence, events, mySide) {
  const plays = Array.isArray(events) ? events : [];
  let next = Number(value) || 0;
  let latest = sequence;
  if (latest === null) {
    latest = plays.reduce((max, event) => Math.max(max, Number(event?.seq) || 0), 0);
    return { value: next, sequence: latest };
  }
  for (const event of plays) {
    const seq = Number(event?.seq);
    const delta = Number(event?.tempo);
    if (!Number.isInteger(seq) || seq <= latest || !Number.isFinite(delta)) continue;
    next += (event.side === mySide ? 1 : -1) * delta;
    latest = seq;
  }
  return { value: next, sequence: latest };
}

export function formatTempo(value) {
  const score = Math.abs(Number(value) || 0);
  const sign = value < 0 ? '−' : value > 0 ? '+' : '';
  const label = score <= 10
    ? String(Number(score.toFixed(1)))
    : `M${Math.ceil((score - 10) / 5)}`;
  return `${sign}${label}`;
}

export function tempoFillHeight(value, halfHeight) {
  return Math.min(1, Math.abs(Number(value) || 0) / 10) * halfHeight;
}
