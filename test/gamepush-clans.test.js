import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createClan,
  getClanOverview,
  joinClan,
  recordClanBattle,
} from '../public/clans.js';

function installGamePush() {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const channels = [];
  const members = new Map();
  const calls = [];
  const gp = {
    player: {
      id: 101,
      name: 'Nova',
      get: () => '',
      set: () => {},
      sync: async () => {},
      ready: Promise.resolve(),
    },
    channels: {
      fetchChannels: async ({ tags, onlyJoined = false }) => ({
        items: channels.filter((channel) => tags.every((tag) => channel.tags.includes(tag)))
          .map((channel) => ({
            ...channel,
            isJoined: (members.get(channel.id) || []).some((member) => member.id === gp.player.id),
          }))
          .filter((channel) => !onlyJoined || channel.isJoined),
      }),
      fetchChannel: async ({ channelId }) => ({ ...channels.find((channel) => channel.id === channelId) }),
      fetchMembers: async ({ channelId }) => ({ items: members.get(channelId) || [] }),
      createChannel: async (data) => {
        calls.push(['createChannel', data]);
        const channel = {
          id: 77, ...data, ownerId: gp.player.id, membersCount: 1,
          state: { points: 0, wins: 0, losses: 0 },
        };
        channels.push(channel);
        members.set(channel.id, [{ id: gp.player.id, name: gp.player.name, state: {} }]);
        return channel;
      },
      join: async ({ channelId }) => {
        calls.push(['join', channelId]);
        const roster = members.get(channelId) || [];
        roster.push({ id: gp.player.id, name: gp.player.name, state: {} });
        members.set(channelId, roster);
        const channel = channels.find((item) => item.id === channelId);
        channel.membersCount = roster.length;
      },
      addValue: async ({ channelId, key, value }) => {
        calls.push(['addValue', key, value]);
        const channel = channels.find((item) => item.id === channelId);
        channel.state[key] = (channel.state[key] || 0) + value;
        return { success: true, value: channel.state[key] };
      },
    },
    multiplayer: {},
  };
  globalThis.window = {
    gp,
    SLASHMATE_GAMEPUSH: { projectId: '123', publicToken: 'public-test' },
    SLASHMATE_API_URL: '',
  };
  return {
    gp,
    channels,
    calls,
    restore() {
      if (previous) Object.defineProperty(globalThis, 'window', previous);
      else delete globalThis.window;
    },
  };
}

test('GamePush Channels create clans, issue invite codes, join them and record battle points', async () => {
  const fake = installGamePush();
  try {
    const created = await createClan('North Stars');
    assert.equal(created.clan.name, 'North Stars');
    assert.equal(created.clan.membersCount, 1);
    assert.match(created.clan.inviteCode, /^[A-F0-9]{6}$/);
    assert.deepEqual(fake.calls[0][1].tags.slice(0, 1), ['slashmate-clan']);
    assert.equal(fake.calls[0][1].template, 'slashmate_clan');

    fake.gp.player.id = 202;
    fake.gp.player.name = 'Comet';
    const joined = await joinClan(created.clan.inviteCode.toLowerCase());
    assert.equal(joined.clan.id, '77');
    assert.equal(joined.clan.membersCount, 2);
    assert.ok(fake.calls.some(([name, id]) => name === 'join' && id === 77));

    fake.gp.player.id = 101;
    await recordClanBattle(true);
    const refreshed = await getClanOverview();
    assert.equal(refreshed.clan.points, 3);
    assert.equal(refreshed.clan.wins, 1);
    assert.ok(fake.calls.some(([name, key, value]) => name === 'addValue' && key === 'points' && value === 3));
  } finally {
    fake.restore();
  }
});
