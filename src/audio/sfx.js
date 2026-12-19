// Synthesized sound effects. Nothing is sampled.
import { PRESETS } from './synth.js';

export class SFX {
  constructor(synth) {
    this.s = synth;
    this.last = {};
    this.engine = null;
  }

  get ctx() { return this.s.ctx; }
  ok(name, gap = 0) {
    if (!this.ctx) return false;
    const now = performance.now();
    if (gap && this.last[name] && now - this.last[name] < gap * 1000) return false;
    this.last[name] = now;
    return true;
  }

  tone(f0, f1, dur, type = 'square', vol = 0.2, delay = 0, opts = {}) {
    const ctx = this.ctx; const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (opts.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (opts.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.lp; o.connect(f); node = f; }
    node.connect(g); g.connect(this.s.sfxBus);
    if (opts.rev) g.connect(this.s.sfxRev);
    o.start(t); o.stop(t + dur + 0.05);
  }

  noise(dur, type, freq, vol, delay = 0, opts = {}) {
    const ctx = this.ctx; const t = ctx.currentTime + delay;
    const n = this.s.noiseSrc(t, dur);
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = opts.q || 0.8;
    if (opts.sweep) f.frequency.exponentialRampToValueAtTime(opts.sweep, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(this.s.sfxBus);
    if (opts.rev) g.connect(this.s.sfxRev);
  }

  notes(list, preset = PRESETS.pluck, vel = 0.8) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + 0.02;
    for (const [midi, at, len] of list) this.s.voice(t0 + at, midi, len, vel, preset, this.s.sfxBus);
  }

  powerOn() { if (!this.ok('pw')) return; this.tone(60, 900, 0.5, 'sawtooth', 0.12, 0, { lp: 1800 }); this.noise(0.4, 'highpass', 3000, 0.08); }
  coin() { if (!this.ok('coin')) return; this.tone(988, 988, 0.08, 'square', 0.18); this.tone(1319, 1319, 0.4, 'square', 0.18, 0.08); }
  start() { if (!this.ok('start')) return; this.notes([[69, 0, 0.1], [73, 0.08, 0.1], [76, 0.16, 0.1], [81, 0.24, 0.4]]); }
  beep(high) { if (!this.ok('beep' + high, 0.05)) return; this.tone(high ? 1320 : 660, high ? 1320 : 660, high ? 0.5 : 0.14, 'square', 0.16); }
  select() { if (!this.ok('sel', 0.04)) return; this.tone(1200, 1500, 0.05, 'square', 0.12); }

  smash() {
    if (!this.ok('smash', 0.04)) return;
    this.noise(0.18, 'bandpass', 2600, 0.45, 0, { q: 1.2 });
    this.tone(700, 180, 0.12, 'triangle', 0.18);
    this.tone(2400, 2300, 0.15, 'sine', 0.06, 0.03);
    this.tone(3150, 3000, 0.2, 'sine', 0.05, 0.06);
  }
  knock() {
    if (!this.ok('knock', 0.05)) return;
    this.noise(0.14, 'lowpass', 1400, 0.4);
    this.tone(320, 110, 0.14, 'square', 0.14, 0, { lp: 1200 });
  }
  glass() {
    if (!this.ok('glass', 0.05)) return;
    this.noise(0.3, 'highpass', 5000, 0.25);
    for (let i = 0; i < 4; i++) this.tone(2800 + i * 600, 2600 + i * 500, 0.12, 'sine', 0.05, i * 0.03);
  }
  clang(vol = 1) {
    for (const [f, v] of [[523, 0.12], [1347, 0.08], [2113, 0.06], [3301, 0.03]]) this.tone(f, f * 0.98, 0.7, 'sine', v * vol, 0, { rev: true });
  }
  crash() {
    if (!this.ok('crash', 0.08)) return;
    this.noise(0.45, 'lowpass', 1100, 0.7, 0, { sweep: 200 });
    this.tone(130, 38, 0.38, 'sine', 0.9);
    this.clang(1);
  }
  bump() { if (!this.ok('bump', 0.12)) return; this.noise(0.12, 'lowpass', 800, 0.4); this.tone(110, 60, 0.12, 'sine', 0.5); }
  explosion(big = false) {
    if (!this.ok('boom' + big, 0.06)) return;
    const d = big ? 1.8 : 0.9;
    this.noise(d, 'lowpass', 2200, big ? 0.9 : 0.6, 0, { sweep: 90, rev: true });
    this.tone(90, 28, d * 0.7, 'sine', big ? 0.9 : 0.6);
    if (big) this.noise(0.6, 'bandpass', 900, 0.5, 0.25, { sweep: 120 });
  }
  scrape() { if (!this.ok('scrape', 0.07)) return; this.noise(0.09, 'bandpass', 3800, 0.16, 0, { q: 3 }); }
  skid() { if (!this.ok('skid', 0.5)) return; this.noise(0.45, 'bandpass', 1300, 0.18, 0, { q: 9, sweep: 900 }); }
  jump() { if (!this.ok('jump', 0.05)) return; this.tone(220, 520, 0.12, 'square', 0.1, 0, { lp: 2200 }); this.noise(0.08, 'lowpass', 900, 0.15); }
  hop() { if (!this.ok('hop', 0.05)) return; this.tone(200, 300, 0.08, 'square', 0.07, 0, { lp: 1500 }); }
  land(hard = false) {
    if (!this.ok('land', 0.08)) return;
    this.tone(hard ? 120 : 160, 50, hard ? 0.2 : 0.1, 'sine', hard ? 0.55 : 0.3);
    this.noise(hard ? 0.2 : 0.08, 'lowpass', hard ? 900 : 600, hard ? 0.4 : 0.18);
  }
  launch() {
    if (!this.ok('launch', 0.1)) return;
    this.noise(0.7, 'bandpass', 600, 0.5, 0, { sweep: 4000, q: 1.5 });
    this.tone(90, 600, 0.5, 'sawtooth', 0.16, 0, { lp: 2500 });
    this.tone(180, 1200, 0.4, 'square', 0.06, 0.05, { lp: 3000 });
  }
  nitro() { if (!this.ok('nitro', 0.1)) return; this.noise(0.5, 'bandpass', 1200, 0.35, 0, { sweep: 3200, q: 2 }); this.tone(110, 330, 0.35, 'sawtooth', 0.1, 0, { lp: 1600 }); }
  bend() {
    if (!this.ok('bend', 0.05)) return;
    this.tone(420, 160, 0.35, 'sawtooth', 0.12, 0, { lp: 1400 });
    this.tone(610, 240, 0.3, 'square', 0.05, 0.02, { lp: 2000 });
    this.noise(0.18, 'bandpass', 2000, 0.3, 0, { q: 2 });
    this.clang(0.45);
  }
  crane() {
    if (!this.ok('crane', 0.5)) return;
    for (let i = 0; i < 10; i++) this.tone(900, 900, 0.025, 'square', 0.05, i * 0.07);
    this.tone(140, 260, 0.8, 'sawtooth', 0.07, 0, { lp: 700 });
    this.notes([[72, 0.9, 0.1], [79, 1.0, 0.2]], undefined, 0.5);
  }
  fire() { if (!this.ok('fire', 0.04)) return; this.tone(900, 220, 0.09, 'square', 0.1); this.noise(0.05, 'highpass', 2500, 0.15); }
  hit() { if (!this.ok('hit', 0.03)) return; this.tone(1600, 700, 0.06, 'square', 0.1); this.noise(0.06, 'bandpass', 3000, 0.2); }
  whistle() { if (!this.ok('whistle', 0.3)) return; this.tone(2400, 700, 0.7, 'sine', 0.06); }
  thunder() { if (!this.ok('thunder', 1)) return; this.noise(2.2, 'lowpass', 700, 0.6, 0, { sweep: 80, rev: true }); this.noise(0.3, 'lowpass', 2500, 0.4); }
  flip() { if (!this.ok('flip', 0.2)) return; this.notes([[79, 0, 0.06], [84, 0.06, 0.06], [91, 0.12, 0.15]], PRESETS.bell, 0.7); }
  clean(chain = 1) {
    if (!this.ok('clean', 0.05)) return;
    const b = 76 + Math.min(chain, 10) * 2;
    this.notes([[b, 0, 0.06], [b + 7, 0.05, 0.12]], PRESETS.bell, 0.8);
  }
  meter() { if (!this.ok('meter', 0.03)) return; this.tone(1400, 1400, 0.03, 'square', 0.05); }
  lock() { if (!this.ok('lock', 0.05)) return; this.tone(660, 1320, 0.1, 'square', 0.14); }
  bounce() { if (!this.ok('bounce', 0.06)) return; this.tone(300, 900, 0.12, 'triangle', 0.25); this.noise(0.1, 'bandpass', 1500, 0.25); }
  fanfare() { this.notes([[67, 0, 0.12], [72, 0.12, 0.12], [76, 0.24, 0.12], [79, 0.36, 0.25], [76, 0.62, 0.1], [79, 0.72, 0.6]], PRESETS.brass, 1); }
  announce() { this.notes([[55, 0, 0.18], [62, 0.18, 0.18], [67, 0.36, 0.6]], PRESETS.brass, 1); }
  empty() { if (!this.ok('empty', 0.2)) return; this.tone(180, 140, 0.12, 'square', 0.1); }
  pickup() { if (!this.ok('pick', 0.05)) return; [880, 1109, 1319, 1760].forEach((f, i) => this.tone(f, f, 0.08, 'square', 0.12, i * 0.045)); }
  repair() { if (!this.ok('rep', 0.05)) return; [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, 0.09, 'triangle', 0.2, i * 0.05)); }
  checkpoint() {
    if (!this.ok('cp', 0.3)) return;
    this.notes([[84, 0, 0.12], [88, 0.1, 0.12], [91, 0.2, 0.12], [96, 0.3, 0.5]], PRESETS.pluck, 0.9);
  }
  wreckEnemy(chain = 1) {
    if (!this.ok('stopped', 0.05)) return;
    const b = 72 + Math.min(chain, 8) * 2;
    this.notes([[b, 0, 0.08], [b + 7, 0.07, 0.08], [b + 12, 0.14, 0.2]], PRESETS.pluck, 0.7);
  }
  horn() { if (!this.ok('horn', 0.6)) return; this.tone(196, 196, 0.6, 'sawtooth', 0.12, 0, { lp: 1400 }); this.tone(247, 247, 0.6, 'sawtooth', 0.12, 0, { lp: 1400 }); }
  siren() { if (!this.ok('siren', 2)) return; for (let i = 0; i < 4; i++) { this.tone(560, 920, 0.3, 'square', 0.1, i * 0.6, { lp: 2400 }); this.tone(920, 560, 0.3, 'square', 0.1, i * 0.6 + 0.3, { lp: 2400 }); } }
  alarm() { if (!this.ok('alarm', 0.9)) return; this.tone(1800, 1800, 0.07, 'square', 0.08); this.tone(1800, 1800, 0.07, 'square', 0.08, 0.12); }
  tally() { if (!this.ok('tally', 0.03)) return; this.tone(1760, 1760, 0.04, 'square', 0.1); }
  extraLife() { if (!this.ok('1up')) return; this.notes([[76, 0, 0.1], [79, 0.1, 0.1], [88, 0.2, 0.1], [84, 0.3, 0.1], [86, 0.4, 0.1], [91, 0.5, 0.4]]); }
  stageClear() { this.notes([[72, 0, 0.15], [76, 0.15, 0.15], [79, 0.3, 0.15], [84, 0.45, 0.3], [83, 0.75, 0.15], [84, 0.9, 0.7]], PRESETS.brass, 1); }
  gameOver() { this.notes([[69, 0, 0.35], [68, 0.4, 0.35], [67, 0.8, 0.35], [66, 1.2, 1.2]], PRESETS.brass, 1); }
  highScore() { this.notes([[72, 0, 0.12], [76, 0.12, 0.12], [79, 0.24, 0.12], [84, 0.36, 0.12], [88, 0.48, 0.12], [91, 0.6, 0.12], [96, 0.72, 0.6]]); }

  // Continuous engine drone, pitch tied to speed.
  engineUpdate(active, speedFrac, boosting) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (!this.engine) {
      const o1 = ctx.createOscillator(); o1.type = 'sawtooth';
      const o2 = ctx.createOscillator(); o2.type = 'square';
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 4;
      const g = ctx.createGain(); g.gain.value = 0;
      const ng = ctx.createGain(); ng.gain.value = 0;
      const nsrc = ctx.createBufferSource(); nsrc.buffer = this.s.noise; nsrc.loop = true;
      const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 2500;
      nsrc.connect(nf); nf.connect(ng); ng.connect(this.s.sfxBus);
      o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(this.s.sfxBus);
      o1.start(); o2.start(); nsrc.start();
      this.engine = { o1, o2, lp, g, ng };
    }
    const e = this.engine, t = ctx.currentTime;
    const f = 34 + speedFrac * 70 + (boosting ? 18 : 0);
    e.o1.frequency.setTargetAtTime(f, t, 0.05);
    e.o2.frequency.setTargetAtTime(f * 1.007 * 2, t, 0.05);
    e.lp.frequency.setTargetAtTime(300 + speedFrac * 900 + (boosting ? 600 : 0), t, 0.05);
    e.g.gain.setTargetAtTime(active ? 0.06 : 0, t, 0.08);
    e.ng.gain.setTargetAtTime(active && boosting ? 0.05 : 0, t, 0.08);
  }
}

// Helicopter rotor chop, volume tied to the nearest helicopter.
SFX.prototype.rotorUpdate = function (vol) {
  const ctx = this.ctx;
  if (!ctx) return;
  if (!this.rotor) {
    const n = ctx.createBufferSource(); n.buffer = this.s.noise; n.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
    const am = ctx.createGain(); am.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 13;
    const lg = ctx.createGain(); lg.gain.value = 0.5;
    const g = ctx.createGain(); g.gain.value = 0;
    lfo.connect(lg); lg.connect(am.gain);
    n.connect(f); f.connect(am); am.connect(g); g.connect(this.s.sfxBus);
    n.start(); lfo.start();
    this.rotor = { g };
  }
  this.rotor.g.gain.setTargetAtTime(Math.min(0.5, vol), ctx.currentTime, 0.1);
};

// A drop-in that ignores all calls (for the attract-mode demo).
export const SILENT = new Proxy({}, { get: () => () => {} });
