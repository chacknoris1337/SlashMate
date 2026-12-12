let sdkPromise = null;
let gameplayActive = false;
let loadingSignalSent = false;

export const YANDEX_ELO_LEADERBOARD = 'slashmate_elo';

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

export async function getYandexEloLeaderboard() {
  const sdk = await initYandex();
  const leaderboards = sdk?.leaderboards;
  if (!leaderboards?.getEntries) return { ok: false, reason: 'unavailable' };
  try {
    const result = await leaderboards.getEntries(YANDEX_ELO_LEADERBOARD, { quantityTop: 10 });
    return {
      ok: true,
      entries: Array.isArray(result?.entries) ? result.entries : [],
      userRank: Number.isFinite(result?.userRank) ? result.userRank : 0,
    };
  } catch (error) {
    console.warn('Yandex ELO leaderboard load failed', error);
    return { ok: false, reason: 'load-failed' };
  }
}

export async function authorizeYandexPlayer() {
  const sdk = await initYandex();
  if (!sdk?.getPlayer) return false;
  try {
    let player = await sdk.getPlayer();
    if (player.isAuthorized?.()) return true;
    if (!sdk.auth?.openAuthDialog) return false;
    await sdk.auth.openAuthDialog();
    player = await sdk.getPlayer();
    return Boolean(player.isAuthorized?.());
  } catch (error) {
    console.warn('Yandex authorization failed', error);
    return false;
  }
}

export async function submitYandexElo(score) {
  const sdk = await initYandex();
  const leaderboards = sdk?.leaderboards;
  const rating = Math.floor(Number(score));
  if (!leaderboards?.setScore || !Number.isSafeInteger(rating) || rating < 0)
    return { ok: false, reason: 'unavailable' };
  try {
    const player = await sdk.getPlayer?.();
    if (!player?.isAuthorized?.()) return { ok: false, reason: 'unauthorized' };
    if (sdk.isAvailableMethod && !(await sdk.isAvailableMethod('leaderboards.setScore')))
      return { ok: false, reason: 'unavailable' };
    let previous = -1;
    try {
      const entry = await leaderboards.getPlayerEntry?.(YANDEX_ELO_LEADERBOARD);
      if (Number.isFinite(entry?.score)) previous = entry.score;
    } catch {
      // A new player has no entry yet; setScore will create the first one.
    }
    if (previous >= rating) return { ok: true, score: previous, improved: false };
    await leaderboards.setScore(YANDEX_ELO_LEADERBOARD, rating);
    return { ok: true, score: rating, improved: true };
  } catch (error) {
    console.warn('Yandex ELO leaderboard submission failed', error);
    return { ok: false, reason: 'submit-failed' };
  }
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

export async function showYandexRewardedVideo(onRewarded) {
  const sdk = await initYandex();
  if (!sdk?.adv?.showRewardedVideo)
    return { available: false, rewarded: false };
  return new Promise((resolve) => {
    let rewarded = false,
      settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve({ available: true, rewarded });
    };
    const callbacks = {
      onRewarded: () => {
        if (rewarded) return;
        rewarded = true;
        try {
          onRewarded?.();
        } catch (error) {
          console.warn("Rewarded-video callback failed", error);
        }
      },
      onClose: finish,
      onError: (error) => {
        console.warn("Yandex rewarded video failed", error);
        finish();
      },
    };
    try {
      const result = sdk.adv.showRewardedVideo({ callbacks });
      result?.catch?.((error) => {
        console.warn("Yandex rewarded video failed", error);
        finish();
      });
    } catch (error) {
      console.warn("Yandex rewarded video failed", error);
      finish();
    }
  });
}

export async function buyYandexProduct(productId) {
  if (!productId) return { ok: false, reason: "missing-id" };
  try {
    const sdk = await initYandex();
    if (!sdk?.getPayments) return { ok: false, reason: "unavailable" };
    const payments = await sdk.getPayments({ signed: true });
    const catalog = await payments.getCatalog();
    const products = Array.isArray(catalog)
      ? catalog
      : catalog?.items || catalog?.products || [];
    if (
      products.length &&
      !products.some((product) => product.id === productId)
    ) {
      return { ok: false, reason: "product-not-found" };
    }
    await payments.purchase({ id: productId });
    const purchases = await payments.getPurchases();
    if (
      !purchases.some(
        (purchase) =>
          purchase.productID === productId || purchase.id === productId,
      )
    ) {
      return { ok: false, reason: "unconfirmed" };
    }
    return { ok: true };
  } catch (error) {
    console.warn("Yandex purchase failed", error);
    return { ok: false, reason: "purchase-failed" };
  }
}

export async function ownsYandexProduct(productId) {
  if (!productId) return false;
  try {
    const sdk = await initYandex();
    if (!sdk?.getPayments) return false;
    const payments = await sdk.getPayments({ signed: true });
    const purchases = await payments.getPurchases();
    return purchases.some(
      (purchase) =>
        purchase.productID === productId || purchase.id === productId,
    );
  } catch (error) {
    console.warn("Yandex purchase restore failed", error);
    return false;
  }
}
