const SAVE_KEYS = [
  'cr_settings_v38', 'cr_mute', 'cr_mode_v43', 'cr_deck_v22', 'cr_wins_v22',
  'cr_owned_v28', 'cr_tokens_v28', 'cr_eloclaim_v28', 'cr_crystals_v1', 'cr_season_pass_v1',
  'cr_airoster_v42', 'cr_mastery_v50', 'cr_recipes_v43', 'cr_beaten_v38', 'cr_achievements_v1',
];
const SAVE_KEY_SET = new Set(SAVE_KEYS);
const DIRTY_PREFIX = 'cr_account_save_dirty_v1_';
let accountId = null;
let suppress = false;
let timer = null;
let writeQueue = Promise.resolve();
let hookInstalled = false;

function storage() {
  try { return window.localStorage; } catch { return null; }
}

function localValues() {
  const values = {};
  const local = storage();
  if (!local) return values;
  for (const key of SAVE_KEYS) {
    try {
      const value = local.getItem(key);
      if (typeof value === 'string') values[key] = value;
    } catch {}
  }
  return values;
}

function dirtyKey(id) {
  return `${DIRTY_PREFIX}${id}`;
}

function touchDirty(id) {
  const local = storage();
  if (!local || !id || suppress) return;
  try {
    const key = dirtyKey(id);
    const previous = Number(JSON.parse(local.getItem(key) || '{}').at) || 0;
    local.setItem(key, JSON.stringify({ at: Math.max(Date.now(), previous + 1) }));
  } catch {}
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    cache: 'no-store',
    ...options,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || `Account cloud save failed (${response.status})`);
  return result;
}

async function putLocalSnapshot(id) {
  const local = storage();
  const data = await api('/api/account/save', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ profile: { version: 1, values: localValues() } }),
  });
  try {
    const marker = JSON.parse(local?.getItem(dirtyKey(id)) || '{}');
    if (!marker.at || marker.at <= data.profile.updatedAt) local?.removeItem(dirtyKey(id));
  } catch {}
  return data.profile;
}

function mergeAchievementSave(localValue, remoteValue) {
  let local = {}, remote = {};
  try { local = JSON.parse(localValue || '{}') || {}; } catch {}
  try { remote = JSON.parse(remoteValue || '{}') || {}; } catch {}
  const merged = {
    unlocked: [...new Set([...(Array.isArray(remote.unlocked) ? remote.unlocked : []), ...(Array.isArray(local.unlocked) ? local.unlocked : [])])],
    boxesOpened: Math.max(Number(local.boxesOpened) || 0, Number(remote.boxesOpened) || 0),
    modesPlayed: [...new Set([...(Array.isArray(remote.modesPlayed) ? remote.modesPlayed : []), ...(Array.isArray(local.modesPlayed) ? local.modesPlayed : [])])],
    crafted: [...new Set([...(Array.isArray(remote.crafted) ? remote.crafted : []), ...(Array.isArray(local.crafted) ? local.crafted : [])])],
  };
  return JSON.stringify(merged);
}

async function syncAccount(account) {
  if (!account?.id || location.protocol === 'file:') return false;
  accountId = account.id;
  const local = storage();
  if (!local) return false;
  try {
    const [{ profile }] = await Promise.all([api('/api/account/save')]);
    let dirtyAt = 0;
    try { dirtyAt = Number(JSON.parse(local.getItem(dirtyKey(accountId)) || '{}').at) || 0; } catch {}

    if (!profile) {
      await putLocalSnapshot(accountId);
    } else if (dirtyAt > Number(profile.updatedAt || 0)) {
      const merged = mergeAchievementSave(local.getItem('cr_achievements_v1'), profile.values?.['cr_achievements_v1']);
      if (merged !== local.getItem('cr_achievements_v1')) local.setItem('cr_achievements_v1', merged);
      await putLocalSnapshot(accountId);
    } else {
      let mergedAchievementsChanged = false;
      suppress = true;
      try {
        for (const key of SAVE_KEYS) {
          if (key === 'cr_achievements_v1') {
            const merged = mergeAchievementSave(local.getItem(key), profile.values?.[key]);
            if (merged !== local.getItem(key)) mergedAchievementsChanged = true;
            local.setItem(key, merged);
          } else if (typeof profile.values?.[key] === 'string') local.setItem(key, profile.values[key]);
          else local.removeItem(key);
        }
        local.removeItem(dirtyKey(accountId));
      } finally {
        suppress = false;
      }
      if (mergedAchievementsChanged) await putLocalSnapshot(accountId);
    }
    installHook();
    return true;
  } catch (error) {
    console.warn('Account cloud save unavailable; keeping this device save', error);
    installHook();
    return false;
  }
}

function markChanged(key) {
  if (!accountId || !SAVE_KEY_SET.has(String(key))) return;
  touchDirty(accountId);
  clearTimeout(timer);
  timer = setTimeout(() => { void flushAccountSave(); }, 1200);
}

function installHook() {
  if (hookInstalled || typeof Storage === 'undefined') return;
  const prototype = Storage.prototype;
  const setItem = prototype.setItem;
  const removeItem = prototype.removeItem;
  const clear = prototype.clear;
  try {
    prototype.setItem = function (key, value) {
      const result = setItem.call(this, key, value);
      if (this === storage()) markChanged(key);
      return result;
    };
    prototype.removeItem = function (key) {
      const result = removeItem.call(this, key);
      if (this === storage()) markChanged(key);
      return result;
    };
    prototype.clear = function () {
      const result = clear.call(this);
      if (this === storage() && accountId) {
        touchDirty(accountId);
        clearTimeout(timer);
        timer = setTimeout(() => { void flushAccountSave(); }, 1200);
      }
      return result;
    };
    hookInstalled = true;
  } catch (error) {
    console.warn('Account cloud save storage hook unavailable', error);
  }
}

export async function flushAccountSave() {
  if (!accountId) return false;
  clearTimeout(timer);
  timer = null;
  const id = accountId;
  writeQueue = writeQueue.catch(() => false).then(() => id === accountId ? putLocalSnapshot(id) : false);
  try {
    return Boolean(await writeQueue);
  } catch (error) {
    console.warn('Account cloud save failed; changes will retry next time', error);
    return false;
  }
}

export async function prepareAccountSave() {
  if (location.protocol === 'file:') return false;
  try {
    const { account } = await api('/api/account/me');
    return await syncAccount(account);
  } catch {
    return false;
  }
}

export async function activateAccountSave(account) {
  return syncAccount(account);
}

export async function deactivateAccountSave() {
  await flushAccountSave();
  accountId = null;
  clearTimeout(timer);
  timer = null;
}

window.addEventListener('pagehide', () => { void flushAccountSave(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') void flushAccountSave();
});
