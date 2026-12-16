export const ACHIEVEMENT_MODES = Object.freeze(['blitz', 'blind', 'strategy', 'duck']);
export const PAWN_VARIANTS = Object.freeze(['pawn', 'peasant', 'soldier', 'berolina']);

export const ACHIEVEMENTS = Object.freeze([
  { id: 'hello', title: 'Привет!', description: 'Первый раз зайти в меню достижений.', icon: '👋', color: 0xffd166 },
  { id: 'boxes10', title: 'Пополнение', description: 'Открыть ящик 10 раз.', icon: '📦', color: 0x8fd3ff },
  { id: 'boxes50', title: 'Лудоман', description: 'Открыть ящик 50 раз.', icon: '🎰', color: 0xd0a1ff },
  { id: 'collect20', title: 'Собиратель', description: 'Собрать 20 фигур в коллекцию.', icon: '♟', color: 0x9be3b0 },
  { id: 'collect30', title: 'Стратег', description: 'Собрать 30 фигур в коллекцию.', icon: '♜', color: 0x8fd3ff },
  { id: 'collectAll', title: 'Коллекционер', description: 'Собрать все фигуры и всех главарей.', icon: '♛', color: 0xffd166 },
  { id: 'firstDifficult', title: 'Откуда взялся?', description: 'Сделать первый сложный ход.', icon: '⚡', color: 0xb58cff },
  { id: 'firstBrilliant', title: 'БРИЛЛИАНТ!!', description: 'Сделать первый бриллиантовый ход.', icon: '✨', color: 0x7ff5ea },
  { id: 'brilliant3', title: 'Алмаз', description: 'Сделать 3 или больше бриллиантовых ходов за одну игру.', icon: '💎', color: 0x62e4dc },
  { id: 'pawnKing', title: 'Размер имеет значение', description: 'Убить вражеского короля пешкой или её вариантом.', icon: '🐜', color: 0x9be3b0 },
  { id: 'beatMartin', title: 'Учись играть', description: 'Победить Мартина.', icon: '🎓', color: 0xffd166 },
  { id: 'beatMittens', title: 'Собаки лучше', description: 'Победить Миттенса.', icon: '🐈', color: 0xe5a2ff },
  { id: 'beatGotham', title: 'Он пожертвовал КОРОЛЁМ', description: 'Победить GothamChess.', icon: '🎥', color: 0xff9f43 },
  { id: 'beatHikaru', title: 'Тише едешь, дальше будешь', description: 'Победить Хикару Накамура.', icon: '♞', color: 0x8fd3ff },
  { id: 'beatMagnus', title: 'Новый топ 1', description: 'Победить Магнуса Карлсена.', icon: '♔', color: 0xffd166 },
  { id: 'beatDeepBlue', title: 'Мелководный красный', description: 'Победить Глубокого Синего.', icon: '🖥', color: 0x5aa9ff },
  { id: 'beatEngine32', title: 'Невозможное возможно', description: 'Победить Движок 32 уровня.', icon: '⚙', color: 0xff8a8a },
  { id: 'craftAll', title: 'Крафтер', description: 'Получить все фигуры, доступные через крафт.', icon: '⚒', color: 0xffb36c },
  { id: 'mastery', title: 'Уровень повышен!', description: 'Получить мастерство хотя бы на одной фигуре.', icon: '★', color: 0xd8a8ff },
  { id: 'allModes', title: 'Пилигрим', description: 'Сыграть во все альтернативные режимы.', icon: '🧭', color: 0x9be3b0 },
  { id: 'oneFigureWin', title: 'Война клонов', description: 'Победить, выставляя фигуры только одного вида.', icon: '🧬', color: 0x7ff5ea },
  { id: 'kingRevenge', title: 'Месть', description: 'Убить вражеского короля своим королём.', icon: '☠', color: 0xff7a7a },
]);

const ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS.map(({ id }) => id));

export function normalizeAchievementState(value) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    unlocked: [...new Set(Array.isArray(source.unlocked) ? source.unlocked.filter((id) => ACHIEVEMENT_IDS.has(id)) : [])],
    boxesOpened: Math.max(0, Math.floor(Number(source.boxesOpened) || 0)),
    modesPlayed: [...new Set(Array.isArray(source.modesPlayed) ? source.modesPlayed.filter((mode) => ACHIEVEMENT_MODES.includes(mode)) : [])],
    crafted: [...new Set(Array.isArray(source.crafted) ? source.crafted.filter((type) => typeof type === 'string') : [])],
  };
}

export function unlockAchievement(state, id) {
  const current = normalizeAchievementState(state);
  if (!ACHIEVEMENT_IDS.has(id) || current.unlocked.includes(id))
    return { state: current, newlyUnlocked: false };
  return { state: { ...current, unlocked: [...current.unlocked, id] }, newlyUnlocked: true };
}

export function recordAchievementBoxOpen(state) {
  const next = normalizeAchievementState(state);
  next.boxesOpened++;
  return next;
}

export function recordAchievementMode(state, mode) {
  const next = normalizeAchievementState(state);
  if (ACHIEVEMENT_MODES.includes(mode) && !next.modesPlayed.includes(mode)) next.modesPlayed.push(mode);
  return next;
}

export function recordCraftedAchievementFigure(state, type) {
  const next = normalizeAchievementState(state);
  if (typeof type === 'string' && !next.crafted.includes(type)) next.crafted.push(type);
  return next;
}

export function achievementMilestones(state, {
  figureCount = 0,
  figureTotal = 0,
  craftOwned = [],
  craftable = [],
  beaten = [],
  hasMastery = false,
} = {}) {
  const current = normalizeAchievementState(state),
    earned = new Set(current.unlocked),
    result = [];
  const maybe = (id, condition) => {
    if (condition && !earned.has(id)) {
      earned.add(id);
      result.push(id);
    }
  };

  maybe('boxes10', current.boxesOpened >= 10);
  maybe('boxes50', current.boxesOpened >= 50);
  maybe('collect20', figureCount >= 20);
  maybe('collect30', figureCount >= 30);
  maybe('collectAll', figureTotal > 0 && figureCount >= figureTotal);
  const obtainedCraftables = new Set([...current.crafted, ...craftOwned]);
  maybe('craftAll', craftable.length > 0 && craftable.every((type) => obtainedCraftables.has(type)));
  maybe('mastery', hasMastery);

  const beatenSet = new Set(beaten);
  for (const [challenger, id] of [
    ['martin', 'beatMartin'], ['mittens', 'beatMittens'], ['gotham', 'beatGotham'],
    ['hikaru', 'beatHikaru'], ['magnus', 'beatMagnus'], ['deepblue', 'beatDeepBlue'],
    ['engine32', 'beatEngine32'],
  ]) maybe(id, beatenSet.has(challenger));
  maybe('allModes', ACHIEVEMENT_MODES.every((mode) => current.modesPlayed.includes(mode)));
  return result;
}
