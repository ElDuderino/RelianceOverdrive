// Keyboard key-cap glyphs for on-screen instructions.
import { drawText, textWidth } from '../core/font.js';

/** Draw a key cap like [SPACE]; returns its width. pressed = shown pushed down + lit. */
export function drawKey(ctx, label, x, y, pressed = false) {
  const w = textWidth(label) + 8, h = 11;
  const dy = pressed ? 1 : 0;
  ctx.fillStyle = '#120a1c'; ctx.fillRect(x - 1, y - 1, w + 2, h + 3);
  ctx.fillStyle = pressed ? '#a07a10' : '#6a6280'; ctx.fillRect(x, y + h - 1 + dy, w, 2 - dy);
  ctx.fillStyle = pressed ? '#ffd23a' : '#e8e4f4'; ctx.fillRect(x, y + dy, w, h - 1);
  ctx.fillStyle = pressed ? '#fff6c8' : '#ffffff'; ctx.fillRect(x, y + dy, w, 1);
  drawText(ctx, label, x + 4, y + 2 + dy, { color: '#120a1c' });
  return w;
}

/** A row: key caps followed by a description. keys may be a string or an array. */
export function drawKeyRow(ctx, keys, text, x, y, color = '#ffffff', pressed = false) {
  let cx = x;
  for (const k of [].concat(keys)) cx += drawKey(ctx, k, cx, y, pressed) + 3;
  drawText(ctx, text, cx + 3, y + 2, { color, shadow: '#120a1c' });
}
