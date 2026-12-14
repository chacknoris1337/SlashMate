import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { Arena } from './arena.js';
import { ClanError, ClanStore } from './clans.js';
import { AccountError, AccountStore, accountSessionCookie, clearAccountSessionCookie } from './accounts.js';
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

function jsonResponse(response, status, data) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'x-content-type-options': 'nosniff',
  });
  response.end(JSON.stringify(data));
}

async function readJson(request, limit = 4096) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) throw new ClanError('too-large', 'Request body is too large.');
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Object expected');
    return value;
  } catch {
    throw new ClanError('invalid-json', 'Expected a JSON object.');
  }
}

function accountJsonResponse(response, status, data, headers = {}) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    ...headers,
  });
  response.end(JSON.stringify(data));
}

function secureCookie(request) {
  return process.env.NODE_ENV === 'production' || String(request.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

function sameOrigin(request) {
  const origin = request.headers.origin;
  if (!origin) return request.headers['sec-fetch-site'] !== 'cross-site';
  try {
    return new URL(origin).host === request.headers.host;
  } catch {
    return false;
  }
}

async function serveAccountApi(request, response, accounts, authLimiter) {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (!['GET', 'POST', 'PUT'].includes(request.method)) {
    accountJsonResponse(response, 405, { ok: false, code: 'method', error: 'Метод не поддерживается.' }, { allow: 'GET, POST, PUT' });
    return;
  }
  if (['POST', 'PUT'].includes(request.method) && !sameOrigin(request)) {
    accountJsonResponse(response, 403, { ok: false, code: 'origin', error: 'Запрос отклонён.' });
    return;
  }
  try {
    if (pathname === '/api/account/me' && request.method === 'GET') {
      const account = await accounts.accountFromCookie(request.headers.cookie);
      if (!account) accountJsonResponse(response, 401, { ok: false, code: 'unauthenticated', error: 'Войдите в аккаунт.' });
      else accountJsonResponse(response, 200, { ok: true, account });
      return;
    }
    if (pathname === '/api/account/leaderboard' && request.method === 'GET') {
      accountJsonResponse(response, 200, { ok: true, entries: await accounts.leaderboard(50) });
      return;
    }
    if (pathname === '/api/account/save' && ['GET', 'PUT'].includes(request.method)) {
      const account = await accounts.accountFromCookie(request.headers.cookie);
      if (!account) {
        accountJsonResponse(response, 401, { ok: false, code: 'unauthenticated', error: 'Войдите в аккаунт.' });
        return;
      }
      if (request.method === 'GET') accountJsonResponse(response, 200, { ok: true, profile: await accounts.loadSave(account.id) });
      else {
        const data = await readJson(request, 200 * 1024);
        const profile = await accounts.saveProfile(account.id, data.profile);
        accountJsonResponse(response, 200, { ok: true, profile });
      }
      return;
    }
    if (pathname === '/api/account/logout' && request.method === 'POST') {
      await accounts.logout(request.headers.cookie);
      accountJsonResponse(response, 200, { ok: true }, { 'set-cookie': clearAccountSessionCookie(secureCookie(request)) });
      return;
    }
    if (!['/api/account/register', '/api/account/login'].includes(pathname) || request.method !== 'POST') {
      accountJsonResponse(response, 404, { ok: false, code: 'route', error: 'Маршрут аккаунта не найден.' });
      return;
    }
    if (!authLimiter.allow(request.socket.remoteAddress || 'unknown')) {
      accountJsonResponse(response, 429, { ok: false, code: 'rate-limit', error: 'Слишком много попыток. Подождите 15 минут.' }, { 'retry-after': '900' });
      return;
    }
    const data = await readJson(request, 2048);
    const result = pathname.endsWith('/register') ? await accounts.register(data) : await accounts.login(data);
    accountJsonResponse(response, 200, { ok: true, account: result.account }, {
      'set-cookie': accountSessionCookie(result.token, result.maxAge, secureCookie(request)),
    });
  } catch (error) {
    const status = error instanceof AccountError
      ? error.code === 'username-taken' ? 409
        : error.code === 'unavailable' ? 503
          : error.code === 'credentials' ? 401
            : error.code === 'save-too-large' ? 413
              : 400
      : error instanceof ClanError
        ? error.code === 'too-large' ? 413 : 400
        : 500;
    if (status === 500) console.error('Account API request failed', error);
    accountJsonResponse(response, status, {
      ok: false,
      code: error instanceof AccountError || error instanceof ClanError ? error.code : 'internal',
      error: status === 500 ? 'Внутренняя ошибка сервера.' : error.message,
    });
  }
}

function createAuthLimiter() {
  const attempts = new Map();
  const interval = 15 * 60 * 1000;
  const max = 12;
  return {
    allow(key) {
      const now = Date.now();
      let entry = attempts.get(key);
      if (!entry || entry.until <= now) entry = { count: 0, until: now + interval };
      if (entry.count >= max) return false;
      entry.count++;
      attempts.set(key, entry);
      if (attempts.size > 1000)
        for (const [ip, value] of attempts) if (value.until <= now) attempts.delete(ip);
      return true;
    },
  };
}

async function serveClanApi(request, response, clans) {
  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'content-type',
      'access-control-max-age': '600',
    }).end();
    return;
  }
  const { pathname, searchParams } = new URL(request.url, 'http://localhost');
  try {
    if (pathname === '/api/clans' && request.method === 'GET') {
      jsonResponse(response, 200, { ok: true, ...clans.overview(searchParams.get('playerId')) });
      return;
    }
    if (request.method !== 'POST') {
      jsonResponse(response, 405, { ok: false, code: 'method', error: 'Method not allowed.' });
      return;
    }
    const data = await readJson(request);
    let result;
    if (pathname === '/api/clans/create') result = clans.create(data);
    else if (pathname === '/api/clans/join') result = clans.join(data);
    else if (pathname === '/api/clans/leave') result = clans.leave(data.playerId);
    else if (pathname === '/api/clans/name') result = clans.renameMember(data);
    else {
      jsonResponse(response, 404, { ok: false, code: 'route', error: 'Unknown clan endpoint.' });
      return;
    }
    jsonResponse(response, 200, { ok: true, ...result });
  } catch (error) {
    const status = error instanceof ClanError
      ? error.code === 'not-found' ? 404
        : ['already-in-clan', 'name-taken', 'full', 'not-in-clan'].includes(error.code) ? 409
          : error.code === 'unavailable' ? 503 : 400
      : 500;
    if (status === 500) console.error('Clan API request failed', error);
    jsonResponse(response, status, {
      ok: false,
      code: error instanceof ClanError ? error.code : 'internal',
      error: status === 500 ? 'Internal server error.' : error.message,
    });
  }
}

async function serveAsset(request, response, clans, accounts, authLimiter) {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname.startsWith('/api/account/')) return serveAccountApi(request, response, accounts, authLimiter);
  if (url.pathname.startsWith('/api/clans')) return serveClanApi(request, response, clans);
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { allow: 'GET, HEAD' }).end();
    return;
  }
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

export function createGameServer({ clanStore, clanFilePath, accountStore } = {}) {
  const clans = clanStore || (clanFilePath ? new ClanStore(clanFilePath) : new ClanStore());
  const accounts = accountStore || new AccountStore({ databaseUrl: process.env.DATABASE_URL });
  const authLimiter = createAuthLimiter();
  const arena = new Arena({ clans, accounts });
  const server = createServer((request, response) => {
    void serveAsset(request, response, clans, accounts, authLimiter).catch((error) => {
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
    const origin = request.headers.origin;
    if (origin) {
      try {
        if (new URL(origin).host !== request.headers.host) throw new Error('Cross-origin websocket rejected');
      } catch {
        socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }
    }
    void accounts.accountFromCookie(request.headers.cookie).catch(() => null).then((account) => {
      if (socket.destroyed) return;
      request.account = account;
      sockets.handleUpgrade(request, socket, head, (ws) => {
        sockets.emit('connection', ws, request);
      });
    });
  });
  sockets.on('connection', (socket, request) => arena.connect(adaptSocket(socket), Date.now(), request.account));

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
      await accounts.close();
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
