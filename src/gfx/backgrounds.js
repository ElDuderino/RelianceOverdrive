// Multi-layer parallax scenery for each zone, painted once into tileable canvases.
import { W, H, GROUND, makeCanvas, RNG, shade } from '../core/util.js';
import { ditherGradient, ditherFill, kit } from './art.js';
import { BRAND } from '../core/brand.js';

const TW = 640;        // tile width of every parallax layer
const HORIZON = 174;   // bottom of the scenery (far kerb of the road)

function layer(h, paint) {
  const c = makeCanvas(TW, h);
  const x = c.getContext('2d');
  // paint(x, dx) is called three times so shapes crossing the seam wrap cleanly
  for (const dx of [-TW, 0, TW]) { x.save(); x.translate(dx, 0); paint(x, dx); x.restore(); }
  return c;
}

/** Repeatable random stream per layer so all three seam passes match. */
const R = (seed) => new RNG(seed);

function stars(x, n, h, seed, cols = ['#ffffff', '#c8b8ff', '#ffd8f0']) {
  const r = R(seed);
  for (let i = 0; i < n; i++) {
    x.fillStyle = r.pick(cols);
    const s = r.chance(0.12) ? 2 : 1;
    x.fillRect(r.int(0, W), r.int(0, h), s, s);
  }
}

function hills(x, seed, y0, amp, col, hi, freq = 1) {
  const r = R(seed);
  const p = [r.float(0, 6), r.float(0, 6), r.float(0, 6)];
  x.fillStyle = col;
  x.beginPath(); x.moveTo(0, HORIZON);
  for (let i = 0; i <= TW; i += 2) {
    const t = (i / TW) * Math.PI * 2 * freq;
    const y = y0 - amp * (0.5 + 0.3 * Math.sin(t * 2 + p[0]) + 0.15 * Math.sin(t * 5 + p[1]) + 0.08 * Math.sin(t * 11 + p[2]));
    x.lineTo(i, Math.round(y));
  }
  x.lineTo(TW, HORIZON); x.closePath(); x.fill();
  if (hi) {
    x.fillStyle = hi;
    for (let i = 0; i <= TW; i += 2) {
      const t = (i / TW) * Math.PI * 2 * freq;
      const y = y0 - amp * (0.5 + 0.3 * Math.sin(t * 2 + p[0]) + 0.15 * Math.sin(t * 5 + p[1]) + 0.08 * Math.sin(t * 11 + p[2]));
      x.fillRect(i, Math.round(y), 2, 1);
    }
  }
}

function windows(x, bx, by, bw, bh, r, lit, dark, density = 0.55, wx = 3, wy = 4) {
  for (let yy = by + 4; yy < by + bh - 4; yy += wy + 2) {
    for (let xx = bx + 3; xx < bx + bw - 4; xx += wx + 2) {
      x.fillStyle = r.chance(density) ? r.pick(lit) : dark;
      x.fillRect(xx, yy, wx, wy);
    }
  }
}

// ------------------------------------------------------------------ zones
const PAINTERS = {
  suburbs() {
    const sky = makeCanvas(W, HORIZON);
    const s = sky.getContext('2d');
    ditherGradient(s, 0, 0, W, HORIZON, ['#1d0b45', '#4a1670', '#a3297a', '#e0592a', '#ff9d6c', '#ffd58a']);
    stars(s, 50, 50, 3);
    // striped retro sun
    const cx = 286, cy = 120, rad = 42;
    for (let y = -rad; y <= rad; y++) {
      const yy = cy + y;
      const gap = y > -6 && (y % 7 === 0 || (y > 10 && y % 5 === 0));
      if (gap) continue;
      const half = Math.round(Math.sqrt(rad * rad - y * y));
      const t = (y + rad) / (2 * rad);
      s.fillStyle = t < 0.33 ? '#fff6a0' : t < 0.55 ? '#ffd23a' : t < 0.78 ? '#ff9d4a' : '#ff5f7a';
      s.fillRect(cx - half, yy, half * 2, 1);
    }
    s.fillStyle = '#b8357e';
    for (const [x0, y0, w] of [[180, 104, 90], [250, 112, 140], [210, 132, 70], [330, 96, 60]]) s.fillRect(x0, y0, w, 2);
    const far = layer(HORIZON, (x) => {
      hills(x, 11, 150, 44, '#5a1f6e', '#7a3a8e', 2);
    });
    const mid = layer(HORIZON, (x) => {
      hills(x, 12, 166, 20, '#3e1450', null, 3);
      const r = R(21);
      let px = 0;
      while (px < TW) {
        const w = r.int(34, 54), h = r.int(18, 26);
        const by = HORIZON - 6 - h;
        x.fillStyle = r.pick(['#7a2f6a', '#6a2a70', '#843a6a']);
        x.fillRect(px, by, w, h + 6);
        x.fillStyle = '#4a1650';
        x.beginPath(); x.moveTo(px - 3, by); x.lineTo(px + w / 2, by - r.int(10, 16)); x.lineTo(px + w + 3, by); x.closePath(); x.fill();
        x.fillStyle = '#9a4a7a'; x.fillRect(px, by, w, 1);
        for (let i = 0; i < 3; i++) {
          x.fillStyle = r.chance(0.7) ? '#ffd58a' : '#5a1f5a';
          x.fillRect(px + 5 + i * Math.floor((w - 12) / 2), by + 6, 6, 6);
        }
        px += w + r.int(6, 20);
        if (r.chance(0.5)) { // palm tree
          const tx = px - 4, th = r.int(36, 50);
          x.fillStyle = '#3a0f45';
          for (let i = 0; i < th; i++) x.fillRect(Math.round(tx + Math.sin(i / 9) * 2), HORIZON - 6 - i, 3, 1);
          for (let a = 0; a < 6; a++) {
            const ang = -Math.PI + (a / 5) * Math.PI;
            for (let i = 0; i < 14; i++) x.fillRect(Math.round(tx + 1 + Math.cos(ang) * i), Math.round(HORIZON - 6 - th + Math.sin(ang) * i * 0.5 + i * i * 0.03), 2, 2);
          }
        }
      }
    });
    const near = layer(HORIZON, (x) => {
      const r = R(31);
      for (let px = 0; px < TW; px += 8) { x.fillStyle = '#f0d0e0'; x.fillRect(px, HORIZON - 14, 4, 14); x.fillRect(px + 1, HORIZON - 15, 2, 1); }
      x.fillStyle = '#e0b8d0'; x.fillRect(0, HORIZON - 11, TW, 2); x.fillRect(0, HORIZON - 5, TW, 2);
      let px = 0;
      while (px < TW) {
        const w = r.int(30, 60);
        if (r.chance(0.6)) {
          const k = kit(x);
          k.E(px + w / 2, HORIZON - 8, w / 2, 9, '#2f5a3a');
          k.E(px + w / 2 - 3, HORIZON - 12, w / 2 - 6, 5, '#3f7a4a');
          for (let i = 0; i < 6; i++) { x.fillStyle = '#5a9a5a'; x.fillRect(px + r.int(4, w - 4), HORIZON - r.int(10, 16), 2, 1); }
        }
        if (r.chance(0.25)) { x.fillStyle = '#2a2a40'; x.fillRect(px + w + 4, HORIZON - 16, 2, 16); x.fillStyle = '#c8102e'; x.fillRect(px + w + 1, HORIZON - 20, 8, 5); }
        px += w + r.int(10, 40);
      }
    });
    const fg = layer(29, (x) => {
      x.fillStyle = '#2f6b3a'; x.fillRect(0, 0, TW, 29);
      ditherFill(x, 0, 0, TW, 4, '#2f6b3a', '#4a8a4a', 0.5);
      const r = R(41);
      for (let i = 0; i < 90; i++) { x.fillStyle = r.pick(['#ff7ab8', '#ffe14a', '#ffffff', '#4a9a4a']); x.fillRect(r.int(0, TW), r.int(5, 27), 2, 2); }
    });
    return { sky, layers: [[far, 0.06], [mid, 0.22], [near, 0.55]], fg };
  },

  neon() {
    const sky = makeCanvas(W, HORIZON);
    const s = sky.getContext('2d');
    ditherGradient(s, 0, 0, W, HORIZON, ['#05010f', '#120530', '#2a0a4f', '#4a1060', '#7a1f78']);
    stars(s, 90, 110, 4);
    kit(s).C(80, 40, 14, '#f0e6ff'); kit(s).C(86, 36, 13, '#120530');
    const far = layer(HORIZON, (x) => {
      const r = R(51);
      let px = 0;
      while (px < TW) {
        const w = r.int(18, 40), h = r.int(50, 110);
        x.fillStyle = '#1a0a38'; x.fillRect(px, HORIZON - h, w, h);
        if (r.chance(0.4)) { x.fillRect(px + w / 2 - 1, HORIZON - h - r.int(8, 20), 2, 20); x.fillStyle = '#ff3048'; x.fillRect(px + w / 2 - 1, HORIZON - h - 20, 2, 2); }
        windows(x, px, HORIZON - h, w, h, r, ['#3a2a7a', '#4a3a8a'], '#1a0a38', 0.4, 2, 2);
        px += w + r.int(0, 6);
      }
    });
    const mid = layer(HORIZON, (x) => {
      const r = R(52);
      let px = 0;
      while (px < TW) {
        const w = r.int(40, 70), h = r.int(60, 120);
        const by = HORIZON - h;
        x.fillStyle = r.pick(['#2a1450', '#24124a', '#321a5a']); x.fillRect(px, by, w, h);
        x.fillStyle = '#3e2470'; x.fillRect(px, by, 2, h); x.fillRect(px, by, w, 2);
        windows(x, px, by, w, h, r, ['#36e6ff', '#ff7ad8', '#ffe14a', '#a0f0ff'], '#1a0a38', 0.35);
        if (r.chance(0.7)) { // neon sign
          const sw = r.int(18, w - 10), sh = r.int(8, 12), sx = px + r.int(4, w - sw - 4), sy = by + r.int(10, 40);
          const col = r.pick(['#ff3fb4', '#36e6ff', '#ffe14a', '#7dff7a']);
          x.globalAlpha = 0.25; x.fillStyle = col; x.fillRect(sx - 3, sy - 3, sw + 6, sh + 6); x.globalAlpha = 1;
          x.fillStyle = '#12061e'; x.fillRect(sx, sy, sw, sh);
          x.strokeStyle = col; x.lineWidth = 1; x.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
          x.fillStyle = col; for (let i = sx + 3; i < sx + sw - 3; i += 4) x.fillRect(i, sy + 3, 2, sh - 6);
        }
        px += w + r.int(2, 10);
      }
    });
    const near = layer(HORIZON, (x) => {
      const r = R(53);
      let px = 0;
      while (px < TW) {
        const w = r.int(50, 80);
        x.fillStyle = '#1c0f36'; x.fillRect(px, HORIZON - 34, w, 34);
        const col = r.pick(['#ff3fb4', '#36e6ff', '#ffe14a']);
        for (let i = 0; i < w; i += 6) { x.fillStyle = i % 12 ? '#f0f0ff' : col; x.fillRect(px + i, HORIZON - 30, 6, 5); }
        x.fillStyle = shade(col, -0.55); x.fillRect(px + 4, HORIZON - 22, w - 8, 16);
        x.fillStyle = shade(col, -0.2); x.fillRect(px + 6, HORIZON - 20, w - 12, 2);
        px += w + r.int(10, 30);
        x.fillStyle = '#3a3050'; x.fillRect(px - 6, HORIZON - 46, 2, 46); x.fillRect(px - 10, HORIZON - 46, 10, 2);
        x.fillStyle = '#fff6c8'; x.fillRect(px - 10, HORIZON - 44, 4, 2);
      }
    });
    const fg = layer(29, (x) => {
      x.fillStyle = '#3a3050'; x.fillRect(0, 0, TW, 29);
      x.fillStyle = '#4a4064'; for (let i = 0; i < TW; i += 16) x.fillRect(i, 0, 1, 29);
      x.fillStyle = '#2a2240'; x.fillRect(0, 12, TW, 1);
      const r = R(54);
      for (let i = 0; i < 14; i++) { const px = r.int(0, TW); x.fillStyle = '#c8102e'; x.fillRect(px, 14, 6, 9); x.fillStyle = '#ff5f7a'; x.fillRect(px + 1, 14, 2, 9); }
    });
    return { sky, layers: [[far, 0.06], [mid, 0.2], [near, 0.5]], fg };
  },

  harbour() {
    const sky = makeCanvas(W, HORIZON);
    const s = sky.getContext('2d');
    ditherGradient(s, 0, 0, W, 140, ['#0b1d3a', '#174a6b', '#2f8a8f', '#e8a830', '#ff9d6c']);
    kit(s).C(110, 132, 18, '#ffe9a0');
    ditherGradient(s, 0, 132, W, HORIZON - 132, ['#2a6a88', '#1a4a68', '#123a58']);
    const sr = R(61);
    for (let i = 0; i < 70; i++) { s.fillStyle = sr.pick(['#ffd58a', '#7ac8e0', '#4a9ab8']); s.fillRect(sr.int(0, W), sr.int(134, HORIZON), sr.int(3, 10), 1); }
    const far = layer(HORIZON, (x) => {
      const r = R(62);
      for (let i = 0; i < 3; i++) { // ship silhouettes on the horizon
        const px = r.int(0, TW - 120), w = r.int(80, 120);
        x.fillStyle = '#123048';
        x.beginPath(); x.moveTo(px, 128); x.lineTo(px + w, 128); x.lineTo(px + w - 8, 136); x.lineTo(px + 6, 136); x.closePath(); x.fill();
        x.fillRect(px + w - 30, 114, 18, 14);
        for (let j = 0; j < 5; j++) { x.fillStyle = ['#3a5a78', '#2a4a68'][j % 2]; x.fillRect(px + 10 + j * 12, 120, 10, 8); }
        x.fillStyle = '#123048';
      }
    });
    const mid = layer(HORIZON, (x) => {
      const r = R(63);
      for (let c = 0; c < 3; c++) { // gantry cranes
        const px = 40 + c * 220 + r.int(-20, 20);
        const col = c % 2 ? BRAND.mustardMid : '#c8402a';
        x.fillStyle = col;
        x.fillRect(px, 60, 4, HORIZON - 60); x.fillRect(px + 44, 60, 4, HORIZON - 60);
        x.fillRect(px - 30, 56, 110, 5); x.fillRect(px + 20, 40, 4, 16);
        for (let i = 0; i < 5; i++) { x.fillRect(px + i * 11, 61, 1, 20); }
        x.fillStyle = shade(col, -0.4); x.fillRect(px + 10, 61, 14, 8);
        x.fillStyle = '#2a2a30'; x.fillRect(px + 16, 69, 1, 30);
      }
      for (let px = 0; px < TW;) { // container stacks
        const stack = r.int(1, 4);
        for (let j = 0; j < stack; j++) {
          const col = r.pick(['#c8402a', '#2f6fe0', '#3a9a5a', BRAND.mustardMid, '#8a3aa0', '#e07a2a']);
          const y = HORIZON - 12 * (j + 1);
          x.fillStyle = col; x.fillRect(px, y, 40, 12);
          x.fillStyle = shade(col, -0.35); for (let i = 2; i < 40; i += 3) x.fillRect(px + i, y + 1, 1, 10);
          x.fillStyle = shade(col, 0.3); x.fillRect(px, y, 40, 1);
        }
        px += 42 + r.int(0, 24);
      }
    });
    const near = layer(HORIZON, (x) => {
      const r = R(64);
      x.fillStyle = '#5a5e68'; x.fillRect(0, HORIZON - 4, TW, 4);
      for (let px = 10; px < TW; px += r.int(60, 110)) { // mooring bollards on the quay
        const k = kit(x);
        k.R(px, HORIZON - 12, 10, 8, '#2b4153'); k.R(px - 2, HORIZON - 14, 14, 3, '#2b4153'); k.R(px + 2, HORIZON - 12, 2, 8, '#5d7f96');
        x.strokeStyle = '#c8a870'; x.lineWidth = 1; x.beginPath(); x.moveTo(px + 5, HORIZON - 10); x.quadraticCurveTo(px + 30, HORIZON - 2, px + 50, HORIZON - 12); x.stroke();
      }
    });
    const fg = layer(29, (x) => {
      x.fillStyle = '#8a8e98'; x.fillRect(0, 0, TW, 6); x.fillStyle = '#5a5e68'; x.fillRect(0, 6, TW, 2);
      ditherGradient(x, 0, 8, TW, 21, ['#1e5a78', '#123a58']);
      const r = R(65);
      for (let i = 0; i < 60; i++) { x.fillStyle = r.pick(['#7ac8e0', '#4a9ab8']); x.fillRect(r.int(0, TW), r.int(10, 28), r.int(4, 12), 1); }
    });
    return { sky, layers: [[far, 0.04], [mid, 0.22], [near, 0.55]], fg };
  },

  airport() {
    const sky = makeCanvas(W, HORIZON);
    const s = sky.getContext('2d');
    ditherGradient(s, 0, 0, W, HORIZON, ['#1a5fd0', '#3a8ff0', '#7fc4ff', '#c8ecff']);
    const k = kit(s);
    const cr = R(71);
    for (let i = 0; i < 6; i++) {
      const cx = cr.int(20, W - 20), cy = cr.int(30, 100), w = cr.int(20, 40);
      k.E(cx, cy, w, 7, '#e8f6ff'); k.E(cx - w / 3, cy - 5, w / 2, 7, '#ffffff'); k.E(cx + w / 3, cy - 3, w / 2.4, 6, '#ffffff');
      k.E(cx, cy + 4, w - 4, 3, '#b8dcf8');
    }
    const far = layer(HORIZON, (x) => {
      const r = R(72);
      for (let m = 0; m < 4; m++) {
        const px = r.int(0, TW), w = r.int(90, 150), h = r.int(40, 64);
        x.fillStyle = '#6a8fd0';
        x.beginPath(); x.moveTo(px - w / 2, HORIZON); x.lineTo(px, HORIZON - h); x.lineTo(px + w / 2, HORIZON); x.fill();
        x.fillStyle = '#e8f6ff';
        x.beginPath(); x.moveTo(px - 10, HORIZON - h + 14); x.lineTo(px, HORIZON - h); x.lineTo(px + 10, HORIZON - h + 14); x.lineTo(px + 3, HORIZON - h + 10); x.lineTo(px - 2, HORIZON - h + 14); x.fill();
      }
    });
    const mid = layer(HORIZON, (x) => {
      const r = R(73);
      const kk = kit(x);
      // control tower
      kk.R(120, 70, 12, HORIZON - 70, '#c8ccd8'); kk.R(122, 70, 3, HORIZON - 70, '#e8ecf4');
      kk.P([[110, 70], [142, 70], [138, 56], [114, 56]], '#4a5a7a'); kk.R(114, 60, 24, 6, '#7fd0ff');
      kk.R(124, 46, 4, 10, '#c8ccd8'); kk.R(125, 44, 2, 2, '#ff3048');
      for (let h = 0; h < 3; h++) { // hangars
        const px = 220 + h * 130, w = 90;
        kk.R(px, HORIZON - 28, w, 28, '#9aa4b8');
        kk.E(px + w / 2, HORIZON - 28, w / 2, 14, '#b8c0d0');
        kk.R(px, HORIZON - 28, w, 28, '#9aa4b8');
        kk.R(px + 8, HORIZON - 22, w - 16, 22, '#5a647a');
        for (let i = px + 10; i < px + w - 10; i += 6) kk.R(i, HORIZON - 22, 1, 22, '#4a5468');
        kk.R(px + w / 2 - 12, HORIZON - 34, 24, 5, BRAND.electricBlue);
      }
      for (let j = 0; j < 2; j++) { // parked jets
        const px = 20 + j * 330 + r.int(0, 30);
        kk.E(px + 30, HORIZON - 9, 30, 5, '#f4f6fa'); kk.R(px + 10, HORIZON - 10, 40, 4, '#dfe4ee');
        kk.P([[px + 2, HORIZON - 10], [px + 8, HORIZON - 26], [px + 14, HORIZON - 26], [px + 14, HORIZON - 10]], BRAND.vermilion);
        kk.P([[px + 24, HORIZON - 8], [px + 40, HORIZON - 8], [px + 30, HORIZON - 2]], '#c8ccd8');
        kk.R(px + 44, HORIZON - 12, 10, 2, '#4a5a7a');
      }
    });
    const near = layer(HORIZON, (x) => {
      x.strokeStyle = '#8a92a4'; x.lineWidth = 1;
      for (let i = -40; i < TW + 40; i += 6) { x.beginPath(); x.moveTo(i, HORIZON - 26); x.lineTo(i + 20, HORIZON); x.moveTo(i + 20, HORIZON - 26); x.lineTo(i, HORIZON); x.stroke(); }
      x.fillStyle = '#6a7284'; for (let i = 0; i < TW; i += 48) x.fillRect(i, HORIZON - 30, 2, 30);
      x.fillRect(0, HORIZON - 28, TW, 2);
    });
    const fg = layer(29, (x) => {
      x.fillStyle = '#4a9a3a'; x.fillRect(0, 0, TW, 29);
      ditherFill(x, 0, 0, TW, 5, '#4a9a3a', '#6aba4a', 0.5);
      x.fillStyle = '#c8c8d0'; x.fillRect(0, 18, TW, 4);
      for (let i = 8; i < TW; i += 40) { x.fillStyle = '#2a2a30'; x.fillRect(i, 13, 2, 5); x.fillStyle = '#4ab8ff'; x.fillRect(i - 1, 11, 4, 3); }
    });
    return { sky, layers: [[far, 0.04], [mid, 0.2], [near, 0.55]], fg, jets: true };
  },

  storm() {
    const sky = makeCanvas(W, HORIZON);
    const s = sky.getContext('2d');
    ditherGradient(s, 0, 0, W, HORIZON, ['#07060c', '#141024', '#231a38', '#3a2a4f', '#4a2a48']);
    const cr = R(81);
    const k = kit(s);
    for (let i = 0; i < 14; i++) { const cx = cr.int(0, W), cy = cr.int(10, 80), w = cr.int(30, 70); k.E(cx, cy, w, 9, '#1c1630'); k.E(cx + 6, cy + 4, w - 10, 5, '#241c3c'); }
    const far = layer(HORIZON, (x) => {
      const kk = kit(x);
      kk.P([[180, HORIZON], [190, 60], [210, 40], [230, 60], [240, HORIZON]], '#0f0b18');
      kk.R(206, 20, 8, 22, '#0f0b18'); kk.R(208, 16, 4, 4, '#ff1744');
      kk.R(120, 90, 50, HORIZON - 90, '#0f0b18'); kk.R(250, 80, 70, HORIZON - 80, '#0f0b18');
      kk.R(400, 100, 90, HORIZON - 100, '#0f0b18'); kk.R(520, 70, 30, HORIZON - 70, '#0f0b18');
      for (const [px, py] of [[140, 88], [280, 78], [440, 98], [535, 68], [60, 120]]) kk.R(px, py, 3, 3, '#ff1744');
      kk.C(210, 90, 12, '#2a0610'); kk.C(210, 90, 9, '#0f0b18'); kk.R(207, 80, 6, 20, '#c8102e');
    });
    const mid = layer(HORIZON, (x) => {
      const r = R(82);
      const kk = kit(x);
      let px = 0;
      while (px < TW) {
        const t = r.int(0, 2);
        if (t === 0) { const w = r.int(30, 50); kk.R(px, HORIZON - 40, w, 40, '#1f1a2e'); kk.E(px + w / 2, HORIZON - 40, w / 2, 6, '#2a2440'); kk.R(px, HORIZON - 30, w, 2, '#c8102e'); px += w + 8; }
        else if (t === 1) { kk.R(px + 4, HORIZON - 90, 10, 90, '#1a1626'); kk.R(px + 4, HORIZON - 90, 10, 3, '#2a2440'); kk.R(px + 7, HORIZON - 94, 4, 4, '#ff1744'); px += 22; }
        else { const w = r.int(50, 80); kk.R(px, HORIZON - 56, w, 56, '#1a1626'); windows(x, px, HORIZON - 56, w, 56, r, ['#ff1744', '#ff8a1e'], '#120e1c', 0.15); px += w + 6; }
        kk.R(px - 4, HORIZON - 20, 4, 4, '#3a3050');
      }
      x.fillStyle = '#2a2440'; x.fillRect(0, HORIZON - 22, TW, 3);
    });
    const near = layer(HORIZON, (x) => {
      x.fillStyle = '#2c283c'; for (let i = 0; i < TW; i += 40) x.fillRect(i, HORIZON - 34, 3, 34);
      x.strokeStyle = '#4a4460'; x.lineWidth = 1;
      for (let i = 0; i < TW; i += 4) { x.beginPath(); x.moveTo(i, HORIZON - 30); x.lineTo(i + 4, HORIZON); x.stroke(); }
      for (let i = 0; i < TW; i += 7) { x.strokeStyle = '#8a8aa0'; x.beginPath(); x.arc(i, HORIZON - 36, 3, 0, Math.PI * 2); x.stroke(); }
    });
    const fg = layer(29, (x) => {
      x.fillStyle = '#16131f'; x.fillRect(0, 0, TW, 29);
      const r = R(83);
      for (let i = 0; i < 20; i++) { const px = r.int(0, TW), w = r.int(20, 50); x.fillStyle = '#2a2440'; x.fillRect(px, r.int(6, 24), w, 2); x.fillStyle = '#4a3a5a'; x.fillRect(px + 4, r.int(6, 24), w / 2, 1); }
    });
    return { sky, layers: [[far, 0.04], [mid, 0.2], [near, 0.5]], fg, storm: true };
  },

  range() {
    const sky = makeCanvas(W, HORIZON);
    const s = sky.getContext('2d');
    ditherGradient(s, 0, 0, W, HORIZON, ['#06205e', '#0b3a9a', '#1f62d0', '#3f8ae8', '#f4b223']);
    const k = kit(s);
    for (let i = 0; i < 5; i++) {
      const cx = 40 + i * 85, cy = 34 + (i % 2) * 22;
      k.E(cx, cy, 26, 7, '#e8f0ff'); k.E(cx + 12, cy - 4, 16, 6, '#ffffff'); k.E(cx, cy + 4, 22, 3, '#9ab8e8');
    }
    const far = layer(HORIZON, (x) => {
      hills(x, 91, 162, 34, '#14306e', '#2a4a90', 2);
    });
    const mid = layer(HORIZON, (x) => {
      const kk = kit(x);
      for (let i = 0; i < 2; i++) { // crash-test hangars
        const px = 40 + i * 320;
        kk.R(px, HORIZON - 60, 160, 60, '#3a4a6e'); kk.R(px, HORIZON - 60, 160, 4, '#5a6a90');
        for (let j = 0; j < 160; j += 10) kk.P([[px + j, HORIZON - 50], [px + j + 5, HORIZON - 50], [px + j + 10, HORIZON - 44], [px + j + 5, HORIZON - 44]], BRAND.mustardBright);
        kk.R(px, HORIZON - 51, 160, 1, '#120a1c'); kk.R(px, HORIZON - 44, 160, 1, '#120a1c');
        kk.R(px + 50, HORIZON - 36, 60, 36, '#1a2236');
        for (let j = px + 52; j < px + 108; j += 6) kk.R(j, HORIZON - 34, 1, 34, '#2a344c');
        kk.R(px + 10, HORIZON - 36, 24, 14, '#ffd23a'); kk.R(px + 126, HORIZON - 36, 24, 14, '#ffd23a');
        kk.R(px + 12, HORIZON - 34, 20, 10, '#ffe98a'); kk.R(px + 128, HORIZON - 34, 20, 10, '#ffe98a');
        kk.R(px + 56, HORIZON - 58, 48, 6, BRAND.vermilion);
      }
      for (let i = 0; i < TW; i += 80) { kk.R(i + 220, HORIZON - 70, 3, 70, '#5a6a90'); kk.R(i + 214, HORIZON - 72, 15, 5, '#2a344c'); kk.R(i + 216, HORIZON - 71, 11, 3, '#fff6c8'); }
    });
    const near = layer(HORIZON, (x) => {
      for (let i = 0; i < TW; i += 16) { x.fillStyle = (i / 16) % 2 ? '#ffffff' : BRAND.vermilion; x.fillRect(i, HORIZON - 8, 16, 8); }
      x.fillStyle = '#120a1c'; x.fillRect(0, HORIZON - 9, TW, 1);
      x.fillStyle = '#8a2a10'; x.fillRect(0, HORIZON - 1, TW, 1);
    });
    const fg = layer(29, (x) => {
      x.fillStyle = '#2f6b3a'; x.fillRect(0, 0, TW, 29);
      ditherFill(x, 0, 0, TW, 5, '#2f6b3a', '#4a8a4a', 0.5);
    });
    return { sky, layers: [[far, 0.05], [mid, 0.25], [near, 0.6]], fg };
  },
};

const cache = new Map();
export function getBackground(id) {
  if (!cache.has(id)) cache.set(id, PAINTERS[id]());
  return cache.get(id);
}

/** Draw the sky + parallax layers for camera x. */
export function drawScenery(ctx, bg, camX, T, flash = 0) {
  ctx.drawImage(bg.sky, 0, 0);
  if (bg.jets) drawJet(ctx, T);
  for (const [img, f] of bg.layers) {
    const off = -(((camX * f) % TW) + TW) % TW;
    ctx.drawImage(img, Math.round(off), 0);
    if (off + TW < W) ctx.drawImage(img, Math.round(off + TW), 0);
  }
  if (flash > 0) {
    ctx.fillStyle = `rgba(220,210,255,${flash * 0.8})`;
    ctx.fillRect(0, 0, W, HORIZON);
  }
}

export function drawForeground(ctx, bg, camX) {
  const f = 1.25;
  const off = -(((camX * f) % TW) + TW) % TW;
  const y = ROAD_BOTTOM;
  ctx.drawImage(bg.fg, Math.round(off), y);
  if (off + TW < W) ctx.drawImage(bg.fg, Math.round(off + TW), y);
}

function drawJet(ctx, T) {
  const cyc = T % 14;
  if (cyc > 6) return;
  const t = cyc / 6;
  const x = -60 + t * (W + 120), y = 120 - t * 90;
  const k = kit(ctx);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-0.25);
  k.E(0, 0, 18, 3, '#f4f6fa'); k.P([[-16, -1], [-12, -9], [-8, -9], [-8, 0]], BRAND.vermilion);
  k.P([[-2, 0], [8, 0], [0, 6]], '#c8ccd8'); k.R(12, -1, 4, 1, '#4a5a7a');
  ctx.restore();
}

export { HORIZON, TW };
export const ROAD_TOP = HORIZON;
export const ROAD_BOTTOM = GROUND + 10;
