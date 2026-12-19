// Shared constants and small helpers.

export const W = 400;          // internal screen width (16:9, early-90s arcade scale)
export const H = 225;          // internal screen height
export const STEP = 1 / 60;    // fixed simulation step
export const GROUND = 196;     // screen y of the road surface the vehicle drives on
export const PLAYER_X = 92;    // default screen x of the player vehicle's centre
export const GRAVITY = 1050;   // px/s^2

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const approach = (v, t, s) => (v < t ? Math.min(v + s, t) : Math.max(v - s, t));
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const TAU = Math.PI * 2;

export function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class RNG {
  constructor(seed = 1) { this.next = mulberry32(seed); }
  float(a = 0, b = 1) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.float(a, b + 1)); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  chance(p) { return this.next() < p; }
  // items: array of [value, weight]
  weighted(items) {
    let total = 0;
    for (const it of items) total += it[it.length - 1];
    let r = this.next() * total;
    for (const it of items) { r -= it[it.length - 1]; if (r <= 0) return it[0]; }
    return items[items.length - 1][0];
  }
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return c;
}

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function shade(hex, f) {
  const [r, g, b] = hexToRgb(hex);
  const m = (v) => Math.round(clamp(f >= 0 ? v + (255 - v) * f : v * (1 + f), 0, 255));
  return '#' + [m(r), m(g), m(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

// Cached radial glow sprites, drawn with 'lighter' compositing.
const glowCache = new Map();
export function glowSprite(color, r) {
  r = Math.max(2, Math.round(r));
  const key = color + '|' + r;
  let c = glowCache.get(key);
  if (c) return c;
  c = makeCanvas(r * 2, r * 2);
  const x = c.getContext('2d');
  const [R, G, B] = hexToRgb(color);
  const g = x.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, `rgba(${R},${G},${B},0.9)`);
  g.addColorStop(0.3, `rgba(${R},${G},${B},0.4)`);
  g.addColorStop(1, `rgba(${R},${G},${B},0)`);
  x.fillStyle = g;
  x.fillRect(0, 0, r * 2, r * 2);
  glowCache.set(key, c);
  return c;
}
