import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// solo.js mixes Phaser into the scene, so Node cannot import it; assert on the
// source text the way boss-balance.test.js does.
const source = await readFile(new URL('../public/solo.js', import.meta.url), 'utf8');

test('AI hand scans skip empty redraw slots instead of crashing on cost', () => {
  // Playing a card leaves that hand slot null for one second (battle.js) and
  // the AI think timer can fire inside that window. Reading TYPES[null].cost
  // threw a TypeError that the global handler showed as #error over the menu.
  assert.match(source, /const cfg = t && TYPES\[t\];\n\s+if \(cfg && cfg\.cost <= aiMana/);
  assert.match(source, /const hasPricier = aiHand\.some\(\(t\) => \{\n\s+const cfg = t && TYPES\[t\];/);
  assert.doesNotMatch(source, /TYPES\[t\]\.cost/);
});
