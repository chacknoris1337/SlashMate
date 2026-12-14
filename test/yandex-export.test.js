import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { strFromU8, unzipSync } from 'fflate';

test('Yandex Games archive has a single root index and platform SDK bootstrap', async () => {
  const archive = await readFile('exports/SlashMate-Yandex-Games.zip');
  const files = unzipSync(archive);
  assert.deepEqual(Object.keys(files), ['index.html']);
  const html = strFromU8(files['index.html']);
  assert.match(html, /https:\/\/yandex\.ru\/games\/sdk\/v2/);
  assert.match(html, /window\.SLASHMATE_WS_URL = "";/);
  assert.match(html, /window\.SLASHMATE_API_URL = "";/);
  const gamePush = html.match(/window\.SLASHMATE_GAMEPUSH = (\{[^;]+\});/);
  assert.ok(gamePush, 'GamePush project configuration is embedded in the platform export');
  const gamePushConfig = JSON.parse(gamePush[1]);
  assert.equal(gamePushConfig.projectId, '35078');
  assert.ok(gamePushConfig.publicToken, 'the configured public token is present without exposing its value');
  assert.equal(gamePushConfig.pvpTemplate, 'slashmate_pvp');
  assert.equal(gamePushConfig.clanTemplate, 'slashmate_clan');
  assert.match(html, /LoadingAPI/);
  assert.match(html, /GameplayAPI/);
  assert.match(html, /slashmate_cloud_save_v1/);
  assert.match(html, /data:image\/jpeg;base64,/);
  assert.doesNotMatch(html, /news-banner\.jpg/);
  assert.match(html, /buildNews/);
  assert.match(html, /setData/);
  assert.doesNotMatch(html, /src="\/(?:game|bootstrap|phaser\.min)\.js"/);
});
