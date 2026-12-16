import { ALL, DECK_MIN, DECK_MAX, MODES, LEADERS } from '../public/rules.js';
import { Match } from './match.js';
import { ClanStore } from './clans.js';

const HEARTBEAT = 4000;
const RESULT_TTL = 90000;

function validDeck({ deck, masters, mode, leader = 'king' }) {
  return (
    Array.isArray(deck) &&
    deck.length >= DECK_MIN &&
    deck.length <= DECK_MAX &&
    deck.every((card) => ALL.includes(card)) &&
    new Set(deck).size === deck.length &&
    Array.isArray(masters) &&
    masters.length <= deck.length &&
    masters.every((card) => deck.includes(card)) &&
    new Set(masters).size === masters.length &&
    LEADERS.includes(leader) &&
    typeof mode === 'string' &&
    Object.hasOwn(MODES, mode)
  );
}

function send(peer, message) {
  if (!peer) return;
  try {
    peer.socket.send(JSON.stringify(message));
  } catch {
    // A peer may vanish while a snapshot is in flight. Clean up on the next tick.
    peer.failed = true;
  }
}

// One FIFO, independent of deck, selected variant, ELO, location or device.
// Sockets never receive the other seat's hand, reconnect ticket or inventory.
export class Arena {
  constructor({ clans = new ClanStore(), accounts = null } = {}) {
    this.clans = clans;
    this.accounts = accounts;
    this.peers = new Set();
    this.queue = new Set();
    this.clanQueue = new Set();
    this.formatQueues = new Map([['ffa4', new Set()], ['teams4', new Set()]]);
    this.matches = new Set();
    this.sessions = new Map();
  }

  get idle() {
    return !this.peers.size && !this.sessions.size;
  }

  connect(socket, now = Date.now(), account = null) {
    const peer = { socket, seat: null, accountId: account?.id || null, since: now, heard: now, ping: now, window: now, count: 0 };
    this.peers.add(peer);
    socket.addEventListener('message', (e) => this.receive(peer, e.data, Date.now()));
    socket.addEventListener('close', () => this.drop(peer, Date.now()));
    socket.addEventListener('error', () => this.drop(peer, Date.now()));
    return peer;
  }

  receive(peer, raw, now) {
    if (!this.peers.has(peer)) return;
    if (now - peer.window >= 1000) {
      peer.window = now;
      peer.count = 0;
    }
    if (typeof raw !== 'string' || raw.length > 2048 || ++peer.count > 35) return this.drop(peer, now);
    let message;
    try {
      message = JSON.parse(raw);
    } catch {
      return this.reject(peer, 'format', now);
    }
    if (!message || typeof message.type !== 'string') return this.reject(peer, 'format', now);
    peer.heard = now;
    if (message.type === 'pong') return;
    const p = peer.seat;
    if (!p) {
      if (message.type === 'resume') return this.resume(peer, message.ticket, now);
      if (message.type !== 'join' || !validDeck(message)) return this.reject(peer, 'deck', now);
      const clanBattle = message.queue === 'clan';
      const format = ['ffa4', 'teams4'].includes(message.format) && !clanBattle ? message.format : 'duel';
      if (message.mode === 'strategy' && format !== 'duel') return this.reject(peer, 'mode', now);
      let clan = null;
      if (clanBattle) {
        clan = this.clans.membership(message.playerId);
        if (!clan) return this.reject(peer, 'clan', now);
        const alreadyQueued = [...this.clanQueue, ...this.queue].some((seat) => seat.playerId === message.playerId);
        const alreadyInClanBattle = [...this.matches].some((match) =>
          match.clanBattle && match.seats.some((seat) => seat.playerId === message.playerId),
        );
        if (alreadyQueued || alreadyInClanBattle) return this.reject(peer, 'clan', now);
      }
      // Whitelist only the guest's choices and server-resolved clan identity.
      peer.seat = {
        peer,
        deck: message.deck,
        masters: message.masters,
        mode: message.mode,
        leader: message.leader || 'king',
        playerId: clanBattle ? message.playerId : null,
        accountId: peer.accountId || null,
        clanId: clan?.id ?? null,
        clanName: clan?.name ?? null,
        clanBattle,
        format,
        send(data) {
          send(this.peer, data);
        },
      };
      if (clanBattle) this.clanQueue.add(peer.seat);
      else if (format === 'duel') this.queue.add(peer.seat);
      else this.formatQueues.get(format).add(peer.seat);
      send(peer, { type: 'queued', clanBattle, format });
      if (clanBattle) this.pairClan(now);
      else if (format === 'duel') this.pair(now);
      else this.pairFour(format, now);
      return;
    }
    if (message.type === 'cancel' || message.type === 'leave') {
      if (p.match) p.match.leave(p, now);
      else if (this.queue.has(p) || this.clanQueue.has(p) || [...this.formatQueues.values()].some((queue) => queue.has(p))) this.drop(peer, now);
      return;
    }
    if (p.result) {
      if (message.type === 'ack' && message.id === p.result.id) {
        this.sessions.delete(p.ticket);
        this.drop(peer, now);
      }
      return;
    }
    if (!p.match) return;
    if (message.type === 'ready' && message.id === p.match.id) p.match.ready(p, now);
    if (message.type === 'play') p.match.input(p, message, now);
    if (message.type === 'drawOffer' && message.id === p.match.id) p.match.offerDraw(p, now);
    if (message.type === 'drawReply' && message.id === p.match.id) p.match.replyDraw(p, message.accept === true, now);
  }

  pair(now) {
    while (this.queue.size >= 2) {
      const [white, black] = this.queue;
      this.queue.delete(white);
      this.queue.delete(black);
      this.startMatch(white, black, now);
    }
  }

  pairFour(format, now) {
    const queue = this.formatQueues.get(format);
    while (queue?.size >= 4) {
      const seats = [...queue].slice(0, 4);
      for (const seat of seats) queue.delete(seat);
      this.startMatch(seats[0], seats[1], now, format, seats.slice(2));
    }
  }

  pairClan(now) {
    const queued = [...this.clanQueue];
    while (queued.length >= 2) {
      let pair = null;
      for (let left = 0; left < queued.length && !pair; left++) {
        for (let right = left + 1; right < queued.length; right++) {
          if (queued[left].clanId !== queued[right].clanId) {
            pair = [queued[left], queued[right], left, right];
            break;
          }
        }
      }
      if (!pair) return;
      const [white, black, left, right] = pair;
      queued.splice(right, 1);
      queued.splice(left, 1);
      this.clanQueue.delete(white);
      this.clanQueue.delete(black);
      this.startMatch(white, black, now);
    }
  }

  startMatch(white, black, now, format = 'duel', extraSeats = []) {
    const match = new Match(white, black, now, (finished, time, winner, reason) => {
      this.matches.delete(finished);
      for (const seat of finished.seats) seat.expires = time + RESULT_TTL;
      if (finished.clanBattle) {
        try {
          this.clans.recordBattle(finished, winner, reason);
        } catch (error) {
          console.error('Clan battle statistics could not be saved', error);
        }
      }
      if (finished.ranked && this.accounts && (winner || reason === 'draw')) {
        void this.accounts.recordRankedMatch(finished, winner || 'draw').catch((error) => {
          console.error('Ranked result could not be saved', error);
        });
      }
    }, format, extraSeats);
    this.matches.add(match);
    for (const seat of match.seats) {
      this.sessions.set(seat.ticket, seat);
      seat.send(seat.info);
    }
    match.publish(now);
  }

  resume(peer, ticket, now) {
    const p = this.sessions.get(ticket);
    if (!p || p.expires <= now) return this.reject(peer, 'expired', now);
    // A reload can beat the old socket's close event. Only one connection can
    // send actions for a seat; closing the stale one must not remove the new one.
    if (p.peer) {
      send(p.peer, { type: 'error', code: 'replaced' });
      this.drop(p.peer, now);
    }
    peer.seat = p;
    p.peer = peer;
    p.send(p.info);
    if (p.result) p.send(p.result);
    else p.send(p.match.state(p, now));
  }

  reject(peer, code, now) {
    send(peer, { type: 'error', code });
    this.drop(peer, now);
  }

  drop(peer, now) {
    if (!this.peers.delete(peer)) return;
    const p = peer.seat;
    if (p?.peer === peer) {
      p.peer = null;
      this.queue.delete(p);
      this.clanQueue.delete(p);
      for (const queue of this.formatQueues.values()) queue.delete(p);
      p.match?.disconnect(p, now);
    }
    try {
      peer.socket.close(1000, 'Closed');
    } catch {
      /* already closed */
    }
  }

  tick(now = Date.now()) {
    for (const peer of this.peers) {
      if (peer.failed || now - peer.heard > 3 * HEARTBEAT || (!peer.seat && now - peer.since > 10000))
        this.drop(peer, now);
      else if (now - peer.ping >= HEARTBEAT) {
        peer.ping = now;
        send(peer, { type: 'ping' });
      }
    }
    for (const match of this.matches) {
      try {
        match.tick(now);
      } catch (error) {
        // Isolate a failed room; never award a win for a simulation error.
        console.error('Match interrupted', error);
        match.finish(null, 'cancelled', now);
      }
    }
    for (const [ticket, p] of this.sessions) {
      if (p.expires <= now) {
        this.sessions.delete(ticket);
        if (p.peer) this.drop(p.peer, now);
      }
    }
  }
}
