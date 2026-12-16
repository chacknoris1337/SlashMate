import { Match } from '../server/match.js';
import { ALL, DECK_MAX, DECK_MIN, MASTER, MODES, LEADERS } from './rules.js';
import { Online } from './online.js';
import { initGamePush } from './gamepush.js';

const EVENT_NAME = 'slashmate-match';
const QUEUE_TAG = 'slashmate-pvp';

function entries(result) {
  return Array.isArray(result) ? result : Array.isArray(result?.items) ? result.items : [];
}

function validHello(value) {
  return value && Array.isArray(value.deck) && value.deck.length >= DECK_MIN && value.deck.length <= DECK_MAX &&
    value.deck.every((type) => ALL.includes(type)) && Array.isArray(value.masters) &&
    value.masters.every((type) => value.deck.includes(type) && MASTER[type]) &&
    LEADERS.includes(value.leader || 'king') && MODES[value.mode] && typeof value.name === 'string';
}

export class GamePushOnline extends Online {
  constructor() {
    super();
    this.gp = null;
    this.channelId = null;
    this.localId = null;
    this.handshakes = new Map();
    this.match = null;
    this.seatsById = new Map();
    this.tickTimer = null;
    this.helloTimer = null;
    this.reconcileTimer = null;
    this.reconciling = false;
    this.onMessage = (event) => this.receiveGamePush(event);
    this.onPlayerLeft = (event) => this.playerLeft(event);
    this.onBecameHost = () => this.handleHostChange();
    this._cleaned = false;
  }

  search(deck, masters, mode, queueOptions = null, leader = 'king') {
    this.join = { deck: deck.slice(), masters: masters.slice(), mode };
    if (leader !== 'king') this.join.leader = leader;
    this.queueOptions = queueOptions;
    this.started = Date.now();
    this.status = 'connecting';
    void this.connectGamePush();
  }

  async connectGamePush() {
    try {
      const gp = await initGamePush();
      await gp.player?.ready;
      if (this._cleaned) return;
      if (!gp.multiplayer?.connect || !gp.multiplayer?.sendMessage || !gp.channels?.fetchChannels || !gp.channels?.createChannel)
        throw new Error('В GamePush включите Channels и Multiplayer для этого проекта.');
      this.gp = gp;
      this.localId = String(gp.player?.id ?? '');
      if (!this.localId) throw new Error('GamePush не выдал игроку ID. Включите авторизацию игрока в панели проекта.');

      this.queueTag = this.queueOptions?.queue === 'clan' ? 'clan' : 'open';
      const response = await gp.channels.fetchChannels({ tags: [QUEUE_TAG, this.queueTag], limit: 100 });
      const openRooms = entries(response)
        .filter((item) => item?.id && Number(item.membersCount ?? item.members?.length ?? 0) < Number(item.capacity || 2))
        .sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));
      let channel = null;
      for (const candidate of openRooms) {
        try {
          if (!candidate.isJoined) await gp.channels.join({ channelId: candidate.id });
          channel = candidate;
          break;
        } catch (error) {
          console.warn('GamePush queue room was filled before joining', error);
        }
      }
      if (!channel) {
        const config = window.SLASHMATE_GAMEPUSH || {};
        channel = await gp.channels.createChannel({
          template: config.pvpTemplate || 'slashmate_pvp',
          tags: [QUEUE_TAG, this.queueTag],
          capacity: 2,
          name: 'SlashMate PvP',
          description: 'Automatic live 1v1 matchmaking',
          private: false,
          visible: true,
        });
      }

      this.channelId = channel.id;
      gp.multiplayer.onMessage?.(this.onMessage);
      gp.multiplayer.on?.('playerLeft', this.onPlayerLeft);
      gp.multiplayer.on?.('becameHost', this.onBecameHost);
      gp.multiplayer.on?.('hostMigrated', this.onBecameHost);
      await gp.multiplayer.connect({ channelId: this.channelId });
      if (this._cleaned) return;
      this.status = 'queued';
      this.helloTimer = setInterval(() => this.sendHello(), 1000);
      this.reconcileTimer = setInterval(() => void this.reconcileQueue(), 2500);
      this.sendHello();
    } catch (error) {
      this.failGamePush(error);
    }
  }

  helloPayload() {
    const queue = this.queueOptions?.queue === 'clan' ? 'clan' : 'open';
    return {
      type: 'hello',
      queue,
      name: String(this.gp?.player?.get?.('slashmate_name') || this.gp?.player?.name || 'Игрок').slice(0, 40),
      deck: this.join.deck,
      masters: this.join.masters,
      mode: this.join.mode,
      ...(this.join.leader ? { leader: this.join.leader } : {}),
      clanId: queue === 'clan' ? String(this.queueOptions?.clanId || '') : '',
      clanName: queue === 'clan' ? String(this.queueOptions?.clanName || '') : '',
    };
  }

  sendHello() {
    if (!this.gp || !this.localId || this.match || this._cleaned) return;
    const hello = this.helloPayload();
    this.handshakes.set(this.localId, { ...hello, playerId: this.localId });
    try {
      this.gp.multiplayer.sendMessage(EVENT_NAME, hello);
      this.maybeStartMatch();
    } catch (error) {
      this.failGamePush(error);
    }
  }

  async reconcileQueue() {
    if (!this.gp || !this.channelId || this.match || this._cleaned || this.reconciling) return;
    this.reconciling = true;
    try {
      const response = await this.gp.channels.fetchChannels({ tags: [QUEUE_TAG, this.queueTag], limit: 100 });
      const candidates = entries(response)
        .filter((item) => item?.id && Number(item.membersCount ?? item.members?.length ?? 0) < Number(item.capacity || 2))
        .sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));
      const canonical = candidates[0];
      if (!canonical || String(canonical.id) === String(this.channelId)) return;
      const oldChannelId = this.channelId;
      if (this.gp.multiplayer.isConnected) await this.gp.multiplayer.disconnect();
      await this.gp.channels.leave({ channelId: oldChannelId });
      if (!canonical.isJoined) await this.gp.channels.join({ channelId: canonical.id });
      this.channelId = canonical.id;
      this.handshakes.clear();
      await this.gp.multiplayer.connect({ channelId: this.channelId });
      this.sendHello();
    } catch (error) {
      console.warn('GamePush matchmaking recheck failed', error);
    } finally {
      this.reconciling = false;
    }
  }

  receiveGamePush(event) {
    if (this._cleaned || event?.eventName !== EVENT_NAME || !event.data || typeof event.data !== 'object') return;
    const senderId = String(event.senderId ?? '');
    if (!senderId || senderId === this.localId) return;
    const message = event.data;
    if (message.type === 'hello') {
      if (!validHello(message) || message.queue !== (this.queueOptions?.queue === 'clan' ? 'clan' : 'open')) return;
      this.handshakes.set(senderId, { ...message, playerId: senderId });
      this.maybeStartMatch();
      return;
    }
    if (this.gp?.multiplayer?.isHost) {
      const seat = this.seatsById.get(senderId);
      if (!seat || !this.match) return;
      if (message.type === 'ready') this.match.ready(seat, Date.now());
      else if (message.type === 'play') this.match.input(seat, message, Date.now());
      else if (message.type === 'leave') this.match.leave(seat, Date.now());
    } else if (message.type === 'net') {
      this.receive(message.packet);
    }
  }

  handleHostChange() {
    if (this.gp?.multiplayer?.isHost && this.info?.id && !this.match) {
      this.failGamePush(new Error('Ведущий матча отключился. Найдите новую игру.'));
      return;
    }
    this.maybeStartMatch();
  }

  maybeStartMatch() {
    if (!this.gp?.multiplayer?.isHost || this.match || this.info?.id || this._cleaned) return;
    const guests = [...this.handshakes.entries()].filter(([id, data]) => id !== this.localId && validHello(data));
    if (!guests.length) return;
    const [opponentId, opponent] = guests[0];
    const own = this.handshakes.get(this.localId);
    if (!validHello(own)) return;
    if (own.queue === 'clan' && (!own.clanId || !opponent.clanId || own.clanId === opponent.clanId)) {
      this.sendTo(opponentId, { type: 'net', packet: { type: 'error', code: 'clan' } });
      this.failGamePush(new Error('Для кланового боя нужны участники двух разных кланов.'));
      return;
    }

    const makeSeat = (id, details, local) => ({
      playerId: id,
      clanId: details.clanId || null,
      clanName: details.clanName || null,
      deck: details.deck.slice(),
      masters: details.masters.slice(),
      mode: details.mode,
      leader: details.leader || 'king',
      peer: { playerId: id },
      send: (packet) => local ? this.receive(packet) : this.sendTo(id, { type: 'net', packet }),
    });
    const white = makeSeat(this.localId, own, true);
    const black = makeSeat(opponentId, opponent, false);
    this.seatsById.set(this.localId, white);
    this.seatsById.set(opponentId, black);
    this.match = new Match(white, black, Date.now(), () => {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    });
    for (const seat of this.match.seats) seat.send(seat.info);
    this.match.publish(Date.now());
    this.tickTimer = setInterval(() => this.match?.tick(Date.now()), 40);
  }

  sendTo(playerId, packet) {
    try {
      const targetId = /^\d+$/.test(String(playerId)) ? Number(playerId) : playerId;
      this.gp?.multiplayer?.sendMessage(EVENT_NAME, packet, targetId);
    } catch (error) {
      console.warn('GamePush multiplayer message failed', error);
    }
  }

  playerLeft(event) {
    if (!this.gp?.multiplayer?.isHost || !this.match) return;
    const id = String(event?.playerId ?? event?.id ?? event?.player?.id ?? '');
    const seat = this.seatsById.get(id);
    if (seat) this.match.disconnect(seat, Date.now());
  }

  ready() {
    this.attached = true;
    if (this.gp?.multiplayer?.isHost) {
      const seat = this.seatsById.get(this.localId);
      if (seat && this.match) this.match.ready(seat, Date.now());
    } else if (this.info) {
      this.sendTo(this.matchHostId(), { type: 'ready', id: this.info.id });
    }
  }

  matchHostId() {
    const fromSdk = Array.isArray(this.gp?.multiplayer?.connectedPlayers)
      ? this.gp.multiplayer.connectedPlayers
          .map((player) => String(player.id ?? player.playerId ?? ''))
          .find((id) => id && id !== this.localId)
      : '';
    return fromSdk || [...this.handshakes.keys()].find((id) => id && id !== this.localId) || '';
  }

  play(action) {
    if (this.status !== 'matched' || this.leaving || !this.info) return;
    const packet = { type: 'play', id: this.info.id, ...action };
    if (this.gp?.multiplayer?.isHost) {
      const seat = this.seatsById.get(this.localId);
      if (seat) this.match?.input(seat, packet, Date.now());
    } else this.sendTo(this.matchHostId(), packet);
  }

  leave() {
    this.leaving = true;
    if (this.gp?.multiplayer?.isHost) {
      const seat = this.seatsById.get(this.localId);
      if (seat && this.match) this.match.leave(seat, Date.now());
      else this.cancel();
    } else if (this.info) {
      this.sendTo(this.matchHostId(), { type: 'leave', id: this.info.id });
    } else this.cancel();
  }

  playerLeftGamePush() {
    try { this.gp?.multiplayer?.offMessage?.(this.onMessage); } catch {}
    try { this.gp?.multiplayer?.off?.('playerLeft', this.onPlayerLeft); } catch {}
    try { this.gp?.multiplayer?.off?.('becameHost', this.onBecameHost); } catch {}
    try { this.gp?.multiplayer?.off?.('hostMigrated', this.onBecameHost); } catch {}
    try { if (this.gp?.multiplayer?.isConnected) this.gp.multiplayer.disconnect(); } catch {}
    try { if (this.channelId) this.gp?.channels?.leave?.({ channelId: this.channelId }); } catch {}
  }

  failGamePush(error) {
    this.status = 'error';
    this.error = error?.message || 'GamePush не смог подключить матч.';
    this.disconnect();
  }

  disconnect() {
    clearInterval(this.helloTimer);
    clearInterval(this.reconcileTimer);
    clearInterval(this.tickTimer);
    this.helloTimer = this.reconcileTimer = this.tickTimer = null;
    this.playerLeftGamePush();
  }

  cancel() {
    this._cleaned = true;
    this.disconnect();
  }

  acknowledge() {
    this._cleaned = true;
    this.disconnect();
  }
}
