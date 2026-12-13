const PLAYER_ID_KEY = 'cr_clan_player_id_v1';
const PLAYER_NAME_KEY = 'cr_clan_player_name_v1';
let memoryPlayerId = '';
let memoryPlayerName = '';

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function newPlayerId() {
  try {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  } catch {}
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

export function getClanIdentity() {
  const local = storage();
  let id = '';
  try {
    id = local?.getItem(PLAYER_ID_KEY) || memoryPlayerId;
  } catch { id = memoryPlayerId; }
  if (!/^[a-zA-Z0-9_-]{16,80}$/.test(id)) id = newPlayerId();
  memoryPlayerId = id;
  try { local?.setItem(PLAYER_ID_KEY, id); } catch {}
  let name = '';
  try {
    name = local?.getItem(PLAYER_NAME_KEY) || memoryPlayerName;
  } catch { name = memoryPlayerName; }
  if (!name) name = `Игрок-${id.slice(0, 4).toUpperCase()}`;
  memoryPlayerName = name;
  try { local?.setItem(PLAYER_NAME_KEY, name); } catch {}
  return { playerId: id, playerName: name };
}

export function setClanPlayerName(value) {
  const name = typeof value === 'string' ? value.trim().slice(0, 20) : '';
  if (Array.from(name).length < 2) throw new Error('Имя должно содержать не менее двух символов.');
  memoryPlayerName = name;
  try { storage()?.setItem(PLAYER_NAME_KEY, name); } catch {}
  return getClanIdentity();
}

function apiBase() {
  if (typeof window === 'undefined') throw new Error('Клановый сервер недоступен вне игры.');
  const configured = window.SLASHMATE_API_URL;
  if (configured) return new URL(configured, window.location.href);
  if (window.SLASHMATE_WS_URL) {
    const endpoint = new URL(window.SLASHMATE_WS_URL, window.location.href);
    endpoint.protocol = endpoint.protocol === 'wss:' ? 'https:' : 'http:';
    endpoint.pathname = '/';
    endpoint.search = '';
    endpoint.hash = '';
    return endpoint;
  }
  if (window.YaGames && !window.SLASHMATE_API_URL)
    throw new Error('Клановый сервер не настроен для Yandex Games.');
  if (window.location.protocol === 'http:' || window.location.protocol === 'https:')
    return new URL('/', window.location.href);
  throw new Error('Откройте игру с сервера, чтобы пользоваться кланами.');
}

async function request(path, method = 'GET', data) {
  const base = apiBase();
  const url = new URL(path, base);
  const response = await fetch(url, {
    method,
    headers: data ? { 'content-type': 'application/json' } : undefined,
    body: data ? JSON.stringify(data) : undefined,
    mode: url.origin === window.location.origin ? 'same-origin' : 'cors',
  });
  let payload;
  try { payload = await response.json(); } catch { payload = null; }
  if (!response.ok || !payload?.ok) {
    const error = new Error(payload?.error || `Clan service returned ${response.status}.`);
    error.code = payload?.code || 'network';
    throw error;
  }
  return payload;
}

export async function getClanOverview() {
  const identity = getClanIdentity();
  const url = new URL('/api/clans', apiBase());
  url.searchParams.set('playerId', identity.playerId);
  const response = await fetch(url, { cache: 'no-store', mode: url.origin === window.location.origin ? 'same-origin' : 'cors' });
  let payload;
  try { payload = await response.json(); } catch { payload = null; }
  if (!response.ok || !payload?.ok) throw new Error(payload?.error || 'Не удалось загрузить кланы.');
  return { ...payload, identity };
}

export async function createClan(clanName) {
  return request('/api/clans/create', 'POST', { ...getClanIdentity(), clanName });
}

export async function joinClan(code) {
  return request('/api/clans/join', 'POST', { ...getClanIdentity(), code });
}

export async function leaveClan() {
  return request('/api/clans/leave', 'POST', { playerId: getClanIdentity().playerId });
}

export async function renameClanMember(playerName) {
  return request('/api/clans/name', 'POST', { ...getClanIdentity(), playerName });
}
