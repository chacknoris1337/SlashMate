import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepareArt } from '../public/art.js';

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
    for (const key of ['white_pawn', 'black_queen', 'white_torpedo', 'black_berolina', 'neutral_duck'])
      assert.ok(textures.includes(key), `texture ${key} was generated`);
    for (const weapon of ['w_sword_white', 'w_stick_black', 'w_saber_white', 'w_katana_black', 'w_bow_white', 'w_knife_black', 'w_spear_white', 'w_rifle_black'])
      assert.ok(textures.includes(weapon), `weapon texture ${weapon} was generated`);
  } finally {
    if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument);
    else delete globalThis.document;
  }
});
