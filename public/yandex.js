let sdkPromise = null;
let gameplayActive = false;
let loadingSignalSent = false;

export function initYandex() {
  if (sdkPromise) return sdkPromise;
  if (typeof window === 'undefined' || typeof window.YaGames?.init !== 'function') return Promise.resolve(null);

  sdkPromise = window.YaGames.init()
    .then((sdk) => {
      window.ysdk = sdk;
      if (gameplayActive) sdk.features?.GameplayAPI?.start?.();
      return sdk;
    })
    .catch((error) => {
      console.warn('Yandex Games SDK initialization failed', error);
      sdkPromise = null;
      return null;
    });
  return sdkPromise;
}

export function yandexLoadingReady() {
  void initYandex().then((sdk) => {
    if (!sdk || loadingSignalSent) return;
    try {
      sdk.features?.LoadingAPI?.ready?.();
      loadingSignalSent = true;
    } catch (error) {
      console.warn('Yandex loading signal failed', error);
    }
  });
}

export function setYandexGameplay(active) {
  const next = Boolean(active);
  if (next === gameplayActive) return;
  gameplayActive = next;
  void initYandex().then((sdk) => {
    try {
      const gameplay = sdk?.features?.GameplayAPI;
      if (gameplayActive) gameplay?.start?.();
      else gameplay?.stop?.();
    } catch (error) {
      console.warn('Yandex gameplay signal failed', error);
    }
  });
}
