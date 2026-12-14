import { activateAccountSave, deactivateAccountSave } from './account-save.js';

const style = document.createElement('style');
style.textContent = `
#sm-account { position: fixed; z-index: 10000; top: 12px; right: 12px; font: 14px/1.4 system-ui, sans-serif; color: #f6f1e6; }
#sm-account button, #sm-account input { font: inherit; }
#sm-account button { border: 1px solid #627392; border-radius: 8px; padding: 8px 12px; color: #f6f1e6; background: #202b40; cursor: pointer; }
#sm-account button:hover { background: #30415e; }
#sm-account .sm-trigger { box-shadow: 0 2px 12px #0008; }
#sm-account .sm-panel { display: none; box-sizing: border-box; width: min(340px, calc(100vw - 24px)); max-height: min(76vh, 620px); overflow: auto; margin-top: 8px; padding: 16px; border: 1px solid #53627e; border-radius: 12px; background: #172033f5; box-shadow: 0 8px 32px #000a; }
#sm-account .sm-panel.open { display: block; }
#sm-account .sm-panel h2 { margin: 0 0 8px; font-size: 19px; }
#sm-account .sm-note { color: #bac7da; font-size: 12px; margin: 0 0 12px; }
#sm-account .sm-status { min-height: 20px; margin: 8px 0; color: #ffd78c; }
#sm-account form { display: grid; gap: 8px; }
#sm-account input { box-sizing: border-box; width: 100%; padding: 9px 10px; border: 1px solid #65718a; border-radius: 7px; color: #fff; background: #111827; }
#sm-account .sm-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 8px; }
#sm-account .sm-leader { margin-top: 12px; border-top: 1px solid #39465d; padding-top: 8px; }
#sm-account .sm-row { display: grid; grid-template-columns: 28px 1fr auto; gap: 6px; padding: 5px 0; border-bottom: 1px solid #ffffff12; }
#sm-account .sm-muted { color: #aab7ca; }
@media (max-width: 600px) { #sm-account { top: 8px; right: 8px; } #sm-account .sm-panel { max-height: 68vh; } }
`;
document.head.append(style);

const root = document.createElement('aside');
root.id = 'sm-account';
root.innerHTML = `
  <button class="sm-trigger" type="button">Аккаунт · ELO</button>
  <section class="sm-panel" aria-label="Аккаунт и рейтинг">
    <h2>Общий рейтинг SlashMate</h2>
    <p class="sm-note">Прогресс и коллекция сохраняются в облаке. Стартовый ELO — 400; рейтинг меняется только в матчах между двумя аккаунтами.</p>
    <div class="sm-status" role="status" aria-live="polite"></div>
    <div class="sm-profile" hidden></div>
    <form class="sm-form" autocomplete="on">
      <input name="username" autocomplete="username" minlength="3" maxlength="20" placeholder="Логин" required>
      <input name="password" type="password" autocomplete="current-password" minlength="10" placeholder="Пароль (от 10 символов)" required>
      <div class="sm-actions">
        <button type="submit" data-action="login">Войти</button>
        <button type="submit" data-action="register">Создать аккаунт</button>
      </div>
    </form>
    <div class="sm-actions sm-session-actions" hidden><button type="button" data-action="logout">Выйти</button></div>
    <div class="sm-leader">
      <strong>Таблица лидеров</strong>
      <button type="button" data-action="refresh" style="float:right;padding:3px 8px">Обновить</button>
      <div class="sm-entries sm-muted" style="margin-top:8px">Загрузка…</div>
    </div>
  </section>`;
document.body.append(root);

const panel = root.querySelector('.sm-panel');
const status = root.querySelector('.sm-status');
const form = root.querySelector('.sm-form');
const profile = root.querySelector('.sm-profile');
const sessionActions = root.querySelector('.sm-session-actions');
const entries = root.querySelector('.sm-entries');
let active = false;

async function request(path, options = {}) {
  const response = await fetch(path, { credentials: 'same-origin', cache: 'no-store', ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Ошибка сервера (${response.status})`);
  return data;
}

function showAccount(account) {
  active = Boolean(account);
  form.hidden = active;
  sessionActions.hidden = !active;
  profile.hidden = !active;
  root.querySelector('.sm-trigger').textContent = account ? `${account.username} · ${account.elo} ELO` : 'Аккаунт · ELO';
  profile.textContent = account ? `${account.username} — ${account.elo} ELO · побед ${account.wins}, ничьих ${account.draws}, поражений ${account.losses}` : '';
}

async function refreshAccount() {
  try {
    const result = await request('/api/account/me');
    showAccount(result.account);
    status.textContent = '';
  } catch (error) {
    showAccount(null);
    if (!/Войдите в аккаунт/.test(error.message)) status.textContent = error.message;
  }
}

async function refreshLeaderboard() {
  try {
    const result = await request('/api/account/leaderboard');
    entries.replaceChildren();
    if (!result.entries.length) {
      entries.textContent = 'Пока нет игроков.';
      return;
    }
    for (const player of result.entries) {
      const row = document.createElement('div');
      row.className = 'sm-row';
      for (const value of [`${player.rank}.`, player.username, `${player.elo}`]) {
        const cell = document.createElement('span');
        cell.textContent = value;
        row.append(cell);
      }
      entries.append(row);
    }
  } catch (error) {
    entries.textContent = error.message;
  }
}

root.querySelector('.sm-trigger').addEventListener('click', () => {
  panel.classList.toggle('open');
  if (panel.classList.contains('open')) {
    void refreshAccount();
    void refreshLeaderboard();
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.submitter;
  const action = button?.dataset.action === 'register' ? 'register' : 'login';
  const fields = new FormData(form);
  status.textContent = action === 'register' ? 'Создаём аккаунт…' : 'Входим…';
  for (const item of form.querySelectorAll('button')) item.disabled = true;
  try {
    const result = await request(`/api/account/${action}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: fields.get('username'), password: fields.get('password') }),
    });
    showAccount(result.account);
    await activateAccountSave(result.account);
    form.reset();
    status.textContent = action === 'register' ? 'Аккаунт создан. Облачный ELO: 400.' : 'Вы вошли.';
    await refreshLeaderboard();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    for (const item of form.querySelectorAll('button')) item.disabled = false;
  }
});

root.addEventListener('click', async (event) => {
  const action = event.target?.dataset?.action;
  if (action === 'refresh') return void refreshLeaderboard();
  if (action !== 'logout') return;
  try {
    await deactivateAccountSave();
    await request('/api/account/logout', { method: 'POST' });
    showAccount(null);
    status.textContent = 'Вы вышли из аккаунта.';
  } catch (error) {
    status.textContent = error.message;
  }
});

void refreshAccount();
