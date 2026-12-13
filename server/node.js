import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { Arena } from './arena.js';
import { STEP } from './match.js';

const ROOT = resolve(fileURLToPath(new URL('../dist/', import.meta.url)));
const TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

async function serveAsset(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { allow: 'GET, HEAD' }).end();
    return;
  }
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/ws') {
    response.writeHead(426, { upgrade: 'websocket' }).end('WebSocket upgrade required');
    return;
  }
  if (url.pathname === '/health') {
    response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    response.end(JSON.stringify({ ok: true }));
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400).end('Bad path');
    return;
  }
  const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
  const file = resolve(ROOT, relative);
  if (!file.startsWith(ROOT + sep)) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  let details;
  try {
    details = await stat(file);
  } catch {
    response.writeHead(404).end('Not found');
    return;
  }
  if (!details.isFile()) {
    response.writeHead(404).end('Not found');
    return;
  }
  response.writeHead(200, {
    'content-type': TYPES[extname(file)] || 'application/octet-stream',
    'content-length': details.size,
    'cache-control': extname(file) === '.html' ? 'no-cache' : 'public, max-age=3600',
    'x-content-type-options': 'nosniff',
  });
  if (request.method === 'HEAD') response.end();
  else createReadStream(file).pipe(response);
}

function adaptSocket(socket) {
  return {
    send(data) {
      if (socket.readyState !== WebSocket.OPEN) throw new Error('Socket is not open');
      socket.send(data);
    },
    close(code, reason) {
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.close(code, reason);
      }
    },
    addEventListener(type, listener) {
      if (type === 'message') {
        socket.on('message', (data, isBinary) => listener({ data: isBinary ? data : data.toString() }));
      } else socket.on(type, listener);
    },
  };
}

export function createGameServer() {
  const arena = new Arena();
  const server = createServer((request, response) => {
    void serveAsset(request, response).catch((error) => {
      console.error('HTTP request failed', error);
      if (!response.headersSent) response.writeHead(500);
      response.end('Internal server error');
    });
  });
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 2048, perMessageDeflate: false });
  const timer = setInterval(() => {
    if (!arena.idle) arena.tick();
  }, STEP);
  timer.unref();

  server.on('upgrade', (request, socket, head) => {
    let pathname;
    try {
      pathname = new URL(request.url, 'http://localhost').pathname;
    } catch {
      socket.destroy();
      return;
    }
    if (pathname !== '/ws') {
      socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    sockets.handleUpgrade(request, socket, head, (ws) => {
      sockets.emit('connection', ws, request);
    });
  });
  sockets.on('connection', (socket) => arena.connect(adaptSocket(socket)));

  return {
    arena,
    http: server,
    listen(port = Number(process.env.PORT || 8787), host = '0.0.0.0') {
      return new Promise((resolveListen, reject) => {
        const onError = (error) => reject(error);
        server.once('error', onError);
        server.listen(port, host, () => {
          server.off('error', onError);
          resolveListen(server.address());
        });
      });
    },
    async close() {
      clearInterval(timer);
      for (const socket of sockets.clients) socket.terminate();
      await new Promise((resolveClose) => sockets.close(resolveClose));
      if (server.listening)
        await new Promise((resolveClose, reject) =>
          server.close((error) => (error ? reject(error) : resolveClose())),
        );
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const app = createGameServer();
  const address = await app.listen();
  console.log(`SlashMate Node server listening on ${address.address}:${address.port}`);
  console.log(`This PC: http://localhost:${address.port}/SlashMate.html`);
  const lan = Object.values(networkInterfaces())
    .flatMap((items) => items || [])
    .filter((item) => item.family === 'IPv4' && !item.internal && !item.address.startsWith('169.254.'));
  for (const item of lan) console.log(`Same Wi-Fi/LAN: http://${item.address}:${address.port}/SlashMate.html`);
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, async () => {
      await app.close();
      process.exit(0);
    });
  }
}
