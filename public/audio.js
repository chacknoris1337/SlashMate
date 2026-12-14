const SETTINGS = (() => {
  let d = { vol: 1, dmg: true, shake: true, language: 'ru' };
  try {
    const j = JSON.parse(localStorage.getItem('cr_settings_v38'));
    if (j) d = Object.assign(d, j);
  } catch (e) {}
  d.language = d.language === 'en' ? 'en' : 'ru';
  return d;
})();
function saveSettings() {
  try {
    localStorage.setItem('cr_settings_v38', JSON.stringify(SETTINGS));
  } catch (e) {}
}
(() => {
  const C = Phaser.Cameras.Scene2D.Camera.prototype;
  const o = C.shake;
  C.shake = function () {
    if (!SETTINGS.shake) return this;
    return o.apply(this, arguments);
  };
})();
const SFX = (() => {
  let ctx = null,
    master = null,
    nb = null,
    muted = false;
  const last = {};
  try {
    muted = localStorage.getItem('cr_mute') === '1';
  } catch (e) {}
  function init() {
    if (ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.4 * SETTINGS.vol;
      master.connect(ctx.destination);
      nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      loadSamples();
    } catch (e) {
      ctx = null;
    }
  }
  function resume() {
    init();
    if (ctx && ctx.state !== 'running') ctx.resume();
  }
  function tone(f, dur, type, vol, f2, delay) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.03);
  }
  function noise(dur, vol, ft, f1, f2, delay) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + (delay || 0);
    const s = ctx.createBufferSource();
    s.buffer = nb;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = ft || 'lowpass';
    f.frequency.setValueAtTime(f1, t);
    if (f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t);
    s.stop(t + dur + 0.03);
  }
  const SAMPLE_BASE = {
    i: 'https://cdn.jsdelivr.net/gh/lavenderdotpet/CC0-Public-Domain-Sounds@main/kenney_impactsounds/Audio/',
    u: 'https://cdn.jsdelivr.net/gh/lavenderdotpet/CC0-Public-Domain-Sounds@main/kenney_interfacesounds/Audio/',
    r: 'https://cdn.jsdelivr.net/gh/lavenderdotpet/CC0-Public-Domain-Sounds@main/kenney_rpgaudio/Audio/',
  };
  const many = (p, a, b) => {
    const o = [];
    for (let k = a; k <= b; k++) o.push(p + String(k).padStart(3, '0'));
    return o;
  };
  const S = {
    click: [{ f: ['u:click_003', 'u:click_004'], v: 0.9 }],
    select: [{ f: ['u:select_002', 'u:select_005'], v: 0.8 }],
    deny: [{ f: ['u:error_001', 'u:error_004'], v: 0.7 }],
    count: [{ f: ['u:bong_001'], v: 0.8 }],
    go: [
      { f: ['u:confirmation_003'], v: 0.9 },
      { f: many('i:impactBell_heavy_', 0, 4), v: 0.5, r: 1.4, d: 0.05 },
    ],
    swing: [{ f: ['r:drawKnife1', 'r:drawKnife2', 'r:drawKnife3'], v: 0.7, p: 1 }],
    hit: [{ f: many('i:impactPunch_medium_', 0, 4), v: 0.9 }],
    crit: [
      { f: many('i:impactPunch_heavy_', 0, 4), v: 1 },
      { f: many('i:impactMetal_light_', 0, 4), v: 0.5, r: 1.2, d: 0.02 },
    ],
    shot: [
      { f: many('i:impactMetal_heavy_', 0, 4), v: 0.9, r: 1.35 },
      { f: many('i:impactPlate_heavy_', 0, 4), v: 0.5, r: 1.2 },
    ],
    pistol: [{ f: many('i:impactMetal_light_', 0, 4), v: 0.8, r: 1.5 }],
    shotgun: [
      { f: many('i:impactPlate_heavy_', 0, 4), v: 1, r: 0.7 },
      { f: many('i:impactMining_', 0, 4), v: 0.7, r: 0.7, d: 0.02 },
    ],
    dash: [{ f: ['r:drawKnife2', 'r:cloth1'], v: 0.8, r: 1.35 }],
    ram: [
      { f: many('i:impactPunch_heavy_', 0, 4), v: 1, r: 0.7 },
      { f: many('i:impactPlate_heavy_', 0, 4), v: 0.7, r: 0.8, d: 0.03 },
    ],
    thrust: [{ f: ['r:drawKnife3', 'r:drawKnife1'], v: 0.7, r: 1.5 }],
    spin: [
      { f: ['r:drawKnife1', 'r:drawKnife2'], v: 0.8, r: 0.85 },
      { f: ['r:clothBelt'], v: 0.5, r: 1.2, d: 0.05 },
    ],
    spawn: [{ f: ['u:pluck_001', 'u:pluck_002'], v: 0.8 }],
    chute: [{ f: ['r:cloth1', 'r:clothBelt'], v: 0.7, r: 0.8 }],
    land: [{ f: many('i:impactPlank_medium_', 0, 4), v: 0.8, r: 0.9 }],
    die: [{ f: many('i:impactGeneric_light_', 0, 4), v: 0.8, r: 0.75 }],
    tower: [{ f: many('i:impactPlate_heavy_', 0, 4), v: 0.8, r: 0.9 }],
    towerDie: [
      { f: many('i:impactMetal_heavy_', 0, 4), v: 1, r: 0.55 },
      { f: many('i:impactMining_', 0, 4), v: 0.9, r: 0.5, d: 0.05 },
      { f: many('i:impactBell_heavy_', 0, 4), v: 0.6, r: 0.6, d: 0.1 },
    ],
    king: [{ f: many('i:impactBell_heavy_', 0, 4), v: 0.9, r: 0.75 }],
    shield: [{ f: many('i:impactPlate_light_', 0, 4), v: 0.8, r: 1.1 }],
    crate: [
      { f: many('i:impactPlank_medium_', 0, 4), v: 1, r: 0.8 },
      { f: ['r:metalClick'], v: 0.6, d: 0.04 },
    ],
    reveal: [
      { f: ['u:confirmation_002'], v: 0.9 },
      { f: many('i:impactBell_heavy_', 0, 4), v: 0.4, r: 1.5, d: 0.1 },
    ],
    win: [
      { f: ['u:confirmation_004'], v: 1 },
      { f: many('i:impactBell_heavy_', 0, 4), v: 0.8, r: 1.2, d: 0.25 },
      { f: ['u:confirmation_002'], v: 0.7, d: 0.5 },
    ],
    lose: [
      { f: ['u:error_003'], v: 0.9, r: 0.8 },
      { f: many('i:impactBell_heavy_', 0, 4), v: 0.7, r: 0.55, d: 0.2 },
    ],
    rateBad: [{ f: ['u:error_002'], v: 0.7, r: 0.9 }],
    rateMistake: [{ f: ['u:error_003'], v: 0.7, r: 1.15 }],
    rateExcellent: [
      { f: ['u:confirmation_001'], v: 0.8, r: 1.25 },
      { f: ['u:select_002'], v: 0.5, d: 0.07 },
    ],
    rateMid: [{ f: ['u:question_002'], v: 0.7 }],
    rateGood: [{ f: ['u:confirmation_001'], v: 0.7 }],
    rateBest: [{ f: ['u:confirmation_002'], v: 0.8 }],
    rateGreat: [
      { f: ['u:confirmation_003'], v: 0.9 },
      { f: ['u:glass_002'], v: 0.5, d: 0.08 },
    ],
    rateBrill: [
      { f: ['u:confirmation_004'], v: 1 },
      { f: ['u:glass_003', 'u:glass_005'], v: 0.7, d: 0.1 },
      { f: many('i:impactBell_heavy_', 0, 4), v: 0.4, r: 1.6, d: 0.15 },
    ],
  };
  const buf = {};
  function loadSamples() {
    // A downloaded one-file build uses the synthesized fallback sounds; it never
    // reaches out to a CDN when opened directly from disk.
    if (location.protocol === 'file:') return;
    const ids = new Set();
    Object.values(S).forEach((ls) => ls.forEach((L) => L.f.forEach((f) => ids.add(f))));
    ids.forEach((id) => {
      const k = id.split(':')[0],
        n = id.split(':')[1];
      try {
        fetch(SAMPLE_BASE[k] + n + '.ogg')
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('x'))))
          .then(
            (a) =>
              new Promise((res, rej) => {
                const p = ctx.decodeAudioData(a, res, rej);
                if (p && p.catch) p.catch(rej);
              }),
          )
          .then((b) => {
            buf[id] = b;
          })
          .catch(() => {});
      } catch (e) {}
    });
  }
  function playSample(layers, p) {
    let ok = false;
    layers.forEach((L) => {
      const id = L.f[Math.floor(Math.random() * L.f.length)],
        b = buf[id];
      if (!b) return;
      ok = true;
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.playbackRate.value = (L.r || 1) * (L.p ? p : 1) * (0.94 + Math.random() * 0.12);
      const g = ctx.createGain();
      g.gain.value = (L.v || 0.8) * 1.7;
      s.connect(g);
      g.connect(master);
      s.start(ctx.currentTime + (L.d || 0));
    });
    return ok;
  }
  const defs = {
    swing: (p) => noise(0.14, 0.2, 'bandpass', 900 * p, 2600 * p),
    hit: () => {
      tone(180, 0.1, 'square', 0.16, 60);
      noise(0.06, 0.2, 'lowpass', 2500, 500);
    },
    crit: () => {
      tone(300, 0.2, 'sawtooth', 0.2, 80);
      noise(0.14, 0.3, 'lowpass', 3500, 300);
      tone(900, 0.08, 'triangle', 0.12, 1500, 0.02);
    },
    shot: () => {
      noise(0.2, 0.35, 'lowpass', 3000, 300);
      tone(500, 0.14, 'sawtooth', 0.14, 90);
    },
    pistol: () => {
      noise(0.1, 0.25, 'lowpass', 4000, 500);
      tone(700, 0.08, 'square', 0.1, 200);
    },
    shotgun: () => {
      noise(0.38, 0.5, 'lowpass', 2500, 150);
      tone(110, 0.3, 'sawtooth', 0.28, 40);
    },
    dash: () => {
      noise(0.3, 0.22, 'highpass', 500, 4000);
      tone(200, 0.25, 'sine', 0.1, 700);
    },
    ram: () => {
      tone(110, 0.35, 'sine', 0.5, 35);
      noise(0.25, 0.35, 'lowpass', 1200, 100);
    },
    thrust: () => {
      noise(0.1, 0.18, 'bandpass', 1500, 4000);
      tone(500, 0.08, 'triangle', 0.08, 900);
    },
    spin: () => {
      tone(300, 0.35, 'triangle', 0.18, 1100);
      noise(0.3, 0.14, 'bandpass', 1200, 3000);
    },
    spawn: () => {
      tone(380, 0.12, 'triangle', 0.22, 760);
      tone(760, 0.1, 'sine', 0.1, 1140, 0.07);
    },
    chute: () => noise(0.3, 0.12, 'bandpass', 500, 1800),
    land: () => {
      tone(120, 0.12, 'sine', 0.3, 60);
      noise(0.08, 0.15, 'lowpass', 900, 200);
    },
    die: () => {
      tone(320, 0.3, 'triangle', 0.2, 70);
      noise(0.12, 0.12, 'lowpass', 1500, 300);
    },
    tower: () => {
      noise(0.1, 0.25, 'lowpass', 2000, 400);
      tone(140, 0.1, 'square', 0.14, 80);
    },
    towerDie: () => {
      noise(0.9, 0.6, 'lowpass', 2200, 80);
      tone(90, 0.9, 'sawtooth', 0.38, 28);
      tone(60, 1.2, 'sine', 0.4, 25);
    },
    king: () => {
      tone(196, 0.6, 'sawtooth', 0.18, 200);
      tone(247, 0.6, 'sawtooth', 0.16, 250, 0.05);
      tone(294, 0.8, 'sawtooth', 0.16, 300, 0.1);
    },
    shield: () => tone(800, 0.12, 'triangle', 0.15, 500),
    click: () => tone(660, 0.06, 'square', 0.1, 880),
    count: () => tone(520, 0.14, 'square', 0.14, 520),
    rateBad: () => {
      tone(220, 0.35, 'sawtooth', 0.16, 90);
    },
    rateMistake: () => {
      tone(290, 0.28, 'sawtooth', 0.15, 150);
    },
    rateExcellent: () => {
      tone(680, 0.1, 'triangle', 0.15, 900);
      tone(900, 0.12, 'triangle', 0.12, 1000, 0.06);
    },
    rateMid: () => {
      tone(360, 0.16, 'square', 0.1, 260);
    },
    rateGood: () => {
      tone(620, 0.1, 'triangle', 0.14, 820);
    },
    rateBest: () => {
      tone(740, 0.1, 'triangle', 0.16, 980);
      tone(980, 0.14, 'triangle', 0.14, 1240, 0.08);
    },
    rateGreat: () => {
      [660, 880, 1175].forEach((f, i) => tone(f, 0.14, 'triangle', 0.18, f, i * 0.07));
    },
    rateBrill: () => {
      [784, 988, 1318, 1760].forEach((f, i) => tone(f, 0.2, 'triangle', 0.2, f, i * 0.07));
      noise(0.3, 0.08, 'highpass', 3000, 8000, 0.1);
    },
    go: () => {
      tone(784, 0.35, 'sawtooth', 0.18, 1175);
      noise(0.25, 0.12, 'highpass', 2000, 6000);
    },
    crate: () => {
      noise(0.55, 0.3, 'lowpass', 500, 200);
      tone(120, 0.5, 'square', 0.1, 60);
    },
    reveal: () => {
      [660, 880, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, f, i * 0.09));
    },
    select: () => tone(520, 0.07, 'triangle', 0.18, 780),
    deny: () => tone(180, 0.15, 'square', 0.14, 120),
    win: () => {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.22, f, i * 0.13));
    },
    lose: () => {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'sawtooth', 0.16, f * 0.97, i * 0.22));
    },
  };
  const MIN = { swing: 60, hit: 45, shot: 80, pistol: 80, dash: 150, die: 60, tower: 80, spawn: 60 };
  function play(n, p) {
    if (muted || !ctx) return;
    const t = performance.now();
    if (last[n] && t - last[n] < (MIN[n] || 50)) return;
    last[n] = t;
    if (S[n] && playSample(S[n], p || 1)) return;
    if (defs[n]) defs[n](p || 1);
  }
  function setMuted(m) {
    muted = m;
    try {
      localStorage.setItem('cr_mute', m ? '1' : '0');
    } catch (e) {}
  }
  return {
    resume,
    play,
    setMuted,
    isMuted: () => muted,
    setVol: (v) => {
      if (master) master.gain.value = 0.4 * v;
    },
  };
})();
['pointerdown', 'touchstart', 'touchend', 'click'].forEach((ev) =>
  window.addEventListener(ev, () => SFX.resume(), { passive: true }),
);
const SHOUT_FILE = 'brilliant.mp3';
let _voices = [];
function loadVoices() {
  try {
    _voices = speechSynthesis.getVoices() || [];
  } catch (e) {}
}
try {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
} catch (e) {}
let _lastShout = 0;
function shoutBrilliant() {
  if (SFX.isMuted()) return;
  const t = Date.now();
  if (t - _lastShout < 1500) return;
  _lastShout = t;
  let done = false;
  const speak = () => {
    if (done) return;
    done = true;
    try {
      const u = new SpeechSynthesisUtterance('Brilliant!');
      u.lang = 'en-US';
      const en = _voices.filter((q) => /^en/i.test(q.lang));
      const male =
        en.find((q) => /google uk english male|david|mark|daniel|george|guy|james|ryan|alex|fred/i.test(q.name)) ||
        en.find((q) => !/female|zira|samantha|susan|hazel|aria|jenny/i.test(q.name)) ||
        en[0];
      if (male) u.voice = male;
      u.pitch = 0.5;
      u.rate = 1.08;
      u.volume = Math.min(1, 0.5 + SETTINGS.vol * 0.5);
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch (e) {}
  };
  try {
    const au = new Audio(SHOUT_FILE);
    au.volume = Math.min(1, 0.5 + SETTINGS.vol * 0.5);
    au.addEventListener('error', speak);
    const p = au.play();
    if (p && p.catch) p.catch(speak);
  } catch (e) {
    speak();
  }
}
export { SETTINGS, saveSettings, SFX, shoutBrilliant };
