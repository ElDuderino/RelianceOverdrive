// Draws the world: scenery, road, bollards, vehicles, enemies, effects.
import { W, H, GROUND, makeCanvas, glowSprite, clamp } from '../core/util.js';
import { SPR } from '../gfx/sprites.js';
import { flashOf, kit } from '../gfx/art.js';
import { getBackground, drawScenery, drawForeground, HORIZON, ROAD_BOTTOM } from '../gfx/backgrounds.js';
import { drawText } from '../core/font.js';
import { drawHeliRotors } from './bosses.js';
import { TAGS } from './game.js';
import { LETTERS, SECTIONS } from './zones.js';

const comp = makeCanvas(80, 60);
const cctx = comp.getContext('2d');

export function renderWorld(ctx, g, T) {
  const camX = Math.round(g.camX);
  const bg = getBackground(g.Z.id);
  drawScenery(ctx, bg, camX, T, g.lightning);
  if (g.Z.weather === 'storm' && g.lightning > 0.6) drawBolt(ctx, T);
  drawRoad(ctx, g, camX, T);
  drawSigns(ctx, g, camX, T);

  for (const r of g.ramps) ctx.drawImage(SPR.ramp, Math.round(r.x - camX) - 2, GROUND - 20 - 2);
  for (const c of g.craters) { const s = SPR.crater[c.size]; ctx.drawImage(s, Math.round(c.x - camX - s.width / 2), GROUND - 6); }

  // landing markers for anything falling
  for (const f of g.falling) {
    const gy = GROUND - f.y;
    const tRem = (-f.vy + Math.sqrt(Math.max(0, f.vy * f.vy + 2 * 820 * gy))) / 820;
    const lx = Math.round(f.x + f.vx * tRem * 0.85 - camX);
    if (Math.floor(T * 10) % 2) { ctx.fillStyle = '#ff1744'; ctx.fillRect(lx - 5, GROUND - 1, 10, 2); ctx.fillRect(lx - 1, GROUND - 4, 2, 6); }
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.fillRect(lx - 6, GROUND, 12, 2); ctx.globalAlpha = 1;
  }

  // ground bosses sit behind the action
  if (g.boss && g.boss.type !== 'skyhook') g.boss.draw(ctx, g, T);

  for (const b of g.bollards) drawBollard(ctx, b, camX, T);
  for (const k of g.pickups) drawPickup(ctx, k, camX, T);
  for (const r of g.raiders) drawRaider(ctx, r, camX, T);

  drawPlayer(ctx, g, camX, T);
  drawCrane(ctx, g, camX, T);

  for (const h of g.helis) {
    const sx = Math.round(h.x - camX);
    ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; ctx.fillRect(sx - 14, GROUND - 1, 28, 2); ctx.globalAlpha = 1;
    ctx.drawImage(h.flash > 0 ? flashOf(h.spr) : h.spr, sx - h.w / 2 - 2, Math.round(h.y) - 2);
    drawHeliRotors(ctx, h, sx, T);
  }
  if (g.boss && g.boss.type === 'skyhook') g.boss.draw(ctx, g, T);

  for (const f of g.falling) {
    const sx = Math.round(f.x - camX), y = Math.round(f.y);
    if (f.kind === 'bomb') ctx.drawImage(SPR.bomb, sx - 5, y - 12);
    else {
      const spr = f.what === 'crash' ? SPR.crash[1] : f.what === 'steel' ? SPR.steel : f.what === 'deco' ? SPR.deco : f.what === 'rock' ? null : SPR.crate;
      if (!spr) { const k = kit(ctx); k.C(sx, y - 5, 6, '#5a4636'); k.C(sx - 1, y - 6, 3, '#8a6e56'); continue; }
      if (f.thrown) {
        ctx.save(); ctx.translate(sx, y - spr.height / 2); ctx.rotate(f.t * f.spin);
        ctx.drawImage(spr, -spr.width / 2, -spr.height / 2); ctx.restore();
      } else ctx.drawImage(spr, sx - spr.width / 2, y - spr.height);
    }
  }

  for (const s of g.shots) {
    const sx = Math.round(s.x - camX), y = Math.round(s.y);
    if (s.kind === 'fwd') {
      ctx.fillStyle = '#ff8a1e'; ctx.fillRect(sx - 7, y, 6, 1);
      ctx.fillStyle = '#fff6c8'; ctx.fillRect(sx - 2, y - 1, 4, 2);
      continue;
    }
    ctx.globalCompositeOperation = 'lighter';
    const gl = glowSprite('#ffd23a', 6); ctx.drawImage(gl, sx - 6, y - 6);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff6c8'; ctx.fillRect(sx - 1, y - 2, 3, 4);
    ctx.fillStyle = '#F4B223'; ctx.fillRect(sx - 1, y + 2, 3, 2);
  }

  g.particles.draw(ctx, camX);
  drawTags(ctx, g, camX, T);
  drawPopTexts(ctx, g, camX);
  if (g.Z.weather === 'storm') drawRain(ctx, T, g.player.speed);
  drawForeground(ctx, bg, camX);
}

// ------------------------------------------------------------------ road
function drawRoad(ctx, g, camX, T) {
  const R = g.Z.road;
  ctx.fillStyle = R.kerbDark; ctx.fillRect(0, HORIZON, W, 2);
  ctx.fillStyle = R.kerb; ctx.fillRect(0, HORIZON + 2, W, 3);
  ctx.fillStyle = R.asphalt; ctx.fillRect(0, HORIZON + 5, W, ROAD_BOTTOM - HORIZON - 5);
  ctx.fillStyle = R.asphaltHi; ctx.fillRect(0, HORIZON + 5, W, 2);
  // seams and specks scroll with the road
  const off = camX;
  ctx.fillStyle = R.asphaltHi;
  for (let i = -(off % 96); i < W; i += 96) ctx.fillRect(Math.round(i), HORIZON + 8, 1, ROAD_BOTTOM - HORIZON - 10);
  for (let i = -(off % 37); i < W; i += 37) ctx.fillRect(Math.round(i), HORIZON + 11 + ((i + off) % 3), 2, 1);
  // lane dashes
  ctx.fillStyle = R.dash;
  for (let i = -(off % 48); i < W; i += 48) ctx.fillRect(Math.round(i), HORIZON + 13, 22, 2);
  ctx.fillStyle = R.near; ctx.fillRect(0, ROAD_BOTTOM - 3, W, 3);
  ctx.fillStyle = R.kerbDark; ctx.fillRect(0, ROAD_BOTTOM - 1, W, 1);
  if (g.Z.weather === 'storm') { // wet sheen
    ctx.fillStyle = 'rgba(160,140,220,0.08)';
    for (let i = -((off * 0.5) % 60); i < W; i += 60) ctx.fillRect(Math.round(i), GROUND + 2, 30, 1);
  }
}

function drawSigns(ctx, g, camX, T) {
  if (g.tutorial) return;
  for (let i = 0; i <= SECTIONS; i++) {
    const x = Math.round(g.zoneStart + i * g.sectionLen - camX);
    if (x < -30 || x > W + 30) continue;
    const label = i === 0 ? 'START' : i === SECTIONS ? 'ZONE' : LETTERS[i];
    ctx.fillStyle = '#2a2a34'; ctx.fillRect(x - 1, HORIZON - 40, 3, 42);
    const w = label.length * 6 + 8;
    ctx.fillStyle = '#120a1c'; ctx.fillRect(x - w / 2 - 1, HORIZON - 56, w + 2, 18);
    ctx.fillStyle = i === SECTIONS ? '#c8102e' : '#0047BA'; ctx.fillRect(x - w / 2, HORIZON - 55, w, 16);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - w / 2, HORIZON - 55, w, 1);
    drawText(ctx, label, x, HORIZON - 50, { color: '#ffffff', align: 'center' });
  }
}

// ------------------------------------------------------------------ objects
function drawBollard(ctx, b, camX, T) {
  const sx = Math.round(b.x - camX);
  if (sx < -30 || sx > W + 30) return;
  ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.fillRect(sx - b.w / 2 - 1, GROUND - 1, b.w + 4, 2); ctx.globalAlpha = 1;
  let spr;
  if (b.state === 'broken') { if (b.kind === 'deco') ctx.drawImage(SPR.decoStub, sx - 7, GROUND - 14); return; }
  if (b.state === 'bent') { ctx.drawImage(SPR.steelBent, sx - 6, GROUND - 14); return; }
  if (b.kind === 'deco') spr = SPR.deco;
  else if (b.kind === 'steel') spr = SPR.steel;
  else if (b.kind === 'crate') spr = SPR.crate;
  else if (b.kind === 'crash') spr = SPR.crash[b.rating - 1];
  else if (b.kind === 'retract') {
    ctx.drawImage(SPR.sleeve, sx - 11, GROUND - 3);
    const h = b.h;
    if (h > 0) {
      const s = b.heldT > 0 && Math.floor(T * 20) % 2 ? flashOf(SPR.retract) : SPR.retract;
      ctx.drawImage(s, 0, 0, s.width, h + 2, sx - s.width / 2, GROUND - h - 2, s.width, h + 2);
    }
    // status light
    ctx.fillStyle = b.up > 0.5 ? '#ff1744' : '#7dff7a';
    ctx.fillRect(sx + 8, GROUND - 2, 2, 2);
    return;
  }
  if (b.heldT > 0 && Math.floor(T * 20) % 2) spr = flashOf(spr);
  ctx.drawImage(spr, sx - spr.width / 2, GROUND - spr.height + 2);
}

function drawPickup(ctx, k, camX, T) {
  const sx = Math.round(k.x - camX);
  if (sx < -20 || sx > W + 20) return;
  const spr = SPR.pickup[k.kind];
  const y = Math.round(GROUND - k.alt - spr.height + Math.sin(k.t * 4) * 2);
  ctx.globalCompositeOperation = 'lighter';
  const col = k.kind === 'boost' ? '#36e6ff' : k.kind === 'wrench' ? '#7dff7a' : '#ffd23a';
  const gl = glowSprite(col, 12 + Math.sin(k.t * 6) * 2);
  ctx.drawImage(gl, sx - gl.width / 2, y + spr.height / 2 - gl.height / 2);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(spr, sx - spr.width / 2, y);
}

function drawRaider(ctx, r, camX, T) {
  const sx = Math.round(r.x - camX);
  if (sx < -60 || sx > W + 60) return;
  const top = GROUND - 24 - r.alt;
  ctx.drawImage(r.wreck ? flashOf(r.spr, '#2a2232') : r.spr, sx - 23, top);
  const f = Math.floor(r.x / 8) % 4;
  for (const wx of [9, 33]) ctx.drawImage(SPR.wheel[5][r.wreck ? 0 : f], sx - 23 + wx - 5, GROUND - 12);
  if (!r.wreck && r.state === 'ram') { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowSprite('#ff1744', 10), sx + 10, top + 2); ctx.globalCompositeOperation = 'source-over'; }
}

// ------------------------------------------------------------------ player
function drawPlayer(ctx, g, camX, T) {
  const p = g.player, v = g.v;
  if (p.state === 'dead') return;
  if (p.invuln > 0 && p.invuln < 5 && p.state === 'drive' && Math.floor(T * 16) % 2) return;
  const body = SPR.vehicle[v.id];
  const cw = body.width, ch = body.height;
  cctx.clearRect(0, 0, comp.width, comp.height);
  const ox = Math.round((comp.width - cw) / 2), oy = Math.round((comp.height - ch) / 2);
  const bob = p.grounded && p.speed > 20 ? (Math.floor(p.wheel / 11) % 2) : 0;
  cctx.drawImage(p.hurtT > 0.15 ? flashOf(body) : body, ox, oy + (p.grounded ? bob : -1));
  const f = Math.floor(p.wheel / 5) % 4;
  for (const [wx, wy, r] of v.wheels) cctx.drawImage(SPR.wheel[r][f], ox + 2 + wx - r - 2, oy + 2 + wy - r - 2);

  const cx = Math.round(p.x - camX);
  const bottom = Math.round(GROUND - p.alt);
  // shadow on the road
  const sh = clamp(1 - p.alt / 140, 0.3, 1);
  ctx.globalAlpha = 0.4 * sh; ctx.fillStyle = '#000';
  ctx.fillRect(Math.round(cx - (v.w / 2) * sh), GROUND - 1, Math.round(v.w * sh), 3);
  ctx.globalAlpha = 1;
  const rot = p.pitch - (p.flipping ? p.flip : 0);
  const centerY = bottom - v.h / 2;
  ctx.save();
  ctx.translate(cx, centerY);
  if (rot) ctx.rotate(rot);
  ctx.drawImage(comp, -comp.width / 2, -(oy + 2 + v.h / 2));
  ctx.restore();
  if (p.boostT > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const gl = glowSprite('#36e6ff', 14);
    ctx.drawImage(gl, cx - v.w / 2 - 16, centerY - 12);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(200,240,255,0.5)';
    for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(cx - v.w / 2 - 30 - ((T * 600 + i * 37) % 60)), centerY - 8 + i * 5, 16, 1);
  }
}

function drawCrane(ctx, g, camX, T) {
  const hp = g.hookPos();
  if (!hp) return;
  const p = g.player, v = g.v;
  const x = Math.round(hp.x - camX), y = Math.round(hp.y);
  ctx.fillStyle = '#2a2a30'; ctx.fillRect(x - 1, -2, 1, y + 2); ctx.fillStyle = '#6a6f7a'; ctx.fillRect(x, -2, 1, y + 2);
  ctx.drawImage(SPR.hook, x - 9, y - 6);
  if (p.crane && p.crane.t > 0.7) {
    const roof = Math.round(GROUND - p.alt - v.h + 4);
    ctx.strokeStyle = '#dfe4ea'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.lineTo(x - v.w / 2 + 6, roof); ctx.moveTo(x, y + 10); ctx.lineTo(x + v.w / 2 - 6, roof); ctx.stroke();
  }
  if (p.crane && p.crane.t > 0.6 && p.crane.t < 2) {
    drawText(ctx, 'RELIANCE RECOVERY', x, y - 18, { color: '#F4B223', align: 'center', shadow: '#120a1c' });
  }
}

// ------------------------------------------------------------------ labels + effects
function drawTags(ctx, g, camX, T) {
  // the first time each hazard type appears, label it
  const visible = (x) => x - camX > 150 && x - camX < W - 20;
  const p = g.player;
  const consider = (kind, obj) => {
    if (TAGS[kind] && !g.seen.has(kind) && visible(obj.x)) { g.seen.add(kind); obj.tag = kind; }
  };
  for (const b of g.bollards) if (b.state === 'up') { if (b.tag === 'row3' && !g.seen.has('row3')) { if (visible(b.x)) g.seen.add('row3'); else b.tagPending = true; } else consider(b.kind, b); }
  for (const c of g.craters) consider('crater', c);
  for (const r of g.ramps) consider('ramp', r);
  for (const k of g.pickups) if (k.kind === 'boost') consider('boost', k);
  const draw = (obj, kind, topY) => {
    if (obj.x < p.x - 10 || !TAGS[kind]) return;
    const [a, b, col] = TAGS[kind];
    const sx = Math.round(obj.x - camX);
    const w = Math.max(a.length, b.length) * 6 + 8;
    const bx = clamp(sx - w / 2, 2, W - w - 2), by = topY - 30;
    ctx.fillStyle = 'rgba(10,4,20,0.82)'; ctx.fillRect(bx, by, w, 21);
    ctx.fillStyle = col; ctx.fillRect(bx, by, w, 1); ctx.fillRect(bx, by + 20, w, 1);
    drawText(ctx, a, bx + w / 2, by + 3, { color: col, align: 'center' });
    drawText(ctx, b, bx + w / 2, by + 12, { color: '#ffffff', align: 'center' });
    if (Math.floor(T * 4) % 2) { ctx.fillStyle = col; ctx.fillRect(sx - 1, by + 22, 3, 3); ctx.fillRect(sx, by + 25, 1, 2); }
  };
  for (const b of g.bollards) {
    if (b.tag && b.tag !== 'row3' && b.state === 'up') draw(b, b.tag, GROUND - b.fullH);
    if (b.tag === 'row3' && g.seen.has('row3') && b.state === 'up') draw(b, 'row3', GROUND - b.fullH - 4);
  }
  for (const c of g.craters) if (c.tag) draw(c, 'crater', GROUND - 4);
  for (const r of g.ramps) if (r.tag) draw({ x: r.x + 23 }, 'ramp', GROUND - 20);
  for (const k of g.pickups) if (k.tag) draw(k, 'boost', GROUND - k.alt - 14);
}

function drawPopTexts(ctx, g, camX) {
  for (const t of g.particles.texts) {
    const a = t.t > t.life - 0.25 ? (t.life - t.t) / 0.25 : 1;
    drawText(ctx, t.text, Math.round(t.x - camX), Math.round(t.y), { color: t.color, align: 'center', shadow: '#120a1c', alpha: a, size: t.big && t.text.length < 14 ? 2 : 1 });
  }
}

function drawRain(ctx, T, speed) {
  ctx.strokeStyle = 'rgba(170,170,220,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  const drift = 6 + speed * 0.02;
  for (let i = 0; i < 90; i++) {
    const x = ((i * 53 + T * (300 + speed)) % (W + 40)) - 20;
    const y = ((i * 97 + T * 520) % (H + 20)) - 10;
    ctx.moveTo(W - x, y); ctx.lineTo(W - x - drift, y + 8);
  }
  ctx.stroke();
}

function drawBolt(ctx, T) {
  const seed = Math.floor(T * 3);
  let x = 60 + ((seed * 137) % 280), y = 0;
  ctx.strokeStyle = '#f0e8ff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y);
  for (let i = 0; i < 8; i++) { x += ((seed * (i + 3) * 71) % 25) - 12; y += 16; ctx.lineTo(x, y); }
  ctx.stroke();
}
