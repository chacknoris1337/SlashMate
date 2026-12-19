// One-off benchmark: a busy standard duel, `step + frame` per iteration,
// the same pair the game loop runs each tick. Not part of `npm test`
// (timings are machine-dependent); run manually:
//
//   node scripts/bench.js
import { Battle } from '../public/battle.js';
import { cellX, cellY } from '../public/rules.js';

const ROSTER = ['soldier', 'knight', 'bishop', 'camel', 'rook', 'amazon', 'samurai', 'checker', 'buffalo', 'grasshopper'];

const makeBattle = () => {
  const b = new Battle({
    mode: 'standard',
    white: { deck: ['pawn', 'soldier', 'knight', 'bishop', 'rook'] },
    black: { deck: ['pawn', 'soldier', 'knight', 'bishop', 'rook'] },
  });
  for (let i = 0; i < 16; i++) {
    const col = (i % 8) * 2;
    const depth = Math.floor(i / 8);
    b.addUnit(cellX(col), cellY(6 + depth), 'white', ROSTER[i % ROSTER.length]);
    b.addUnit(cellX(col), cellY(3 - depth), 'black', ROSTER[(i + 3) % ROSTER.length]);
  }
  return b;
};

const ITERATIONS = Number(process.argv[2]) || 1200;
let battle = makeBattle();
let executed = 0;
const t0 = performance.now();
for (let i = 0; i < ITERATIONS; i++) {
  battle.step(40);
  // Model a long match: the play log fills up and frame() has to expose it.
  if (i % 20 === 0) {
    battle.playSequence += 1;
    battle.playLog.push({ seq: battle.playSequence, side: 'white', rev: 1, cost: 3, tempo: 1 });
    if (battle.playLog.length > 128) battle.playLog.shift();
  }
  battle.frame('white');
  battle.events.length = 0;
  executed++;
  if (battle.winner || battle.draw || battle.units.length < 6) battle = makeBattle();
}
const total = performance.now() - t0;
console.log(`steps=${executed} total=${total.toFixed(1)}ms perStep=${(total / executed).toFixed(3)}ms`);
