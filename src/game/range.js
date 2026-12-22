// CRASH TEST RANGE: the between-zone bonus stage. Time the power and angle, launch off the
// test ramp and bounce as far as you can. Decorative bollards bounce you on, drone targets kick
// you higher, crash-rated bollards stop you dead. Distance earns boosts for the next zone.
import { W, H, GROUND, clamp, rand, approach, RNG, glowSprite } from '../core/util.js';
import { SPR } from '../gfx/sprites.js';
import { say } from '../core/platform.js';
import { getBackground, drawScenery, drawForeground, HORIZON, ROAD_BOTTOM } from '../gfx/backgrounds.js';
import { drawText, chromeText } from '../core/font.js';
import { Particles } from './particles.js';
import { kit, flashOf } from '../gfx/art.js';
import { drawKeyRow } from '../ui/keys.js';

const G = 640;
const RAMP_X = 0, RAMP_LEN = 150, RAMP_H = 64;
const M = 8; // px per metre

export class Range {
  constructor({ sfx, music, vehicle, onDone, autopilot = false, best = 0 }) {
    this.sfx = sfx; this.music = music; this.v = vehicle; this.onDone = onDone; this.auto = autopilot; this.best = best;
    this.phase = 'intro'; this.t = 0; this.T = 0;
    this.power = 0; this.angle = 0; this.meter = 0;
    this.car = { x: -160, alt: 0, vx: 0, vy: 0, rot: 0, spin: 0, wheel: 0 };
    this.camX = -260; this.camY = 0;
    this.boosts = 2;
    this.particles = new Particles();
    this.objs = [];
    this.score = 0;
    this.bounces = 0;
    this.flash = 0; this.shake = 0;
    const r = new RNG(Math.floor(Math.random() * 1e6));
    let x = RAMP_X + RAMP_LEN + 160;
    while (x < 9000) {
      const far = clamp(x / 6000, 0, 1);
      const kind = r.weighted([['deco', 5], ['steel', 2.5], ['spring', 1.6], ['crash', 0.7 + far * 2.2], ['crate', 1.5], ['drone', 1.4], ['balloon', 1.6]]);
      if (kind === 'drone') this.objs.push({ kind, x, alt: r.float(70, 170), alive: true, t: r.float(0, 6) });
      else if (kind === 'balloon') this.objs.push({ kind, x, alt: r.float(30, 120), alive: true, t: r.float(0, 6), col: r.pick(['#ff3fb4', '#36e6ff', '#ffd23a', '#7dff7a']) });
      else this.objs.push({ kind, x, alive: true, rating: r.int(1, 3) });
      x += r.float(70, 170);
    }
    music.play('range', true);
  }

  get dist() { return Math.max(0, Math.floor((this.car.x - RAMP_X - RAMP_LEN) / M)); }

  update(dt, input) {
    this.t += dt; this.T += dt;
    this.flash = Math.max(0, this.flash - dt * 3);
    this.shake = Math.max(0, this.shake - dt * 30);
    const c = this.car;
    const lock = input.pressed('jump') || input.pressed('start') || input.pressed('up') || (this.auto && this.t > rand(0.6, 1.4));
    switch (this.phase) {
      case 'intro':
        if (this.t > 12 || (this.t > 0.8 && lock)) { this.phase = 'power'; this.t = 0; this.sfx.lock(); }
        break;
      case 'power':
        this.meter += dt;
        this.power = 0.5 - 0.5 * Math.cos(this.meter * 4.2);
        if (Math.floor(this.meter * 8.4 / Math.PI) !== this.lastTick) { this.lastTick = Math.floor(this.meter * 8.4 / Math.PI); this.sfx.meter(); }
        if (lock && this.t > 0.25) { this.phase = 'angle'; this.t = 0; this.meter = 0; this.sfx.lock(); }
        break;
      case 'angle':
        this.meter += dt;
        this.angle = 0.5 - 0.5 * Math.cos(this.meter * 3.4);
        if (lock && this.t > 0.25) { this.phase = 'roll'; this.t = 0; this.sfx.lock(); this.sfx.nitro(); }
        break;
      case 'roll': {
        // charge up the ramp
        const target = 200 + this.power * 360;
        c.vx = approach(c.vx, target, 520 * dt);
        c.x += c.vx * dt;
        c.wheel += c.vx * dt;
        c.alt = c.x < RAMP_X ? 0 : (RAMP_H * (c.x - RAMP_X)) / RAMP_LEN;
        c.rot = c.x < RAMP_X ? 0 : -Math.atan2(RAMP_H, RAMP_LEN);
        if (Math.random() < 0.8) this.particles.flame(c.x - 26, GROUND - c.alt - 8, c.vx);
        if (c.x >= RAMP_X + RAMP_LEN) {
          const spd = 330 + this.power * 720;
          const ang = (12 + this.angle * 58) * Math.PI / 180;
          c.vx = spd * Math.cos(ang); c.vy = spd * Math.sin(ang);
          c.spin = -2 - this.power * 4;
          this.phase = 'fly'; this.t = 0;
          this.sfx.launch(); this.shake = 6;
          this.particles.explosion(c.x - 10, GROUND - c.alt, 0.7);
          const q = this.power > 0.9 && Math.abs(this.angle - 0.45) < 0.12;
          this.particles.pop(c.x, GROUND - c.alt - 40, q ? 'PERFECT LAUNCH!' : 'LAUNCH!', q ? '#ff3fb4' : '#ffd23a', true);
          if (q) { c.vx *= 1.12; c.vy *= 1.05; }
        }
        break;
      }
      case 'fly':
        this.fly(dt, input);
        break;
      case 'result': {
        let r = c.rot % (Math.PI * 2);
        if (r > Math.PI) r -= Math.PI * 2; else if (r < -Math.PI) r += Math.PI * 2;
        c.rot = approach(r, 0, dt * 5);
        c.alt = approach(c.alt, 0, dt * 60);
      }
        if (this.t > 1.2 && (lock || this.t > 6)) {
          this.phase = 'done';
          this.onDone({ boosts: this.reward.boosts, score: this.reward.score, dist: this.dist });
        }
        break;
    }
    // camera
    const lead = this.phase === 'fly' ? 150 : 170;
    this.camX += (c.x - lead - this.camX) * Math.min(1, dt * (this.phase === 'fly' ? 8 : 4));
    const wantY = Math.max(0, c.alt - 105);
    this.camY += (wantY - this.camY) * Math.min(1, dt * 6);
    for (const o of this.objs) if (o.t !== undefined) o.t += dt;
    this.particles.update(dt);
  }

  fly(dt, input) {
    const c = this.car;
    if ((input.pressed('boost') || (this.auto && c.vy < -50 && c.alt < 60 && this.boosts > 0 && Math.random() < 0.05)) && this.boosts > 0) {
      this.boosts--; c.vx += 140; c.vy = Math.max(c.vy, 280);
      this.sfx.launch(); this.particles.explosion(c.x - 10, GROUND - c.alt, 0.5);
      this.particles.pop(c.x, GROUND - c.alt - 30, 'BOOST!', '#36e6ff');
    }
    c.vy -= G * dt;
    c.x += c.vx * dt;
    c.alt += c.vy * dt;
    c.rot += c.spin * dt;
    c.wheel += c.vx * dt;
    if (Math.random() < 0.3) this.particles.smoke(c.x - 10, GROUND - c.alt - 6, 1, '#c8c8d8', 0);
    // objects
    for (const o of this.objs) {
      if (!o.alive || Math.abs(o.x - c.x) > 30) continue;
      if (o.kind === 'drone' || o.kind === 'balloon') {
        const oa = o.alt + Math.sin(o.t * 2) * 4;
        if (Math.abs(o.x - c.x) < 18 && Math.abs(oa - c.alt - 10) < 16) {
          o.alive = false;
          if (o.kind === 'drone') {
            c.vx += 160; c.vy = Math.max(c.vy, 0) + 320; c.spin -= 4;
            this.addScore(500, o.x, GROUND - oa - this.camY, 'DRONE! +500', '#ffd23a');
            this.particles.explosion(o.x, GROUND - oa, 1); this.sfx.explosion(false);
          } else {
            c.vx += 60; c.vy = Math.max(c.vy, 0) + 230;
            this.addScore(200, o.x, GROUND - oa - this.camY, 'POP! +200', o.col);
            this.particles.debris(o.x, GROUND - oa, [o.col, '#ffffff'], 8, 0.6); this.sfx.bounce();
          }
        }
        continue;
      }
      const h = o.kind === 'crash' ? 28 : o.kind === 'deco' ? 26 : o.kind === 'steel' ? 22 : o.kind === 'spring' ? 10 : 14;
      if (Math.abs(o.x - c.x) < 18 && c.alt < h) {
        o.alive = false;
        switch (o.kind) {
          case 'deco': case 'crate':
            c.vy = Math.abs(c.vy) * 0.55 + 200; c.vx *= 0.94; c.spin = -3 - Math.random() * 3;
            this.addScore(100, o.x, GROUND - 40, 'BOUNCE! +100', '#ffffff');
            this.particles.debris(o.x, GROUND - 14, o.kind === 'deco' ? ['#2b4153', '#5d7f96', '#D79A2B'] : ['#b06a2c', '#d89050'], 10, 1, c.vx * 0.4);
            this.sfx.smash(); this.bounces++;
            break;
          case 'steel':
            c.vy = Math.abs(c.vy) * 0.4 + 130; c.vx *= 0.82; c.spin = 3;
            o.bent = true; o.alive = true; o.hit = true;
            this.addScore(50, o.x, GROUND - 40, 'BENT +50', '#F4B223');
            this.sfx.bend();
            break;
          case 'spring':
            c.vy = 520 + Math.abs(c.vy) * 0.3; c.vx += 40; c.spin = -6;
            o.alive = true; o.sprung = 0.4;
            this.addScore(300, o.x, GROUND - 40, 'TEST RIG! +300', '#36e6ff');
            this.sfx.bounce();
            break;
          case 'crash':
            o.alive = true; o.held = 1;
            c.vx = 0; c.vy = Math.min(0, c.vy); c.x = o.x - 20; c.spin = 0;
            this.particles.sparks(o.x - 6, GROUND - 14, 20, '#ffffff', 200);
            this.particles.pop(o.x, GROUND - 50, `K${[4, 8, 12][o.rating - 1]} HELD!`, '#ffffff', true);
            this.sfx.crash(); this.shake = 10; this.flash = 0.6;
            break;
        }
      }
    }
    // ground
    if (c.alt <= 0) {
      c.alt = 0;
      if (c.vy < -90) {
        c.vy = -c.vy * 0.42; c.vx *= 0.8; c.spin = -c.vx / 90;
        this.sfx.land(true); this.particles.dust(c.x, 8, 0); this.shake = 3;
      } else {
        c.vy = 0;
        c.vx = approach(c.vx, 0, 260 * dt);
        c.rot = approach(c.rot % (Math.PI * 2), 0, dt * 6);
        if (Math.random() < 0.5) this.particles.dust(c.x, 1, -c.vx * 0.2);
        if (c.vx < 4) this.finish();
      }
    }
  }

  addScore(n, x, y, text, col) { this.score += n; this.particles.pop(x, y, text, col); }

  finish() {
    if (this.phase === 'result') return;
    const d = this.dist;
    const boosts = d >= 400 ? 3 : d >= 220 ? 2 : d >= 100 ? 1 : 0;
    this.reward = { boosts, score: this.score + d * 20 };
    this.rank = d >= 500 ? 'CRASH TEST LEGEND' : d >= 300 ? 'TEST PILOT' : d >= 150 ? 'PRO DRIVER' : 'ROOKIE';
    this.phase = 'result'; this.t = 0;
    this.sfx.stageClear();
  }

  // ------------------------------------------------------------------ draw
  draw(ctx, T) {
    const camX = Math.round(this.camX), cy = Math.round(this.camY);
    const bg = getBackground('range');
    ctx.save();
    ctx.translate(this.shake ? Math.round(rand(-1, 1) * this.shake) : 0, 0);
    ctx.fillStyle = '#041640'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(0, Math.round(cy * 0.6));
    drawScenery(ctx, bg, camX, T);
    ctx.restore();
    ctx.translate(0, cy);
    // ground
    ctx.fillStyle = '#34323e'; ctx.fillRect(0, HORIZON, W, ROAD_BOTTOM - HORIZON + 40);
    ctx.fillStyle = '#8a8698'; ctx.fillRect(0, HORIZON, W, 3);
    ctx.fillStyle = '#403e4c';
    for (let i = -(camX % 32); i < W; i += 32) ctx.fillRect(Math.round(i), HORIZON + 4, 1, ROAD_BOTTOM - HORIZON);
    ctx.fillStyle = '#F4B223';
    for (let i = -(camX % 40); i < W; i += 40) ctx.fillRect(Math.round(i), HORIZON + 13, 20, 2);
    ctx.fillStyle = '#c8c4d4'; ctx.fillRect(0, ROAD_BOTTOM - 3, W, 3);
    // distance markers every 50 m
    const m0 = Math.floor((camX - RAMP_X - RAMP_LEN) / (50 * M));
    for (let m = Math.max(1, m0); m < m0 + 4; m++) {
      const x = Math.round(RAMP_X + RAMP_LEN + m * 50 * M - camX);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x, HORIZON + 4, 2, ROAD_BOTTOM - HORIZON - 4);
      ctx.fillStyle = '#E0592A'; ctx.fillRect(x - 14, HORIZON - 16, 30, 11);
      drawText(ctx, (m * 50) + 'M', x + 1, HORIZON - 14, { color: '#ffffff', align: 'center' });
    }
    if (this.best > 0) {
      const bx = Math.round(RAMP_X + RAMP_LEN + this.best * M - camX);
      if (bx > -10 && bx < W + 10) { ctx.fillStyle = '#ff3fb4'; ctx.fillRect(bx, HORIZON - 30, 2, 60); drawText(ctx, 'BEST', bx, HORIZON - 38, { color: '#ff3fb4', align: 'center' }); }
    }
    // launch ramp
    const k = kit(ctx);
    const rx = RAMP_X - camX;
    k.P([[rx, GROUND], [rx + RAMP_LEN, GROUND - RAMP_H], [rx + RAMP_LEN, GROUND]], '#F4B223');
    for (let i = 0; i < 8; i++) { const x0 = rx + 10 + i * 18; k.P([[x0, GROUND], [x0 + 8, GROUND], [x0 + 8, GROUND - ((x0 + 8 - rx) * RAMP_H) / RAMP_LEN], [x0, GROUND - ((x0 - rx) * RAMP_H) / RAMP_LEN]], '#243746'); }
    ctx.strokeStyle = '#F8DF8D'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(rx, GROUND); ctx.lineTo(rx + RAMP_LEN, GROUND - RAMP_H); ctx.stroke();
    k.R(rx + RAMP_LEN - 4, GROUND - RAMP_H, 6, RAMP_H, '#B47F00');
    drawText(ctx, 'RELIANCE TEST RAMP', rx + RAMP_LEN / 2 + 10, GROUND - 12, { color: '#243746', align: 'center' });

    for (const o of this.objs) this.drawObj(ctx, o, camX, T);
    this.drawCar(ctx, camX, T);
    this.particles.draw(ctx, camX);
    for (const t of this.particles.texts) drawText(ctx, t.text, Math.round(t.x - camX), Math.round(t.y), { color: t.color, align: 'center', shadow: '#120a1c' });
    drawForeground(ctx, bg, camX);
    ctx.restore();
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.5})`; ctx.fillRect(0, 0, W, H); }
    this.drawUi(ctx, T);
  }

  drawObj(ctx, o, camX, T) {
    const sx = Math.round(o.x - camX);
    if (sx < -30 || sx > W + 30) return;
    if (o.kind === 'drone' || o.kind === 'balloon') {
      if (!o.alive) return;
      const y = Math.round(GROUND - o.alt - Math.sin(o.t * 2) * 4);
      if (o.kind === 'drone') {
        ctx.drawImage(SPR.hornet, sx - 22, y - 10);
        const kk = Math.abs(Math.sin(T * 40));
        ctx.fillStyle = '#c8c8d8'; ctx.fillRect(Math.round(sx - 6 - 18 * kk), y - 10, Math.round(36 * kk), 1);
        drawText(ctx, 'TARGET', sx, y - 20, { color: '#ffd23a', align: 'center' });
      } else {
        const k = kit(ctx);
        ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(sx, y + 6); ctx.lineTo(sx + Math.sin(T * 3) * 2, y + 18); ctx.stroke();
        k.E(sx, y, 6, 7, o.col); k.R(sx - 3, y - 4, 2, 3, '#ffffff');
      }
      return;
    }
    if (!o.alive && o.kind !== 'crash') return;
    if (o.kind === 'deco') ctx.drawImage(SPR.deco, sx - 7, GROUND - 28);
    else if (o.kind === 'crate') ctx.drawImage(SPR.crate, sx - 9, GROUND - 16);
    else if (o.kind === 'steel') ctx.drawImage(o.bent ? SPR.steelBent : SPR.steel, o.bent ? sx - 6 : sx - 6, o.bent ? GROUND - 14 : GROUND - 24);
    else if (o.kind === 'crash') { const s = o.held > 0 && Math.floor(T * 20) % 2 ? flashOf(SPR.crash[o.rating - 1]) : SPR.crash[o.rating - 1]; ctx.drawImage(s, sx - 8, GROUND - 30); }
    else if (o.kind === 'spring') {
      const k = kit(ctx);
      const up = o.sprung > 0 ? 6 : 0;
      if (o.sprung > 0) o.sprung -= 1 / 60;
      k.R(sx - 14, GROUND - 4, 28, 4, '#243746');
      for (let i = 0; i < 3; i++) k.R(sx - 10 + i * 9, GROUND - 9 - up, 2, 5 + up, '#9aa0aa');
      k.R(sx - 16, GROUND - 12 - up, 32, 3, '#0047BA'); k.R(sx - 16, GROUND - 12 - up, 32, 1, '#7fb0ff');
    }
  }

  drawCar(ctx, camX, T) {
    const c = this.car, v = this.v;
    const body = SPR.vehicle[v.id];
    const cx = Math.round(c.x - camX), bottom = Math.round(GROUND - c.alt);
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.fillRect(cx - v.w / 2, GROUND - 1 + (c.x < RAMP_X + RAMP_LEN && c.x > RAMP_X ? -Math.round(c.alt) : 0), v.w, 3); ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(cx, bottom - v.h / 2);
    ctx.rotate(c.rot);
    ctx.drawImage(body, -v.w / 2 - 2, -v.h / 2 - 2);
    const f = Math.floor(c.wheel / 5) % 4;
    for (const [wx, wy, r] of v.wheels) ctx.drawImage(SPR.wheel[r][f], -v.w / 2 + wx - r - 2, -v.h / 2 + wy - r - 2);
    ctx.restore();
  }

  drawUi(ctx, T) {
    ctx.fillStyle = 'rgba(10,4,22,0.72)'; ctx.fillRect(0, 0, W, 21);
    drawText(ctx, 'CRASH TEST RANGE', 4, 3, { color: '#F4B223' });
    drawText(ctx, 'DIST ' + this.dist + 'M', W / 2, 3, { color: '#ffffff', align: 'center' });
    drawText(ctx, 'BONUS ' + this.score, W - 4, 3, { color: '#ffd23a', align: 'right' });
    drawText(ctx, 'AIR BOOSTS', 4, 12, { color: '#36e6ff' });
    for (let i = 0; i < this.boosts; i++) ctx.drawImage(SPR.pickup.boost, 70 + i * 9, 10, 7, 10);
    if (this.best) drawText(ctx, 'BEST ' + this.best + 'M', W - 4, 12, { color: '#ff3fb4', align: 'right' });

    if (this.phase === 'intro') {
      ctx.fillStyle = 'rgba(8,4,24,0.86)'; ctx.fillRect(28, 26, W - 56, 176);
      ctx.fillStyle = '#F4B223'; ctx.fillRect(28, 26, W - 56, 1); ctx.fillRect(28, 201, W - 56, 1);
      const img = chromeText('BONUS STAGE', 2, 'gold');
      ctx.drawImage(img, Math.round(W / 2 - img.width / 2), 31);
      drawText(ctx, 'CRASH TEST RANGE', W / 2, 52, { color: '#36e6ff', align: 'center' });
      drawText(ctx, 'LAUNCH OFF THE TEST RAMP AND BOUNCE AS FAR AS YOU CAN', W / 2, 64, { color: '#c8c0e0', align: 'center' });
      drawKeyRow(ctx, say('SPACE', 'TAP'), '1. LOCK THE POWER METER', 48, 78);
      drawKeyRow(ctx, say('SPACE', 'TAP'), '2. LOCK THE ANGLE (AIM FOR GREEN)', 48, 93);
      drawKeyRow(ctx, say('X', 'BOOST'), '3. AIR BOOST IN MID-FLIGHT (2 PER RUN)', 48, 108);
      const leg = [[SPR.deco, 'BOUNCE', '#ffffff'], [null, 'BOOST UP', '#36e6ff'], [SPR.hornet, 'BIG KICK', '#ffd23a'], [SPR.crash[2], 'STOPS YOU', '#FF9D6C']];
      leg.forEach(([spr, label, col], i) => {
        const cx = 70 + i * 87, base = 160;
        if (spr === SPR.hornet) ctx.drawImage(spr, cx - 22, base - 22);
        else if (spr) ctx.drawImage(spr, Math.round(cx - spr.width / 2), base - spr.height + 2);
        else { const k = kit(ctx); k.R(cx - 14, base - 4, 28, 4, '#243746'); for (let j = 0; j < 3; j++) k.R(cx - 10 + j * 9, base - 9, 2, 5, '#9aa0aa'); k.R(cx - 16, base - 12, 32, 3, '#0047BA'); }
        drawText(ctx, label, cx, base + 6, { color: col, align: 'center' });
      });
      drawText(ctx, 'DISTANCE EARNS BOOSTS FOR THE NEXT ZONE', W / 2, 180, { color: '#7dff7a', align: 'center' });
      if (Math.floor(T * 2) % 2) drawText(ctx, say('PRESS SPACE TO BEGIN', 'TAP TO BEGIN'), W / 2, 191, { color: '#ffffff', align: 'center' });
    }
    if (this.phase === 'power' || this.phase === 'angle' || this.phase === 'roll') {
      // power meter
      const x = 20, y = 60, h = 90;
      ctx.fillStyle = '#120a1c'; ctx.fillRect(x - 2, y - 2, 16, h + 4);
      for (let i = 0; i < 18; i++) {
        const f = i / 18;
        const on = this.power > f;
        ctx.fillStyle = on ? (f < 0.5 ? '#7dff7a' : f < 0.8 ? '#ffd23a' : '#ff3048') : '#2a2240';
        ctx.fillRect(x, y + h - (i + 1) * 5, 12, 4);
      }
      drawText(ctx, 'POWER', x + 6, y + h + 6, { color: this.phase === 'power' ? '#ffffff' : '#7a7090', align: 'center' });
      // angle gauge
      const ax = 70, ay = 150, r = 40;
      ctx.strokeStyle = '#2a2240'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(ax, ay, r, -Math.PI / 2, 0); ctx.stroke();
      ctx.strokeStyle = '#7dff7a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(ax, ay, r, -(12 + 0.57 * 58) * Math.PI / 180 - 0.12, -(12 + 0.33 * 58) * Math.PI / 180 + 0.12); ctx.stroke();
      const a = (12 + this.angle * 58) * Math.PI / 180;
      ctx.strokeStyle = this.phase === 'angle' ? '#ffffff' : '#ffd23a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + Math.cos(a) * (r + 6), ay - Math.sin(a) * (r + 6)); ctx.stroke();
      drawText(ctx, 'ANGLE', ax + 20, ay + 6, { color: this.phase === 'angle' ? '#ffffff' : '#7a7090', align: 'center' });
      if (Math.floor(T * 3) % 2 && this.phase !== 'roll') drawText(ctx, say('PRESS SPACE!', 'TAP!'), W / 2, 40, { size: 2, color: '#ffffff', align: 'center', shadow: '#120a1c' });
    }
    if (this.phase === 'result' || this.phase === 'done') {
      ctx.fillStyle = 'rgba(10,4,22,0.82)'; ctx.fillRect(70, 44, W - 140, 112);
      ctx.fillStyle = '#F4B223'; ctx.fillRect(70, 44, W - 140, 1); ctx.fillRect(70, 155, W - 140, 1);
      const img = chromeText(this.dist + ' M', 3, 'gold');
      ctx.drawImage(img, Math.round(W / 2 - img.width / 2), 50);
      drawText(ctx, this.rank, W / 2, 82, { color: '#ff3fb4', align: 'center' });
      drawText(ctx, 'BONUS POINTS', 90, 100, { color: '#ffffff' });
      drawText(ctx, '+' + this.reward.score, W - 90, 100, { color: '#ffd23a', align: 'right' });
      drawText(ctx, 'BOOSTS EARNED', 90, 114, { color: '#ffffff' });
      drawText(ctx, '+' + this.reward.boosts, W - 90, 114, { color: '#36e6ff', align: 'right' });
      if (this.dist > this.best) drawText(ctx, 'NEW RANGE RECORD!', W / 2, 128, { color: '#7dff7a', align: 'center' });
      if (this.t > 1.2 && Math.floor(T * 2) % 2) drawText(ctx, say('PRESS SPACE', 'TAP TO CONTINUE'), W / 2, 142, { color: '#ffffff', align: 'center' });
    }
  }
}

export { glowSprite };
