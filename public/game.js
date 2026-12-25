import {
  W,
  H,
  COLS,
  ROWS,
  BX,
  BY,
  BW,
  BH,
  CELL,
  MAX_MANA,
  TYPES,
  cellAt,
  inDeploymentZone,
  placementBlocked,
  MASTER,
  LEADERS,
  LEADER_RARITY,
  RARITY_WEIGHTS,
  isLeader,
  MODES,
  GRADES,
  GRADE_ORDER,
  ALL,
  START,
  DECK_MAX,
  DECK_MIN,
  BOX_COST,
  TOKENS_MIN,
  TOKENS_MAX,
  LOSS_TOK_MIN,
  LOSS_TOK_MAX,
  ELO_START,
  pickOf,
  cardConfig,
  masterCardPrice,
  masteryCardsNeeded,
  payout,
} from './rules.js';
import { SFX, SETTINGS, saveSettings, shoutBrilliant } from './audio.js';
import { Battle } from './battle.js';
import { BattleView } from './view.js';
import { SoloEffects, CHALLENGERS } from './solo.js';
import { modeScene, drawCrate, prepareArt } from './art.js';
import { makeButton } from './buttons.js';
import { clearStarterMasteryForCraft, findCraftRecipe } from './crafting.js';
import { addSnow } from './snow.js';
import { rollGift } from './newyear.js';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_MODES,
  PAWN_VARIANTS,
  achievementMilestones,
  normalizeAchievementState,
  recordAchievementBoxOpen,
  recordAchievementMode,
  recordCraftedAchievementFigure,
  unlockAchievement,
} from './achievements.js';
import { DECK_PRESET_COUNT, normalizeDeckPresets } from './deck-presets.js';
import { canStartTestMatch, toggleTestDeckPiece, toggleTestMastery } from './test-range.js';
import { normalizeLeaderInventory, equippedLeader, rollLeaderReward, leaderCollectionCounts, leaderPurchasePrice, purchaseLeader } from './leaders.js';
import { Online, denied } from './online.js';
import { GamePushOnline } from './gamepush-online.js';
import { searchPanel, matchPanel, multiplayerModePanel } from './online-ui.js';
import {
  createClan,
  getClanIdentity,
  getClanOverview,
  joinClan,
  leaveClan,
  renameClanMember,
  recordClanBattle,
  setClanPlayerName,
} from './clans.js';
import { magicText } from './typography.js';
import { translateText } from './i18n.js';
import { formatTempo, reconcileTempo, tempoFillHeight } from './tempo.js';
import {
  authorizeYandexPlayer,
  buyYandexProduct,
  enableYandexCloudSave,
  flushYandexCloudSave,
  getYandexEloLeaderboard,
  initYandexMultiplayerSessions,
  commitYandexMultiplayerEvent,
  pushYandexMultiplayerSession,
  readYandexSessionTimeline,
  isYandexCloudSaveEnabled,
  ownsYandexProduct,
  setYandexGameplay,
  showYandexRewardedVideo,
  submitYandexElo,
  YANDEX_ELO_LEADERBOARD,
  yandexLoadingReady,
} from './yandex.js';
import {
  AD_COOLDOWN_MS,
  AD_CRYSTAL_REWARD,
  PASS_MAX_LEVEL,
  PASS_REWARDS,
  PASS_XP_PER_LEVEL,
  PASS_CRYSTAL_COST,
  PASS_QUESTS,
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
} from './economy.js';

// Short vibration where the platform supports it (Android); a no-op elsewhere.
const haptic = (ms) => {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(ms);
  } catch {}
};
const softSeen = {};
function softErr(e) {
  const k = String(e && e.message);
  if (softSeen[k]) return;
  softSeen[k] = 1;
  try {
    console.error(e);
    const d = document.getElementById('error');
    d.style.display = 'block';
    d.textContent +=
      'ERROR: ' +
      k +
      '\n' +
      String((e && e.stack) || '')
        .split('\n')
        .slice(0, 7)
        .join('\n') +
      '\n';
  } catch (_) {}
}
let PAUSED = false;
const MASTER_KEY = 'cr_mastery_v50';
let mastery = (() => {
  try {
    const d = JSON.parse(localStorage.getItem(MASTER_KEY));
    if (d && typeof d === 'object') {
      const dn = Array.isArray(d.done) ? d.done : [];
      return { dups: d.dups || {}, done: new Set(dn), use: new Set(Array.isArray(d.use) ? d.use : dn) };
    }
  } catch (e) {}
  return { dups: {}, done: new Set(), use: new Set() };
})();
function saveMastery() {
  try {
    localStorage.setItem(
      MASTER_KEY,
      JSON.stringify({ dups: mastery.dups, done: [...mastery.done], use: [...mastery.use] }),
    );
  } catch (e) {}
}
const masterOwned = (t) => mastery.done.has(t) && !!MASTER[t];
const isMaster = (t) => masterOwned(t) && mastery.use.has(t);
const cfgFor = (type, side) => cardConfig(type, side === 'white' && isMaster(type));
const RECIPES = [
  { res: 'sergeant', a: 'stonegen', b: 'soldier' },
  { res: 'damka', a: 'checker', b: 'lady' },
  { res: 'angel', a: 'pawn', b: 'jumppot' },
  { res: 'jumper', a: 'knight', b: 'jumppot' },
  { res: 'mage', a: 'bishop', b: 'freeze' },
  { res: 'samurai', a: 'soldier', b: 'pawn' },
  { res: 'buffalo', a: 'knight', b: 'camel' },
  { res: 'amazon', a: 'queen', b: 'knight' },
  { res: 'dknight', a: 'knight', b: 'knight' },
  { res: 'chancellor', a: 'queen', b: 'knight' },
  { res: 'archbishop', a: 'bishop', b: 'peasant' },
  { res: 'alfil', a: 'rook', b: 'camel' },
  { res: 'grasshopper', a: 'jumper', b: 'jumppot' },
  { res: 'dragonbishop', a: 'angel', b: 'fire' },
  { res: 'dabbaba', a: 'archer', b: 'stonegen' },
  { res: 'alibaba', a: 'wizard', b: 'queen' },
  { res: 'ferz', a: 'queen', b: 'soldier' },
  { res: 'weasel', a: 'archer', b: 'wizard' },
  { res: 'berolina', a: 'pawn', b: 'checker' },
  { res: 'torpedo', a: 'rook', b: 'fire' },
  { res: 'megaknight', a: 'knight', b: 'amazon' },
];
const craftCost = (res) => Math.round(2 + 1.2 * TYPES[res].cost);
function findRecipe(a, b) {
  // Shared pairs (queen+knight is both amazon and chancellor) must fall
  // through to the first result the player does not own yet, otherwise the
  // later craft-only recipe would stay unreachable behind the earlier one.
  return findCraftRecipe(RECIPES, a, b, owned);
}
const MODE_KEY = 'cr_mode_v43';
let selectedMode = (() => {
  try {
    const m = localStorage.getItem(MODE_KEY);
    if (m && MODES[m]) return m;
  } catch (e) {}
  return 'standard';
})();
function saveMode() {
  try {
    localStorage.setItem(MODE_KEY, selectedMode);
  } catch (e) {}
}
const FACTS = {
  pawn: 'Шахматная пехота. В настоящих шахматах пешка мечтает стать ферзём, у нас она мечтает хотя бы о рывке.',
  peasant: 'Крестьянин пришёл с палкой и надеждой. Надежда закончилась первой.',
  soldier: 'Идёт к крепости и не сворачивает. Говорят, карту ему вообще не показывали.',
  knight:
    'Единственная фигура, которой в шахматах разрешено «перепрыгивать». Здесь конь ещё и ходит в обход, как вежливый гость.',
  camel: 'Бегает без остановки. Спортзал не нужен, расписание уже плотное.',
  bishop:
    'В шахматах слон ходит по диагонали. Здесь он ещё и стреляет, поэтому диагонали — не единственное, чего стоит бояться.',
  rook: 'Ладья — «замок» по-английски. Замок на разгоне — это уже таран.',
  reserve: 'Десантники прыгают без инструктора. Парашют входит в стоимость, возврата нет.',
  queen: 'Самая сильная фигура на доске. Без неё партия идёт, но весело — не очень.',
  lady: 'Ферзь, которого постирали при слишком высокой температуре. Села ровно в 10 раз.',
  stonegen: 'Щит такой большой, что за ним помещается даже скромность.',
  wizard: 'Колдун уверен, что это магия. На самом деле очень точная артиллерия.',
  clone: 'Голова не того цвета? Никто не заметит. Пока не достанет кинжал.',
  archer: 'Лучник работает на высоте и теряет здоровье при каждом выстреле. Вредная профессия.',
  wall: 'Стена никого не бьёт, зато умеет бесить. Всегда в тренде среди пешек-пешеходов.',
  jumper: 'Конь, который прыгает. Остальные кони завидуют, но признаваться не хотят.',
  checker: 'Шашка зашла в шахматы «на минутку», потому что слышала, что здесь тоже берут по диагонали.',
  freeze: 'Идеально подходит для жаркого лета и затянувшихся партий.',
  jumppot: 'Побочный эффект: все фигуры внезапно вспоминают, что у них есть ноги.',
  damka: 'Шашка, которая дошла до конца доски. В шашках это называется «повышение».',
  angel: 'Пешка, которой наконец повезло с крыльями. И с нимбом. И с отпуском.',
  sergeant: 'Щит спереди, копьё сбоку и громкий голос — классическое начальство.',
  mage: 'Заморозил — и пошёл пить чай. Холодная голова в шахматах главное.',
  samurai: 'Идёт вперёд, пока не пересечёт середину. Потом вспоминает, что он вообще-то свободный человек.',
  buffalo: 'Стрелять и бодаться одновременно: многозадачность, которой не хватает многим офисным сотрудникам.',
  fire: 'Нагревает всех поровну. Справедливо, но не всем приятно.',
  cannon: 'Тихо ползёт, громко стреляет. Если слышишь выстрел, значит, уже поздно.',
  tree: 'Дерево без листьев, зато с большой семьёй. Каждая ветка считает себя отдельной личностью.',
  amazon: 'Крюк в одной руке, сабли в другой, и ни одной свободной ладони на случай рукопожатия.',
  dknight: 'Конь на коне. Левый уверен, что ведёт правый, правый про это не в курсе.',
  chancellor: 'Канцлер выбирает темп переговоров: чем дольше говорит, тем чаще нажимает на спуск.',
  archbishop: 'Карабин для дальних споров, штык — для тех, кто подошёл слишком близко.',
  alfil: 'Хобот решает сразу две задачи: поливает поле и отодвигает оппонентов.',
  grasshopper: 'У кузнечика план простой: прыгнуть на одного, заметить следующего и не останавливаться.',
  dragonbishop: 'Слон наконец-то взлетел. Дымящийся след — побочный эффект новой мобильности.',
  dabbaba: 'Турель не ходит по клеткам. Она считает, что клеткам следует подходить к ней.',
  alibaba: 'Посох тяжёлый, а дорога к врагу короткая — особенно после телепортации.',
  ferz: 'Ферзь без меча, но с очень убедительным аргументом на расстоянии.',
  weasel: 'Визель уверен, что рикошет — это просто очень длинный способ попасть в цель.',
  berolina: 'Беролина умеет сделать шаг назад. Иногда именно это и есть ход вперёд.',
  torpedo: 'Если план не сработал, у торпеды всё равно есть запасной план: взорваться.',
};
const RECIPE_KEY = 'cr_recipes_v43';
let knownRecipes = (() => {
  try {
    const d = JSON.parse(localStorage.getItem(RECIPE_KEY));
    if (Array.isArray(d)) return new Set(d);
  } catch (e) {}
  return new Set();
})();
function saveRecipes() {
  try {
    localStorage.setItem(RECIPE_KEY, JSON.stringify([...knownRecipes]));
  } catch (e) {}
}
const SLOGANS = [
  'Шахматы, но все слегка не в себе',
  'Здесь даже пешки подают апелляции',
  'Король не виноват, он просто стоял',
  'Ходы оценивает судья, которому всё равно',
  'Ферзь просил передать, что он не опаздывает',
  'Играй так, будто у коня есть адвокат',
  'Внимание: фигуры могут обидеться',
  'Любые совпадения с шахматами случайны',
];
const RARITY_NAMES = ['Новичковая', 'Начинающая', 'Средняя', 'Продвинутая', 'Экспертная', 'Гроссмейстерская'];
const RARITY_COLORS = [0x9aa4b5, 0x7be39a, 0x5aa9ff, 0xb36cff, 0xff9f43, 0xffd166];
const RARITY_CSS = ['#9aa4b5', '#7be39a', '#5aa9ff', '#b36cff', '#ff9f43', '#ffd166'];
function weightedPick(pool) {
  pool = pool.filter((t) => !TYPES[t].craftOnly);
  const ws = pool.map((t) => RARITY_WEIGHTS[TYPES[t].rarity || 0] * (t === 'wall' ? 0.4 : 1));
  let tot = ws.reduce((s, x) => s + x, 0),
    r = Math.random() * tot;
  for (let i = 0; i < pool.length; i++) {
    r -= ws[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}
const DECK_KEY = 'cr_deck_v22',
  DECK_PRESETS_KEY = 'cr_deck_presets_v1',
  WINS_KEY = 'cr_wins_v22',
  ELO_KEY = 'cr_elo_v25';
function loadWins() {
  try {
    return parseInt(localStorage.getItem(WINS_KEY)) || 0;
  } catch (e) {
    return 0;
  }
}
function saveWins(n) {
  try {
    localStorage.setItem(WINS_KEY, String(n));
  } catch (e) {}
}
function loadElo() {
  try {
    const v = parseInt(localStorage.getItem(ELO_KEY));
    return isNaN(v) ? ELO_START : v;
  } catch (e) {
    return ELO_START;
  }
}
function saveElo(n) {
  try {
    localStorage.setItem(ELO_KEY, String(n));
  } catch (e) {}
}
let wins = loadWins();
let elo = loadElo();
const OWNED_KEY = 'cr_owned_v28',
  LEADERS_KEY = 'cr_owned_leaders_v1',
  EQUIPPED_LEADER_KEY = 'cr_equipped_leader_v1',
  TOK_KEY = 'cr_tokens_v28',
  CLAIM_KEY = 'cr_eloclaim_v28',
  CRYSTAL_KEY = 'cr_crystals_v1',
  PASS_KEY = 'cr_season_pass_v1',
  PREMIUM_PRODUCT_ID = 'slashmate_season_pass';
function loadCrystals() {
  try {
    const value = Number(localStorage.getItem(CRYSTAL_KEY));
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}
let crystals = loadCrystals();
function saveCrystals() {
  try {
    localStorage.setItem(CRYSTAL_KEY, String(crystals));
  } catch {}
}
function loadPass() {
  try {
    const data = JSON.parse(localStorage.getItem(PASS_KEY));
    if (data && typeof data === 'object') {
      return {
        xp: Math.max(0, Number(data.xp) || 0),
        premium: data.premium === true,
        claims: Array.isArray(data.claims) ? data.claims.filter((value) => typeof value === 'string') : [],
        adClaimAt: Math.max(0, Number(data.adClaimAt) || 0),
        quests: normalizePassQuests(data.quests),
      };
    }
  } catch {}
  return { xp: 0, premium: false, claims: [], adClaimAt: 0, quests: normalizePassQuests(null) };
}
let seasonPass = loadPass();
function savePass() {
  try {
    localStorage.setItem(PASS_KEY, JSON.stringify(seasonPass));
  } catch {}
}
function awardPassXp(amount) {
  const cap = PASS_MAX_LEVEL * PASS_XP_PER_LEVEL,
    awarded = Math.max(0, Math.min(amount, cap - seasonPass.xp));
  seasonPass.xp += awarded;
  savePass();
  return awarded;
}
function loadOwned() {
  try {
    const d = JSON.parse(localStorage.getItem(OWNED_KEY));
    if (Array.isArray(d)) {
      const f = new Set(d.filter((t) => ALL.includes(t)));
      START.forEach((t) => f.add(t));
      return f;
    }
  } catch (e) {}
  return new Set(START);
}
let owned = loadOwned();
function saveOwned() {
  try {
    localStorage.setItem(OWNED_KEY, JSON.stringify([...owned]));
  } catch (e) {}
}
function loadLeaderInventory() {
  try {
    return normalizeLeaderInventory(JSON.parse(localStorage.getItem(LEADERS_KEY)));
  } catch {
    return normalizeLeaderInventory(null);
  }
}
let ownedLeaders = loadLeaderInventory();
function saveLeaderInventory() {
  try {
    localStorage.setItem(LEADERS_KEY, JSON.stringify(ownedLeaders));
  } catch {}
}
function loadEquippedLeader() {
  try {
    return equippedLeader(localStorage.getItem(EQUIPPED_LEADER_KEY), ownedLeaders);
  } catch {
    return 'king';
  }
}
let equippedLeaderId = loadEquippedLeader();
function saveEquippedLeader() {
  try {
    localStorage.setItem(EQUIPPED_LEADER_KEY, equippedLeaderId);
  } catch {}
}
function loadTokens() {
  try {
    return parseInt(localStorage.getItem(TOK_KEY)) || 0;
  } catch (e) {
    return 0;
  }
}
let tokens = loadTokens();
function saveTokens() {
  try {
    localStorage.setItem(TOK_KEY, String(tokens));
  } catch (e) {}
}
let eloClaimed = (() => {
  try {
    const v = parseInt(localStorage.getItem(CLAIM_KEY));
    if (!isNaN(v)) return v;
  } catch (e) {}
  return Math.floor(elo / 100);
})();
function saveClaimed() {
  try {
    localStorage.setItem(CLAIM_KEY, String(eloClaimed));
  } catch (e) {}
}
saveClaimed();
function grantEloRewards() {
  const got = [];
  const ms = Math.floor(elo / 100);
  while (eloClaimed < ms) {
    eloClaimed++;
    const pool = ALL.filter((t) => !owned.has(t) && !TYPES[t].craftOnly);
    if (pool.length) {
      const t = weightedPick(pool);
      owned.add(t);
      got.push(t);
    } else {
      tokens += 5;
      got.push('tokens');
    }
  }
  saveOwned();
  saveClaimed();
  saveTokens();
  return got;
}
const AIR_KEY = 'cr_airoster_v42';
let aiExtras = (() => {
  try {
    const d = JSON.parse(localStorage.getItem(AIR_KEY));
    if (Array.isArray(d)) return d.filter((t) => ALL.includes(t) && !START.includes(t));
  } catch (e) {}
  return [];
})();
function saveAIRoster() {
  try {
    localStorage.setItem(AIR_KEY, JSON.stringify(aiExtras));
  } catch (e) {}
}
function updateAIRoster(playerWon) {
  if (playerWon) {
    if (Math.random() < 0.5) {
      const pool = ALL.filter((t) => !START.includes(t) && !aiExtras.includes(t));
      if (pool.length) {
        const t = Phaser.Utils.Array.GetRandom(pool);
        aiExtras.push(t);
        saveAIRoster();
        return { added: t };
      }
    }
    return null;
  }
  if (aiExtras.length) {
    const t = aiExtras.pop();
    saveAIRoster();
    return { removed: t };
  }
  return null;
}
const isUnlocked = (t) => owned.has(t);
function loadDeck() {
  try {
    const d = JSON.parse(localStorage.getItem(DECK_KEY));
    if (Array.isArray(d)) return ALL.filter((t) => d.includes(t) && isUnlocked(t)).slice(0, DECK_MAX);
  } catch (e) {}
  return START.slice();
}
let deckPresetState = (() => {
  let stored = null;
  try {
    stored = JSON.parse(localStorage.getItem(DECK_PRESETS_KEY));
  } catch (e) {}
  return normalizeDeckPresets(stored, loadDeck(), owned, START, DECK_MIN, DECK_MAX);
})();
let activeDeckIndex = deckPresetState.active,
  deckSlots = deckPresetState.decks,
  playerDeck = deckSlots[activeDeckIndex].slice();
function saveDeckPresets() {
  try {
    localStorage.setItem(DECK_PRESETS_KEY, JSON.stringify({ active: activeDeckIndex, decks: deckSlots }));
  } catch (e) {}
}
function saveDeck(d) {
  playerDeck = d.slice();
  deckSlots[activeDeckIndex] = playerDeck.slice();
  try {
    localStorage.setItem(DECK_KEY, JSON.stringify(playerDeck));
  } catch (e) {}
  saveDeckPresets();
}
function selectDeckPreset(index) {
  if (!Number.isInteger(index) || index < 0 || index >= DECK_PRESET_COUNT) return false;
  activeDeckIndex = index;
  playerDeck = deckSlots[index].slice();
  saveDeck(playerDeck);
  return true;
}
const CHEAT_KEY = 'cr_cheat_bak';
let cheatOn = (() => {
  try {
    return !!localStorage.getItem(CHEAT_KEY);
  } catch (e) {
    return false;
  }
})();
function toggleCheat() {
  try {
    if (!cheatOn) {
      localStorage.setItem(
        CHEAT_KEY,
        JSON.stringify({
          owned: [...owned],
          dups: mastery.dups,
          done: [...mastery.done],
          use: [...mastery.use],
          rec: [...knownRecipes],
        }),
      );
      ALL.forEach((t) => owned.add(t));
      saveOwned();
      Object.keys(MASTER).forEach((t) => {
        mastery.done.add(t);
        mastery.use.add(t);
      });
      saveMastery();
      RECIPES.forEach((r, i) => knownRecipes.add(i));
      saveRecipes();
      cheatOn = true;
      return true;
    }
    const bak = JSON.parse(localStorage.getItem(CHEAT_KEY) || '{}');
    owned = new Set(bak.owned || START);
    saveOwned();
    mastery.dups = bak.dups || {};
    mastery.done = new Set(bak.done || []);
    mastery.use = new Set(bak.use || []);
    saveMastery();
    knownRecipes = new Set(bak.rec || []);
    saveRecipes();
    deckPresetState = normalizeDeckPresets({ active: activeDeckIndex, decks: deckSlots }, playerDeck, owned, START, DECK_MIN, DECK_MAX);
    activeDeckIndex = deckPresetState.active;
    deckSlots = deckPresetState.decks;
    playerDeck = deckSlots[activeDeckIndex].slice();
    saveDeck(playerDeck);
    localStorage.removeItem(CHEAT_KEY);
    cheatOn = false;
    return false;
  } catch (e) {
    softErr(e);
    return cheatOn;
  }
}
window.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey && e.shiftKey && e.altKey && e.code === 'KeyK')) return;
  e.preventDefault();
  if (game.scene.getScenes(true).some((s) => s.net)) return;
  const on = toggleCheat();
  try {
    const s = game.scene.getScenes(true)[0];
    if (!s) return;
    if (s.modal && s.closeModal) s.closeModal();
    if (s.show && s.tab) s.show(s.tab);
    const t = s.add
      .text(
        W / 2,
        H - 46,
        on ? '★ Секретный режим включён: всё открыто' : 'Секретный режим выключен: всё как было',
        {
          fontFamily: 'Georgia, serif',
          fontSize: '26px',
          color: '#e0a8ff',
          stroke: '#000',
          strokeThickness: 5,
          backgroundColor: '#000000aa',
          padding: { x: 14, y: 8 },
        },
      )
      .setOrigin(0.5)
      .setDepth(500);
    s.tweens.add({ targets: t, alpha: 0, delay: 2000, duration: 600, onComplete: () => t.destroy() });
    SFX.play(on ? 'reveal' : 'click');
  } catch (err) {
    softErr(err);
  }
});
const spriteOf = (t) => TYPES[t].sprite || t;
function buildAIDeck(noExtras) {
  const pool = START.concat(noExtras ? [] : aiExtras);
  const deck = [];
  while (deck.length < 6 && pool.length) {
    let tot = 0;
    const ws = pool.map((t) => {
      const w = START.includes(t) ? 10 : 4;
      tot += w;
      return w;
    });
    let r = Math.random() * tot,
      i = 0;
    for (; i < pool.length; i++) {
      r -= ws[i];
      if (r <= 0) break;
    }
    i = Math.min(i, pool.length - 1);
    deck.push(pool[i]);
    pool.splice(i, 1);
  }
  return deck;
}
function parseYandexOpponent(opponent) {
  const payloads = readYandexSessionTimeline(opponent),
    start = payloads.find((payload) => payload.kind === 'start' && payload.version === 1);
  if (!start) return null;
  const deck = [...new Set(Array.isArray(start.deck) ? start.deck.filter((type) => ALL.includes(type)) : [])];
  if (deck.length < DECK_MIN || deck.length > DECK_MAX) return null;
  const mode = MODES[start.mode] ? start.mode : 'standard',
    cols = mode === 'strategy' ? COLS * 2 : COLS,
    rows = mode === 'strategy' ? ROWS * 2 : ROWS;
  const hand = Array.isArray(start.hand) && start.hand.length === 3 && start.hand.every((type) => type === null || deck.includes(type))
    ? start.hand.slice()
    : null;
  if (!hand) return null;
  const masters = [...new Set(Array.isArray(start.masters) ? start.masters.filter((type) => deck.includes(type) && MASTER[type]) : [])];
  const leader = LEADERS.includes(start.leader) ? start.leader : 'king';
  const actions = payloads
    .filter((payload) => payload.kind === 'play' && payload.version === 1 && Number.isFinite(payload.at) &&
      Number.isInteger(payload.c) && payload.c >= 0 && payload.c < cols &&
      Number.isInteger(payload.r) && payload.r >= 0 && payload.r < rows && deck.includes(payload.card) &&
      Array.isArray(payload.handBefore) && payload.handBefore.length === 3 && payload.handBefore.includes(payload.card) &&
      Array.isArray(payload.handAfter) && payload.handAfter.length === 3 && payload.handAfter.every((type) => type === null || deck.includes(type)) &&
      Number.isFinite(payload.manaBefore) && Number.isFinite(payload.manaAfter) &&
      Number.isInteger(payload.revBefore) && Number.isInteger(payload.revAfter))
    .sort((a, b) => a.at - b.at);
  return { deck, hand, masters, leader, mode, actions };
}
function fitIcon(img, box) {
  const w = img.frame.width,
    h = img.frame.height,
    sc = box / Math.max(w, h);
  img.setDisplaySize(w * sc, h * sc);
}
function addMute(s, x, y, hitPad) {
  const b = makeButton(s, x, y, 150, 40, SFX.isMuted() ? 'Звук: выкл' : 'Звук: вкл', () => {}, {
    size: '18px',
    fill: 0x2a3144,
    stroke: 0x59637a,
    hitPad,
  });
  b.box.removeAllListeners('pointerdown');
  b.box.on('pointerdown', () => {
    SFX.setMuted(!SFX.isMuted());
    b.txt.setText(SFX.isMuted() ? 'Звук: выкл' : 'Звук: вкл');
    SFX.play('click');
  });
  b.box.setDepth(80);
  b.txt.setDepth(81);
  return b;
}
function addSettings(s, x, y, hitPad) {
  const b = makeButton(s, x, y, 150, 40, 'Настройки', () => openSettings(s), {
    size: '18px',
    fill: 0x2a3144,
    stroke: 0x59637a,
    hitPad,
  });
  b.box.setDepth(80);
  b.txt.setDepth(81);
  return b;
}
function refreshLocalizedText() {
  const visit = (object) => {
    if (!object) return;
    if (object instanceof Phaser.GameObjects.Text && Object.hasOwn(object, '__localeSource'))
      object.setText(object.__localeSource);
    if (Array.isArray(object.list)) object.list.forEach(visit);
  };
  for (const scene of game.scene.scenes) visit(scene.children);
}
function openSettings(s) {
  if (s._settingsOpen) return;
  s._settingsOpen = true;
  PAUSED = true;
  const L = [];
  const reg = (o, d) => {
    o.setDepth(d);
    L.push(o);
    return o;
  };
  reg(s.add.rectangle(W / 2, H / 2, 8000, 6000, 0x000000, 0.75).setInteractive(), 200);
  reg(s.add.rectangle(W / 2, H / 2, 680, 560, 0x1b2232).setStrokeStyle(4, 0x8fd3ff), 201);
  reg(
    s.add
      .text(W / 2, H / 2 - 235, 'Настройки', {
        fontFamily: 'Georgia, serif',
        fontSize: '40px',
        color: '#f0d9b5',
        stroke: '#241a10',
        strokeThickness: 7,
      })
      .setOrigin(0.5),
    202,
  );
  const btn = (x, y, w, h, label, cb, o) => {
    const b = makeButton(s, x, y, w, h, label, cb, o);
    reg(b.box, 203);
    reg(b.txt, 204);
    return b;
  };
  const lab = (y, t) =>
    reg(s.add.text(W / 2 - 300, y, t, { fontSize: '22px', color: '#e8ecf3' }).setOrigin(0, 0.5), 202);
  let y = H / 2 - 160;
  lab(y, 'Звук');
  const bs = btn(
    W / 2 + 190,
    y,
    170,
    44,
    SFX.isMuted() ? 'Выключен' : 'Включён',
    () => {
      SFX.setMuted(!SFX.isMuted());
      bs.txt.setText(SFX.isMuted() ? 'Выключен' : 'Включён');
    },
    { size: '20px' },
  );
  y += 64;
  lab(y, 'Язык');
  const language = btn(
    W / 2 + 190,
    y,
    170,
    44,
    SETTINGS.language === 'en' ? 'English' : 'Русский',
    () => {
      SETTINGS.language = SETTINGS.language === 'en' ? 'ru' : 'en';
      saveSettings();
      refreshLocalizedText();
      language.txt.setText(SETTINGS.language === 'en' ? 'English' : 'Русский');
    },
    { size: '20px' },
  );
  y += 64;
  lab(y, 'Громкость');
  const vt = reg(
    s.add
      .text(W / 2 + 190, y, Math.round(SETTINGS.vol * 100) + '%', {
        fontFamily: 'Georgia, serif',
        fontSize: '26px',
        color: '#ffd166',
      })
      .setOrigin(0.5),
    202,
  );
  const setVol = (d) => {
    SETTINGS.vol = Phaser.Math.Clamp(Math.round((SETTINGS.vol + d) * 10) / 10, 0, 1);
    vt.setText(Math.round(SETTINGS.vol * 100) + '%');
    SFX.setVol(SETTINGS.vol);
    saveSettings();
    SFX.play('click');
  };
  btn(W / 2 + 110, y, 48, 44, '-', () => setVol(-0.2), { size: '28px' });
  btn(W / 2 + 270, y, 48, 44, '+', () => setVol(0.2), { size: '28px' });
  const tog = (yy, key, label) => {
    lab(yy, label);
    const b = btn(
      W / 2 + 190,
      yy,
      170,
      44,
      SETTINGS[key] ? 'Вкл' : 'Выкл',
      () => {
        SETTINGS[key] = !SETTINGS[key];
        b.txt.setText(SETTINGS[key] ? 'Вкл' : 'Выкл');
        saveSettings();
      },
      { size: '20px' },
    );
  };
  y += 64;
  tog(y, 'dmg', 'Цифры урона');
  y += 64;
  tog(y, 'shake', 'Тряска экрана');
  if (s.net) {
    y += 64;
    lab(y, 'Сетевой матч продолжается без паузы.');
  } else {
    y += 64;
    lab(y, 'Сброс прогресса');
    let armed = false;
    const rb = btn(
      W / 2 + 190,
      y,
      170,
      44,
      'Сбросить',
      () => {
        if (!armed) {
          armed = true;
          rb.txt.setText('Точно?');
          return;
        }
        try {
          Object.keys(localStorage)
            .filter((k) => k.indexOf('cr_') === 0)
            .forEach((k) => localStorage.removeItem(k));
        } catch (e) {}
        location.reload();
      },
      { size: '20px', fill: 0x7a2f3a, stroke: 0xff8a8a, hover: 0x964050 },
    );
  }
  s.closeSettings = () => {
    L.forEach((o) => o.destroy());
    s._settingsOpen = false;
    s.closeSettings = null;
    PAUSED = false;
  };
  btn(W / 2, H / 2 + 215, 260, 54, 'Закрыть', s.closeSettings, { fill: 0x2f6b45, stroke: 0x7be39a, size: '24px' });
}
function canFullscreen() {
  return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
}
function addFs(s, x, y, hitPad) {
  if (!canFullscreen()) return null;
  const b = makeButton(s, x, y, 150, 40, s.scale.isFullscreen ? 'Окно' : 'Во весь экран', () => {}, {
    size: '18px',
    fill: 0x2a3144,
    stroke: 0x59637a,
    hitPad,
  });
  b.box.removeAllListeners('pointerdown');
  b.box.on('pointerdown', () => {
    SFX.play('click');
    if (s.scale.isFullscreen) {
      s.scale.stopFullscreen();
      b.txt.setText('Во весь экран');
    } else {
      s.scale.startFullscreen();
      b.txt.setText('Окно');
      try {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      } catch (e) {}
    }
  });
  b.box.setDepth(80);
  b.txt.setDepth(81);
  return b;
}

const BEATEN_KEY = 'cr_beaten_v38';
let beaten = (() => {
  try {
    const d = JSON.parse(localStorage.getItem(BEATEN_KEY));
    if (Array.isArray(d)) return new Set(d);
  } catch (e) {}
  return new Set();
})();
function saveBeaten() {
  try {
    localStorage.setItem(BEATEN_KEY, JSON.stringify([...beaten]));
  } catch (e) {}
}
const ACHIEVEMENTS_KEY = 'cr_achievements_v1';
let achievementState = (() => {
  try {
    return normalizeAchievementState(JSON.parse(localStorage.getItem(ACHIEVEMENTS_KEY)));
  } catch {
    return normalizeAchievementState(null);
  }
})();
function saveAchievements() {
  try { localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(achievementState)); } catch {}
}
function updateAchievementButton(scene) {
  scene?.updateAchievementButton?.();
}
function queueAchievementToast(scene, id) {
  const achievement = ACHIEVEMENTS.find((item) => item.id === id);
  if (!scene?.add || !scene.tweens || !achievement) return;
  scene.achievementToastQueue ||= [];
  scene.achievementToastQueue.push(achievement);
  showNextAchievementToast(scene);
}
function showNextAchievementToast(scene) {
  if (scene.achievementToastActive || !scene.achievementToastQueue?.length) return;
  if (scene.sys?.isActive && !scene.sys.isActive()) {
    scene.achievementToastQueue.length = 0;
    return;
  }
  scene.achievementToastActive = true;
  const achievement = scene.achievementToastQueue.shift(),
    root = scene.add.container(W + 190, 165).setDepth(700),
    panel = scene.add.rectangle(0, 0, 340, 78, 0x141a28, 0.97).setStrokeStyle(3, achievement.color),
    iconBg = scene.add.circle(-145, 0, 26, achievement.color).setStrokeStyle(3, 0xffffff),
    icon = scene.add.text(-145, 0, achievement.icon, {
      fontFamily: 'system-ui, Georgia, serif', fontSize: '29px', color: '#ffffff',
      stroke: '#111722', strokeThickness: 3,
    }).setOrigin(0.5),
    label = scene.add.text(-106, -18, 'ДОСТИЖЕНИЕ ОТКРЫТО', {
      fontFamily: 'Georgia, serif', fontSize: '12px', color: '#c7ced9',
    }).setOrigin(0, 0.5),
    title = scene.add.text(-106, 9, achievement.title, {
      fontFamily: 'Georgia, serif', fontSize: '18px', color: '#fff4d5',
      stroke: '#080b11', strokeThickness: 3, wordWrap: { width: 220 },
    }).setOrigin(0, 0.5);
  root.add([panel, iconBg, icon, label, title]);
  scene.tweens.add({ targets: root, x: W - 170, alpha: 1, duration: 320, ease: 'Back.easeOut' });
  scene.time.delayedCall(2600, () => scene.tweens.add({
    targets: root, x: W + 190, alpha: 0, duration: 300,
    onComplete: () => {
      root.destroy();
      scene.achievementToastActive = false;
      showNextAchievementToast(scene);
    },
  }));
  SFX.play('reveal');
}
function awardAchievement(id, scene) {
  if (cheatOn) return false;
  const result = unlockAchievement(achievementState, id);
  if (!result.newlyUnlocked) return false;
  achievementState = result.state;
  saveAchievements();
  updateAchievementButton(scene);
  queueAchievementToast(scene, id);
  return true;
}
function syncAchievementMilestones(scene) {
  if (cheatOn) return;
  const collection = leaderCollectionCounts(owned, ownedLeaders),
    craftable = ALL.filter((type) => TYPES[type].craftOnly),
    craftOwned = craftable.filter((type) => owned.has(type));
  const ids = achievementMilestones(achievementState, {
    figureCount: collection.owned,
    figureTotal: collection.total,
    craftOwned,
    craftable,
    beaten: [...beaten],
    hasMastery: [...mastery.done].some((type) => Boolean(MASTER[type])),
  });
  ids.forEach((id) => awardAchievement(id, scene));
}
function recordAchievementBoxOpened(scene) {
  if (cheatOn) return;
  achievementState = recordAchievementBoxOpen(achievementState);
  saveAchievements();
  syncAchievementMilestones(scene);
}
function recordAchievementModePlayed(mode, scene) {
  if (cheatOn || !ACHIEVEMENT_MODES.includes(mode)) return;
  achievementState = recordAchievementMode(achievementState, mode);
  saveAchievements();
  syncAchievementMilestones(scene);
}
let selectedChallenger = null;

class Boot extends Phaser.Scene {
  constructor() {
    super('boot');
  }
  preload() {
    this.load.image('newsBanner', '/news-banner.jpg');
  }
  create() {
    prepareArt(this, CHALLENGERS);
    this.scene.start('lobby');
  }
}
function goScene(s, key, data = {}) {
  if (s._leaving) return;
  if (key === 'game' && data.testRange && !canStartTestMatch(data.testDeck, DECK_MIN, DECK_MAX)) return;
  if (key === 'game' && !data.net && !data.yandexMatch && !data.testRange && playerDeck.length < DECK_MIN) return;
  setYandexGameplay(key === 'game');
  PAUSED = false;
  s._leaving = true;
  const cam = s.cameras.main;
  cam.fadeOut(260, 10, 13, 24);
  cam.once('camerafadeoutcomplete', () => s.scene.start(key, data));
}
function animBg(s, warm, red) {
  s.add.rectangle(W / 2, H / 2, 8000, 6000, red ? 0x2a0c10 : warm ? 0x1a1712 : 0x141a28).setDepth(-100);
  if (red) {
    const ov = s.add.rectangle(W / 2, H / 2, 8000, 6000, 0xff2020, 0.07).setDepth(-70);
    s.tweens.add({ targets: ov, alpha: 0.2, duration: 1400, yoyo: true, repeat: -1 });
  }
  const ts = s.add
    .tileSprite(W / 2, H / 2, 4000, 3000, 'chk')
    .setDepth(-90)
    .setAlpha(warm ? 0.55 : 0.75);
  if (red) ts.setTint(0xff7a7a);
  else if (warm) ts.setTint(0xe0c090);
  s.bgTile = ts;
  const variants = ['pieces', 'orbs', 'stars', 'rain', 'aurora', 'embers', 'snow'];
  // New Year: heavy snow instead of a random backdrop variant.
  const vr = 'snow';
  if (vr !== 'pieces') {
    bgVariant(
      s,
      vr,
      red
        ? [0xff4a4a, 0xff8a5a, 0xffb08a]
        : warm
          ? [0xffc873, 0xe8a25a, 0xfff0c0]
          : [0x5aa9ff, 0x7be3ff, 0xb36cff],
    );
    return;
  }
  const keys = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'camel', 'soldier'];
  const drift = (im) => {
    const dist = im.y + 220;
    s.tweens.add({
      targets: im,
      y: -220,
      duration: dist * Phaser.Math.FloatBetween(22, 34),
      onComplete: () => {
        im.y = H + 220;
        drift(im);
      },
    });
  };
  for (let i = 0; i < 18; i++) {
    const side = Math.random() < 0.5 ? 'white' : 'black';
    const im = s.add
      .image(
        Phaser.Math.Between(-300, W + 300),
        Phaser.Math.Between(-100, H + 200),
        side + '_' + Phaser.Utils.Array.GetRandom(keys),
      )
      .setDepth(-80)
      .setAlpha(Phaser.Math.FloatBetween(0.07, 0.17));
    const sz = Phaser.Math.Between(60, 130);
    im.setDisplaySize(sz, sz);
    im.angle = Phaser.Math.Between(-20, 20);
    s.tweens.add({
      targets: im,
      angle: im.angle + Phaser.Math.Between(18, 34) * (Math.random() < 0.5 ? -1 : 1),
      duration: Phaser.Math.Between(3000, 6000),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    s.tweens.add({
      targets: im,
      x: im.x + Phaser.Math.Between(-60, 60),
      duration: Phaser.Math.Between(4000, 8000),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    drift(im);
  }
}
function bgVariant(s, v, pal) {
  const pk = () => Phaser.Utils.Array.GetRandom(pal),
    R = Phaser.Math.Between,
    F = Phaser.Math.FloatBetween;
  const loopY = (o, toY, resetY, dur) => {
    s.tweens.add({
      targets: o,
      y: toY,
      duration: dur,
      onComplete: () => {
        o.y = resetY;
        loopY(o, toY, resetY, F(dur * 0.85, dur * 1.15));
      },
    });
  };
  const sway = (o, amp, d0, d1) =>
    s.tweens.add({
      targets: o,
      x: o.x + R(-amp, amp),
      duration: R(d0, d1),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  if (v === 'orbs') {
    for (let i = 0; i < 20; i++) {
      const r = R(24, 80),
        o = s.add.circle(R(0, W), R(0, H + 200), r, pk(), F(0.05, 0.13)).setDepth(-80);
      loopY(o, -140, H + 160, R(14000, 26000));
      sway(o, 80, 3000, 6000);
    }
  } else if (v === 'stars') {
    for (let i = 0; i < 80; i++) {
      const o = s.add.circle(R(0, W), R(0, H), F(1, 3), 0xffffff, F(0.2, 0.7)).setDepth(-80);
      s.tweens.add({
        targets: o,
        alpha: F(0.05, 0.2),
        duration: R(700, 2200),
        yoyo: true,
        repeat: -1,
        delay: R(0, 1500),
      });
    }
    const shoot = () => {
      const x0 = R(100, W),
        y0 = R(-40, Math.floor(H * 0.5)),
        len = R(120, 220);
      const o = s.add.rectangle(x0, y0, len, 3, pk(), 0.8).setDepth(-79).setAngle(35).setOrigin(1, 0.5);
      s.tweens.add({
        targets: o,
        x: x0 + 360,
        y: y0 + 260,
        alpha: 0,
        duration: R(700, 1100),
        onComplete: () => o.destroy(),
      });
      s.time.delayedCall(R(2200, 5200), shoot);
    };
    s.time.delayedCall(1200, shoot);
  } else if (v === 'rain') {
    for (let i = 0; i < 42; i++) {
      const o = s.add.rectangle(R(0, W), R(-100, H), 3, R(30, 90), pk(), F(0.1, 0.25)).setDepth(-80);
      loopY(o, H + 120, -140, R(1800, 4200));
    }
  } else if (v === 'aurora') {
    for (let i = 0; i < 5; i++) {
      const o = s.add
        .ellipse(R(200, W - 200), R(80, H - 80), R(500, 900), R(70, 140), pk(), F(0.05, 0.1))
        .setDepth(-80);
      o.angle = R(-12, 12);
      s.tweens.add({
        targets: o,
        y: o.y + R(-120, 120),
        x: o.x + R(-150, 150),
        alpha: F(0.03, 0.12),
        angle: o.angle + R(-8, 8),
        duration: R(4000, 7000),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  } else if (v === 'embers') {
    for (let i = 0; i < 34; i++) {
      const o = s.add.circle(R(0, W), R(0, H + 100), R(2, 5), pk(), F(0.25, 0.6)).setDepth(-80);
      loopY(o, -60, H + 60, R(5000, 11000));
      sway(o, 60, 900, 2000);
    }
  } else {
    for (let i = 0; i < 110; i++) {
      const o = s.add.circle(R(0, W), R(-20, H), R(2, 5), 0xffffff, F(0.15, 0.5)).setDepth(-80);
      loopY(o, H + 30, -30, R(7000, 15000));
      sway(o, 50, 1500, 3200);
    }
  }
}

// Notch/rounded-corner insets in CSS px, read from the hidden #safe-probe so
// edge UI never lands under a phone cutout. Zero on desktop and on screens
// where the letterbox bars already clear the cutout.
const SAFE = (() => {
  try {
    const cs = getComputedStyle(document.getElementById('safe-probe'));
    const v = (name) => parseFloat(cs.getPropertyValue(name)) || 0;
    return { l: v('padding-left'), r: v('padding-right'), t: v('padding-top'), b: v('padding-bottom') };
  } catch {
    return { l: 0, r: 0, t: 0, b: 0 };
  }
})();
// Shared fit for the normal and strategy cameras: fit the design space inside
// the safe rect and centre on that rect, so side notches never clip the HUD.
function camFit(s) {
  const w = s.scale.width,
    h = s.scale.height,
    dpr = w / Math.max(1, window.innerWidth),
    sl = SAFE.l * dpr,
    sr = SAFE.r * dpr,
    st = SAFE.t * dpr,
    sb = SAFE.b * dpr;
  const zoom = Math.min((w - sl - sr) / W, (h - st - sb) / H) * (s.strategyZoom || 1);
  return {
    zoom,
    cx: W / 2 - (sl - sr) / (2 * zoom),
    cy: H / 2 + (s.mode === 'strategy' ? 85 : 0) - (st - sb) / (2 * zoom),
  };
}
function fitCam(s) {
  const cam = s.cameras.main;
  cam.fadeIn(350, 10, 13, 24);
  const apply = () => {
    const w = s.scale.width,
      h = s.scale.height,
      fit = camFit(s);
    cam.setSize(w, h);
    cam.setZoom(fit.zoom);
    cam.centerOn(fit.cx, fit.cy);
  };
  apply();
  s.scale.on('resize', apply);
  s.events.once('shutdown', () => s.scale.off('resize', apply));
}
class Lobby extends Phaser.Scene {
  constructor() {
    super('lobby');
  }
  init(d) {
    this.autoSearch = !!d?.again;
    this.net = null;
    this.search = null;
    this._leaving = false;
    this._settingsOpen = false;
    this.modal = null;
    this._lastTab = null;
    this.shopMode = 'box';
    this.passPage = 0;
    this.passMode = 'rewards';
    this.astralReveal = null;
    this.craftMsg = '';
    this.craftSel = [];
    this.scrollY = 0;
    this.maxScroll = 0;
    this.drag = null;
    this.moved = false;
    this.view = null;
    this.maskG = null;
    this.scrollC = null;
    this.thumb = null;
    this.tab = (d && d.tab) || 'play';
    this.focus = null;
    this.invMessage = '';
    this.reveal = null;
    this.busyBox = false;
    this.popReveal = false;
    this.masterMsg = '';
    this.yandexReady = false;
    this.yandexMatch = null;
    this.searchGeneration = 0;
    this.clanOverview = null;
    this.clanPanelGeneration = 0;
  }

  update(t, dt) {
    if (this.bgTile) {
      this.bgTile.tilePositionX += dt * 0.02;
      this.bgTile.tilePositionY += dt * 0.012;
    }
    if (!this.search || this._leaving) return;
    this.search.update();
    if (this.yandexReady) {
      SFX.play('reveal');
      const yandexMatch = this.yandexMatch;
      this.search.root.destroy();
      this.search = null;
      this.net = null;
      this.yandexReady = false;
      goScene(this, 'game', { yandexMatch });
    } else if (this.net?.info && this.net.status !== 'error') {
      SFX.play('reveal');
      goScene(this, 'game', { net: this.net });
    }
  }
  create() {
    fitCam(this);
    animBg(this, false);
    // Snow in front of every menu surface, dialogs included — not just the
    // backdrop: one dense layer over the UI plus slow, close-to-camera flakes.
    addSnow(this, { count: 75, depth: 900 });
    addSnow(this, { count: 22, depth: 901, size: 9, speed: 0.55, alpha: 0.7 });
    this.content = this.add.container(0, 0);
    this.buildNav();
    addMute(this, W - 90, 26, { top: 6, bottom: 2, x: 8 });
    addFs(this, W - 90, 74, { top: 2, bottom: 2, x: 8 });
    addSettings(this, W - 90, canFullscreen() ? 122 : 74, { top: 2, bottom: 4, x: 8 });
    this.input.on('pointerdown', (p) => {
      const scrollable = this.tab === 'inv' || this.tab === 'news' || this.tab === 'achievements' || (this.tab === 'shop' && this.shopMode === 'book');
      if (!scrollable || !this.view || p.worldY < this.view.y || p.worldY > this.view.y + this.view.h)
        return;
      this.drag = { y: p.worldY, s: this.scrollY };
      this.moved = false;
    });
    this.input.on('pointermove', (p) => {
      if (!this.drag || !p.isDown) return;
      const dy = p.worldY - this.drag.y;
      if (Math.abs(dy) > 10) this.moved = true;
      if (this.moved) this.setScroll(this.drag.s - dy);
    });
    this.input.on('pointerup', () => {
      this.drag = null;
      this.time.delayedCall(40, () => {
        this.moved = false;
      });
    });
    this.input.on('wheel', (p, go, dx, dy) => {
      const scrollable = this.tab === 'inv' || this.tab === 'news' || this.tab === 'achievements' || (this.tab === 'shop' && this.shopMode === 'book');
      if (scrollable && this.view) this.setScroll(this.scrollY + dy * 0.6);
    });
    this.show(this.tab);
    syncAchievementMilestones(this);
    const session = new Online();
    if (session.restore()) this.showSearch(session);
    else if (this.autoSearch) this.findGame();
  }
  openMultiplayerModes() {
    if (this.modeMenu || playerDeck.length < DECK_MIN) return;
    let menu;
    const close = () => {
      menu?.root.destroy();
      this.modeMenu = null;
    };
    menu = multiplayerModePanel(this, (format) => {
      close();
      this.findGame(false, format === 'duel' ? null : { format });
    }, close);
    this.modeMenu = menu;
  }
  findGame(useYandexSessions = false, queueOptions = null) {
    if (this.net || this._leaving || playerDeck.length < DECK_MIN) return;
    const isFourPlayer = queueOptions?.format === 'ffa4' || queueOptions?.format === 'teams4';
    const isYandexBuild = Boolean(window.YaGames || window.ysdk);
    const useGamePush = !isFourPlayer && !useYandexSessions && isYandexBuild &&
      (!window.SLASHMATE_WS_URL || Boolean(window.SLASHMATE_GAMEPUSH?.projectId));
    const session = useGamePush ? new GamePushOnline() : new Online(),
      generation = ++this.searchGeneration;
    session.gamePushMultiplayer = useGamePush;
    session.yandexSessions = useYandexSessions;
    session.clanBattle = queueOptions?.queue === 'clan';
    session.format = queueOptions?.format || 'duel';
    selectedChallenger = null;
    this.net = session;
    this.showSearch(session);
    if (cheatOn) {
      session.status = 'error';
      session.error = 'Отключите секретный режим для игры в сети.';
    } else if (useYandexSessions) {
      session.status = 'connecting';
      void initYandexMultiplayerSessions(elo).then((result) => {
        if (this._leaving || this.net !== session || this.searchGeneration !== generation) return;
        if (result.ok) {
          const opponent = result.opponents.map((candidate) => ({ candidate, parsed: parseYandexOpponent(candidate) }))
            .find((entry) => entry.parsed);
          if (opponent) {
            this.yandexMatch = { opponent: opponent.candidate };
            this.yandexReady = true;
            session.status = 'matched';
          } else {
            session.status = 'error';
            session.error = result.opponents.length
              ? 'Не удалось загрузить запись соперника. Попробуйте позже.'
              : 'Пока нет сохранённых партий соперников. Попробуйте позже.';
          }
        } else {
          session.status = 'error';
          session.error = 'Асинхронный мультиплеер Yandex Games сейчас недоступен.';
        }
      });
    } else session.search(playerDeck, playerDeck.filter(isMaster), selectedMode, queueOptions, equippedLeaderId);
  }
  showSearch(session) {
    this.net = session;
    this.search = searchPanel(this, session, selectedMode, () => {
      if (this._leaving) return;
      this.searchGeneration++;
      this.yandexReady = false;
      this.yandexMatch = null;
      session.cancel();
      this.search.root.destroy();
      this.search = null;
      this.net = null;
    });
  }
  setScroll(v) {
    this.scrollY = Phaser.Math.Clamp(v, 0, this.maxScroll);
    if (this.scrollC && this.scrollC.scene) this.scrollC.y = -this.scrollY;
    this.updateThumb();
  }
  updateThumb() {
    if (!this.thumb || !this.thumb.scene || !this.view) return;
    const v = this.view,
      th = Math.max(30, (v.h * v.h) / (v.h + this.maxScroll));
    this.thumb.setSize(6, th);
    this.thumb.y = v.y + (this.maxScroll ? ((v.h - th) * this.scrollY) / this.maxScroll : 0);
  }
  buildNav() {
    const y = H - 45;
    this.add.rectangle(W / 2, H - 90 + 500, 8000, 1000, 0x121722).setDepth(5);
    this.add.rectangle(W / 2, H - 90, 8000, 4, 0x3b4250).setDepth(5);
    this.nav = {};
    this.achievementButton = makeButton(this, 160, 34, 230, 44, '', () => {
      SFX.play('click');
      this.focus = null;
      this.show('achievements');
    }, { fill: 0x252d40, hover: 0x374365, stroke: 0xffd166, size: '17px' });
    this.achievementButton.box.setDepth(90);
    this.achievementButton.txt.setDepth(91);
    this.updateAchievementButton();
    const tabs = [
      ['inv', 'Инвентарь'],
      ['play', 'Играть'],
      ['clan', 'Кланы'],
      ['pass', 'Пропуск'],
      ['shop', 'Мастерская'],
      ['news', 'Новости'],
    ];
    tabs.forEach(([k, label], index) => {
      const x = (W * (index + 0.5)) / tabs.length,
        bg = this.add
        .rectangle(x, y, W / tabs.length - 8, 80, 0x1b2232)
        .setStrokeStyle(3, 0x2c3550)
        .setInteractive({ useHandCursor: true })
        .setDepth(6);
      let icon;
      if (k === 'inv') icon = this.add.image(x, y - 14, 'white_knight').setDisplaySize(46, 46);
      else if (k === 'play')
        icon = this.add
          .image(x, y - 14, 'w_sword_white')
          .setDisplaySize(18, 52)
          .setAngle(40);
      else {
        icon = this.add.graphics();
        if (k === 'clan') {
          const shield = [
            { x: x - 20, y: y - 31 }, { x: x + 20, y: y - 31 },
            { x: x + 17, y: y - 3 }, { x, y: y + 18 }, { x: x - 17, y: y - 3 },
          ];
          icon.fillStyle(0x496d9d, 1);
          icon.lineStyle(3, 0xc9e0ff, 1);
          icon.fillPoints(shield, true);
          icon.strokePoints(shield, true);
          icon.lineStyle(3, 0xffffff, 0.9);
          icon.lineBetween(x - 10, y - 8, x - 2, y + 1);
          icon.lineBetween(x - 2, y + 1, x + 12, y - 14);
        } else if (k === 'pass') {
          icon.fillStyle(0x8c68dd, 1);
          icon.lineStyle(3, 0xe7d8ff, 1);
          icon.fillPoints(
            [
              { x: x, y: y - 34 },
              { x: x + 8, y: y - 20 },
              { x: x + 24, y: y - 16 },
              { x: x + 12, y: y - 4 },
              { x: x + 15, y: y + 12 },
              { x: x, y: y + 4 },
              { x: x - 15, y: y + 12 },
              { x: x - 12, y: y - 4 },
              { x: x - 24, y: y - 16 },
              { x: x - 8, y: y - 20 },
            ],
            true,
          );
          icon.strokePoints(
            [
              { x: x, y: y - 34 },
              { x: x + 8, y: y - 20 },
              { x: x + 24, y: y - 16 },
              { x: x + 12, y: y - 4 },
              { x: x + 15, y: y + 12 },
              { x: x, y: y + 4 },
              { x: x - 15, y: y + 12 },
              { x: x - 12, y: y - 4 },
              { x: x - 24, y: y - 16 },
              { x: x - 8, y: y - 20 },
            ],
            true,
          );
        } else if (k === 'news') {
          icon.fillStyle(0xd2b06b, 1);
          icon.lineStyle(3, 0xf1dfb5, 1);
          icon.fillRoundedRect(x - 23, y - 33, 46, 38, 4);
          icon.strokeRoundedRect(x - 23, y - 33, 46, 38, 4);
          icon.fillStyle(0x48566b, 1);
          icon.fillRect(x - 16, y - 26, 12, 11);
          icon.lineStyle(3, 0x48566b, 1);
          icon.lineBetween(x + 1, y - 25, x + 16, y - 25);
          icon.lineBetween(x + 1, y - 18, x + 16, y - 18);
          icon.lineBetween(x - 16, y - 8, x + 16, y - 8);
          icon.lineBetween(x - 16, y - 1, x + 16, y - 1);
        } else drawCrate(icon, x, y - 14, 0.36);
      }
      icon.setDepth(7);
      const txt = this.add
        .text(x, y + 24, label, { fontFamily: 'Georgia, serif', fontSize: '24px', color: '#c7ced9' })
        .setOrigin(0.5)
        .setDepth(7);
      bg.on('pointerdown', () => {
        SFX.play('click');
        this.focus = null;
        if (k === 'shop') this.reveal = null;
        this.show(k);
      });
      this.nav[k] = { bg, icon, txt };
    });
  }
  updateAchievementButton() {
    if (!this.achievementButton?.txt?.scene) return;
    const unlocked = achievementState.unlocked.length;
    this.achievementButton.txt.setText(`🏆 Достижения ${unlocked}/${ACHIEVEMENTS.length}`);
    this.achievementButton.box.setFillStyle(this.tab === 'achievements' ? 0x3b3650 : 0x252d40);
  }
  buildAchievements() {
    const c = this.content,
      add = (object) => { c.add(object); return object; };
    add(magicText(this, W / 2, 40, 'Достижения', { fontSize: '42px' }).setOrigin(0.5));
    add(this.add.text(W / 2, 78, `${achievementState.unlocked.length} из ${ACHIEVEMENTS.length} открыто`, {
      fontFamily: 'Georgia, serif', fontSize: '18px', color: '#ffd166',
    }).setOrigin(0.5));
    const view = { x: 24, y: 112, w: W - 48, h: H - 224 };
    this.view = view;
    const list = this.add.container(0, 0);
    add(list);
    if (this.maskG?.scene) this.maskG.destroy();
    const mask = this.make.graphics({ x: 0, y: 0, add: false });
    mask.fillStyle(0xffffff).fillRect(view.x, view.y, view.w, view.h);
    this.maskG = mask;
    list.setMask(mask.createGeometryMask());
    const columns = 2, gap = 18, cardW = (view.w - gap) / columns, cardH = 74, step = 84;
    ACHIEVEMENTS.forEach((achievement, index) => {
      const col = index % columns, row = Math.floor(index / columns),
        x = view.x + cardW * col + cardW / 2 + gap * col,
        y = view.y + row * step + cardH / 2,
        unlocked = achievementState.unlocked.includes(achievement.id),
        bg = this.add.rectangle(x, y, cardW - 8, cardH, unlocked ? 0x263b39 : 0x1b2232, 0.98)
          .setStrokeStyle(2, unlocked ? achievement.color : 0x3b4250),
        iconBg = this.add.circle(x - cardW / 2 + 38, y, 25, unlocked ? achievement.color : 0x30394a)
          .setStrokeStyle(2, unlocked ? 0xfff1c6 : 0x697386),
        icon = this.add.text(x - cardW / 2 + 38, y, unlocked ? achievement.icon : '🔒', {
          fontFamily: 'system-ui, Georgia, serif', fontSize: '25px', color: '#ffffff',
        }).setOrigin(0.5),
        title = this.add.text(x - cardW / 2 + 76, y - 13, achievement.title, {
          fontFamily: 'Georgia, serif', fontSize: '18px', color: unlocked ? '#fff0c7' : '#d4d9e2',
          wordWrap: { width: cardW - 110 },
        }).setOrigin(0, 0.5),
        description = this.add.text(x - cardW / 2 + 76, y + 16, achievement.description, {
          fontFamily: 'Georgia, serif', fontSize: '13px', color: unlocked ? '#b9d7c8' : '#929aaa',
          wordWrap: { width: cardW - 110 },
        }).setOrigin(0, 0.5),
        status = this.add.text(x + cardW / 2 - 28, y, unlocked ? '✓' : '·', {
          fontSize: '20px', color: unlocked ? '#9be3b0' : '#687184',
        }).setOrigin(0.5);
      list.add([bg, iconBg, icon, title, description, status]);
    });
    this.scrollC = list;
    this.maxScroll = Math.max(0, Math.ceil(ACHIEVEMENTS.length / columns) * step - view.h + 12);
    this.scrollY = Phaser.Math.Clamp(this.scrollY || 0, 0, this.maxScroll);
    list.y = -this.scrollY;
    this.thumb = null;
    if (this.maxScroll > 0) {
      add(this.add.rectangle(W - 11, view.y + view.h / 2, 6, view.h, 0x2a3144));
      this.thumb = add(this.add.rectangle(W - 11, view.y, 6, 40, 0x8fd3ff).setOrigin(0.5, 0));
      this.updateThumb();
    }
  }
  show(tab) {
    if ((tab === 'news' || tab === 'achievements') && this.tab !== tab) this.scrollY = 0;
    this.tab = tab;
    if (tab !== 'inv') this.view = null;
    const changed = this._lastTab !== tab;
    this._lastTab = tab;
    try {
      this.tweens.killTweensOf(this.content.list.slice());
      this.tweens.killTweensOf(this.content);
    } catch (e) {}
    this.crate = null;
    this.content.removeAll(true);
    Object.keys(this.nav).forEach((k) => {
      const n = this.nav[k],
        on = k === tab;
      n.bg.setFillStyle(on ? 0x34436b : 0x1b2232);
      n.bg.setStrokeStyle(3, on ? 0xffd166 : 0x2c3550);
      n.txt.setColor(on ? '#ffd166' : '#c7ced9');
      n.icon.setAlpha(on ? 1 : 0.6);
    });
    if (tab === 'play') this.buildPlay();
    else if (tab === 'clan') this.buildClans();
    else if (tab === 'shop') this.buildShop();
    else if (tab === 'pass') this.buildPass();
    else if (tab === 'news') this.buildNews();
    else if (tab === 'achievements') this.buildAchievements();
    else this.buildInv();
    this.updateAchievementButton();
    if (tab === 'achievements') awardAchievement('hello', this);
    if (changed) {
      this.content.setAlpha(0);
      this.content.y = 22;
      this.tweens.add({ targets: this.content, alpha: 1, y: 0, duration: 300, ease: 'Quad.easeOut' });
    } else {
      this.content.setAlpha(1);
      this.content.y = 0;
    }
  }
  badge(x, y, cost, r = 17) {
    const b = this.add.circle(x, y, r, 0x9b3fd0).setStrokeStyle(3, 0xffffff);
    const t = this.add
      .text(x, y, String(cost), {
        fontFamily: 'Georgia, serif',
        fontSize: Math.round(r * 1.15) + 'px',
        color: '#ffffff',
        stroke: '#3a1250',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.content.add([b, t]);
  }
  lock(x, y, s = 1) {
    const g = this.add.graphics();
    g.fillStyle(0xd7dce8, 1);
    g.fillRoundedRect(x - 17 * s, y - 4 * s, 34 * s, 28 * s, 6 * s);
    g.lineStyle(6 * s, 0xd7dce8, 1);
    g.beginPath();
    g.arc(x, y - 4 * s, 11 * s, Math.PI, 0, false);
    g.strokePath();
    g.fillStyle(0x1a2133, 1);
    g.fillCircle(x, y + 10 * s, 4 * s);
    this.content.add(g);
  }
  leaderCard(x, y, w, h, type, o = {}) {
    const container = this.content,
      selected = type === equippedLeaderId,
      ownedLeader = ownedLeaders.includes(type),
      locked = o.locked ?? !ownedLeader,
      rarity = LEADER_RARITY[type] ?? 0,
      bg = this.add.rectangle(x, y, w, h, locked ? 0x1b2030 : 0x2b3040)
        .setStrokeStyle(selected ? 5 : 3, selected ? 0xffd166 : rarity === 5 ? 0xffd166 : 0x59637a),
      icon = this.add.image(x, y - h * (o.collection ? 0.12 : 0.09), 'white_' + type).setAlpha(locked ? 0.2 : 1),
      title = this.add.text(x, y + h * (o.collection ? 0.34 : 0.35), TYPES[type].name, {
        fontFamily: 'Georgia, serif', fontSize: Math.max(11, Math.min(21, Math.floor(w * 0.11))) + 'px',
        color: locked ? '#6b7385' : '#f4f7fb',
      }).setOrigin(0.5);
    fitIcon(icon, Math.min(w * 0.5, h * (o.collection ? 0.48 : 0.55)));
    container.add([bg, icon, title]);
    if (o.collection) {
      container.add(this.add.rectangle(x, y - h / 2 + 3, w - 6, 6, RARITY_COLORS[rarity]).setAlpha(locked ? 0.5 : 1));
      if (locked) {
        this.lock(x, y - h * 0.08, w / 170);
        const price = leaderPurchasePrice(type);
        if (price !== null) {
          container.add(this.add.circle(x - w / 2 + 19, y - h / 2 + 24, 15, 0x9b3fd0).setStrokeStyle(2, 0xffffff));
          container.add(this.add.text(x - w / 2 + 19, y - h / 2 + 24, String(price), {
            fontFamily: 'Georgia, serif', fontSize: '12px', color: '#ffffff',
            stroke: '#3a1250', strokeThickness: 2,
          }).setOrigin(0.5));
        }
      }
    }
    if (o.plain) bg.disableInteractive();
    return bg;
  }
  card(x, y, w, h, type, o = {}) {
    const c = this.content,
      unlocked = isUnlocked(type),
      inDeck = playerDeck.includes(type);
    const mst = masterOwned(type);
    const stroke = o.focus ? 0xffd166 : inDeck && !o.plain ? 0x7be39a : 0x59637a;
    const bg = this.add
      .rectangle(x, y, w, h, unlocked ? 0x2f3a55 : 0x1b2030)
      .setStrokeStyle(o.focus ? 6 : mst ? 7 : 4, stroke)
      .setInteractive({ useHandCursor: true });
    const isz = Math.min(w * 0.62, h * 0.62);
    const icon = this.add.image(x, y - h * 0.06, 'white_' + spriteOf(type)).setAlpha(unlocked ? 1 : 0.18);
    fitIcon(icon, isz);
    const name = this.add
      .text(x, y + h / 2 - 16, TYPES[type].name, {
        fontFamily: 'Georgia, serif',
        fontSize:
          Math.max(11, Math.min(Math.round(w * 0.13), Math.floor((w * 1.6) / TYPES[type].name.length))) + 'px',
        color: unlocked ? '#f4f7fb' : '#6b7385',
      })
      .setOrigin(0.5);
    c.add([bg, icon, name]);
    if (mst) {
      c.add(
        this.add
          .text(x - w / 2 + 6, y + h / 2 - 4, isMaster(type) ? '★' : '☆', {
            fontSize: Math.max(12, Math.round(w * 0.12)) + 'px',
            color: '#e0a8ff',
            stroke: '#2a0f45',
            strokeThickness: 3,
          })
          .setOrigin(0, 1),
      );
    }
    c.add(
      this.add
        .rectangle(x, y - h / 2 + 3, w - 6, 6, RARITY_COLORS[TYPES[type].rarity || 0])
        .setAlpha(unlocked ? 1 : 0.5),
    );
    this.badge(x - w / 2 + 18, y - h / 2 + 18, cfgFor(type, 'white').cost, Math.max(12, Math.round(w * 0.1)));
    if (!unlocked) this.lock(x, y - h * 0.08, w / 170);
    if (inDeck && !o.plain) {
      const ok = this.add
        .text(x + w / 2 - 8, y - h / 2 + 4, '✔', {
          fontSize: '24px',
          color: '#7be39a',
          stroke: '#000',
          strokeThickness: 3,
        })
        .setOrigin(1, 0);
      c.add(ok);
    }
    if (o.plain) bg.disableInteractive();
    else if (o.list)
      bg.on('pointerup', (p) => {
        if (this.moved || !this.view) return;
        if (p.worldY < this.view.y || p.worldY > this.view.y + this.view.h) return;
        SFX.play('select');
        this.openPieceInfo(type);
      });
    else
      bg.on('pointerdown', () => {
        SFX.play('select');
        this.openPieceInfo(type);
      });
  }
  buildClans() {
    this.clanPanelGeneration++;
    const add = (object) => {
      this.content.add(object);
      return object;
    };
    add(this.add.rectangle(W / 2, 350, 1160, 470, 0x182131, 0.96).setStrokeStyle(3, 0x59637a));
    add(this.add.text(W / 2, 70, 'КЛАНЫ', {
      fontFamily: 'Georgia, serif', fontSize: '38px', color: '#ffd166',
      stroke: '#000', strokeThickness: 5,
    }).setOrigin(0.5));
    add(this.add.text(W / 2, 108, 'Соберите команду и сражайтесь за клановые очки в живых матчах 1×1.', {
      fontSize: '19px', color: '#d3d9e4', align: 'center',
    }).setOrigin(0.5));
    this.clanOverviewText = add(this.add.text(90, 150, '', {
      fontSize: '20px', color: '#f0e5d0', lineSpacing: 7, wordWrap: { width: 1100 },
    }).setOrigin(0, 0));
    this.clanRankingText = add(this.add.text(90, 245, '', {
      fontSize: '19px', color: '#cbd4df', lineSpacing: 8, wordWrap: { width: 1100 },
    }).setOrigin(0, 0));
    this.clanStatusText = add(this.add.text(W / 2, 490, '', {
      fontSize: '18px', color: '#ffb4b4', align: 'center', wordWrap: { width: 1050 },
    }).setOrigin(0.5));
    const action = (x, label, callback, fill = 0x2e4162) => makeButton(
      this, x, 548, 168, 48, label, callback,
      { parent: this.content, size: '19px', fill, hover: fill + 0x080808, stroke: 0x8fd3ff },
    );
    action(125, 'Имя', () => this.renameClanPlayer());
    action(367, 'Создать', () => this.createClanFromPrompt(), 0x42613b);
    action(609, 'Вступить', () => this.joinClanFromPrompt(), 0x42613b);
    action(851, 'Обновить', () => this.refreshClanPanel());
    action(1093, 'Покинуть', () => this.leaveCurrentClan(), 0x643840);
    makeButton(this, W / 2, 605, 420, 50, 'Клановая битва', () => {
      if (!this.clanOverview?.clan) {
        this.clanStatusText?.setText('Сначала создайте клан или вступите в него.');
        return;
      }
      const identity = this.clanOverview.identity || getClanIdentity();
      this.findGame(false, {
        queue: 'clan', playerId: identity.playerId,
        clanId: this.clanOverview.clan.id, clanName: this.clanOverview.clan.name,
      });
    }, {
      parent: this.content, size: '24px', fill: 0x8a4a26, hover: 0x9d5c32, stroke: 0xffd166,
    });
    this.refreshClanPanel();
  }
  async refreshClanPanel() {
    const generation = this.clanPanelGeneration;
    if (this.clanStatusText?.scene) this.clanStatusText.setText('Загружаем кланы…').setColor('#a1d7ff');
    try {
      const overview = await getClanOverview();
      if (generation !== this.clanPanelGeneration || this.tab !== 'clan' || !this.clanOverviewText?.scene) return;
      this.clanOverview = overview;
      const clan = overview.clan;
      const memberNames = clan?.members?.slice(0, 5).map((member) =>
        `${member.name}${member.role === 'leader' ? ' ★' : ''}`,
      ).join(', ') || '';
      const moreMembers = clan && clan.membersCount > 5 ? ` … +${clan.membersCount - 5}` : '';
      this.clanOverviewText.setText(clan
        ? `Игрок: ${overview.identity.playerName}\nВаш клан: ${clan.name}  ·  ${clan.points} очков  ·  ${clan.membersCount}/20\nКод приглашения: ${clan.inviteCode}\nУчастники: ${memberNames}${moreMembers}`
        : `Игрок: ${overview.identity.playerName}\nВы пока не состоите в клане. Создайте клан или вступите по коду.`);
      this.clanRankingText.setText([
        'РЕЙТИНГ КЛАНОВ',
        ...(overview.ranking.length
          ? overview.ranking.slice(0, 8).map((entry, index) => `${index + 1}.  ${entry.name}  ·  ${entry.points} очков  ·  ${entry.membersCount}/20  ·  ${entry.wins} побед`)
          : ['Пока нет кланов. Создайте первый!']),
      ].join('\n'));
      this.clanStatusText.setText('Клановые бои: победа +3 очка, поражение +1. Подбор — против другого клана.').setColor('#a8d7b8');
    } catch (error) {
      if (generation !== this.clanPanelGeneration || this.tab !== 'clan' || !this.clanStatusText?.scene) return;
      this.clanStatusText.setText(error.message || 'Не удалось подключиться к клановому серверу.').setColor('#ffb4b4');
    }
  }
  async runClanAction(action) {
    if (this.clanStatusText?.scene) this.clanStatusText.setText('Сохраняем…').setColor('#a1d7ff');
    try {
      await action();
      await this.refreshClanPanel();
    } catch (error) {
      this.clanStatusText?.setText(error.message || 'Не удалось выполнить действие.').setColor('#ffb4b4');
    }
  }
  askClanText(label, initialValue = '', maxLength = 24) {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.setAttribute('role', 'presentation');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;background:#050811cc;font-family:system-ui,sans-serif;';
      const form = document.createElement('form');
      form.setAttribute('role', 'dialog');
      form.setAttribute('aria-modal', 'true');
      form.style.cssText = 'width:min(480px,100%);box-sizing:border-box;padding:24px;background:#1b2336;border:2px solid #8fd3ff;border-radius:14px;box-shadow:0 18px 70px #000a;color:#f4f7fb;display:grid;gap:16px;';
      const title = document.createElement('label');
      title.textContent = translateText(label, SETTINGS.language);
      title.style.cssText = 'font-size:20px;font-weight:700;';
      const input = document.createElement('input');
      input.type = 'text';
      input.value = translateText(initialValue, SETTINGS.language);
      input.maxLength = maxLength;
      input.autocomplete = 'off';
      input.style.cssText = 'box-sizing:border-box;width:100%;min-height:50px;padding:10px 12px;border:1px solid #7588a8;border-radius:8px;background:#101722;color:#fff;font:20px system-ui,sans-serif;';
      title.append(input);
      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;justify-content:flex-end;gap:12px;';
      const makeAction = (text, color) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = translateText(text, SETTINGS.language);
        button.style.cssText = `min-width:112px;min-height:46px;padding:8px 14px;border:1px solid #8fd3ff;border-radius:8px;background:${color};color:white;font:600 17px system-ui,sans-serif;cursor:pointer;`;
        actions.append(button);
        return button;
      };
      const cancel = makeAction('Отмена', '#39455e');
      const submit = makeAction('Готово', '#39704c');
      submit.type = 'submit';
      form.append(title, actions);
      overlay.append(form);
      document.body.append(overlay);
      const finish = (value) => {
        overlay.remove();
        if (this._clanDialog === overlay) this._clanDialog = null;
        this.events.off('shutdown', onShutdown);
        resolve(value);
      };
      const onShutdown = () => finish(null);
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        finish(input.value.trim());
      });
      cancel.addEventListener('click', () => finish(null));
      overlay.addEventListener('click', (event) => {
        if (event.target === overlay) finish(null);
      });
      form.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') finish(null);
      });
      this._clanDialog = overlay;
      this.events.once('shutdown', onShutdown);
      requestAnimationFrame(() => input.focus());
    });
  }
  async createClanFromPrompt() {
    getClanIdentity();
    const name = await this.askClanText('Название клана (3–24 символа):', '', 24);
    if (name === null) return;
    await this.runClanAction(() => createClan(name));
  }
  async joinClanFromPrompt() {
    getClanIdentity();
    const code = await this.askClanText('Введите код приглашения клана:', '', 12);
    if (code === null) return;
    await this.runClanAction(() => joinClan(code));
  }
  async renameClanPlayer() {
    const identity = this.clanOverview?.identity || getClanIdentity();
    const name = await this.askClanText('Имя игрока:', identity.playerName, 20);
    if (name === null) return;
    try {
      const updated = setClanPlayerName(name);
      if (window.SLASHMATE_GAMEPUSH?.projectId || this.clanOverview?.clan)
        await this.runClanAction(() => renameClanMember(updated.playerName));
      else this.clanStatusText?.setText('Имя сохранено на этом устройстве.').setColor('#a8d7b8');
    } catch (error) {
      if (this.clanStatusText?.scene) this.clanStatusText.setText(error.message).setColor('#ffb4b4');
    }
  }
  leaveCurrentClan() {
    if (!this.clanOverview?.clan) {
      this.clanStatusText?.setText('Вы не состоите в клане.').setColor('#ffb4b4');
      return;
    }
    void this.runClanAction(() => leaveClan());
  }
  buildDeckSelector(y, parent) {
    const labels = ['Колода 1', 'Колода 2', 'Колода 3'];
    for (let index = 0; index < DECK_PRESET_COUNT; index++) {
      const active = activeDeckIndex === index;
      makeButton(this, W / 2 + (index - 1) * 148, y, 136, 42, labels[index], () => {
        if (index === activeDeckIndex) return;
        selectDeckPreset(index);
        this.focus = null;
        this.show(this.tab);
      }, {
        fill: active ? 0x675127 : 0x27334b,
        hover: active ? 0x846936 : 0x3a4a68,
        stroke: active ? 0xffd166 : 0x7187a9,
        size: '18px',
        parent,
      });
    }
  }
  buildPlay() {
    const c = this.content,
      add = (o) => {
        c.add(o);
        return o;
      };
    const logo = magicText(this, W / 2, 48, 'SLASHMATE', {
      fontSize: '60px',
      stroke: '#241a10',
      strokeThickness: 10,
    }).setOrigin(0.5);
    logo.setShadow(0, 3, '#bc7131', 9, true, true);
    add(logo);
    add(
      this.add
        .text(W / 2, 94, pickOf(SLOGANS), {
          fontFamily: 'Georgia, serif',
          fontSize: '18px',
          color: '#c9b48a',
          fontStyle: 'italic',
        })
        .setOrigin(0.5),
    );
    if (cheatOn)
      add(
        this.add
          .text(W - 24, 16, '★ Всё открыто', {
            fontFamily: 'Georgia, serif',
            fontSize: '20px',
            color: '#e0a8ff',
            stroke: '#2a0f45',
            strokeThickness: 4,
          })
          .setOrigin(1, 0),
      );
    add(
      this.add.text(24, 18, 'ELO: ' + elo, {
        fontFamily: 'Georgia, serif',
        fontSize: '34px',
        color: '#8fd3ff',
        stroke: '#000',
        strokeThickness: 5,
      }),
    );
    add(
      this.add.text(24, 60, 'Побед: ' + wins, {
        fontFamily: 'Georgia, serif',
        fontSize: '24px',
        color: '#ffd166',
        stroke: '#000',
        strokeThickness: 4,
      }),
    );
    add(
      this.add.text(24, 94, 'Жетоны: ' + tokens, {
        fontFamily: 'Georgia, serif',
        fontSize: '24px',
        color: '#ffe08a',
        stroke: '#000',
        strokeThickness: 4,
      }),
    );
    if (window.YaGames || window.ysdk) {
      makeButton(this, W - 155, 176, 230, 50, 'Таблица ELO', () => this.openEloLeaderboard(), {
        fill: 0x303d5b,
        hover: 0x435b82,
        stroke: 0x8fd3ff,
        size: '22px',
        parent: c,
      });
      makeButton(
        this,
        W - 155,
        236,
        230,
        50,
        isYandexCloudSaveEnabled() ? 'Облако: включено' : 'Облачные сохранения',
        () => this.openCloudSave(),
        { fill: 0x303d5b, hover: 0x435b82, stroke: 0x8fd3ff, size: '18px', parent: c },
      );
    }
    const cols = 12,
      rows = 5,
      cs = 52,
      ox = W / 2 - (cols * cs) / 2,
      oy = 118;
    for (let r = 0; r < rows; r++)
      for (let q = 0; q < cols; q++) {
        add(
          this.add.rectangle(
            ox + q * cs + cs / 2,
            oy + r * cs + cs / 2,
            cs - 1,
            cs - 1,
            (r + q) % 2 === 0 ? 0xead8b7 : 0x8b5e3c,
          ),
        );
      }
    add(
      this.add.rectangle(W / 2, oy + (rows * cs) / 2, cols * cs + 10, rows * cs + 10).setStrokeStyle(6, 0x5b4636),
    );
    add(this.add.ellipse(W / 2, oy + cs * 1.27 - 2, 70, 18, 0x000000, 0.3));
    add(this.add.ellipse(W / 2, oy + rows * cs - 8, 70, 18, 0x000000, 0.3));
    const k1 = add(
      this.add
        .image(W / 2, oy + cs * 1.27, 'black_king')
        .setOrigin(0.5, 1)
        .setDisplaySize(80, 80),
    );
    const k2 = add(
      this.add
        .image(W / 2, oy + rows * cs - 6, 'white_king')
        .setOrigin(0.5, 1)
        .setDisplaySize(80, 80),
    );
    this.tweens.add({
      targets: [k1, k2],
      y: '-=6',
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    modeScene(this, add, selectedMode, W / 2, oy + (rows * cs) / 2, cs, false);
    add(
      this.add
        .rectangle(W / 2, oy + (rows * cs) / 2, cols * cs + 10, rows * cs + 10, 0x000000, 0.001)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          SFX.play('click');
          this.openModes();
        }),
    );
    add(
      this.add
        .text(
          W / 2,
          oy + rows * cs + 30,
          'Режим: ' + MODES[selectedMode].name + '  (нажмите на поле, чтобы сменить)',
          { fontSize: '22px', color: MODES[selectedMode].color },
        )
        .setOrigin(0.5),
    );
    add(
      this.add
        .text(W / 2, 432, `Колода ${activeDeckIndex + 1} · ${playerDeck.length}/${DECK_MAX} · для старта нужно ${DECK_MIN}`, {
          fontFamily: 'Georgia, serif', fontSize: '24px', color: '#ffd166',
        })
        .setOrigin(0.5),
    );
    this.buildDeckSelector(468, c);
    const n = playerDeck.length,
      gap = 104;
    playerDeck.forEach((t, i) => {
      this.card(W / 2 + (i - (n - 1) / 2) * gap, 536, 92, 92, t, { plain: true });
    });
    const canStartMatch = playerDeck.length >= DECK_MIN;
    const startLabel = (label) => canStartMatch ? label : `Нужно ${DECK_MIN} фигуры`;

    makeButton(
      this,
      W / 2 - 362,
      621,
      250,
      64,
      startLabel('Против ИИ'),
      () => {
        if (!canStartMatch) return;
        selectedChallenger = null;
        goScene(this, 'game');
      },
      { fill: canStartMatch ? 0x273d61 : 0x2a2f3d, stroke: canStartMatch ? 0x83abdc : 0x4a5265, size: '26px', parent: c },
    );
    makeButton(this, W / 2 + 362, 621, 250, 64, startLabel('Боссы'), () => this.openChallengers(), {
      fill: canStartMatch ? 0x742929 : 0x2a2f3d,
      hover: canStartMatch ? 0xa13e40 : 0x2a2f3d,
      stroke: canStartMatch ? 0xff7a7a : 0x4a5265,
      color: canStartMatch ? '#ffffff' : '#8b93a5',
      size: '26px',
      parent: c,
    });
    makeButton(this, W / 2, 621, 410, 74, startLabel('Мультиплеер'), () => this.openMultiplayerModes(), {
      fill: canStartMatch ? 0xf2b01e : 0x2a2f3d,
      hover: canStartMatch ? 0xffc84a : 0x2a2f3d,
      stroke: canStartMatch ? 0xffdc82 : 0x4a5265,
      color: canStartMatch ? '#271909' : '#8b93a5',
      size: '32px',
      parent: c,
    });
    yandexLoadingReady();
  }
  closeModal() {
    if (this.modal) {
      this.modal.forEach((o) => o.destroy());
      this.modal = null;
    }
  }
  openEloLeaderboard() {
    if (this.modal) return;
    const L = [];
    this.modal = L;
    const reg = (o, depth = 100) => {
      o.setDepth(depth);
      L.push(o);
      return o;
    };
    reg(this.add.rectangle(W / 2, H / 2, 8000, 6000, 0x05070c, 0.88).setInteractive(), 100);
    reg(this.add.rectangle(W / 2, H / 2, 960, 660, 0x1b2232).setStrokeStyle(5, 0x83a5d3), 101);
    reg(this.add.rectangle(W / 2, H / 2, 944, 644).setStrokeStyle(1, 0x4d5260), 102);
    reg(
      magicText(this, W / 2, 88, 'Таблица ELO', { fontSize: '40px' }).setOrigin(0.5),
      103,
    );
    const status = reg(
      this.add.text(W / 2, 138, 'Загружаем таблицу Яндекс Игр…', {
        fontSize: '20px',
        color: '#a1d7ff',
        align: 'center',
        wordWrap: { width: 820 },
      }).setOrigin(0.5),
      103,
    );
    reg(this.add.text(W / 2 - 390, 190, 'МЕСТО', { fontSize: '17px', color: '#9ca9c3' }), 103);
    reg(this.add.text(W / 2 - 260, 190, 'ИГРОК', { fontSize: '17px', color: '#9ca9c3' }), 103);
    reg(this.add.text(W / 2 + 380, 190, 'ELO', { fontSize: '17px', color: '#9ca9c3' }).setOrigin(1, 0), 103);
    const rows = [];
    const note = reg(
      this.add.text(W / 2, 548, 'Для отправки ELO войдите в аккаунт Яндекса. Публикуется лучший результат.', {
        fontSize: '17px',
        color: '#d5dbe6',
        align: 'center',
        wordWrap: { width: 820 },
      }).setOrigin(0.5),
      103,
    );
    const warning = reg(
      this.add.text(W / 2, 577, 'Важно: текущий ELO хранится на устройстве и может быть подменён.', {
        fontSize: '15px',
        color: '#d2a58a',
        align: 'center',
      }).setOrigin(0.5),
      103,
    );
    const clearRows = () => {
      while (rows.length) {
        const row = rows.pop();
        const index = L.indexOf(row);
        if (index >= 0) L.splice(index, 1);
        row.destroy();
      }
    };
    const loadRows = async () => {
      status.setText('Загружаем таблицу Яндекс Игр…').setColor('#a1d7ff');
      clearRows();
      const result = await getYandexEloLeaderboard();
      if (this.modal !== L) return;
      if (!result.ok) {
        status
          .setText(`Не удалось загрузить. Создайте в кабинете Яндекс Игр лидерборд с техническим именем «${YANDEX_ELO_LEADERBOARD}».`)
          .setColor('#ffaca8');
        return;
      }
      const entries = result.entries.slice(0, 10);
      if (!entries.length) {
        status.setText('В таблице пока нет результатов.').setColor('#a1d7ff');
        return;
      }
      status.setText('Лучшие результаты игроков Яндекс Игр').setColor('#a1d7ff');
      entries.forEach((entry, index) => {
        const y = 220 + index * 31;
        const rank = Number.isFinite(entry.rank) && entry.rank > 0 ? Math.floor(entry.rank) : index + 1;
        const name = String(entry.player?.publicName || 'Игрок').replace(/[\r\n]/g, ' ').slice(0, 28);
        rows.push(reg(this.add.text(W / 2 - 390, y, String(rank).padStart(2, '0'), {
          fontFamily: 'Georgia, serif', fontSize: '22px', color: rank <= 3 ? '#ffd166' : '#c4cde1',
        }), 103));
        rows.push(reg(this.add.text(W / 2 - 260, y, name, {
          fontSize: '21px', color: '#f4f7fb',
        }), 103));
        rows.push(reg(this.add.text(W / 2 + 380, y, String(Math.max(0, Math.floor(Number(entry.score) || 0))), {
          fontFamily: 'Georgia, serif', fontSize: '22px', color: '#8fd3ff',
        }).setOrigin(1, 0), 103));
      });
    };
    const submit = async () => {
      note.setText('Запрашиваем вход в Яндекс…').setColor('#a1d7ff');
      const authorized = await authorizeYandexPlayer();
      if (this.modal !== L) return;
      if (!authorized) {
        note.setText('Вход не выполнен. Можно смотреть таблицу и без авторизации.').setColor('#ffaca8');
        return;
      }
      note.setText(`Отправляем ваш ELO: ${elo}…`).setColor('#a1d7ff');
      const result = await submitYandexElo(elo);
      if (this.modal !== L) return;
      if (!result.ok) {
        note.setText(`Не удалось отправить результат. Проверьте лидерборд «${YANDEX_ELO_LEADERBOARD}» в кабинете.`).setColor('#ffaca8');
      } else {
        note.setText(result.improved ? `ELO ${result.score} отправлен в таблицу.` : `Ваш лучший результат уже ${result.score} ELO.`).setColor('#7be39a');
      }
      await loadRows();
    };
    const login = makeButton(this, W / 2 - 278, 644, 330, 48, 'Войти и отправить ELO', submit, {
      size: '20px', fill: 0x34436b, stroke: 0x83a5d3,
    });
    reg(login.box, 104); reg(login.txt, 105);
    const refresh = makeButton(this, W / 2 + 10, 644, 190, 48, 'Обновить', loadRows, { size: '20px' });
    reg(refresh.box, 104); reg(refresh.txt, 105);
    const close = makeButton(this, W / 2 + 300, 644, 170, 48, 'Закрыть', () => this.closeModal(), { size: '20px' });
    reg(close.box, 104); reg(close.txt, 105);
    void loadRows();
  }
  openCloudSave() {
    if (this.modal) return;
    const L = [];
    this.modal = L;
    const reg = (o, depth = 100) => {
      o.setDepth(depth);
      L.push(o);
      return o;
    };
    reg(this.add.rectangle(W / 2, H / 2, 8000, 6000, 0x05070c, 0.88).setInteractive(), 100);
    reg(this.add.rectangle(W / 2, H / 2, 720, 390, 0x1b2232).setStrokeStyle(5, 0x83a5d3), 101);
    reg(this.add.rectangle(W / 2, H / 2, 704, 374).setStrokeStyle(1, 0x4d5260), 102);
    reg(magicText(this, W / 2, H / 2 - 125, 'Облачное сохранение', { fontSize: '34px' }).setOrigin(0.5), 103);
    const status = reg(
      this.add.text(
        W / 2,
        H / 2 - 35,
        isYandexCloudSaveEnabled()
          ? 'Облако подключено к аккаунту Яндекса. Прогресс синхронизируется автоматически.'
          : 'Войдите в аккаунт Яндекса, чтобы переносить прогресс между устройствами. Без входа сохранение останется на этом устройстве.',
        { fontSize: '22px', color: '#d5dbe6', align: 'center', wordWrap: { width: 620 }, lineSpacing: 8 },
      ).setOrigin(0.5),
      103,
    );
    const action = async () => {
      if (isYandexCloudSaveEnabled()) {
        status.setText('Сохраняем прогресс в облако…').setColor('#a1d7ff');
        const ok = await flushYandexCloudSave(true);
        if (this.modal !== L) return;
        status
          .setText(ok ? 'Прогресс сохранён в аккаунте Яндекса.' : 'Не удалось сохранить. Проверьте соединение и попробуйте ещё раз.')
          .setColor(ok ? '#7be39a' : '#ffaca8');
        return;
      }
      status.setText('Открываем вход в Яндекс…').setColor('#a1d7ff');
      const result = await enableYandexCloudSave();
      if (this.modal !== L) return;
      if (!result.ok) {
        status
          .setText(result.reason === 'unauthorized'
            ? 'Вход не выполнен. Можно продолжить играть с локальным сохранением.'
            : 'Не удалось подключить облако. Проверьте интернет и попробуйте ещё раз.')
          .setColor('#ffaca8');
        return;
      }
      status.setText('Готово! Загружаем ваш синхронизированный прогресс…').setColor('#7be39a');
      this.time.delayedCall(700, () => window.location.reload());
    };
    const save = makeButton(
      this,
      W / 2 - 145,
      H / 2 + 108,
      360,
      54,
      isYandexCloudSaveEnabled() ? 'Сохранить сейчас' : 'Войти и включить облако',
      action,
      { size: '21px', fill: 0x34436b, stroke: 0x83a5d3 },
    );
    reg(save.box, 104); reg(save.txt, 105);
    const close = makeButton(this, W / 2 + 235, H / 2 + 108, 170, 54, 'Закрыть', () => this.closeModal(), { size: '21px' });
    reg(close.box, 104); reg(close.txt, 105);
  }
  openChallengers() {
    if (this.modal || playerDeck.length < DECK_MIN) return;
    const L = [];
    this.modal = L;
    const reg = (o, d) => {
      o.setDepth(d);
      L.push(o);
      return o;
    };
    reg(this.add.rectangle(W / 2, H / 2, 8000, 6000, 0x120508, 0.88).setInteractive(), 100);
    reg(
      magicText(this, W / 2, 40, 'Боссы', {
        fontSize: '42px',
        stroke: '#4a1118',
        strokeThickness: 7,
        magicColors: ['#fff0d0', '#ff9387', '#df454e'],
        shadowColor: '#a51625',
      }).setOrigin(0.5),
      101,
    );
    reg(
      this.add
        .text(W / 2, 84, 'Победа даёт +5 жетонов, поражение не отнимает ELO. Ваш ELO: ' + elo, {
          fontSize: '21px',
          color: '#f0cccc',
        })
        .setOrigin(0.5),
      101,
    );
    CHALLENGERS.forEach((ch, i) => {
      const col = i % 2,
        row = Math.floor(i / 2),
        x = W / 2 + (col ? 305 : -305),
        y = 176 + row * 146,
        ok = elo >= ch.elo || cheatOn;
      reg(
        this.add.rectangle(x, y, 590, 136, ok ? 0x3a1418 : 0x1c1416).setStrokeStyle(4, ok ? 0xff6a6a : 0x4a3a3c),
        101,
      );
      const av = reg(this.add.image(x - 228, y - 6, 'av_' + ch.id).setDisplaySize(110, 110), 102);
      av.setAlpha(ok ? 1 : 0.35);
      reg(this.add.rectangle(x - 228, y - 6, 114, 114).setStrokeStyle(4, ok ? 0xff6a6a : 0x4a3a3c), 102);
      reg(
        this.add
          .text(x - 158, y - 60, ch.name, {
            fontFamily: 'Georgia, serif',
            fontSize: '26px',
            color: ok ? '#ffffff' : '#8b7f80',
          })
          .setOrigin(0, 0.5),
        102,
      );
      reg(
        this.add
          .text(x - 158, y - 34, ch.tag + ' · от ' + ch.elo + ' ELO', {
            fontSize: '18px',
            color: ok ? '#ffb4b4' : '#7a6a6c',
          })
          .setOrigin(0, 0.5),
        102,
      );
      reg(
        this.add
          .text(x - 158, y + 14, ch.desc, {
            fontSize: '18px',
            color: ok ? '#f0dada' : '#7a6a6c',
            wordWrap: { width: 310 },
          })
          .setOrigin(0, 0.5),
        102,
      );
      if (ok) {
        const b = makeButton(
          this,
          x + 232,
          y + 8,
          110,
          48,
          'Вызвать',
          () => {
            selectedChallenger = ch.id;
            this.closeModal();
            goScene(this, 'game');
          },
          { fill: 0x8a2a2a, hover: 0xb03a3a, stroke: 0xff6a6a, size: '20px' },
        );
        reg(b.box, 103);
        reg(b.txt, 104);
      } else
        reg(this.add.text(x + 232, y + 8, 'Закрыто', { fontSize: '18px', color: '#9a8a8c' }).setOrigin(0.5), 102);
      if (beaten.has(ch.id))
        reg(
          this.add.text(x + 232, y - 50, '✔ Побеждён', { fontSize: '17px', color: '#7be39a' }).setOrigin(0.5),
          102,
        );
    });
    const cb = makeButton(this, W / 2, 722, 260, 52, 'Закрыть', () => this.closeModal(), { size: '24px' });
    reg(cb.box, 103);
    reg(cb.txt, 104);
  }
  openModes() {
    if (this.modal) return;
    const L = [];
    this.modal = L;
    const reg = (o, d) => {
      o.setDepth(d);
      L.push(o);
      return o;
    };
    reg(this.add.rectangle(W / 2, H / 2, 8000, 6000, 0x05070c, 0.86).setInteractive(), 100);
    reg(magicText(this, W / 2, 44, 'Режимы игры', { fontSize: '42px' }).setOrigin(0.5), 101);
    Object.keys(MODES).forEach((k, i) => {
      const m = MODES[k],
        x = W / 2 + (i % 2 ? 300 : -300),
        y = 120 + Math.floor(i / 2) * 155,
        on = selectedMode === k;
      const card = reg(
        this.add
          .rectangle(x, y, 570, 150, on ? 0x34436b : 0x1b2232)
          .setStrokeStyle(5, on ? 0xffd166 : 0x3b4666)
          .setInteractive({ useHandCursor: true }),
        101,
      );
      modeScene(this, (o) => reg(o, 102), k, x - 207, y, 24, true);
      reg(
        this.add
          .text(x - 132, y - 44, m.name, { fontFamily: 'Georgia, serif', fontSize: '25px', color: m.color })
          .setOrigin(0, 0.5),
        102,
      );
      reg(
        this.add
          .text(x - 132, y + 14, m.desc, { fontSize: '17px', color: '#d5dbe6', wordWrap: { width: 395 } })
          .setOrigin(0, 0.5),
        102,
      );
      if (on)
        reg(this.add.text(x + 258, y - 58, '✔', { fontSize: '24px', color: '#7be39a' }).setOrigin(1, 0.5), 102);
      card.on('pointerdown', () => {
        SFX.play('select');
        selectedMode = k;
        saveMode();
        this.closeModal();
        this.show('play');
      });
    });
    const testBox = reg(
      this.add.rectangle(W / 2, 590, 760, 82, 0x30234b).setStrokeStyle(4, 0xb58cff).setInteractive({ useHandCursor: true }),
      101,
    );
    reg(this.add.text(W / 2 - 330, 575, 'Тестовый полигон', { fontFamily: 'Georgia, serif', fontSize: '26px', color: '#d8bdff' }).setOrigin(0, 0.5), 102);
    reg(this.add.text(W / 2 - 330, 615, 'Собери колоду из любых фигур и проверь её в бою без наград.', { fontSize: '18px', color: '#e0d9ec' }).setOrigin(0, 0.5), 102);
    testBox.on('pointerdown', () => {
      SFX.play('select');
      this.closeModal();
      this.openTestRangeBuilder();
    });
    const cb = makeButton(this, W / 2, 700, 260, 48, 'Закрыть', () => this.closeModal(), { size: '23px' });
    reg(cb.box, 103);
    reg(cb.txt, 104);
  }
  openTestRangeBuilder(testDeck = [], testMasters = []) {
    if (this.modal) return;
    let deck = [...testDeck], masters = [...testMasters];
    const L = [];
    this.modal = L;
    const reg = (object, depth = 100) => {
      object.setDepth(depth);
      L.push(object);
      return object;
    };
    const refresh = () => {
      this.closeModal();
      this.openTestRangeBuilder(deck, masters);
    };
    reg(this.add.rectangle(W / 2, H / 2, 8000, 6000, 0x080a12, 0.96).setInteractive(), 100);
    reg(this.add.rectangle(W / 2, H / 2, 1220, 720, 0x171e2c).setStrokeStyle(5, 0xb58cff), 101);
    reg(magicText(this, W / 2, 34, 'Тестовый полигон', { fontSize: '38px' }).setOrigin(0.5), 102);
    reg(this.add.text(W / 2, 77, 'Выбери 3–6 любых фигур. У выбранных можно отдельно включить мастерство.', {
      fontFamily: 'Georgia, serif', fontSize: '19px', color: '#ddd3ee',
    }).setOrigin(0.5), 102);
    const valid = canStartTestMatch(deck, DECK_MIN, DECK_MAX);
    reg(this.add.text(W / 2, 106, `Колода: ${deck.length}/${DECK_MAX} · бот использует стандартные фигуры · наград не будет`, {
      fontSize: '17px', color: valid ? '#9be3b0' : '#ffd166',
    }).setOrigin(0.5), 102);
    ALL.forEach((type, index) => {
      const col = index % 7, row = Math.floor(index / 7),
        x = 124 + col * 172, y = 151 + row * 77,
        selected = deck.includes(type),
        canMaster = Boolean(MASTER[type]),
        mastered = masters.includes(type);
      const tile = reg(this.add.rectangle(x, y, 160, 68, selected ? 0x384363 : 0x252c39)
        .setStrokeStyle(3, selected ? 0x8fd3ff : 0x59637a)
        .setInteractive({ useHandCursor: true }), 103);
      const icon = reg(this.add.image(x - 55, y - 1, 'white_' + spriteOf(type)), 104);
      fitIcon(icon, 42);
      reg(this.add.text(x - 30, y - 10, TYPES[type].name, {
        fontFamily: 'Georgia, serif', fontSize: '16px', color: selected ? '#ffffff' : '#d4dae5',
        wordWrap: { width: 105 },
      }).setOrigin(0, 0.5), 104);
      if (selected && canMaster) {
        const masteryButton = reg(this.add.rectangle(x + 39, y + 20, 94, 20, mastered ? 0x653b85 : 0x303746)
          .setStrokeStyle(1, mastered ? 0xd8a8ff : 0x657087)
          .setInteractive({ useHandCursor: true }), 105);
        reg(this.add.text(x + 39, y + 20, mastered ? '★ Мастерство' : 'Обычная', {
          fontSize: '12px', color: mastered ? '#f0d9ff' : '#c3cada',
        }).setOrigin(0.5), 106);
        masteryButton.on('pointerdown', () => {
          SFX.play('select');
          masters = toggleTestMastery(deck, masters, type, canMaster);
          refresh();
        });
      } else if (selected) {
        reg(this.add.text(x + 38, y + 20, 'Выбрана', { fontSize: '12px', color: '#9be3b0' }).setOrigin(0.5), 104);
      } else {
        reg(this.add.text(x + 38, y + 20, canMaster ? 'Добавить · мастерство доступно' : 'Добавить', {
          fontSize: '11px', color: '#aeb8ca',
        }).setOrigin(0.5), 104);
      }
      tile.on('pointerdown', () => {
        const result = toggleTestDeckPiece(deck, masters, type, DECK_MAX);
        if (!result) {
          SFX.play('deny');
          return;
        }
        SFX.play('select');
        deck = result.deck;
        masters = result.masters;
        refresh();
      });
    });
    const back = makeButton(this, W / 2 - 260, 660, 300, 56, 'Назад к режимам', () => {
      this.closeModal();
      this.openModes();
    }, { fill: 0x303746, stroke: 0x69758b, size: '21px' });
    reg(back.box, 107); reg(back.txt, 108);
    const start = makeButton(this, W / 2 + 260, 660, 390, 56,
      valid ? 'Начать тестовый матч' : `Нужно выбрать ${DECK_MIN} фигуры`, () => {
        if (!canStartTestMatch(deck, DECK_MIN, DECK_MAX)) return;
        this.closeModal();
        goScene(this, 'game', { testRange: true, testDeck: [...deck], testMasters: [...masters] });
      }, {
        fill: valid ? 0x553b76 : 0x292f3c,
        hover: valid ? 0x73509d : 0x292f3c,
        stroke: valid ? 0xd0a1ff : 0x50596b,
        color: valid ? '#ffffff' : '#929bab',
        size: '22px',
      });
    reg(start.box, 107); reg(start.txt, 108);
  }
  openPieceInfo(type) {
    if (this.modal) return;
    const leader = isLeader(type),
      c = cfgFor(type, 'white'),
      have = leader ? ownedLeaders.includes(type) : isUnlocked(type),
      inDeck = !leader && playerDeck.includes(type),
      rar = leader ? LEADER_RARITY[type] ?? 0 : c.rarity || 0,
      leaderPrice = leader ? leaderPurchasePrice(type) : null,
      rc = masterOwned(type) ? 0xb44cff : RARITY_COLORS[rar];
    const L = [];
    this.modal = L;
    const reg = (o, d) => {
      o.setDepth(d);
      L.push(o);
      return o;
    };
    const cy0 = H / 2 - 8,
      lx = W / 2 - 370,
      rx = W / 2 - 170;
    reg(this.add.rectangle(W / 2, H / 2, 8000, 6000, 0x05070c, 0.86).setInteractive(), 100);
    reg(this.add.rectangle(W / 2, cy0, 1080, 700, 0x1b2232).setStrokeStyle(5, rc), 101);
    reg(this.add.rectangle(lx, cy0 - 6, 300, 430, 0x2f3a55).setStrokeStyle(4, rc), 102);
    reg(this.add.rectangle(lx, cy0 - 6 - 215 + 9, 292, 12, rc), 103);
    const im = this.add.image(lx, cy0 - 50, 'white_' + (c.sprite || spriteOf(type)));
    fitIcon(im, 230);
    if (!have) im.setAlpha(0.35);
    reg(im, 103);
    reg(this.add.circle(lx - 118, cy0 - 186, 22, 0x9b3fd0).setStrokeStyle(3, 0xffffff), 103);
    reg(
      this.add
        .text(lx - 118, cy0 - 186, leader ? (leaderPrice === null ? '★' : String(leaderPrice)) : String(c.cost), {
          fontFamily: 'Georgia, serif',
          fontSize: '24px',
          color: '#ffffff',
          stroke: '#3a1250',
          strokeThickness: 3,
        })
        .setOrigin(0.5),
      104,
    );
    if (leader)
      reg(this.add.text(lx - 118, cy0 - 154, leaderPrice === null ? 'БЕСПЛАТНО' : 'ЖЕТОНОВ', {
        fontFamily: 'Georgia, serif', fontSize: '10px', color: '#e8d7ff',
      }).setOrigin(0.5), 104);
    reg(
      this.add
        .text(lx, cy0 + 142, c.name, {
          fontFamily: 'Georgia, serif',
          fontSize: Math.min(32, Math.floor(560 / c.name.length)) + 'px',
          color: '#f4f7fb',
        })
        .setOrigin(0.5),
      103,
    );
    reg(
      this.add
        .text(lx, cy0 + 178, '◆ ' + RARITY_NAMES[rar] + (have ? '' : '  ·  закрыта'), {
          fontFamily: 'Georgia, serif',
          fontSize: '22px',
          color: RARITY_CSS[rar],
        })
        .setOrigin(0.5),
      103,
    );
    if (masterOwned(type))
      reg(
        this.add
          .text(lx, cy0 + 202, isMaster(type) ? '★ МАСТЕРСКАЯ ВЕРСИЯ' : 'Обычная версия', {
            fontFamily: 'Georgia, serif',
            fontSize: '20px',
            color: '#e0a8ff',
            stroke: '#2a0f45',
            strokeThickness: 4,
          })
          .setOrigin(0.5),
        103,
      );
    else if (have && MASTER[type])
      reg(
        this.add
          .text(
            lx,
            cy0 + 202,
            'Мастерство: повторы ' + Math.min(mastery.dups[type] || 0, masteryCardsNeeded(type)) + '/' + masteryCardsNeeded(type),
            { fontSize: '17px', color: '#b79ad6' },
          )
          .setOrigin(0.5),
        103,
      );
    const u = c.squad ? TYPES[c.unit] : c,
      rows = leader
        ? [['Покупка', leaderPrice === null ? 'Стандартный' : `${leaderPrice} жет.`, leaderPrice === null ? 0.5 : Math.min(1, leaderPrice / 100), 0x9b3fd0]]
        : [['Цена', String(c.cost), c.cost / 10, 0x9b3fd0]];
    if (c.spell) {
      rows.push(['Длительность', c.dur / 1000 + ' с', c.dur / 8000, 0x5aa9ff]);
      rows.push(['Область', '3×3 клетки', 0.5, 0x5aa9ff]);
      if (c.burn) rows.push(['Урон огня', c.burn + ' за 0,5 с', c.burn / 14, 0xe46a6a]);
    } else {
      rows.push(['Здоровье', c.hp + (c.squad ? ' ×' + c.squad : ''), Math.min(1, c.hp / 300), 0x59d98a]);
      if (u.dmg) rows.push(['Урон', String(u.dmg), Math.min(1, u.dmg / 35), 0xe46a6a]);
      if (u.speed) rows.push(['Скорость', String(u.speed), Math.min(1, u.speed / 115), 0xffd166]);
      if (u.range) rows.push(['Дальность', String(u.range), Math.min(1, u.range / 300), 0x8fd3ff]);
      if (u.cd)
        rows.push(['Перезарядка', (u.cd / 1000).toFixed(1) + ' с', Math.min(1, 0.9 / (u.cd / 1000)), 0xb36cff]);
    }
    if (type === 'general') {
      rows.push(['Круговой удар', String(c.circleDmg), Math.min(1, c.circleDmg / 80), 0xe46a6a]);
      rows.push(['Урон цепа', String(c.chainDmg), Math.min(1, c.chainDmg / 80), 0xffd166]);
      rows.push(['Дальность цепа', c.chainRange + ' клеток', Math.min(1, c.chainRange / 7), 0x8fd3ff]);
    } else if (type === 'emperor') {
      rows.push(['Телохранитель', '980 HP · 38 урона', 1, 0x59d98a]);
      rows.push(['Рывок стража', TYPES.imperialGuard.dashRange + ' клеток', Math.min(1, TYPES.imperialGuard.dashRange / 7), 0xffd166]);
    } else if (type === 'dragonking') {
      rows.push(['Огнемёт', String(c.flameDmg), Math.min(1, c.flameDmg / 80), 0xe46a6a]);
      rows.push(['Ожог', c.flameBurn + ' / 0,5 с', Math.min(1, c.flameBurn / 20), 0xff8a32]);
      rows.push(['Дальность огня', c.flameRange + ' px', Math.min(1, c.flameRange / 400), 0x8fd3ff]);
    }
    rows.forEach((r, i) => {
      const y = cy0 - 300 + i * 32;
      reg(this.add.text(rx, y, r[0], { fontSize: '20px', color: '#e8ecf3' }).setOrigin(0, 0.5), 103);
      reg(
        this.add
          .rectangle(rx + 190, y, 230, 14, 0x0f131c)
          .setOrigin(0, 0.5)
          .setStrokeStyle(2, 0x3b4666),
        103,
      );
      reg(this.add.rectangle(rx + 190, y, Math.max(4, 230 * r[2]), 14, r[3]).setOrigin(0, 0.5), 104);
      reg(
        this.add
          .text(rx + 436, y, r[1], { fontFamily: 'Georgia, serif', fontSize: '20px', color: '#ffd166' })
          .setOrigin(0, 0.5),
        103,
      );
    });
    const tr = [];
    if (c.dashDmg)
      tr.push(
        c.dashes > 1
          ? 'рывков за жизнь: ' + c.dashes
          : c.towerDash
            ? 'рывок у вражеской крепости'
            : 'рывок раз в жизнь',
      );
    if (c.master) tr.push('мастерство: ' + MASTER[type].note);
    if (c.combo) tr.push('комбо: больше целей за секунду, больше урона');
    if (c.twin) tr.push('шанс двойни ' + Math.round(c.twin * 100) + '%');
    if (c.smg) tr.push('автомат: очереди пуль');
    if (c.knock && c.ai === 'rook') tr.push('сильно отбрасывает при ударе');
    if (c.backstab) tr.push('удар в спину убивает насмерть');
    if (c.dive) tr.push('пикирует на врагов');
    if (c.thorns) tr.push('шипы: бьёт в ответ');
    if (c.circleDmg && c.ai === 'camel') tr.push('круговая атака');
    if (c.flying) tr.push('летает: бьют только дальним боем');
    if (c.block) tr.push('щит гасит ' + Math.round(c.block * 100) + '% урона спереди');
    if (c.stealth) tr.push('невидима для врагов до первой атаки');
    if (c.aoe) tr.push('урон по области');
    if (c.freeze) tr.push('замораживает цель');
    if (c.squad) tr.push('отряд из ' + c.squad + ', ставится в любую точку');
    if (c.ai === 'archer') tr.push('неподвижна, теряет здоровье при выстрелах');
    if (c.ai === 'static') tr.push('неподвижна, блокирует путь');
    if (c.ai === 'checker') tr.push('ходит по диагонали, бьёт прыжком');
    if (type === 'jumper') tr.push('прыгает через своих и на врагов');
    if (type === 'camel') tr.push('всегда в движении');
    if (type === 'knight') tr.push('заходит с флангов');
    if (c.ai === 'soldier') tr.push('идёт только к крепости');
    if (c.spell) tr.push('бросается в любую точку карты');
    if (c.ai === 'samurai') tr.push('до середины идёт только вперёд');
    if (c.ai === 'buffalo') tr.push('лук и таран с отбрасыванием');
    if (c.cannon) tr.push('очень медленная, урон по области, теряет здоровье при выстрелах');
    if (c.decay) tr.push('крошится: теряет здоровье каждую секунду');
    if (c.ai === 'tree') tr.push('создаёт клонов-саженцев');
    if (c.ai === 'amazon') tr.push('крюк: притягивает врага или рывок; башню бьёт вдвое слабее');
    if (c.ai === 'dknight') tr.push('рывок пронзает врагов');
    if (c.ai === 'chancellor') tr.push('очередь ускоряется, затем долгая перезарядка');
    if (c.ai === 'archbishop') tr.push('карабин и штык ближнего боя');
    if (c.ai === 'alfil') tr.push('топот по области и отталкивающая водяная струя');
    if (c.ai === 'grasshopper') tr.push('до трёх прыжков подряд');
    if (c.ai === 'dragonbishop') tr.push('летающий, огненные шары взрываются');
    if (c.ai === 'dabbaba') tr.push('неподвижная, очередь наносит ей небольшой урон');
    if (c.ai === 'alibaba') tr.push('телепортируется к врагам, бьёт посохом');
    if (c.ai === 'ferz') tr.push('только усиленный пистолет, без меча');
    if (c.ai === 'weasel') tr.push('шары рикошетят от стен и фигур');
    if (c.berolinaDodge) tr.push('один раз уворачивается назад от любой атаки');
    if (c.ai === 'torpedo') tr.push('летит прямо; при столкновении или гибели взрывается крестом огня');
    if (type === 'fire') tr.push('замедляет и жжёт всех, даже союзников');
    if (c.craftOnly) tr.push('получить можно только крафтом');
    let ty = cy0 - 300 + rows.length * 32 + 10;
    if (tr.length) {
      const tt = reg(
        this.add
          .text(rx, ty, tr.join(' · '), { fontSize: '19px', color: '#9ad7ff', wordWrap: { width: 640 } })
          .setOrigin(0, 0),
        103,
      );
      ty += tt.height + 12;
    }
    const dt = reg(
      this.add
        .text(rx, ty, c.desc, { fontSize: '21px', color: '#e3e8f1', lineSpacing: 5, wordWrap: { width: 640 } })
        .setOrigin(0, 0),
      103,
    );
    ty += dt.height + 14;
    if (FACTS[type])
      reg(
        this.add
          .text(rx, ty, 'Факт: ' + FACTS[type], {
            fontSize: '18px',
            color: '#ffd166',
            fontStyle: 'italic',
            wordWrap: { width: 640 },
          })
          .setOrigin(0, 0),
        103,
      );
    const hasM = !leader && masterOwned(type),
      buttonY = cy0 + 312;
    if (leader) {
      const selected = equippedLeaderId === type,
        canBuy = !have && leaderPrice !== null && tokens >= leaderPrice,
        canEquip = have && !selected,
        mainLabel = have ? (selected ? 'Выбран' : 'Выбрать') : canBuy ? `Купить · ${leaderPrice}` : leaderPrice === null ? 'Стандартный' : `Нужно ${leaderPrice} жет.`,
        mainButton = makeButton(this, rx + 65, buttonY, 150, 56, mainLabel, () => {
          if (!have) {
            if (canBuy) this.buyLeader(type);
            return;
          }
          if (canEquip) this.equipLeader(type);
        }, {
          fill: canBuy || canEquip ? 0x2f6b45 : 0x2a2f3d,
          stroke: canBuy || canEquip ? 0x7be39a : selected ? 0xffd166 : 0x4a5265,
          hover: canBuy || canEquip ? 0x3c8458 : 0x2a2f3d,
          size: '15px',
          color: canBuy || canEquip || selected ? '#ffffff' : '#8b93a5',
        });
      reg(mainButton.box, 103);
      reg(mainButton.txt, 104);
    } else {
      let label,
        can = false,
        fill = 0x2a2f3d,
        stroke = 0x4a5265;
      if (!have) label = 'Закрыта';
      else if (inDeck) {
        can = true;
        label = 'Убрать из колоды';
        fill = 0x7a2f3a;
        stroke = 0xff8a8a;
      } else {
        can = playerDeck.length < DECK_MAX;
        label = can ? 'Экипировать' : 'Колода полна';
        if (can) {
          fill = 0x2f6b45;
          stroke = 0x7be39a;
        }
      }
      const eb = makeButton(this, rx + 65, buttonY, 150, 56, label, () => {
        if (!can) return;
        if (inDeck) playerDeck = playerDeck.filter((x) => x !== type);
        else playerDeck = ALL.filter((x) => playerDeck.includes(x) || x === type);
        saveDeck(playerDeck);
        this.closeModal();
        this.show('inv');
        this.openPieceInfo(type);
      }, {
        fill,
        stroke,
        hover: can ? (inDeck ? 0x964050 : 0x3c8458) : fill,
        size: '15px',
        color: can ? '#ffffff' : '#8b93a5',
      });
      reg(eb.box, 103);
      reg(eb.txt, 104);
      const sellable = canSellPiece(type, owned, playerDeck, 0, START),
        sellValue = pieceSellValue(c.rarity),
        sellLabel = !have ? 'Недоступна' : START.includes(type) ? 'Стартовая' : sellable ? `Продать · ${sellValue} жет.` : 'Нужна карта',
        sb = makeButton(this, rx + 235, buttonY, 150, 56, sellLabel, () => {
          if (!sellable) return;
          this.closeModal();
          this.sellPiece(type);
        }, {
          fill: sellable ? 0x7a2f3a : 0x2a2f3d,
          stroke: sellable ? 0xff8a8a : 0x4a5265,
          hover: sellable ? 0x964050 : 0x2a2f3d,
          size: '15px',
          color: sellable ? '#ffffff' : '#8b93a5',
        });
      reg(sb.box, 103);
      reg(sb.txt, 104);
    }
    if (hasM) {
      const on = isMaster(type);
      const vb = makeButton(
        this,
        rx + 405,
        buttonY,
        150,
        56,
        on ? 'Мастерская' : 'Обычная версия',
        () => {
          if (on) mastery.use.delete(type);
          else mastery.use.add(type);
          saveMastery();
          this.closeModal();
          this.show(this.tab);
          this.openPieceInfo(type);
        },
        {
          fill: on ? 0x5a2a86 : 0x2a3144,
          stroke: on ? 0xe0a8ff : 0x8fd3ff,
          hover: on ? 0x6f35a3 : 0x3c4a6b,
          size: '14px',
        },
      );
      reg(vb.box, 103);
      reg(vb.txt, 104);
    }
    const cb = makeButton(
      this,
      rx + (leader ? 235 : hasM ? 565 : 405),
      buttonY,
      150,
      56,
      'Закрыть',
      () => this.closeModal(),
      { size: '17px' },
    );
    reg(cb.box, 103);
    reg(cb.txt, 104);
  }
  buildPass() {
    if (this.passMode === 'quests') return this.buildPassQuests();
    const c = this.content,
      add = (o) => {
        c.add(o);
        return o;
      },
      level = passLevel(seasonPass.xp),
      maxPage = Math.ceil(PASS_MAX_LEVEL / 4) - 1,
      page = Phaser.Math.Clamp(this.passPage || 0, 0, maxPage),
      firstTier = page * 4,
      progress = Phaser.Math.Clamp(seasonPass.xp / (PASS_MAX_LEVEL * PASS_XP_PER_LEVEL), 0, 1),
      trackX = [350, 566, 782, 998],
      premiumY = 154,
      freeY = 463,
      nodeY = 411;
    this.passPage = page;

    // Restrained in-game palette: slate panels, carved-wood trim, and a quiet chessboard pattern.
    add(this.add.rectangle(W / 2, (H - 90) / 2, W, H - 90, 0x171b22));
    add(this.add.rectangle(118, (H - 90) / 2, 236, H - 90, 0x222831).setStrokeStyle(4, 0x5b4636));
    const boardPattern = this.add.graphics();
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 21; col++) {
        if ((row + col) % 2 === 0) {
          boardPattern.fillStyle(row % 2 ? 0x8b5e3c : 0xead8b7, 0.075);
          boardPattern.fillRect(240 + col * 50, 150 + row * 50, 50, 50);
        }
      }
    }
    add(this.add.rectangle(758, 74, W - 236, 148, 0x263345).setStrokeStyle(3, 0x59677a));
    add(this.add.rectangle(758, 430, W - 236, 355, 0x202631).setStrokeStyle(3, 0x4a5261));
    add(this.add.rectangle(758, 260, W - 236, 177, 0x33313a).setStrokeStyle(3, 0x6a5947));
    add(boardPattern);

    // Season branding and XP bar.
    add(
      this.add.text(274, 29, 'АСТРАЛЬНЫЙ СЕЗОН · 60 УРОВНЕЙ', {
        fontFamily: 'Georgia, serif',
        fontSize: '31px',
        fontStyle: 'bold',
        color: '#e7dfca',
        stroke: '#171b22',
        strokeThickness: 7,
      }),
    );
    add(
      this.add.text(278, 57, 'ЕЖЕДНЕВНЫЕ · НЕДЕЛЬНЫЕ · СЕЗОННЫЕ КВЕСТЫ', {
        fontFamily: 'Georgia, serif',
        fontSize: '17px',
        color: '#c7ced9',
        stroke: '#171b22',
        strokeThickness: 4,
      }),
    );
    const xpBarX = 464,
      xpBarY = 86,
      xpBarW = 600;
    add(this.add.rectangle(xpBarX + xpBarW / 2, xpBarY, xpBarW, 22, 0x171b22).setStrokeStyle(4, 0x5b4636));
    add(
      this.add
        .rectangle(xpBarX + 4 + ((xpBarW - 8) * progress) / 2, xpBarY, (xpBarW - 8) * progress, 13, 0xc19850)
        .setOrigin(0.5),
    );
    add(
      this.add.text(
        xpBarX + xpBarW / 2,
        xpBarY,
        `${seasonPass.xp}/${PASS_MAX_LEVEL * PASS_XP_PER_LEVEL} ОПЫТА`,
        { fontFamily: 'Georgia, serif', fontSize: '16px', color: '#e7dfca', stroke: '#171b22', strokeThickness: 4 },
      ).setOrigin(0.5),
    );
    add(
      this.add
        .circle(1090, 85, 20, 0x272b31)
        .setStrokeStyle(3, 0xb08b4f),
    );
    add(
      this.add.text(1090, 85, String(level), {
        fontFamily: 'Georgia, serif',
        fontSize: '22px',
        color: '#e7dfca',
        stroke: '#171b22',
        strokeThickness: 5,
      }).setOrigin(0.5),
    );
    add(
      this.add.text(1090, 122, `КРИСТАЛЛЫ ${crystals}  ·  ЖЕТОНЫ ${tokens}`, {
        fontFamily: 'Georgia, serif',
        fontSize: '15px',
        color: '#d7c9a8',
        stroke: '#171b22',
        strokeThickness: 4,
      }).setOrigin(1, 0.5),
    );

    makeButton(this, 118, 610, 150, 34, 'КВЕСТЫ', () => {
      this.passMode = 'quests';
      this.show('pass');
    }, { fill: 0x40566b, hover: 0x51687e, stroke: 0x9a8055, size: '15px', parent: c });

    // Premium ticket panel.
    add(
      this.add.text(118, 35, 'ШАХМАТНЫЙ', {
        fontFamily: 'Georgia, serif',
        fontSize: '20px',
        color: '#d1b579',
        stroke: '#171b22',
        strokeThickness: 5,
      }).setOrigin(0.5),
    );
    add(
      this.add.text(118, 67, 'ПРОПУСК', {
        fontFamily: 'Georgia, serif',
        fontSize: '30px',
        color: '#e7dfca',
        stroke: '#171b22',
        strokeThickness: 7,
      }).setOrigin(0.5),
    );
    const ticket = this.add.graphics();
    ticket.fillStyle(0x35312b, 1);
    ticket.lineStyle(4, 0x9a8055, 1);
    ticket.fillRoundedRect(40, 105, 156, 82, 12);
    ticket.strokeRoundedRect(40, 105, 156, 82, 12);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        ticket.fillStyle((row + col) % 2 === 0 ? 0xead8b7 : 0x8b5e3c, 0.85);
        ticket.fillRect(49 + col * 22, 114 + row * 22, 22, 22);
      }
    }
    ticket.lineStyle(2, 0xd1b579, 0.8);
    ticket.strokeRoundedRect(45, 110, 144, 72, 8);
    add(ticket);
    add(
      this.add.image(118, 146, 'white_knight').setDisplaySize(67, 67).setAlpha(0.94),
    );
    add(
      this.add.text(118, 211, seasonPass.premium ? 'ПРЕМИУМ ОТКРЫТ' : 'ПРЕМИУМ-ДОРОЖКА', {
        fontFamily: 'Georgia, serif',
        fontSize: '17px',
        color: '#e7dfca',
        stroke: '#171b22',
        strokeThickness: 5,
      }).setOrigin(0.5),
    );
    makeButton(
      this,
      118,
      253,
      194,
      43,
      seasonPass.premium ? 'ОТКРЫТО' : `ОТКРЫТЬ · ${PASS_CRYSTAL_COST} КР.`,
      () => this.unlockPremiumWithCrystals(),
      {
        fill: seasonPass.premium ? 0x49634c : 0xa47e43,
        hover: seasonPass.premium ? 0x49634c : 0xb28d55,
        stroke: 0x2a2d32,
        color: '#f2ead9',
        tstroke: '#30281d',
        ts: 4,
        size: '15px',
        parent: c,
      },
    );
    makeButton(this, 118, 306, 194, 37, 'КУПИТЬ В ЯНДЕКСЕ', () => this.unlockPremiumWithYandex(), {
      fill: 0x40566b,
      hover: 0x51687e,
      stroke: 0x9a8055,
      size: '15px',
      parent: c,
    });
    add(this.add.rectangle(118, 362, 212, 4, 0x8b6c42));
    add(
      this.add.text(118, 401, 'БЕСПЛАТНО', {
        fontFamily: 'Georgia, serif',
        fontSize: '21px',
        color: '#d7c9a8',
        stroke: '#171b22',
        strokeThickness: 6,
      }).setOrigin(0.5),
    );
    const freeTicket = this.add.graphics();
    freeTicket.fillStyle(0x39352f, 1);
    freeTicket.lineStyle(3, 0x7b6b54, 1);
    freeTicket.fillRoundedRect(45, 432, 146, 74, 12);
    freeTicket.strokeRoundedRect(45, 432, 146, 74, 12);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        freeTicket.fillStyle((row + col) % 2 === 0 ? 0x8b5e3c : 0xead8b7, 0.85);
        freeTicket.fillRect(53 + col * 20, 440 + row * 20, 20, 20);
      }
    }
    add(freeTicket);
    add(this.add.image(118, 469, 'white_king').setDisplaySize(55, 55).setAlpha(0.9));
    add(
      this.add.text(118, 538, 'ОПЫТ ТОЛЬКО ЗА КВЕСТЫ', {
        fontFamily: 'Georgia, serif',
        fontSize: '14px',
        color: '#c7ced9',
        stroke: '#171b22',
        strokeThickness: 4,
      }).setOrigin(0.5),
    );

    // The tier path, node markers and page controls.
    add(this.add.rectangle(758, nodeY, 820, 15, 0x252a31).setStrokeStyle(3, 0x11151a));
    const pageProgress = Phaser.Math.Clamp((seasonPass.xp / PASS_XP_PER_LEVEL - firstTier) / 4, 0, 1);
    add(
      this.add
        .rectangle(348 + (820 * pageProgress) / 2, nodeY, 816 * pageProgress, 7, 0x9c7846)
        .setOrigin(0.5),
    );
    for (let col = 0; col < 4; col++) {
      const tierIndex = firstTier + col,
        tierLevel = tierIndex + 1,
        complete = tierLevel <= level,
        node = this.add.circle(trackX[col], nodeY, 28, complete ? 0x8c6f43 : 0x2d323a).setStrokeStyle(
          4,
          complete ? 0xc6a66a : 0x11151a,
        );
      add(node);
      add(
        this.add.text(trackX[col], nodeY, String(tierLevel), {
          fontFamily: 'Georgia, serif',
          fontSize: '24px',
          fontStyle: 'bold',
          color: '#e7dfca',
          stroke: '#171b22',
          strokeThickness: 5,
        }).setOrigin(0.5),
      );
    }
    makeButton(this, 264, nodeY, 42, 46, '‹', () => {
      this.passPage = Math.max(0, page - 1);
      this.show('pass');
    }, { fill: page === 0 ? 0x292d34 : 0x4a5261, stroke: 0x8b7552, size: '34px', parent: c });
    makeButton(this, 1165, nodeY, 42, 46, '›', () => {
      this.passPage = Math.min(maxPage, page + 1);
      this.show('pass');
    }, { fill: page === maxPage ? 0x292d34 : 0x4a5261, stroke: 0x8b7552, size: '34px', parent: c });
    add(
      this.add.text(758, 452, `НАГРАДЫ ${firstTier + 1}–${Math.min(firstTier + 4, PASS_MAX_LEVEL)} ИЗ ${PASS_MAX_LEVEL}`, {
        fontFamily: 'Georgia, serif',
        fontSize: '15px',
        color: '#c7ced9',
        stroke: '#171b22',
        strokeThickness: 4,
      }).setOrigin(0.5),
    );

    const drawRewardIcon = (x, y, reward) => {
      if (reward.kind === 'piece') {
        add(this.add.image(x, y, 'white_' + reward.amount).setDisplaySize(58, 58));
        return;
      }
      const g = this.add.graphics();
      if (reward.kind === 'crystals') {
        const gem = (gx, gy, size, color) => {
          g.fillStyle(color, 1);
          g.lineStyle(2, 0xffffff, 0.85);
          const pts = [
            { x: gx, y: gy - size },
            { x: gx + size * 0.75, y: gy - size * 0.25 },
            { x: gx + size * 0.58, y: gy + size * 0.55 },
            { x: gx, y: gy + size },
            { x: gx - size * 0.58, y: gy + size * 0.55 },
            { x: gx - size * 0.75, y: gy - size * 0.25 },
          ];
          g.fillPoints(pts, true);
          g.strokePoints(pts, true);
        };
        gem(x - 17, y + 8, 17, 0x668c69);
        gem(x + 16, y + 8, 17, 0x496c50);
        gem(x, y - 7, 23, 0x92a878);
      } else if (reward.kind === 'tokens') {
        g.fillStyle(0x57432d, 1);
        g.fillCircle(x, y + 5, 28);
        g.fillStyle(0xb08b4f, 1);
        g.fillCircle(x, y, 25);
        g.lineStyle(3, 0xd5c08e, 1);
        g.strokeCircle(x, y, 20);
        g.fillStyle(0xe0d0a7, 1);
        g.fillPoints(
          [
            { x, y: y - 14 },
            { x: x + 4, y: y - 4 },
            { x: x + 14, y },
            { x: x + 4, y: y + 4 },
            { x, y: y + 14 },
            { x: x - 4, y: y + 4 },
            { x: x - 14, y },
            { x: x - 4, y: y - 4 },
          ],
          true,
        );
      } else {
        // A carved chess-piece cache emblem, drawn to match the board-themed season.
        g.fillStyle(0x3b3025, 1);
        g.fillRoundedRect(x - 32, y - 1, 64, 42, 8);
        g.fillStyle(0x786042, 1);
        g.fillRoundedRect(x - 35, y - 13, 70, 22, 8);
        g.fillStyle(0xc9b78d, 1);
        g.fillRoundedRect(x - 6, y - 5, 12, 29, 5);
        g.lineStyle(3, 0xd5c08e, 1);
        g.strokeRoundedRect(x - 35, y - 13, 70, 56, 10);
        g.fillStyle(0xe0d0a7, 1);
        g.fillRoundedRect(x - 3, y - 34, 6, 19, 2);
        g.fillRoundedRect(x - 11, y - 28, 22, 5, 2);
        g.fillCircle(x, y - 10, 6);
        g.fillRoundedRect(x - 14, y - 3, 28, 5, 2);
        g.fillRoundedRect(x - 18, y + 5, 36, 6, 2);
      }
      add(g);
    };
    const renderCard = (tierIndex, col, track, reward, y, cardH) => {
      const x = trackX[col],
        isPremium = track === 'p',
        status = passRewardStatus(track, tierIndex, seasonPass),
        claimed = status === 'claimed',
        unlocked = status === 'claimable',
        color = isPremium ? 0x7d8791 : 0xc3ad82,
        darkColor = isPremium ? 0x303a47 : 0x4c4033,
        label = reward.kind === 'astral'
          ? 'АСТРАЛЬНЫЙ СУНДУК'
          : reward.kind === 'piece'
            ? 'АМАЗОНКА'
            : `+${reward.amount} ${reward.kind === 'crystals' ? 'КРИСТАЛЛОВ' : 'ЖЕТОНОВ'}`;
      const cardFrame = this.add
        .rectangle(x, y + cardH / 2, 190, cardH, darkColor)
        .setStrokeStyle(5, 0x171b22)
        .setInteractive({ useHandCursor: true });
      cardFrame.on('pointerdown', () => this.claimPassReward(track, tierIndex));
      add(cardFrame);
      add(
        this.add
          .rectangle(x, y + cardH / 2 - 3, 180, cardH - 10, color)
          .setStrokeStyle(3, isPremium ? 0xb6b9b8 : 0xe0d0ad),
      );
      add(this.add.triangle(x, y + 15, 0, 18, 18, 0, 36, 18, isPremium ? 0xd0d3d1 : 0xe1d4b9, 0.55));
      drawRewardIcon(x, y + (cardH > 170 ? 61 : 47), reward);
      add(
        this.add.text(x, y + (cardH > 170 ? 112 : 88), label, {
          fontFamily: 'Georgia, serif',
          fontSize: reward.kind === 'astral' ? '12px' : '15px',
          fontStyle: 'bold',
          color: '#2a2b2c',
          stroke: isPremium ? '#c6c4ba' : '#e7d8b8',
          strokeThickness: 5,
        }).setOrigin(0.5),
      );
      if (!unlocked && !claimed) {
        const lock = this.add.graphics();
        lock.fillStyle(0xd7c9a8, 1);
        lock.lineStyle(2, 0x4c4033, 1);
        lock.fillCircle(x - 75, y + 20, 17);
        lock.strokeCircle(x - 75, y + 20, 17);
        lock.fillStyle(0x34302a, 1);
        lock.fillRoundedRect(x - 81, y + 17, 12, 10, 3);
        lock.lineStyle(3, 0x34302a, 1);
        lock.beginPath();
        lock.arc(x - 75, y + 16, 5, Math.PI, 0, false);
        lock.strokePath();
        add(lock);
      }
      if (claimed) {
        add(this.add.circle(x + 75, y + 20, 14, 0x49634c).setStrokeStyle(3, 0xaebf91));
        add(this.add.text(x + 75, y + 19, '✓', { fontSize: '18px', color: '#ffffff' }).setOrigin(0.5));
      }
      makeButton(
        this,
        x,
        y + cardH - 19,
        148,
        30,
        status === 'claimed'
          ? 'ПОЛУЧЕНО'
          : status === 'claimable'
            ? 'ЗАБРАТЬ'
            : status === 'premium-locked'
              ? 'ПРЕМИУМ'
              : `НУЖЕН УР. ${tierIndex + 1}`,
        () => this.claimPassReward(track, tierIndex),
        {
          fill: claimed ? 0x49634c : unlocked ? 0x9b7847 : 0x3c3a36,
          hover: unlocked ? 0xb28d55 : 0x3c3a36,
          stroke: claimed ? 0x9ba783 : 0x282724,
          size: '14px',
          color: '#ffffff',
          tstroke: '#282724',
          ts: 3,
          parent: c,
        },
      );
    };

    for (let col = 0; col < 4; col++) {
      const tierIndex = firstTier + col;
      if (tierIndex >= PASS_MAX_LEVEL) continue;
      renderCard(tierIndex, col, 'p', PASS_REWARDS.premium[tierIndex], premiumY, 180);
      renderCard(tierIndex, col, 'f', PASS_REWARDS.free[tierIndex], freeY, 154);
    }
    if (this.passMessage) {
      add(
        this.add.text(758, 644, this.passMessage, {
          fontFamily: 'Georgia, serif',
          fontSize: '18px',
          color: '#d7c9a8',
          stroke: '#171b22',
          strokeThickness: 5,
        }).setOrigin(0.5),
      );
    }
    if (!seasonPass.premium && !this._premiumRestore) {
      this._premiumRestore = true;
      void ownsYandexProduct(PREMIUM_PRODUCT_ID)
        .then((ownedProduct) => {
          if (ownedProduct && !seasonPass.premium) {
            seasonPass.premium = true;
            savePass();
            if (this.tab === 'pass') this.show('pass');
          }
        })
        .finally(() => {
          this._premiumRestore = false;
        });
    }
    if (this.astralReveal) this.showAstralChestReveal();
  }
  buildPassQuests() {
    const c = this.content,
      add = (object) => { c.add(object); return object; },
      columns = [285, 640, 995],
      categories = [
        ['daily', 'ЕЖЕДНЕВНЫЕ', 'Сбрасываются ежедневно'],
        ['weekly', 'ЕЖЕНЕДЕЛЬНЫЕ', 'Сбрасываются каждый понедельник'],
        ['season', 'НА ВЕСЬ ПРОПУСК', 'Прогресс сохраняется до конца сезона'],
      ];
    add(this.add.rectangle(W / 2, (H - 90) / 2, W, H - 90, 0x171b22));
    add(this.add.rectangle(W / 2, 78, W - 80, 118, 0x263345).setStrokeStyle(3, 0x59677a));
    add(this.add.text(78, 34, 'КВЕСТЫ БОЕВОГО ПРОПУСКА', {
      fontFamily: 'Georgia, serif', fontSize: '29px', fontStyle: 'bold',
      color: '#e7dfca', stroke: '#171b22', strokeThickness: 6,
    }));
    add(this.add.text(80, 72, `60 уровней · ${PASS_XP_PER_LEVEL} опыта за уровень · опыт дают победы и квесты`, {
      fontFamily: 'Georgia, serif', fontSize: '17px', color: '#c7ced9',
      stroke: '#171b22', strokeThickness: 4,
    }));
    add(this.add.text(80, 115, `Уровень ${passLevel(seasonPass.xp)} / ${PASS_MAX_LEVEL}   ·   ${seasonPass.xp} / ${PASS_MAX_LEVEL * PASS_XP_PER_LEVEL} XP`, {
      fontFamily: 'Georgia, serif', fontSize: '17px', color: '#d7c9a8',
      stroke: '#171b22', strokeThickness: 4,
    }));
    makeButton(this, 118, 610, 150, 34, 'НАГРАДЫ', () => {
      this.passMode = 'rewards';
      this.show('pass');
    }, { fill: 0x40566b, hover: 0x51687e, stroke: 0x9a8055, size: '15px', parent: c });

    for (let column = 0; column < categories.length; column++) {
      const [category, heading, subtitle] = categories[column],
        x = columns[column],
        quests = PASS_QUESTS[category];
      add(this.add.text(x, 174, heading, {
        fontFamily: 'Georgia, serif', fontSize: '19px', fontStyle: 'bold',
        color: category === 'season' ? '#d9b7ff' : '#e7dfca',
        stroke: '#171b22', strokeThickness: 5,
      }).setOrigin(0.5));
      add(this.add.text(x, 198, subtitle, {
        fontFamily: 'Georgia, serif', fontSize: '12px', color: '#aeb8c6',
        stroke: '#171b22', strokeThickness: 3,
      }).setOrigin(0.5));
      quests.forEach((quest, index) => {
        const y = 216 + index * 94,
          status = passQuestStatus(seasonPass.quests, category, quest.id),
          panel = this.add.rectangle(x, y + 40, 326, 86, 0x252c38).setStrokeStyle(3, status.complete && !status.claimed ? 0xd1ad63 : 0x4a5261);
        add(panel);
        add(this.add.text(x, y + 10, quest.title, {
          fontFamily: 'Georgia, serif', fontSize: '14px', fontStyle: 'bold',
          color: '#f1eadb', stroke: '#171b22', strokeThickness: 4,
          wordWrap: { width: 292 }, align: 'center',
        }).setOrigin(0.5));
        add(this.add.text(x, y + 31, `${status.progress} / ${quest.target}   ·   +${quest.xp} XP`, {
          fontFamily: 'Georgia, serif', fontSize: '12px', color: '#d7c9a8',
          stroke: '#171b22', strokeThickness: 3,
        }).setOrigin(0.5));
        const barW = 270,
          ratio = Math.min(1, status.progress / quest.target);
        add(this.add.rectangle(x, y + 46, barW, 5, 0x171b22));
        if (ratio > 0) add(this.add.rectangle(x - barW / 2 + (barW * ratio) / 2, y + 46, barW * ratio, 3, status.complete ? 0x8cbf89 : 0x9c7846));
        makeButton(this, x, y + 66, 144, 23,
          status.claimed ? 'ПОЛУЧЕНО' : status.complete ? 'ЗАБРАТЬ XP' : 'ВЫПОЛНЯЕТСЯ',
          () => this.claimPassQuest(category, quest.id),
          {
            fill: status.claimed ? 0x49634c : status.complete ? 0x9b7847 : 0x3c3a36,
            hover: status.complete && !status.claimed ? 0xb28d55 : 0x3c3a36,
            stroke: status.claimed ? 0x9ba783 : 0x282724,
            size: '13px', color: '#ffffff', tstroke: '#282724', ts: 3, parent: c,
          },
        );
      });
    }
    if (this.passMessage) add(this.add.text(W / 2, 607, this.passMessage, {
      fontFamily: 'Georgia, serif', fontSize: '15px', color: '#ffe08a',
      stroke: '#171b22', strokeThickness: 4,
    }).setOrigin(0.5));
  }
  claimPassQuest(category, questId) {
    const result = claimPassQuest(seasonPass.quests, category, questId);
    if (!result) {
      this.passMessage = 'Квест ещё не выполнен или награда уже получена';
      SFX.play('deny');
      this.show('pass');
      return;
    }
    seasonPass.quests = result.quests;
    awardPassXp(result.xp);
    this.passMessage = `Квест завершён: +${result.xp} XP`;
    SFX.play('reveal');
    this.show('pass');
  }
  showAstralChestReveal() {
    const prize = this.astralReveal;
    if (!prize) return;
    this.astralReveal = null;
    const root = this.add.container(0, 0),
      add = (object) => { root.add(object); return object; },
      veil = this.add.rectangle(W / 2, H / 2, 1800, 1000, 0x090d18, 0.88).setInteractive();
    this.content.add(root);
    add(veil);
    add(this.add.rectangle(W / 2, H / 2, 620, 510, 0x202938).setStrokeStyle(4, 0x9a8055));
    const title = add(this.add.text(W / 2, 145, 'АСТРАЛЬНЫЙ СУНДУК', {
      fontFamily: 'Georgia, serif', fontSize: '30px', fontStyle: 'bold',
      color: '#f2dfb4', stroke: '#171b22', strokeThickness: 7,
    }).setOrigin(0.5).setAlpha(0));
    const aura = add(this.add.circle(W / 2, 346, 114, 0x9f75e8, 0.14).setStrokeStyle(3, 0xd8c2ff, 0.8));
    const chest = this.add.container(W / 2, 352);
    root.add(chest);
    const body = this.add.graphics();
    body.fillStyle(0x7a4d31, 1); body.lineStyle(5, 0x35251d, 1);
    body.fillRoundedRect(-96, -8, 192, 103, 12); body.strokeRoundedRect(-96, -8, 192, 103, 12);
    body.fillStyle(0xd7a943, 1); body.fillRect(-68, -5, 18, 94); body.fillRect(50, -5, 18, 94);
    body.lineStyle(3, 0x694617, 1); body.strokeRect(-68, -5, 18, 94); body.strokeRect(50, -5, 18, 94);
    chest.add(body);
    const lid = this.add.container(0, -48), lidArt = this.add.graphics();
    lidArt.fillStyle(0x9a673d, 1); lidArt.lineStyle(5, 0x35251d, 1);
    lidArt.fillRoundedRect(-104, -25, 208, 54, 14); lidArt.strokeRoundedRect(-104, -25, 208, 54, 14);
    lidArt.fillStyle(0xd7a943, 1); lidArt.fillRect(-66, -22, 18, 48); lidArt.fillRect(48, -22, 18, 48);
    lid.add(lidArt); chest.add(lid);
    const rewardText = prize.kind === 'crystals'
      ? `+${prize.amount} КРИСТАЛЛ${prize.amount === 1 ? '' : prize.amount < 5 ? 'А' : 'ОВ'}`
      : `+${prize.amount} ЖЕТОНОВ`;
    const rewardLabel = add(this.add.text(W / 2, 475, `${prize.rarity} · ${rewardText}`, {
      fontFamily: 'Georgia, serif', fontSize: '22px', fontStyle: 'bold',
      color: '#e5d7ff', stroke: '#171b22', strokeThickness: 6,
    }).setOrigin(0.5).setAlpha(0));
    const stars = [];
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10,
        star = this.add.star(W / 2, 340, 4, 5, 11, 0xffd166).setAlpha(0);
      add(star); stars.push({ star, angle });
    }
    this.tweens.add({ targets: chest, y: 326, duration: 480, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: aura, scale: 1.16, alpha: 0.28, duration: 620, yoyo: true, repeat: 2, ease: 'Sine.easeInOut' });
    this.tweens.add({
      targets: lid, y: -108, angle: -12, duration: 420, delay: 450, ease: 'Back.easeOut',
      onStart: () => SFX.play('reveal'),
    });
    stars.forEach(({ star, angle }) => {
      this.tweens.add({
        targets: star,
        x: W / 2 + Math.cos(angle) * 190,
        y: 340 + Math.sin(angle) * 135,
        alpha: 1, scale: 1.2, duration: 550, delay: 500, yoyo: true, ease: 'Cubic.easeOut',
      });
    });
    this.tweens.add({ targets: [title, rewardLabel], alpha: 1, duration: 360, delay: 620 });
    makeButton(this, W / 2, 565, 190, 42, 'ПРОДОЛЖИТЬ', () => {
      this.show('pass');
    }, { fill: 0x7a5bad, hover: 0x9271ca, stroke: 0xd8c2ff, size: '17px', parent: root });
  }
  claimPassReward(track, index) {
    const reward = PASS_REWARDS[track === "p" ? "premium" : "free"]?.[index],
      key = `${track}${index + 1}`,
      status = passRewardStatus(track, index, seasonPass);
    if (!reward || status === "missing") return;
    if (status !== "claimable") {
      this.passMessage =
        status === "level-locked"
          ? `Награда откроется на уровне ${index + 1}`
          : status === "premium-locked"
            ? "Сначала откройте премиальную дорожку"
            : "Эта награда уже получена";
      SFX.play("deny");
      this.show("pass");
      return;
    }
    seasonPass.claims.push(key);
    if (reward.kind === "tokens") {
      tokens += reward.amount;
      saveTokens();
      this.passMessage = `Получено ${reward.amount} жетонов`;
    } else if (reward.kind === "crystals") {
      crystals += reward.amount;
      saveCrystals();
      this.passMessage = `Получено ${reward.amount} кристаллов`;
    } else if (reward.kind === "piece") {
      owned.add(reward.amount);
      saveOwned();
      syncAchievementMilestones(this);
      this.passMessage = `Новая фигура: ${TYPES[reward.amount]?.name || reward.amount}`;
    } else {
      const prize = rollAstralReward();
      prize.amount *= reward.amount;
      if (prize.kind === "crystals") {
        crystals += prize.amount;
        saveCrystals();
      } else {
        tokens += prize.amount;
        saveTokens();
      }
      this.astralReveal = prize;
      SFX.play("crate");
    }
    savePass();
    if (reward.kind !== "astral") SFX.play("reveal");
    this.show("pass");
  }
  unlockPremiumWithCrystals() {
    if (seasonPass.premium) return;
    if (crystals < PASS_CRYSTAL_COST) {
      this.passMessage = `Не хватает ${PASS_CRYSTAL_COST - crystals} кристаллов`;
      SFX.play("deny");
      this.show("pass");
      return;
    }
    crystals -= PASS_CRYSTAL_COST;
    seasonPass.premium = true;
    saveCrystals();
    savePass();
    this.passMessage = "Премиальная дорожка открыта";
    SFX.play("reveal");
    this.show("pass");
  }
  async unlockPremiumWithYandex() {
    if (seasonPass.premium) return;
    const purchase = await buyYandexProduct(PREMIUM_PRODUCT_ID);
    if (!purchase.ok || !(await ownsYandexProduct(PREMIUM_PRODUCT_ID))) {
      this.passMessage = "Покупка не подтверждена. Награда не выдана.";
      this.show("pass");
      return;
    }
    seasonPass.premium = true;
    savePass();
    this.passMessage = "Премиальная дорожка открыта через Яндекс Игры";
    this.show("pass");
  }
  async watchRewardAd() {
    if (this.adBusy) return;
    const remaining = seasonPass.adClaimAt + AD_COOLDOWN_MS - Date.now();
    if (remaining > 0) {
      this.shopMessage = `Следующая награда через ${Math.ceil(remaining / 3600000)} ч.`;
      this.show("shop");
      return;
    }
    this.adBusy = true;
    this.shopMessage = "Загрузка рекламы…";
    this.show("shop");
    const result = await showYandexRewardedVideo(() => {
      if (Date.now() < seasonPass.adClaimAt + AD_COOLDOWN_MS) return;
      crystals += AD_CRYSTAL_REWARD;
      seasonPass.adClaimAt = Date.now();
      saveCrystals();
      savePass();
      this.shopMessage = `За просмотр получено ${AD_CRYSTAL_REWARD} кристаллов`;
    });
    this.adBusy = false;
    if (!result.available)
      this.shopMessage = "Реклама доступна только в Яндекс Играх";
    else if (!result.rewarded)
      this.shopMessage = "Просмотр не завершён — награда не выдана";
    this.show("shop");
  }
  buildShop() {
    const c = this.content,
      add = (o) => {
        c.add(o);
        return o;
      };
    add(magicText(this, W / 2, 34, 'Мастерская', { fontSize: '42px' }).setOrigin(0.5));
    add(
      this.add.text(36, 72, `Жетоны: ${tokens}  ·  Кристаллы: ${crystals}`, {
        fontFamily: 'Georgia, serif',
        fontSize: '23px',
        color: '#e8d7ff',
        stroke: '#000',
        strokeThickness: 5,
      }),
    );
    const adRemaining = Math.max(0, seasonPass.adClaimAt + AD_COOLDOWN_MS - Date.now()),
      adLabel = this.adBusy
        ? 'Загрузка рекламы…'
        : adRemaining > 0
          ? `Реклама · через ${Math.ceil(adRemaining / 3600000)} ч.`
          : `Смотреть рекламу · +${AD_CRYSTAL_REWARD} ✦`;
    makeButton(this, W / 2 + 200, 69, 300, 42, adLabel, () => this.watchRewardAd(), {
      fill: adRemaining > 0 || this.adBusy ? 0x2a2f3d : 0x3e6a83,
      hover: adRemaining > 0 || this.adBusy ? 0x2a2f3d : 0x4e86a5,
      stroke: 0x9dddf3,
      size: '17px',
      parent: c,
    });
    if (this.shopMessage && this.shopMode !== 'book') {
      add(this.add.text(W / 2, 157, this.shopMessage, { fontSize: '17px', color: '#ffe08a' }).setOrigin(0.5));
    }
    [
      ['box', 'Ящик', 200],
      ['craft', 'Крафт', 440],
      ['book', 'Рецепты', 680],
      ['master', 'Мастерство', 920],
    ].forEach(([k, label, bx]) => {
      const on = this.shopMode === k;
      makeButton(
        this,
        bx,
        118,
        220,
        44,
        label,
        () => {
          if (this.shopMode !== k) this.scrollY = 0;
          this.shopMode = k;
          this.show('shop');
        },
        { fill: on ? 0x34436b : 0x232a3a, stroke: on ? 0xffd166 : 0x4a5265, size: '24px', parent: c },
      );
    });
    if (this.shopMode === 'craft') {
      this.buildCraft();
      return;
    }
    if (this.shopMode === 'book') {
      this.buildBook();
      return;
    }
    if (this.shopMode === 'master') {
      this.buildMaster();
      return;
    }
    const cx = W / 2 - 250,
      cy = 300;
    add(this.add.ellipse(cx, cy + 105, 300, 44, 0x000000, 0.3));
    this.crate = this.add.container(cx, cy);
    const g = this.add.graphics();
    drawCrate(g, 0, 0, 2.2);
    this.crate.add(g);
    add(this.crate);
    this.tweens.add({
      targets: this.crate,
      y: cy - 8,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    add(
      this.add
        .text(cx, cy + 142, 'Ящик фигур', { fontFamily: 'Georgia, serif', fontSize: '26px', color: '#f4f7fb' })
        .setOrigin(0.5),
    );
    const can = tokens >= BOX_COST && !this.busyBox;
    makeButton(
      this,
      cx,
      cy + 206,
      380,
      70,
      can ? 'Открыть за ' + BOX_COST + ' жетонов' : 'Нужно ' + BOX_COST + ' жетонов',
      () => this.openBox(),
      {
        fill: can ? 0xf2b01e : 0x2a2f3d,
        hover: can ? 0xffc84a : 0x2a2f3d,
        stroke: can ? 0x7a4a00 : 0x4a5265,
        size: '26px',
        color: can ? '#ffffff' : '#8b93a5',
        tstroke: '#6b3d00',
        ts: can ? 5 : 0,
        parent: c,
      },
    );
    const rx = W / 2 + 260,
      ry = cy + 10;
    if (this.reveal) {
      const rv = this.reveal;
      const rewards = rv.rewards || [rv];
      const rewardText = (reward) => reward.kind === 'leader'
        ? 'НОВЫЙ ГЛАВАРЬ!'
        : reward.isNew
        ? 'НОВАЯ ФИГУРА!'
        : reward.master
          ? 'МАСТЕРСТВО!'
          : reward.maxed
            ? 'Уже мастер: +1 жетон'
            : MASTER[reward.type]
              ? 'Повтор ' + reward.dup + '/' + masteryCardsNeeded(reward.type)
              : 'Уже есть (повтор)';
      const single = rewards.length === 1 ? rewards[0] : null;
      const title = single ? rewardText(single) : 'ДВОЙНОЙ ВЫПАД!';
      add(
        this.add
          .text(rx, ry - 190, title, {
            fontFamily: 'Georgia, serif',
            fontSize: '30px',
            color: single?.isNew ? '#7be39a' : single?.master ? '#e0a8ff' : rv.double ? '#ffd166' : '#c7ced9',
            stroke: '#000',
            strokeThickness: 5,
          })
          .setOrigin(0.5),
      );
      const rc = this.add.container(rx, ry);
      const prev = this.content;
      this.content = rc;
      rewards.forEach((reward, index) => {
        const doubled = rewards.length > 1;
        const x = doubled ? (index === 0 ? -108 : 108) : 0;
        const w = doubled ? 192 : 220;
        const h = doubled ? 220 : 260;
        if (reward.kind === 'leader') this.leaderCard(x, 0, w, h, reward.type, { plain: true });
        else this.card(x, 0, w, h, reward.type, { plain: true });
        if (doubled) {
          const rarity = reward.kind === 'leader' ? LEADER_RARITY[reward.type] : TYPES[reward.type].rarity || 0;
          rc.add(this.add.text(x, 126, RARITY_NAMES[rarity], {
            fontFamily: 'Georgia, serif', fontSize: '16px', color: RARITY_CSS[rarity],
          }).setOrigin(0.5));
          rc.add(this.add.text(x, 148, rewardText(reward), {
            fontSize: '13px', color: reward.isNew ? '#7be39a' : reward.master ? '#e0a8ff' : '#d5dbe6',
          }).setOrigin(0.5));
        }
      });
      this.content = prev;
      add(rc);
      if (single) {
        const rarity = single.kind === 'leader' ? LEADER_RARITY[single.type] : TYPES[single.type].rarity || 0;
        add(
          this.add
            .text(rx, ry + 152, RARITY_NAMES[rarity], {
              fontFamily: 'Georgia, serif',
              fontSize: '26px',
              color: RARITY_CSS[rarity],
              stroke: '#000',
              strokeThickness: 5,
            })
            .setOrigin(0.5),
        );
      }
      if (this.popReveal) {
        this.popReveal = false;
        rc.setScale(0.2);
        rc.setAlpha(0);
        this.tweens.add({ targets: rc, scale: 1, alpha: 1, duration: 420, ease: 'Back.easeOut' });
        this.cameras.main.flash(180, 255, 240, 160);
      }
    } else {
      add(this.add.rectangle(rx, ry, 220, 260, 0x1a2133).setStrokeStyle(4, 0x3b4666));
      add(
        this.add
          .text(rx, ry, '?', { fontFamily: 'Georgia, serif', fontSize: '110px', color: '#3b4666' })
          .setOrigin(0.5),
      );
    }
    add(this.add.rectangle(W / 2, 612, 1180, 104, 0x1b2232).setStrokeStyle(3, 0x3b4666));
    {
      const tp = {};
      ALL.filter((t) => !TYPES[t].craftOnly).forEach((t) => {
        const r = TYPES[t].rarity || 0,
          w = RARITY_WEIGHTS[r] * (t === 'wall' ? 0.4 : 1);
        tp[r] = (tp[r] || 0) + w;
      });
      const tot = Object.values(tp).reduce((s, x) => s + x, 0);
      const ch = Object.keys(tp)
        .map(Number)
        .sort((x, y) => x - y)
        .map((r) => RARITY_NAMES[r] + ' ' + Math.round((tp[r] / tot) * 100) + '%')
        .join(' · ');
      add(
        this.add
          .text(
            W / 2,
            612,
            'Жетоны: ' +
              TOKENS_MIN +
              '–' +
              TOKENS_MAX +
              ' за победу, ' +
              LOSS_TOK_MIN +
              '–' +
              LOSS_TOK_MAX +
              ' за поражение. Новая фигура даётся и за каждые 100 ELO.\nДля мастерства нужно 2–4 повтора: чем выше редкость, тем меньше.\nШанс получить 2 карточки из ящика: 25%. Главари выпадают вдвое реже обычной фигуры той же редкости; повторно получить уже открытого главаря нельзя. Шансы фигур: ' +
              ch,
            { fontSize: '19px', color: '#d5dbe6', align: 'center', lineSpacing: 4, wordWrap: { width: 1150 } },
          )
          .setOrigin(0.5),
      );
    }
  }
  buildCraft() {
    const c = this.content,
      add = (o) => {
        c.add(o);
        return o;
      };
    if (this.craftMsg)
      add(
        this.add
          .text(W - 36, 74, this.craftMsg, {
            fontFamily: 'Georgia, serif',
            fontSize: '20px',
            color: '#7be39a',
            stroke: '#000',
            strokeThickness: 4,
          })
          .setOrigin(1, 0.5),
      );
    this.craftSel = this.craftSel.filter((t) => owned.has(t)).slice(0, 2);
    const sel = this.craftSel,
      idx = sel.length === 2 ? findRecipe(sel[0], sel[1]) : -1;
    const slot = (x, t) => {
      add(this.add.rectangle(x, 225, 132, 132, 0x1b2232).setStrokeStyle(4, t ? 0xffd166 : 0x3b4666));
      if (t) {
        const im = this.add.image(x, 214, 'white_' + spriteOf(t));
        fitIcon(im, 84);
        add(im);
        add(this.add.text(x, 282, TYPES[t].name, { fontSize: '15px', color: '#e8ecf3' }).setOrigin(0.5));
      } else add(this.add.text(x, 225, '+', { fontSize: '54px', color: '#3b4666' }).setOrigin(0.5));
    };
    slot(W / 2 - 300, sel[0]);
    slot(W / 2 - 110, sel[1]);
    add(
      this.add
        .text(W / 2 - 205, 225, '+', { fontFamily: 'Georgia, serif', fontSize: '40px', color: '#ffd166' })
        .setOrigin(0.5),
    );
    add(
      this.add
        .text(W / 2 + 40, 225, '→', { fontFamily: 'Georgia, serif', fontSize: '44px', color: '#ffd166' })
        .setOrigin(0.5),
    );
    add(
      this.add.rectangle(W / 2 + 190, 225, 132, 132, 0x1b2232).setStrokeStyle(4, idx >= 0 ? 0xffd166 : 0x3b4666),
    );
    let status,
      statusCol = '#c7ced9',
      can = false,
      cost = 0;
    if (sel.length < 2) status = 'Выберите две фигуры из списка ниже';
    else if (idx < 0) {
      status = 'Эти фигуры не соединяются';
      statusCol = '#ff9a9a';
      add(this.add.text(W / 2 + 190, 225, '✕', { fontSize: '60px', color: '#ff6a6a' }).setOrigin(0.5));
    } else {
      const rec = RECIPES[idx];
      cost = craftCost(rec.res);
      if (knownRecipes.has(idx)) {
        const im = this.add.image(W / 2 + 190, 214, 'white_' + spriteOf(rec.res));
        fitIcon(im, 84);
        add(im);
        add(
          this.add
            .text(W / 2 + 190, 282, TYPES[rec.res].name, { fontSize: '15px', color: '#e8ecf3' })
            .setOrigin(0.5),
        );
      } else
        add(
          this.add
            .text(W / 2 + 190, 225, '?', { fontFamily: 'Georgia, serif', fontSize: '80px', color: '#ffd166' })
            .setOrigin(0.5),
        );
      if (owned.has(rec.res)) {
        status = 'Эта фигура у вас уже есть';
        statusCol = '#ffb4b4';
      } else if (tokens < cost) {
        status = 'Подходящая комбинация! Нужно жетонов: ' + cost;
        statusCol = '#ffe08a';
      } else {
        status = 'Подходящая комбинация! Стоимость: ' + cost + ' жетонов';
        statusCol = '#7be39a';
        can = true;
      }
    }
    add(
      this.add
        .text(W / 2, 330, status, {
          fontFamily: 'Georgia, serif',
          fontSize: '22px',
          color: statusCol,
          stroke: '#000',
          strokeThickness: 3,
        })
        .setOrigin(0.5),
    );
    makeButton(this, W / 2, 372, 340, 48, can ? 'Скрафтить · ' + cost : 'Скрафтить', () => this.craftNow(), {
      fill: can ? 0x2f6b45 : 0x2a2f3d,
      hover: can ? 0x3c8458 : 0x2a2f3d,
      stroke: can ? 0x7be39a : 0x4a5265,
      size: '22px',
      color: can ? '#ffffff' : '#8b93a5',
      parent: c,
    });
    add(
      this.add.text(
        36,
        398,
        'Выберите две фигуры (можно одну дважды). Одна из них исчезнет, если она не стартовая.',
        { fontSize: '19px', color: '#b3bccb' },
      ),
    );
    const list = ALL.filter((t) => owned.has(t));
    list.forEach((t, i) => {
      const col = i % 11,
        row = Math.floor(i / 11),
        x = W / 2 + (col - 5) * 106,
        y = 462 + row * 80,
        on = sel.includes(t);
      const bg = this.add
        .rectangle(x, y, 100, 74, on ? 0x4a5a78 : 0x2f3a55)
        .setStrokeStyle(on ? 4 : 2, on ? 0xffd166 : 0x59637a)
        .setInteractive({ useHandCursor: true });
      add(bg);
      const im = this.add.image(x, y - 8, 'white_' + spriteOf(t));
      fitIcon(im, 40);
      add(im);
      add(
        this.add
          .text(x, y + 26, TYPES[t].name, {
            fontSize: Math.max(10, Math.min(12, Math.floor((92 / TYPES[t].name.length) * 1.5))) + 'px',
            color: '#e8ecf3',
          })
          .setOrigin(0.5),
      );
      add(this.add.rectangle(x, y - 34, 92, 4, RARITY_COLORS[TYPES[t].rarity || 0]));
      bg.on('pointerdown', () => {
        SFX.play('select');
        const cnt = this.craftSel.filter((q) => q === t).length;
        if (cnt === 1 && this.craftSel.length === 1) this.craftSel.push(t);
        else if (cnt > 0) this.craftSel = this.craftSel.filter((q) => q !== t);
        else {
          this.craftSel.push(t);
          if (this.craftSel.length > 2) this.craftSel.shift();
        }
        this.craftMsg = '';
        this.show('shop');
      });
    });
  }
  buildBook() {
    const c = this.content,
      add = (o) => {
        c.add(o);
        return o;
      };
    add(
      this.add
        .text(W - 36, 156, 'Открыто рецептов: ' + knownRecipes.size + ' из ' + RECIPES.length, {
          fontFamily: 'Georgia, serif',
          fontSize: '20px',
          color: '#ffd166',
          stroke: '#000',
          strokeThickness: 4,
        })
        .setOrigin(1, 0.5),
    );
    add(
      this.add.text(36, 156, 'Прокрутите список, чтобы просмотреть рецепты', {
        fontFamily: 'Georgia, serif',
        fontSize: '17px',
        color: '#c7ced9',
      }),
    );

    const VX = 20,
      VY = 178,
      VW = W - 40,
      VH = 438,
      list = this.add.container(0, 0),
      addRow = (o) => {
        list.add(o);
        return o;
      };
    this.view = { x: VX, y: VY, w: VW, h: VH };
    add(list);
    if (this.maskG && this.maskG.scene) this.maskG.destroy();
    const mask = this.make.graphics({ x: 0, y: 0, add: false });
    mask.fillStyle(0xffffff);
    mask.fillRect(VX, VY, VW, VH);
    this.maskG = mask;
    list.setMask(mask.createGeometryMask());

    RECIPES.forEach((rec, i) => {
      const y = VY + 48 + i * 96,
        known = knownRecipes.has(i);
      addRow(this.add.rectangle(W / 2, y, 1220, 86, 0x1b2232).setStrokeStyle(3, known ? 0x7be39a : 0x3b4666));
      const icon = (type, x) => {
        if (known) {
          const image = this.add.image(x, y - 8, 'white_' + spriteOf(type));
          fitIcon(image, 54);
          addRow(image);
          addRow(this.add.text(x, y + 32, TYPES[type].name, { fontSize: '13px', color: '#c7ced9' }).setOrigin(0.5));
        } else {
          addRow(
            this.add
              .text(x, y, '?', { fontFamily: 'Georgia, serif', fontSize: '44px', color: '#3b4666' })
              .setOrigin(0.5),
          );
        }
      };
      icon(rec.a, 110);
      addRow(this.add.text(190, y - 8, '+', { fontFamily: 'Georgia, serif', fontSize: '34px', color: '#ffd166' }).setOrigin(0.5));
      icon(rec.b, 270);
      addRow(this.add.text(350, y - 8, '→', { fontFamily: 'Georgia, serif', fontSize: '34px', color: '#ffd166' }).setOrigin(0.5));
      icon(rec.res, 430);
      if (known) {
        const result = TYPES[rec.res];
        addRow(this.add.text(500, y - 24, result.name, {
          fontFamily: 'Georgia, serif', fontSize: '24px', color: '#f4f7fb',
        }).setOrigin(0, 0.5));
        addRow(this.add.text(720, y - 24, '◆ ' + RARITY_NAMES[result.rarity || 0] + ' · цена крафта ' + craftCost(rec.res), {
          fontSize: '18px', color: RARITY_CSS[result.rarity || 0],
        }).setOrigin(0, 0.5));
        addRow(this.add.text(500, y + 12, result.desc.split('. ')[0].replace(/\.$/, '') + '.', {
          fontSize: '17px', color: '#d5dbe6', wordWrap: { width: 700 },
        }).setOrigin(0, 0.5));
      } else {
        addRow(this.add.text(500, y, 'Рецепт неизвестен. Пробуйте сочетания во вкладке «Крафт».', {
          fontSize: '20px', color: '#8f99ad',
        }).setOrigin(0, 0.5));
      }
    });
    this.maxScroll = Math.max(0, (RECIPES.length - 1) * 96 + 91 - VH);
    this.scrollY = Phaser.Math.Clamp(this.scrollY || 0, 0, this.maxScroll);
    list.y = -this.scrollY;
    this.scrollC = list;
    this.thumb = null;
    if (this.maxScroll > 0) {
      add(this.add.rectangle(W - 12, VY + VH / 2, 6, VH, 0x2a3144));
      this.thumb = add(this.add.rectangle(W - 12, VY, 6, 40, 0x8fd3ff).setOrigin(0.5, 0));
      this.updateThumb();
    }
  }
  craftNow() {
    const sel = this.craftSel;
    if (sel.length < 2) {
      SFX.play('deny');
      return;
    }
    const idx = findRecipe(sel[0], sel[1]);
    if (idx < 0) {
      SFX.play('deny');
      return;
    }
    const rec = RECIPES[idx],
      cost = craftCost(rec.res);
    if (owned.has(rec.res) || tokens < cost || !owned.has(sel[0]) || !owned.has(sel[1])) {
      SFX.play('deny');
      return;
    }
    tokens -= cost;
    owned.add(rec.res);
    knownRecipes.add(idx);
    const victim = Phaser.Utils.Array.GetRandom(sel);
    let lost = null,
      masteryLost = false;
    if (!START.includes(victim)) {
      owned.delete(victim);
      lost = victim;
    } else {
      masteryLost = clearStarterMasteryForCraft(mastery, victim, START);
      if (masteryLost) saveMastery();
    }
    playerDeck = ALL.filter((t) => playerDeck.includes(t) && owned.has(t));
    saveOwned();
    saveTokens();
    saveDeck(playerDeck);
    saveRecipes();
    achievementState = recordCraftedAchievementFigure(achievementState, rec.res);
    saveAchievements();
    syncAchievementMilestones(this);
    seasonPass.quests = recordPassEvent(seasonPass.quests, 'crafted', rec.res);
    savePass();
    this.craftMsg =
      'Создано: ' +
      TYPES[rec.res].name +
      '. ' +
      (lost
        ? 'Пропала: ' + TYPES[lost].name
        : masteryLost
          ? 'Стартовая фигура уцелела, но мастерство потеряно'
          : 'Стартовая фигура уцелела');
    this.craftSel = [];
    SFX.play('reveal');
    this.cameras.main.flash(180, 255, 240, 160);
    this.show('shop');
  }
  buildMaster() {
    const c = this.content,
      add = (o) => {
        c.add(o);
        return o;
      };
    if (this.masterMsg)
      add(
        this.add
          .text(W - 36, 74, this.masterMsg, {
            fontFamily: 'Georgia, serif',
            fontSize: '20px',
            color: '#e0a8ff',
            stroke: '#000',
            strokeThickness: 4,
          })
          .setOrigin(1, 0.5),
      );
    add(
      this.add
        .text(W / 2, 170, 'Покупайте карточки за жетоны: цена зависит от силы фигуры. Для мастерства нужно 2–4 повтора, в зависимости от редкости.', {
          fontSize: '21px',
          color: '#d5dbe6',
        })
        .setOrigin(0.5),
    );
    const list = ALL.filter((t) => owned.has(t) && MASTER[t]);
    list.forEach((t, i) => {
      const col = i % 8,
        row = Math.floor(i / 8),
        x = W / 2 + (col - 3.5) * 150,
        y = 250 + row * 165;
      this.card(x, y, 112, 100, t, { plain: true });
      const got = masterOwned(t);
      add(
        this.add
          .text(
            x,
            y + 62,
            got ? '★ Мастер' : 'Повторы ' + Math.min(mastery.dups[t] || 0, masteryCardsNeeded(t)) + '/' + masteryCardsNeeded(t),
            { fontSize: '15px', color: got ? '#e0a8ff' : '#b79ad6' },
          )
          .setOrigin(0.5),
      );
      if (!got) {
        const price = masterCardPrice(t),
          can = tokens >= price;
        makeButton(this, x, y + 90, 126, 30, 'Купить · ' + price, () => this.buyMaster(t), {
          fill: can ? 0x2f6b45 : 0x2a2f3d,
          hover: can ? 0x3c8458 : 0x2a2f3d,
          stroke: can ? 0x7be39a : 0x4a5265,
          size: '16px',
          color: can ? '#ffffff' : '#8b93a5',
          parent: c,
        });
      }
    });
  }
  buyMaster(t) {
    const price = masterCardPrice(t);
    if (!owned.has(t) || !MASTER[t] || masterOwned(t) || tokens < price) {
      SFX.play('deny');
      return;
    }
    tokens -= price;
    saveTokens();
    const dup = (mastery.dups[t] || 0) + 1;
    mastery.dups[t] = dup;
    let master = false;
    if (dup >= masteryCardsNeeded(t)) {
      mastery.done.add(t);
      mastery.use.add(t);
      master = true;
    }
    saveMastery();
    syncAchievementMilestones(this);
    this.masterMsg = master
      ? 'Мастерство: ' + TYPES[t].name + '!'
      : 'Повтор ' + dup + '/' + masteryCardsNeeded(t) + ': ' + TYPES[t].name;
    SFX.play(master ? 'reveal' : 'select');
    if (master) this.cameras.main.flash(180, 200, 150, 255);
    this.show('shop');
  }
  openBox() {
    if (this.busyBox || tokens < BOX_COST || !this.crate || !this.crate.scene) {
      SFX.play('deny');
      return;
    }
    this.busyBox = true;
    tokens -= BOX_COST;
    saveTokens();
    recordAchievementBoxOpened(this);
    seasonPass.quests = recordPassEvent(seasonPass.quests, 'crateOpened');
    savePass();
    const rewardCount = rollCrateCardCount();
    const rewards = [];
    let masteryChanged = false,
      leadersChanged = false,
      tokenBonus = 0;
    for (let i = 0; i < rewardCount; i++) {
      const leaderReward = rollLeaderReward(ownedLeaders);
      if (leaderReward) {
        ownedLeaders = normalizeLeaderInventory([...ownedLeaders, leaderReward]);
        leadersChanged = true;
        rewards.push({ kind: 'leader', type: leaderReward, isNew: true, master: false, maxed: false, dup: 0 });
        continue;
      }
      const type = weightedPick(ALL),
        isNew = !owned.has(type),
        reward = { type, isNew, master: false, maxed: false, dup: 0 };
      owned.add(type);
      if (!isNew && MASTER[type]) {
        if (masterOwned(type)) {
          reward.maxed = true;
          tokenBonus++;
        } else {
          reward.dup = (mastery.dups[type] || 0) + 1;
          mastery.dups[type] = reward.dup;
          masteryChanged = true;
          if (reward.dup >= masteryCardsNeeded(type)) {
            mastery.done.add(type);
            mastery.use.add(type);
            reward.master = true;
          }
        }
      }
      rewards.push(reward);
    }
    saveOwned();
    if (leadersChanged) saveLeaderInventory();
    if (masteryChanged) saveMastery();
    syncAchievementMilestones(this);
    if (tokenBonus) {
      tokens += tokenBonus;
      saveTokens();
    }
    SFX.play('crate');
    this.tweens.add({
      targets: this.crate,
      angle: { from: -9, to: 9 },
      duration: 70,
      yoyo: true,
      repeat: 7,
      onComplete: () => {
        this.busyBox = false;
        this.reveal = { rewards, double: rewardCount === 2, tokenBonus };
        if (this.tab === 'shop') {
          this.popReveal = true;
          SFX.play('reveal');
          this.show('shop');
        }
      },
    });
  }
  buildNews() {
    const c = this.content,
      add = (object) => { c.add(object); return object; },
      articles = [
        {
          tag: 'НОВОГОДНИЙ ИВЕНТ',
          title: 'Снег, шапки и подарки',
          text: 'Снег идёт на поле и в меню, у части призывов выпадает новогодняя шапка, а за каждый завершённый матч — подарок: жетоны, кристаллы или редкая фигура.',
          image: 'white_tree',
        },
        {
          tag: 'ОНЛАЙН',
          title: 'Аккаунты и общий ELO',
          text: 'Сохраняйте прогресс в облаке: создайте аккаунт, чтобы участвовать в общей таблице. Новые игроки начинают с 400 ELO.',
          image: 'white_king',
        },
        {
          tag: 'СЕТЕВЫЕ БОИ',
          title: 'Результат матча без задержки',
          text: 'Убрали завершающий эффект, который мог мешать игре: итог матча показывается сразу.',
          image: 'white_queen',
        },
        {
          tag: 'МАСТЕРСКАЯ',
          title: 'Новые рецепты крафта',
          text: 'Откройте рецепты Канцлера, Кузнечика, Даббабы, Торпеды, Драконбишопа и Архибишопа.',
          image: 'white_chancellor',
        },
        {
          tag: 'БОЕВОЙ ПРОПУСК',
          title: 'Опыт за победы и новые квесты',
          text: 'За победу начисляется 50–100 XP. В заданиях появились ящики, конкретные боссы и фигуры для крафта.',
          image: 'white_jumper',
        },
        {
          tag: 'КОЛЛЕКЦИЯ',
          title: 'Продавайте ненужные фигуры',
          text: 'Получайте жетоны за продажу: чем выше редкость, тем больше возврат. Стартовые фигуры останутся с вами.',
          image: 'white_dabbaba',
        },
        {
          tag: 'БОИ С БОССАМИ',
          title: 'Проверьте себя против соперников',
          text: 'Побеждайте боссов, чтобы выполнять особые задания пропуска и открывать новые награды.',
          image: 'white_dragonbishop',
        },
      ];
    add(magicText(this, W / 2, 30, 'НОВОСТИ ИГРЫ', { fontSize: '38px' }).setOrigin(0.5));
    add(this.add.rectangle(W / 2, 186, W - 60, 250, 0x202a3a).setStrokeStyle(4, 0x8b7048));
    add(this.add.image(282, 186, 'newsBanner').setDisplaySize(444, 250));
    add(this.add.rectangle(282, 186, 448, 254, 0x000000, 0).setStrokeStyle(3, 0xc19850));
    add(this.add.text(530, 98, 'НОВОГОДНИЙ ИВЕНТ', {
      fontFamily: 'Georgia, serif', fontSize: '17px', fontStyle: 'bold', color: '#d9b873',
      stroke: '#171b22', strokeThickness: 4,
    }));
    add(this.add.text(530, 143, 'Снег, шапки\nи подарки', {
      fontFamily: 'Georgia, serif', fontSize: '30px', fontStyle: 'bold', color: '#f4e8cf',
      stroke: '#171b22', strokeThickness: 5, lineSpacing: 3,
    }));
    add(this.add.text(530, 226, 'Играйте — и получайте\nподарки за каждый матч.', {
      fontFamily: 'Georgia, serif', fontSize: '19px', color: '#c7ced9',
      stroke: '#171b22', strokeThickness: 4, lineSpacing: 4,
    }));
    add(this.add.text(36, 326, 'ЛЕНТА ОБНОВЛЕНИЙ  ·  ПРОКРУТИТЕ, ЧТОБЫ ЧИТАТЬ', {
      fontFamily: 'Georgia, serif', fontSize: '16px', fontStyle: 'bold', color: '#c9b48a',
      stroke: '#171b22', strokeThickness: 4,
    }));

    const VX = 20,
      VY = 350,
      VW = W - 40,
      VH = 210,
      ROW_H = 112,
      list = this.add.container(0, 0);
    this.view = { x: VX, y: VY, w: VW, h: VH };
    add(list);
    if (this.maskG && this.maskG.scene) this.maskG.destroy();
    const mg = this.make.graphics({ x: 0, y: 0, add: false });
    mg.fillStyle(0xffffff);
    mg.fillRect(VX, VY, VW, VH);
    this.maskG = mg;
    list.setMask(mg.createGeometryMask());
    articles.forEach((article, index) => {
      const y = VY + index * ROW_H + ROW_H / 2;
      list.add(this.add.rectangle(W / 2, y, VW - 18, 100, 0x252c38).setStrokeStyle(2, 0x4a5261));
      list.add(this.add.image(105, y, article.image).setDisplaySize(72, 72));
      list.add(this.add.rectangle(105, y, 78, 78, 0x000000, 0).setStrokeStyle(2, 0x9a8055));
      list.add(this.add.text(164, y - 31, article.tag, {
        fontFamily: 'Georgia, serif', fontSize: '12px', fontStyle: 'bold', color: '#d9b873',
        stroke: '#171b22', strokeThickness: 3,
      }));
      list.add(this.add.text(164, y - 12, article.title, {
        fontFamily: 'Georgia, serif', fontSize: '18px', fontStyle: 'bold', color: '#f1eadb',
        stroke: '#171b22', strokeThickness: 4,
      }));
      list.add(this.add.text(164, y + 13, article.text, {
        fontFamily: 'Georgia, serif', fontSize: '14px', color: '#c7ced9',
        stroke: '#171b22', strokeThickness: 3, wordWrap: { width: 1010 },
      }));
    });
    this.maxScroll = Math.max(0, articles.length * ROW_H - VH);
    this.scrollY = Phaser.Math.Clamp(this.scrollY || 0, 0, this.maxScroll);
    list.y = -this.scrollY;
    this.scrollC = list;
    if (this.maxScroll > 0) {
      add(this.add.rectangle(W - 12, VY + VH / 2, 6, VH, 0x2a3144));
      this.thumb = add(this.add.rectangle(W - 12, VY, 6, 40, 0x8fd3ff).setOrigin(0.5, 0));
      this.updateThumb();
    } else this.thumb = null;
  }
  sellPiece(type) {
    if (!canSellPiece(type, owned, playerDeck, 0, START)) {
      SFX.play('deny');
      return;
    }
    const value = pieceSellValue(TYPES[type].rarity);
    owned.delete(type);
    deckPresetState = normalizeDeckPresets(
      { active: activeDeckIndex, decks: deckSlots.map((deck) => deck.filter((piece) => piece !== type)) },
      playerDeck.filter((piece) => piece !== type), owned, START, DECK_MIN, DECK_MAX,
    );
    activeDeckIndex = deckPresetState.active;
    deckSlots = deckPresetState.decks;
    playerDeck = deckSlots[activeDeckIndex].slice();
    tokens += value;
    saveOwned();
    saveDeck(playerDeck);
    saveTokens();
    this.focus = null;
    this.invMessage = `Продано: ${TYPES[type].name} · +${value} жетон${value === 1 ? '' : value < 5 ? 'а' : 'ов'}`;
    SFX.play('reveal');
    this.show('inv');
  }
  buyLeader(type) {
    const result = purchaseLeader(type, ownedLeaders, tokens);
    if (!result.ok) {
      this.invMessage = result.reason === 'funds'
        ? `Для покупки ${TYPES[type].name} нужно ${result.price} жетонов`
        : result.reason === 'owned' ? `${TYPES[type].name} уже открыт` : 'Этот главарь недоступен для покупки';
      SFX.play('deny');
      this.closeModal();
      this.show('inv');
      return;
    }
    ownedLeaders = result.owned;
    tokens = result.balance;
    saveLeaderInventory();
    saveTokens();
    syncAchievementMilestones(this);
    this.invMessage = `Куплен главарь: ${TYPES[type].name} · −${result.price} жетонов`;
    SFX.play('reveal');
    this.closeModal();
    this.show('inv');
  }
  equipLeader(type) {
    if (!ownedLeaders.includes(type)) return;
    equippedLeaderId = type;
    saveEquippedLeader();
    SFX.play('select');
    this.closeModal();
    this.show('inv');
  }
  openLeaderSelection() {
    if (this.modal) return;
    const L = [];
    this.modal = L;
    const reg = (object, depth = 100) => {
      object.setDepth(depth);
      L.push(object);
      return object;
    };
    reg(this.add.rectangle(W / 2, H / 2, 8000, 6000, 0x05070c, 0.88).setInteractive(), 100);
    reg(magicText(this, W / 2, 58, 'Выбрать главаря', { fontSize: '40px' }).setOrigin(0.5), 101);
    reg(this.add.text(W / 2, 105, 'Главарь появляется после разрушения вашей башни и заменяет стандартного Короля.', {
      fontFamily: 'Georgia, serif', fontSize: '19px', color: '#d5dbe6',
    }).setOrigin(0.5), 101);
    ownedLeaders.forEach((type, index) => {
      const y = 174 + index * 112,
        selected = type === equippedLeaderId,
        box = reg(this.add.rectangle(W / 2, y, 790, 94, selected ? 0x39334b : 0x1b2232)
          .setStrokeStyle(3, selected ? 0xffd166 : LEADER_RARITY[type] === 5 ? 0xffd166 : 0x59637a)
          .setInteractive({ useHandCursor: true }), 102),
        icon = reg(this.add.image(W / 2 - 330, y, 'white_' + type), 103);
      fitIcon(icon, 66);
      reg(this.add.text(W / 2 - 275, y - 18, TYPES[type].name, {
        fontFamily: 'Georgia, serif', fontSize: '23px', color: '#f4f7fb',
      }).setOrigin(0, 0.5), 103);
      reg(this.add.text(W / 2 - 275, y + 20, TYPES[type].desc, {
        fontFamily: 'Georgia, serif', fontSize: '15px', color: '#c7ced9', wordWrap: { width: 500 },
      }).setOrigin(0, 0.5), 103);
      reg(this.add.text(W / 2 + 335, y, selected ? 'Выбран' : 'Выбрать', {
        fontSize: '17px', color: selected ? '#ffd166' : '#9be3b0',
      }).setOrigin(0.5), 103);
      box.on('pointerdown', () => {
        equippedLeaderId = type;
        saveEquippedLeader();
        SFX.play('select');
        this.closeModal();
        this.show('inv');
      });
    });
    const close = makeButton(this, W / 2, 680, 260, 50, 'Закрыть', () => this.closeModal(), { size: '22px' });
    reg(close.box, 104); reg(close.txt, 105);
  }
  buildInv() {
    const c = this.content,
      add = (o) => {
        c.add(o);
        return o;
      };
    add(magicText(this, W / 2, 32, 'Инвентарь', { fontSize: '42px' }).setOrigin(0.5));
    add(
      this.add.text(36, 72, `Колода ${activeDeckIndex + 1}  ${playerDeck.length}/${DECK_MAX}  (для матча нужно ${DECK_MIN})`, {
        fontFamily: 'Georgia, serif',
        fontSize: '24px',
        color: '#ffd166',
      }),
    );
    this.buildDeckSelector(116, c);
    add(this.add.text(1160, 165, 'Главарь', { fontFamily: 'Georgia, serif', fontSize: '18px', color: '#d8bdff' }).setOrigin(0.5));
    for (let i = 0; i < DECK_MAX; i++) {
      const x = W / 2 + (i - (DECK_MAX - 1) / 2) * 150,
        y = 258;
      if (playerDeck[i]) this.card(x, y, 136, 140, playerDeck[i], { focus: this.focus === playerDeck[i] });
      else {
        add(this.add.rectangle(x, y, 136, 140, 0x1a2133).setStrokeStyle(3, 0x3b4666));
        add(this.add.text(x, y, '+', { fontSize: '48px', color: '#3b4666' }).setOrigin(0.5));
      }
    }
    const activeLeaderCard = this.leaderCard(1160, 258, 126, 140, equippedLeaderId);
    activeLeaderCard.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.openLeaderSelection());
    add(this.add.text(1160, 340, LEADER_RARITY[equippedLeaderId] === 5 ? 'Гроссмейстерская' : 'Стандартный', {
      fontSize: '12px', color: LEADER_RARITY[equippedLeaderId] === 5 ? '#ffd166' : '#9aa4b5',
    }).setOrigin(0.5));
    const collection = leaderCollectionCounts(owned, ownedLeaders);
    add(
      this.add.text(
        36,
        336,
        `Коллекция: ${collection.owned} из ${collection.total} фигур  ·  (потяните вниз-вверх, чтобы листать)`,
        { fontFamily: 'Georgia, serif', fontSize: '22px', color: '#ffd166' },
      ),
    );
    const VX = 20,
      VY = 358,
      VW = W - 40,
      VH = 198;
    this.view = { x: VX, y: VY, w: VW, h: VH };
    const sc = this.add.container(0, 0);
    add(sc);
    if (this.maskG && this.maskG.scene) this.maskG.destroy();
    const mg = this.make.graphics({ x: 0, y: 0, add: false });
    mg.fillStyle(0xffffff);
    mg.fillRect(VX, VY, VW, VH);
    this.maskG = mg;
    sc.setMask(mg.createGeometryMask());
    const idx = (t) => ALL.indexOf(t);
    const sorter = (a, b) => TYPES[a].rarity - TYPES[b].rarity || idx(a) - idx(b);
    const openL = ALL.filter((t) => isUnlocked(t)).sort(sorter),
      lockL = ALL.filter((t) => !isUnlocked(t)).sort(sorter),
      openBosses = LEADERS.filter((t) => ownedLeaders.includes(t));
    const prev = this.content;
    this.content = sc;
    let y = VY + 4;
    const header = (txt) => {
      sc.add(this.add.text(36, y + 4, txt, { fontFamily: 'Georgia, serif', fontSize: '20px', color: '#b8c0cc' }));
      y += 32;
    };
    const gridPosition = (i) => ({
      x: W / 2 + (i % 8 - 3.5) * 152,
      y: y + Math.floor(i / 8) * 136 + 64,
    });
    const place = (list) => {
      list.forEach((t, i) => {
        const { x, y: yy } = gridPosition(i);
        this.card(x, yy, 140, 124, t, { focus: this.focus === t, list: true });
      });
      y += Math.ceil(list.length / 8) * 136;
    };
    const placeLeaders = (list) => {
      list.forEach((type, i) => {
        const { x, y: yy } = gridPosition(i),
          locked = !ownedLeaders.includes(type),
          tile = this.leaderCard(x, yy, 140, 124, type, { collection: true, locked });
        tile.setInteractive({ useHandCursor: true }).on('pointerup', (pointer) => {
          if (this.moved || !this.view) return;
          if (pointer.worldY < this.view.y || pointer.worldY > this.view.y + this.view.h) return;
          SFX.play('select');
          this.openPieceInfo(type);
        });
      });
      y += Math.ceil(list.length / 8) * 136;
    };
    header(`Главари: ${openBosses.length} из ${LEADERS.length}`);
    placeLeaders(LEADERS);
    header(`Фигуры: ${openL.length} из ${ALL.length}`);
    place(openL);
    if (lockL.length) {
      header('Закрытые фигуры: ' + lockL.length);
      place(lockL);
    }
    this.content = prev;
    this.maxScroll = Math.max(0, y - VY + 4 - VH);
    this.scrollY = Phaser.Math.Clamp(this.scrollY || 0, 0, this.maxScroll);
    sc.y = -this.scrollY;
    this.scrollC = sc;
    if (this.maxScroll > 0) {
      add(this.add.rectangle(W - 12, VY + VH / 2, 6, VH, 0x2a3144));
      this.thumb = add(this.add.rectangle(W - 12, VY, 6, 40, 0x8fd3ff).setOrigin(0.5, 0));
      this.updateThumb();
    } else this.thumb = null;
    const px = W / 2,
      py = 612;
    add(this.add.rectangle(px, py, 1180, 88, 0x1b2232).setStrokeStyle(3, 0x3b4666));
    if (!this.focus) {
      add(
        this.add
          .text(px, py, this.invMessage || 'Нажмите на карту, чтобы посмотреть её характеристики и действия', {
            fontSize: '22px',
            color: this.invMessage ? '#ffe08a' : '#9aa4b5',
          })
          .setOrigin(0.5),
      );
      return;
    }
    const t = this.focus,
      cfg = cfgFor(t, 'white'),
      unlocked = isUnlocked(t),
      inDeck = playerDeck.includes(t);
    add(
      this.add.text(px - 570, py - 36, cfg.name, {
        fontFamily: 'Georgia, serif',
        fontSize: '30px',
        color: '#f4f7fb',
      }),
    );
    add(
      this.add.text(px - 240, py - 34, '◆ ' + RARITY_NAMES[cfg.rarity || 0], {
        fontFamily: 'Georgia, serif',
        fontSize: '22px',
        color: RARITY_CSS[cfg.rarity || 0],
        stroke: '#000',
        strokeThickness: 3,
      }),
    );
    add(
      this.add.text(
        px - 570,
        py - 2,
        'Цена: ' +
          cfg.cost +
          '    ' +
          (cfg.statText || 'Здоровье: ' + cfg.hp + (cfg.squad ? ' (×' + cfg.squad + ')' : '')),
        { fontSize: '19px', color: '#ffd166' },
      ),
    );
    add(
      this.add.text(
        px - 570,
        py + 20,
        unlocked ? cfg.desc : 'Закрыто. Фигуру можно получить за ELO (каждые 100) или из ящика в мастерской.',
        { fontSize: '18px', color: unlocked ? '#c7ced9' : '#ffb4b4', wordWrap: { width: 700 } },
      ),
    );
    if (!unlocked) {
      makeButton(this, px + 470, py, 260, 60, 'Недоступна', () => {}, {
        fill: 0x2a2f3d,
        stroke: 0x4a5265,
        size: '24px',
        color: '#8b93a5',
        hover: 0x2a2f3d,
        parent: c,
      });
    } else if (inDeck) {
      const can = true;
      makeButton(
        this,
        px + 470,
        py,
        260,
        60,
        'Убрать из колоды',
        () => {
          if (!can) return;
          playerDeck = playerDeck.filter((x) => x !== t);
          saveDeck(playerDeck);
          this.show('inv');
        },
        {
          fill: can ? 0x7a2f3a : 0x2a2f3d,
          stroke: can ? 0xff8a8a : 0x4a5265,
          size: '24px',
          color: can ? '#ffffff' : '#8b93a5',
          hover: can ? 0x964050 : 0x2a2f3d,
          parent: c,
        },
      );
    } else {
      const can = playerDeck.length < DECK_MAX;
      makeButton(
        this,
        px + 470,
        py,
        260,
        60,
        can ? 'В колоду' : 'Колода полна',
        () => {
          if (!can) return;
          playerDeck = ALL.filter((x) => playerDeck.includes(x) || x === t);
          saveDeck(playerDeck);
          this.show('inv');
        },
        {
          fill: can ? 0x2f6b45 : 0x2a2f3d,
          stroke: can ? 0x7be39a : 0x4a5265,
          size: '24px',
          color: can ? '#ffffff' : '#8b93a5',
          hover: can ? 0x3c8458 : 0x2a2f3d,
          parent: c,
        },
      );
    }
  }
}

class Main extends SoloEffects {
  constructor() {
    super('game');
  }
  init(data) {
    this.net = data?.net ?? null;
    this.testRange = Boolean(data?.testRange);
    this.testDeck = this.testRange && canStartTestMatch(data?.testDeck, DECK_MIN, DECK_MAX) ? [...data.testDeck] : [];
    this.testMasters = this.testRange ? [...new Set(data?.testMasters || [])].filter((type) => this.testDeck.includes(type) && MASTER[type]) : [];
    this.yandexMatch = data?.yandexMatch ?? null;
    this.yandexOpponent = parseYandexOpponent(this.yandexMatch?.opponent);
    this.yandexActionIndex = 0;
    this.yandexSessionPushed = false;
    this.mySide = this.net?.info.side ?? 'white';
    this._leaving = false;
    this._settingsOpen = false;
    this.closeSettings = null;
    this.over = false;
    this.confirming = false;
    this.panel = null;
    this.challenger =
      !this.net && !this.testRange && selectedChallenger ? CHALLENGERS.find((c) => c.id === selectedChallenger) : null;
    this.mode = this.testRange ? 'standard' : this.net ? this.net.info.mode : this.yandexOpponent?.mode ?? (this.challenger ? 'standard' : selectedMode);
    this.boardConfig = this.mode === 'strategy'
      ? { cols: COLS * 2, rows: ROWS * 2, bx: W / 2 - COLS * CELL, by: H / 2 - ROWS * CELL, cell: CELL }
      : { cols: COLS, rows: ROWS, bx: BX, by: BY, cell: CELL };
    this.strategyZoom = this.mode === 'strategy' ? 0.5 : 1;
    this.masters = this.net ? this.net.info.masters : this.testRange ? this.testMasters : playerDeck.filter(isMaster);
    this.leader = this.net?.info?.leader || equippedLeaderId;
    this.selected = -1;
    this.lastFrame = null;
    this.momentum = 0;
    this.momentumSequence = null;
    this.countdown = 3000;
    this.lastCount = 4;
    this.introT = 0;
    this.intro = null;
    this.bubble = null;
    this.lastSay = -9999;
    this.engineDuck = null;
    this.drawPrompt = false;
    this.achievementBrilliantMoves = 0;
    this.achievementPlayedFigures = new Set();
    this.aiDrawClock = Phaser.Math.Between(18000, 52000);
    this.battle = null;
    if (!this.net) {
      const easy = this.challenger || this.testRange ? 0 : Phaser.Math.Clamp((900 - elo) / 600, 0, 1);
      this.aiThink = 1500;
      this.chThink = this.challenger ? this.challenger.think || 1 : 1 + 0.4 * easy;
      this.battle = new Battle({
        mode: this.mode,
        white: { deck: this.testRange ? this.testDeck : playerDeck, masters: this.masters, leader: this.leader, mana: Math.round(easy) },
        black: {
          deck: this.testRange ? START.slice() : this.yandexOpponent?.deck ?? this.challenger?.deck ?? buildAIDeck(easy > 0.5),
          masters: this.yandexOpponent?.masters ?? [],
          leader: this.yandexOpponent?.leader ?? 'king',
          energy: this.challenger?.energy ?? 1 - 0.2 * easy,
        },
      });
      if (this.yandexOpponent) this.battle.players.black.hand = this.yandexOpponent.hand.slice();
    }
  }
  create() {
    fitCam(this);
    animBg(this, true, !!this.challenger);
    addSnow(this, { count: 90 });
    addSnow(this, { count: 16, depth: 71, size: 8, speed: 0.6, alpha: 0.7 });
    this.board();
    this.worldView = new BattleView(this, this.mySide, !!(this.net || this.yandexMatch), this.net?.info?.format || 'duel');
    this.ui();
    this.cardDrag = null;
    this.input.on('pointermove', (p) => this.dragMove(p));
    this.input.on('pointerup', (p) => this.dragEnd(p));
    this.input.on('pointerupoutside', (p) => this.dragEnd(p));
    if (this.mode === 'strategy') this.setupStrategyZoom();
    this.setupCountdown();
    if (this.yandexMatch && this.battle) {
      const player = this.battle.players.white;
      commitYandexMultiplayerEvent({
        kind: 'start', version: 1, deck: playerDeck.slice(), masters: this.masters.slice(),
        mode: this.mode, leader: this.leader, hand: player.hand.slice(),
      });
    }
    if (this.challenger) {
      this.setupChallenger();
      this.showIntro();
    }
    if (this.net) this.net.ready();
    else this.showFrame(this.battle.frame('white'));
  }
  setStrategyZoom(value) {
    this.strategyZoom = Phaser.Math.Clamp(value, 0.34, 0.64);
    this.applyStrategyZoom();
  }
  adjustStrategyZoom(factor) {
    this.setStrategyZoom(this.strategyZoom * factor);
  }
  fitStrategyZoom() {
    const { cols, rows, cell } = this.boardConfig;
    const fitted = Math.min((W - 72) / (cols * cell), (H - 190) / (rows * cell));
    this.setStrategyZoom(fitted);
  }
  applyStrategyZoom() {
    const fit = camFit(this);
    this.cameras.main.setZoom(fit.zoom);
    this.cameras.main.centerOn(fit.cx, fit.cy);
  }
  setupStrategyZoom() {
    this.strategyZoom = this.strategyZoom || 0.5;
    const changeZoom = (factor) => this.adjustStrategyZoom(factor);
    this.applyStrategyZoom();
    this.input.on('wheel', (_pointer, _objects, _dx, dy) => changeZoom(dy > 0 ? 0.9 : 1.1));
    this.strategyTouches = new Map();
    this.strategyPinch = null;
    this.input.on('pointerdown', (pointer) => {
      if (pointer.pointerType !== 'touch') return;
      this.strategyTouches.set(pointer.id, { x: pointer.x, y: pointer.y });
      if (this.strategyTouches.size === 2) {
        const [a, b] = [...this.strategyTouches.values()];
        this.strategyPinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: this.strategyZoom };
      }
    });
    this.input.on('pointermove', (pointer) => {
      if (pointer.pointerType !== 'touch' || !this.strategyTouches.has(pointer.id)) return;
      this.strategyTouches.set(pointer.id, { x: pointer.x, y: pointer.y });
      if (this.strategyTouches.size !== 2 || !this.strategyPinch) return;
      const [a, b] = [...this.strategyTouches.values()],
        distance = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      this.setStrategyZoom(this.strategyPinch.zoom * distance / this.strategyPinch.distance);
    });
    const release = (pointer) => {
      this.strategyTouches.delete(pointer.id);
      if (this.strategyTouches.size < 2) this.strategyPinch = null;
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
  }
  place(pointer) {
    const strategyAction = this.mode === 'strategy' && (this.strategyBuildMode || this.strategyCommandMode);
    if (
      this.over ||
      this._leaving ||
      (this.selected < 0 && !strategyAction) ||
      this.countdown > 0 ||
      this.panel ||
      this._settingsOpen ||
      this.confirming ||
      this.introT > 0
    )
      return;
    const px = pointer.worldX,
      py = pointer.worldY;
    const { rows } = this.boardConfig;
    const cellPos = cellAt(px, py, this.boardConfig);
    if (!cellPos || !this.lastFrame) return;
    const { c, r } = cellPos;
    const canonicalR = this.net?.info?.format === 'duel' && this.mySide === 'black' ? rows - 1 - r : r;
    if (this.mode === 'strategy' && this.strategyCommandMode) {
      this.strategyAction({ actionType: 'command', c, r: canonicalR });
      return;
    }
    if (this.mode === 'strategy' && this.strategyBuildMode) {
      const buildType = this.strategyBuildTypes[this.strategyBuildIndex];
      this.strategyAction({ actionType: 'build', buildType, c, r: canonicalR });
      this.strategyBuildMode = false;
      this.strategyBuild.txt.setText('Строить: ' + this.strategyBuildLabel());
      return;
    }
    const slot = this.selected,
      card = this.lastFrame.hand[slot],
      rev = this.lastFrame.rev;
    const action = { slot, card, c, r: canonicalR, rev, squad: this.strategySquad || 0 };
    if (!cheatOn && !this.testRange) this.achievementPlayedFigures?.add(card);
    if (this.net) {
      if (this.lastFrame.phase === 'playing' && !this.lastFrame.pause) {
        haptic(10);
        this.net.play(action);
      }
      return;
    }
    const actor = this.battle.players.white,
      handBefore = actor.hand.slice(),
      manaBefore = actor.mana,
      revBefore = actor.rev,
      error = this.battle.play('white', action);
    if (error) this.deny(error, px, py);
    else {
      haptic(10);
      if (this.yandexMatch)
        commitYandexMultiplayerEvent({
          kind: 'play', version: 1, at: this.battle.now, card, c: action.c, r: action.r,
          handBefore, handAfter: actor.hand.slice(), manaBefore, manaAfter: actor.mana,
          revBefore, revAfter: actor.rev,
        });
      if (this.challenger && Math.random() < 0.22) this.say('react');
    }
  }
  deny(code, x = W / 2, y = H - 180) {
    SFX.play('deny');
    haptic(18);
    this.note(denied[code] || 'Ход недоступен', x, y);
  }
  updateMomentum(frame) {
    const next = reconcileTempo(this.momentum, this.momentumSequence, frame.playEvents, this.mySide);
    this.momentum = next.value;
    this.momentumSequence = next.sequence;
    this.momentumText?.setText(formatTempo(this.momentum));
    this.momentumText?.setColor(this.momentum > 0 ? '#ffffff' : this.momentum < 0 ? '#111111' : '#d9e6ef');
    if (this.momentumFill) {
      const height = tempoFillHeight(this.momentum, this.momentumHalfHeight);
      this.momentumFill.setSize(24, height);
      this.momentumFill.setPosition(this.momentumX, this.momentumCenter + (this.momentum > 0 ? -height / 2 : height / 2));
      this.momentumFill.setFillStyle(this.momentum > 0 ? 0xffffff : 0x111111);
      this.momentumFill.setVisible(height > 0);
    }
  }
  showFrame(frame) {
    const prev = this.lastFrame;
    this.updateMomentum(frame);
    this.lastFrame = frame;
    this.worldView.sync(frame);
    if (!prev || prev.mana !== frame.mana || prev.rev !== frame.rev || prev.time !== frame.time) {
      this.mana.setText(this.mode === 'strategy' ? 'Призыв: без лимита' : 'Очки: ' + frame.mana + '/' + MAX_MANA);
      this.manaFill.setVisible(this.mode !== 'strategy');
      this.manaBg.setVisible(this.mode !== 'strategy');
      if (prev && prev.mana < frame.mana && this.mode !== 'strategy')
        this.tweens.add({ targets: this.mana, scale: { from: 1.25, to: 1 }, duration: 240 });
      this.refresh();
    }
    if (!prev || prev.enemyMana !== frame.enemyMana) this.aiText.setText('Энергия врага: ' + frame.enemyMana);
    if (this.mode === 'strategy' && this.strategyReroll) {
      const rerollWait = Math.max(0, (frame.rerollReadyAt || 0) - frame.time),
        buildWait = Math.max(0, (frame.buildReadyAt || 0) - frame.time);
      this.strategyReroll.txt.setText(rerollWait ? `Реролл ${Math.ceil(rerollWait / 1000)}с` : 'Реролл');
      this.strategyReroll.box.setAlpha(rerollWait ? 0.55 : 1);
      if (!this.strategyBuildMode)
        this.strategyBuild.txt.setText(buildWait ? `Строить ${Math.ceil(buildWait / 1000)}с` : 'Строить: ' + this.strategyBuildLabel());
      this.strategyBuild.box.setAlpha(buildWait ? 0.55 : 1);
    }
    this.manaFill.width = 240 * frame.progress;
  }
  board() {
    const { cols, rows, bx, by, cell } = this.boardConfig;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = bx + c * cell + cell / 2,
          y = by + r * cell + cell / 2,
          l = (r + c) % 2 === 0,
          col = l ? 0xeaf2f8 : 0x8fa9bf;
        const tile = this.add.rectangle(x, y, cell - 1, cell - 1, col);
        tile.setStrokeStyle(1, 0x000000, 0.12);
        tile.setInteractive();
        tile.on('pointerdown', (p) => {
          if (this.mode === 'strategy' && p.pointerType === 'touch') return;
          this.place(p);
        });
        tile.on('pointerup', (p) => {
          if (this.mode === 'strategy' && p.pointerType === 'touch' && (this.strategyTouches?.size || 0) < 2) this.place(p);
        });
        tile.on('pointerover', () => {
          if (!this.over && this.selected >= 0) tile.setFillStyle(0x8fd3ff, 0.4);
        });
        tile.on('pointerout', () => tile.setFillStyle(col, 1));
        tile.on('pointerup', () => tile.setFillStyle(col, 1));
      }
    this.add.rectangle(bx + (cols * cell) / 2, by + (rows * cell) / 2, cols * cell + 10, rows * cell + 10).setStrokeStyle(8, 0xdfeaf4);
    // Snow piled along the arena rim: plain ellipses, never interactive, so
    // taps still reach the tiles underneath.
    for (const [dx, dy, dw, dh] of [
      [bx + cols * cell * 0.2, by - 1, cell * 1.7, cell * 0.5],
      [bx + cols * cell * 0.55, by + 2, cell * 2.2, cell * 0.55],
      [bx + cols * cell * 0.86, by, cell * 1.4, cell * 0.45],
      [bx + cols * cell * 0.32, by + rows * cell + 1, cell * 1.9, cell * 0.5],
      [bx + cols * cell * 0.74, by + rows * cell - 2, cell * 1.6, cell * 0.45],
    ])
      this.add.ellipse(dx, dy, dw, dh, 0xf6fafd, 0.95);
    // Touch affordance: every currently legal cell glows while a card is
    // selected, because a finger gives no hover feedback.
    this.cellHi = [];
    for (let r = 0; r < rows; r++) {
      this.cellHi[r] = [];
      for (let c = 0; c < cols; c++)
        this.cellHi[r][c] = this.add
          .rectangle(bx + c * cell + cell / 2, by + r * cell + cell / 2, cell - 10, cell - 10, 0x7be39a, 0.16)
          .setVisible(false);
    }
    // Keep the logo in the board's clear center lane, away from the menu/draw controls.
    magicText(this, this.uiX(W / 2), this.uiY(20), 'SLASHMATE', {
      fontSize: '28px',
      stroke: '#241a10',
      strokeThickness: 6,
    }).setOrigin(0.5).setScale(this.uiScale());
    this.add
      .text(this.uiX(W / 2 + 150), this.uiY(20), 'Режим: ' + (this.testRange ? 'Тестовый полигон' : MODES[this.mode].name), {
        fontFamily: 'Georgia, serif',
        fontSize: '18px',
        color: this.testRange ? '#d8bdff' : MODES[this.mode].color,
        stroke: '#000',
        strokeThickness: 4,
      })
      .setOrigin(0, 0.5)
      .setScale(this.uiScale());
    this.aiText = this.add
      .text(this.uiX(W - 20), this.uiY(10), 'Энергия врага: 0', {
        fontSize: '20px',
        color: '#ffb4b4',
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(1, 0)
      .setScale(this.uiScale());
    if (!this.testRange) this.add.text(this.uiX(14), this.uiY(this.challenger ? 210 : 64), 'ELO: ' + elo, {
      fontFamily: 'Georgia, serif',
      fontSize: '24px',
      color: '#8fd3ff',
      stroke: '#000',
      strokeThickness: 4,
    }).setScale(this.uiScale());

    if (this.net || this.yandexMatch) {
      this.makeHudButton(
        84,
        24,
        140,
        40,
        'Сдаться',
        () => {
          if (!this.over) this.confirming = true;
        },
        { size: '20px', fill: 0x542d3c, stroke: 0xd67c84 },
      );
      this.add.circle(this.uiX(28), this.uiY(116), 6 * this.uiScale(), 0x7be39a);
      this.add.text(
        this.uiX(40),
        this.uiY(116),
        this.net ? (this.net.info.clanBattle ? 'Клан · 1×1' : this.net.info.format === 'ffa4' ? 'Онлайн · FFA' : this.net.info.format === 'teams4' ? 'Онлайн · 2 на 2' : 'Онлайн · 1×1') : 'Яндекс · асинхронно',
        { fontSize: '17px', color: '#9be7b7' },
      ).setOrigin(0, 0.5).setScale(this.uiScale());
      const fourPlayerSideNames = { nw: 'северо-запад', ne: 'северо-восток', se: 'юго-восток', sw: 'юго-запад' };
      this.add.text(this.uiX(20), this.uiY(146), this.mySide in fourPlayerSideNames ? `Вы играете\nза угол ${fourPlayerSideNames[this.mySide]}` : 'Вы играете\nза белых', { fontSize: '17px', color: '#dedcf0' }).setScale(this.uiScale());
    } else {
      this.makeHudButton(84, 24, 140, 40, '☰ Меню', () => goScene(this, 'lobby'), {
        size: '20px',
        fill: 0x2a3144,
        stroke: 0x59637a,
        hitPad: { x: 4, y: 10 },
      });
    }
    if (!this.net || this.net.info.format === 'duel') this.makeHudButton(260, 24, 190, 40, 'Предложить ничью', () => {
      if (this.over || this.countdown > 0) return;
      if (this.net) this.net.offerDraw();
      else {
        const accepted = Math.random() < (this.aiDrawDesire ??= Math.random());
        if (accepted) this.end({ winner: null, killer: null, reason: 'draw', score: this.battle.players.white.score.summary() });
        else this.showDrawNotice('Бот отклонил предложение ничьей');
      }
    }, { size: '16px', fill: 0x365447, stroke: 0x7be39a, hitPad: { x: 4, y: 10 } });
    // Non-overlapping touch bands: each control owns its slice of the right
    // rail, so a sloppy thumb press never fires the neighbouring button.
    const mute = addMute(this, this.uiX(W - 90), this.uiY(653), { x: 10, top: 37, bottom: 11 }),
      fullscreen = addFs(this, this.uiX(W - 90), this.uiY(693), { x: 10, top: 29, bottom: 19 }),
      settings = addSettings(this, this.uiX(W - 90), this.uiY(733), { x: 10, top: 21, bottom: 27 });
    for (const control of [mute, fullscreen, settings]) {
      control.box.setScale(this.uiScale());
      control.txt.setScale(this.uiScale());
      control.box.__buttonBaseScale = this.uiScale();
      control.txt.__buttonBaseScale = this.uiScale();
    }
  }
  buildMomentumGauge() {
    const x = BX + BW + 32,
      top = BY,
      height = BH,
      center = top + height / 2;
    this.momentumX = x;
    this.momentumCenter = center;
    this.momentumHalfHeight = height / 2;
    this.add.text(x, top + 8, 'ТЕМП', {
      fontFamily: 'Georgia, serif', fontSize: '15px', color: '#d9e6ef',
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(7);
    this.momentumLabelBg = this.add.rectangle(x, top + 30, 58, 21, 0x8a8a8a, 0.95).setDepth(7);
    this.momentumText = this.add.text(x, top + 30, '0', {
      fontFamily: 'Georgia, serif', fontSize: '16px', color: '#d9e6ef',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(8);
    this.add.rectangle(x, center, 32, height + 4, 0x151b27)
      .setStrokeStyle(2, 0x858585, 0.95).setDepth(5);
    this.add.rectangle(x, center, 24, height, 0x777777).setDepth(5);
    this.add.rectangle(x, center, 26, 2, 0xc6c6c6).setDepth(6);
    this.momentumFill = this.add.rectangle(x, center, 24, 0, 0xffffff).setDepth(6);
  }
  ui() {
    const scale = this.uiScale();
    const panel = this.add.rectangle(this.uiX(W / 2), this.uiY(H - 72), 8000, 144, 0x22262f);
    panel.setScale(scale);
    const divider = this.add.rectangle(this.uiX(W / 2), this.uiY(H - 144), 8000, 4, 0x3b4250);
    divider.setScale(scale);
    this.mana = this.add.text(this.uiX(24), this.uiY(H - 125), 'Очки: 0', {
      fontFamily: 'Georgia, serif',
      fontSize: '32px',
      color: '#ffd166',
      stroke: '#000',
      strokeThickness: 4,
    }).setScale(scale);
    this.cards = [];
    const handCardWidth = 192;
    const handCardStep = 212;
    for (let i = 0; i < 3; i++) {
      const x = this.uiX(W / 2 + (i - 1) * handCardStep),
        y = this.uiY(H - 72);
      const card = this.add
        .rectangle(x, y, handCardWidth, 128, 0x333a48)
        .setStrokeStyle(4, 0x59637a)
        .setInteractive({ useHandCursor: true });
      const icon = this.add.image(x, y - 18, 'white_pawn').setDisplaySize(70, 70);
      const label = this.add
        .text(x, y + 40, '', { fontSize: '20px', color: '#e8ecf3', fontStyle: 'bold' })
        .setOrigin(0.5);
      card.setScale(scale);
      icon.setScale(scale);
      label.setScale(scale);
      card.on('pointerdown', (p) => {
        if (!this.lastFrame?.hand?.[i]) return;
        if (!this.over && !this.panel) {
          SFX.play('select');
          const wasSelected = this.selected === i;
          if (!wasSelected) {
            this.selected = i;
            this.refresh();
          }
          // Track the press so it can become a drag-to-place gesture; a quick
          // release back on the same card toggles the selection off instead.
          this.cardDrag = { id: p.id, slot: i, x: p.x, y: p.y, moved: false, wasSelected };
        }
      });
      this.cards.push({
        card,
        icon,
        label,
        baseY: y,
        cur: y,
        parts: [
          [card, 0],
          [icon, -18],
          [label, 42],
        ],
      });
    }
    this.cards.forEach((z, i) => {
      z.parts.forEach((p) => {
        p[0].y = z.baseY + p[1] + 170;
      });
      this.moveCard(z, z.baseY, 300 + i * 130, 'Back.easeOut');
    });
    this.manaBg = this.add
      .rectangle(this.uiX(24), this.uiY(H - 72), 240, 14, 0x111318)
      .setOrigin(0, 0.5)
      .setStrokeStyle(2, 0x000000)
      .setScale(scale);
    this.manaFill = this.add.rectangle(this.uiX(24), this.uiY(H - 72), 0, 14, 0xb36cff).setOrigin(0, 0.5).setScale(scale);
    if (this.mode !== 'strategy') this.buildMomentumGauge();
    if (this.mode === 'strategy') this.buildStrategyControls();
  }
  canPlaceHint(c, r) {
    const frame = this.lastFrame;
    const type = frame?.hand?.[this.selected];
    if (!type) return false;
    const { cols, rows } = this.boardConfig;
    if (c < 0 || c >= cols || r < 0 || r >= rows) return false;
    const cfg = cardConfig(type, (this.masters || []).includes(type));
    if (cfg.spell) return false;
    // Mirror place(): the local battle always plays white, only a net duel
    // seat flips the row, and the server applies the zone to the real side.
    const netFormat = this.net?.info?.format;
    const format = netFormat || this.battle?.format || 'standard';
    const side = this.net ? this.mySide : 'white';
    if (cfg.unique && frame.units.some((u) => u.side === side && u.type === type)) return false;
    if (this.mode === 'strategy') return !placementBlocked(frame.units, c, r, type, cols);
    const canonicalR = netFormat === 'duel' && this.mySide === 'black' ? rows - 1 - r : r;
    if (!cfg.squad && !inDeploymentZone(format, side, cols, rows, c, canonicalR)) return false;
    if (frame.mana < cfg.cost) return false;
    return !placementBlocked(frame.units, c, r, type, cols);
  }
  updateCellHighlights() {
    if (!this.cellHi) return;
    const enabled =
      this.selected >= 0 &&
      this.mode !== 'strategy' &&
      !this.over &&
      !this.panel &&
      !this._settingsOpen &&
      this.introT <= 0;
    const { cols, rows } = this.boardConfig;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) this.cellHi[r][c].setVisible(enabled && this.canPlaceHint(c, r));
  }
  ensureDragVisuals() {
    if (this.dragGhost) return;
    const { cell } = this.boardConfig;
    this.dragGhost = this.add
      .image(W / 2, H / 2, 'white_pawn')
      .setDisplaySize(96, 96)
      .setAlpha(0.95)
      .setDepth(96)
      .setVisible(false);
    this.dragMark = this.add
      .rectangle(0, 0, Math.max(12, cell - 8), Math.max(12, cell - 8), 0x7be39a, 0.14)
      .setStrokeStyle(5, 0x7be39a)
      .setDepth(95)
      .setVisible(false);
  }
  hideDragVisuals() {
    this.dragGhost?.setVisible(false);
    this.dragMark?.setVisible(false);
  }
  dragMove(p) {
    const d = this.cardDrag;
    if (!d || p.id !== d.id || this.selected !== d.slot) return;
    if (!d.moved && Math.hypot(p.x - d.x, p.y - d.y) < 36) return;
    d.moved = true;
    this.ensureDragVisuals();
    const type = this.lastFrame?.hand?.[d.slot];
    if (!type) return;
    const cfg = cardConfig(type, (this.masters || []).includes(type));
    this.dragGhost
      .setTexture('white_' + (cfg.sprite || spriteOf(type)))
      .setPosition(p.worldX, p.worldY - 78)
      .setVisible(true);
    const cellPos = cellAt(p.worldX, p.worldY, this.boardConfig);
    const ok = !!cellPos && this.canPlaceHint(cellPos.c, cellPos.r);
    this.dragMark
      .setVisible(!!cellPos)
      .setFillStyle(ok ? 0x7be39a : 0xff6a6a, 0.14)
      .setStrokeStyle(5, ok ? 0x7be39a : 0xff6a6a);
    if (cellPos) {
      const { bx, by, cell } = this.boardConfig;
      this.dragMark.setPosition(bx + cellPos.c * cell + cell / 2, by + cellPos.r * cell + cell / 2);
    }
  }
  dragEnd(p) {
    const d = this.cardDrag;
    if (!d || p.id !== d.id) return;
    this.cardDrag = null;
    this.hideDragVisuals();
    const z = this.cards?.[d.slot];
    const onCard =
      !!z &&
      Math.abs(p.worldX - z.card.x) <= z.card.width / 2 + 8 &&
      Math.abs(p.worldY - z.card.y) <= z.card.height / 2 + 8;
    if (d.moved && !onCard && this.selected === d.slot) {
      // In strategy mode the tile's own pointerup already placed the order.
      if (this.mode !== 'strategy') this.place(p);
      return;
    }
    if (onCard && d.wasSelected && this.selected === d.slot) {
      this.selected = -1;
      this.refresh();
    }
  }
  uiX(x) {
    return this.mode === 'strategy' ? W / 2 + (x - W / 2) / this.strategyZoom : x;
  }
  uiY(y) {
    return this.mode === 'strategy' ? H / 2 + 85 + (y - H / 2) / this.strategyZoom : y;
  }
  uiScale() {
    return this.mode === 'strategy' ? 1 / this.strategyZoom : 1;
  }
  makeHudButton(x, y, w, h, label, callback, options) {
    const button = makeButton(this, this.uiX(x), this.uiY(y), w, h, label, callback, options);
    const scale = this.uiScale();
    button.box.setScale(scale);
    button.txt.setScale(scale);
    button.box.__buttonBaseScale = scale;
    button.txt.__buttonBaseScale = scale;
    return button;
  }
  buildStrategyControls() {
    this.strategySquad = 0;
    this.strategyCommandMode = false;
    this.strategyBuildMode = false;
    this.strategyBuildTypes = ['wall', 'tree', 'archer', 'cannon'];
    this.strategyBuildIndex = 0;
    this.strategyReroll = this.makeHudButton(285, H - 72, 150, 58, 'Реролл', () => {
      this.strategyAction({ actionType: 'reroll' });
    }, { size: '20px', fill: 0x31546a, stroke: 0x79b8d8, hitPad: { x: 6, y: 6 } });
    this.strategyBuild = this.makeHudButton(995, H - 72, 180, 58, 'Строить: Стена', () => {
      if (this.strategyBuildMode) this.strategyBuildIndex = (this.strategyBuildIndex + 1) % this.strategyBuildTypes.length;
      this.strategyBuildMode = true;
      this.strategyBuild.txt.setText('Поставить: ' + this.strategyBuildLabel());
    }, { size: '17px', fill: 0x55432d, stroke: 0xe2b96e, hitPad: { y: 6 } });
    this.strategySquadButton = this.makeHudButton(1100, 62, 150, 40, 'Отряд: A', () => {
      this.strategySquad = 1 - this.strategySquad;
      this.strategySquadButton.txt.setText('Отряд: ' + (this.strategySquad ? 'B' : 'A'));
    }, { size: '17px', fill: 0x2c3b50, stroke: 0x8fd3ff, hitPad: { x: 6, y: 2 } });
    this.strategyOrderButton = this.makeHudButton(1100, 108, 150, 40, 'Приказ: выкл', () => {
      this.strategyCommandMode = !this.strategyCommandMode;
      this.strategyOrderButton.txt.setText(this.strategyCommandMode ? 'Приказ: вкл' : 'Приказ: выкл');
      this.strategyOrderButton.box.setFillStyle(this.strategyCommandMode ? 0x315c43 : 0x2c3b50);
    }, { size: '17px', fill: 0x2c3b50, stroke: 0x8fd3ff, hitPad: { x: 6, y: 2 } });
    this.strategyZoomOutButton = this.makeHudButton(984, 158, 48, 38, '−', () => this.adjustStrategyZoom(1 / 1.15), {
      size: '24px', fill: 0x2c3b50, stroke: 0x8fd3ff, hitPad: { x: 4, y: 2 },
    });
    this.strategyZoomInButton = this.makeHudButton(1040, 158, 48, 38, '+', () => this.adjustStrategyZoom(1.15), {
      size: '24px', fill: 0x2c3b50, stroke: 0x8fd3ff, hitPad: { x: 4, y: 2 },
    });
    this.strategyZoomFitButton = this.makeHudButton(1132, 158, 128, 38, 'Подогнать', () => this.fitStrategyZoom(), {
      size: '15px', fill: 0x2c3b50, stroke: 0x8fd3ff, hitPad: { x: 2, y: 2 },
    });
  }
  strategyBuildLabel() {
    return ({ wall: 'Стена', tree: 'Дерево', archer: 'Башня', cannon: 'Пушка' })[
      this.strategyBuildTypes[this.strategyBuildIndex]
    ];
  }
  strategyAction(action) {
    if (!this.lastFrame || this.over || this.countdown > 0) return;
    const payload = { ...action, rev: this.lastFrame.rev, squad: this.strategySquad };
    if (this.net) {
      if (this.lastFrame.phase === 'playing' && !this.lastFrame.pause) this.net.play(payload);
      return;
    }
    const error = this.battle.play(this.mySide, payload);
    if (error) this.deny(error);
    else this.showFrame(this.battle.frame(this.mySide));
  }
  moveCard(z, ty, delay, ease) {
    z.cur = ty;
    z.parts.forEach((p) => {
      this.tweens.killTweensOf(p[0]);
      this.tweens.add({
        targets: p[0],
        y: ty + p[1],
        duration: ease ? 520 : 160,
        delay: delay || 0,
        ease: ease || 'Quad.easeOut',
      });
    });
  }
  setupCountdown() {
    this.dim = this.add.rectangle(W / 2, H / 2, 8000, 6000, 0x000000, 0.82).setDepth(55);
    this.cdText = this.add
      .text(W / 2, H / 2 - 30, '', {
        fontFamily: 'Georgia, serif',
        fontSize: '160px',
        color: '#ffd166',
        stroke: '#000',
        strokeThickness: 14,
      })
      .setOrigin(0.5)
      .setDepth(56);
    this.cdSub = this.add
      .text(
        W / 2,
        H / 2 + 90,
        this.challenger
          ? 'Босс: ' + this.challenger.name
          : this.net
            ? 'Соперник найден  ·  ' + MODES[this.mode].name
            : 'Раунд начинается',
        { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#f4f7fb', stroke: '#000', strokeThickness: 6 },
      )
      .setOrigin(0.5)
      .setDepth(56);
  }

  tickCountdown(left) {
    if (this.countdown <= 0) return;
    this.countdown = Math.max(0, left);
    this.dim.setAlpha((0.82 * this.countdown) / 3000);
    if (this.countdown === 0) {
      this.dim.destroy();
      if (this.lastCount === 4) {
        this.cdText.destroy();
        this.cdSub.destroy();
        return;
      }
    }
    const n = Math.ceil(this.countdown / 1000);
    if (n > 0 && n !== this.lastCount) {
      this.lastCount = n;
      this.cdText.setText(String(n));
      SFX.play('count');
      this.tweens.add({
        targets: this.cdText,
        scale: { from: 1.9, to: 1 },
        alpha: { from: 0, to: 1 },
        duration: 300,
        ease: 'Back.easeOut',
      });
    }
    if (this.countdown <= 0) {
      SFX.play('go');
      if (this.challenger) this.say('start', true);
      this.cdText.setText('БОЙ!');
      this.tweens.add({ targets: this.cdText, scale: { from: 1.7, to: 1 }, duration: 260, ease: 'Back.easeOut' });
      this.tweens.add({
        targets: [this.cdText, this.cdSub],
        alpha: 0,
        delay: 650,
        duration: 450,
        onComplete: () => {
          this.cdText.destroy();
          this.cdSub.destroy();
        },
      });
    }
  }

  refresh() {
    if (!this.lastFrame) return;
    const { hand, mana, cooldowns = {}, drawAt = [], time = 0 } = this.lastFrame;
    this.cards.forEach((z, i) => {
      const type = hand[i];
      if (!type) {
        if (this.selected === i) this.selected = -1;
        const wait = Math.max(0, (drawAt[i] || time + 1000) - time),
          seconds = Math.max(1, Math.ceil(wait / 1000));
        z.card.setFillStyle(0x252b36).setStrokeStyle(3, 0x59637a).setAlpha(0.78);
        z.icon.setVisible(false);
        z.label.setText(`Новая через ${seconds}с`).setFontSize('15px').setColor('#9aa4b5').setAlpha(1);
        if (z.parts && z.cur !== z.baseY) this.moveCard(z, z.baseY);
        return;
      }
      const cfg = cardConfig(type, this.masters.includes(type)),
        remaining = Math.max(0, (cooldowns[type] || 0) - time),
        ok = this.mode === 'strategy' ? remaining === 0 : mana >= cfg.cost,
        sel = this.selected === i;
      z.card.setFillStyle(sel ? 0x4a5a78 : 0x333a48);
      z.card.setStrokeStyle(cfg.master ? 6 : 4, sel ? 0x8fd3ff : cfg.master ? 0xb44cff : 0x59637a);
      if (z.parts) {
        const want = sel ? z.baseY - 16 : z.baseY;
        if (z.cur !== want) this.moveCard(z, want);
      }
      z.card.setAlpha(ok ? 1 : 0.55);
      const blind = this.mode === 'blind';
      z.icon.setTexture('white_' + (cfg.sprite || spriteOf(type)));
      z.icon.setVisible(!blind);
      fitIcon(z.icon, 70);
      z.icon.setAlpha(ok ? 1 : 0.45);
      z.label.setText(blind ? String(cfg.cost) : remaining > 0 && this.mode === 'strategy'
        ? `${cfg.name} • ${(remaining / 1000).toFixed(1)}с`
        : cfg.name + ' • ' + cfg.cost);
      z.label.setFontSize(blind ? '36px' : Math.min(20, Math.floor(330 / (cfg.name.length + 4))));
      z.label.setColor('#e8ecf3').setAlpha(ok ? 1 : 0.55);
    });
    this.updateCellHighlights();
  }
  showRating(rm, x, y) {
    if (!cheatOn && !this.testRange && rm.side === this.mySide) {
      if (rm.grade === 'difficult') awardAchievement('firstDifficult', this);
      if (rm.grade === 'brilliant') {
        awardAchievement('firstBrilliant', this);
        this.achievementBrilliantMoves = (this.achievementBrilliantMoves || 0) + 1;
        if (this.achievementBrilliantMoves >= 3) awardAchievement('brilliant3', this);
      }
    }
    const g = GRADES[rm.grade];
    if (!g) return;
    if (rm.grade === 'brilliant') {
      shoutBrilliant();
      this.cameras.main.shake(180, 0.004);
    }
    const board = this.boardConfig || { bx: BX, by: BY, bw: BW, bh: BH, cell: CELL };
    const cx = Phaser.Math.Clamp(x, board.bx + 90, board.bx + board.bw - 90),
      cy = Math.max(board.by + 50, y - board.cell * 1.2);
    const c = this.add.container(cx, cy).setDepth(95);
    c.add(this.add.circle(0, 0, 24, g.col).setStrokeStyle(4, 0x14161c));
    if (g.sym === 'book') {
      const book = this.add.graphics();
      book.fillStyle(0xfff0d4, 1);
      book.lineStyle(2, 0x5b4636, 1);
      book.fillPoints([
        { x: -16, y: -11 }, { x: -4, y: -8 }, { x: -4, y: 12 }, { x: -16, y: 8 },
      ], true);
      book.strokePoints([
        { x: -16, y: -11 }, { x: -4, y: -8 }, { x: -4, y: 12 }, { x: -16, y: 8 },
      ], true);
      book.fillPoints([
        { x: 16, y: -11 }, { x: 4, y: -8 }, { x: 4, y: 12 }, { x: 16, y: 8 },
      ], true);
      book.strokePoints([
        { x: 16, y: -11 }, { x: 4, y: -8 }, { x: 4, y: 12 }, { x: 16, y: 8 },
      ], true);
      book.lineBetween(0, -7, 0, 12);
      c.add(book);
    } else if (g.sym === '★') {
      const st = this.add.graphics();
      st.fillStyle(0xffffff, 1);
      st.lineStyle(2, 0x14161c, 1);
      st.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5,
          rr = i % 2 ? 7 : 15;
        const px = Math.cos(a) * rr,
          py = Math.sin(a) * rr + 1;
        if (i) st.lineTo(px, py);
        else st.moveTo(px, py);
      }
      st.closePath();
      st.fillPath();
      st.strokePath();
      c.add(st);
    } else
      c.add(
        this.add
          .text(0, 0, g.sym, {
            fontFamily: 'Georgia, serif',
            fontSize: g.sym.length > 1 ? '24px' : '30px',
            color: '#ffffff',
            fontStyle: 'bold',
            stroke: '#14161c',
            strokeThickness: 4,
          })
          .setOrigin(0.5),
      );
    c.add(
      this.add
        .text(0, 36, g.name, {
          fontFamily: 'Georgia, serif',
          fontSize: '20px',
          color: g.css,
          stroke: '#000',
          strokeThickness: 5,
        })
        .setOrigin(0.5),
    );
    if (g.description)
      c.add(this.add.text(0, 56, g.description, {
        fontSize: '14px', color: '#e8ecf3', stroke: '#000', strokeThickness: 4,
        wordWrap: { width: 330 }, align: 'center',
      }).setOrigin(0.5, 0));
    if (rm.why && rm.grade !== 'good')
      c.add(
        this.add
          .text(0, 82, rm.why, {
            fontSize: '17px',
            color: '#f1f4fa',
            stroke: '#000',
            strokeThickness: 4,
            wordWrap: { width: 290 },
            align: 'center',
          })
          .setOrigin(0.5, 0),
      );
    c.setScale(0.4);
    c.setAlpha(0);
    SFX.play(g.sfx);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
    this.tweens.add({
      targets: c,
      y: cy - 36,
      alpha: 0,
      delay: 1400,
      duration: 600,
      onComplete: () => c.destroy(),
    });
  }
  ratingTotal() {
    return GRADE_ORDER.reduce((a, k) => a + this.ratings[k], 0);
  }

  showDrawNotice(message) {
    const note = this.add.text(W / 2, 142, message, {
      fontSize: '23px',
      color: '#ffd166',
      stroke: '#111722',
      strokeThickness: 6,
      backgroundColor: '#151c2bee',
      padding: { x: 18, y: 10 },
    }).setOrigin(0.5).setDepth(200);
    this.tweens.add({ targets: note, alpha: 0, y: 118, delay: 1300, duration: 350, onComplete: () => note.destroy() });
  }

  closeDrawOffer() {
    this.drawOfferView?.destroy();
    this.drawOfferView = null;
  }

  showDrawOffer(onAccept, onDecline) {
    if (this.drawOfferView) return;
    const root = this.add.container(BX / 2, -70).setDepth(190);
    root.add(this.add.rectangle(0, 0, 320, 108, 0x172033, 0.97).setStrokeStyle(3, 0xe3b26b));
    root.add(this.add.text(0, -27, 'Соперник предлагает ничью', {
      fontSize: '20px', color: '#f7e7c6', stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5));
    makeButton(this, -74, 24, 136, 38, 'Отклонить', () => {
      this.closeDrawOffer();
      onDecline();
    }, { parent: root, size: '17px', fill: 0x703435, stroke: 0xf48a89 });
    makeButton(this, 74, 24, 136, 38, 'Принять', () => {
      this.closeDrawOffer();
      onAccept();
    }, { parent: root, size: '17px', fill: 0x365447, stroke: 0x7be39a });
    this.drawOfferView = root;
    this.tweens.add({ targets: root, y: 230, alpha: 1, duration: 260, ease: 'Back.easeOut' });
  }

  updatePanel(kind, message, acceptDraw, declineDraw) {
    if (this.panel?.kind !== kind) {
      this.panel?.root.destroy();
      this.panel = null;
      if (kind) {
        this.panel = matchPanel(
          this,
          kind,
          () => goScene(this, 'lobby'),
          () => {
            this.confirming = false;
            if (this.net) this.net.leave();
            else if (this.yandexMatch)
              this.end({ winner: 'black', killer: null, reason: 'surrender', score: this.battle.players.white.score.summary() });
          },
          () => {
            this.confirming = !this.confirming;
          },
          acceptDraw,
          declineDraw,
        );
      }
    }
    if (this.panel) this.panel.message.setText(message);
  }
  advanceYandexReplay() {
    if (!this.yandexOpponent || !this.battle) return;
    const battle = this.battle;
    while (this.yandexActionIndex < this.yandexOpponent.actions.length) {
      const event = this.yandexOpponent.actions[this.yandexActionIndex];
      if (event.at > battle.now) break;
      this.yandexActionIndex++;
      const player = battle.players.black;
      player.hand = event.handBefore.slice();
      player.mana = event.manaBefore;
      player.rev = event.revBefore;
      const baseR = battle.rows - 1 - event.r;
      let error = battle.play('black', {
        rev: player.rev,
        slot: player.hand.indexOf(event.card),
        card: event.card,
        c: event.c,
        r: baseR,
        squad: event.squad || 0,
      });
      if (error === 'busy' && battle.mode !== 'strategy') {
        for (let r = 0; r < battle.rows / 2 && error; r++) {
          for (let c = 0; c < battle.cols && error; c++) {
            error = battle.play('black', {
              rev: player.rev,
              slot: player.hand.indexOf(event.card),
              card: event.card,
              c,
              r,
            });
          }
        }
      }
      if (!error) {
        player.hand = event.handAfter.slice();
        player.mana = event.manaAfter;
        player.rev = event.revAfter;
      }
    }
  }
  networkUpdate(dt) {
    const net = this.net;
    if (net.pending) {
      const frame = net.pending;
      net.pending = null;
      this.showFrame(frame);
      if (frame.phase !== 'loading') this.tickCountdown(frame.countdown);
    }
    if (net.denial) {
      this.deny(net.denial);
      net.denial = null;
    }
    if (net.drawReply) {
      const reply = net.drawReply;
      net.drawReply = null;
      if (!reply.accepted) this.showDrawNotice('Соперник отклонил предложение ничьей');
    }
    if (net.result) {
      const result = net.result;
      this.closeSettings?.();
      this.updatePanel(null);
      this.closeDrawOffer();
      if (result.winner || result.reason === 'draw') this.end(result);
      else {
        this.over = true;
        this.updatePanel('cancelled', 'Матч не состоялся. Рейтинг не изменился.');
      }
      net.acknowledge();
      return;
    }
    const frame = this.lastFrame;
    if (net.error) {
      this.updatePanel('error', net.error);
      return;
    }
    if (net.drawNotice) {
      this.showDrawOffer(() => net.replyDraw(true), () => net.replyDraw(false));
    } else this.closeDrawOffer();
    if (this.confirming) this.updatePanel('confirm', net.info?.format === 'ffa4' || net.info?.format === 'teams4' ? 'Выход выбывает из боя. Матч продолжится для остальных.' : 'Выход из матча засчитается как поражение.');
    else if (net.status === 'recovering') this.updatePanel('recovering', 'Пробуем вернуться в матч…');
    else if (net.leaving) this.updatePanel('leaving', 'Ждём ответ сервера…');
    else if (frame?.pause) {
      if (frame.pause.side === this.mySide) this.updatePanel('recovering', 'Синхронизируем состояние…');
      else
        this.updatePanel('waiting', 'Бой приостановлен. Ждём ещё ' + Math.ceil(frame.pause.left / 1000) + ' с.');
    } else if (!frame || frame.phase === 'loading') this.updatePanel('loading', 'Ждём готовности соперника…');
    else this.updatePanel(null);
    if (!frame?.pause && net.status === 'matched') this.worldView.update(dt);
  }
  update(time, dt) {
    try {
      if (this.over || this._leaving) return;
      if (this.bgTile) {
        this.bgTile.tilePositionX += dt * 0.015;
        this.bgTile.tilePositionY += dt * 0.01;
      }
      if (this.net) {
        this.networkUpdate(dt);
        return;
      }
      if (PAUSED) return;
      if (this.introT > 0) {
        this.introT -= dt;
        if (this.introT <= 0) this.hideIntro();
        return;
      }
      if (this.countdown > 0) {
        this.tickCountdown(this.countdown - dt);
        return;
      }
      if (this.drawPrompt) {
        this.showDrawOffer(
          () => {
            this.drawPrompt = false;
            this.end({ winner: null, killer: null, reason: 'draw', score: this.battle.players.white.score.summary() });
          },
          () => { this.drawPrompt = false; },
        );
      } else if (this.drawOfferView) this.closeDrawOffer();
      if (!this.yandexOpponent && !this.drawOfferUsed) {
        this.aiDrawClock -= dt;
        if (this.aiDrawClock <= 0) {
          this.drawOfferUsed = true;
          this.drawPrompt = true;
          return;
        }
      }
      if (!this.yandexOpponent) this.aiPlay(dt);
      this.chUpdate(dt);
      const b = this.battle;
      b.step(dt);
      this.advanceYandexReplay();
      this.showFrame(b.frame('white'));
      b.events.length = 0;
      this.worldView.update(dt);
      if (b.winner || b.draw)
        this.end({ winner: b.winner, killer: b.killer, reason: b.draw ? 'draw' : 'king', drawKind: b.draw ? 'kings' : null, score: b.players.white.score.summary() });
    } catch (e) {
      softErr(e);
    }
  }
  // New Year: every finished match hides a gift with tokens, crystals or a
  // brand-new figure. The reward is applied immediately; the results screen
  // only reveals it, so leaving early never loses the present.
  grantNewYearGift() {
    const gift = rollGift();
    if (gift.kind === 'figure') {
      const pool = ALL.filter((t) => !owned.has(t) && !TYPES[t].craftOnly);
      if (pool.length) {
        gift.type = weightedPick(pool);
        owned.add(gift.type);
        saveOwned();
        syncAchievementMilestones(this);
      } else {
        gift.kind = 'tokens';
        gift.amount = 15;
      }
    }
    if (gift.kind === 'tokens') {
      tokens += gift.amount;
      saveTokens();
    } else if (gift.kind === 'crystals') {
      crystals += gift.amount;
      saveCrystals();
    }
    return gift;
  }
  end(result) {
    if (this.over) return;
    this.closeDrawOffer();
    this.over = true;
    if (this.testRange) {
      goScene(this, 'lobby');
      return;
    }
    setYandexGameplay(false);
    const draw = result.reason === 'draw';
    const myTeam = this.mySide === 'nw' || this.mySide === 'se' ? 'sun' : this.mySide === 'ne' || this.mySide === 'sw' ? 'moon' : null;
    const won = result.winner === this.mySide || Boolean(result.winnerTeam && myTeam === result.winnerTeam);
    if (!cheatOn) {
      recordAchievementModePlayed(this.mode, this);
      if (won && this.achievementPlayedFigures?.size === 1) awardAchievement('oneFigureWin', this);
      if (won && result.reason === 'king' && result.killer?.side === this.mySide) {
        if (result.killer.type === 'king') awardAchievement('kingRevenge', this);
        if (PAWN_VARIANTS.includes(result.killer.type)) awardAchievement('pawnKing', this);
      }
    }
    if (this.net?.info?.clanBattle && result.winner) {
      void recordClanBattle(won).catch((error) => console.warn('Clan battle points could not be saved', error));
    }
    const oldElo = elo;
    this.ratings = result.score.ratings;
    const cz = cheatOn && !this.net;
    // The guest profile remains on the device. A resumed result is applied only once.
    let repeated = false;
    if (this.net) {
      try {
        repeated = localStorage.getItem('cr_last_pvp') === result.id;
        if (!repeated) localStorage.setItem('cr_last_pvp', result.id);
      } catch {}
    }
    const { delta, gain, eloB, tokB } =
      cz || repeated
        ? { delta: 0, gain: 0, eloB: 0, tokB: 0 }
        : this.net
          ? result.reward
          : draw
            ? { delta: 0, gain: 0, eloB: 0, tokB: 0 }
            : payout(won, result.score.points, !!this.challenger, this.mode);
    elo = Math.max(0, elo + delta + eloB);
    saveElo(elo);
    if ((this.net || this.yandexMatch) && !cz && !repeated && window.YaGames) void submitYandexElo(elo);
    const real = elo - oldElo;
    let passXpReward = 0;
    if (!cz && !repeated && !draw) {
      seasonPass.quests = recordPassMatch(seasonPass.quests, won);
      savePass();
      if (won) {
        passXpReward = awardPassXp(rollPassWinXp());
        wins++;
        saveWins(wins);
        if (this.challenger) {
          beaten.add(this.challenger.id);
          saveBeaten();
          syncAchievementMilestones(this);
          seasonPass.quests = recordPassEvent(seasonPass.quests, 'bossDefeated', this.challenger.id);
          savePass();
        }
      }
      tokens += gain + tokB;
      saveTokens();
    }
    // New Year gift: one per finished match, revealed on the results screen.
    const gift = cz || repeated ? null : this.grantNewYearGift();
    if (this.yandexMatch && !this.yandexSessionPushed) {
      this.yandexSessionPushed = true;
      void pushYandexMultiplayerSession(elo, wins);
    }
    const rewards = cz || repeated || draw ? [] : grantEloRewards();
    if (rewards.length) syncAchievementMilestones(this);
    const aiChange = this.net || this.yandexMatch || this.challenger || cz || draw ? null : updateAIRoster(won);
    const st = result.score,
      killer = result.killer?.name || 'неизвестная сила';
    const ended =
      result.reason === 'surrender'
        ? won
          ? 'Соперник сдался'
          : 'Вы сдались'
        : result.reason === 'disconnect'
          ? won
            ? 'Соперник не вернулся в матч'
            : 'Время на переподключение истекло'
          : null;
    const killerKey = result.reason === 'draw'
      ? null
      : ended
      ? won
        ? 'white_king'
        : 'black_king'
      : result.killer?.type
        ? this.worldView.side(result.killer.side) + '_' + result.killer.type
        : null;
    if (draw) SFX.play('go');
    else SFX.play(won ? 'win' : 'lose');
    if (this.challenger) this.say(won ? 'lose' : 'win', true);
    const ov = this.add
      .rectangle(W / 2, H / 2, 8000, 6000, 0x000000, 0.72)
      .setDepth(120)
      .setInteractive();
    ov.setAlpha(0);
    this.tweens.add({ targets: ov, alpha: 1, duration: 400 });
    const root = [];
    const top = this.add.container(0, 0).setDepth(121),
      pInfo = this.add.container(0, 0).setDepth(121),
      pMoves = this.add.container(0, 0).setDepth(121);
    root.push(top, pInfo, pMoves);
    const T = (par, x, y, txt, size, color, font, ox) => {
      const o = this.add
        .text(x, y, txt, {
          fontFamily: font ? 'Georgia, serif' : 'system-ui, sans-serif',
          fontSize: size,
          color: color,
          stroke: '#000',
          strokeThickness: font ? 5 : 0,
        })
        .setOrigin(ox === undefined ? 0.5 : ox, 0.5);
      par.add(o);
      return o;
    };
    const aiLine = aiChange
      ? aiChange.added
        ? 'Противник освоил новую фигуру: ' + TYPES[aiChange.added].name
        : 'Противник убрал из колоды: ' + TYPES[aiChange.removed].name
      : null;
    const eloTxt = 'ELO: ' + oldElo + ' → ' + elo + '  (' + (real >= 0 ? '+' : '') + real + ')';
    const killerOutcome = this.mode === 'strategy'
      ? killer === 'Башня' ? 'Башня уничтожена' : 'Захвачены обе центральные точки'
      : 'Короля убил: ' + killer;
    if (!won && !draw) {
      T(top, W / 2, H / 2 - 285, 'Поражение', '60px', '#ff8a8a', true);
      T(top, W / 2, H / 2 - 230, this.yandexMatch ? 'Асинхронный матч Яндекс Игр' : this.net ? 'Сетевой матч · 1 на 1' : this.mode === 'strategy' ? 'Ваша башня пала' : 'Ваш король пал', '24px', '#dfe5ee');
      if (killerKey && this.textures.exists(killerKey)) {
        const im = this.add.image(W / 2, H / 2 - 135, killerKey);
        im.setScale(110 / Math.max(im.width, im.height, 1));
        top.add(im);
      }
      T(top, W / 2, H / 2 - 45, ended || killerOutcome, '34px', '#ffd9a0', true);
      T(top, W / 2, H / 2 + 25, eloTxt, '38px', '#ff8a8a', true);
      T(
        top,
        W / 2,
        H / 2 + 75,
        cz
          ? 'Секретный режим: ELO и жетоны не начисляются'
          : real < 0
            ? 'У вас отнимают ' + Math.abs(real) + ' ELO'
            : this.challenger
              ? 'Против босса ELO не отнимается'
              : 'ELO на минимуме, больше отнять нельзя',
        '30px',
        '#ff8a8a',
        true,
      );
      let yy = H / 2 + 120;
      if (eloB !== 0) {
        T(top, W / 2, yy, 'В том числе за ходы: ' + (eloB > 0 ? '+' : '') + eloB + ' ELO', '20px', '#c7ced9');
        yy += 32;
      }
      if (gain + tokB > 0) {
        T(top, W / 2, yy, 'Жетоны: +' + (gain + tokB) + '  (всего ' + tokens + ')', '22px', '#ffe08a', true);
        yy += 34;
      }
      if (aiLine) {
        T(top, W / 2, yy, aiLine, '20px', '#9ad7ff', true);
      }
      pInfo.setVisible(false);
      pMoves.setVisible(false);
    } else {
      T(top, W / 2, H / 2 - 290, draw ? 'Ничья' : 'Победа!', '58px', '#f7e7c6', true);
      const lines = [
        [draw ? result.drawKind === 'kings' ? 'Оба короля погибли одновременно' : 'Матч завершён по соглашению игроков' : ended || killerOutcome, '#ffd9a0'],
        ['Твои фигуры: погибло ' + st.lost, '#ff9f9f'],
        ['Убито вражеских фигур: ' + st.killed, '#9be3b0'],
        [eloTxt, '#7be39a'],
        ['Жетоны: +' + (gain + tokB) + '  (всего ' + tokens + ')', '#ffe08a'],
      ];
      if (!cz && !repeated && !draw)
        lines.push([passXpReward > 0 ? `Боевой пропуск: +${passXpReward} XP` : 'Боевой пропуск уже заполнен', '#d9b7ff']);
      if (cz) lines.push(['Секретный режим: ELO, жетоны и опыт не начисляются', '#e0a8ff']);
      if (this.challenger) lines.push(['Босс ' + this.challenger.name + ' повержен!', '#ff9f9f']);
      rewards.forEach((r) =>
        lines.push([
          r === 'tokens'
            ? 'Все фигуры собраны: +5 жетонов за ELO'
            : 'Новая фигура за ELO: ' + TYPES[r].name + ' (' + RARITY_NAMES[TYPES[r].rarity] + ')',
          r === 'tokens' ? '#ffe08a' : '#8fd3ff',
        ]),
      );
      if (aiLine) lines.push([aiLine, '#9ad7ff']);
      lines.forEach((l, i) => T(pInfo, W / 2, H / 2 - 150 + i * 38, l[0], '26px', l[1], true));
      const total = this.ratingTotal();
      T(pMoves, W / 2, H / 2 - 160, 'Всего ходов: ' + total, '28px', '#f7e7c6', true);
      const mx = Math.max(1, ...GRADE_ORDER.map((k) => this.ratings[k]));
      GRADE_ORDER.slice()
        .reverse()
        .forEach((k, i) => {
          const g = GRADES[k],
            column = Math.floor(i / 6),
            row = i % 6,
            x = W / 2 + (column === 0 ? -515 : 20),
            y = H / 2 - 105 + row * 34,
            n = this.ratings[k];
          pMoves.add(this.add.circle(x, y, 16, g.col).setStrokeStyle(3, 0x14161c));
          T(pMoves, x, y, g.sym === 'book' ? '▤' : g.sym, g.sym.length > 1 ? '15px' : '20px', '#ffffff', true);
          T(pMoves, x + 32, y, g.name, '20px', g.css, true, 0);
          pMoves.add(this.add.rectangle(x + 310, y, 130, 10, 0x0f131c).setOrigin(0, 0.5));
          if (n > 0)
            pMoves.add(
              this.add.rectangle(x + 310, y, Math.max(8, (130 * n) / mx), 10, g.col).setOrigin(0, 0.5),
            );
          T(pMoves, x + 480, y, String(n), '22px', '#f4f7fb', true);
        });
      T(
        pMoves,
        W / 2,
        H / 2 + 160,
        'Бонус за ходы: ELO ' + (eloB >= 0 ? '+' : '') + eloB + ', жетоны +' + tokB,
        '24px',
        eloB >= 0 ? '#7be39a' : '#ff8a8a',
        true,
      );
      const tabs = [];
      const setTab = (i) => {
        pInfo.setVisible(i === 0);
        pMoves.setVisible(i === 1);
        tabs.forEach((t, k) => {
          t.box.setFillStyle(k === i ? 0x3a5b8c : 0x2a3144);
          t.box.setStrokeStyle(3, k === i ? 0x8fd3ff : 0x596a96);
        });
      };
      [
        ['Информация', W / 2 - 125],
        ['Ходы', W / 2 + 125],
      ].forEach((d, idx) => {
        const box = this.add
          .rectangle(d[1], H / 2 - 225, 230, 46, 0x2a3144)
          .setStrokeStyle(3, 0x596a96)
          .setDepth(122)
          .setInteractive({ useHandCursor: true });
        const txt = this.add
          .text(d[1], H / 2 - 225, d[0], { fontFamily: 'Georgia, serif', fontSize: '24px', color: '#f4f7fb' })
          .setOrigin(0.5)
          .setDepth(123);
        box.on('pointerdown', () => {
          SFX.play('click');
          setTab(idx);
        });
        tabs.push({ box, txt });
        root.push(box, txt);
      });
      setTab(0);
    }
    if (rewards.length) this.time.delayedCall(700, () => SFX.play('reveal'));
    root.forEach((o) => o.setAlpha(0));
    this.tweens.add({ targets: root, alpha: 1, duration: 450 });
    const b1 = makeButton(
      this,
      W / 2 - 190,
      H / 2 + 295,
      340,
      64,
      this.net ? 'Найти игру' : 'Играть снова',
      () => (this.net ? goScene(this, 'lobby', { again: true }) : goScene(this, 'game')),
      { fill: 0x2f6b45, stroke: 0x7be39a, size: '26px' },
    );
    const b2 = makeButton(this, W / 2 + 190, H / 2 + 295, 340, 64, 'В меню', () => goScene(this, 'lobby'), {
      size: '26px',
    });
    [b1.box, b1.txt, b2.box, b2.txt].forEach((o) => o.setDepth(125));
    if (gift) {
      const gy = H / 2 + 230;
      const icon = this.add.graphics().setDepth(125);
      icon.fillStyle(0xd8342c, 1);
      icon.fillRoundedRect(W / 2 - 214, gy - 16, 44, 32, 5);
      icon.fillStyle(0xffd166, 1);
      icon.fillRect(W / 2 - 195, gy - 16, 6, 32);
      icon.fillRect(W / 2 - 214, gy - 4, 44, 6);
      icon.fillCircle(W / 2 - 199, gy - 17, 6);
      icon.fillCircle(W / 2 - 187, gy - 17, 6);
      const giftBox = this.add
        .rectangle(W / 2, gy, 460, 46, 0x2a3144, 0.92)
        .setStrokeStyle(3, 0xd7a943)
        .setDepth(124)
        .setInteractive({ useHandCursor: true });
      const giftLabel = this.add
        .text(W / 2 - 166, gy, 'Новогодний подарок — открыть', {
          fontFamily: 'Georgia, serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#f2dfb4',
          stroke: '#171b22',
          strokeThickness: 4,
        })
        .setOrigin(0, 0.5)
        .setDepth(125);
      let giftOpened = false;
      giftBox.on('pointerdown', () => {
        if (giftOpened) return;
        giftOpened = true;
        SFX.play('crate');
        const text =
          gift.kind === 'tokens'
            ? `+${gift.amount} жетонов (всего ${tokens})`
            : gift.kind === 'crystals'
              ? `+${gift.amount} кристаллов (всего ${crystals})`
              : `Новая фигура: ${TYPES[gift.type].name}`;
        giftLabel.setText(text).setColor('#9be3b0');
        giftBox.setStrokeStyle(3, 0x7be39a);
        this.time.delayedCall(260, () => SFX.play('reveal'));
      });
    }
  }
}
if (cheatOn) toggleCheat();
window.addEventListener('pagehide', () => {
  if (cheatOn) toggleCheat();
});
window.addEventListener('beforeunload', () => {
  if (cheatOn) toggleCheat();
});
const DPR = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
const gw = () => Math.round(window.innerWidth * DPR),
  gh = () => Math.round(window.innerHeight * DPR);
(() => {
  const textPrototype = Phaser.GameObjects.Text.prototype,
    setText = textPrototype.setText;
  textPrototype.setText = function (content) {
    this.__localeSource = content;
    return setText.call(this, translateText(content, SETTINGS.language));
  };
  const G = Phaser.GameObjects.GameObjectFactory.prototype,
    o = G.text; // CanvasRenderer reads frame.source.resolution set by the constructor, not setResolution().
  G.text = function (x, y, content, style) {
    const resolution = Math.max(1, Math.min(3, Math.ceil(Math.min(gw() / W, gh() / H)))),
      object = o.call(this, x, y, translateText(content, SETTINGS.language), { ...style, resolution });
    object.__localeSource = content;
    return object;
  };
})();
try {
  const TS = Phaser.Core && Phaser.Core.TimeStep;
  if (TS) {
    const _st = TS.prototype.step;
    TS.prototype.step = function (t) {
      try {
        _st.call(this, t);
      } catch (e) {
        softErr(e);
      }
    };
  }
} catch (e) {}
try {
  await document.fonts.load('400 32px "Russo One"', 'SLASHMATE Боссы Игрок');
} catch (error) {}
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: gw(),
  height: gh(),
  backgroundColor: '#141a28',
  render: { antialias: true, roundPixels: false },
  input: { activePointers: 3, touch: { capture: true } },
  disableContextMenu: true,
  scale: { mode: Phaser.Scale.NONE, width: gw(), height: gh(), zoom: 1 / DPR },
  scene: [Boot, Lobby, Main],
});
let rzT = 0;
function fitGame() {
  try {
    game.scale.setZoom(1 / DPR);
    game.scale.resize(gw(), gh());
  } catch (e) {}
}
['resize', 'orientationchange', 'fullscreenchange'].forEach((ev) =>
  window.addEventListener(ev, () => {
    fitGame();
    clearTimeout(rzT);
    rzT = setTimeout(fitGame, 250);
  }),
);
const portraitMQ = window.matchMedia('(orientation: portrait) and (max-width: 900px)');
function checkOrientation() {
  try {
    if (portraitMQ.matches) game.loop.sleep();
    else game.loop.wake();
  } catch (e) {}
}
if (portraitMQ.addEventListener) portraitMQ.addEventListener('change', checkOrientation);
else if (portraitMQ.addListener) portraitMQ.addListener(checkOrientation);
setTimeout(checkOrientation, 500);
