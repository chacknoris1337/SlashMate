import { cancelYandexCloudSavePreparation, prepareYandexCloudSave } from './yandex.js';
import { prepareAccountSave } from './account-save.js';

// Restore cloud data before game.js reads local progress, but never let an
// unavailable or stalled Yandex SDK prevent the game from starting locally.
const YANDEX_CLOUD_STARTUP_LIMIT_MS = 5000;
let startupTimer;
try {
  const preparation = prepareYandexCloudSave().then(
    (result) => ({ result }),
    (error) => ({ error }),
  );
  const deadline = new Promise((resolve) => {
    startupTimer = setTimeout(() => resolve({ timedOut: true }), YANDEX_CLOUD_STARTUP_LIMIT_MS);
  });
  const startup = await Promise.race([preparation, deadline]);
  if (startup.timedOut) {
    cancelYandexCloudSavePreparation();
    console.warn('Yandex cloud startup timed out; continuing with this device save');
  } else if (startup.error) {
    console.warn('Cloud save startup failed; using this device save', startup.error);
  }
} catch (error) {
  console.warn('Cloud save startup failed; using this device save', error);
} finally {
  clearTimeout(startupTimer);
}

await prepareAccountSave();
await import('./game.js');
await import('./account-ui.js');
