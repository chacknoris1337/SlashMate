import { W, H, MODES } from './rules.js';
import { makeButton } from './buttons.js';
import { magicText } from './typography.js';

const cx = W / 2,
  cy = H / 2;
const gold = '#ffd166',
  light = '#f7e7c6';

function panel(scene, width, height) {
  const root = scene.add.container(cx, cy).setDepth(300);
  const add = (o) => {
    root.add(o);
    return o;
  };
  add(scene.add.rectangle(0, 0, 8000, 6000, 0x070b14, 0.85).setInteractive());
  add(scene.add.rectangle(0, 6, width + 12, height + 12, 0x0b101c));
  add(scene.add.rectangle(0, 0, width, height, 0x1b2336).setStrokeStyle(4, 0xe3b26b));
  add(scene.add.rectangle(0, 0, width - 16, height - 16).setStrokeStyle(1, 0x4d5260));
  const text = (y, content, size, col = light, heading = false) => {
    const style = { fontSize: size + 'px', color: col, align: 'center', wordWrap: { width: width - 46 } };
    const label = heading
      ? magicText(scene, 0, y, content, style).setOrigin(0.5)
      : scene.add.text(0, y, content, { ...style, fontFamily: 'system-ui, sans-serif' }).setOrigin(0.5);
    return add(label);
  };
  const button = (x, y, label, cb, danger = false, size = '24px') =>
    makeButton(scene, x, y, 236, 54, label, cb, {
      parent: root,
      size,
      fill: danger ? 0x703435 : 0x2e4162,
      hover: danger ? 0x913940 : 0x435f8a,
      stroke: danger ? 0xf48a89 : 0x83a5d3,
    });
  return { root, add, text, button };
}

export function multiplayerModePanel(scene, choose, cancel) {
  const { root, text, button } = panel(scene, 680, 474);
  text(-188, 'МУЛЬТИПЛЕЕР', 32, gold, true);
  text(-137, 'Выберите формат автоматического подбора', 20, light);
  button(-220, -45, '1 на 1', () => choose('duel'), false, '22px');
  button(0, -45, 'FFA · 4 игрока', () => choose('ffa4'), false, '20px');
  button(220, -45, '2 на 2', () => choose('teams4'), false, '22px');
  text(28, 'В командном режиме союзники занимают диагональные углы.', 17, '#c4cde1');
  button(0, 176, 'Назад', cancel, true);
  return { root };
}

export function searchPanel(scene, net, mode, cancel) {
  const { root, add, text, button } = panel(scene, 680, 474);
  text(
    -194,
    net.clanBattle ? 'CLAN WAR · LIVE 1V1' : net.gamePushMultiplayer ? 'GAMEPUSH · LIVE 1V1' : net.yandexSessions ? 'YANDEX MULTIPLAYER · ASYNC 1V1' : net.format === 'ffa4' ? 'ГЛОБАЛЬНАЯ ОЧЕРЕДЬ   /   FFA · 4 ИГРОКА' : net.format === 'teams4' ? 'ГЛОБАЛЬНАЯ ОЧЕРЕДЬ   /   2 НА 2' : 'ГЛОБАЛЬНАЯ ОЧЕРЕДЬ   /   1 НА 1',
    17,
    gold,
  );
  const title = text(
    -142,
    net.clanBattle ? 'Ищем соперника из другого клана' : net.yandexSessions ? 'Загружаем записи соперников' : 'Поиск соперника',
    net.clanBattle ? 34 : 41,
    light,
    true,
  );
  for (const sign of [-1, 1]) {
    const x = sign * 126;
    add(scene.add.ellipse(x, 1, 100, 19, 0x070b14, 0.48));
    const piece = add(
      scene.add.image(x, -51, (sign === -1 ? 'white' : 'black') + '_knight').setDisplaySize(104, 104),
    );
    piece.setFlipX(sign === 1);
    scene.tweens.add({
      targets: piece,
      y: '-=7',
      duration: 840,
      delay: sign === 1 ? 400 : 0,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
  for (let i = 0; i < 3; i++) {
    const dot = add(scene.add.circle((i - 1) * 23, -42, 6, 0xffd166));
    scene.tweens.add({
      targets: dot,
      alpha: { from: 0.2, to: 1 },
      y: '-=5',
      duration: 470,
      delay: 180 * i,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
  const status = text(50, '', 24, '#a1d7ff');
  const hint = text(
    103,
    net.clanBattle
      ? 'Победа приносит клану 3 очка, поражение — 1. Ищем игрока из другого клана.'
      : net.yandexSessions
        ? 'Соперник из сохранённых партий Yandex Games. Это асинхронный, не одновременный матч.'
        : net.format === 'ffa4'
          ? 'Каждый против каждого. Матч начнётся, когда найдутся ещё три игрока.'
          : net.format === 'teams4'
            ? 'Автоматически соберём две команды по два игрока. Союзники будут в диагональных углах.'
            : mode === 'standard'
          ? 'Режим: Стандарт'
          : `${MODES[mode].name} — при совпадении выбора.\nИначе играем в «Стандарт».`,
    18,
    '#c4cde1',
  );
  const back = button(0, 176, 'Отмена', cancel);
  function update() {
    if (net.status === 'error') {
      title.setText('Поиск остановлен');
      status.setText(net.error).setColor('#ffaca8');
      hint.setText('');
      back.txt.setText('В меню');
      return;
    }
    const elapsed = Math.floor((Date.now() - net.started) / 1000);
    const clock = String(Math.floor(elapsed / 60)).padStart(2, '0') + ':' + String(elapsed % 60).padStart(2, '0');
    if (net.info) {
      title.setText(net.clanBattle ? 'Клановый соперник найден!' : 'Соперник найден!');
      status.setText('Подготовка поля…');
      hint.setText(net.clanBattle
        ? `${net.info.clanName}  vs  ${net.info.opponentClanName}`
        : MODES[net.info.mode].name);
    } else if (net.status === 'queued') {
      status.setText(net.clanBattle
        ? 'Ждём игрока из другого клана  ·  ' + clock
        : net.yandexSessions
          ? 'Ищем соперника…'
          : net.format === 'ffa4' || net.format === 'teams4'
            ? 'Ждём ещё трёх игроков  ·  ' + clock
            : 'Ждём второго игрока  ·  ' + clock);
    } else status.setText(net.status === 'recovering'
      ? 'Восстанавливаем связь…'
      : net.gamePushMultiplayer ? 'Подключаемся к GamePush…'
        : net.yandexSessions ? 'Обращаемся к Yandex Games SDK…' : 'Подключаемся к серверу…');
  }
  update();
  return { root, update };
}

// In a live game opening settings or the surrender prompt does not freeze the other player.
export function matchPanel(scene, kind, onMenu, onConfirm, onBack, onAccept, onDecline) {
  const { root, text, button } = panel(scene, 670, 292);
  const titles = {
    confirm: 'Сдаться?',
    recovering: 'Связь прервана',
    waiting: 'Соперник отключился',
    error: 'Матч недоступен',
    loading: 'Подготовка матча',
    leaving: 'Завершаем матч',
    cancelled: 'Матч отменён',
    drawOffer: 'Предложение ничьей',
  };
  text(-78, titles[kind], 36, gold, true);
  const message = text(-5, '', 22, '#e4ebfa');
  if (kind === 'confirm') {
    button(-135, 82, 'Продолжить', onBack);
    button(135, 82, 'Сдаться', onConfirm, true);
  } else if (kind === 'drawOffer') {
    button(-135, 82, 'Отклонить', onDecline, true);
    button(135, 82, 'Принять', onAccept);
  } else if (kind === 'error' || kind === 'cancelled') button(0, 82, 'В меню', onMenu);
  else if (kind === 'waiting' || kind === 'loading' || kind === 'recovering') button(0, 82, 'Выйти', onBack);
  return { kind, root, message };
}
