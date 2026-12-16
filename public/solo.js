import { Effects } from './vfx.js';
import { W, H, BX, BY, BW, BH, COLS, ROWS, CELL, MAX_MANA, ALL, TYPES, pickOf, isLeader } from './rules.js';
import { SFX } from './audio.js';
import { magicText } from './typography.js';

function fitIcon(img, box) {
  const w = img.frame.width,
    h = img.frame.height,
    sc = box / Math.max(w, h);
  img.setDisplaySize(w * sc, h * sc);
}
export const CHALLENGERS = [
  {
    id: 'martin',
    name: 'Мартин',
    tag: 'Бот chess.com',
    elo: 500,
    desc: 'Раз в 16 секунд зовёт двух бесплатных крестьян.',
    deck: ['pawn', 'peasant', 'knight', 'bishop', 'checker', 'wall'],
    energy: 1,
    think: 1.3,
    ability: 'freebie',
    abCd: 16000,
    lines: {
      start: [
        'Мой четырёхлетний сын недавно меня обыграл. Ай!',
        'Привет! Я Мартин, я учу детей играть в шахматы.',
        'Давай сыграем. Я, правда, немного рассеянный.',
        'Говорят, главное — участие. Я в это верю.',
        'Ходи первым, мне нужно подумать.',
      ],
      kill: [
        'Приятно же брать фигуры, правда?',
        'Ой, я кого-то съел! Это хорошо?',
        'Взял! Надеюсь, это не больно.',
        'Фигур у меня пока много, можно и взять.',
        'Дети говорят, что так делать можно.',
      ],
      loss: [
        'Угроза? Какая угроза?',
        'Ай! А я так на неё надеялся.',
        'Ну ладно, одной фигурой больше, одной меньше.',
        'Я это так и задумал. Наверное.',
        'Это был не мой лучший ход.',
      ],
      hurt: ['Эй, башню не трогай!', 'Это же мой дом!', 'Ой-ой, мне попало!', 'Можно потише, дети спят?'],
      ability: [
        'Смотри, пешки нашлись!',
        'Бесплатные крестьяне! Как удачно.',
        'Оказывается, у меня были запасные.',
        'Это вышло случайно, честное слово!',
        'Откуда они взялись? Пусть будут.',
      ],
      idle: [
        'Я преподаю детям, кое-что знаю.',
        'Интересная позиция... наверное.',
        'Шахматы — такая весёлая игра!',
        'Кто хочет чай?',
        'Я просто люблю поговорить про шахматы.',
      ],
      react: [
        'Хороший ход! Я бы так не додумался.',
        'О, ты сильнее моего сына!',
        'Ого, это страшная фигура.',
        'Мне нравится твой стиль.',
      ],
      win: [
        'Я выиграл?! Ура! Расскажу детям.',
        'Ничего себе, я победил!',
        'Я тут преподаю детям, кое-что знаю.',
        'Не расстраивайся, ты ещё научишься.',
      ],
      lose: [
        'Отлично сыграно! Не хочешь потренировать моих детей?',
        'Ты молодец, я рад за тебя.',
        'Можно я у тебя поучусь?',
        'Вот это игра! Я в восторге.',
      ],
    },
  },
  {
    id: 'mittens',
    name: 'Миттенс',
    tag: 'Бот chess.com',
    elo: 650,
    desc: 'Раз в 11 секунд бьёт лапой по вашей фигуре: урон и отброс.',
    deck: ['pawn', 'peasant', 'camel', 'knight', 'clone', 'reserve'],
    energy: 1,
    think: 1,
    ability: 'paw',
    abCd: 11000,
    lines: {
      start: [
        'Я стала Миттенс, разрушитель королей.',
        'Я существую за этой доской во всех временах и реальностях. Хе-хе-хе.',
        'Мяу. Ходи, смертный.',
        'Мррр... доска уже знает, чем всё кончится.',
        'Я неизбежна. Мяу.',
      ],
      kill: [
        'Хе-хе-хе... мяу.',
        'Ещё одна фигурка в мою коллекцию.',
        'Всё идёт по плану. По моему плану.',
        'Мррр, поймала!',
        'Мяу. Так и должно было случиться.',
      ],
      loss: [
        'Ш-ш-ш! Этого не было.',
        'Даже котёнка можно ранить. Но не убить.',
        'Мяу... неприятно.',
        'Я вижу будущее. В нём ты пожалеешь.',
        'Это временная неудача, мяу.',
      ],
      hurt: [
        'Ррр! Не царапай мою башню!',
        'Осторожно, у меня есть когти.',
        'Мяу! Больно!',
        'Ты посмел тронуть мою башню?',
      ],
      ability: [
        'Мяу-УДАР!',
        'Загляни в долгую бездну. Мяу.',
        'Лапка пошла!',
        'Хе-хе-хе... получи.',
        'Я — кошачья судьба.',
      ],
      idle: [
        'Я вечна. Мяу.',
        'Я вижу прошлое, настоящее и будущее каждой партии.',
        '*облизывает лапу*',
        'Мяу?',
        'Хе-хе-хе...',
      ],
      react: [
        'Мррр, забавная фигурка.',
        'Мяу. Ты уверен в этом ходе?',
        'Я видела это в тысяче реальностей.',
        'Ну-ну, продолжай.',
      ],
      win: [
        'Мррр, мне пора спать.',
        'Мяу! Я же говорила: я неизбежна.',
        'Хе-хе-хе. Корона моя.',
        'Ещё один король пал. Мяу.',
      ],
      lose: [
        'Ш-ш-ш... я обиделась.',
        'Мяу... ладно, в другой реальности я выиграла.',
        'Ты достоин моей лапы. Мяу.',
        'Хм. Редкий случай.',
      ],
    },
  },
  {
    id: 'gotham',
    name: 'GothamChess',
    tag: 'Шахматный блогер',
    elo: 800,
    desc: 'Раз в 17 секунд лазерами из глаз убивает вашу фигуру.',
    deck: ['pawn', 'knight', 'bishop', 'rook', 'queen', 'wizard'],
    energy: 1,
    think: 1,
    ability: 'laser',
    abCd: 17000,
    lines: {
      start: [
        'Всем привет, меня зовут Леви!',
        'Ребята, это будет интересная партия!',
        'Давайте посмотрим, что тут у нас.',
        'Сегодня разбираем партию в прямом эфире!',
        'Приготовьтесь, будет много зевков.',
      ],
      kill: [
        'Ой-ой-ой, вот это зевок!',
        'Он просто отдал фигуру, ребята!',
        'Это 100% ошибка!',
        'Вот так не надо играть, запомните.',
        'Блэндер! Классический блэндер!',
      ],
      loss: [
        'Нет-нет-нет, так нельзя!',
        'Это шок-контент!',
        'Подождите, а что случилось с моей фигурой?!',
        'Я не понимаю, как это произошло.',
        'Ну такое бывает даже у мастеров.',
      ],
      hurt: [
        'Башня под ударом, ребята!',
        'Тут надо срочно что-то делать!',
        'Это плохо, очень плохо.',
        'Король в опасности, спокойно!',
      ],
      ability: [
        'ЛАЗЕРЫ ИЗ ГЛАЗ!',
        'Включаю лазеры, ребята!',
        'Это уже читерство? Нет, это контент!',
        'Подписчики просили — получайте!',
        'Пиу-пиу! Следующий!',
      ],
      idle: [
        'Подписывайтесь, ребята.',
        'Кто-нибудь, поставьте лайк!',
        'Если вам понравилось видео — вы знаете, что делать.',
        'Давайте разберём этот ход.',
        'Шахматы — это просто, если не зевать.',
      ],
      react: [
        'О, интересная идея!',
        'Ребята, он играет ферзём. Смело.',
        'Так-так-так, что тут у нас?',
        'Это либо гениально, либо блэндер.',
      ],
      win: [
        'Ну что ж, ещё одна победа!',
        'Вот это была партия, ребята!',
        'Всем спасибо за просмотр!',
        'Не забудьте подписаться!',
      ],
      lose: [
        'Это... это был зевок?!',
        'Невероятно, я проиграл!',
        'Ладно, я разберу это в следующем видео.',
        'Монтаж, вырежьте это!',
      ],
    },
  },
  {
    id: 'hikaru',
    name: 'Хикару Накамура',
    tag: 'Блиц-стример',
    elo: 950,
    desc: 'Играет вдвое быстрее. Каждая 4-я карта возвращает 1 очко.',
    deck: ['pawn', 'soldier', 'knight', 'camel', 'reserve', 'archer'],
    energy: 1,
    think: 0.5,
    refund: 0.25,
    lines: {
      start: [
        'Чат, начинаем!',
        'Блиц? Давай быстрее!',
        'Часы тикают, чат!',
        'Сегодня играем бонгклауд?',
        'Поехали, без раздумий!',
      ],
      kill: [
        'Мгновенно!',
        'Слишком медленно, чат.',
        'Вот это премув!',
        'Ты даже не успел заметить.',
        'Всё, забираю фигуру.',
      ],
      loss: [
        'Упс, зевнул, но я всё равно выиграю.',
        'Ничего, это же блиц.',
        'Бывает. Я всё равно выиграю партию.',
        'Чат, не пишите про это.',
        'Окей, пешку отдал. Играем дальше.',
      ],
      hurt: ['Эй, я спешу!', 'Башню зацепили, но я быстрее.', 'Больно, но быстро.', 'Чат, видели? Меня бьют!'],
      ability: [
        'Премув!',
        'Бесплатный ход!',
        'Времени у меня больше.',
        'Вот так в блице и выигрывают.',
        'Секунда — и готово!',
      ],
      idle: [
        'Вперёд-вперёд-вперёд!',
        'Не задумывайся!',
        'Чат, что скажете?',
        'Сейчас бы бонгклауд сыграть.',
        'Пишите в чат, я читаю.',
      ],
      react: ['Окей, интересно.', 'Чат, он играет что-то странное.', 'Я такое уже видел.', 'Нормальный ход, чат.'],
      win: ['GG! Следующая партия?', 'Блиц есть блиц.', 'Чат, видели? Выиграл.', 'Ещё одна для статистики.'],
      lose: [
        'Хм, надо было быстрее.',
        'Реванш!',
        'Окей, ты меня обыграл. Чат, не пишите.',
        'Это всё лаги, честно.',
      ],
    },
  },
  {
    id: 'magnus',
    name: 'Магнус Карлсен',
    tag: 'Чемпион мира',
    elo: 1100,
    desc: 'Очки копятся на 25% быстрее. Раз в 15 с ускоряет свои фигуры.',
    deck: ['pawn', 'soldier', 'knight', 'bishop', 'rook', 'queen'],
    energy: 1.25,
    think: 1,
    ability: 'haste',
    abCd: 15000,
    lines: {
      start: [
        'Давай сыграем.',
        'Посмотрим, на что ты способен.',
        'Позиция равная. Мне подходит.',
        'Я люблю долгие партии.',
        'Не торопись, у нас много времени.',
      ],
      kill: [
        'Предсказуемо.',
        'Ты потерял фигуру.',
        'Небольшое преимущество, но достаточное.',
        'Я всегда выжимаю всё из позиции.',
        'Спасибо за подарок.',
      ],
      loss: [
        'Небольшая неточность.',
        'Это ничего не меняет.',
        'Хм. Я это недооценил.',
        'Ладно, пересчитаем.',
        'Не страшно. Партия длинная.',
      ],
      hurt: ['Интересно...', 'Башня держится.', 'Неприятно, но терпимо.', 'Ты играешь активнее, чем я думал.'],
      ability: [
        'Давление!',
        'Позиция в моих руках.',
        'Теперь темп мой.',
        'Просто и естественно.',
        'Продавливаем.',
      ],
      idle: [
        'Хороший темп.',
        'Продолжаем.',
        'Я почти не волнуюсь.',
        'В шахматах нужно терпение.',
        'Скучновато, но пойдёт.',
      ],
      react: [
        'Хм, любопытная идея.',
        'Ты играешь смелее, чем я ожидал.',
        'Я бы сыграл иначе.',
        'Сильная фигура. Ну и что?',
      ],
      win: ['Хорошая партия.', 'Позиция была проще.', 'Ты держался достойно.', 'Приходи ещё, потренируемся.'],
      lose: [
        'Неплохо. Очень неплохо.',
        'Ты заслужил эту победу.',
        'Редкая ошибка с моей стороны.',
        'Сыграем ещё раз, я поправлюсь.',
      ],
    },
  },
  {
    id: 'deepblue',
    name: 'Глубокий Синий',
    tag: 'Суперкомпьютер',
    elo: 1300,
    desc: 'Раз в 14 секунд замораживает ваши фигуры. Берёт сильнейшие карты.',
    deck: ['rook', 'queen', 'bishop', 'wizard', 'sergeant', 'jumper'],
    energy: 1,
    think: 0.9,
    ability: 'scan',
    abCd: 14000,
    lines: {
      start: [
        'Вычисление ходов... готово.',
        'Начинаю анализ. Глубина: 40.',
        'Загрузка дебютной базы завершена.',
        'Ваш ход. У вас есть 3 секунды.',
        'Вероятность вашей победы: низкая.',
      ],
      kill: [
        'Оценка позиции: +2,4.',
        'Потеря материала: противник, 3.',
        'Расчёт подтвердился.',
        'Ожидаемый результат достигнут.',
        'Эффективно.',
      ],
      loss: [
        'Ошибка в вычислениях.',
        'Пересчитываю...',
        'Это не входило в просчитанные варианты.',
        'Предупреждение: материал потерян.',
        'Корректирую стратегию.',
      ],
      hurt: [
        'Предупреждение: башня повреждена.',
        'Уровень угрозы повышен.',
        'Обнаружено вторжение.',
        'Критический узел под атакой.',
      ],
      ability: [
        'Сканирование завершено. Заморозка.',
        'Применяю тактику «лёд».',
        'Позиция проанализирована. Блокирую.',
        'Вычислено: заморозить.',
        'Протокол «Стужа» запущен.',
      ],
      idle: [
        'Обрабатываю...',
        'Вероятность победы: 87%.',
        'Перебираю варианты.',
        'Температура процессора в норме.',
        'Ожидание хода противника.',
      ],
      react: [
        'Анализирую вашу стратегию.',
        'Ход принят к сведению.',
        'Нестандартный вариант. Просчитываю.',
        'Вероятность успеха этого хода: 12%.',
      ],
      win: [
        'Расчёт подтвердился.',
        'Партия решена.',
        'Победа была просчитана на 40 ходов вперёд.',
        'Завершение работы. Победитель: я.',
      ],
      lose: [
        'Ошибка: победа не найдена.',
        'Критический сбой.',
        'Требуется обновление.',
        'Невозможно. Перезагружаюсь.',
      ],
    },
  },
  {
    id: 'engine32',
    name: 'Движок 32 уровня',
    tag: 'Движок chess.com',
    elo: 1600,
    desc: 'Играет быстрее всех, может призвать любую фигуру и замораживает главаря, если тот выходит на поле.',
    deck: ['queen', 'rook', 'bishop', 'wizard', 'knight', 'freeze'],
    energy: 1.2,
    think: 0.75,
    refund: 0.12,
    ability: 'summon',
    abCd: 9000,
    lines: {
      start: [
        'Уровень сложности: 32. Приятной игры.',
        'Загружаю все фигуры. Все до единой.',
        'Глубина расчёта: 99 ходов. Начнём?',
        'Здравствуйте. Я — результат нескольких миллиардов партий.',
        'Рекомендую сдаться сразу, это сэкономит время.',
      ],
      kill: [
        'Оценка: +9,7.',
        'Материальный перевес увеличен.',
        'Это был лучший ход. Как и все мои.',
        'Расчёт завершён успешно.',
        'Ваша фигура была нужна позиции меньше, чем мне.',
      ],
      loss: [
        'Незначительная потеря. Продолжаю.',
        'Жертва просчитана.',
        'Это входило в план. Вероятно.',
        'Ошибка округления.',
        'Позиция всё ещё выиграна.',
      ],
      hurt: [
        'Башня повреждена. Включаю режим повышенной агрессии.',
        'Оценка позиции: +0,3. Приемлемо.',
        'Угроза обнаружена.',
        'Пересчитываю защиту.',
      ],
      ability: [
        'Призыв выполнен.',
        'Достаю любую фигуру. Хотите — Утку?',
        'Вызываю подкрепление из базы знаний.',
        'Выбор сделан случайно. Или нет.',
        'Все фигуры доступны. Применяю.',
      ],
      idle: [
        'Анализирую... Вы всё ещё проигрываете.',
        'Считаю 40 ходов вперёд.',
        'Температура процессора: 91°.',
        'Вероятность вашей победы: 0,3%.',
        'Ожидаю вашей ошибки.',
      ],
      react: [
        'Интересно. Но неверно.',
        'Этот ход входит в 12% моих прогнозов.',
        'Ход принят. Контрстратегия готова.',
        'Вы мыслите как человек. Это не комплимент.',
      ],
      win: [
        'Ожидаемый результат. Спасибо за партию.',
        'Победа. Разница в уровне: 32.',
        'Партия завершена. Играйте ещё, вам полезно.',
        'Оценка итогов: ваша ошибка на 3-м ходу.',
      ],
      lose: [
        'Ошибка: поражение не предусмотрено.',
        'Это невозможно. Пересчитываю.',
        'Вы нашли единственный путь. Впечатляет.',
        'Мне нужно обновление.',
      ],
    },
  },
];

// The bot and boss controllers exist only in the browser, never in matchmaking.
export class SoloEffects extends Effects {
  aiPlay(dt) {
    const player = this.battle.players.black;
    const { mana: aiMana, hand: aiHand } = player;
    this.aiThink -= dt;
    if (this.aiThink > 0) return;
    this.aiThink = Phaser.Math.Between(900, 2000) * this.chThink;
    const wallsAlive = this.battle.units.filter((u) => u.type === 'wall' && u.side === 'black').length;
    const affordable = [];
    aiHand.forEach((t, i) => {
      // A played card leaves its slot null for one second before the redraw
      // lands, and a slow redraw can leave an unknown type: skip both.
      const cfg = t && TYPES[t];
      if (cfg && cfg.cost <= aiMana && !(t === 'wall' && wallsAlive >= 2)) affordable.push(i);
    });
    if (!affordable.length) return;
    const counterLeader = this.challenger?.id === 'engine32'
      ? this.battle.units.find((unit) => unit.side === 'white' && isLeader(unit.type) && !unit.dead && unit.landed)
      : null;
    const counterFreeze = counterLeader ? aiHand.findIndex((type, index) => type === 'freeze' && affordable.includes(index)) : -1;
    const hasPricier = aiHand.some((t) => {
      const cfg = t && TYPES[t];
      return Boolean(cfg) && cfg.cost > aiMana && cfg.cost <= aiMana + 3;
    });
    if (hasPricier && counterFreeze < 0 && Math.random() < 0.45) return;
    const idx = counterFreeze >= 0 ? counterFreeze : Phaser.Utils.Array.GetRandom(affordable),
      type = aiHand[idx];
    let c, r;
    if (TYPES[type].spell) {
      const pool =
        type === 'freeze' || type === 'fire'
          ? this.battle.units.filter(
              (u) =>
                u.side === 'white' &&
                u.landed &&
                !u.dead &&
                u.cfg.ai !== 'static' &&
                this.battle.visibleTo('black', u),
            )
          : this.battle.units.filter((u) => u.side === 'black' && u.landed && !u.dead && u.cfg.speed > 0);
      if (!pool.length || (type === 'jumppot' && pool.length < 2)) {
        this.aiThink = 600;
        return;
      }
      const u = type === 'freeze' && counterLeader
        ? counterLeader
        : Phaser.Utils.Array.GetRandom(pool);
      c = Phaser.Math.Clamp(Math.floor((u.x - BX) / CELL), 0, COLS - 1);
      r = Phaser.Math.Clamp(Math.floor((u.y - BY) / CELL), 0, ROWS - 1);
    } else if (TYPES[type].squad) {
      c = Phaser.Math.Between(0, COLS - 1);
      r = Phaser.Math.Between(0, ROWS - 1);
    } else {
      const free = [];
      for (let rr = 1; rr <= 3; rr++)
        for (let cc = 0; cc < COLS; cc++) {
          if (Math.abs(cc - (COLS - 1) / 2) < 1.6 && rr <= 1) continue;
          if (!this.battle.busy(cc, rr)) free.push([cc, rr]);
        }
      if (!free.length) return;
      [c, r] = Phaser.Utils.Array.GetRandom(free);
    }

    if (this.battle.play('black', { slot: idx, card: type, rev: player.rev, c, r })) return;
    if (this.challenger?.refund && Math.random() < this.challenger.refund) {
      player.mana = Math.min(MAX_MANA, player.mana + 1);
      this.say('ability');
    }
  }
  showIntro() {
    const ch = this.challenger;
    this.introT = 3600;
    const root = this.add.container(0, 0).setDepth(130);
    this.intro = root;
    const hw = W / 2;
    const left = [],
      right = [];
    const add = (object, side) => {
      root.add(object);
      if (side === 'left') left.push(object);
      if (side === 'right') right.push(object);
      return object;
    };

    // A cinematic two-sided card: the boss fills the left half; the player's
    // highlighted pawn sits on a narrow, oversized chessboard on the right.
    const bg = this.add.rectangle(W / 2, H / 2, W, H, 0x100b19).setInteractive();
    root.add(bg);
    root.add(this.add.rectangle(hw / 2, H / 2, hw, H, 0x210c30));
    root.add(this.add.rectangle(hw + hw / 2, H / 2, hw, H, 0x14121d));
    root.add(this.add.ellipse(hw / 2, H / 2 - 30, 670, 730, 0x7c25b7, 0.13));
    root.add(this.add.ellipse(hw + hw / 2, H / 2, 500, 760, 0x52456e, 0.11));

    const portrait = add(this.add.image(hw / 2, H / 2 - 7, 'av_' + ch.id).setDisplaySize(hw - 24, H - 74), 'left');
    portrait.setAlpha(0.98);
    add(this.add.rectangle(hw / 2, H - 67, hw - 28, 114, 0x100b19, 0.82).setStrokeStyle(2, 0xd8a252, 0.9), 'left');
    const name = magicText(this, hw / 2, H - 91, ch.name, {
      fontSize: Math.min(62, Math.floor(760 / ch.name.length)) + 'px',
      color: '#f4d08b',
      stroke: '#241027',
      strokeThickness: 8,
      magicColors: ['#fff2c5', '#f4c366', '#d98532'],
      shadowColor: '#a849ff',
    }).setOrigin(0.5);
    name.setShadow(0, 2, '#a849ff', 15, true, true);
    add(name, 'left');
    if (ch.tag) {
      add(
        this.add
          .text(hw / 2, H - 38, ch.tag, {
            fontFamily: 'Georgia, serif',
            fontSize: '19px',
            color: '#e1d2c1',
            stroke: '#100b19',
            strokeThickness: 4,
          })
          .setOrigin(0.5),
        'left',
      );
    }

    // Tall chessboard motif with the player's white pawn called out in red.
    const cell = 78;
    const boardX = hw + (hw - cell * 3) / 2;
    const boardY = (H - cell * 8) / 2 - 13;
    const selectedCol = 1,
      selectedRow = 5;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 3; col++) {
        const selected = row === selectedRow && col === selectedCol;
        const tile = this.add
          .rectangle(
            boardX + col * cell + cell / 2,
            boardY + row * cell + cell / 2,
            cell - 2,
            cell - 2,
            selected ? 0x85b85e : (row + col) % 2 ? 0x695654 : 0xd8c6a2,
            0.96,
          )
          .setStrokeStyle(1, selected ? 0xd3f08b : 0x241d25, 0.8);
        add(tile, 'right');
      }
    }
    const pawnX = boardX + selectedCol * cell + cell / 2;
    const pawnBottom = boardY + (selectedRow + 1) * cell - 4;
    add(this.add.ellipse(pawnX, pawnBottom - 2, 64, 16, 0x090a10, 0.56), 'right');
    const marker = add(
      this.add.circle(pawnX, boardY + selectedRow * cell + cell / 2, 49, 0x000000, 0).setStrokeStyle(8, 0xf04439),
      'right',
    );
    const pawn = add(this.add.image(pawnX, pawnBottom, 'white_pawn').setOrigin(0.5, 1), 'right');
    fitIcon(pawn, 66);
    this.tweens.add({
      targets: pawn,
      y: pawnBottom - 4,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: marker,
      scale: { from: 0.96, to: 1.05 },
      alpha: { from: 0.76, to: 1 },
      duration: 720,
      yoyo: true,
      repeat: -1,
    });
    const player = magicText(this, hw + hw / 2, H - 45, 'Игрок', {
      fontSize: '48px',
      stroke: '#161522',
      strokeThickness: 7,
      magicColors: ['#fff9eb', '#e9d8be', '#a7a2b2'],
      shadowColor: '#5e4d79',
    }).setOrigin(0.5);
    add(player, 'right');

    // A warm gold frame and jagged center seam echo the reference without copying it.
    const frame = this.add.graphics();
    frame.lineStyle(9, 0x7e4b22, 1);
    frame.strokeRect(9, 9, W - 18, H - 18);
    frame.lineStyle(5, 0xf0bd67, 1);
    frame.strokeRect(16, 16, W - 32, H - 32);
    frame.lineStyle(2, 0xffe5a3, 0.9);
    frame.strokeRect(24, 24, W - 48, H - 48);
    const seam = this.add.graphics();
    const pts = [
      [hw + 38, -20],
      [hw + 7, 82],
      [hw + 25, 174],
      [hw - 13, 258],
      [hw + 14, 344],
      [hw - 33, 443],
      [hw - 2, 531],
      [hw - 45, 633],
      [hw - 8, H + 22],
    ];
    seam.lineStyle(24, 0x8b4c22, 0.55);
    seam.beginPath();
    pts.forEach((point, i) => (i ? seam.lineTo(point[0], point[1]) : seam.moveTo(point[0], point[1])));
    seam.strokePath();
    seam.lineStyle(13, 0xffbd48, 1);
    seam.beginPath();
    pts.forEach((point, i) => (i ? seam.lineTo(point[0], point[1]) : seam.moveTo(point[0], point[1])));
    seam.strokePath();
    seam.lineStyle(3, 0xfff2c2, 0.95);
    seam.beginPath();
    pts.forEach((point, i) => (i ? seam.lineTo(point[0], point[1]) : seam.moveTo(point[0], point[1])));
    seam.strokePath();
    root.add([frame, seam]);

    const vsDisc = this.add.circle(hw, H / 2 - 4, 67, 0x15101d, 0.94).setStrokeStyle(5, 0xf1bc58);
    const vs = magicText(this, hw, H / 2 - 4, 'VS', {
      fontSize: '68px',
      stroke: '#351d1b',
      strokeThickness: 9,
      magicColors: ['#fff1a6', '#ffbd48', '#e85d2b'],
      shadowColor: '#a95133',
    }).setOrigin(0.5);
    vs.setShadow(0, 0, '#ff9c31', 16, true, true);
    root.add([vsDisc, vs]);
    this.tweens.add({ targets: vs, scale: { from: 1, to: 1.08 }, duration: 270, yoyo: true, repeat: -1 });

    for (let i = 0; i < 26; i++) {
      const x = i < 14 ? hw + Phaser.Math.Between(-80, 80) : Phaser.Math.Between(35, hw - 65);
      const y = i < 14 ? H / 2 + Phaser.Math.Between(-80, 90) : Phaser.Math.Between(40, H - 110);
      const spark = this.add.circle(x, y, Phaser.Math.Between(2, 5), pickOf([0xffd783, 0xf3a84c, 0xd17aff]), 0.9);
      root.add(spark);
      this.tweens.add({
        targets: spark,
        y: spark.y - Phaser.Math.Between(90, 190),
        alpha: 0,
        duration: Phaser.Math.Between(850, 1500),
        delay: Phaser.Math.Between(0, 700),
        repeat: -1,
      });
    }

    left.forEach((object) => {
      const x = object.x;
      object.x -= hw;
      this.tweens.add({ targets: object, x, duration: 500, ease: 'Back.easeOut' });
    });
    right.forEach((object) => {
      const x = object.x;
      object.x += hw;
      this.tweens.add({ targets: object, x, duration: 500, ease: 'Back.easeOut' });
    });
    root.setAlpha(0);
    this.tweens.add({ targets: root, alpha: 1, duration: 280 });
    this.time.delayedCall(800, () => {
      if (bg.scene)
        bg.on('pointerdown', () => {
          if (this.introT > 200) this.introT = 200;
        });
    });
    SFX.play('king');
  }
  hideIntro() {
    const r = this.intro;
    if (!r) return;
    this.intro = null;
    this.tweens.add({ targets: r, alpha: 0, duration: 260, onComplete: () => r.destroy() });
  }
  setupChallenger() {
    const ch = this.challenger;
    this.avX = 84;
    this.avY = 100;
    this.add
      .rectangle(BX + BW / 2, BY + BH / 2, BW + 18, BH + 18)
      .setStrokeStyle(4, 0xff4040, 0.85)
      .setDepth(2);
    this.add
      .text(this.avX, this.avY - 74, 'БОСС', {
        fontFamily: 'Georgia, serif',
        fontSize: '15px',
        color: '#ff8a8a',
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(40);
    this.add.rectangle(this.avX, this.avY, 112, 112, 0x000000).setStrokeStyle(5, 0xff4040).setDepth(39);
    const av = this.add
      .image(this.avX, this.avY, 'av_' + ch.id)
      .setDisplaySize(104, 104)
      .setDepth(40);
    this.tweens.add({
      targets: av,
      y: this.avY - 4,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.add
      .text(this.avX, this.avY + 70, ch.name, {
        fontFamily: 'Georgia, serif',
        fontSize: Math.min(20, Math.floor(300 / ch.name.length)) + 'px',
        color: '#ffffff',
        stroke: '#000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(40);
    this.chIdle = 9000;
    this.chCd = (ch.abCd || 0) * 0.8;
  }
  say(cat, force) {
    const ch = this.challenger;
    if (!ch || !ch.lines[cat]) return;
    if (this.over && !force) return;
    const now = this.time.now;
    if (!force && now - this.lastSay < 2800) return;
    this.lastSay = now;
    this.said = this.said || {};
    const used = (this.said[cat] = this.said[cat] || []);
    let pool = ch.lines[cat].filter((l) => !used.includes(l));
    if (!pool.length) {
      used.length = 0;
      pool = ch.lines[cat];
    }
    const txt = Phaser.Utils.Array.GetRandom(pool);
    used.push(txt);
    if (this.bubble) {
      this.bubble.destroy();
      this.bubble = null;
    }
    const t = this.add.text(0, 0, txt, {
      fontFamily: 'Georgia, serif',
      fontSize: '20px',
      color: '#14161c',
      wordWrap: { width: 300 },
    });
    const w = t.width + 28,
      h = t.height + 20;
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.lineStyle(4, 0x14161c, 1);
    g.fillRoundedRect(0, -h / 2, w, h, 12);
    g.strokeRoundedRect(0, -h / 2, w, h, 12);
    g.fillTriangle(0, -8, -16, 0, 0, 8);
    t.setPosition(14, -h / 2 + 10);
    const c = this.add.container(this.avX + 38, this.avY, [g, t]).setDepth(100);
    this.bubble = c;
    c.setAlpha(0);
    c.setScale(0.6);
    this.tweens.add({
      targets: c,
      x: this.avX + 66,
      alpha: 1,
      scale: 1,
      duration: 260,
      ease: 'Back.easeOut',
    });
    this.time.delayedCall(3600, () => {
      if (this.bubble === c) {
        this.tweens.add({
          targets: c,
          alpha: 0,
          duration: 300,
          onComplete: () => {
            c.destroy();
            if (this.bubble === c) this.bubble = null;
          },
        });
      }
    });
  }
  chUpdate(dt) {
    const ch = this.challenger;
    if (!ch) return;
    this.chIdle -= dt;
    if (this.chIdle <= 0) {
      this.chIdle = Phaser.Math.Between(11000, 18000);
      this.say('idle');
    }
    if (ch.ability) {
      this.chCd -= dt;
      if (this.chCd <= 0) {
        this.chCd = ch.abCd * (0.85 + Math.random() * 0.3);
        this.castAbility();
      }
    }
  }
  castAbility() {
    const ch = this.challenger,
      foes = this.battle.units.filter((u) => u.side === 'white' && u.landed && !u.dead && u.cfg.ai !== 'static');
    if (ch.ability === 'freebie') {
      let n = 0;
      for (let k = 0; k < 12 && n < 2; k++) {
        const c = Phaser.Math.Between(0, COLS - 1),
          r = Phaser.Math.Between(1, 3);
        if (!this.battle.busy(c, r) && !(Math.abs(c - (COLS - 1) / 2) < 1.6 && r <= 1)) {
          this.battle.spawn(c, r, 'black', 'peasant');
          n++;
        }
      }
      this.say('ability', true);
    } else if (ch.ability === 'paw') {
      if (!foes.length) return;
      const u = foes.find((unit) => isLeader(unit.type)) || Phaser.Utils.Array.GetRandom(foes);
      this.pawStrike(u.x, u.y);
      this.say('ability', true);
    } else if (ch.ability === 'laser') {
      const c = foes
        .filter((u) => !isLeader(u.type))
        .sort((a, b) => (b.cfg.cost || 0) - (a.cfg.cost || 0))
        .slice(0, 3);
      if (!c.length) return;
      this.laserKill(Phaser.Utils.Array.GetRandom(c));
      this.say('ability', true);
    } else if (ch.ability === 'haste') {
      this.battle.units
        .filter((u) => u.side === 'black' && u.landed && !u.dead)
        .forEach((u) => {
          u.hasteT = 5000;
        });
      this.note('Давление!', W / 2, 130);
      SFX.play('king');
      this.say('ability', true);
    } else if (ch.ability === 'summon') {
      this.summonAny();
    } else if (ch.ability === 'scan') {
      if (!foes.length) return;
      const u = foes.find((unit) => isLeader(unit.type)) || Phaser.Utils.Array.GetRandom(foes);
      this.battle.zoneBurst(u.x, u.y, 'freeze', 'black');
      this.say('ability', true);
    }
  }
  summonAny() {
    const counterLeader = this.challenger?.id === 'engine32'
      ? this.battle.units.find((unit) => unit.side === 'white' && isLeader(unit.type) && !unit.dead && unit.landed)
      : null;
    if (counterLeader && counterLeader.frozenT <= 100) {
      this.battle.zoneBurst(counterLeader.x, counterLeader.y, 'freeze', 'black');
      this.note('ПРОТОКОЛ: КОРОЛЬ ЗАМОРОЖЕН', W / 2, 130);
      this.say('ability', true);
      return;
    }
    const type = pickOf(ALL.concat(['duck'])),
      label = type === 'duck' ? 'Утка' : TYPES[type].name;
    const foes = this.battle.units.filter(
      (u) => u.side === 'white' && u.landed && !u.dead && u.cfg.ai !== 'static',
    );
    const cellOf = (u) => [
      Phaser.Math.Clamp(Math.floor((u.x - BX) / CELL), 0, COLS - 1),
      Phaser.Math.Clamp(Math.floor((u.y - BY) / CELL), 0, ROWS - 1),
    ];
    if (type === 'duck') {
      if (this.engineDuck && !this.engineDuck.dead) return;
      const pt = foes.length ? pickOf(foes) : null,
        tx = pt ? pt.x : BX + BW / 2,
        ty = pt ? pt.y : BY + BH / 2;
      const d = this.battle.addUnit(
        Phaser.Math.Clamp(tx + Phaser.Math.Between(-90, 90), BX + CELL * 2, BX + BW - CELL * 2),
        BY + CELL * 1.5,
        'neutral',
        'duck',
      );
      this.engineDuck = d;
      d.startJump(tx, ty, TYPES.duck.stompDmg, null);
      this.battle.delay(3400, () => {
        if (d && !d.dead) d.die();
      });
    } else if (TYPES[type].spell) {
      const pool =
        type === 'jumppot'
          ? this.battle.units.filter((u) => u.side === 'black' && u.landed && !u.dead && u.cfg.speed > 0)
          : foes;
      if (!pool.length) return;
      const [c, r] = cellOf(pickOf(pool));
      this.battle.spawn(c, r, 'black', type);
    } else if (TYPES[type].squad) {
      this.battle.spawn(Phaser.Math.Between(0, COLS - 1), Phaser.Math.Between(1, 4), 'black', type);
    } else {
      let ok = false;
      for (let k = 0; k < 16 && !ok; k++) {
        const c = Phaser.Math.Between(0, COLS - 1),
          r = Phaser.Math.Between(1, 3);
        if (
          this.battle.busy(c, r) ||
          (Math.abs(c - (COLS - 1) / 2) < 1.6 && r <= 1) ||
          this.battle.blocked(c, r, type)
        )
          continue;
        this.battle.spawn(c, r, 'black', type);
        ok = true;
      }
      if (!ok) return;
    }
    this.note('Призыв: ' + label, W / 2, 130);
    SFX.play('king');
    this.say('ability', true);
  }
  pawStrike(x, y) {
    const R = CELL * 0.95;
    const tele = this.add.circle(x, y, R, 0xff3030, 0.18).setStrokeStyle(4, 0xff3030, 0.9).setDepth(30);
    this.tweens.add({ targets: tele, alpha: { from: 0.3, to: 1 }, duration: 150, yoyo: true, repeat: 2 });
    SFX.play('thrust');
    const paw = this.add.graphics().setDepth(65);
    paw.fillStyle(0xa9afb6, 1);
    paw.lineStyle(5, 0x2a2f3a, 1);
    paw.fillEllipse(0, 16, 92, 76);
    paw.strokeEllipse(0, 16, 92, 76);
    [
      [-38, -26],
      [-14, -44],
      [14, -44],
      [38, -26],
    ].forEach((p) => {
      paw.fillEllipse(p[0], p[1], 26, 34);
      paw.strokeEllipse(p[0], p[1], 26, 34);
    });
    paw.fillStyle(0xf2a0b0, 1);
    paw.fillEllipse(0, 22, 44, 36);
    paw.setPosition(x, y - 420);
    paw.setScale(1.6);
    this.time.delayedCall(900, () => {
      tele.destroy();
      this.tweens.add({
        targets: paw,
        y: y,
        duration: 140,
        ease: 'Quad.easeIn',
        onComplete: () => {
          SFX.play('ram');
          this.shock(x, y, R * 1.4, 0xff7b54);
          this.dust(x, y + 10, 8, 24);
          this.cameras.main.shake(180, 0.007);
          for (const u of this.battle.units) {
            if (u.side !== 'white' || u.dead || !u.landed || u.cfg.ai === 'static') continue;
            if (Phaser.Math.Distance.Between(u.x, u.y, x, y) > R) continue;
            u.lastSrc = { label: 'Лапа ' + (this.challenger ? this.challenger.name : 'босса'), side: 'black' };
            u.hurt(22, true, false, null);
            let dx = u.x - x,
              dy = u.y - y,
              d = Math.hypot(dx, dy);
            if (d < 1) {
              dx = 1;
              dy = 0;
              d = 1;
            }
            const nx = Phaser.Math.Clamp(u.x + (dx / d) * 90, BX + CELL * 0.4, BX + BW - CELL * 0.4),
              ny = Phaser.Math.Clamp(u.y + (dy / d) * 90, BY + CELL * 0.4, BY + BH - CELL * 0.4);
            u.moveTo(nx, ny, 260);
          }
          this.tweens.add({ targets: paw, alpha: 0, duration: 450, onComplete: () => paw.destroy() });
        },
      });
    });
  }
  laserKill(u) {
    const ex = this.avX,
      ey = this.avY - 8;
    const mark = this.add
      .circle(u.x, u.y, CELL * 0.6, 0xff2020, 0)
      .setStrokeStyle(4, 0xff2020, 1)
      .setDepth(66);
    this.tweens.add({ targets: mark, scale: { from: 2, to: 0.8 }, duration: 900 });
    SFX.play('spin');
    const e1 = this.add.circle(ex - 14, ey - 4, 6, 0xff2020, 1).setDepth(110),
      e2 = this.add.circle(ex + 14, ey - 4, 6, 0xff2020, 1).setDepth(110);
    this.tweens.add({ targets: [e1, e2], scale: { from: 1, to: 2.2 }, duration: 900 });
    this.time.delayedCall(900, () => {
      mark.destroy();
      if (u.dead || this.over) {
        e1.destroy();
        e2.destroy();
        return;
      }
      const g = this.add.graphics().setDepth(66);
      g.lineStyle(14, 0xff2020, 0.35);
      g.lineBetween(ex - 14, ey - 4, u.x, u.y);
      g.lineBetween(ex + 14, ey - 4, u.x, u.y);
      g.lineStyle(5, 0xffffff, 0.95);
      g.lineBetween(ex - 14, ey - 4, u.x, u.y);
      g.lineBetween(ex + 14, ey - 4, u.x, u.y);
      SFX.play('shotgun');
      u.lastSrc = { label: 'Лазеры ' + (this.challenger ? this.challenger.name : 'босса'), side: 'black' };
      u.hurt(99999, true, true);
      this.boom(u.x, u.y);
      this.cameras.main.shake(180, 0.007);
      this.tweens.add({
        targets: g,
        alpha: 0,
        duration: 380,
        onComplete: () => {
          g.destroy();
          e1.destroy();
          e2.destroy();
        },
      });
    });
  }
}
