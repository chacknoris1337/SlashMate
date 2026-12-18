const SESSION = 'slashmate.match';
const errors = {
  deck: 'Проверьте состав колоды.',
  mode: 'Стратегический захват пока доступен только в дуэли 1 на 1.',
  expired: 'Матч уже завершён или недоступен.',
  replaced: 'Матч открыт в другой вкладке.',
  unavailable: 'Нет связи с сервером. Проверьте подключение.',
  standalone: 'Скачанный HTML работает офлайн. Для сетевой игры откройте SlashMate с адреса сервера.',
  platformServer: 'Сетевой режим для этой версии игры ещё не подключён к серверу.',
  clan: 'Клановая битва доступна только участникам клана. Обновите список кланов и попробуйте ещё раз.',
};

export const denied = {
  inactive: 'Дождитесь начала боя',
  hand: 'Карты обновились',
  half: 'Только в своей зоне размещения!',
  mana: 'Не хватает очков',
  busy: 'Клетка занята',
  cooldown: 'Действие ещё перезаряжается',
  buildZone: 'Строить можно возле захваченной точки',
  noUnits: 'В выбранном отряде пока нет фигур',
  command: 'Неверная команда отряду',
  unique: 'На поле может быть только один мега-конь',
  squadZone: 'Призывайте фигуры в зоне выбранного отряда',
};

function saveTicket(value) {
  // One anonymous seat per tab, surviving reloads but not kept in URLs or profiles.
  try {
    if (value) sessionStorage.setItem(SESSION, value);
    else sessionStorage.removeItem(SESSION);
  } catch {
    /* in-memory recovery still works */
  }
}

export class Online {
  constructor() {
    this.status = 'idle';
    this.socket = null;
    this.info = null;
    this.result = null;
    this.pending = null;
    this.ticket = null;
    this.attached = false;
    this.error = '';
    this.denial = null;
    this.leaving = false;
    this.drawOffer = false;
    this.drawReply = null;
    this.drawNotice = null;
    this.retry = 0;
    this.started = Date.now();
    this.lastOnline = this.started;
  }

  search(deck, masters, mode, queueOptions = null, leader = 'king') {
    this.join = { type: 'join', deck, masters, mode };
    if (leader !== 'king') this.join.leader = leader;
    if (queueOptions?.format === 'ffa4' || queueOptions?.format === 'teams4') this.join.format = queueOptions.format;
    if (queueOptions?.queue === 'clan' && typeof queueOptions.playerId === 'string') {
      this.join.queue = 'clan';
      this.join.playerId = queueOptions.playerId;
      this.clanBattle = true;
    }
    this.connect();
  }

  restore() {
    try {
      this.ticket = sessionStorage.getItem(SESSION);
    } catch {
      return false;
    }
    if (!this.ticket) return false;
    this.connect();
    return true;
  }

  send(message) {
    if (this.socket?.readyState !== WebSocket.OPEN) return false;
    this.socket.send(JSON.stringify(message));
    return true;
  }

  connect() {
    if (location.protocol === 'file:') {
      this.fail('standalone');
      return;
    }
    const serverOverride = window.SLASHMATE_WS_URL;
    if (window.YaGames && !serverOverride) {
      this.fail('platformServer');
      return;
    }
    this.status = this.ticket || this.retry ? 'recovering' : 'connecting';
    const url = new URL(serverOverride || '/ws', window.location.href);
    if (serverOverride) {
      if (url.protocol === 'https:') url.protocol = 'wss:';
      else if (url.protocol === 'http:') url.protocol = 'ws:';
    } else url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    let socket;
    try {
      socket = new WebSocket(url);
    } catch {
      this.fail('unavailable');
      return;
    }
    this.socket = socket;
    socket.onopen = () => {
      if (socket !== this.socket) return;
      this.send(this.ticket ? { type: 'resume', ticket: this.ticket } : this.join);
    };
    const watch = () => {
      clearTimeout(this.watchdog);
      this.watchdog = setTimeout(() => {
        if (socket !== this.socket) return;
        this.disconnect();
        this.reconnect();
      }, 12500);
    };
    watch();
    socket.onmessage = ({ data }) => {
      if (socket !== this.socket) return;
      watch();
      this.retry = 0;
      this.lastOnline = Date.now();
      this.receive(JSON.parse(data));
    };
    socket.onclose = () => {
      if (socket !== this.socket) return;
      this.disconnect();
      this.reconnect();
    };
  }

  reconnect() {
    if (this.result) return;
    if (Date.now() - this.lastOnline > (this.ticket ? 45000 : 20000)) {
      this.fail('unavailable');
      return;
    }
    this.status = 'recovering';
    this.retryTimer = setTimeout(() => this.connect(), Math.min(3000, 400 * 2 ** this.retry++));
  }

  receive(message) {
    if (message.type === 'ping') return this.send({ type: 'pong' });
    if (message.type === 'error') return this.fail(message.code);
    if (message.type === 'queued') {
      this.status = 'queued';
    } else if (message.type === 'matched') {
      this.info = message;
      this.ticket = message.ticket;
      saveTicket(this.ticket);
      this.status = 'matched';
      if (this.leaving) this.leave();
      else if (this.attached) this.ready();
    } else if (message.type === 'drawOffer') {
      this.drawNotice = message;
    } else if (message.type === 'drawReply') {
      this.drawReply = message;
    } else if (message.type === 'denied') {
      this.denial = message.code;
    } else if (message.type === 'state' && message.id === this.info?.id) {
      // Coalesce old positions while retaining short-lived effects between render frames.
      if (this.pending) message.events = this.pending.events.concat(message.events).slice(-150);
      this.pending = message;
    } else if (message.type === 'result' && message.id === this.info?.id) {
      this.status = 'finished';
      this.result = message;
      this.pending = message.state;
      clearTimeout(this.watchdog);
    }
  }

  ready() {
    this.attached = true;
    if (!this.result) this.send({ type: 'ready', id: this.info.id });
  }

  play(action) {
    if (this.status !== 'matched' || this.leaving) return;
    this.send({ type: 'play', id: this.info.id, ...action });
  }

  offerDraw() {
    if (this.status === 'matched') this.send({ type: 'drawOffer', id: this.info.id });
  }

  replyDraw(accept) {
    if (this.status !== 'matched') return;
    this.drawNotice = null;
    this.send({ type: 'drawReply', id: this.info.id, accept });
  }

  leave() {
    this.leaving = true;
    this.send({ type: 'leave' });
  }

  fail(code) {
    this.status = 'error';
    this.error = errors[code] || 'Не удалось начать матч.';
    this.disconnect();
    saveTicket(null);
  }

  disconnect() {
    clearTimeout(this.watchdog);
    clearTimeout(this.retryTimer);
    const ws = this.socket;
    this.socket = null;
    ws?.close();
  }

  cancel() {
    this.send({ type: 'cancel' });
    this.disconnect();
    saveTicket(null);
  }

  acknowledge() {
    this.send({ type: 'ack', id: this.info.id });
    saveTicket(null);
    this.disconnect();
  }
}
