export const PASS_MAX_LEVEL = 60;
export const PASS_XP_PER_LEVEL = 600;
export const PASS_WIN_XP_MIN = 50;
export const PASS_WIN_XP_MAX = 100;
export const PASS_CRYSTAL_COST = 350;
export const AD_CRYSTAL_REWARD = 25;
export const AD_COOLDOWN_MS = 24 * 60 * 60 * 1000;

const tier = (level, kind, amount) => ({ level, kind, amount });
export const PASS_REWARDS = {
  free: Array.from({ length: PASS_MAX_LEVEL }, (_, index) => {
    const level = index + 1;
    if (level % 15 === 0) return tier(level, "astral", 1);
    if (level % 3 === 1) return tier(level, "tokens", 10 + Math.floor(level / 10) * 2);
    if (level % 3 === 2) return tier(level, "crystals", 2 + Math.floor(level / 15));
    return tier(level, "tokens", 12 + Math.floor(level / 8) * 2);
  }),
  premium: Array.from({ length: PASS_MAX_LEVEL }, (_, index) => {
    const level = index + 1;
    if (level === PASS_MAX_LEVEL) return tier(level, "piece", "amazon");
    if (level % 10 === 0) return tier(level, "astral", 1);
    if (level % 2 === 1) return tier(level, "crystals", 4 + Math.floor(level / 12));
    return tier(level, "tokens", 15 + Math.floor(level / 4) * 2);
  }),
};

export const PASS_QUESTS = {
  daily: [
    { id: "daily-play-2", title: "Сыграйте 2 матча", event: "played", target: 2, xp: 100 },
    { id: "daily-win-1", title: "Победите в 1 матче", event: "won", target: 1, xp: 150 },
    { id: "daily-win-3", title: "Победите в 3 матчах", event: "won", target: 3, xp: 250 },
    { id: "daily-crate-1", title: "Откройте 1 ящик", event: "crateOpened", target: 1, xp: 100 },
  ],
  weekly: [
    { id: "weekly-play-10", title: "Сыграйте 10 матчей", event: "played", target: 10, xp: 500 },
    { id: "weekly-win-5", title: "Победите в 5 матчах", event: "won", target: 5, xp: 750 },
    { id: "weekly-win-15", title: "Победите в 15 матчах", event: "won", target: 15, xp: 1250 },
    { id: "weekly-boss-mittens", title: "Победите Миттенса", event: "bossDefeated", match: "mittens", target: 1, xp: 500 },
  ],
  season: [
    { id: "season-win-30", title: "Победите в 30 матчах", event: "won", target: 30, xp: 1500 },
    { id: "season-play-80", title: "Сыграйте 80 матчей", event: "played", target: 80, xp: 3000 },
    { id: "season-win-100", title: "Победите в 100 матчах", event: "won", target: 100, xp: 5000 },
    { id: "season-craft-dragonbishop", title: "Скрафтите Драконбишопа", event: "crafted", match: "dragonbishop", target: 1, xp: 750 },
  ],
};

const safeProgress = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(([, amount]) => Number.isFinite(amount) && amount >= 0)
      .map(([key, amount]) => [key, Math.floor(amount)]),
  );
};
const safeClaims = (value) => Array.isArray(value) ? [...new Set(value.filter((item) => typeof item === "string"))] : [];

export function passQuestPeriodKeys(now = Date.now()) {
  const date = new Date(now);
  const dailyKey = date.toISOString().slice(0, 10);
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return { dailyKey, weeklyKey: monday.toISOString().slice(0, 10) };
}

export function normalizePassQuests(value, now = Date.now()) {
  const keys = passQuestPeriodKeys(now);
  const state = value && typeof value === "object" ? value : {};
  const sameDay = state.dailyKey === keys.dailyKey;
  const sameWeek = state.weeklyKey === keys.weeklyKey;
  return {
    ...keys,
    dailyProgress: sameDay ? safeProgress(state.dailyProgress) : {},
    weeklyProgress: sameWeek ? safeProgress(state.weeklyProgress) : {},
    seasonProgress: safeProgress(state.seasonProgress),
    dailyClaimed: sameDay ? safeClaims(state.dailyClaimed) : [],
    weeklyClaimed: sameWeek ? safeClaims(state.weeklyClaimed) : [],
    seasonClaimed: safeClaims(state.seasonClaimed),
  };
}

export function rollPassWinXp(random = Math.random) {
  return PASS_WIN_XP_MIN + Math.floor(random() * (PASS_WIN_XP_MAX - PASS_WIN_XP_MIN + 1));
}

export function rollCrateCardCount(random = Math.random) {
  return random() < 0.25 ? 2 : 1;
}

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

function questFields(category) {
  return category === "daily"
    ? ["dailyProgress", "dailyClaimed", "dailyKey"]
    : category === "weekly"
      ? ["weeklyProgress", "weeklyClaimed", "weeklyKey"]
      : category === "season"
        ? ["seasonProgress", "seasonClaimed", null]
        : null;
}

export function passQuestStatus(value, category, questId, now = Date.now()) {
  const quest = PASS_QUESTS[category]?.find((item) => item.id === questId);
  const fields = questFields(category);
  if (!quest || !fields) return { exists: false, progress: 0, complete: false, claimed: false };
  const state = normalizePassQuests(value, now);
  const [progressKey, claimedKey, periodKey] = fields;
  const progress = Math.min(quest.target, state[progressKey][quest.id] || 0);
  return {
    exists: true,
    progress,
    complete: progress >= quest.target,
    claimed: state[claimedKey].includes(quest.id),
    xp: quest.xp,
    period: periodKey ? state[periodKey] : "season",
  };
}

export function recordPassEvent(value, event, match = null, now = Date.now()) {
  const state = normalizePassQuests(value, now);
  const updated = { ...state };
  for (const [category, quests] of Object.entries(PASS_QUESTS)) {
    const progressKey = `${category}Progress`;
    updated[progressKey] = { ...state[progressKey] };
    for (const quest of quests) {
      if (quest.event !== event || (quest.match && quest.match !== match)) continue;
      updated[progressKey][quest.id] = Math.min(
        quest.target,
        (updated[progressKey][quest.id] || 0) + 1,
      );
    }
  }
  return updated;
}

export function recordPassMatch(value, won, now = Date.now()) {
  let state = recordPassEvent(value, "played", null, now);
  if (won) state = recordPassEvent(state, "won", null, now);
  return state;
}

export function pieceSellValue(rarity) {
  return 1 + Math.max(0, Math.floor(Number(rarity) || 0));
}

export function canSellPiece(type, owned, deck, minDeckSize, starters) {
  return !!owned?.has(type) && !starters?.includes(type) && (!deck?.includes(type) || deck.length > minDeckSize);
}

export function claimPassQuest(value, category, questId, now = Date.now()) {
  const status = passQuestStatus(value, category, questId, now);
  if (!status.exists || !status.complete || status.claimed) return null;
  const fields = questFields(category);
  const state = normalizePassQuests(value, now);
  const claimedKey = fields[1];
  return {
    xp: status.xp,
    quests: { ...state, [claimedKey]: [...state[claimedKey], questId] },
  };
}

export function rollAstralReward(random = Math.random) {
  const roll = random() * 100;
  let rarity;
  if (roll < 52) rarity = "Искра";
  else if (roll < 82) rarity = "Зарево";
  else if (roll < 96) rarity = "Сверхнова";
  else rarity = "Пульсар";
  const range =
    rarity === "Искра"
      ? { tokens: [8, 16], crystals: [1, 2], crystalChance: 0.12 }
      : rarity === "Зарево"
        ? { tokens: [14, 24], crystals: [3, 5], crystalChance: 0.24 }
        : rarity === "Сверхнова"
          ? { tokens: [30, 48], crystals: [6, 10], crystalChance: 0.38 }
          : { tokens: [60, 90], crystals: [14, 22], crystalChance: 0.6 };
  const kind = random() < range.crystalChance ? "crystals" : "tokens";
  const [min, max] = range[kind];
  return { rarity, kind, amount: min + Math.floor(random() * (max - min + 1)) };
}
