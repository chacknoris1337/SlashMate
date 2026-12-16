export function clearStarterMasteryForCraft(mastery, type, starters) {
  if (!Array.isArray(starters) || !starters.includes(type) || !mastery) return false;
  const hadProgress = mastery.done?.has(type) || mastery.use?.has(type) || Number(mastery.dups?.[type]) > 0;
  mastery.done?.delete(type);
  mastery.use?.delete(type);
  if (mastery.dups) delete mastery.dups[type];
  return Boolean(hadProgress);
}
