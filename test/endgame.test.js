import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('match results transition immediately without end markers or delayed completion effects', async () => {
  const source = await readFile(new URL('../public/game.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /showEndMarker|__delayed|this\.ending/);
  const start = source.indexOf('  end(result) {');
  assert.notEqual(start, -1, 'Main.end should remain present');
  const classEnd = source.indexOf('\n}\nif (cheatOn)', start);
  assert.notEqual(classEnd, -1, 'Main class end should remain present');
  const body = source.slice(start, classEnd);
  assert.match(body, /if \(this\.over\) return;\s*this\.closeDrawOffer\(\);\s*this\.over = true;/);
  const transition = body.slice(0, body.indexOf("const draw = result.reason"));
  assert.doesNotMatch(transition, /delayedCall|setTimeout/);
  assert.doesNotMatch(body, /delayedCall\(1000/);
});
