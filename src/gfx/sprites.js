// Every sprite in the game, drawn in code and snapped to outlined pixel art at load time.
import { sprite, kit, pixelize } from './art.js';
import { makeCanvas, shade } from '../core/util.js';
import { BRAND } from '../core/brand.js';
import { VEHICLES } from '../game/vehicles.js';

export const SPR = {};

const GLASS = '#1b2552';
const GLASS_HI = '#8fd0ff';
const CHROME = '#9aa0aa';
const CHROME_HI = '#dfe4ea';
const TYRE = '#18141f';
const GUN = '#5a5f6e';
const GUN_HI = '#8a90a0';
const RED = '#ff3048';
const HEAD = '#fff6b0';
const SYN = { base: '#2f2b40', light: '#4c4566', dark: '#18141f', crimson: '#c8102e', eye: '#ff1744' };

// ------------------------------------------------------------------ vehicles
const BODIES = {
  hatch(k, v) {
    const { color: b, light: l, dark: d, accent: a } = v;
    k.R(12, 2, 8, 3, GUN); k.P([[17, 3], [19, 3], [23, 0], [21, 0]], GUN_HI);
    k.P([[2, 13], [44, 13], [47, 16], [47, 21], [2, 21], [1, 18]], b);
    k.P([[4, 13], [8, 5], [29, 5], [37, 13]], b);
    k.P([[9, 6.5], [28, 6.5], [34, 12.5], [6.5, 12.5]], GLASS);
    k.P([[21, 6.5], [25, 6.5], [20, 12.5], [16, 12.5]], GLASS_HI);
    k.R(17, 6, 2, 7, b);
    k.R(9, 5, 19, 1, l); k.R(36, 13, 9, 1, l); k.R(3, 13, 14, 1, l);
    k.R(3, 16, 43, 1, a);
    k.R(2, 19, 45, 2, d);
    k.R(19, 13, 1, 6, d); k.R(22, 15, 2, 1, d);
    k.R(45, 14, 2, 2, HEAD); k.R(1, 14, 2, 2, RED);
    k.R(43, 19, 5, 2, CHROME); k.R(0, 19, 4, 2, CHROME);
    k.cut(12, 21, 6.5); k.cut(37, 21, 6.5);
  },
  ridgeback(k, v) {
    const { color: b, light: l, dark: d, accent: a } = v;
    k.R(17, 1, 7, 2, GUN); k.P([[21, 2], [23, 2], [26, 0], [24, 0]], GUN_HI);
    k.P([[3, 15], [51, 15], [53, 17], [53, 25], [3, 25]], b);
    k.P([[6, 15], [7, 5], [33, 5], [38, 15]], b);
    k.P([[9, 7], [20, 7], [20, 14], [9, 14]], GLASS);
    k.P([[22, 7], [32, 7], [35.5, 14], [22, 14]], GLASS);
    k.R(12, 7, 2, 7, GLASS_HI); k.R(25, 7, 2, 7, GLASS_HI);
    k.R(6, 3, 29, 2, '#2a2a30'); k.R(10, 1, 4, 2, '#ffd23a'); k.R(28, 1, 4, 2, '#ffd23a');
    k.R(36, 6, 2, 10, '#2a2a30');
    k.R(8, 5, 24, 1, l); k.R(4, 15, 46, 1, l);
    k.R(4, 19, 47, 2, a);
    k.R(3, 23, 50, 2, d);
    k.R(21, 15, 1, 8, d);
    k.R(51, 16, 3, 10, CHROME); k.R(51, 16, 3, 1, CHROME_HI); k.R(50, 17, 2, 2, HEAD);
    k.R(2, 16, 2, 3, RED);
    k.C(3, 19, 5, TYRE); k.C(3, 19, 2.5, '#6a6f7a');
    k.cut(13, 26, 8.5); k.cut(41, 26, 8.5);
  },
  gt(k, v) {
    const { color: b, light: l, dark: d } = v;
    k.R(23, 1, 6, 3, GUN); k.P([[26, 2], [28, 2], [30, 0], [28, 0]], GUN_HI);
    k.P([[1, 10], [14, 8], [21, 4], [33, 4], [41, 8], [53, 11], [53, 15], [50, 17], [2, 17], [1, 14]], b);
    k.P([[22, 5], [32, 5], [38, 8.5], [18, 8.5]], GLASS);
    k.P([[27, 5], [30, 5], [28, 8.5], [25, 8.5]], GLASS_HI);
    k.R(0, 5, 8, 2, d); k.R(3, 7, 1, 3, d);
    k.P([[30, 11], [38, 11], [36, 14], [31, 14]], '#1a1220');
    k.P([[41, 8], [53, 11], [53, 12], [41, 9]], l); k.R(14, 8, 8, 1, l);
    k.R(2, 12, 26, 1, '#ffffff'); k.R(39, 12, 13, 1, '#ffffff');
    k.R(2, 15, 49, 2, d);
    k.R(48, 10, 5, 1, HEAD); k.R(1, 10, 2, 2, RED);
    k.cut(12, 17, 6.5); k.cut(41, 17, 6.5);
  },
  moto(k, v) {
    const { color: b, light: l, dark: d } = v;
    const SUIT = '#0047BA', SUIT_HI = '#3a7bff';
    // backpack cannon
    k.R(7, 6, 6, 5, GUN); k.P([[11, 6], [13, 6], [16, 1], [14, 1]], GUN_HI);
    // frame, swingarm, engine, exhaust
    k.L(7, 24, 16, 19, '#4a4a56', 2.5);
    k.R(13, 16, 9, 6, '#3a3a44'); k.R(14, 16, 7, 1, '#6a6a78'); k.R(15, 18, 2, 3, CHROME);
    k.P([[3, 14], [13, 16], [13, 18], [3, 16]], CHROME); k.R(3, 14, 3, 2, '#2a2a30');
    // seat + tank/fairing
    k.P([[8, 12], [19, 12], [19, 14], [9, 15]], '#1a1a22');
    k.P([[17, 11], [27, 8], [32, 11], [29, 16], [18, 16]], b);
    k.P([[19, 11], [27, 9], [29, 10], [20, 12]], l);
    k.R(19, 15, 9, 1, d);
    k.P([[27, 8], [30, 4], [32, 6], [31, 10]], GLASS_HI);
    // forks + bars + headlight
    k.L(29.5, 11, 30, 24, CHROME_HI, 2);
    k.R(31, 11, 2, 2, HEAD);
    // rider leaning into the bars
    k.P([[12, 12], [17, 11], [21, 17], [19, 18], [15, 14]], SUIT);
    k.R(19, 17, 4, 2, '#1a1a22');
    k.P([[10, 7], [15, 4], [23, 7], [21, 10], [12, 12]], SUIT);
    k.P([[13, 7], [16, 5], [20, 7], [15, 9]], SUIT_HI);
    k.L(20, 7, 28, 9, SUIT, 2.2);
    k.C(23, 4, 3.6, '#ffffff'); k.R(23, 2, 4, 3, GLASS); k.R(19, 4, 5, 1, '#E0592A');
  },
};

function wheel(r, frame, rim = '#b9bfca') {
  return sprite(r * 2, r * 2, (k) => {
    k.C(r, r, r, TYRE);
    k.C(r, r, r * 0.62, rim);
    k.C(r, r, r * 0.45, shade(rim, -0.35));
    const a0 = (frame / 4) * (Math.PI * 2 / 3);
    for (let i = 0; i < 3; i++) {
      const a = a0 + (i * Math.PI * 2) / 3;
      k.L(r, r, r + Math.cos(a) * r * 0.6, r + Math.sin(a) * r * 0.6, rim, 1.4);
    }
    k.C(r, r, Math.max(1, r * 0.2), GUN);
  });
}

// ------------------------------------------------------------------ bollards
const IRON = { base: '#2b4153', light: '#5d7f96', dark: '#16222c' };
const VERM = { base: BRAND.vermilion, light: BRAND.vermilionLight, dark: '#93300d' };
const YEL = { base: BRAND.mustardBright, light: BRAND.mustardLight, dark: BRAND.mustard };

function crashBollard(bands, led = false) {
  return sprite(12, 28, (k) => {
    k.cyl(0, 2, 12, 26, VERM.base, VERM.light, VERM.dark);
    k.R(0, 0, 12, 3, BRAND.castIron); k.R(2, 0, 4, 1, '#4c6a80');
    for (let i = 0; i < bands; i++) { k.R(0, 7 + i * 4, 12, 2, BRAND.castIron); k.R(3, 7 + i * 4, 2, 1, '#4c6a80'); }
    k.R(0, 20, 12, 2, '#ffffff'); k.R(9, 20, 3, 2, '#c8ccd2');
    k.R(4, 24, 4, 2, '#d0d4da');
    if (led) k.R(4, 0, 4, 1, '#ffd23a');
  });
}

// ------------------------------------------------------------------ build
export function buildSprites() {
  // vehicles + wheels
  SPR.vehicle = {};
  SPR.wheel = {};
  for (const v of VEHICLES) {
    SPR.vehicle[v.id] = sprite(v.w, v.h, (k) => BODIES[v.id](k, v));
    for (const [, , r] of v.wheels) {
      if (!SPR.wheel[r]) SPR.wheel[r] = [0, 1, 2, 3].map((f) => wheel(r, f));
    }
  }

  // bollards
  SPR.deco = sprite(10, 26, (k) => {
    k.P([[0, 26], [10, 26], [9, 22], [1, 22]], IRON.base); k.R(1, 22, 3, 4, IRON.light);
    k.R(1, 20, 8, 2, IRON.light);
    k.cyl(2, 9, 6, 11, IRON.base, IRON.light, IRON.dark);
    k.R(1, 13, 8, 1, BRAND.mustardMid);
    k.R(1, 7, 8, 2, IRON.base); k.R(2, 7, 3, 1, IRON.light);
    k.C(5, 4, 3.5, IRON.base); k.R(3, 2, 2, 2, IRON.light);
    k.R(4, 0, 2, 1, BRAND.mustardMid);
  });
  SPR.decoStub = sprite(10, 12, (k) => {
    k.P([[0, 12], [10, 12], [9, 8], [1, 8]], IRON.base); k.R(1, 6, 8, 2, IRON.light);
    k.P([[2, 6], [8, 6], [8, 1], [6, 3], [4, 0], [2, 2]], IRON.dark);
  });
  SPR.steel = sprite(8, 22, (k) => {
    k.cyl(0, 3, 8, 19, YEL.base, YEL.light, YEL.dark);
    k.E(4, 3.5, 4, 3, YEL.base); k.R(2, 1, 2, 2, YEL.light);
    k.R(0, 8, 8, 2, '#ffffff'); k.R(0, 13, 8, 2, '#ffffff');
    k.R(6, 8, 2, 2, '#c8ccd2'); k.R(6, 13, 2, 2, '#c8ccd2');
  });
  SPR.steelBent = sprite(22, 12, (k) => {
    k.cyl(0, 5, 8, 7, YEL.base, YEL.light, YEL.dark);
    k.P([[0, 6], [6, 4], [21, 2], [22, 7], [8, 11], [1, 10]], YEL.base);
    k.P([[6, 4], [21, 2], [21, 4], [7, 6]], YEL.light);
    k.P([[11, 4], [14, 3], [15, 8], [12, 9]], '#ffffff');
  });
  SPR.crash = [1, 2, 3].map((b) => crashBollard(b));
  SPR.retract = crashBollard(2, true);
  SPR.sleeve = sprite(18, 3, (k) => { k.R(0, 0, 18, 3, '#6a707c'); k.R(1, 0, 16, 1, '#a8aeb8'); });

  // hazards
  SPR.crater = [28, 36, 44].map((w) => sprite(w, 10, (k) => {
    k.E(w / 2, 5, w / 2, 5, '#5a4636');
    k.E(w / 2, 6, w / 2 - 3, 3.8, '#1a1210');
    k.E(w / 2 - 2, 7, w / 2 - 8, 1.6, '#2c201a');
    k.R(3, 3, 4, 1, '#8a6e56'); k.R(w - 9, 2, 5, 1, '#8a6e56');
  }));
  SPR.ramp = sprite(46, 20, (k) => {
    k.P([[0, 20], [46, 20], [46, 0]], YEL.base);
    for (let i = 0; i < 5; i++) {
      const x = 8 + i * 8;
      k.P([[x, 20], [x + 4, 20], [x + 4, 20 - (x + 4) * 20 / 46], [x, 20 - x * 20 / 46]], BRAND.castIron);
    }
    k.L(0, 20, 46, 0, YEL.light, 1.5);
    k.R(42, 0, 4, 20, YEL.dark);
  });
  SPR.bomb = sprite(6, 10, (k) => {
    k.P([[1, 0], [5, 0], [4, 2], [2, 2]], GUN);
    k.E(3, 6, 3, 4, '#2a2a30'); k.R(2, 4, 1, 3, '#55555e'); k.R(2, 9, 2, 1, RED);
  });
  SPR.crate = sprite(14, 14, (k) => {
    k.R(0, 0, 14, 14, '#b06a2c'); k.R(0, 0, 14, 2, '#d89050'); k.R(0, 12, 14, 2, '#7a4518');
    k.L(1, 1, 13, 13, '#7a4518', 2); k.L(13, 1, 1, 13, '#7a4518', 2);
  });
  SPR.pod = sprite(14, 12, (k) => {
    k.R(1, 0, 12, 10, SYN.base); k.R(1, 0, 12, 2, SYN.light); k.R(0, 4, 14, 2, SYN.crimson);
    k.R(5, 10, 4, 2, GUN);
  });

  // pickups
  SPR.pickup = {
    boost: sprite(10, 14, (k) => {
      k.R(1, 2, 8, 12, '#0aa6d8'); k.R(2, 2, 2, 12, '#7ff0ff'); k.R(7, 2, 2, 12, '#05628a');
      k.R(3, 0, 4, 2, CHROME);
      k.P([[5, 4], [8, 9], [5, 12], [2, 9]], '#ff8a1e'); k.P([[5, 7], [6.5, 9.5], [5, 11], [3.5, 9.5]], '#ffe14a');
    }),
    wrench: sprite(14, 14, (k) => {
      k.L(3, 11, 10, 4, CHROME, 3);
      k.C(11, 3, 3, CHROME); k.cut(12.5, 1.5, 1.8);
      k.C(3, 11, 2.6, CHROME); k.R(4, 9, 3, 1, CHROME_HI);
    }),
    star: sprite(14, 14, (k) => {
      const pts = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 3 : 7; pts.push([7 + Math.cos(a) * r, 7 + Math.sin(a) * r]); }
      k.P(pts, BRAND.mustardBright); k.R(5, 4, 2, 3, '#fff6c8');
    }),
    life: sprite(16, 10, (k) => {
      k.P([[1, 4], [4, 1], [11, 1], [14, 4], [15, 7], [1, 7]], '#2f6fe0'); k.R(5, 2, 6, 2, GLASS_HI);
      k.C(4, 8, 2, TYRE); k.C(12, 8, 2, TYRE);
    }),
  };

  // enemies (helicopters face left, toward the player)
  SPR.hornet = sprite(40, 18, (k) => {
    k.P([[24, 5], [40, 6], [40, 8], [24, 9]], SYN.dark);
    k.P([[35, 1], [39, 1], [40, 7], [36, 7]], SYN.base);
    k.P([[6, 6], [18, 3], [25, 3], [27, 10], [22, 13], [8, 13], [3, 10]], SYN.base);
    k.R(14, 3, 10, 1, SYN.light);
    k.P([[4, 7], [11, 4], [13, 10], [4, 10]], SYN.eye); k.R(6, 6, 3, 1, '#ffb0b8');
    k.R(13, 9, 13, 1, SYN.crimson);
    k.R(15, 1, 2, 2, GUN);
    k.R(12, 13, 6, 2, GUN);
    k.R(6, 16, 18, 1, SYN.dark); k.R(10, 13, 1, 3, SYN.dark); k.R(20, 13, 1, 3, SYN.dark);
  });
  SPR.mule = sprite(64, 26, (k) => {
    k.P([[4, 10], [10, 5], [54, 5], [60, 9], [58, 20], [6, 20]], SYN.base);
    k.R(10, 5, 44, 1, SYN.light);
    k.P([[4, 10], [10, 6], [16, 6], [16, 12], [5, 12]], SYN.eye); k.R(7, 8, 4, 1, '#ffb0b8');
    k.R(6, 15, 52, 2, SYN.crimson);
    k.R(26, 18, 14, 3, SYN.dark);
    k.R(11, 2, 3, 3, GUN); k.R(50, 2, 3, 3, GUN);
    k.C(14, 23, 2.5, TYRE); k.C(50, 23, 2.5, TYRE);
    for (let i = 0; i < 6; i++) k.R(20 + i * 5, 9, 2, 2, SYN.dark);
  });
  SPR.raider = sprite(42, 22, (k) => {
    k.L(10, 10, 14, 3, '#6a6f7a', 1.5); k.L(14, 3, 26, 3, '#6a6f7a', 1.5); k.L(26, 3, 30, 10, '#6a6f7a', 1.5);
    k.C(20, 7, 3, SYN.crimson); k.R(20, 6, 3, 2, GLASS);
    k.P([[2, 10], [30, 10], [40, 13], [41, 17], [2, 17]], SYN.base);
    k.R(3, 10, 27, 1, SYN.light); k.R(3, 14, 37, 1, SYN.crimson);
    k.P([[40, 13], [42, 14], [40, 15]], CHROME_HI); k.P([[40, 15], [42, 16], [40, 17]], CHROME_HI);
    k.R(38, 12, 2, 2, SYN.eye); k.R(1, 12, 2, 2, '#ff8a1e');
    k.cut(9, 17, 6); k.cut(33, 17, 6);
  });

  // bosses
  SPR.skyhook = sprite(124, 44, (k) => {
    k.P([[100, 14], [124, 10], [124, 16], [100, 22]], SYN.dark);
    k.P([[116, 2], [123, 2], [124, 14], [118, 14]], SYN.base);
    k.P([[6, 20], [18, 8], [104, 8], [114, 16], [110, 34], [12, 34]], SYN.base);
    k.R(18, 8, 86, 2, SYN.light);
    k.P([[6, 20], [18, 10], [28, 10], [28, 22], [8, 22]], SYN.eye); k.R(12, 14, 8, 2, '#ffb0b8');
    k.R(10, 26, 100, 3, SYN.crimson);
    for (let i = 0; i < 8; i++) k.R(34 + i * 9, 14, 5, 6, SYN.dark);
    k.R(22, 3, 5, 5, GUN); k.R(92, 3, 5, 5, GUN);
    k.R(30, 34, 60, 4, SYN.dark);
    k.C(24, 39, 3.5, TYRE); k.C(96, 39, 3.5, TYRE);
  });
  SPR.juggernaut = sprite(104, 58, (k) => {
    k.R(46, 0, 4, 16, CHROME); k.R(40, 3, 4, 13, CHROME); k.R(46, 0, 4, 2, CHROME_HI);
    k.P([[4, 14], [54, 14], [54, 40], [4, 40]], SYN.base);
    for (let i = 0; i < 6; i++) { k.R(8 + i * 8, 18, 2, 2, SYN.light); k.R(8 + i * 8, 34, 2, 2, SYN.light); }
    k.R(4, 14, 50, 2, SYN.light); k.R(4, 26, 50, 3, SYN.crimson);
    k.P([[56, 8], [82, 8], [90, 22], [90, 40], [56, 40]], SYN.base);
    k.R(56, 8, 26, 2, SYN.light);
    k.P([[64, 12], [80, 12], [85, 21], [64, 21]], SYN.eye); k.R(66, 14, 8, 1, '#ffb0b8');
    k.R(2, 38, 92, 8, SYN.dark);
    k.P([[88, 18], [102, 24], [102, 54], [88, 50]], '#6a6f7a');
    for (let i = 0; i < 5; i++) k.P([[102, 26 + i * 6], [106, 28 + i * 6], [102, 30 + i * 6]], CHROME_HI);
    k.R(90, 20, 2, 30, CHROME_HI);
    k.cut(18, 46, 11); k.cut(48, 46, 11); k.cut(78, 46, 11);
  });
  SPR.jugWheel = [0, 1, 2, 3].map((f) => wheel(10, f, '#6a6f7a'));
  SPR.ripper = sprite(96, 50, (k) => {
    k.P([[20, 22], [66, 22], [70, 38], [16, 38]], SYN.base);
    k.R(20, 22, 46, 2, SYN.light);
    k.P([[18, 2], [40, 2], [42, 22], [18, 22]], SYN.base);
    k.P([[21, 5], [37, 5], [38, 14], [21, 14]], SYN.eye); k.R(23, 7, 6, 1, '#ffb0b8');
    k.R(62, 18, 30, 20, SYN.dark); k.R(62, 18, 30, 2, SYN.light);
    for (let i = 0; i < 6; i++) k.P([[62 + i * 5, 30], [65 + i * 5, 30], [62 + i * 5, 36]], '#ffd23a');
    k.R(16, 32, 52, 3, SYN.crimson);
    k.R(4, 38, 88, 12, '#1d1a22'); k.R(6, 40, 84, 8, '#2c2733');
  });

  // Reliance recovery crane hook block
  SPR.hook = sprite(14, 18, (k) => {
    k.R(0, 0, 14, 10, YEL.base); k.R(0, 0, 14, 2, YEL.light);
    for (let i = 0; i < 3; i++) k.P([[i * 5, 10], [i * 5 + 3, 10], [i * 5 + 6, 2], [i * 5 + 3, 2]], BRAND.castIron);
    k.R(6, 10, 2, 3, CHROME);
    k.L(7, 13, 7, 17, CHROME_HI, 2); k.L(7, 17, 11, 15, CHROME_HI, 2);
  });
}

/** Scaled, crisp copy of a sprite (for portraits and title art). */
const scaled = new Map();
export function scaledSprite(spr, s) {
  const key = spr;
  let m = scaled.get(key);
  if (!m) { m = new Map(); scaled.set(key, m); }
  let c = m.get(s);
  if (c) return c;
  c = makeCanvas(spr.width * s, spr.height * s);
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.drawImage(spr, 0, 0, c.width, c.height);
  m.set(s, c);
  return c;
}

export { kit, pixelize };
