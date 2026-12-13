import { randomBytes, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const DATA_VERSION = 1;
const MAX_MEMBERS = 20;
const ID_PATTERN = /^[a-zA-Z0-9_-]{16,80}$/;

export class ClanError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ClanError';
    this.code = code;
  }
}

function cleanText(value, max) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : '';
}

function validName(value, min, max, label) {
  const name = cleanText(value, max);
  const size = Array.from(name).length;
  if (size < min || !/^[\p{L}\p{N} ._'’\-]+$/u.test(name))
    throw new ClanError('invalid', `${label}: допустимо от ${min} до ${max} букв или цифр.`);
  return name;
}

function validPlayer(playerId, playerName) {
  if (typeof playerId !== 'string' || !ID_PATTERN.test(playerId))
    throw new ClanError('invalid-player', 'Профиль игрока повреждён. Перезагрузите игру.');
  return {
    id: playerId,
    name: validName(playerName, 2, 20, 'Имя игрока'),
  };
}

function generateCode() {
  return randomBytes(6).toString('hex').toUpperCase();
}

export class ClanStore {
  constructor(filePath = process.env.CLAN_STORE_PATH || resolve('data/clans.json')) {
    this.filePath = resolve(filePath);
    this.clans = new Map();
    this.members = new Map();
    this.load();
  }

  load() {
    try {
      const saved = JSON.parse(readFileSync(this.filePath, 'utf8'));
      if (saved?.version !== DATA_VERSION || !Array.isArray(saved.clans)) return;
      for (const raw of saved.clans) {
        if (!raw || typeof raw.id !== 'string' || typeof raw.name !== 'string' || !Array.isArray(raw.members)) continue;
        const clan = {
          id: raw.id,
          name: cleanText(raw.name, 24),
          code: typeof raw.code === 'string' ? raw.code : generateCode(),
          leaderId: typeof raw.leaderId === 'string' ? raw.leaderId : raw.members[0]?.id,
          createdAt: Number(raw.createdAt) || Date.now(),
          points: Math.max(0, Number(raw.points) || 0),
          wins: Math.max(0, Number(raw.wins) || 0),
          losses: Math.max(0, Number(raw.losses) || 0),
          members: raw.members
            .filter((member) => member && ID_PATTERN.test(member.id) && typeof member.name === 'string')
            .slice(0, MAX_MEMBERS)
            .map((member) => ({
              id: member.id,
              name: cleanText(member.name, 20) || 'Player',
              role: member.id === raw.leaderId ? 'leader' : 'member',
              joinedAt: Number(member.joinedAt) || Date.now(),
              wins: Math.max(0, Number(member.wins) || 0),
              losses: Math.max(0, Number(member.losses) || 0),
            })),
        };
        if (!clan.members.length || this.clans.has(clan.id)) continue;
        if (!clan.members.some((member) => member.id === clan.leaderId)) clan.leaderId = clan.members[0].id;
        clan.members.forEach((member) => {
          member.role = member.id === clan.leaderId ? 'leader' : 'member';
          this.members.set(member.id, clan.id);
        });
        this.clans.set(clan.id, clan);
      }
    } catch {
      // A first launch has no file yet; invalid files start with an empty registry.
    }
  }

  save() {
    mkdirSync(dirname(this.filePath), { recursive: true });
    const temp = `${this.filePath}.${process.pid}.tmp`;
    writeFileSync(temp, JSON.stringify({ version: DATA_VERSION, clans: [...this.clans.values()] }), 'utf8');
    renameSync(temp, this.filePath);
  }

  codeAvailable(code) {
    return ![...this.clans.values()].some((clan) => clan.code === code);
  }

  newCode() {
    for (let i = 0; i < 20; i++) {
      const code = generateCode();
      if (this.codeAvailable(code)) return code;
    }
    throw new ClanError('unavailable', 'Не удалось создать код приглашения. Попробуйте ещё раз.');
  }

  getClanForPlayer(playerId) {
    const id = this.members.get(playerId);
    return id ? this.clans.get(id) || null : null;
  }

  membership(playerId) {
    const clan = this.getClanForPlayer(playerId);
    return clan ? { id: clan.id, name: clan.name } : null;
  }

  publicClan(clan, includeInvite = false) {
    return {
      id: clan.id,
      name: clan.name,
      points: clan.points,
      wins: clan.wins,
      losses: clan.losses,
      membersCount: clan.members.length,
      ...(includeInvite ? { inviteCode: clan.code } : {}),
      ...(includeInvite
        ? {
            members: clan.members
              .slice()
              .sort((a, b) => (a.id === clan.leaderId ? -1 : b.id === clan.leaderId ? 1 : a.joinedAt - b.joinedAt))
              .map(({ name, role, joinedAt, wins, losses }) => ({ name, role, joinedAt, wins, losses })),
          }
        : {}),
    };
  }

  overview(playerId) {
    const clan = typeof playerId === 'string' ? this.getClanForPlayer(playerId) : null;
    const ranking = [...this.clans.values()]
      .sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name))
      .slice(0, 10)
      .map((entry) => this.publicClan(entry));
    return { clan: clan ? this.publicClan(clan, true) : null, ranking };
  }

  create({ playerId, playerName, clanName }) {
    const player = validPlayer(playerId, playerName);
    if (this.members.has(player.id)) throw new ClanError('already-in-clan', 'Сначала покиньте текущий клан.');
    const name = validName(clanName, 3, 24, 'Название клана');
    if ([...this.clans.values()].some((clan) => clan.name.toLocaleLowerCase() === name.toLocaleLowerCase()))
      throw new ClanError('name-taken', 'Клан с таким названием уже существует.');
    const now = Date.now();
    const clan = {
      id: randomUUID(),
      name,
      code: this.newCode(),
      leaderId: player.id,
      createdAt: now,
      points: 0,
      wins: 0,
      losses: 0,
      members: [{ ...player, role: 'leader', joinedAt: now, wins: 0, losses: 0 }],
    };
    this.clans.set(clan.id, clan);
    this.members.set(player.id, clan.id);
    this.save();
    return this.overview(player.id);
  }

  join({ playerId, playerName, code }) {
    const player = validPlayer(playerId, playerName);
    if (this.members.has(player.id)) throw new ClanError('already-in-clan', 'Сначала покиньте текущий клан.');
    const inviteCode = cleanText(code, 12).toUpperCase();
    const clan = [...this.clans.values()].find((entry) => entry.code === inviteCode);
    if (!clan) throw new ClanError('not-found', 'Код приглашения не найден.');
    if (clan.members.length >= MAX_MEMBERS) throw new ClanError('full', 'В клане уже 20 участников.');
    clan.members.push({ ...player, role: 'member', joinedAt: Date.now(), wins: 0, losses: 0 });
    this.members.set(player.id, clan.id);
    this.save();
    return this.overview(player.id);
  }

  renameMember({ playerId, playerName }) {
    const player = validPlayer(playerId, playerName);
    const clan = this.getClanForPlayer(player.id);
    if (!clan) throw new ClanError('not-in-clan', 'Сначала вступите в клан.');
    const member = clan.members.find((entry) => entry.id === player.id);
    member.name = player.name;
    this.save();
    return this.overview(player.id);
  }

  leave(playerId) {
    if (typeof playerId !== 'string' || !ID_PATTERN.test(playerId))
      throw new ClanError('invalid-player', 'Профиль игрока повреждён.');
    const clan = this.getClanForPlayer(playerId);
    if (!clan) throw new ClanError('not-in-clan', 'Вы не состоите в клане.');
    clan.members = clan.members.filter((member) => member.id !== playerId);
    this.members.delete(playerId);
    if (!clan.members.length) this.clans.delete(clan.id);
    else if (clan.leaderId === playerId) {
      clan.members.sort((a, b) => a.joinedAt - b.joinedAt);
      clan.leaderId = clan.members[0].id;
      clan.members[0].role = 'leader';
    }
    this.save();
    return this.overview(playerId);
  }

  recordBattle(match, winner, reason) {
    if (reason === 'cancelled' || !['white', 'black'].includes(winner)) return;
    const winningSeat = match.seats.find((seat) => seat.side === winner);
    for (const seat of match.seats) {
      const clan = this.clans.get(seat.clanId);
      if (!clan) continue;
      const member = clan.members.find((entry) => entry.id === seat.playerId);
      const won = clan.id === winningSeat?.clanId;
      if (won) {
        clan.wins++;
        clan.points += 3;
        if (member) member.wins++;
      } else {
        clan.losses++;
        clan.points++;
        if (member) member.losses++;
      }
    }
    this.save();
  }
}
