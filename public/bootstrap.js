import { prepareYandexCloudSave } from './yandex.js';

// Load the Yandex cloud profile before game.js reads its local progress keys.
try {
  await prepareYandexCloudSave();
} catch (error) {
  console.warn('Cloud save startup failed; using this device save', error);
}

await import('./game.js');
