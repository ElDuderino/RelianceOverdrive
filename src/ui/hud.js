// In-game HUD: score, progress, armor, boosts, lives, speedometer, banners and tallies.
import { W, H, clamp } from '../core/util.js';
import { say } from '../core/platform.js';
import { drawText, chromeText, textWidth } from '../core/font.js';
import { SPR } from '../gfx/sprites.js';
import { LETTERS, SECTIONS } from '../game/zones.js';
import { BOSS_INFO } from '../game/bosses.js';
import { KMH } from '../game/vehicles.js';

const pad6 = (n) => String(Math.max(0, Math.floor(n))).padStart(6, '0');

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,4,22,0.72)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, y, w, 1);
}

/** Fighting-game style bar: yellow fill, red trailing damage, chunky frame. */
function bar(ctx, x, y, w, h, frac, shown, colors) {
  ctx.fillStyle = '#120a1c'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#3a1020'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#ff3048'; ctx.fillRect(x, y, Math.round(w * clamp(shown, 0, 1)), h);
  const fw = Math.round(w * clamp(frac, 0, 1));
  ctx.fillStyle = colors[0]; ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = colors[1]; ctx.fillRect(x, y, fw, 1);
  ctx.fillStyle = colors[2]; ctx.fillRect(x, y + h - 1, fw, 1);
}

export function drawHud(ctx, g, info, T) {
  const p = g.player, v = g.v;
  panel(ctx, 0, 0, W, 21);
  // scores
  drawText(ctx, '1UP', 4, 3, { color: Math.floor(T * 2) % 2 ? '#F4B223' : '#ff8a1e' });
  drawText(ctx, pad6(g.score), 24, 3, { color: '#ffffff' });
  drawText(ctx, 'HI', W - 50, 3, { color: '#F4B223' });
  drawText(ctx, pad6(Math.max(info.hiscore, g.score)), W - 4, 3, { color: '#ffffff', align: 'right' });

  // armor
  drawText(ctx, 'ARMOR', 4, 12, { color: '#9ab0ff' });
  const low = p.armor < p.maxArmor * 0.3;
  bar(ctx, 36, 13, 72, 5, p.armor / p.maxArmor, p.shownArmor / p.maxArmor, low && Math.floor(T * 6) % 2 ? ['#ff8a1e', '#ffd0a0', '#c8402a'] : ['#ffd23a', '#fff6b0', '#c89010']);

  // centre: progress or boss bar
  if (g.boss || g.phase === 'bossWarn') {
    const type = g.boss ? g.boss.type : g.bossQueue[0];
    const name = BOSS_INFO[type].name;
    drawText(ctx, name, W / 2, 3, { color: '#ff3048', align: 'center' });
    const frac = g.boss ? g.boss.hp / g.boss.maxHp : 1;
    bar(ctx, W / 2 - 56, 13, 112, 5, frac, frac, ['#ff3048', '#ffb0b8', '#a0102a']);
  } else if (g.tutorial) {
    drawText(ctx, 'PRACTICE', W / 2, 5, { color: '#F4B223', align: 'center' });
  } else {
    const x0 = 140, w = 120;
    ctx.fillStyle = '#2a2240'; ctx.fillRect(x0, 15, w, 2);
    ctx.fillStyle = '#7dff7a'; ctx.fillRect(x0, 15, Math.round(w * g.progress), 2);
    for (let i = 0; i <= SECTIONS; i++) {
      const x = x0 + (w * i) / SECTIONS;
      const reached = g.progress >= i / SECTIONS - 0.001;
      const label = i === SECTIONS ? '*' : LETTERS[i];
      drawText(ctx, label, Math.round(x), 4, { color: reached ? '#7dff7a' : '#6a6090', align: 'center' });
    }
    const cx = Math.round(x0 + w * g.progress);
    ctx.fillStyle = v.color; ctx.fillRect(cx - 3, 13, 6, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 3, 13, 6, 1);
  }

  // boosts
  drawText(ctx, 'BOOST', 272, 12, { color: '#36e6ff' });
  for (let i = 0; i < p.maxBoosts; i++) {
    ctx.globalAlpha = i < p.boosts ? 1 : 0.2;
    ctx.drawImage(SPR.pickup.boost, 304 + i * 8, 10, 7, 10);
  }
  ctx.globalAlpha = 1;
  // lives
  for (let i = 0; i < Math.min(5, g.lives); i++) ctx.drawImage(SPR.pickup.life, W - 18 - i * 15, 11, 14, 9);

  drawSpeedo(ctx, g, T);

  if (p.chain > 1) drawText(ctx, 'CHAIN x' + p.chain, 4, 24, { color: '#ff3fb4', shadow: '#120a1c' });
  if (info.credits !== undefined && g.phase === 'continue') drawText(ctx, 'CREDITS ' + info.credits, W / 2, H - 10, { align: 'center', color: '#ffffff' });
}

function drawSpeedo(ctx, g, T) {
  const p = g.player, v = g.v;
  const x = 4, y = H - 15, w = 112, h = 6;
  panel(ctx, 0, y - 4, w + 72, 19);
  const kmh = Math.round(p.speed * KMH);
  drawText(ctx, String(kmh).padStart(3, ' '), x, y, { color: '#ffffff' });
  drawText(ctx, 'KM/H', x + 20, y, { color: '#9ab0ff' });
  const bx = x + 46, maxS = v.top * 1.25;
  const segs = 24;
  const ready = p.speed >= v.jumpSpeed;
  for (let i = 0; i < segs; i++) {
    const s0 = (i / segs) * maxS;
    const on = p.speed > s0;
    const col = s0 < v.jumpSpeed ? '#ff8a1e' : s0 < v.top ? '#7dff7a' : '#36e6ff';
    ctx.fillStyle = on ? col : '#2a2240';
    ctx.fillRect(bx + i * 5, y + (on ? 0 : 1), 4, h - (on ? 0 : 2));
  }
  const jx = bx + Math.round((v.jumpSpeed / maxS) * segs * 5) - 1;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(jx, y - 3, 1, h + 5);
  const lampOn = ready && g.player.grounded;
  ctx.fillStyle = lampOn ? '#7dff7a' : p.slowT > 0 && Math.floor(T * 10) % 2 ? '#ff3048' : '#3a3050';
  ctx.fillRect(bx + segs * 5 + 3, y - 2, 22, 10);
  drawText(ctx, 'JUMP', bx + segs * 5 + 14, y, { color: lampOn ? '#0a2a10' : '#120a1c', align: 'center' });
}

export function drawBanner(ctx, g, T) {
  const b = g.banner;
  if (!b) return;
  if (b.warn && Math.floor(T * 6) % 2) { ctx.fillStyle = 'rgba(200,16,46,0.18)'; ctx.fillRect(0, 0, W, H); }
  const img = chromeText(b.title, b.title.length > 9 ? 2 : 3, b.warn ? 'fire' : 'gold');
  const y = 58;
  ctx.drawImage(img, Math.round(W / 2 - img.width / 2), y);
  if (b.sub) drawText(ctx, b.sub, W / 2, y + img.height + 3, { color: '#ffffff', align: 'center', shadow: '#120a1c' });
  if (b.hint) drawText(ctx, b.hint, W / 2, y + img.height + 14, { color: b.color || '#ffd23a', align: 'center', shadow: '#120a1c' });
}

export function drawIntro(ctx, g, T) {
  if (g.phase !== 'intro') return;
  const t = g.phaseT;
  const slide = Math.min(1, t * 3);
  const y = 50;
  ctx.fillStyle = 'rgba(10,4,22,0.75)';
  ctx.fillRect(0, y - 6, W, 66);
  ctx.fillStyle = '#F4B223'; ctx.fillRect(0, y - 6, W * slide, 1); ctx.fillRect(W * (1 - slide), y + 59, W, 1);
  const zt = chromeText(`ZONE ${g.zone + 1}`, 3, 'gold');
  ctx.drawImage(zt, Math.round(W / 2 - zt.width / 2 + (1 - slide) * -200), y - 2);
  drawText(ctx, g.Z.name, W / 2 + (1 - slide) * 200, y + 27, { size: 2, color: '#ffffff', align: 'center', shadow: '#120a1c' });
  drawText(ctx, g.Z.tagline, W / 2, y + 46, { color: '#9ab0ff', align: 'center' });
  if (g.lap > 1) drawText(ctx, `LAP ${g.lap} - HARDER, FASTER`, W / 2, y - 16, { color: '#ff3fb4', align: 'center', shadow: '#120a1c' });
  if (g.zone === 0 && g.lap === 1 && !g.demo) {
    drawText(ctx, say('HOLD RIGHT = GAS   SPACE = JUMP   X = BOOST   Z = FIRE', 'GAS IS AUTOMATIC - HOLD BRAKE TO SLOW DOWN'), W / 2, y + 74, { color: '#F8DF8D', align: 'center', shadow: '#120a1c' });
  }
}

export function drawTally(ctx, g, T) {
  const t = g.tally;
  if (!t) return;
  ctx.fillStyle = 'rgba(10,4,22,0.8)'; ctx.fillRect(60, 40, W - 120, 120);
  ctx.fillStyle = '#F4B223'; ctx.fillRect(60, 40, W - 120, 1); ctx.fillRect(60, 159, W - 120, 1);
  const img = chromeText('ZONE CLEAR!', 2, 'gold');
  ctx.drawImage(img, Math.round(W / 2 - img.width / 2), 46);
  t.rows.forEach((r, i) => {
    if (i >= t.shown) return;
    drawText(ctx, r[0], 76, 76 + i * 14, { color: '#ffffff' });
    drawText(ctx, '+' + r[1], W - 76, 76 + i * 14, { color: '#ffd23a', align: 'right' });
  });
  if (t.done) drawText(ctx, 'SCORE ' + g.score, W / 2, 140, { color: '#7dff7a', align: 'center' });
}

export function drawContinue(ctx, g, info, T) {
  if (g.phase !== 'continue') return;
  ctx.fillStyle = 'rgba(6,1,18,0.6)'; ctx.fillRect(0, 0, W, H);
  const img = chromeText('CONTINUE?', 3, 'fire');
  ctx.drawImage(img, Math.round(W / 2 - img.width / 2), 60);
  const n = Math.max(0, Math.ceil(g.contT));
  const num = chromeText(String(n), 5, 'gold');
  ctx.drawImage(num, Math.round(W / 2 - num.width / 2), 98);
  if (Math.floor(T * 2) % 2) drawText(ctx, say('PRESS ENTER', 'TAP TO CONTINUE'), W / 2, 150, { color: '#ffffff', align: 'center' });
}

export { textWidth };
