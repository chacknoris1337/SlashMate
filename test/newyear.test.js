import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { rollHat, rollGift, HAT_CHANCE } from '../public/newyear.js';

test('a summoned figure wears a santa hat 25% of the time', () => {
  assert.equal(HAT_CHANCE, 0.25);
  assert.equal(rollHat(() => 0.24), 'santa');
  assert.equal(rollHat(() => 0.25), null);
  assert.equal(rollHat(() => 0.99), null);
  let hats = 0;
  for (let i = 0; i < 1000; i++) if (rollHat(() => i / 1000) === 'santa') hats++;
  assert.equal(hats, 250, 'exactly a quarter of a deterministic sweep');
});

test('match gifts drop tokens, crystals or a figure', () => {
  const kinds = new Set();
  for (let i = 0; i < 1000; i++) kinds.add(rollGift(() => i / 1000).kind);
  assert.deepEqual([...kinds].sort(), ['crystals', 'figure', 'tokens']);
  assert.deepEqual(rollGift(() => 0), { kind: 'tokens', amount: 10 });
  assert.deepEqual(rollGift(() => 0.5), { kind: 'crystals', amount: 5 });
  assert.deepEqual(rollGift(() => 0.9), { kind: 'figure' });
  for (let i = 0; i < 1000; i++) {
    const gift = rollGift(() => i / 1000);
    if (gift.kind === 'tokens') assert.ok(gift.amount >= 10 && gift.amount <= 24);
    if (gift.kind === 'crystals') assert.ok(gift.amount >= 3 && gift.amount <= 7);
  }
});

test('the New Year wiring reaches summons, sprites, results and the field', async () => {
  const read = (name) => readFile(new URL(`../public/${name}`, import.meta.url), 'utf8');
  const battle = await read('battle.js');
  assert.match(battle, /u\.hat = rollHat\(\)/, 'summons roll a hat in the model');
  assert.match(battle, /hat: u\.hat \|\| undefined/, 'frames carry the hat to every client');
  const sprites = await read('sprites.js');
  assert.match(sprites, /setHat\(\) \{/, 'the sprite draws the hat');
  assert.match(sprites, /data\.hat && !this\.hatOn/, 'the hat appears once the frame asks for it');
  const game = await read('game.js');
  assert.match(game, /grantNewYearGift\(\)/, 'finished matches grant a gift');
  assert.match(game, /cz \|\| repeated \? null : this\.grantNewYearGift\(\)/, 'cheats and resumed results skip it');
  assert.match(game, /Новогодний подарок — открыть/, 'the results screen can reveal it');
  assert.match(game, /const vr = 'snow'/, 'the menu backdrop snows for the New Year');
  assert.match(game, /addSnow\(this/, 'snow falls over the field and the menu');
  assert.match(game, /addSnow\(this, \{ count: 75, depth: 900 \}\)/, 'menu snow floats in front of the UI');
  assert.match(game, /col = l \? 0xeaf2f8 : 0x8fa9bf/, 'the arena uses a winter palette');
  assert.match(game, /setStrokeStyle\(8, 0xdfeaf4\)/, 'the arena rim is snow-white');
  assert.match(game, /add\.ellipse\(dx, dy, dw, dh, 0xf6fafd, 0\.95\)/, 'snow is piled along the arena rim');
  assert.match(game, /НОВОГОДНИЙ ИВЕНТ/, 'the news announce the New Year event');
  const banner = await stat(new URL('../public/news-banner.jpg', import.meta.url));
  assert.ok(banner.size > 20000, 'the news banner carries the New Year art');
  const art = await read('art.js');
  assert.match(art, /New Year wreath/, 'the pawn wears a wreath');
  assert.match(art, /New Year garland/, 'the rook wears a garland');
  assert.match(art, /New Year baubles/, 'the tree hangs baubles');
});
