import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

test('deployed browser entry bundles game modules without a runtime dynamic import', async () => {
  const [html, bundle] = await Promise.all([
    readFile(new URL('../public/index.html', import.meta.url), 'utf8'),
    readFile(new URL('../dist/bootstrap.bundle.js', import.meta.url), 'utf8'),
  ]);
  assert.match(html, /src="\/bootstrap\.bundle\.js"/);
  assert.doesNotMatch(bundle, /\bimport\s*\(/, 'the deployed entry must not fetch game.js as a dynamic module');
  assert.match(bundle, /new Phaser\.Game|Phaser\.Game/);
});
