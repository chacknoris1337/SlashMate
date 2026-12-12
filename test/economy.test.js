import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AD_CRYSTAL_REWARD,
  PASS_CRYSTAL_COST,
  PASS_MAX_LEVEL,
  PASS_REWARDS,
  PASS_XP_PER_LEVEL,
  passLevel,
  passRewardStatus,
  rollAstralReward,
} from "../public/economy.js";

test("season pass has balanced, reduced reward tracks and bounded level progression", () => {
  assert.equal(PASS_REWARDS.free.length, PASS_MAX_LEVEL);
  assert.equal(PASS_REWARDS.premium.length, PASS_MAX_LEVEL);
  const largestFreeReward = Math.max(...PASS_REWARDS.free.map((reward) => reward.amount));
  const largestPremiumReward = Math.max(...PASS_REWARDS.premium.map((reward) => reward.amount));
  assert.ok(largestFreeReward <= 55, "free-pass payouts stay modest");
  assert.ok(largestPremiumReward <= 130, "premium-pass payouts are capped after rebalance");
  assert.equal(passLevel(0), 0);
  assert.equal(passLevel(PASS_XP_PER_LEVEL - 1), 0);
  assert.equal(passLevel(PASS_XP_PER_LEVEL), 1);
  assert.equal(passLevel(PASS_MAX_LEVEL * PASS_XP_PER_LEVEL + 500), PASS_MAX_LEVEL);
  assert.ok(PASS_CRYSTAL_COST > 0);
  assert.ok(AD_CRYSTAL_REWARD > 0);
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

test("Astral Cache loot rolls remain within rarity-specific reward ranges", () => {
  const common = rollAstralReward(() => 0);
  assert.deepEqual(common, { rarity: "Искра", kind: "crystals", amount: 3 });
  const values = [0.99, 0, 0.99];
  const highest = rollAstralReward(() => values.shift());
  assert.deepEqual(highest, { rarity: "Пульсар", kind: "crystals", amount: 60 });
});
