import { randomBytes, randomUUID, scrypt as scryptCallback, createHash, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Pool } from 'pg';

const scrypt = promisify(scryptCallback);
const SESSION_COOKIE = 'slashmate_session';
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const ELO_START = 400;
const K_FACTOR = 32;
const SAVE_KEYS = new Set([
  'cr_settings_v38', 'cr_mute', 'cr_mode_v43', 'cr_deck_v22', 'cr_wins_v22',
  'cr_owned_v28', 'cr_tokens_v28', 'cr_eloclaim_v28', 'cr_crystals_v1', 'cr_season_pass_v1',
  'cr_airoster_v42', 'cr_mastery_v50', 'cr_recipes_v43', 'cr_beaten_v38', 'cr_achievements_v1',
]);
const MAX_SAVE_BYTES = 180 * 1024;
const SCHEMA = `
CREATE TABLE IF NOT EXISTS slashmate_accounts (
  id UUID PRIMARY KEY,
  username TEXT NOT NULL,
  username_key TEXT NOT NULL UNIQUE,
  password_salt BYTEA NOT NULL,
  password_hash BYTEA NOT NULL,
  elo INTEGER NOT NULL DEFAULT 400 CHECK (elo >= 0),
  wins INTEGER NOT NULL DEFAULT 0 CHECK (wins >= 0),
  losses INTEGER NOT NULL DEFAULT 0 CHECK (losses >= 0),
  draws INTEGER NOT NULL DEFAULT 0 CHECK (draws >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE slashmate_accounts ADD COLUMN IF NOT EXISTS draws INTEGER NOT NULL DEFAULT 0 CHECK (draws >= 0);
CREATE TABLE IF NOT EXISTS slashmate_account_sessions (
  token_hash BYTEA PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES slashmate_accounts(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS slashmate_sessions_expiry ON slashmate_account_sessions (expires_at);
CREATE TABLE IF NOT EXISTS slashmate_account_saves (
  account_id UUID PRIMARY KEY REFERENCES slashmate_accounts(id) ON DELETE CASCADE,
  save_data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS slashmate_rated_matches (
  match_id UUID PRIMARY KEY,
  white_id UUID NOT NULL REFERENCES slashmate_accounts(id),
  black_id UUID NOT NULL REFERENCES slashmate_accounts(id),
  winner TEXT NOT NULL CHECK (winner IN ('white', 'black', 'draw')),
  finished_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'slashmate_rated_matches'::regclass
      AND conname = 'slashmate_rated_matches_winner_check'
      AND pg_get_constraintdef(oid) NOT LIKE '%draw%'
  ) THEN
    ALTER TABLE slashmate_rated_matches DROP CONSTRAINT slashmate_rated_matches_winner_check;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'slashmate_rated_matches'::regclass
      AND conname = 'slashmate_rated_matches_winner_check'
  ) THEN
    ALTER TABLE slashmate_rated_matches ADD CONSTRAINT slashmate_rated_matches_winner_check CHECK (winner IN ('white', 'black', 'draw'));
  END IF;
END;
$migration$;
`;

export class AccountError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'AccountError';
    this.code = code;
  }
}

const usernameOf = (value) => {
  const username = typeof value === 'string' ? value.normalize('NFKC').trim() : '';
  const length = Array.from(username).length;
  if (length < 3 || length > 20 || !/^[\p{L}\p{N}_-]+$/u.test(username))
    throw new AccountError('username', 'Логин: 3–20 букв, цифр, подчёркиваний или дефисов.');
  return username;
};

const passwordOf = (value) => {
  if (typeof value !== 'string' || Array.from(value).length < 10 || Buffer.byteLength(value, 'utf8') > 1024)
    throw new AccountError('password', 'Пароль должен быть не короче 10 символов.');
  return value;
};

const usernameKey = (value) => value.toLocaleLowerCase('und');
const hashToken = (token) => createHash('sha256').update(token).digest();
const accountView = (row) => ({
  id: String(row.id),
  username: row.username,
  elo: Math.max(0, Number(row.elo) || ELO_START),
  wins: Math.max(0, Number(row.wins) || 0),
  losses: Math.max(0, Number(row.losses) || 0),
  draws: Math.max(0, Number(row.draws) || 0),
});
const cookieToken = (header = '') => {
  const value = String(header).split(';').map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  const token = value?.slice(SESSION_COOKIE.length + 1) || '';
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
};
const compare = (left, right) => left.length === right.length && timingSafeEqual(left, right);

export class AccountStore {
  constructor({ databaseUrl = process.env.DATABASE_URL, pool = null, memory = process.env.NODE_ENV !== 'production' } = {}) {
    this.pool = pool || (databaseUrl ? new Pool({ connectionString: databaseUrl, max: 8, connectionTimeoutMillis: 5000 }) : null);
    this.memory = !this.pool && memory;
    this.accounts = new Map();
    this.byUsername = new Map();
    this.sessions = new Map();
    this.ratedMatches = new Map();
    this.saves = new Map();
    this.available = Boolean(this.pool || this.memory);
    this.initError = null;
    this.ready = this.pool
      ? this.pool.query(SCHEMA).then(() => true).catch((error) => {
          this.initError = error;
          return false;
        })
      : Promise.resolve(this.memory);
  }

  async ensureReady() {
    if (!(await this.ready)) throw new AccountError('unavailable', 'Облачная база аккаунтов пока не настроена.');
  }

  async register({ username: rawUsername, password: rawPassword }) {
    await this.ensureReady();
    const username = usernameOf(rawUsername);
    const key = usernameKey(username);
    const password = passwordOf(rawPassword);
    const salt = randomBytes(16);
    const passwordHash = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
    const id = randomUUID();
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_MS);
    let row;

    if (this.memory) {
      if (this.byUsername.has(key)) throw new AccountError('username-taken', 'Этот логин уже занят.');
      row = { id, username, username_key: key, password_salt: salt, password_hash: passwordHash, elo: ELO_START, wins: 0, losses: 0, draws: 0, created_at: new Date() };
      this.accounts.set(id, row);
      this.byUsername.set(key, id);
      this.sessions.set(hashToken(token).toString('hex'), { accountId: id, expiresAt });
    } else {
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        const inserted = await client.query(
          `INSERT INTO slashmate_accounts (id, username, username_key, password_salt, password_hash)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id, username, elo, wins, losses, draws, created_at`,
          [id, username, key, salt, passwordHash],
        );
        row = inserted.rows[0];
        await client.query(
          'INSERT INTO slashmate_account_sessions (token_hash, account_id, expires_at) VALUES ($1, $2, $3)',
          [hashToken(token), id, expiresAt],
        );
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        if (error.code === '23505') throw new AccountError('username-taken', 'Этот логин уже занят.');
        throw error;
      } finally {
        client.release();
      }
    }
    return { account: accountView(row), token, maxAge: Math.floor(SESSION_MS / 1000) };
  }

  async login({ username: rawUsername, password: rawPassword }) {
    await this.ensureReady();
    const username = usernameOf(rawUsername);
    const password = passwordOf(rawPassword);
    const key = usernameKey(username);
    let row;
    if (this.memory) {
      const id = this.byUsername.get(key);
      row = id ? this.accounts.get(id) : null;
    } else {
      const result = await this.pool.query(
        `SELECT id, username, username_key, password_salt, password_hash, elo, wins, losses, draws, created_at
         FROM slashmate_accounts WHERE username_key = $1`,
        [key],
      );
      row = result.rows[0] || null;
    }
    const dummySalt = Buffer.alloc(16);
    const expected = row?.password_hash || (await scrypt(password, dummySalt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }));
    const salt = row?.password_salt || dummySalt;
    const actual = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
    if (!row || !compare(Buffer.from(expected), Buffer.from(actual)))
      throw new AccountError('credentials', 'Неверный логин или пароль.');

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_MS);
    if (this.memory) this.sessions.set(hashToken(token).toString('hex'), { accountId: row.id, expiresAt });
    else await this.pool.query(
      'INSERT INTO slashmate_account_sessions (token_hash, account_id, expires_at) VALUES ($1, $2, $3)',
      [hashToken(token), row.id, expiresAt],
    );
    return { account: accountView(row), token, maxAge: Math.floor(SESSION_MS / 1000) };
  }

  async accountFromCookie(header) {
    await this.ensureReady();
    const token = cookieToken(header);
    if (!token) return null;
    const tokenHash = hashToken(token);
    if (this.memory) {
      const session = this.sessions.get(tokenHash.toString('hex'));
      if (!session || session.expiresAt <= new Date()) {
        this.sessions.delete(tokenHash.toString('hex'));
        return null;
      }
      const row = this.accounts.get(session.accountId);
      return row ? accountView(row) : null;
    }
    const result = await this.pool.query(
      `SELECT a.id, a.username, a.elo, a.wins, a.losses, a.draws
       FROM slashmate_account_sessions s JOIN slashmate_accounts a ON a.id = s.account_id
       WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
      [tokenHash],
    );
    return result.rows[0] ? accountView(result.rows[0]) : null;
  }

  async logout(header) {
    await this.ensureReady();
    const token = cookieToken(header);
    if (!token) return;
    const tokenHash = hashToken(token);
    if (this.memory) this.sessions.delete(tokenHash.toString('hex'));
    else await this.pool.query('DELETE FROM slashmate_account_sessions WHERE token_hash = $1', [tokenHash]);
  }

  async leaderboard(limit = 50) {
    await this.ensureReady();
    const count = Math.max(1, Math.min(50, Math.floor(Number(limit) || 50)));
    let rows;
    if (this.memory) {
      rows = [...this.accounts.values()]
        .sort((a, b) => b.elo - a.elo || a.created_at - b.created_at || a.username.localeCompare(b.username))
        .slice(0, count);
    } else {
      const result = await this.pool.query(
        `SELECT id, username, elo, wins, losses, draws FROM slashmate_accounts
         ORDER BY elo DESC, created_at ASC, username_key ASC LIMIT $1`,
        [count],
      );
      rows = result.rows;
    }
    return rows.map((row, index) => ({ rank: index + 1, ...accountView(row) }));
  }

  async loadSave(accountId) {
    await this.ensureReady();
    let save;
    if (this.memory) save = this.saves.get(accountId) || null;
    else {
      const result = await this.pool.query(
        'SELECT save_data, updated_at FROM slashmate_account_saves WHERE account_id = $1',
        [accountId],
      );
      save = result.rows[0]
        ? { values: result.rows[0].save_data, updatedAt: new Date(result.rows[0].updated_at).getTime() }
        : null;
    }
    return save ? { version: 1, updatedAt: save.updatedAt, values: { ...save.values } } : null;
  }

  async saveProfile(accountId, profile) {
    await this.ensureReady();
    const values = cleanSave(profile);
    if (this.memory) {
      if (!this.accounts.has(accountId)) throw new AccountError('account-missing', 'Аккаунт не найден.');
      const save = { values, updatedAt: Date.now() };
      this.saves.set(accountId, save);
      return { version: 1, updatedAt: save.updatedAt, values: { ...values } };
    }
    try {
      const result = await this.pool.query(
        `INSERT INTO slashmate_account_saves (account_id, save_data, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (account_id) DO UPDATE SET save_data = EXCLUDED.save_data, updated_at = NOW()
         RETURNING save_data, updated_at`,
        [accountId, JSON.stringify(values)],
      );
      const saved = result.rows[0];
      return { version: 1, updatedAt: new Date(saved.updated_at).getTime(), values: saved.save_data };
    } catch (error) {
      if (error.code === '23503') throw new AccountError('account-missing', 'Аккаунт не найден.');
      throw error;
    }
  }

  async recordRankedMatch(match, winner) {
    await this.ensureReady();
    if (!match.ranked || !['white', 'black', 'draw'].includes(winner)) return null;
    const whiteId = match.seats.find((seat) => seat.side === 'white')?.accountId;
    const blackId = match.seats.find((seat) => seat.side === 'black')?.accountId;
    if (!whiteId || !blackId || whiteId === blackId) return null;

    if (this.memory) {
      if (this.ratedMatches.has(match.id)) return this.ratingMap(whiteId, blackId);
      const white = this.accounts.get(whiteId);
      const black = this.accounts.get(blackId);
      if (!white || !black) return null;
      const changed = newRatings(white.elo, black.elo, winner, eloMultiplier(match.mode));
      white.elo = changed.white;
      black.elo = changed.black;
      white.wins += winner === 'white' ? 1 : 0;
      white.losses += winner === 'black' ? 1 : 0;
      white.draws += winner === 'draw' ? 1 : 0;
      black.wins += winner === 'black' ? 1 : 0;
      black.losses += winner === 'white' ? 1 : 0;
      black.draws += winner === 'draw' ? 1 : 0;
      this.ratedMatches.set(match.id, { whiteId, blackId, winner });
      return { [whiteId]: white.elo, [blackId]: black.elo };
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const inserted = await client.query(
        `INSERT INTO slashmate_rated_matches (match_id, white_id, black_id, winner)
         VALUES ($1, $2, $3, $4) ON CONFLICT (match_id) DO NOTHING RETURNING match_id`,
        [match.id, whiteId, blackId, winner],
      );
      if (!inserted.rowCount) {
        const existing = await client.query('SELECT id, elo FROM slashmate_accounts WHERE id = ANY($1::uuid[])', [[whiteId, blackId]]);
        await client.query('COMMIT');
        return Object.fromEntries(existing.rows.map((row) => [String(row.id), Number(row.elo)]));
      }
      const selected = await client.query(
        'SELECT id, elo FROM slashmate_accounts WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE',
        [[whiteId, blackId]],
      );
      const ratings = new Map(selected.rows.map((row) => [String(row.id), Number(row.elo)]));
      if (!ratings.has(whiteId) || !ratings.has(blackId)) throw new AccountError('account-missing', 'Рейтинг аккаунта не найден.');
      const updated = newRatings(ratings.get(whiteId), ratings.get(blackId), winner, eloMultiplier(match.mode));
      await client.query(
        `UPDATE slashmate_accounts SET elo = $2, wins = wins + $3, losses = losses + $4, draws = draws + $5 WHERE id = $1`,
        [whiteId, updated.white, winner === 'white' ? 1 : 0, winner === 'black' ? 1 : 0, winner === 'draw' ? 1 : 0],
      );
      await client.query(
        `UPDATE slashmate_accounts SET elo = $2, wins = wins + $3, losses = losses + $4, draws = draws + $5 WHERE id = $1`,
        [blackId, updated.black, winner === 'black' ? 1 : 0, winner === 'white' ? 1 : 0, winner === 'draw' ? 1 : 0],
      );
      await client.query('COMMIT');
      return { [whiteId]: updated.white, [blackId]: updated.black };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async ratingMap(whiteId, blackId) {
    const white = this.accounts.get(whiteId);
    const black = this.accounts.get(blackId);
    return white && black ? { [whiteId]: white.elo, [blackId]: black.elo } : null;
  }

  async close() {
    await this.pool?.end();
  }
}

function cleanSave(profile) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile) || !profile.values || typeof profile.values !== 'object' || Array.isArray(profile.values))
    throw new AccountError('invalid-save', 'Некорректные данные сохранения.');
  const values = {};
  for (const [key, value] of Object.entries(profile.values))
    if (SAVE_KEYS.has(key) && typeof value === 'string') values[key] = value;
  if (Buffer.byteLength(JSON.stringify(values), 'utf8') > MAX_SAVE_BYTES)
    throw new AccountError('save-too-large', 'Сохранение превышает допустимый размер.');
  return values;
}

function eloMultiplier(mode) {
  return mode === 'blitz' ? 1.5 : mode === 'strategy' ? 3 : 1;
}

function newRatings(white, black, winner, multiplier = 1) {
  const expectedWhite = 1 / (1 + 10 ** ((black - white) / 400));
  const scoreWhite = winner === 'white' ? 1 : winner === 'black' ? 0 : 0.5;
  const factor = K_FACTOR * multiplier;
  return {
    white: Math.max(0, Math.round(white + factor * (scoreWhite - expectedWhite))),
    black: Math.max(0, Math.round(black + factor * ((1 - scoreWhite) - (1 - expectedWhite)))),
  };
}

export function accountSessionCookie(token, maxAge, secure = true) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

export function clearAccountSessionCookie(secure = true) {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`;
}

export function sessionCookieName() {
  return SESSION_COOKIE;
}
