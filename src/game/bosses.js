// The three Syndicate war machines. Each boss: update(g, dt), draw(ctx, g, T), shot(g, s) -> bool.
import { say } from '../core/platform.js';
import { GROUND, W, rand, clamp, approach, lerp } from '../core/util.js';
import { SPR } from '../gfx/sprites.js';
import { flashOf, kit } from '../gfx/art.js';

export const BOSS_INFO = {
  skyhook: { name: 'SKYHOOK', sub: 'HEAVY-LIFT GUNSHIP', hint: say('SHOOT IT DOWN (Z) - DODGE THE DROPS', 'SHOOT IT DOWN - DODGE THE DROPS') },
  juggernaut: { name: 'JUGGERNAUT', sub: 'ARMORED RAM TRUCK', hint: 'IT CANT JUMP - LURE IT INTO CRASH-RATED BOLLARDS' },
  ripper: { name: 'THE RIPPER', sub: 'BOLLARD-EATING EXCAVATOR', hint: say('SHOOT THE BUCKET (Z) - JUMP WHAT IT THROWS', 'SHOOT THE BUCKET - JUMP WHAT IT THROWS') },
};

function rotor(ctx, x, y, half, T, col = '#c8c8d8') {
  const k = Math.abs(Math.sin(T * 40));
  ctx.fillStyle = col;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(Math.round(x - half * k), Math.round(y), Math.round(half * 2 * k), 1);
  ctx.globalAlpha = 0.35;
  ctx.fillRect(Math.round(x - half), Math.round(y), Math.round(half * 2), 1);
  ctx.globalAlpha = 1;
}

export function drawHeliRotors(ctx, e, sx, T) {
  if (e.type === 'hornet') rotor(ctx, sx + 16 - e.w / 2 + 2, e.y, 20, T);
  else { rotor(ctx, sx + 12 - e.w / 2 + 2, e.y + 1, 22, T); rotor(ctx, sx + 51 - e.w / 2 + 2, e.y + 1, 22, T + 0.3); }
}

// ------------------------------------------------------------------ SKYHOOK
class Skyhook {
  constructor(g, hp) {
    this.type = 'skyhook'; this.hp = hp; this.maxHp = hp;
    this.scr = W + 80; this.x = g.camX + this.scr; this.y = 34; this.t = 0; this.state = 'enter'; this.flash = 0;
    this.attackT = 2.5; this.queue = 0; this.qT = 0; this.alive = true; this.dieT = 0;
    this.sx = 236;
  }
  get box() { return { x0: this.x - 60, x1: this.x + 60, y0: this.y + 8, y1: this.y + 38 }; }
  update(g, dt) {
    const p = g.player;
    this.t += dt; this.flash = Math.max(0, this.flash - dt);
    const angry = this.hp < this.maxHp * 0.5;
    const screenX = this.scr;
    if (this.state === 'dying') {
      this.dieT += dt;
      this.y += dt * 40 * (1 + this.dieT);
      this.scr -= dt * 30; this.x = g.camX + this.scr;
      if (Math.random() < dt * 16) g.particles.explosion(this.x + rand(-50, 50), this.y + rand(10, 36), 0.8);
      if (this.y > GROUND - 30) { g.particles.explosion(this.x, GROUND - 10, 3); g.bossDefeated(this); this.alive = false; }
      return;
    }
    let target = this.sx;
    if (this.state === 'enter') { target = this.sx; if (Math.abs(screenX - this.sx) < 6) { this.state = 'hover'; } }
    else if (this.state === 'bombrun') target = 120;
    const nx = approach(screenX, target + Math.sin(this.t * 0.9) * 26, (this.state === 'bombrun' ? 120 : 80) * dt);
    this.scr = nx; this.x = g.camX + nx;
    this.y = 34 + Math.sin(this.t * 1.7) * 6;
    if (this.state === 'enter') return;

    // attacks
    if (this.queue > 0) {
      this.qT -= dt;
      if (this.qT <= 0) {
        this.queue--;
        this.qT = this.state === 'bombrun' ? 0.45 : 0.13;
        if (this.state === 'bombrun') g.spawnBomb(this.x, this.y + 36, p.speed);
        else g.spawnDrop(this.x + 10, this.y + 38, p.speed, 'crash');
        if (this.queue === 0) { this.state = 'hover'; this.attackT = angry ? rand(1.6, 2.4) : rand(2.4, 3.4); }
      }
      return;
    }
    this.attackT -= dt;
    if (this.attackT <= 0 && nx > 180) {
      if (Math.random() < 0.55) { this.state = 'row'; this.queue = g.zone >= 3 || angry ? 3 : 2; this.qT = 0.5; g.sfx.whistle(); }
      else { this.state = 'bombrun'; this.queue = angry ? 4 : 3; this.qT = 0.9; }
    }
  }
  shot(g, s) {
    const b = this.box;
    if (this.state === 'dying' || this.state === 'enter') return false;
    if (s.x < b.x0 || s.x > b.x1 || s.y < b.y0 || s.y > b.y1) return false;
    this.hp--; this.flash = 0.06;
    g.particles.sparks(s.x, s.y, 4, '#ffffff', 90);
    g.sfx.hit();
    if (this.hp <= 0) { this.state = 'dying'; g.sfx.explosion(true); g.shake = 8; }
    return true;
  }
  draw(ctx, g, T) {
    const sx = Math.round(this.x - g.camX), y = Math.round(this.y);
    const spr = this.flash > 0 ? flashOf(SPR.skyhook) : SPR.skyhook;
    ctx.drawImage(spr, sx - 64, y);
    rotor(ctx, sx - 64 + 24, y + 3, 40, T);
    rotor(ctx, sx - 64 + 94, y + 3, 40, T + 0.4);
    if (this.state === 'row' || this.state === 'bombrun') {
      ctx.fillStyle = Math.floor(T * 10) % 2 ? '#ff1744' : '#ffd23a';
      ctx.fillRect(sx - 6, y + 38, 12, 2);
    }
    if (this.hp < this.maxHp * 0.5 && Math.random() < 0.3) g.particles.smoke(this.x + rand(-40, 40), y + 20, 1, '#3a3448');
  }
}

// ------------------------------------------------------------------ JUGGERNAUT
class Juggernaut {
  constructor(g, hp) {
    this.type = 'juggernaut'; this.hp = hp; this.maxHp = hp;
    this.x = g.camX - 160; this.speed = g.player.speed + 120; this.state = 'enter'; this.t = 0;
    this.flash = 0; this.alive = true; this.wheel = 0; this.dieT = 0; this.w = 100;
  }
  get front() { return this.x + 50; }
  update(g, dt) {
    const p = g.player;
    this.t += dt; this.flash = Math.max(0, this.flash - dt);
    const ps = Math.max(p.speed, 60);
    let target = ps;
    const screenX = this.x - g.camX;
    switch (this.state) {
      case 'enter': target = ps + 140; if (screenX > 20) { this.state = 'chase'; this.t = 0; this.next = rand(2.5, 4); } break;
      case 'chase': target = ps + (24 - screenX) * 2; if (this.t > this.next) { this.state = 'tele'; this.t = 0; g.sfx.horn(); } break;
      case 'tele': target = ps + (14 - screenX) * 2; if (this.t > 0.9) { this.state = 'charge'; this.t = 0; g.sfx.nitro(); } break;
      case 'charge': target = ps + 170; if (this.t > 1.6 || this.front > p.x + 30) { this.state = 'chase'; this.t = 0; this.next = rand(2, 3.5); } break;
      case 'stagger': target = ps - 230; if (this.t > 1.8) { this.state = 'enter'; this.t = 0; } break;
      case 'dying':
        this.dieT += dt; target = 0;
        if (Math.random() < dt * 14) g.particles.explosion(this.x + rand(-40, 40), GROUND - rand(10, 50), 0.8);
        if (this.dieT > 2) { g.particles.explosion(this.x, GROUND - 30, 3); g.bossDefeated(this); this.alive = false; }
        break;
    }
    this.speed = approach(this.speed, target, (this.state === 'charge' ? 600 : 380) * dt);
    this.x += this.speed * dt;
    this.wheel += this.speed * dt;
    if (this.state === 'dying') return;
    if (Math.random() < dt * 8) g.particles.smoke(this.x - 4, GROUND - 58, 1, '#4a4458', -20);

    // bollards: smashes decorative + non-rated, but crash-rated bollards stop it cold
    for (const b of g.bollards) {
      if (b.state !== 'up' || b.alt > 0) continue;
      if (b.x < this.front - 4 || b.x > this.front + b.w / 2 + 2) continue;
      if (b.kind === 'deco' || b.kind === 'crate') g.breakBollard(b, this.speed, false);
      else if (b.kind === 'steel') g.bendBollard(b, false);
      else if (b.h > 12) {
        if (screenX < -30 || this.state === 'stagger') { // off screen it just grinds to a halt behind the bollard
          this.x = b.x - b.w / 2 - 50; this.speed = Math.min(this.speed, ps - 120); continue;
        }
        this.hp--; this.flash = 0.2; this.state = this.hp <= 0 ? 'dying' : 'stagger'; this.t = 0;
        this.x = b.x - b.w / 2 - 50;
        this.speed = ps - 260;
        g.heldBy(b, 'JUGGERNAUT', 2500);
        if (this.hp <= 0) g.sfx.explosion(true);
      }
    }
    // ram the player
    if (p.state === 'drive' && p.invuln <= 0 && p.alt < 30 && this.front > p.x - p.hw && this.x < p.x) {
      g.hurtPlayer(16, 'hit', 'RAMMED!');
      p.speed += 140;
      this.speed = ps - 120;
      this.state = 'chase'; this.t = 0; this.next = rand(2.5, 4);
    }
  }
  shot() { return false; }
  draw(ctx, g, T) {
    const sx = Math.round(this.x - g.camX);
    const top = GROUND - 56;
    const spr = this.flash > 0 ? flashOf(SPR.juggernaut) : SPR.juggernaut;
    ctx.drawImage(spr, sx - 52, top - 2 + (this.state === 'charge' ? Math.round(Math.sin(T * 40)) : 0));
    const f = Math.floor(this.wheel / 6) % 4;
    for (const wx of [18, 48, 78]) ctx.drawImage(SPR.jugWheel[f], sx - 52 + wx - 10, GROUND - 22);
    if (this.state === 'tele' || this.state === 'charge') {
      const on = this.state === 'charge' || Math.floor(T * 12) % 2;
      if (on) { ctx.fillStyle = '#fff6b0'; ctx.fillRect(sx + 34, top + 24, 6, 4); ctx.globalAlpha = 0.25; ctx.fillRect(sx + 40, top + 18, 60, 16); ctx.globalAlpha = 1; }
    }
    if (this.state === 'charge') for (let i = 0; i < 3; i++) g.particles.flame(this.x - 6 + rand(-2, 2), top + 2 - i, -30);
  }
}

// ------------------------------------------------------------------ THE RIPPER
const POSES = {
  rest: [-2.6, 1.9],
  dig: [-2.85, 1.45],
  wind: [-1.9, -0.4],
  throw: [-2.5, -1.2],
  slam: [-2.95, 1.1],
};

class Ripper {
  constructor(g, hp) {
    this.type = 'ripper'; this.hp = hp; this.maxHp = hp;
    this.scr = W + 80; this.x = g.camX + this.scr; this.t = 0; this.state = 'enter'; this.flash = 0; this.alive = true;
    this.a = POSES.rest.slice(); this.from = this.a.slice(); this.to = POSES.rest; this.poseT = 1; this.poseDur = 0.5;
    this.cycleT = 2; this.tread = 0; this.dieT = 0; this.carry = null;
  }
  pose(name, dur) { this.from = this.a.slice(); this.to = POSES[name]; this.poseT = 0; this.poseDur = dur; }
  joints(g) {
    const sx = this.x - g.camX;
    const px = sx - 28, py = GROUND - 30;
    const L1 = 44, L2 = 38;
    const ex = px + Math.cos(this.a[0]) * L1, ey = py + Math.sin(this.a[0]) * L1;
    const bx = ex + Math.cos(this.a[1]) * L2, by = ey + Math.sin(this.a[1]) * L2;
    return { px, py, ex, ey, bx, by };
  }
  update(g, dt) {
    const p = g.player;
    this.t += dt; this.flash = Math.max(0, this.flash - dt);
    const screenX = this.scr;
    if (this.poseT < 1) {
      this.poseT = Math.min(1, this.poseT + dt / this.poseDur);
      const e = this.poseT * this.poseT * (3 - 2 * this.poseT);
      this.a[0] = lerp(this.from[0], this.to[0], e); this.a[1] = lerp(this.from[1], this.to[1], e);
    }
    const target = this.state === 'enter' ? 310 : 310 + Math.sin(this.t * 0.6) * 12;
    const nx = approach(screenX, target, 70 * dt);
    this.scr = nx; this.x = g.camX + nx;
    this.tread += Math.max(p.speed, 40) * dt;
    if (this.state === 'dying') {
      this.dieT += dt;
      if (Math.random() < dt * 14) g.particles.explosion(this.x + rand(-40, 40), GROUND - rand(10, 60), 0.8);
      if (this.dieT > 2.2) { g.particles.explosion(this.x, GROUND - 30, 3); g.bossDefeated(this); this.alive = false; }
      return;
    }
    if (this.state === 'enter') { if (Math.abs(nx - target) < 4) { this.state = 'idle'; this.cycleT = 1; } return; }
    const angry = this.hp < this.maxHp * 0.5;
    const j = this.joints(g);
    this.cycleT -= dt;
    switch (this.state) {
      case 'idle':
        if (this.cycleT <= 0) {
          if (angry && Math.random() < 0.35) { this.state = 'raise'; this.pose('wind', 0.5); this.cycleT = 0.6; this.slam = true; }
          else { this.state = 'dig'; this.pose('dig', 0.6); this.cycleT = 0.75; this.slam = false; }
        }
        break;
      case 'dig':
        if (this.cycleT <= 0) {
          g.particles.debris(g.camX + j.bx, GROUND - 2, ['#5a4636', '#8a6e56', '#3a3346'], 8, 0.7);
          g.sfx.bump();
          this.carry = g.pickThrow();
          this.state = 'wind'; this.pose('wind', 0.55); this.cycleT = 0.6;
        }
        break;
      case 'wind':
        if (this.cycleT <= 0) { this.state = 'throw'; this.pose('throw', 0.22); this.cycleT = 0.2; }
        break;
      case 'throw':
        if (this.cycleT <= 0) {
          g.spawnThrown(g.camX + j.bx, j.by, p.speed - rand(70, 120), -rand(300, 360), this.carry);
          this.carry = null;
          this.state = 'idle'; this.pose('rest', 0.5); this.cycleT = angry ? rand(0.6, 1.1) : rand(1.2, 2);
        }
        break;
      case 'raise':
        if (this.cycleT <= 0) { this.state = 'slam'; this.pose('slam', 0.18); this.cycleT = 0.2; }
        break;
      case 'slam':
        if (this.cycleT <= 0) {
          g.slamGround(g.camX + j.bx);
          this.state = 'idle'; this.pose('rest', 0.6); this.cycleT = rand(0.8, 1.4);
        }
        break;
    }
    // too close: the tracks shove the player back
    if (p.state === 'drive' && p.invuln <= 0 && p.x + p.hw > this.x - 44 && p.alt < 40) {
      g.hurtPlayer(10, 'hit', 'CRUSHED!');
      p.speed = Math.max(0, p.speed - 160);
      p.x = this.x - 44 - p.hw - 2;
    }
  }
  shot(g, s) {
    if (this.state === 'enter' || this.state === 'dying') return false;
    const j = this.joints(g);
    const sx = s.x - g.camX;
    const hitE = Math.hypot(sx - j.ex, s.y - j.ey) < 11;
    const hitB = Math.hypot(sx - j.bx, s.y - j.by) < 14;
    const hitCab = sx > j.px - 4 && sx < j.px + 26 && s.y > GROUND - 50 && s.y < GROUND - 26;
    if (!hitE && !hitB && !hitCab) return false;
    if (hitCab && !hitE && !hitB) { g.particles.sparks(s.x, s.y, 3, '#c8c8d8', 70); g.sfx.scrape(); return true; }
    this.hp--; this.flash = 0.06;
    g.particles.sparks(s.x, s.y, 5, '#ffffff', 90);
    g.sfx.hit();
    if (this.hp <= 0) { this.state = 'dying'; g.sfx.explosion(true); g.shake = 8; }
    return true;
  }
  draw(ctx, g, T) {
    const sx = Math.round(this.x - g.camX);
    const top = GROUND - 50;
    const spr = this.flash > 0 ? flashOf(SPR.ripper) : SPR.ripper;
    ctx.drawImage(spr, sx - 50, top - 2);
    // animated tread lugs
    ctx.fillStyle = '#4a4458';
    const off = Math.floor(this.tread / 3) % 8;
    for (let i = 0; i < 11; i++) ctx.fillRect(sx - 44 + i * 8 + (8 - off), GROUND - 3, 3, 2);
    // the arm
    const j = this.joints(g);
    const col = this.flash > 0 ? '#ffffff' : '#3a3350';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#120a1c'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(j.px, j.py); ctx.lineTo(j.ex, j.ey); ctx.lineTo(j.bx, j.by); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(j.px, j.py); ctx.lineTo(j.ex, j.ey); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(j.ex, j.ey); ctx.lineTo(j.bx, j.by); ctx.stroke();
    ctx.strokeStyle = '#c8102e'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(j.px, j.py - 2); ctx.lineTo(j.ex, j.ey - 2); ctx.stroke();
    ctx.lineCap = 'butt';
    const k = kit(ctx);
    k.C(j.ex, j.ey, 4, Math.floor(T * 6) % 2 ? '#ff1744' : '#ffd23a');
    // bucket with teeth
    ctx.save(); ctx.translate(j.bx, j.by); ctx.rotate(this.a[1] + 0.6);
    k.P([[-7, -6], [8, -6], [6, 7], [-6, 6]], '#120a1c');
    k.P([[-6, -5], [7, -5], [5, 6], [-5, 5]], this.flash > 0 ? '#ffffff' : '#6a6f7a');
    for (let i = 0; i < 3; i++) k.R(-4 + i * 4, 6, 2, 3, '#dfe4ea');
    ctx.restore();
    if (this.carry) drawCarried(ctx, this.carry, j.bx, j.by - 10);
    if (this.hp < this.maxHp * 0.5 && Math.random() < 0.3) g.particles.smoke(this.x + rand(-30, 30), top + 10, 1, '#3a3448');
  }
}

function drawCarried(ctx, what, x, y) {
  const spr = what === 'crash' ? SPR.crash[1] : what === 'steel' ? SPR.steel : what === 'deco' ? SPR.deco : SPR.crate;
  ctx.drawImage(spr, Math.round(x - spr.width / 2), Math.round(y - spr.height / 2));
}

export function makeBoss(g, type, hp) {
  if (type === 'skyhook') return new Skyhook(g, hp);
  if (type === 'juggernaut') return new Juggernaut(g, hp);
  return new Ripper(g, hp);
}

export const BOSS_HP = { skyhook: 26, juggernaut: 6, ripper: 38 };
export { clamp };
