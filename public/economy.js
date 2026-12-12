export const PASS_MAX_LEVEL = 12;
export const PASS_XP_PER_LEVEL = 100;
export const PASS_CRYSTAL_COST = 350;
export const AD_CRYSTAL_REWARD = 25;
export const AD_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export const PASS_REWARDS = {
  free: [
    { kind: "tokens", amount: 50 },
    { kind: "crystals", amount: 25 },
    { kind: "astral", amount: 1 },
    { kind: "tokens", amount: 80 },
    { kind: "crystals", amount: 35 },
    { kind: "astral", amount: 1 },
    { kind: "tokens", amount: 120 },
    { kind: "crystals", amount: 45 },
    { kind: "astral", amount: 1 },
    { kind: "tokens", amount: 180 },
    { kind: "crystals", amount: 65 },
    { kind: "astral", amount: 2 },
  ],
  premium: [
    { kind: "crystals", amount: 60 },
    { kind: "tokens", amount: 120 },
    { kind: "astral", amount: 1 },
    { kind: "crystals", amount: 80 },
    { kind: "tokens", amount: 180 },
    { kind: "astral", amount: 1 },
    { kind: "crystals", amount: 120 },
    { kind: "tokens", amount: 250 },
    { kind: "astral", amount: 2 },
    { kind: "crystals", amount: 160 },
    { kind: "tokens", amount: 350 },
    { kind: "astral", amount: 3 },
  ],
};

export function passLevel(xp) {
  return Math.max(
    0,
    Math.min(PASS_MAX_LEVEL, Math.floor(Math.max(0, xp) / PASS_XP_PER_LEVEL)),
  );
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
      ? { tokens: [45, 80], crystals: [5, 10], crystalChance: 0.18 }
      : rarity === "Зарево"
        ? { tokens: [100, 175], crystals: [12, 24], crystalChance: 0.34 }
        : rarity === "Сверхновая"
          ? { tokens: [220, 340], crystals: [32, 55], crystalChance: 0.5 }
          : { tokens: [450, 650], crystals: [80, 120], crystalChance: 0.72 };
  const kind = random() < range.crystalChance ? "crystals" : "tokens";
  const [min, max] = range[kind];
  return { rarity, kind, amount: min + Math.floor(random() * (max - min + 1)) };
}
