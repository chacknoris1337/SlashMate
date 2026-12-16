export function findCraftRecipe(recipes, a, b, owned) {
  let first = -1;
  for (let i = 0; i < recipes.length; i++) {
    const r = recipes[i];
    if (!((r.a === a && r.b === b) || (r.a === b && r.b === a))) continue;
    if (first < 0) first = i;
    // Prefer the earliest result the player is still missing so a shared
    // ingredient pair keeps crafting every one of its recipes in turn.
    if (!owned?.has(r.res)) return i;
  }
  return first;
}

export function clearStarterMasteryForCraft(mastery, type, starters) {
  if (!Array.isArray(starters) || !starters.includes(type) || !mastery) return false;
  const hadProgress = mastery.done?.has(type) || mastery.use?.has(type) || Number(mastery.dups?.[type]) > 0;
  mastery.done?.delete(type);
  mastery.use?.delete(type);
  if (mastery.dups) delete mastery.dups[type];
  return Boolean(hadProgress);
}
