import { DurableObject } from 'cloudflare:workers';
import { Arena } from './arena.js';
import { STEP } from './match.js';

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/health') return Response.json({ ok: true });
    if (url.pathname !== '/ws') return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('WebSocket required', { status: 426 });
    }
    // Workers run in many PoPs/isolates. Resolving the SAME name in one binding
    // (not a module global, per-region key or per-player id) is the routing rule.
    return env.ARENA.getByName('global').fetch(request);
  },
};

// A non-hibernating Durable Object owns the live sockets and the simulation clock.
// Stop the clock when the last game and its short reconnect window have ended.
export class GlobalArena extends DurableObject {
  arena = new Arena();
  timer = null;

  fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    this.arena.connect(server);
    if (!this.timer) {
      this.timer = setInterval(() => {
        this.arena.tick();
        if (this.arena.idle) {
          clearInterval(this.timer);
          this.timer = null;
        }
      }, STEP);
    }
    return new Response(null, { status: 101, webSocket: client });
  }
}
