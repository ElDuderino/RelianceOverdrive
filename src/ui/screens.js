// Full-screen pages: power-on, boot, brand splash, title, vehicle select, guide, scores, initials.
import { W, H, GROUND, clamp, glowSprite } from '../core/util.js';
import { say } from '../core/platform.js';
import { drawText, chromeText } from '../core/font.js';
import { BRAND, drawBrand } from '../core/brand.js';
import { SPR, scaledSprite } from '../gfx/sprites.js';
import { getBackground, drawScenery, drawForeground, HORIZON, ROAD_BOTTOM } from '../gfx/backgrounds.js';
import { VEHICLES, KMH } from '../game/vehicles.js';
import { ZONES } from '../game/zones.js';

const center = (ctx, img, y) => ctx.drawImage(img, Math.round(W / 2 - img.width / 2), Math.round(y));
const dim = (ctx, a) => { ctx.fillStyle = `rgba(8,2,18,${a})`; ctx.fillRect(0, 0, W, H); };
const blink = (t, r = 2) => Math.floor(t * r) % 2 === 0;

/** Scrolling scenery with a vehicle hopping scripted bollards (title + menus backdrop). */
export function drawCruise(ctx, t, opts = {}) {
  const zone = opts.zone || 'suburbs';
  const speed = 150;
  const camX = t * speed;
  const bg = getBackground(zone);
  drawScenery(ctx, bg, camX, t);
  const R = ZONES.find((z) => z.id === zone)?.road || ZONES[0].road;
  ctx.fillStyle = R.kerb; ctx.fillRect(0, HORIZON, W, 5);
  ctx.fillStyle = R.asphalt; ctx.fillRect(0, HORIZON + 5, W, ROAD_BOTTOM - HORIZON - 5);
  ctx.fillStyle = R.dash; for (let i = -(camX % 48); i < W; i += 48) ctx.fillRect(Math.round(i), HORIZON + 13, 22, 2);
  ctx.fillStyle = R.near; ctx.fillRect(0, ROAD_BOTTOM - 3, W, 3);
  if (opts.car !== false) {
    // bollards every 260px; the car jumps each one
    const gap = 260, carX = 120;
    const kinds = [SPR.deco, SPR.crash[2], SPR.steel, SPR.crash[0]];
    for (let i = Math.floor(camX / gap); i < Math.floor(camX / gap) + 3; i++) {
      const x = Math.round(i * gap - camX + carX + 60);
      const s = kinds[((i % 4) + 4) % 4];
      ctx.drawImage(s, x - s.width / 2, GROUND - s.height + 2);
    }
    const phase = ((camX + 60 + 40) % gap) / gap;
    const air = phase < 0.42 ? Math.sin((phase / 0.42) * Math.PI) * 44 : 0;
    const v = VEHICLES[opts.vehicle ?? Math.floor(t / 8) % VEHICLES.length];
    const body = SPR.vehicle[v.id];
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.fillRect(carX - v.w / 2, GROUND - 1, v.w, 3); ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(carX, GROUND - air - v.h / 2);
    ctx.rotate(air > 0 ? (phase < 0.21 ? -0.18 : 0.15) : 0);
    ctx.drawImage(body, -v.w / 2 - 2, -v.h / 2 - 2);
    const f = Math.floor(camX / 5) % 4;
    for (const [wx, wy, r] of v.wheels) ctx.drawImage(SPR.wheel[r][f], -v.w / 2 + wx - r - 2, -v.h / 2 + wy - r - 2);
    ctx.restore();
  }
  drawForeground(ctx, bg, camX);
}

// ------------------------------------------------------------------ power + boot + brand
export function drawPower(ctx, t) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const a = 0.5 + 0.5 * Math.sin(t * 3);
  drawText(ctx, say('CLICK OR PRESS ANY KEY', 'TAP THE SCREEN'), W / 2, H / 2 - 10, { color: '#36e6ff', align: 'center', alpha: a });
  drawText(ctx, 'TO POWER ON THE CABINET', W / 2, H / 2 + 4, { color: '#8a7ab0', align: 'center' });
  drawText(ctx, 'BEST WITH SOUND ON', W / 2, H - 20, { color: '#4a3a6a', align: 'center' });
}

const BOOT = ['RELIANCE ARCADE SYSTEM BOARD', 'ROM CHECK ........ OK', 'FM SOUND ......... OK', 'SPRITE RAM ....... OK', 'BOLLARDS ......... CRASH-RATED', 'DRIVER ........... READY?'];
export function drawBoot(ctx, t) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (t > 2.5) {
    const cols = ['#ffffff', '#ffd23a', '#36e6ff', '#7dff7a', '#ff4fa0', '#ff3048', '#3a4aff', '#000000'];
    cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect((i * W) / 8, 0, W / 8 + 1, H); });
    drawText(ctx, 'GET READY', W / 2, H / 2 - 7, { size: 2, color: '#000', align: 'center' });
    return;
  }
  const lines = Math.floor(t * 6);
  BOOT.slice(0, lines).forEach((l, i) => drawText(ctx, l, 40, 40 + i * 12, { color: i === 0 ? '#36e6ff' : '#7dff7a' }));
  if (blink(t, 4)) { ctx.fillStyle = '#7dff7a'; ctx.fillRect(40, 40 + Math.min(lines, BOOT.length) * 12, 5, 7); }
}

export function drawBrandSplash(ctx, t, dur = 5) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const a = Math.min(1, t / 0.6, Math.max(0, (dur - t) / 0.6));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = BRAND.castIron; ctx.fillRect(0, 0, W, H);
  drawBrand(ctx, 'logo', W / 2, 56, 200);
  drawText(ctx, 'PRESENTS', W / 2, 140, { color: '#ffffff', align: 'center' });
  drawText(ctx, 'MAKING PLACES PEOPLE WANT TO BE FOR OVER 100 YEARS', W / 2, 196, { color: BRAND.mustardLight, align: 'center' });
  ctx.restore();
}

// ------------------------------------------------------------------ title
export function drawTitle(ctx, t, info) {
  drawCruise(ctx, t, {});
  ctx.fillStyle = 'rgba(8,2,18,0.35)'; ctx.fillRect(0, 0, W, 124);
  drawBrand(ctx, 'logo', W / 2, 8, 96);
  const intro = clamp(t / 0.8, 0, 1);
  const title = chromeText('OVERDRIVE', 5, 'gold');
  const tx = Math.round(W / 2 - title.width / 2 + (1 - intro) * (1 - intro) * -400);
  // speed streaks behind the logo
  ctx.fillStyle = 'rgba(255,210,58,0.35)';
  for (let i = 0; i < 6; i++) ctx.fillRect(Math.round(tx - 40 - ((t * 300 + i * 53) % 90)), 48 + i * 6, 34, 2);
  ctx.drawImage(title, tx, 40);
  const sub = chromeText('CRASH TEST RUN', 2, 'steel');
  if (t > 0.6) center(ctx, sub, 84);
  drawText(ctx, 'A RELIANCE FOUNDRY ARCADE GAME', W / 2, 108, { color: BRAND.mustardLight, align: 'center', shadow: '#120a1c' });
  if (blink(t)) drawText(ctx, say(info.credits > 0 ? 'PRESS ENTER TO START' : 'PRESS ENTER', 'TAP TO START'), W / 2, 126, { size: 1, color: '#ffffff', align: 'center', shadow: '#120a1c' });
  footer(ctx, info);
}

function footer(ctx, info) {
  ctx.fillStyle = 'rgba(8,2,18,0.7)'; ctx.fillRect(0, H - 11, W, 11);
  drawText(ctx, 'HI ' + String(info.hiscore).padStart(6, '0'), 4, H - 9, { color: '#F4B223' });
  drawText(ctx, 'CREDITS ' + info.credits, W - 4, H - 9, { color: '#ffffff', align: 'right' });
}

// ------------------------------------------------------------------ select
export function drawSelect(ctx, t, sel, info, attract = false) {
  ctx.fillStyle = '#0a0418'; ctx.fillRect(0, 0, W, H);
  // diagonal stripes backdrop
  ctx.fillStyle = '#140a2c';
  for (let i = -H; i < W; i += 24) { ctx.beginPath(); ctx.moveTo(i + ((t * 20) % 24), 0); ctx.lineTo(i + 12 + ((t * 20) % 24), 0); ctx.lineTo(i + 12 + H + ((t * 20) % 24), H); ctx.lineTo(i + H + ((t * 20) % 24), H); ctx.fill(); }
  center(ctx, chromeText(attract ? 'THE GARAGE' : 'SELECT YOUR RIDE', 2, 'gold'), 6);
  const v = VEHICLES[sel.index];
  // portrait on a glowing turntable
  ctx.globalCompositeOperation = 'lighter';
  const gl = glowSprite(v.color, 70);
  ctx.drawImage(gl, 100 - 70, 112 - 70);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#1c1038'; ctx.beginPath(); ctx.ellipse(100, 140, 84, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = BRAND.mustardBright; ctx.fillRect(18, 140, 164, 1);
  const big = scaledSprite(SPR.vehicle[v.id], 3);
  const bob = Math.round(Math.sin(t * 3) * 1.5);
  ctx.drawImage(big, Math.round(100 - big.width / 2), Math.round(140 - big.height + 6 + bob));
  for (const [wx, wy, r] of v.wheels) {
    const ws = scaledSprite(SPR.wheel[r][Math.floor(t * 10) % 4], 3);
    ctx.drawImage(ws, Math.round(100 - big.width / 2 + (wx - r) * 3), Math.round(140 - big.height + 6 + bob + (wy - r) * 3));
  }
  // stats
  const x = 210;
  drawText(ctx, v.name, x, 34, { size: 2, color: '#ffffff', shadow: '#120a1c' });
  drawText(ctx, v.tag, x, 52, { color: BRAND.mustardBright });
  const stats = [['SPEED', v.stats.speed], ['ACCEL', v.stats.accel], ['JUMP', v.stats.jump], ['ARMOR', v.stats.armor]];
  stats.forEach(([n, val], i) => {
    drawText(ctx, n, x, 66 + i * 11, { color: '#9ab0ff' });
    for (let s = 0; s < 5; s++) {
      ctx.fillStyle = s < val ? (s < 2 ? '#7dff7a' : s < 4 ? '#ffd23a' : '#ff3048') : '#2a2240';
      ctx.fillRect(x + 40 + s * 14, 66 + i * 11, 12, 6);
    }
  });
  drawText(ctx, 'TOP ' + Math.round(v.top * KMH) + ' KM/H   JUMP AT ' + Math.round(v.jumpSpeed * KMH), x, 112, { color: '#ffffff' });
  v.blurb.forEach((l, i) => drawText(ctx, l, x, 126 + i * 10, { color: '#c8c0e0' }));
  // the line-up
  VEHICLES.forEach((vv, i) => {
    const cx = 52 + i * 99, cy = 186;
    const on = i === sel.index;
    ctx.fillStyle = on ? 'rgba(255,210,58,0.18)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(cx - 44, cy - 24, 88, 34);
    if (on) {
      ctx.fillStyle = blink(t, 6) ? '#ffd23a' : '#ff8a1e';
      ctx.fillRect(cx - 44, cy - 24, 88, 1); ctx.fillRect(cx - 44, cy + 9, 88, 1); ctx.fillRect(cx - 44, cy - 24, 1, 34); ctx.fillRect(cx + 43, cy - 24, 1, 34);
      drawText(ctx, '1P', cx - 40, cy - 21, { color: '#ffd23a' });
    }
    const s = SPR.vehicle[vv.id];
    ctx.drawImage(s, Math.round(cx - s.width / 2), Math.round(cy + 6 - s.height));
    for (const [wx, wy, r] of vv.wheels) ctx.drawImage(SPR.wheel[r][0], Math.round(cx - s.width / 2 + wx - r), Math.round(cy + 6 - s.height + wy - r));
    drawText(ctx, vv.name.split(' ')[0], cx, cy + 13, { color: on ? '#ffffff' : '#7a7090', align: 'center' });
  });
  if (!attract) {
    drawText(ctx, say('LEFT/RIGHT TO CHOOSE   ENTER OR SPACE TO DRIVE', 'TAP A CAR TO CHOOSE   TAP IT AGAIN TO DRIVE'), W / 2, H - 10, { color: '#8a7ab0', align: 'center' });
    const n = Math.max(0, Math.ceil(sel.timer));
    drawText(ctx, String(n).padStart(2, '0'), W - 8, 8, { size: 2, color: n <= 3 ? '#ff3048' : '#ffffff', align: 'right' });
  } else footer(ctx, info);
}

// ------------------------------------------------------------------ guide
export function drawGuide(ctx, t, info) {
  drawCruise(ctx, t * 0.6, { car: false });
  dim(ctx, 0.72);
  center(ctx, chromeText('KNOW YOUR BOLLARDS', 2, 'gold'), 6);
  const cols = [
    { spr: SPR.deco, title: 'DECORATIVE', col: BRAND.mustardLight, lines: ['SMASHES APART', 'SMALL ARMOR HIT', 'SLIGHT SLOWDOWN'] },
    { spr: SPR.steel, title: 'NON-RATED', col: BRAND.mustardBright, lines: ['BENDS OVER', 'MEDIUM HIT', 'BIG SLOWDOWN'] },
    { spr: SPR.crash[2], title: 'CRASH-RATED', col: BRAND.vermilionLight, lines: ['STOPS YOU DEAD', 'HEAVY HIT', 'JUMP IT!'] },
  ];
  cols.forEach((c, i) => {
    const cx = 72 + i * 128;
    const big = scaledSprite(c.spr, 3);
    const appear = clamp((t - 0.3 - i * 0.4) * 3, 0, 1);
    ctx.globalAlpha = appear;
    ctx.drawImage(big, Math.round(cx - big.width / 2), 118 - big.height);
    drawText(ctx, c.title, cx, 124, { color: c.col, align: 'center' });
    c.lines.forEach((l, j) => drawText(ctx, l, cx, 136 + j * 9, { color: '#ffffff', align: 'center' }));
    ctx.globalAlpha = 1;
  });
  drawText(ctx, 'K4  K8  K12: MORE STRIPES, MORE STOPPING POWER', W / 2, 172, { color: BRAND.vermilionLight, align: 'center' });
  drawText(ctx, 'GET PAST THE JUMP LINE ON THE SPEEDO TO CLEAR A BOLLARD', W / 2, 186, { color: '#7dff7a', align: 'center' });
  drawText(ctx, say('ARROWS: GAS/BRAKE  SPACE: JUMP  X: BOOST  Z: FIRE', 'LEFT THUMB: BRAKE, FIRE   RIGHT THUMB: JUMP, BOOST'), W / 2, 200, { color: '#c8c0e0', align: 'center' });
  footer(ctx, info);
}

// ------------------------------------------------------------------ enemies page
export function drawFoes(ctx, t, info) {
  drawCruise(ctx, t * 0.6, { car: false, zone: 'neon' });
  dim(ctx, 0.72);
  center(ctx, chromeText('THE DREADLIGHT SYNDICATE', 2, 'fire'), 6);
  const rows = [
    [SPR.hornet, 'HORNET', say('DROPS BOMBS ON YOUR HEAD. SHOOT IT (Z)', 'DROPS BOMBS ON YOUR HEAD. SHOOT IT')],
    [SPR.mule, 'MULE', 'DROPS BOLLARDS IN YOUR PATH'],
    [SPR.raider, 'RAIDER', 'RAMS FROM BEHIND. CANT JUMP...'],
  ];
  rows.forEach(([s, n, d], i) => {
    const y = 34 + i * 30;
    const x0 = 30 + (64 - s.width) / 2;
    ctx.drawImage(s, x0, y);
    if (s === SPR.raider) for (const wx of [9, 33]) ctx.drawImage(SPR.wheel[5][0], x0 + wx - 3, y + 12);
    drawText(ctx, n, 110, y + 2, { color: '#ff5f7a' });
    drawText(ctx, d, 110, y + 12, { color: '#ffffff' });
  });
  drawText(ctx, 'AND WAITING AT THE END OF EACH ZONE:', W / 2, 130, { color: '#F4B223', align: 'center' });
  const bosses = [[SPR.skyhook, 'SKYHOOK'], [SPR.juggernaut, 'JUGGERNAUT'], [SPR.ripper, 'THE RIPPER']];
  bosses.forEach(([s, n], i) => {
    const cx = 72 + i * 128;
    const sc = Math.min(1, 100 / s.width);
    const x0 = Math.round(cx - (s.width * sc) / 2), y0 = Math.round(190 - s.height * sc);
    ctx.drawImage(s, x0, y0, Math.round(s.width * sc), Math.round(s.height * sc));
    if (s === SPR.juggernaut) for (const wx of [18, 48, 78]) ctx.drawImage(SPR.jugWheel[0], Math.round(x0 + (wx - 10) * sc), Math.round(y0 + 36 * sc), Math.round(24 * sc), Math.round(24 * sc));
    drawText(ctx, n, cx, 196, { color: '#ffffff', align: 'center' });
  });
  footer(ctx, info);
}

// ------------------------------------------------------------------ scores + initials
export function drawScores(ctx, t, info, scores, highlight = -1) {
  drawCruise(ctx, t * 0.5, { car: false, zone: 'airport' });
  dim(ctx, 0.7);
  center(ctx, chromeText('BEST DRIVERS', 2, 'gold'), 8);
  drawText(ctx, 'RANK  SCORE   NAME  ZONE', W / 2, 32, { color: '#9ab0ff', align: 'center' });
  scores.forEach((s, i) => {
    const y = 46 + i * 15;
    const col = i === highlight ? (blink(t, 6) ? '#ffd23a' : '#ffffff') : i === 0 ? '#ffd23a' : '#ffffff';
    const rank = ['1ST', '2ND', '3RD'][i] || (i + 1) + 'TH';
    drawText(ctx, `${rank.padEnd(4)}  ${String(s.score).padStart(6, '0')}  ${s.name}   ${s.zone}`, W / 2, y, { color: col, align: 'center' });
  });
  footer(ctx, info);
}

export const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!$ ';

export function drawInitials(ctx, t, entry) {
  drawCruise(ctx, t * 0.5, { car: false });
  dim(ctx, 0.72);
  center(ctx, chromeText('NEW HIGH SCORE!', 3, 'gold'), 14);
  drawText(ctx, String(entry.score).padStart(6, '0'), W / 2, 52, { size: 2, color: '#ffd23a', align: 'center', shadow: '#3a1a00' });
  drawText(ctx, 'ENTER YOUR INITIALS', W / 2, 78, { color: '#36e6ff', align: 'center' });
  for (let i = 0; i < 3; i++) {
    const x = W / 2 - 48 + i * 36;
    const active = i === entry.pos;
    ctx.fillStyle = active ? 'rgba(255,63,180,0.25)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, 94, 24, 32);
    ctx.fillStyle = active ? '#ff3fb4' : '#4a3a6a';
    ctx.fillRect(x, 125, 24, 2);
    if (!active || blink(t, 4) || entry.pos > 2) drawText(ctx, entry.chars[i], x + 12, 100, { size: 3, color: '#ffffff', align: 'center', shadow: '#5a1a8a' });
  }
  drawText(ctx, say('UP/DOWN CHANGE  ENTER NEXT  OR JUST TYPE', ''), W / 2, 150, { color: '#8a7ab0', align: 'center' });
}

export function drawPaused(ctx, t) {
  dim(ctx, 0.55);
  center(ctx, chromeText('PAUSED', 3, 'gold'), 80);
  drawText(ctx, say('P TO RESUME   M MUTE   V CRT FILTER   F FULLSCREEN', 'TAP TO RESUME'), W / 2, 120, { color: '#c8c0e0', align: 'center' });
}

export function drawDemoOverlay(ctx, t, info) {
  if (blink(t)) drawText(ctx, say('DEMO - PRESS ENTER TO PLAY', 'DEMO - TAP TO PLAY'), W / 2, 30, { color: '#ffffff', align: 'center', shadow: '#120a1c' });
}
