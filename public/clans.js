import { hasGamePushConfig, initGamePush } from './gamepush.js';

const GP_CLAN_TAG = 'slashmate-clan';
const PLAYER_ID_KEY = 'cr_clan_player_id_v1';
const PLAYER_NAME_KEY = 'cr_clan_player_name_v1';
let memoryPlayerId = '';
let memoryPlayerName = '';
let gamePushClanCache = null;
let gamePushClanCacheAt = 0;

function usesGamePushClans() {
  return hasGamePushConfig() && !window.SLASHMATE_API_URL;
}

function channelItems(result) {
  return Array.isArray(result) ? result : Array.isArray(result?.items) ? result.items : [];
}

function inviteTag(code) {
  return `invite-${String(code).toLowerCase()}`;
}

function channelInviteCode(channel) {
  return channel?.tags?.find((tag) => typeof tag === 'string' && tag.startsWith('invite-'))?.slice(7).toUpperCase() || '';
}

function memberName(member) {
  return String(member?.state?.slashmate_name || member?.player?.name || member?.name || `Игрок-${member?.id ?? '?'}`).slice(0, 20);
}

async function gamePushClanOverview(gp) {
  if (!gamePushClanCache || Date.now() - gamePushClanCacheAt > 30000) {
    const result = await gp.channels.fetchChannels({ tags: [GP_CLAN_TAG], limit: 100 });
    const listed = channelItems(result).filter((channel) => channel?.id && channel.tags?.includes(GP_CLAN_TAG));
    gamePushClanCache = await Promise.all(listed.map(async (channel) => {
      try {
        const detailed = await gp.channels.fetchChannel({ channelId: channel.id });
        return { ...channel, ...(detailed?.channel || detailed) };
      } catch { return channel; }
    }));
    gamePushClanCacheAt = Date.now();
  }
  const channels = gamePushClanCache;
  const ownId = String(gp.player?.id ?? '');
  const joinedResult = await gp.channels.fetchChannels({ tags: [GP_CLAN_TAG], onlyJoined: true, limit: 100 });
  const joinedIds = new Set(channelItems(joinedResult).map((channel) => String(channel.id)));
  const current = channels.find((channel) => joinedIds.has(String(channel.id)) || String(channel.ownerId ?? '') === ownId) || null;
  let members = [];
  if (current) {
    const roster = await gp.channels.fetchMembers({ channelId: current.id, limit: 100 });
    members = channelItems(roster).map((member) => ({
      id: String(member.id ?? member.playerId ?? ''),
      name: memberName(member),
      role: String(member.id ?? member.playerId ?? '') === String(current.ownerId ?? '') ? 'leader' : 'member',
      wins: 0,
      losses: 0,
    }));
  }
  const mapClan = (channel, includeMembers = false) => ({
    id: String(channel.id),
    name: String(channel.name || 'Clan').slice(0, 24),
    points: Math.max(0, Number(channel.state?.points) || 0),
    wins: Math.max(0, Number(channel.state?.wins) || 0),
    losses: Math.max(0, Number(channel.state?.losses) || 0),
    membersCount: Math.max(0, Number(channel.membersCount) || (includeMembers ? members.length : 0)),
    inviteCode: channelInviteCode(channel),
    ...(includeMembers ? { members } : {}),
  });
  const ranking = channels
    .map((channel) => mapClan(channel))
    .sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name))
    .slice(0, 10);
  return {
    ok: true,
    identity: {
      playerId: ownId,
      playerName: String(gp.player?.get?.('slashmate_name') || gp.player?.name || 'Игрок').slice(0, 20),
    },
    clan: current ? mapClan(current, true) : null,
    ranking,
  };
}

async function createGamePushClan(clanName) {
  const name = typeof clanName === 'string' ? clanName.trim().slice(0, 24) : '';
  if (Array.from(name).length < 3) throw new Error('Название клана должно содержать не менее трёх символов.');
  const gp = await initGamePush();
  const current = await gamePushClanOverview(gp);
  if (current.clan) throw new Error('Сначала покиньте текущий клан.');
  const code = Array.from({ length: 6 }, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase();
  const config = window.SLASHMATE_GAMEPUSH || {};
  await gp.channels.createChannel({
    template: config.clanTemplate || 'slashmate_clan',
    tags: [GP_CLAN_TAG, inviteTag(code)],
    capacity: 20,
    name,
    description: 'SlashMate clan',
    private: false,
    visible: true,
  });
  gamePushClanCache = null;
  return gamePushClanOverview(gp);
}

async function joinGamePushClan(code) {
  const inviteCode = String(code || '').replace(/[^a-f0-9]/gi, '').slice(0, 12).toUpperCase();
  if (inviteCode.length !== 6) throw new Error('Введите корректный код приглашения.');
  const gp = await initGamePush();
  const current = await gamePushClanOverview(gp);
  if (current.clan) throw new Error('Сначала покиньте текущий клан.');
  const result = await gp.channels.fetchChannels({ tags: [GP_CLAN_TAG, inviteTag(inviteCode)], limit: 10 });
  const clan = channelItems(result).find((channel) => channel?.id);
  if (!clan) throw new Error('Клан с таким кодом не найден. Проверьте код и hub GamePush.');
  await gp.channels.join({ channelId: clan.id });
  gamePushClanCache = null;
  return gamePushClanOverview(gp);
}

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
  if (usesGamePushClans()) return gamePushClanOverview(await initGamePush());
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
  if (usesGamePushClans()) return createGamePushClan(clanName);
  return request('/api/clans/create', 'POST', { ...getClanIdentity(), clanName });
}

export async function joinClan(code) {
  if (usesGamePushClans()) return joinGamePushClan(code);
  return request('/api/clans/join', 'POST', { ...getClanIdentity(), code });
}

export async function leaveClan() {
  if (usesGamePushClans()) {
    const gp = await initGamePush();
    const overview = await gamePushClanOverview(gp);
    const clan = overview.clan;
    if (!clan) throw new Error('Вы не состоите в клане.');
    const channel = channelItems(await gp.channels.fetchChannels({ tags: [GP_CLAN_TAG], limit: 100 }))
      .find((entry) => String(entry.id) === clan.id);
    if (!channel) throw new Error('Клановый канал больше недоступен.');
    const isLeader = String(channel.ownerId ?? '') === String(gp.player?.id ?? '');
    if (isLeader && clan.membersCount > 1) {
      const successor = clan.members.find((member) => member.id && member.id !== String(gp.player.id));
      if (!successor) throw new Error('Не удалось определить нового лидера клана.');
      await gp.channels.updateChannel({ channelId: channel.id, ownerId: Number(successor.id) });
      await gp.channels.leave({ channelId: channel.id });
    } else if (isLeader) await gp.channels.deleteChannel({ channelId: channel.id });
    else await gp.channels.leave({ channelId: channel.id });
    gamePushClanCache = null;
    return gamePushClanOverview(gp);
  }
  return request('/api/clans/leave', 'POST', { playerId: getClanIdentity().playerId });
}

export async function renameClanMember(playerName) {
  if (usesGamePushClans()) {
    const name = typeof playerName === 'string' ? playerName.trim().slice(0, 20) : '';
    if (Array.from(name).length < 2) throw new Error('Имя должно содержать не менее двух символов.');
    const gp = await initGamePush();
    gp.player.set('slashmate_name', name);
    await gp.player.sync();
    return gamePushClanOverview(gp);
  }
  return request('/api/clans/name', 'POST', { ...getClanIdentity(), playerName });
}

export async function recordClanBattle(won) {
  if (usesGamePushClans()) {
    const gp = await initGamePush();
    const overview = await gamePushClanOverview(gp);
    if (!overview.clan) return false;
    const channelId = Number(overview.clan.id);
    const add = async (key, value) => {
      const result = await gp.channels.addValue({ channelId, key, value });
      if (result?.success === false) throw new Error(`GamePush не разрешил обновить поле ${key} клана.`);
    };
    await add('points', won ? 3 : 1);
    await add(won ? 'wins' : 'losses', 1);
    gamePushClanCache = null;
    return true;
  }
  return false;
}
