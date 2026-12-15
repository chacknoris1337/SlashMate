import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AccountError,
  AccountStore,
  accountSessionCookie,
  clearAccountSessionCookie,
} from '../server/accounts.js';

const credential = (username) => ({ username, password: 'correct horse battery staple' });

test('accounts start at 400 ELO, normalize usernames, and revoke sessions on logout', async () => {
  const store = new AccountStore({ memory: true });
  try {
    const created = await store.register(credential('Player_One'));
    assert.equal(created.account.elo, 400);
    assert.equal(created.account.wins, 0);
    assert.equal(created.account.draws, 0);
    assert.equal((await store.accountFromCookie(accountSessionCookie(created.token, created.maxAge, false)))?.id, created.account.id);

    const loggedIn = await store.login(credential('player_one'));
    assert.equal(loggedIn.account.id, created.account.id);
    await store.logout(accountSessionCookie(loggedIn.token, loggedIn.maxAge, false));
    assert.equal(await store.accountFromCookie(accountSessionCookie(loggedIn.token, loggedIn.maxAge, false)), null);

    await assert.rejects(store.register(credential('PLAYER_ONE')), (error) => error instanceof AccountError && error.code === 'username-taken');
    await assert.rejects(store.login({ ...credential('Player_One'), password: 'wrong password long enough' }), (error) => error.code === 'credentials');
  } finally {
    await store.close();
  }
});

test('ranked wins and draws update cloud ELO exactly once', async () => {
  const store = new AccountStore({ memory: true });
  try {
    const white = await store.register(credential('White'));
    const black = await store.register(credential('Black'));
    const win = {
      id: 'match-1', ranked: true,
      seats: [{ side: 'white', accountId: white.account.id }, { side: 'black', accountId: black.account.id }],
    };
    const changed = await store.recordRankedMatch(win, 'white');
    assert.equal(changed[white.account.id], 416);
    assert.equal(changed[black.account.id], 384);
    await store.recordRankedMatch(win, 'white');
    assert.equal(store.accounts.get(white.account.id).wins, 1);
    assert.equal(store.accounts.get(black.account.id).losses, 1);

    const draw = { ...win, id: 'match-2' };
    const drawn = await store.recordRankedMatch(draw, 'draw');
    assert.equal(drawn[white.account.id], 415);
    assert.equal(drawn[black.account.id], 385);
    assert.equal(store.accounts.get(white.account.id).draws, 1);
    assert.equal(store.accounts.get(black.account.id).draws, 1);
    assert.equal((await store.leaderboard()).length, 2);
  } finally {
    await store.close();
  }
});

 test('blitz and strategy multiply authoritative ranked ELO changes', async () => {
  const store = new AccountStore({ memory: true });
  try {
    const white = await store.register(credential('ModeWhite'));
    const black = await store.register(credential('ModeBlack'));
    const match = (id, mode) => ({
      id, mode, ranked: true,
      seats: [{ side: 'white', accountId: white.account.id }, { side: 'black', accountId: black.account.id }],
    });
    const blitz = await store.recordRankedMatch(match('blitz-match', 'blitz'), 'white');
    assert.equal(blitz[white.account.id], 424);
    assert.equal(blitz[black.account.id], 376);
    const strategyWhite = await store.register(credential('StrategyWhite'));
    const strategyBlack = await store.register(credential('StrategyBlack'));
    const strategyMatch = {
      id: 'strategy-match', mode: 'strategy', ranked: true,
      seats: [
        { side: 'white', accountId: strategyWhite.account.id },
        { side: 'black', accountId: strategyBlack.account.id },
      ],
    };
    const strategy = await store.recordRankedMatch(strategyMatch, 'white');
    assert.equal(strategy[strategyWhite.account.id], 448);
    assert.equal(strategy[strategyBlack.account.id], 352);
  } finally {
    await store.close();
  }
});

test('account inputs and cookies are validated', async () => {
  const store = new AccountStore({ memory: true });
  try {
    await assert.rejects(store.register({ username: 'x', password: 'short' }), (error) => error.code === 'username');
    await assert.rejects(store.register({ username: 'valid', password: 'short' }), (error) => error.code === 'password');
    assert.equal(await store.accountFromCookie('slashmate_session=bad'), null);
  } finally {
    await store.close();
  }
  assert.match(clearAccountSessionCookie(false), /Max-Age=0/);
});
