// OVERDRIVE core simulation: driving, jumping, bollards, the crane, helicopters, bosses and scoring.
import { W, GROUND, PLAYER_X, GRAVITY, clamp, approach, rand, RNG } from '../core/util.js';
import { VEHICLES } from './vehicles.js';
import { ZONES, SECTIONS, LETTERS } from './zones.js';
import { Level, makeBollard } from './level.js';
import { Particles } from './particles.js';
import { makeHeli, updateHeli, makeRaider, updateRaider, makeBomb, makeDrop, makeThrown, updateFalling } from './enemies.js';
import { makeBoss, BOSS_HP, BOSS_INFO } from './bosses.js';
import { autopilot } from './ai.js';
import { VirtualInput } from '../core/input.js';
import { say } from '../core/platform.js';

const SHOT_VY = -360;
const SHOT_VX = 230; // roof cannon fires up and forward
const EXTRA_LIVES = [100000, 300000, 600000];
const DEBRIS = {
  deco: ['#2b4153', '#5d7f96', '#16222c', '#D79A2B'],
  steel: ['#F4B223', '#F8DF8D', '#ffffff'],
  crash: ['#E0592A', '#FF9D6C', '#243746'],
  crate: ['#b06a2c', '#d89050', '#7a4518'],
};
export const TAGS = {
  deco: ['DECORATIVE', 'SMASHES - SMALL HIT', '#F8DF8D'],
  steel: ['NON-RATED STEEL', 'BENDS - SLOWS YOU', '#F4B223'],
  crash: ['CRASH-RATED!', 'JUMP IT OR STOP DEAD', '#FF9D6C'],
  retract: ['RETRACTABLE', 'CROSS WHEN IT DROPS', '#FF9D6C'],
  crater: ['POTHOLE', 'JUMP IT', '#ffffff'],
  ramp: ['RAMP', 'HIT IT FAST', '#F8DF8D'],
  boost: ['BOOST', say('X = NITRO OR LAUNCH', 'NITRO OR LAUNCH'), '#36e6ff'],
  row3: ['TRIPLE ROW', say('JUMP THEN X TO LAUNCH', 'JUMP THEN BOOST TO LAUNCH'), '#ff3fb4'],
};

export class Game {
  constructor(opts) {
    this.sfx = opts.sfx;
    this.music = opts.music;
    this.demo = !!opts.demo;
    this.tutorial = !!opts.tutorial; // scripted How-to-Drive course: no generation, spawns or checkpoints
    this.onEvent = opts.onEvent || (() => {});
    this.v = VEHICLES[opts.vehicle ?? 0];
    this.autopilot = this.demo || !!opts.autopilot;
    this.vi = new VirtualInput();
    this.particles = new Particles();
    this.score = 0;
    this.lives = 3;
    this.lap = 1;
    this.lifeIdx = 0;
    this.seen = new Set(this.demo || this.tutorial ? Object.keys(TAGS) : []);
    this.hints = new Set(this.tutorial ? ['slow', 'top', 'crane'] : []);
    this.t = 0;
    const v = this.v;
    this.player = {
      x: 0, alt: 0, vy: 0, speed: 0, grounded: true, state: 'drive',
      hw: v.hit.w / 2, h: v.hit.h, armor: v.armor, maxArmor: v.armor, shownArmor: v.armor,
      boosts: v.boosts, maxBoosts: 5, invuln: 0, boostT: 0, launched: false, dbl: false,
      flip: 0, flipping: false, pitch: 0, chain: 0, jumpBuf: 0, coyote: 0, fireCD: 0, hurtT: 0,
      onRamp: null, cleared: 0, wheel: 0, slowT: 0, airT: 0,
    };
    this.startZone(opts.zone || 0);
  }

  // ------------------------------------------------------------------ zone setup
  startZone(z) {
    this.zone = z;
    this.Z = ZONES[z];
    const p = this.player;
    p.x = 0; p.alt = 0; p.vy = 0; p.grounded = true; p.state = 'drive'; p.speed = 0; p.onRamp = null;
    p.invuln = 0; p.boostT = 0; p.chain = 0;
    p.boosts = Math.max(p.boosts, this.v.boosts);
    this.camX = p.x - PLAYER_X;
    this.sectionLen = this.Z.sectionLen;
    this.zoneStart = 420;
    this.zoneEnd = this.zoneStart + this.sectionLen * SECTIONS;
    this.checkpoint = 1;
    this.bollards = []; this.craters = []; this.ramps = []; this.pickups = [];
    this.helis = []; this.raiders = []; this.falling = []; this.shots = [];
    this.bossQueue = this.Z.boss.slice();
    this.boss = null;
    this.bossTotal = this.bossQueue.length;
    this.level = new Level(this, 1000 + z * 77 + this.lap * 13 + (this.demo ? Math.floor(Math.random() * 999) : 0));
    this.heliT = 6; this.raiderT = 8;
    this.phase = 'intro'; this.phaseT = 0;
    this.banner = null; this.tally = null;
    this.shake = 0; this.flash = 0; this.lightning = 0; this.lightT = rand(3, 7);
    this.stats = { clean: 0, helis: 0, held: 0, smashed: 0 };
    this.dmgScale = Math.min(1, 0.55 + 0.12 * z + 0.2 * (this.lap - 1));
    if (this.tutorial) { this.level.quiet = true; this.phase = 'run'; }
    else if (!this.demo) this.music.play(this.Z.song, true);
    this.music.setDanger(0);
  }

  get L() { return this.zone + 5 * (this.lap - 1); }
  get progress() { return clamp((this.player.x - this.zoneStart) / (this.zoneEnd - this.zoneStart), 0, 1); }

  // ------------------------------------------------------------------ main update
  update(dt, input) {
    this.t += dt;
    this.phaseT += dt;
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
    this.shake = Math.max(0, this.shake - dt * 30);
    this.flash = Math.max(0, this.flash - dt * 3);
    let ctl = input;
    if (this.autopilot && this.phase !== 'continue') { autopilot(this, this.vi); ctl = this.vi; }

    switch (this.phase) {
      case 'intro':
        if (this.phaseT > 2.4) { this.phase = 'run'; this.phaseT = 0; if (!this.demo && this.zone === 0 && this.lap === 1) this.banner = { title: 'GO!', t: 1.2, color: '#7dff7a' }; }
        this.sim(dt, ctl);
        break;
      case 'run': case 'bossWarn': case 'boss':
        this.sim(dt, ctl);
        break;
      case 'clear':
        this.sim(dt, ctl, true);
        this.updateTally(dt);
        break;
      case 'continue':
        this.particles.update(dt);
        this.contT -= dt;
        if (input.pressed('start') || (this.demo && this.contT < 9)) {
          if (this.demo) { this.onEvent('demoEnd'); return; }
          this.onEvent('continue');
          this.score = this.score; this.lives = 3;
          this.respawn();
          this.phase = this.phaseBefore || 'run';
          this.sfx.start();
        } else if (this.contT <= 0) {
          this.phase = 'over';
          this.onEvent('gameover', { score: this.score, zone: this.zone + 1 + 5 * (this.lap - 1) });
        }
        break;
      case 'over':
        this.particles.update(dt);
        break;
    }
    if (this.vi) this.vi.consume();
    if (this.demo && this.t > 34) this.onEvent('demoEnd');
  }

  sim(dt, ctl, cruising = false) {
    const p = this.player;
    if (p.state === 'drive') this.drive(dt, cruising ? null : ctl);
    else if (p.state === 'crane') this.craneStep(dt);
    else if (p.state === 'dead') this.deadStep(dt);

    // camera
    const lead = PLAYER_X + clamp(p.speed / this.v.top, 0, 1.3) * 26;
    this.camLead = this.camLead === undefined ? lead : this.camLead + (lead - this.camLead) * Math.min(1, dt * 2);
    this.camX = p.x - this.camLead;

    this.level.generate(this.camX + W + 320);
    this.world(dt);
    if (!this.tutorial && (this.phase === 'run' || this.phase === 'boss')) this.spawns(dt);
    if (!cruising && !this.tutorial) this.progressStep();
    this.particles.update(dt);
    this.cleanup();

    // extra lives
    if (this.lifeIdx < EXTRA_LIVES.length && this.score >= EXTRA_LIVES[this.lifeIdx]) {
      this.lifeIdx++; this.lives++; this.sfx.extraLife();
      this.banner = { title: '1UP!', sub: 'EXTRA LIFE', t: 2, color: '#7dff7a' };
    }
    // engine + music feel
    const sp = clamp(p.speed / this.v.top, 0, 1.3);
    this.sfx.engineUpdate(!this.demo && p.state !== 'dead', sp, p.boostT > 0);
    if (!this.demo && !this.tutorial) {
      this.music.setIntensity(0.3 + sp * 0.6);
      this.music.setDanger(p.armor < p.maxArmor * 0.3 ? 1 : 0);
      let rv = 0;
      for (const h of this.helis) rv = Math.max(rv, 0.35 - Math.abs(h.x - this.camX - 200) / 900);
      if (this.boss && this.boss.type === 'skyhook') rv = 0.4;
      this.sfx.rotorUpdate(Math.max(0, rv));
    }
    // storm weather
    if (this.Z.weather === 'storm') {
      this.lightning = Math.max(0, this.lightning - dt * 4);
      this.lightT -= dt;
      if (this.lightT <= 0) { this.lightning = 1; this.lightT = rand(4, 9); if (!this.demo) this.sfx.thunder(); }
    }
  }

  // ------------------------------------------------------------------ player
  drive(dt, ctl) {
    const p = this.player, v = this.v;
    p.invuln = Math.max(0, p.invuln - dt);
    p.boostT = Math.max(0, p.boostT - dt);
    p.hurtT = Math.max(0, p.hurtT - dt);
    p.slowT = Math.max(0, p.slowT - dt);
    p.fireCD -= dt;
    p.jumpBuf = Math.max(0, p.jumpBuf - dt);
    p.coyote = Math.max(0, p.coyote - dt);
    p.shownArmor = approach(p.shownArmor, p.armor, dt * 40);

    const gas = ctl ? ctl.down('right') : true;
    const brake = ctl ? ctl.down('left') : false;
    if (ctl && (ctl.pressed('jump') || ctl.pressed('up'))) p.jumpBuf = 0.13;

    // speed
    if (p.grounded) {
      let target = gas ? v.top : brake ? v.top * 0.2 : v.top * 0.45;
      let rate = target > p.speed ? v.accel : 480;
      if (p.boostT > 0) { target = v.top * 1.25; rate = v.accel * 3; }
      if (this.phase === 'intro' && !gas) { target = v.top * 0.45; }
      p.speed = approach(p.speed, target, rate * dt);
    } else if (p.boostT > 0) p.speed = approach(p.speed, v.top * 1.25, v.accel * 2 * dt);

    // jump
    const canJump = p.grounded || p.coyote > 0;
    if (p.jumpBuf > 0 && canJump) {
      p.jumpBuf = 0; p.coyote = 0;
      if (p.speed >= v.jumpSpeed) {
        p.vy = v.jumpV + (p.speed - v.jumpSpeed) * 0.12;
        this.sfx.jump();
      } else {
        p.vy = 210;
        p.slowT = 1.2;
        this.sfx.hop();
        if (!this.hints.has('slow') && !this.demo) { this.hints.add('slow'); this.banner = { title: 'TOO SLOW!', sub: say('HOLD GAS PAST THE JUMP LINE', 'GET PAST THE JUMP LINE FIRST'), t: 2.2, color: '#ffd23a' }; }
      }
      p.grounded = false; p.launched = false; p.dbl = false; p.cleared = 0; p.onRamp = null; p.airT = 0;
      this.particles.dust(p.x - p.hw, 5, -p.speed * 0.2);
    } else if (ctl && ctl.pressed('jump') && !p.grounded && v.doubleJump && !p.dbl) {
      p.dbl = true; p.vy = Math.max(p.vy, 320); p.flipping = true; p.flip = 0;
      this.sfx.jump();
      this.particles.sparks(p.x, GROUND - p.alt - 4, 6, '#36e6ff', 80);
    }

    // boost: nitro on the ground, launch in the air
    if (ctl && ctl.pressed('boost')) {
      if (p.boosts <= 0) { this.sfx.empty(); this.pop(p.x, GROUND - p.alt - 30, 'NO BOOST', '#ff5f7a'); }
      else if (p.grounded) {
        p.boosts--; p.boostT = 0.9; p.speed = Math.max(p.speed, v.jumpSpeed + 25);
        this.sfx.nitro(); this.pop(p.x, GROUND - 36, 'NITRO!', '#36e6ff');
      } else if (!p.launched) {
        p.boosts--; p.launched = true; p.vy = Math.max(p.vy, v.launchV); p.speed += 70; p.boostT = 0.5;
        this.sfx.launch(); this.pop(p.x, GROUND - p.alt - 30, 'LAUNCH!', '#ff3fb4', true);
        this.particles.explosion(p.x - p.hw, GROUND - p.alt + 2, 0.4);
      }
    }

    // fire the roof cannon
    if (ctl && ctl.down('fire') && p.fireCD <= 0 && this.shots.length < 8) {
      p.fireCD = 0.18;
      const mx = p.x - v.w / 2 + v.muzzle[0], my = GROUND - p.alt - v.h + v.muzzle[1];
      this.shots.push({ kind: 'up', x: mx, y: my, vx: p.speed + SHOT_VX, vy: SHOT_VY, alive: true, life: 2 });
      this.shots.push({ kind: 'fwd', x: p.x + p.hw, y: GROUND - p.alt - 10, vx: p.speed + 420, vy: 0, alive: true, life: 0.5 });
      this.sfx.fire();
    }

    // integrate
    const prevAlt = p.alt;
    p.x += p.speed * dt;
    p.wheel += p.speed * dt;
    const gnd = this.supportAt(p.x, prevAlt);
    if (p.grounded) {
      if (p.onRamp && p.x > p.onRamp.x + p.onRamp.len) {
        p.vy = 300 + p.speed * 0.45; p.grounded = false; p.launched = false; p.dbl = false; p.cleared = 0; p.airT = 0;
        p.onRamp = null; this.sfx.jump(); this.pop(p.x, GROUND - 60, 'RAMP!', '#F8DF8D');
      } else {
        const ramp = this.rampAt(p.x);
        p.onRamp = ramp;
        if (!ramp && gnd < p.alt - 2) { // rolled off the end of a bollard row
          p.grounded = false; p.vy = 0; p.coyote = 0.12; p.launched = false; p.dbl = false; p.cleared = 0; p.airT = 0;
        } else p.alt = gnd;
      }
    }
    if (!p.grounded) {
      p.airT += dt;
      p.vy -= GRAVITY * dt;
      p.alt += p.vy * dt;
      if (p.alt <= gnd && p.vy < 0) this.land(p, gnd);
    } else if (p.alt <= 0 && this.rampAt(p.x) === null && p.speed > 10 && Math.random() < dt * p.speed / 30) {
      this.particles.dust(p.x - p.hw, 1, -p.speed * 0.1, '#8a8090');
    }
    if (p.flipping) {
      p.flip += dt * Math.PI * 2 / 0.55;
      if (p.flip >= Math.PI * 2) { p.flip = 0; p.flipping = false; p.flipDone = true; this.sfx.flip(); }
    }
    p.pitch = p.grounded ? (p.onRamp ? -0.4 : 0) : clamp(-p.vy / 1400, -0.3, 0.32);
    if (p.boostT > 0 && Math.random() < 0.9) this.particles.flame(p.x - this.v.w / 2 + 2, GROUND - p.alt - 8, p.speed);
    if (p.armor < p.maxArmor * 0.35 && Math.random() < dt * 14) this.particles.smoke(p.x + 8, GROUND - p.alt - p.h, 1, '#4a4458', p.speed * 0.4);

    this.collide(prevAlt);
  }

  land(p, gnd) {
    const hard = p.vy < -620;
    p.alt = gnd; p.vy = 0; p.grounded = true;
    p.coyote = 0.06;
    if (p.flipping) { // botched the flip
      p.flipping = false; p.flip = 0;
      this.hurtPlayer(6, 'hit', 'BAD LANDING');
    } else if (p.flipDone) {
      p.flipDone = false;
      this.addScore(500); this.pop(p.x, GROUND - 40, 'FLIP! +500', '#36e6ff', true);
    }
    if (p.cleared >= 2) {
      const bonus = p.cleared >= 3 ? 1500 : 500;
      this.addScore(bonus);
      this.pop(p.x, GROUND - 52, (p.cleared >= 3 ? 'TRIPLE! +' : 'DOUBLE! +') + bonus, '#ff3fb4', true);
      this.sfx.fanfare();
    }
    if (gnd > 5 && !this.rampAt(p.x)) {
      this.addScore(100); this.pop(p.x, GROUND - gnd - 40, 'TOP RIDE! +100', '#F8DF8D');
      if (!this.hints.has('top') && !this.demo) { this.hints.add('top'); this.banner = { title: 'RIDE THE TOPS', sub: 'CRASH-RATED BOLLARDS HOLD YOUR WEIGHT TOO', t: 2, color: '#F4B223' }; }
    }
    p.cleared = 0; p.launched = false; p.dbl = false;
    this.sfx.land(hard);
    this.particles.dust(p.x, hard ? 8 : 4, 0);
    if (hard) { this.shake = Math.max(this.shake, 4); if (this.v.id === 'gt') this.hurtPlayer(3, 'hit', null); }
    if (p.jumpBuf > 0) { /* buffered jump fires next step */ }
  }

  /** Height the car can rest on at x: the road, a ramp, or the flat top of crash-rated bollards. */
  supportAt(x, alt) {
    let s = this.groundAt(x);
    const hw = this.player.hw;
    for (const b of this.bollards) {
      if (b.state !== 'up' || (b.kind !== 'crash' && b.kind !== 'retract') || b.h < 6) continue;
      if (Math.abs(b.x - x) < hw + b.w / 2 - 3 && alt >= b.h - (b.kind === 'retract' ? 8 : 4)) s = Math.max(s, b.h);
    }
    return s;
  }

  groundAt(x) {
    const r = this.rampAt(x);
    return r ? (r.h * (x - r.x)) / r.len : 0;
  }

  rampAt(x) {
    for (const r of this.ramps) if (x >= r.x && x <= r.x + r.len) return r;
    return null;
  }

  // ------------------------------------------------------------------ collisions
  collide(prevAlt) {
    const p = this.player, v = this.v;
    for (const b of this.bollards) {
      if (b.state !== 'up') continue;
      const dx = Math.abs(b.x - p.x);
      if (dx > 60) {
        if (!b.passed && p.x - p.hw > b.x + b.w / 2) b.passed = true;
        continue;
      }
      const h = b.h;
      const overlapX = dx < p.hw + b.w / 2 - 1;
      if (overlapX && p.alt < h - 2 && h > 5 && b.kind === 'retract' && b.x - b.w / 2 < p.x + p.hw - 8) {
        p.alt = h; p.grounded = true; p.vy = 0; b.passed = true;
        continue;
      }
      if (overlapX && p.alt < h - 2 && h > 5) {
        if (p.invuln > 0 && b.kind !== 'crash' && b.kind !== 'retract') { this.breakOrBend(b, false); continue; }
        if (prevAlt >= h - 3 && !p.grounded) this.topHit(b);
        else this.sideHit(b);
        if (p.state !== 'drive') return;
        continue;
      }
      if (!b.passed && p.x - p.hw > b.x + b.w / 2) {
        b.passed = true;
        if (p.alt > 0 && h > 5 && !p.grounded) this.cleanJump(b);
      }
    }
    for (const c of this.craters) {
      c.cool = Math.max(0, (c.cool || 0) - 1 / 60);
      if (!c.passed && p.x - p.hw > c.x + c.w / 2) { c.passed = true; if (!p.grounded && p.alt > 4) this.cleanJump(c); }
      if (p.grounded && c.cool <= 0 && Math.abs(c.x - p.x) < c.w / 2 - 6) {
        c.cool = 1; c.passed = true;
        this.hurtPlayer(8, 'crater', v.dmg.crater < 0.5 ? null : 'POTHOLE!');
        p.vy = 170; p.grounded = false; p.cleared = 0; p.launched = false; p.dbl = false;
        p.speed *= v.dmg.crater < 0.5 ? 0.92 : 0.62;
        this.sfx.bump();
        this.particles.debris(p.x, GROUND - 2, ['#5a4636', '#8a6e56'], 6, 0.6);
      }
    }
    for (const r of this.ramps) {
      if (!r.passed && p.x > r.x + r.len) r.passed = true;
    }
    for (const k of this.pickups) {
      if (k.taken) continue;
      if (Math.abs(k.x - p.x) < p.hw + 6 && k.alt + 12 > p.alt && k.alt < p.alt + p.h + 4) this.collect(k);
    }
  }

  cleanJump(o) {
    const p = this.player;
    p.chain = Math.min(10, p.chain + 1);
    p.cleared++;
    this.stats.clean++;
    const crash = o.kind === 'crash' || o.kind === 'retract';
    const pts = (crash ? 200 : 100) * p.chain;
    this.addScore(pts);
    this.pop(o.x, GROUND - (o.h || 10) - 14, p.chain > 1 ? `CLEAN x${p.chain}` : 'CLEAN!', crash ? '#FF9D6C' : '#ffffff');
    this.sfx.clean(p.chain);
  }

  topHit(b) {
    const p = this.player;
    if (b.kind === 'deco' || b.kind === 'crate') { this.breakBollard(b, p.speed, true); p.vy = 160; this.hurtPlayer(2, 'deco', null); }
    else if (b.kind === 'steel') { this.bendBollard(b, true); p.vy = 140; this.hurtPlayer(4, 'steel', null); }
    else {
      p.vy = 260; p.alt = b.h; p.speed *= 0.9;
      this.hurtPlayer(4, 'crash', 'BONK!');
      this.sfx.clang(0.8);
      this.particles.sparks(b.x, GROUND - b.h, 8, '#ffffff', 120);
    }
    b.passed = true;
  }

  sideHit(b) {
    const p = this.player, v = this.v;
    p.chain = 0; b.passed = true;
    if (b.kind === 'deco' || b.kind === 'crate') {
      this.breakBollard(b, p.speed, true);
      p.speed *= v.plow ? 0.97 : 0.8;
      this.hurtPlayer(b.kind === 'crate' ? 5 : 4, 'deco', v.plow ? null : 'SMASH!');
    } else if (b.kind === 'steel') {
      this.bendBollard(b, true);
      p.speed *= v.plow ? 0.88 : 0.45;
      this.hurtPlayer(11, 'steel', v.plow ? 'PLOWED!' : 'BENT IT!');
    } else this.crashInto(b);
  }

  crashInto(b) {
    const p = this.player;
    p.x = b.x - b.w / 2 - p.hw - 1;
    p.speed = 0; p.vy = 0;
    p.chain = 0;
    const label = b.kind === 'retract' ? 'RETRACTABLE HELD!' : `K${[4, 8, 12][b.rating - 1]} HELD!`;
    this.heldBy(b, null, 0, label);
    this.sfx.crash();
    this.shake = 10; this.flash = 0.6;
    this.particles.debris(p.x + p.hw, GROUND - p.alt - 10, ['#9aa0aa', '#dfe4ea', this.v.color, '#8fd0ff'], 12, 1, -40);
    const dead = this.hurtPlayer(26, 'crash', null, true);
    if (dead) return;
    p.state = 'crane';
    p.crane = { t: 0, b, x0: p.x, y0: p.alt, x1: this.clearSpotAfter(b) };
    p.grounded = false;
    this.sfx.crane();
    if (!this.hints.has('crane') && !this.demo) { this.hints.add('crane'); this.banner = { title: 'RELIANCE RECOVERY', sub: 'CRASH-RATED BOLLARDS STOP CARS COLD', t: 2.4, color: '#F4B223' }; }
  }

  craneStep(dt) {
    const p = this.player, c = p.crane;
    c.t += dt;
    p.shownArmor = approach(p.shownArmor, p.armor, dt * 40);
    const t = c.t;
    const lift = Math.max(c.b.h + 14, 44);
    if (t < 0.7) { p.alt = c.y0; }
    else if (t < 1.2) { const e = (t - 0.7) / 0.5; p.alt = c.y0 + (lift - c.y0) * e * e * (3 - 2 * e); }
    else if (t < 1.7) { const e = (t - 1.2) / 0.5; p.x = c.x0 + (c.x1 - c.x0) * e * e * (3 - 2 * e); p.alt = lift; }
    else if (t < 2.05) { const e = (t - 1.7) / 0.35; p.alt = lift * (1 - e * e); p.x = c.x1; }
    else {
      p.alt = 0; p.state = 'drive'; p.grounded = true; p.speed = this.v.jumpSpeed * 0.55; p.invuln = 0.6; p.crane = null;
      this.sfx.land(false); this.particles.dust(p.x, 6, 0);
    }
    p.pitch = t > 0.7 && t < 2 ? Math.sin(t * 6) * 0.05 : 0;
  }

  /** First safe spot past a whole cluster of bollards (and any pothole right after it). */
  clearSpotAfter(b) {
    const p = this.player;
    let last = b;
    for (let guard = 0; guard < 20; guard++) {
      let next = null;
      for (const o of this.bollards) {
        if (o === last || o.state !== 'up' || o.x <= last.x || (o.h < 6 && o.kind !== 'retract')) continue;
        if (o.x - o.w / 2 - (last.x + last.w / 2) < p.hw * 2 + 18 && (!next || o.x < next.x)) next = o;
      }
      if (!next) break;
      last.passed = true;
      last = next;
    }
    last.passed = true;
    let x = last.x + last.w / 2 + p.hw + 10;
    for (let guard = 0; guard < 6; guard++) {
      const c = this.craters.find((cr) => Math.abs(cr.x - x) < cr.w / 2 + p.hw);
      const r = this.ramps.find((rp) => x + p.hw > rp.x && x - p.hw < rp.x + rp.len);
      if (c) x = c.x + c.w / 2 + p.hw + 6;
      else if (r) x = r.x + r.len + p.hw + 6;
      else break;
    }
    return x;
  }

  /** hook screen position for the renderer */
  hookPos() {
    const p = this.player, c = p.crane;
    if (!c) return null;
    const roofY = GROUND - p.alt - this.v.h;
    let y;
    if (c.t < 0.35) return null;
    if (c.t < 0.7) y = -20 + (roofY - 12 + 20) * ((c.t - 0.35) / 0.35);
    else if (c.t < 2.05) y = roofY - 12;
    else return null;
    if (c.t > 1.95) y -= (c.t - 1.95) * 400;
    return { x: p.x, y };
  }

  hurtPlayer(amount, kind, label, fromCrash = false) {
    const p = this.player;
    if (p.state === 'dead' || (p.invuln > 0 && !fromCrash)) return false;
    const dmg = amount * (this.v.dmg[kind] ?? 1) * this.dmgScale;
    if (dmg <= 0) return false;
    p.armor = Math.max(0, p.armor - dmg);
    p.hurtT = 0.3;
    if (label) this.pop(p.x, GROUND - p.alt - p.h - 12, label, '#ff5f7a');
    if (p.armor <= 0) { this.wreck(); return true; }
    if (!fromCrash) p.invuln = Math.max(p.invuln, 0.35);
    return false;
  }

  wreck() {
    const p = this.player;
    p.state = 'dead'; p.deadT = 0; p.speed *= 0.3; p.crane = null;
    this.particles.explosion(p.x, GROUND - p.alt - 10, 2);
    this.particles.debris(p.x, GROUND - p.alt - 10, ['#9aa0aa', this.v.color, this.v.dark, '#2a2a30'], 20, 1.3);
    this.sfx.explosion(true);
    this.shake = 14; this.flash = 1;
    this.lives--;
  }

  deadStep(dt) {
    const p = this.player;
    p.deadT += dt;
    p.speed = approach(p.speed, 0, 300 * dt);
    p.x += p.speed * dt;
    if (p.alt > 0) { p.vy -= GRAVITY * dt; p.alt = Math.max(0, p.alt + p.vy * dt); }
    if (Math.random() < dt * 12) this.particles.smoke(p.x, GROUND - 10, 1, '#2a2438');
    if (p.deadT > 2.2) {
      if (this.lives > 0) this.respawn();
      else if (this.demo) this.onEvent('demoEnd');
      else if (this.phase !== 'continue') { this.phaseBefore = this.phase; this.phase = 'continue'; this.contT = 10; }
    }
  }

  respawn() {
    const p = this.player;
    p.state = 'drive'; p.armor = p.maxArmor; p.shownArmor = p.maxArmor; p.alt = 0; p.vy = 0; p.grounded = true;
    p.speed = this.v.jumpSpeed * 0.6; p.invuln = 2.2; p.boosts = Math.max(p.boosts, 2); p.chain = 0;
    p.flipping = false; p.flip = 0; p.onRamp = null;
    for (const b of this.bollards) if (b.x > p.x - 40 && b.x < p.x + 300 && b.state === 'up') b.state = 'gone';
    this.craters = this.craters.filter((c) => c.x < p.x - 40 || c.x > p.x + 300);
    this.falling = [];
    this.banner = { title: 'READY!', t: 1.4, color: '#7dff7a' };
  }

  collect(k) {
    const p = this.player;
    k.taken = true;
    switch (k.kind) {
      case 'boost':
        if (p.boosts < p.maxBoosts) { p.boosts++; this.pop(k.x, GROUND - k.alt - 16, '+1 BOOST', '#36e6ff'); }
        else { this.addScore(500); this.pop(k.x, GROUND - k.alt - 16, '+500', '#36e6ff'); }
        this.sfx.pickup(); break;
      case 'wrench':
        p.armor = Math.min(p.maxArmor, p.armor + p.maxArmor * 0.35);
        this.pop(k.x, GROUND - k.alt - 16, 'REPAIRED', '#7dff7a'); this.sfx.repair(); break;
      case 'star':
        this.addScore(250); this.pop(k.x, GROUND - k.alt - 16, '+250', '#ffd23a'); this.sfx.pickup(); break;
      case 'life':
        this.lives++; this.sfx.extraLife(); this.pop(k.x, GROUND - k.alt - 16, '1UP!', '#7dff7a', true); break;
    }
    this.particles.sparks(k.x, GROUND - k.alt - 6, 8, '#ffffff', 90);
  }

  // ------------------------------------------------------------------ world objects
  world(dt) {
    const p = this.player;
    for (const b of this.bollards) {
      b.heldT = Math.max(0, (b.heldT || 0) - dt);
      if (b.kind === 'retract' && b.state === 'up') {
        // up -> lowering -> down -> rising
        const per = b.period, ph = ((this.t + b.phase) % per) / per;
        let u;
        if (ph < 0.45) u = 1; else if (ph < 0.55) u = 1 - (ph - 0.45) / 0.1; else if (ph < 0.9) u = 0; else u = (ph - 0.9) / 0.1;
        b.up = u; b.h = Math.round(b.fullH * u);
      }
    }
    for (const k of this.pickups) k.t += dt;
    for (const h of this.helis) updateHeli(this, h, dt);
    for (const r of this.raiders) updateRaider(this, r, dt);
    for (const f of this.falling) updateFalling(this, f, dt);
    if (this.boss) this.boss.update(this, dt);

    // raiders ramming the player
    for (const r of this.raiders) {
      if (r.wreck || p.state !== 'drive') continue;
      if (Math.abs(r.x - p.x) < r.w / 2 + p.hw - 2 && p.alt < 10 && r.cd <= 0) {
        r.cd = 1; r.state = 'back'; r.t = 0; r.speed = p.speed - 40;
        this.hurtPlayer(7, 'hit', 'RAMMED!');
        p.speed = Math.min(this.v.top * 1.1, p.speed + 60);
        this.sfx.bump();
        this.particles.sparks(p.x - p.hw, GROUND - 8, 8, '#ffe08a', 120);
      }
    }

    // shots
    for (const s of this.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.life -= dt;
      if (s.y < -10 || s.life <= 0) { s.alive = false; continue; }
      if (s.kind === 'fwd') {
        // forward shots ping off bollards (they still have to be jumped) but smash crates
        for (const b of this.bollards) {
          if (b.state !== 'up' || Math.abs(b.x - s.x) > b.w / 2 + 3 || GROUND - s.y > b.h) continue;
          s.alive = false;
          if (b.kind === 'crate') { this.breakBollard(b, 0, false); this.addScore(50); this.pop(b.x, GROUND - 24, '+50', '#ffd23a'); }
          else { this.particles.sparks(b.x - b.w / 2, s.y, 4, '#ffe08a', 80); this.sfx.scrape(); }
          break;
        }
        if (!s.alive) continue;
      }
      for (const h of this.helis) {
        if (!h.alive) continue;
        const sx = h.x - h.w / 2;
        if (s.x > sx && s.x < sx + h.w && s.y > h.y && s.y < h.y + h.h) {
          s.alive = false; h.hp--; h.flash = 0.08; this.sfx.hit();
          this.particles.sparks(s.x, s.y, 4, '#ffffff', 80);
          if (h.hp <= 0) this.heliDown(h);
          break;
        }
      }
      if (!s.alive) continue;
      for (const f of this.falling) {
        if (!f.alive) continue;
        if (Math.abs(f.x - s.x) < 9 && Math.abs(f.y - s.y) < 11) {
          f.alive = false; s.alive = false;
          this.particles.explosion(f.x, f.y, 0.5); this.sfx.explosion(false);
          const pts = f.kind === 'bomb' ? 50 : 150;
          this.addScore(pts); this.pop(f.x, f.y - 8, '+' + pts, '#ffd23a');
          break;
        }
      }
      if (!s.alive) continue;
      if (this.boss && this.boss.shot(this, s)) s.alive = false;
    }
  }

  heliDown(h) {
    h.alive = false;
    this.stats.helis++;
    this.addScore(h.points);
    this.pop(h.x, h.y, '+' + h.points, '#ffd23a', true);
    this.particles.explosion(h.x, h.y + h.h / 2, 1.3);
    this.particles.debris(h.x, h.y + h.h / 2, ['#2f2b40', '#4c4566', '#c8102e', '#ff3048'], 14, 1, this.player.speed * 0.8);
    this.sfx.explosion(true);
    this.shake = Math.max(this.shake, 5);
    // a downed chopper sometimes drops supplies
    if (Math.random() < 0.5) this.pickups.push({ kind: Math.random() < 0.5 ? 'boost' : this.player.armor < this.player.maxArmor * 0.6 ? 'wrench' : 'star', x: h.x + 120, alt: 24, t: 0, taken: false });
  }

  spawnBomb(x, y, vx) { this.falling.push(makeBomb(x, y, vx)); this.sfx.whistle(); }
  spawnDrop(x, y, vx, kind) { this.falling.push(makeDrop(x, y, vx, kind)); }
  spawnThrown(x, y, vx, vy, what) { this.falling.push(makeThrown(x, y, vx, vy, what)); }
  dropKind() { const r = Math.random(); return r < 0.5 ? 'crash' : r < 0.75 ? 'steel' : 'crate'; }
  pickThrow() { const r = Math.random(); return r < 0.35 ? 'crash' : r < 0.55 ? 'steel' : r < 0.75 ? 'deco' : 'rock'; }

  bombLand(f) {
    const p = this.player;
    this.particles.explosion(f.x, GROUND - 6, 0.9);
    this.sfx.explosion(false);
    this.shake = Math.max(this.shake, 3);
    if (p.state === 'drive' && Math.abs(f.x - p.x) < p.hw + 8 && p.alt < 16) { this.hurtPlayer(12, 'hit', 'DIRECT HIT!'); p.vy = 200; p.grounded = false; p.cleared = 0; return; }
    if (f.x > p.x + p.hw + 30 && !this.nearObstacle(f.x, 40)) this.addCrater(f.x, 0);
  }

  dropLand(f) {
    const p = this.player;
    if (f.what === 'rock') {
      this.particles.debris(f.x, GROUND - 4, ['#5a4636', '#8a6e56', '#3a3346'], 10, 0.8);
      this.sfx.bump(); this.shake = Math.max(this.shake, 3);
      if (p.state === 'drive' && Math.abs(f.x - p.x) < p.hw + 6 && p.alt < 16) { this.hurtPlayer(10, 'hit', 'ROCKED!'); return; }
      if (!this.nearObstacle(f.x, 30)) this.addCrater(f.x, 0);
      return;
    }
    let x = f.x;
    const onPlayer = p.state === 'drive' && Math.abs(x - p.x) < p.hw + 8;
    if (onPlayer && p.alt < 30) {
      this.hurtPlayer(12, 'hit', 'LOOK UP!');
      this.particles.debris(x, GROUND - p.alt - 20, DEBRIS[f.what] || DEBRIS.crate, 8, 0.8);
      this.sfx.knock();
      return;
    }
    if (x < p.x + p.hw + 6 && x > p.x - p.hw - 10) return;
    const kind = f.what === 'crate' ? 'crate' : f.what;
    const b = makeBollard(kind, x, { rating: kind === 'crash' ? 2 : 1, passed: x < p.x });
    this.bollards.push(b);
    this.particles.dust(x, 8, 0, '#a89880');
    this.sfx.knock();
    this.shake = Math.max(this.shake, 2);
  }

  slamGround(x) {
    const p = this.player;
    this.particles.explosion(x, GROUND - 4, 0.8);
    this.particles.debris(x, GROUND - 4, ['#5a4636', '#8a6e56', '#3a3346'], 12, 1);
    this.sfx.explosion(false);
    this.shake = 7;
    if (p.state === 'drive' && Math.abs(x - p.x) < p.hw + 20 && p.alt < 12) this.hurtPlayer(12, 'hit', 'SLAMMED!');
    else if (!this.nearObstacle(x, 30)) this.addCrater(x, 1);
  }

  nearObstacle(x, r) {
    for (const b of this.bollards) if (b.state === 'up' && Math.abs(b.x - x) < r) return true;
    for (const c of this.craters) if (Math.abs(c.x - x) < r + c.w / 2) return true;
    for (const rp of this.ramps) if (x > rp.x - r && x < rp.x + rp.len + r) return true;
    return false;
  }

  addCrater(x, size) { this.craters.push({ x, size, w: [28, 36, 44][size], cool: 0, passed: false }); }
  addRamp(x) { this.ramps.push({ x, len: 46, h: 20, passed: false }); }

  breakOrBend(b, byPlayer) { if (b.kind === 'steel') this.bendBollard(b, byPlayer); else if (b.kind === 'deco' || b.kind === 'crate') this.breakBollard(b, this.player.speed, byPlayer); }

  breakBollard(b, speed, byPlayer) {
    b.state = 'broken';
    this.particles.debris(b.x, GROUND - b.h / 2, DEBRIS[b.kind] || DEBRIS.deco, 10, 1, speed * 0.5);
    this.particles.sparks(b.x, GROUND - b.h / 2, 5, '#ffe08a', 120);
    this.sfx.smash();
    if (byPlayer) { this.stats.smashed++; this.shake = Math.max(this.shake, 2); }
  }

  bendBollard(b, byPlayer) {
    b.state = 'bent';
    this.particles.sparks(b.x, GROUND - 10, 10, '#ffe08a', 140);
    this.sfx.bend();
    if (byPlayer) this.shake = Math.max(this.shake, 5);
  }

  heldBy(b, who, pts, label) {
    b.heldT = 1;
    this.stats.held++;
    this.particles.sparks(b.x - b.w / 2, GROUND - b.h / 2, 16, '#ffffff', 200);
    this.sfx.clang(1);
    if (pts) this.addScore(pts);
    this.pop(b.x, GROUND - b.h - 16, label || (pts ? `HELD! +${pts}` : 'HELD!'), '#ffffff', true);
    if (who) { this.shake = Math.max(this.shake, 9); this.sfx.crash(); this.flash = 0.4; }
  }

  raiderHeld(e, b) {
    e.wreck = true; e.speed *= 0.2;
    e.x = b.x - b.w / 2 - e.w / 2;
    const p = this.player;
    p.chain = Math.min(10, p.chain + 1);
    const pts = 1000 * p.chain;
    this.heldBy(b, 'raider', pts, `BOLLARD HELD! +${pts}`);
    this.particles.explosion(e.x + e.w / 2, GROUND - 10, 1);
    this.sfx.explosion(false);
    this.sfx.wreckEnemy(p.chain);
  }

  // ------------------------------------------------------------------ spawning + progress
  spawns(dt) {
    const L = this.L;
    const sec = this.level.sectionAt(this.player.x);
    if (this.phase === 'run' && sec >= this.Z.heliFrom) {
      this.heliT -= dt;
      if (this.heliT <= 0) {
        this.heliT = Math.max(4.5, 11 - L * 1.3) * rand(0.8, 1.25);
        const max = Math.min(3, 1 + Math.floor(L / 2));
        if (this.helis.length < max) this.helis.push(makeHeli(this, L >= 1 && Math.random() < 0.38 ? 'mule' : 'hornet'));
      }
    }
    if (this.phase === 'run' && sec >= this.Z.raiderFrom) {
      this.raiderT -= dt;
      if (this.raiderT <= 0) {
        this.raiderT = Math.max(5, 12 - L) * rand(0.8, 1.3);
        const live = this.raiders.filter((r) => !r.wreck).length;
        if (live < (L > 3 ? 2 : 1)) this.raiders.push(makeRaider(this));
      }
    }
    if (this.phase === 'boss' && this.boss && this.boss.type !== 'skyhook' && L >= 3) {
      this.heliT -= dt;
      if (this.heliT <= 0) { this.heliT = rand(9, 13); if (this.helis.length < 1) this.helis.push(makeHeli(this, 'hornet')); }
    }
  }

  progressStep() {
    const p = this.player;
    if (this.phase === 'run') {
      const cpX = this.zoneStart + this.checkpoint * this.sectionLen;
      if (this.checkpoint < SECTIONS && p.x >= cpX) {
        this.checkpoint++;
        this.addScore(1000);
        this.banner = { title: 'CHECKPOINT ' + LETTERS[this.checkpoint - 1], sub: '+1000', t: 1.8, color: '#7dff7a' };
        this.sfx.checkpoint();
        this.particles.confetti(cpX, 130, 24);
      }
      if (p.x >= this.zoneEnd) this.nextBoss();
    } else if (this.phase === 'bossWarn' && this.phaseT > 2.8) {
      this.phase = 'boss'; this.phaseT = 0;
      const type = this.bossQueue.shift();
      const scale = 1 + 0.12 * this.zone + 0.3 * (this.lap - 1);
      const hp = type === 'juggernaut' ? BOSS_HP.juggernaut + (this.zone >= 3 ? 1 : 0) + (this.lap - 1) : Math.round(BOSS_HP[type] * scale);
      this.boss = makeBoss(this, type, hp);
      this.level.bossMode = type;
      this.level.nextX = Math.max(this.level.nextX, p.x + 300);
    }
  }

  nextBoss() {
    const type = this.bossQueue[0];
    this.phase = 'bossWarn'; this.phaseT = 0;
    const info = BOSS_INFO[type];
    this.banner = { title: 'WARNING', sub: info.name + ' APPROACHING', hint: info.hint, t: 3.2, color: '#ff3048', warn: true };
    this.sfx.siren && this.sfx.siren();
    if (!this.demo) this.music.play('boss');
    for (const h of this.helis) h.leaving = true;
    this.level.bossMode = 'skyhook';
    this.level.nextX = Math.max(this.level.nextX, this.player.x + 500);
  }

  bossDefeated(b) {
    const pts = 10000 * (this.zone + 1) * this.lap;
    this.addScore(pts);
    this.pop(b.x || this.player.x + 200, 100, `${BOSS_INFO[b.type].name} DOWN! +${pts}`, '#ffd23a', true);
    this.shake = 16; this.flash = 1;
    this.sfx.explosion(true);
    this.boss = null;
    if (this.bossQueue.length) { this.nextBoss(); return; }
    this.phase = 'clear'; this.phaseT = 0;
    this.level.quiet = true;
    this.player.invuln = 99;
    for (const h of this.helis) h.leaving = true;
    for (const r of this.raiders) if (!r.wreck) r.state = 'back';
    const p = this.player;
    this.tally = {
      rows: [
        ['ZONE CLEAR', 5000 * (this.zone + 1) * this.lap],
        ['CLEAN JUMPS x' + this.stats.clean, this.stats.clean * 100],
        ['BOLLARDS HELD x' + this.stats.held, this.stats.held * 250],
        ['ARMOR BONUS', Math.round((p.armor / p.maxArmor) * 100) * 50],
      ],
      shown: 0, t: 0, done: false,
    };
    this.sfx.stageClear();
    if (!this.demo) this.music.stop();
  }

  updateTally(dt) {
    const T = this.tally;
    if (!T) return;
    T.t += dt;
    if (!T.done && T.t > 1.6 + T.shown * 0.7) {
      if (T.shown < T.rows.length) { this.addScore(T.rows[T.shown][1]); T.shown++; this.sfx.tally(); }
      else T.done = true;
    }
    if (T.done && T.t > 2.2 + T.rows.length * 0.7 + 2) {
      this.tally = null;
      this.onEvent('zoneClear', { zone: this.zone });
    }
  }

  /** Called by main after the bonus stage (or immediately) to move on. */
  nextZone(reward = {}) {
    const p = this.player;
    if (reward.boosts) p.boosts = Math.min(p.maxBoosts, p.boosts + reward.boosts);
    if (reward.score) this.addScore(reward.score);
    p.armor = Math.min(p.maxArmor, p.armor + p.maxArmor * 0.5 + (reward.armor || 0));
    p.shownArmor = p.armor;
    let z = this.zone + 1;
    if (z >= ZONES.length) { z = 0; this.lap++; }
    this.startZone(z);
  }

  cleanup() {
    const left = this.camX - 140;
    this.bollards = this.bollards.filter((b) => b.x > left && b.state !== 'gone');
    this.craters = this.craters.filter((c) => c.x > left);
    this.ramps = this.ramps.filter((r) => r.x + r.len > left);
    this.pickups = this.pickups.filter((k) => k.x > left && !k.taken);
    this.helis = this.helis.filter((h) => h.alive);
    this.raiders = this.raiders.filter((r) => r.alive);
    this.falling = this.falling.filter((f) => f.alive);
    this.shots = this.shots.filter((s) => s.alive);
  }

  addScore(n) { this.score += Math.round(n); }
  pop(x, y, text, color, big) { this.particles.pop(x, y, text, color, big); }
}

export { RNG };
