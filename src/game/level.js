// Course generator: lays out bollards, potholes, ramps and pickups ahead of the player.
// Difficulty L runs 0..5 across the five zones (+5 per lap); zone 1 starts very gentle.
import { RNG, clamp } from '../core/util.js';
import { SECTIONS } from './zones.js';

export const BOLLARD_DIMS = {
  deco: { w: 10, h: 26 },
  steel: { w: 8, h: 22 },
  crash: { w: 12, h: 28 },
  retract: { w: 12, h: 28 },
  crate: { w: 14, h: 14 },
};

export function makeBollard(kind, x, extra = {}) {
  const d = BOLLARD_DIMS[kind];
  return { kind, x, w: d.w, h: d.h, fullH: d.h, state: 'up', alt: 0, rating: 1, passed: false, hitT: 0, ...extra };
}

export class Level {
  constructor(game, seed) {
    this.g = game;
    this.rng = new RNG(seed);
    this.nextX = game.player.x + 520;
    this.since = { pickup: 0, boost: 0 };
    this.bossMode = null;
    this.quiet = false;
  }

  get L() {
    const g = this.g;
    const s = clamp((this.nextX - g.zoneStart) / g.sectionLen, 0, SECTIONS - 0.01);
    return g.zone + s / SECTIONS + 5 * (g.lap - 1);
  }

  sectionAt(x) { return Math.floor((x - this.g.zoneStart) / this.g.sectionLen); }

  generate(untilX) {
    const g = this.g;
    while (this.nextX < untilX) {
      if (this.quiet) { this.nextX = untilX; break; }
      if (!this.bossMode && this.nextX > g.zoneEnd - 200) { this.nextX = untilX; break; }
      // leave the checkpoint signs a little breathing room
      const sx = (this.nextX - g.zoneStart) % g.sectionLen;
      if (!this.bossMode && sx < 90) { this.nextX += 90 - sx; continue; }
      const used = this.bossMode ? this.bossPattern() : this.pattern();
      this.nextX += used;
    }
  }

  gap(after = 'single') {
    const L = this.L;
    const base = Math.max(175, 430 - L * 48) * this.rng.float(0.85, 1.25);
    return after === 'crash' ? Math.max(base, 230) : base;
  }

  add(kind, x, extra) { const b = makeBollard(kind, x, extra); this.g.bollards.push(b); return b; }
  pickup(kind, x, alt) { this.g.pickups.push({ kind, x, alt, t: this.rng.float(0, 6), taken: false }); }
  rating() { const L = this.L; return clamp(1 + Math.floor(this.rng.float(0, Math.min(3, 1 + L / 1.4))), 1, 3); }

  /** One pattern starting at nextX; returns how far to advance. */
  pattern() {
    const r = this.rng, L = this.L, x = this.nextX, g = this.g;
    const sec = this.sectionAt(x);
    const z0 = g.zone === 0 && g.lap === 1;
    // zone 1 teaches one idea per section
    let table;
    if (z0 && sec === 0) table = [['deco', 4], ['decoArc', 1.2]];
    else if (z0 && sec === 1) table = [['deco', 2], ['steel', 3], ['decoArc', 1], ['decoCluster', 0.8]];
    else if (z0 && sec === 2) table = [['deco', 1.2], ['steel', 1.5], ['crash', 3], ['crater', 1.2], ['decoArc', 0.6]];
    else {
      table = [
        ['deco', Math.max(0.6, 2.2 - L * 0.3)], ['steel', 1.6], ['crash', 2 + L * 0.35], ['crater', 1],
        ['decoCluster', 0.8], ['decoArc', 0.7], ['pair', L >= 0.6 ? 1 + L * 0.3 : 0],
        ['row2', L >= 0.75 ? 0.6 + L * 0.25 : 0], ['rampRow', L >= 0.8 ? 0.7 : 0],
        ['retract', L >= 0.9 ? 0.6 + L * 0.2 : 0], ['craterCombo', L >= 1.2 ? 0.8 : 0],
        ['row3', L >= 1.6 ? 0.5 + L * 0.1 : 0],
      ];
    }
    const kind = r.weighted(table);
    this.since.pickup++; this.since.boost++;
    let adv = 0;
    switch (kind) {
      case 'deco': this.add('deco', x); adv = this.gap(); break;
      case 'steel': this.add('steel', x); adv = this.gap(); break;
      case 'crash': this.add('crash', x, { rating: this.rating() }); adv = this.gap('crash'); break;
      case 'crater': g.addCrater(x, r.int(0, L > 1.5 ? 2 : 1)); adv = this.gap(); break;
      case 'decoCluster': { const n = r.int(3, 4); for (let i = 0; i < n; i++) this.add('deco', x + i * 24); adv = (n - 1) * 24 + this.gap(); break; }
      case 'decoArc': {
        const k = r.chance(0.5) ? 'deco' : 'steel';
        this.add(k, x);
        for (let i = 0; i < 5; i++) this.pickup('star', x - 48 + i * 24, 18 + Math.sin((i / 4) * Math.PI) * 34);
        adv = this.gap(); break;
      }
      case 'pair': {
        const d = r.int(120, 170);
        this.add(r.chance(0.6) ? 'crash' : 'steel', x, { rating: this.rating() });
        this.add(r.chance(0.5) ? 'crash' : 'deco', x + d, { rating: this.rating() });
        adv = d + this.gap('crash'); break;
      }
      case 'row2': {
        if (this.since.boost > 2) { this.pickup('boost', x - 170, 30); this.since.boost = 0; }
        const k = r.chance(0.6) ? 'crash' : 'steel';
        this.add(k, x, { rating: this.rating() }); this.add(k, x + 34, { rating: this.rating() });
        adv = 34 + this.gap('crash'); break;
      }
      case 'rampRow': {
        g.addRamp(x);
        const n = L > 2 ? 3 : 2;
        for (let i = 0; i < n; i++) this.add('crash', x + 120 + i * 34, { rating: this.rating() });
        adv = 120 + n * 34 + this.gap('crash'); break;
      }
      case 'retract': {
        const n = L > 2.4 && r.chance(0.5) ? 2 : 1;
        for (let i = 0; i < n; i++) this.add('retract', x + i * 160, { rating: 2, period: r.float(2.4, 3.2), phase: r.float(0, 3), up: 1 });
        adv = (n - 1) * 160 + this.gap('crash'); break;
      }
      case 'craterCombo': {
        g.addCrater(x, 1);
        this.add(r.chance(0.5) ? 'crash' : 'steel', x + r.int(110, 140), { rating: this.rating() });
        adv = 140 + this.gap('crash'); break;
      }
      case 'row3': {
        this.pickup('boost', x - 200, 26); this.since.boost = 0;
        for (let i = 0; i < 3; i++) this.add('crash', x + i * 32, { rating: 3, tag: i === 0 ? 'row3' : undefined });
        adv = 64 + this.gap('crash') + 40; break;
      }
    }
    // sprinkle supplies
    if (this.since.pickup > 4 && r.chance(0.5)) {
      const px = x + adv * 0.5;
      const want = g.player.armor < g.player.maxArmor * 0.55 && r.chance(0.6) ? 'wrench' : r.chance(0.55) ? 'boost' : 'star';
      this.pickup(want, px, r.chance(0.5) ? 30 : 6);
      this.since.pickup = 0;
      if (want === 'boost') this.since.boost = 0;
    }
    return adv;
  }

  /** Arena layouts while a boss is on screen. */
  bossPattern() {
    const r = this.rng, x = this.nextX, g = this.g;
    switch (this.bossMode) {
      case 'juggernaut':
        if (r.chance(0.55)) this.add('crash', x, { rating: this.rating() });
        else this.add(r.chance(0.5) ? 'deco' : 'steel', x);
        if (r.chance(0.3)) this.pickup(g.player.armor < g.player.maxArmor * 0.5 ? 'wrench' : 'boost', x + 150, 30);
        return r.int(340, 470);
      case 'skyhook':
        if (r.chance(0.5)) this.add(r.chance(0.5) ? 'deco' : 'steel', x);
        if (r.chance(0.35)) this.pickup(g.player.armor < g.player.maxArmor * 0.5 ? 'wrench' : r.chance(0.5) ? 'boost' : 'star', x + 100, 30);
        return r.int(420, 560);
      default: // ripper throws its own obstacles
        if (r.chance(0.4)) this.pickup(g.player.armor < g.player.maxArmor * 0.5 ? 'wrench' : 'boost', x, 30);
        return r.int(500, 650);
    }
  }
}
