import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AD_CRYSTAL_REWARD,
  PASS_CRYSTAL_COST,
  PASS_MAX_LEVEL,
  PASS_REWARDS,
  PASS_XP_PER_LEVEL,
  passLevel,
  rollAstralReward,
} from "../public/economy.js";

test("season pass has balanced reward tracks and bounded level progression", () => {
  assert.equal(PASS_REWARDS.free.length, PASS_MAX_LEVEL);
  assert.equal(PASS_REWARDS.premium.length, PASS_MAX_LEVEL);
  assert.equal(passLevel(0), 0);
  assert.equal(passLevel(PASS_XP_PER_LEVEL - 1), 0);
  assert.equal(passLevel(PASS_XP_PER_LEVEL), 1);
  assert.equal(
    passLevel(PASS_MAX_LEVEL * PASS_XP_PER_LEVEL + 500),
    PASS_MAX_LEVEL,
  );
  assert.ok(PASS_CRYSTAL_COST > 0);
  assert.ok(AD_CRYSTAL_REWARD > 0);
});

test("Astral Cache loot rolls remain within rarity-specific reward ranges", () => {
  const common = rollAstralReward(() => 0);
  assert.deepEqual(common, { rarity: "Искра", kind: "crystals", amount: 5 });
  const values = [0.99, 0, 0.99];
  const highest = rollAstralReward(() => values.shift());
  assert.deepEqual(highest, {
    rarity: "Пульсар",
    kind: "crystals",
    amount: 120,
  });
});
