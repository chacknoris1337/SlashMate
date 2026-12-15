import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AD_CRYSTAL_REWARD,
  PASS_CRYSTAL_COST,
  PASS_MAX_LEVEL,
  PASS_QUESTS,
  PASS_REWARDS,
  PASS_WIN_XP_MAX,
  PASS_WIN_XP_MIN,
  PASS_XP_PER_LEVEL,
  canSellPiece,
  claimPassQuest,
  normalizePassQuests,
  passLevel,
  passQuestStatus,
  passRewardStatus,
  pieceSellValue,
  recordPassEvent,
  recordPassMatch,
  rollAstralReward,
  rollCrateCardCount,
  rollPassWinXp,
} from "../public/economy.js";

test("60-tier pass caps progression and puts the Amazon on the final premium tier", () => {
  assert.equal(PASS_MAX_LEVEL, 60);
  assert.equal(PASS_REWARDS.free.length, PASS_MAX_LEVEL);
  assert.equal(PASS_REWARDS.premium.length, PASS_MAX_LEVEL);
  assert.notEqual(PASS_REWARDS.free.at(-1).kind, "piece");
  assert.deepEqual(PASS_REWARDS.premium.at(-1), { level: 60, kind: "piece", amount: "amazon" });
  assert.equal(passLevel(0), 0);
  assert.equal(passLevel(PASS_XP_PER_LEVEL - 1), 0);
  assert.equal(passLevel(PASS_XP_PER_LEVEL), 1);
  assert.equal(passLevel(PASS_MAX_LEVEL * PASS_XP_PER_LEVEL + 500), PASS_MAX_LEVEL);
  assert.ok(PASS_CRYSTAL_COST > 0);
  assert.ok(AD_CRYSTAL_REWARD > 0);
  assert.ok(PASS_REWARDS.free.filter((reward) => reward.kind === "astral").length < 6);
});

test("a quarter of crates grant two cards instead of one", () => {
  assert.equal(rollCrateCardCount(() => 0), 2);
  assert.equal(rollCrateCardCount(() => 0.249), 2);
  assert.equal(rollCrateCardCount(() => 0.25), 1);
  assert.equal(rollCrateCardCount(() => 0.999), 1);
});

test("battle-pass XP for victories is randomized inclusively from 50 to 100", () => {
  assert.equal(PASS_WIN_XP_MIN, 50);
  assert.equal(PASS_WIN_XP_MAX, 100);
  assert.equal(rollPassWinXp(() => 0), 50);
  assert.equal(rollPassWinXp(() => 0.999999), 100);
  for (const sample of [0.01, 0.2, 0.5, 0.8, 0.99]) {
    const xp = rollPassWinXp(() => sample);
    assert.ok(xp >= 50 && xp <= 100, `got ${xp} XP`);
  }
});

test("reward cards map free/premium tracks to claimable, locked, and claimed states", () => {
  const pass = { xp: 0, premium: false, claims: [] };
  assert.equal(passRewardStatus("f", 0, pass), "level-locked");
  pass.xp = PASS_XP_PER_LEVEL;
  assert.equal(passRewardStatus("f", 0, pass), "claimable");
  assert.equal(passRewardStatus("p", 0, pass), "premium-locked");
  pass.premium = true;
  assert.equal(passRewardStatus("p", 0, pass), "claimable");
  pass.claims.push("f1");
  assert.equal(passRewardStatus("f", 0, pass), "claimed");
  assert.equal(passRewardStatus("unknown", 0, pass), "missing");
});

test("daily, weekly and season quests progress from completed matches and pay XP once when claimed", () => {
  const monday = Date.UTC(2026, 0, 5, 12);
  let quests = normalizePassQuests(null, monday);
  quests = recordPassMatch(quests, true, monday);
  assert.equal(passQuestStatus(quests, "daily", "daily-play-2", monday).progress, 1);
  assert.equal(passQuestStatus(quests, "daily", "daily-win-1", monday).complete, true);
  assert.equal(passQuestStatus(quests, "season", "season-win-30", monday).progress, 1);
  quests = recordPassMatch(quests, false, monday);
  assert.equal(passQuestStatus(quests, "daily", "daily-play-2", monday).complete, true);
  const reward = claimPassQuest(quests, "daily", "daily-play-2", monday);
  assert.equal(reward.xp, PASS_QUESTS.daily[0].xp);
  assert.equal(claimPassQuest(reward.quests, "daily", "daily-play-2", monday), null);

  const nextDay = monday + 24 * 60 * 60 * 1000;
  assert.equal(passQuestStatus(reward.quests, "daily", "daily-play-2", nextDay).progress, 0);
  assert.equal(passQuestStatus(reward.quests, "weekly", "weekly-play-10", nextDay).progress, 2);
  assert.equal(passQuestStatus(reward.quests, "season", "season-win-30", nextDay).progress, 1);
  const nextMonday = monday + 7 * 24 * 60 * 60 * 1000;
  assert.equal(passQuestStatus(reward.quests, "weekly", "weekly-play-10", nextMonday).progress, 0);
  assert.equal(passQuestStatus(reward.quests, "season", "season-win-30", nextMonday).progress, 1);
});

test("crate, named-boss, and specific-craft quests advance only for matching events", () => {
  const now = Date.UTC(2026, 0, 5, 12);
  let quests = normalizePassQuests(null, now);
  quests = recordPassEvent(quests, "crateOpened", null, now);
  assert.equal(passQuestStatus(quests, "daily", "daily-crate-1", now).progress, 1);

  quests = recordPassEvent(quests, "bossDefeated", "magnus", now);
  assert.equal(passQuestStatus(quests, "weekly", "weekly-boss-mittens", now).progress, 0);
  quests = recordPassEvent(quests, "bossDefeated", "mittens", now);
  assert.equal(passQuestStatus(quests, "weekly", "weekly-boss-mittens", now).complete, true);

  quests = recordPassEvent(quests, "crafted", "samurai", now);
  assert.equal(passQuestStatus(quests, "season", "season-craft-dragonbishop", now).progress, 0);
  quests = recordPassEvent(quests, "crafted", "dragonbishop", now);
  assert.equal(passQuestStatus(quests, "season", "season-craft-dragonbishop", now).complete, true);
});

test("selling returns more tokens for rarer figures and protects starter/minimum-deck pieces", () => {
  const owned = new Set(["pawn", "knight", "dragonbishop", "bishop"]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(pieceSellValue), [1, 2, 3, 4, 5, 6]);
  assert.equal(canSellPiece("pawn", owned, ["pawn", "knight", "bishop"], 3, ["pawn", "knight", "bishop"]), false);
  assert.equal(canSellPiece("dragonbishop", owned, ["pawn", "knight", "bishop"], 3, ["pawn", "knight", "bishop"]), true);
  assert.equal(canSellPiece("bishop", owned, ["pawn", "knight", "bishop"], 3, ["pawn", "knight", "bishop"]), false);
  assert.equal(canSellPiece("knight", owned, ["pawn", "knight", "bishop", "rook"], 3, ["pawn", "knight", "bishop"]), false);
  assert.equal(canSellPiece("not-owned", owned, [], 3, ["pawn", "knight", "bishop"]), false);
});

test("Astral Cache rewards are smaller than the former high-yield ranges", () => {
  assert.deepEqual(rollAstralReward(() => 0), { rarity: "Искра", kind: "crystals", amount: 1 });
  const values = [0.99, 0, 0.99];
  assert.deepEqual(rollAstralReward(() => values.shift()), { rarity: "Пульсар", kind: "crystals", amount: 22 });
});
