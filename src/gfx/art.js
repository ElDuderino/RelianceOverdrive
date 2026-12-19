// Pixel-art helpers: draw with shapes on tiny canvases, then snap to hard pixels with a dark outline.
import { makeCanvas, hexToRgb } from '../core/util.js';

export const OUTLINE = '#120a1c';

/** Small drawing kit bound to a context, offset by (ox, oy). */
export function kit(ctx, ox = 0, oy = 0) {
  return {
    ctx,
    R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x + ox), Math.round(y + oy), Math.round(w), Math.round(h)); },
    P(pts, c) {
      ctx.fillStyle = c;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + ox, y + oy) : ctx.moveTo(x + ox, y + oy)));
      ctx.closePath();
      ctx.fill();
    },
    C(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2); ctx.fill(); },
    E(x, y, rx, ry, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x + ox, y + oy, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); },
    L(x1, y1, x2, y2, c, w = 1) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1 + ox, y1 + oy); ctx.lineTo(x2 + ox, y2 + oy); ctx.stroke(); },
    cut(x, y, r) {
      ctx.save(); ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    },
    /** vertical cylinder shading, lit from the upper left */
    cyl(x, y, w, h, base, light, dark) {
      this.R(x, y, w, h, base);
      this.R(x, y, Math.max(1, Math.round(w * 0.18)), h, dark);
      this.R(x + w - Math.max(1, Math.round(w * 0.25)), y, Math.max(1, Math.round(w * 0.25)), h, dark);
      this.R(x + Math.round(w * 0.28), y, Math.max(1, Math.round(w * 0.16)), h, light);
    },
  };
}

/** Threshold alpha to hard pixels and add a 1px outline around the silhouette. */
export function pixelize(c, outline = OUTLINE, cut = 100) {
  const x = c.getContext('2d');
  const img = x.getImageData(0, 0, c.width, c.height);
  const d = img.data, w = c.width, h = c.height;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= cut ? 255 : 0;
  if (outline) {
    const [r, g, b] = hexToRgb(outline);
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] ? 1 : 0;
    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) {
        const i = yy * w + xx;
        if (solid[i]) continue;
        if ((xx > 0 && solid[i - 1]) || (xx < w - 1 && solid[i + 1]) || (yy > 0 && solid[i - w]) || (yy < h - 1 && solid[i + w])) {
          d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
        }
      }
    }
  }
  x.putImageData(img, 0, 0);
  return c;
}

/** Build a sprite: draw(k) receives a kit offset by `pad`, then the result is pixelized. */
export function sprite(w, h, draw, opts = {}) {
  const pad = opts.pad ?? 2;
  const c = makeCanvas(w + pad * 2, h + pad * 2);
  draw(kit(c.getContext('2d'), pad, pad), c);
  pixelize(c, opts.outline === undefined ? OUTLINE : opts.outline, opts.cut);
  c.pad = pad;
  return c;
}

/** Solid-colour silhouette of a sprite (hit flashes). */
const flashCache = new WeakMap();
export function flashOf(spr, color = '#ffffff') {
  let m = flashCache.get(spr);
  if (!m) { m = new Map(); flashCache.set(spr, m); }
  let c = m.get(color);
  if (c) return c;
  c = makeCanvas(spr.width, spr.height);
  const x = c.getContext('2d');
  x.drawImage(spr, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  m.set(color, c);
  return c;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Ordered-dither a vertical gradient through a list of colours (16-bit console style bands). */
export function ditherGradient(ctx, x0, y0, w, h, colors) {
  const img = ctx.createImageData(w, h);
  const cols = colors.map(hexToRgb);
  const n = cols.length - 1;
  for (let y = 0; y < h; y++) {
    const t = (y / Math.max(1, h - 1)) * n;
    const i = Math.min(n - 1, Math.floor(t));
    const f = t - i;
    for (let x = 0; x < w; x++) {
      const th = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      const c = f > th ? cols[i + 1] : cols[i];
      const o = (y * w + x) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, x0, y0);
}

/** Dither between two colours at a fixed density (0..1) over a rectangle. */
export function ditherFill(ctx, x0, y0, w, h, a, b, density) {
  ctx.fillStyle = a;
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = b;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((BAYER[((y0 + y) & 3) * 4 + ((x0 + x) & 3)] + 0.5) / 16 < density) ctx.fillRect(x0 + x, y0 + y, 1, 1);
    }
  }
}
