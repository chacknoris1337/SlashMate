import { Battle } from '../public/battle.js';
import { other, payout } from '../public/rules.js';

export const STEP = 40;
export const GRACE = 25000;
const READY_LIMIT = 30000;
const COUNTDOWN = 3000;

// One simulation and clock per pair. All mutation happens synchronously on
// the single coordinator; a websocket only controls its own assigned seat.
export class Match {
  constructor(white, black, now, onFinish) {
    this.id = crypto.randomUUID();
    this.seats = [white, black];
    this.clanBattle = Boolean(white.clanId && black.clanId && white.clanId !== black.clanId);
    this.mode = white.mode === black.mode ? white.mode : 'standard';
    this.battle = new Battle({ mode: this.mode, white, black });
    this.phase = 'loading';
    this.countdown = COUNTDOWN;
    this.startBy = now + READY_LIMIT;
    this.lastTick = this.lastSent = now;
    this.carry = 0;
    this.onFinish = onFinish;
    for (const [index, p] of this.seats.entries()) {
      p.match = this;
      p.side = index === 0 ? 'white' : 'black';
      p.ticket = crypto.randomUUID();
      p.ready = false;
      p.grace = GRACE;
      p.absentSince = null;
      p.info = {
        type: 'matched',
        id: this.id,
        side: p.side,
        ticket: p.ticket,
        mode: this.mode,
        masters: p.masters,
        ...(this.clanBattle
          ? {
              clanBattle: true,
              clanName: p.clanName,
              opponentClanName: this.seats[index === 0 ? 1 : 0].clanName,
            }
          : {}),
      };
    }
  }

  get missing() {
    return this.seats.find((p) => p.absentSince !== null);
  }

  disconnect(p, now) {
    if (p.absentSince !== null) return;
    p.ready = false;
    p.absentSince = now;
    this.publish(now);
  }

  ready(p, now) {
    if (p.ready) return;
    if (p.absentSince !== null) {
      // Repeated reconnects spend a single time budget, not a new pause each time.
      p.grace -= now - p.absentSince;
      if (p.grace <= 0) return this.expire(p, now);
      p.absentSince = null;
    }
    p.ready = true;
    if (this.seats.every((seat) => seat.ready)) {
      if (this.phase === 'loading') this.phase = 'countdown';
      this.lastTick = now;
    }
    this.publish(now);
  }

  offerDraw(p, now) {
    if (this.phase !== 'playing' || this.missing || this.drawOffer) {
      p.send({ type: 'drawReply', accepted: false, code: 'unavailable' });
      return;
    }
    const opponent = this.seats.find((seat) => seat !== p);
    this.drawOffer = p.side;
    opponent.send({ type: 'drawOffer', from: p.side });
  }

  replyDraw(p, accept, now) {
    if (!this.drawOffer || this.drawOffer === p.side || this.phase !== 'playing') return;
    const requester = this.seats.find((seat) => seat.side === this.drawOffer);
    if (accept) return this.finish(null, 'draw', now);
    requester?.send({ type: 'drawReply', accepted: false });
    p.send({ type: 'drawReply', accepted: false });
    this.drawOffer = null;
  }

  input(p, message, now) {
    if (message.id !== this.id || this.phase !== 'playing' || this.missing) {
      p.send({ type: 'denied', code: 'inactive' });
      return;
    }
    const error = this.battle.play(p.side, message);
    if (error) p.send({ type: 'denied', code: error });
    else this.publish(now);
  }

  tick(now) {
    const elapsed = Math.max(0, now - this.lastTick);
    this.lastTick = now;
    const missing = this.missing;
    if (missing) {
      const expired = this.seats.find((p) => p.absentSince !== null && now - p.absentSince >= p.grace);
      if (expired) return this.expire(expired, now);
      if (now - this.lastSent >= 500) this.publish(now);
      return;
    }
    if (this.phase === 'loading') {
      if (now >= this.startBy) this.finish(null, 'cancelled', now);
      return;
    }
    // Limit catch-up after a slow runtime tick. Neither player drives time.
    this.carry += Math.min(elapsed, 400);
    while (this.carry >= STEP) {
      this.carry -= STEP;
      if (this.countdown > 0) {
        this.countdown -= STEP;
        if (this.countdown === 0) this.phase = 'playing';
      } else {
        this.battle.step(STEP);
        if (this.battle.winner || this.battle.draw) return this.finish(this.battle.winner, this.battle.draw ? 'draw' : 'king', now);
      }
    }
    if (now - this.lastSent >= 2 * STEP) this.publish(now);
  }

  state(p, now) {
    const missing = this.missing;
    return {
      type: 'state',
      id: this.id,
      phase: this.phase,
      countdown: this.countdown,
      pause: missing
        ? { side: missing.side, left: Math.max(0, missing.grace - (now - missing.absentSince)) }
        : null,
      ...this.battle.frame(p.side),
    };
  }

  publish(now) {
    for (const p of this.seats) {
      if (p.peer) p.send(this.state(p, now));
    }
    this.battle.events.length = 0;
    this.lastSent = now;
  }

  leave(p, now) {
    // A cancel racing with the initial pairing must not count as a ranked loss.
    if (this.phase === 'loading') this.finish(null, 'cancelled', now);
    else this.finish(other(p.side), 'surrender', now);
  }

  expire(p, now) {
    if (this.phase === 'loading' || this.seats.every((s) => s.absentSince !== null))
      this.finish(null, 'cancelled', now);
    else this.finish(other(p.side), 'disconnect', now);
  }

  finish(winner, reason, now) {
    if (this.phase === 'ended') return;
    this.phase = 'ended';
    for (const p of this.seats) {
      const score = this.battle.players[p.side].score.summary();
      p.result = {
        type: 'result',
        id: this.id,
        winner,
        reason,
        drawKind: reason === 'draw' && this.battle.draw ? 'kings' : null,
        score,
        killer: this.battle.killer,
        reward: winner ? payout(winner === p.side, score.points) : reason === 'draw' ? { delta: 0, gain: 0, eloB: 0, tokB: 0 } : null,
        state: this.state(p, now),
      };
      p.match = null;
      p.send(p.result);
    }
    this.onFinish(this, now, winner, reason);
  }
}
