let gamePushPromise = null;

export function gamePushConfig() {
  return typeof window !== 'undefined' ? window.SLASHMATE_GAMEPUSH || null : null;
}

export function hasGamePushConfig() {
  const config = gamePushConfig();
  return Boolean(config?.projectId && config?.publicToken);
}

export function initGamePush() {
  if (typeof window === 'undefined') return Promise.reject(new Error('GamePush недоступен вне браузера.'));
  if (window.gp?.multiplayer && window.gp?.channels) return Promise.resolve(window.gp);
  if (gamePushPromise) return gamePushPromise;
  const config = gamePushConfig();
  if (!config?.projectId || !config?.publicToken) {
    return Promise.reject(new Error('GamePush не настроен: задайте Project ID и Public Token при сборке Yandex-архива.'));
  }

  gamePushPromise = new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error, sdk) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      window.removeEventListener('gamepush-ready', onReady);
      if (error) {
        gamePushPromise = null;
        reject(error);
      } else resolve(sdk);
    };
    const onReady = () => finish(null, window.gp);
    const timer = setTimeout(() => finish(new Error('GamePush не ответил. Проверьте ID, Public Token и доступ SDK.')), 15000);
    window.addEventListener('gamepush-ready', onReady, { once: true });
    window.onGPInit = (sdk) => {
      window.gp = sdk;
      finish(null, sdk);
      window.dispatchEvent(new Event('gamepush-ready'));
    };
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://gamepush.com/sdk/gamepush.js?projectId=${encodeURIComponent(config.projectId)}&publicToken=${encodeURIComponent(config.publicToken)}&callback=onGPInit`;
    script.onerror = () => finish(new Error('Не удалось загрузить GamePush SDK с gamepush.com. Проверьте интернет и разрешённые домены проекта GamePush.'));
    document.head.appendChild(script);
  });
  return gamePushPromise;
}
