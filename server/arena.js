import { ALL, DECK_MIN, DECK_MAX, MODES } from '../public/rules.js';
import { Match } from './match.js';

const HEARTBEAT = 4000;
const RESULT_TTL = 90000;

function validDeck({ deck, masters, mode }) {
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
  constructor() {
    this.peers = new Set();
    this.queue = new Set();
    this.matches = new Set();
    this.sessions = new Map();
  }

  get idle() {
    return !this.peers.size && !this.sessions.size;
  }

  connect(socket, now = Date.now()) {
    const peer = { socket, seat: null, since: now, heard: now, ping: now, window: now, count: 0 };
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
      // Whitelist only the guest's choices, never copy arbitrary client fields.
      peer.seat = {
        peer,
        deck: message.deck,
        masters: message.masters,
        mode: message.mode,
        send(data) {
          send(this.peer, data);
        },
      };
      this.queue.add(peer.seat);
      send(peer, { type: 'queued' });
      this.pair(now);
      return;
    }
    if (message.type === 'cancel' || message.type === 'leave') {
      if (p.match) p.match.leave(p, now);
      else if (this.queue.has(p)) this.drop(peer, now);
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
  }

  pair(now) {
    while (this.queue.size >= 2) {
      const [white, black] = this.queue;
      this.queue.delete(white);
      this.queue.delete(black);
      const match = new Match(white, black, now, (m, t) => {
        this.matches.delete(m);
        for (const p of m.seats) p.expires = t + RESULT_TTL;
      });
      this.matches.add(match);
      for (const p of match.seats) {
        this.sessions.set(p.ticket, p);
        p.send(p.info);
      }
      match.publish(now);
    }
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
