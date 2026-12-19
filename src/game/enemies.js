// Dreadlight Syndicate forces: helicopters, raider buggies and everything they drop.
// Flying things use world x and screen y; the road surface is at GROUND.
import { GROUND, W, rand, clamp, approach, pick } from '../core/util.js';
import { SPR } from '../gfx/sprites.js';

const DROP_G = 820;

// ------------------------------------------------------------------ helicopters
export function makeHeli(g, type) {
  const spr = SPR[type];
  const fromLeft = type === 'hornet' && Math.random() < 0.4;
  return {
    kind: 'heli', type, spr,
    w: spr.width - 4, h: spr.height - 4,
    scr: fromLeft ? -60 : W + 40, x: g.camX + (fromLeft ? -60 : W + 40), y: rand(36, 62),
    hp: type === 'hornet' ? 2 : 5, maxHp: type === 'hornet' ? 2 : 5,
    t: 0, dropT: rand(1.2, 2), drops: type === 'hornet' ? 3 : 2,
    sx: type === 'hornet' ? rand(110, 180) : rand(200, 250), // preferred screen x
    leaving: false, flash: 0, alive: true, bob: rand(0, 6), points: type === 'hornet' ? 500 : 800,
  };
}

export function updateHeli(g, e, dt) {
  const p = g.player;
  e.t += dt; e.flash = Math.max(0, e.flash - dt);
  const screenX = e.scr;
  let target;
  if (e.leaving) target = W + 200;
  else if (e.type === 'hornet') target = 170 + Math.sin(e.t * 1.1) * 60; // weaves over the road ahead of the player
  else target = e.sx + Math.sin(e.t * 0.8) * 20;
  const nx = approach(screenX, target, (e.leaving ? 220 : 90) * dt);
  e.scr = nx; e.x = g.camX + nx;
  e.y = clamp(e.y + Math.sin(e.t * 2 + e.bob) * 6 * dt, 26, 80);
  if (!e.leaving) {
    e.dropT -= dt;
    if (e.dropT <= 0 && e.drops > 0 && nx > 40 && nx < W - 40) {
      e.drops--;
      e.dropT = e.type === 'hornet' ? rand(1.3, 2) : rand(2.2, 3);
      if (e.type === 'hornet') g.spawnBomb(e.x, e.y + e.h - 4, p.speed);
      else g.spawnDrop(e.x, e.y + e.h - 2, p.speed, g.dropKind());
      if (e.drops === 0) e.leaveT = 1.2;
    }
    if (e.leaveT !== undefined) { e.leaveT -= dt; if (e.leaveT <= 0) e.leaving = true; }
  }
  if (e.leaving && nx > W + 80) e.alive = false;
  if (nx < -120) e.alive = false;
}

// ------------------------------------------------------------------ raider buggies (ground, from behind)
export function makeRaider(g) {
  return {
    kind: 'raider', spr: SPR.raider, w: 38, h: 16,
    x: g.player.x - 260, alt: 0, vy: 0, speed: g.player.speed + 90,
    state: 'chase', t: 0, alive: true, wreck: false, hp: 1, points: 1000, cd: 0, flash: 0,
  };
}

export function updateRaider(g, e, dt) {
  const p = g.player;
  e.t += dt; e.cd = Math.max(0, e.cd - dt); e.flash = Math.max(0, e.flash - dt);
  if (e.wreck) {
    e.speed = approach(e.speed, 0, 300 * dt);
    e.x += e.speed * dt;
    if (Math.random() < dt * 10) g.particles.smoke(e.x, GROUND - 10, 1, '#2a2438');
    if (e.x < g.camX - 80) e.alive = false;
    return;
  }
  const gap = p.x - p.hw - (e.x + e.w / 2);
  let target;
  if (e.state === 'chase') { target = p.speed + (gap > 30 ? 110 : 30); if (gap < 14 && e.t > 1) { e.state = 'ram'; e.t = 0; } }
  else if (e.state === 'ram') { target = p.speed + 160; if (e.t > 0.8) { e.state = 'back'; e.t = 0; } }
  else { target = p.speed - 60; if (e.t > 1.4) { e.state = 'chase'; e.t = 0; } }
  if (p.state !== 'drive') target = Math.min(target, 120);
  e.speed = approach(e.speed, target, 420 * dt);
  e.x += e.speed * dt;
  // ground bound: it cannot jump, so bollards are its problem
  for (const b of g.bollards) {
    if (b.state !== 'up' || b.alt > 0) continue;
    if (Math.abs(b.x - e.x) < b.w / 2 + e.w / 2 && b.x > e.x) {
      if (b.kind === 'deco' || b.kind === 'crate') { g.breakBollard(b, e.speed, false); e.speed *= 0.8; }
      else if (b.kind === 'steel') { g.bendBollard(b, false); e.speed *= 0.6; }
      else if (b.h > 10) { g.raiderHeld(e, b); return; }
    }
  }
  if (e.x < g.camX - 300) e.alive = false;
}

// ------------------------------------------------------------------ falling things
export function makeBomb(x, y, vx) {
  return { kind: 'bomb', x, y, vx, vy: 40, alive: true, t: 0 };
}

export function makeDrop(x, y, vx, kind) {
  return { kind: 'drop', what: kind, x, y, vx, vy: 20, alive: true, t: 0 };
}

export function updateFalling(g, f, dt) {
  f.t += dt;
  f.vy += DROP_G * dt;
  f.x += f.vx * dt;
  f.vx = approach(f.vx, 0, 120 * dt);
  f.y += f.vy * dt;
  if (f.kind === 'bomb' && f.t > 0.1 && Math.random() < dt * 30) g.particles.smoke(f.x, f.y - 4, 1, '#8a8496');
  const groundY = GROUND;
  if (f.y >= groundY) {
    f.alive = false;
    if (f.kind === 'bomb') g.bombLand(f);
    else g.dropLand(f);
  }
}

// ------------------------------------------------------------------ thrown objects (the Ripper)
export function makeThrown(x, y, vx, vy, what) {
  return { kind: 'drop', what, x, y, vx, vy, alive: true, t: 0, spin: rand(-8, 8), thrown: true };
}

export { pick };
