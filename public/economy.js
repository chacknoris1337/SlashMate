export const PASS_MAX_LEVEL = 12;
export const PASS_XP_PER_LEVEL = 100;
export const PASS_CRYSTAL_COST = 350;
export const AD_CRYSTAL_REWARD = 25;
export const AD_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export const PASS_REWARDS = {
  free: [
    { kind: "tokens", amount: 20 },
    { kind: "crystals", amount: 10 },
    { kind: "astral", amount: 1 },
    { kind: "tokens", amount: 30 },
    { kind: "crystals", amount: 15 },
    { kind: "astral", amount: 1 },
    { kind: "tokens", amount: 40 },
    { kind: "crystals", amount: 20 },
    { kind: "astral", amount: 1 },
    { kind: "tokens", amount: 55 },
    { kind: "crystals", amount: 25 },
    { kind: "astral", amount: 1 },
  ],
  premium: [
    { kind: "crystals", amount: 30 },
    { kind: "tokens", amount: 55 },
    { kind: "astral", amount: 1 },
    { kind: "crystals", amount: 45 },
    { kind: "tokens", amount: 75 },
    { kind: "astral", amount: 1 },
    { kind: "crystals", amount: 60 },
    { kind: "tokens", amount: 100 },
    { kind: "astral", amount: 1 },
    { kind: "crystals", amount: 80 },
    { kind: "tokens", amount: 130 },
    { kind: "astral", amount: 2 },
  ],
};

export function passLevel(xp) {
  return Math.max(
    0,
    Math.min(PASS_MAX_LEVEL, Math.floor(Math.max(0, xp) / PASS_XP_PER_LEVEL)),
  );
}

export function passRewardStatus(track, index, pass) {
  const rewardTrack = track === "p" ? PASS_REWARDS.premium : track === "f" ? PASS_REWARDS.free : null;
  if (!rewardTrack?.[index]) return "missing";
  const key = `${track}${index + 1}`;
  if (pass.claims?.includes(key)) return "claimed";
  if (index + 1 > passLevel(pass.xp)) return "level-locked";
  if (track === "p" && !pass.premium) return "premium-locked";
  return "claimable";
}

export function rollAstralReward(random = Math.random) {
  const roll = random() * 100;
  let rarity;
  if (roll < 52) rarity = "Искра";
  else if (roll < 82) rarity = "Зарево";
  else if (roll < 96) rarity = "Сверхновая";
  else rarity = "Пульсар";

  const range =
    rarity === "Искра"
      ? { tokens: [20, 35], crystals: [3, 5], crystalChance: 0.18 }
      : rarity === "Зарево"
        ? { tokens: [45, 70], crystals: [8, 12], crystalChance: 0.34 }
        : rarity === "Сверхновая"
          ? { tokens: [90, 140], crystals: [18, 28], crystalChance: 0.5 }
          : { tokens: [180, 250], crystals: [40, 60], crystalChance: 0.72 };
  const kind = random() < range.crystalChance ? "crystals" : "tokens";
  const [min, max] = range[kind];
  return { rarity, kind, amount: min + Math.floor(random() * (max - min + 1)) };
}
