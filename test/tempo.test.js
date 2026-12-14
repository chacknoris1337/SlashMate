import assert from 'node:assert/strict';
import test from 'node:test';
import { formatTempo, reconcileTempo, tempoFillHeight } from '../public/tempo.js';

test('tempo scores good and bad move evaluations from each player perspective', () => {
  const events = [
    { seq: 1, side: 'white', tempo: 2 },
    { seq: 2, side: 'black', tempo: 3 },
    { seq: 3, side: 'black', tempo: -2 },
  ];
  const ownView = reconcileTempo(0, 0, events, 'white');
  const oppositeView = reconcileTempo(0, 0, events, 'black');
  assert.deepEqual(ownView, { value: 1, sequence: 3 });
  assert.deepEqual(oppositeView, { value: -1, sequence: 3 });
});

test('tempo label switches to M tiers above ten and advances every five points', () => {
  assert.equal(formatTempo(0), '0');
  assert.equal(formatTempo(7.5), '+7.5');
  assert.equal(formatTempo(-10), '−10');
  assert.equal(formatTempo(10.1), '+M1');
  assert.equal(formatTempo(15), '+M1');
  assert.equal(formatTempo(15.1), '+M2');
  assert.equal(formatTempo(-20), '−M2');
});

test('tempo fill grows to one half of the full-height gauge then caps', () => {
  assert.equal(tempoFillHeight(0, 250), 0);
  assert.equal(tempoFillHeight(5, 250), 125);
  assert.equal(tempoFillHeight(-10, 250), 250);
  assert.equal(tempoFillHeight(30, 250), 250);
});
