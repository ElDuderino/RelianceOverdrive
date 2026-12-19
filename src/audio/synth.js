// Real-time subtractive + 2-operator FM synthesizer and drum machine on the Web Audio API.
// The FM voices give the early-90s arcade-board flavour (brass stabs, slap bass, bells).

export const PRESETS = {
  bass: {
    oscs: [{ type: 'sawtooth', g: 0.6 }, { type: 'square', g: 0.3, detune: -8 }, { type: 'sine', g: 0.55, oct: -1 }],
    a: 0.004, d: 0.16, s: 0.55, r: 0.06, cutoff: 240, fenv: 1500, fd: 0.16, q: 7, gain: 0.5,
  },
  lead: {
    oscs: [{ type: 'sawtooth', g: 0.45, detune: -9 }, { type: 'sawtooth', g: 0.45, detune: 9 }, { type: 'square', g: 0.22, oct: -1 }],
    a: 0.012, d: 0.25, s: 0.72, r: 0.22, cutoff: 1500, fenv: 2600, fd: 0.3, q: 3, gain: 0.28,
    vib: { rate: 5.6, depth: 14, delay: 0.16 },
  },
  arp: {
    oscs: [{ type: 'square', g: 0.45 }, { type: 'sawtooth', g: 0.25, detune: 6 }],
    a: 0.002, d: 0.09, s: 0.12, r: 0.07, cutoff: 1700, fenv: 2800, fd: 0.07, q: 6, gain: 0.2,
  },
  pad: {
    oscs: [{ type: 'sawtooth', g: 0.3, detune: -13 }, { type: 'sawtooth', g: 0.3, detune: 13 }, { type: 'triangle', g: 0.4, oct: -1 }],
    a: 0.55, d: 0.9, s: 0.75, r: 0.9, cutoff: 850, fenv: 600, fd: 1.4, q: 1, gain: 0.14,
  },
  // ---- FM voices: carrier sine modulated by a sine at ratio*f, index envelope in multiples of f
  brass: { fm: { ratio: 1, index: 3.2, sus: 1.6, idecay: 0.25, wave: 'sine' }, a: 0.03, d: 0.3, s: 0.75, r: 0.12, gain: 0.26, vib: { rate: 5.5, depth: 12, delay: 0.2 } },
  slap: { fm: { ratio: 1, index: 7, sus: 0.8, idecay: 0.07, wave: 'sine' }, a: 0.002, d: 0.22, s: 0.45, r: 0.05, gain: 0.55, sub: 0.5 },
  bell: { fm: { ratio: 3.5, index: 4, sus: 0.3, idecay: 0.5, wave: 'sine' }, a: 0.002, d: 0.6, s: 0.15, r: 0.4, gain: 0.2 },
  epiano: { fm: { ratio: 1, index: 1.8, sus: 0.4, idecay: 0.4, wave: 'sine', ratio2: 14, index2: 0.6 }, a: 0.003, d: 0.5, s: 0.3, r: 0.25, gain: 0.22 },
  fmlead: { fm: { ratio: 2, index: 2.2, sus: 1.4, idecay: 0.2, wave: 'triangle' }, a: 0.01, d: 0.2, s: 0.8, r: 0.15, gain: 0.26, vib: { rate: 6, depth: 18, delay: 0.14 } },
  pluck: {
    oscs: [{ type: 'square', g: 0.5 }, { type: 'triangle', g: 0.4, oct: 1 }],
    a: 0.002, d: 0.18, s: 0.0, r: 0.08, cutoff: 2400, fenv: 3000, fd: 0.12, q: 2, gain: 0.3,
  },
};

const LAYERS = {
  drums: { level: 0.9, rev: 0.16, del: 0.0 },
  bass: { level: 0.85, rev: 0.02, del: 0.0 },
  pad: { level: 0.8, rev: 0.6, del: 0.1 },
  arp: { level: 0.75, rev: 0.25, del: 0.35 },
  lead: { level: 0.9, rev: 0.35, del: 0.3 },
};

export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class Synth {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.layers = {};
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;

    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14;
    this.comp.ratio.value = 4;
    this.comp.attack.value = 0.003;
    this.comp.release.value = 0.25;
    this.comp.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.85;
    this.master.connect(this.comp);

    this.musicFilter = ctx.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.value = 20000;
    this.musicFilter.connect(this.master);

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.5;
    this.musicBus.connect(this.musicFilter);

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.7;
    this.sfxBus.connect(this.master);

    // noise buffer
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // reverb
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.impulse(2.6, 3);
    const revOut = ctx.createGain();
    revOut.gain.value = 0.8;
    this.reverb.connect(revOut);
    revOut.connect(this.musicFilter);

    // ping delay
    this.delay = ctx.createDelay(2);
    this.delay.delayTime.value = 0.36;
    const fb = ctx.createGain(); fb.gain.value = 0.36;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2600;
    this.delay.connect(dlp); dlp.connect(fb); fb.connect(this.delay);
    const delOut = ctx.createGain(); delOut.gain.value = 0.55;
    dlp.connect(delOut); delOut.connect(this.musicFilter);

    for (const [name, cfg] of Object.entries(LAYERS)) {
      const g = ctx.createGain(); g.gain.value = cfg.level; g.connect(this.musicBus);
      const rs = ctx.createGain(); rs.gain.value = cfg.rev; g.connect(rs); rs.connect(this.reverb);
      const ds = ctx.createGain(); ds.gain.value = cfg.del; g.connect(ds); ds.connect(this.delay);
      this.layers[name] = { g, base: cfg.level };
    }
    // sfx reverb send
    this.sfxRev = ctx.createGain(); this.sfxRev.gain.value = 0.25;
    this.sfxRev.connect(this.reverb);
  }

  impulse(seconds, decay) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
  get now() { return this.ctx ? this.ctx.currentTime : 0; }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.05);
  }

  voice(t, midi, dur, vel, p, dest, opts = {}) {
    const ctx = this.ctx;
    if (!ctx) return;
    const f = mtof(midi);
    const end = t + Math.max(dur, p.a + 0.01);
    const stopT = end + p.r * 3 + 0.05;
    const out = ctx.createGain();
    const peak = p.gain * vel;
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(peak, t + p.a);
    out.gain.setTargetAtTime(Math.max(0.0001, peak * p.s), t + p.a, p.d / 3);
    out.gain.setTargetAtTime(0.0001, end, p.r / 3);

    if (p.fm) { this.fmVoice(t, f, end, stopT, dur, out, p, opts); out.connect(dest); return; }

    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = p.q;
    const co = p.cutoff * (opts.cutMul || 1);
    flt.frequency.setValueAtTime(Math.min(18000, co + p.fenv), t);
    flt.frequency.setTargetAtTime(co, t + 0.004, p.fd / 3);
    flt.connect(out);
    out.connect(dest);

    let lfoGain = null;
    if (p.vib && dur > 0.25) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = p.vib.rate;
      lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(0, t);
      lfoGain.gain.linearRampToValueAtTime(p.vib.depth, t + p.vib.delay + 0.2);
      lfo.connect(lfoGain);
      lfo.start(t); lfo.stop(stopT);
    }
    for (const o of p.oscs) {
      const osc = ctx.createOscillator();
      osc.type = o.type;
      osc.frequency.value = f * Math.pow(2, o.oct || 0);
      osc.detune.value = (o.detune || 0) + (opts.detune || 0);
      if (opts.glideFrom) {
        osc.frequency.setValueAtTime(mtof(opts.glideFrom) * Math.pow(2, o.oct || 0), t);
        osc.frequency.exponentialRampToValueAtTime(f * Math.pow(2, o.oct || 0), t + 0.06);
      }
      if (lfoGain) lfoGain.connect(osc.detune);
      const og = ctx.createGain(); og.gain.value = o.g;
      osc.connect(og); og.connect(flt);
      osc.start(t); osc.stop(stopT);
    }
  }

  fmVoice(t, f, end, stopT, dur, out, p, opts) {
    const ctx = this.ctx;
    const fm = p.fm;
    if (opts.detune) f *= Math.pow(2, opts.detune / 1200);
    const car = ctx.createOscillator();
    car.type = fm.wave || 'sine';
    car.frequency.value = f;
    const mod = ctx.createOscillator();
    mod.frequency.value = f * fm.ratio;
    const mg = ctx.createGain();
    const peak = f * fm.index * (opts.bright || 1);
    mg.gain.setValueAtTime(peak, t);
    mg.gain.setTargetAtTime(f * fm.sus, t + 0.005, fm.idecay / 3);
    mod.connect(mg); mg.connect(car.frequency);
    if (fm.ratio2) {
      const m2 = ctx.createOscillator(); m2.frequency.value = f * fm.ratio2;
      const g2 = ctx.createGain(); g2.gain.setValueAtTime(f * fm.index2, t); g2.gain.setTargetAtTime(0, t + 0.01, 0.05);
      m2.connect(g2); g2.connect(car.frequency); m2.start(t); m2.stop(stopT);
    }
    if (p.vib && dur > 0.25) {
      const lfo = ctx.createOscillator(); lfo.frequency.value = p.vib.rate;
      const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(p.vib.depth, t + p.vib.delay + 0.2);
      lfo.connect(lg); lg.connect(car.detune); lfo.start(t); lfo.stop(stopT);
    }
    car.connect(out);
    if (p.sub) {
      const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = f / 2;
      const sg = ctx.createGain(); sg.gain.value = p.sub; sub.connect(sg); sg.connect(out);
      sub.start(t); sub.stop(stopT);
    }
    car.start(t); mod.start(t); car.stop(stopT); mod.stop(stopT);
  }

  noiseSrc(t, dur) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.start(t, Math.random() * 1.5, dur + 0.05);
    return src;
  }

  kick(t, v, dest) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + 0.45);
    const n = this.noiseSrc(t, 0.02);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(v * 0.25, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
    n.connect(hp); hp.connect(ng); ng.connect(dest);
  }

  snare(t, v, dest) {
    const ctx = this.ctx;
    const n = this.noiseSrc(t, 0.3);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.setValueAtTime(v * 0.85, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    n.connect(bp); bp.connect(g); g.connect(dest);
    const o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    const og = ctx.createGain(); og.gain.setValueAtTime(v * 0.55, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(og); og.connect(dest); o.start(t); o.stop(t + 0.14);
  }

  hat(t, v, dest, open = false) {
    const ctx = this.ctx;
    const len = open ? 0.24 : 0.045;
    const n = this.noiseSrc(t, len);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7200;
    const g = ctx.createGain(); g.gain.setValueAtTime(v * 0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    n.connect(hp); hp.connect(g); g.connect(dest);
  }

  cymbal(t, v, dest) {
    const ctx = this.ctx;
    const n = this.noiseSrc(t, 1.6);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4200;
    const g = ctx.createGain(); g.gain.setValueAtTime(v * 0.28, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
    n.connect(hp); hp.connect(g); g.connect(dest);
  }

  tom(t, v, dest, f0 = 180) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.5, t + 0.25);
    const g = ctx.createGain(); g.gain.setValueAtTime(v * 0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.32);
  }
}
