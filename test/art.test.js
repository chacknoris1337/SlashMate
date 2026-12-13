import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { prepareArt } from '../public/art.js';

test('new pieces follow the shared monochrome fill-and-outline style', async () => {
  const source = await readFile(new URL('../public/art.js', import.meta.url), 'utf8');
  const start = source.indexOf('function drawNewPiece(');
  const end = source.indexOf('function drawPiece(', start);
  assert.ok(start >= 0 && end > start);
  const newPieceArt = source.slice(start, end);
  assert.doesNotMatch(newPieceArt, /#[0-9a-f]{3,8}|rgba?\s*\(|createLinearGradient/i);
});

test('weapon-equipped new figures keep their weapons out of the piece silhouettes', async () => {
  const source = await readFile(new URL('../public/art.js', import.meta.url), 'utf8');
  for (const type of ['chancellor', 'archbishop', 'alibaba', 'berolina']) {
    const start = source.indexOf(`type === '${type}'`);
    assert.ok(start >= 0, `${type} has a dedicated drawing branch`);
    const next = source.indexOf(" else if (type === '", start);
    const branch = source.slice(start, next < 0 ? source.indexOf('\n  }', start) : next);
    assert.doesNotMatch(branch, /\bstroke\s*\(/, `${type} artwork should not draw a held weapon`);
  }
});

test('Alfil, Ferz and Weasel preserve the supplied silhouettes', async () => {
  const source = await readFile(new URL('../public/art.js', import.meta.url), 'utf8');
  const branch = (name) => {
    const start = source.indexOf(`type === '${name}'`);
    const next = source.indexOf("} else if (type === '", start);
    assert.ok(start >= 0 && next > start, `${name} has a dedicated silhouette`);
    return source.slice(start, next);
  };
  const alfil = branch('alfil');
  assert.match(alfil, /ellipse\(46, 53, 27, 33/);
  assert.match(alfil, /ellipse\(134, 53, 27, 33/);
  assert.match(alfil, /quadraticCurveTo\(126, 111, 121, 123\)/, 'Alfil has the curled trunk');
  const ferz = branch('ferz');
  assert.match(ferz, /lineTo\(78, 4\)/, 'Ferz has the three-point crown');
  assert.match(ferz, /moveTo\(68, 108\).*lineTo\(112, 137\).*moveTo\(112, 108\).*lineTo\(68, 137\)/s, 'Ferz has a crossed chest');
  const weasel = branch('weasel');
  assert.match(weasel, /quadraticCurveTo\(53, 17, 90, 13\)/, 'Weasel has the rounded cap');
  assert.match(weasel, /moveTo\(90, 101\).*moveTo\(75, 115\)/s, 'Weasel has a plus-marked tunic');
});

test('all piece and weapon textures prepare without missing draw helpers', () => {
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const context = new Proxy({}, {
    get(target, key) {
      if (!(key in target)) {
        target[key] = key === 'createLinearGradient' || key === 'createRadialGradient'
          ? () => ({ addColorStop: () => {} })
          : () => {};
      }
      return target[key];
    },
  });
  const textures = [];
  globalThis.document = {
    createElement: () => ({ width: 0, height: 0, getContext: () => context }),
  };
  try {
    prepareArt({ textures: { addCanvas: (key) => textures.push(key) } }, []);
    for (const key of [
      'white_pawn', 'black_queen', 'white_lady', 'white_bishop', 'white_wizard', 'white_mage',
      'white_knight', 'white_jumper', 'white_dknight', 'white_rook', 'white_torpedo',
      'black_berolina', 'white_soldier', 'white_stonegen', 'white_sergeant', 'neutral_duck',
    ])
      assert.ok(textures.includes(key), `texture ${key} was generated`);
    for (const weapon of ['w_sword_white', 'w_stick_black', 'w_saber_white', 'w_katana_black', 'w_bow_white', 'w_knife_black', 'w_spear_white', 'w_rifle_black'])
      assert.ok(textures.includes(weapon), `weapon texture ${weapon} was generated`);
  } finally {
    if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument);
    else delete globalThis.document;
  }
});
