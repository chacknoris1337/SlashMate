import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS,
  achievementMilestones,
  normalizeAchievementState,
  recordAchievementBoxOpen,
  recordAchievementMode,
  recordCraftedAchievementFigure,
  unlockAchievement,
} from '../public/achievements.js';

test('achievement catalogue includes each requested achievement exactly once', () => {
  assert.equal(ACHIEVEMENTS.length, 22);
  assert.equal(new Set(ACHIEVEMENTS.map(({ id }) => id)).size, ACHIEVEMENTS.length);
  assert.equal(new Set(ACHIEVEMENTS.map(({ icon }) => icon)).size, ACHIEVEMENTS.length);
  assert.ok(ACHIEVEMENTS.every(({ icon, title, description }) => icon && title && description));
});

test('achievement progress records crate opens, modes, and crafted pieces idempotently', () => {
  let state = normalizeAchievementState(null);
  state = recordAchievementBoxOpen(recordAchievementBoxOpen(state));
  state = recordAchievementMode(recordAchievementMode(state, 'blitz'), 'blitz');
  state = recordCraftedAchievementFigure(recordCraftedAchievementFigure(state, 'alibaba'), 'alibaba');
  assert.equal(state.boxesOpened, 2);
  assert.deepEqual(state.modesPlayed, ['blitz']);
  assert.deepEqual(state.crafted, ['alibaba']);
});

test('unlock is one-shot and unknown ids are ignored', () => {
  const first = unlockAchievement(normalizeAchievementState(null), 'hello');
  const second = unlockAchievement(first.state, 'hello');
  const invalid = unlockAchievement(second.state, 'not-an-achievement');
  assert.equal(first.newlyUnlocked, true);
  assert.equal(second.newlyUnlocked, false);
  assert.equal(invalid.newlyUnlocked, false);
  assert.deepEqual(invalid.state.unlocked, ['hello']);
});

test('milestones unlock crate, collection, crafting, mastery, bosses, and mode progress', () => {
  let state = normalizeAchievementState(null);
  for (let i = 0; i < 50; i++) state = recordAchievementBoxOpen(state);
  for (const mode of ['blitz', 'blind', 'strategy', 'duck']) state = recordAchievementMode(state, mode);
  state = recordCraftedAchievementFigure(state, 'craftA');
  const unlocked = achievementMilestones(state, {
    figureCount: 30,
    figureTotal: 30,
    craftable: ['craftA', 'craftB'],
    craftOwned: ['craftB'],
    beaten: ['martin', 'mittens', 'gotham', 'hikaru', 'magnus', 'deepblue', 'engine32'],
    hasMastery: true,
  });
  assert.deepEqual(new Set(unlocked), new Set([
    'boxes10', 'boxes50', 'collect20', 'collect30', 'collectAll', 'craftAll', 'mastery',
    'beatMartin', 'beatMittens', 'beatGotham', 'beatHikaru', 'beatMagnus', 'beatDeepBlue', 'beatEngine32', 'allModes',
  ]));
});

test('saved achievement state is sanitized before use', () => {
  const clean = normalizeAchievementState({
    unlocked: ['hello', 'hello', 'fake'], boxesOpened: -1,
    modesPlayed: ['duck', 'unknown'], crafted: ['rook', 42],
  });
  assert.deepEqual(clean, { unlocked: ['hello'], boxesOpened: 0, modesPlayed: ['duck'], crafted: ['rook'] });
});
