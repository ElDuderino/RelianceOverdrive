// HOW TO DRIVE: a short, skippable, self-driving lesson. A scripted driver plays a real Game in
// tutorial mode while captions show which key does what (the key caps light up as it "presses"
// them). Shown before a new game and as a silent attract-mode page.
import { W } from '../core/util.js';
import { say } from '../core/platform.js';
import { VirtualInput } from '../core/input.js';
import { drawText } from '../core/font.js';
import { Game } from './game.js';
import { makeBollard } from './level.js';
import { makeHeli } from './enemies.js';
import { drawKey } from '../ui/keys.js';

const K = { gas: { k: say('>', 'GAS'), a: 'right' }, brake: { k: say('<', 'BRAKE'), a: 'left' }, jump: { k: say('SPACE', 'JUMP'), a: 'jump' }, boost: { k: say('X', 'BOOST'), a: 'boost' }, fire: { k: say('Z', 'FIRE'), a: 'fire' } };

/** Front edge of the first standing thing in `objs` ahead of the car, minus the car's nose. */
function gapTo(p, objs) {
  let d = 1e9;
  for (const b of objs) if (b.state === 'up') d = Math.min(d, b.x - b.w / 2 - (p.x + p.hw));
  return d;
}
const lead = (p) => p.speed * 0.1 + 5;

const STEPS = [
  {
    keys: [K.gas], cap: say('HOLD RIGHT TO DRIVE', 'GAS IS AUTOMATIC'), sub: 'GET PAST THE JUMP LINE ON YOUR SPEEDOMETER',
    ctl(s, vi) { vi.set('right', true); },
    done: (s) => s.t > 2.4,
  },
  {
    keys: [K.jump], cap: 'JUMP', sub: 'CLEAR BOLLARDS FOR POINTS AND CHAIN BONUSES',
    setup(s) { s.add('deco', 300); s.add('steel', 520); },
    ctl(s, vi, p) { vi.set('right', true); if (p.grounded && gapTo(p, s.objs) <= lead(p)) vi.tap('jump'); },
    done: (s, p) => p.x > s.last() + 40 && p.grounded,
  },
  {
    keys: [K.gas], cap: 'DECORATIVE BOLLARDS BREAK', sub: 'SMASH THROUGH THEM - BUT EACH HIT DENTS YOUR ARMOR',
    setup(s) { s.add('deco', 260); s.add('deco', 300); },
    ctl(s, vi) { vi.set('right', true); },
    done: (s, p) => p.x > s.last() + 90,
  },
  {
    keys: [K.brake], cap: say('HOLD LEFT TO BRAKE', 'HOLD TO SLOW DOWN'), sub: 'BELOW THE JUMP LINE YOU CAN ONLY HOP',
    ctl(s, vi, p) { vi.set('left', p.speed > s.g.v.jumpSpeed * 0.5); if (s.t > 1.3 && s.t < 1.4) vi.tap('jump'); },
    done: (s, p) => s.t > 2.2 && p.grounded,
  },
  {
    keys: [K.boost], cap: 'ON THE GROUND: NITRO BOOST', sub: 'INSTANT SPEED. BOOSTS ARE LIMITED - COLLECT MORE',
    setup(s) { s.g.pickups.push({ kind: 'boost', x: s.p.x + 330, alt: 0, t: 0, taken: false }); },
    ctl(s, vi) { vi.set('right', true); if (s.t > 0.4 && !s.fired) { s.fired = true; vi.tap('boost'); } },
    done: (s) => s.t > 2.4,
  },
  {
    keys: [K.jump, K.boost], cap: say('JUMP, THEN BOOST IN MID-AIR: LAUNCH', 'BOOST IN MID-AIR: LAUNCH'), sub: 'FLY OVER LONG ROWS OF BOLLARDS',
    setup(s) { for (let i = 0; i < 4; i++) s.add('crash', 330 + i * 34, { rating: 3 }); },
    ctl(s, vi, p) {
      vi.set('right', true);
      if (p.grounded && gapTo(p, s.objs) <= lead(p)) vi.tap('jump');
      if (!p.grounded && !p.launched && p.vy < 200) vi.tap('boost');
    },
    done: (s, p) => p.x > s.last() + 40 && p.grounded,
  },
  {
    keys: [K.jump], cap: 'LAND ON CRASH-RATED TOPS', sub: 'RIDE ALONG A ROW OF THEM - NO DAMAGE',
    setup(s) { for (let i = 0; i < 18; i++) s.add('crash', 280 + i * 20, { rating: 2 }); },
    ctl(s, vi, p) { vi.set('right', true); if (p.grounded && p.alt < 1 && gapTo(p, s.objs) <= lead(p)) vi.tap('jump'); },
    done: (s, p) => p.x > s.last() + 50 && p.grounded && p.alt < 1,
  },
  {
    keys: [K.fire], cap: 'FIRE', sub: 'YOUR ROOF CANNON SHOOTS UP AND FORWARD',
    setup(s) {
      const h = makeHeli(s.g, 'hornet');
      h.scr = W + 40; h.x = s.g.camX + h.scr; h.y = 70; h.drops = 0;
      s.g.helis.push(h); s.heli = h;
    },
    ctl(s, vi, p) { vi.set('right', p.speed < s.g.v.top * 0.7); vi.set('fire', s.heli.alive && s.heli.scr < W - 30); },
    done: (s) => (!s.heli.alive && s.t > 1) || s.t > 8,
  },
  {
    keys: [K.gas], cap: 'CRASH-RATED BOLLARDS STOP ANY CAR', sub: 'RELIANCE RECOVERY LIFTS YOU PAST THE WHOLE ROW',
    setup(s) { for (let i = 0; i < 3; i++) s.add('crash', 300 + i * 30, { rating: 3 }); },
    ctl(s, vi, p) { vi.set('right', true); if (p.state === 'crane') s.saw = true; },
    done: (s, p) => s.saw && p.state === 'drive' && s.t > 1,
  },
  {
    keys: [], cap: "YOU'RE READY!", sub: 'GOOD LUCK, DRIVER',
    ctl(s, vi) { vi.set('right', true); },
    done: (s) => s.t > 2.2,
  },
];

export class Tutorial {
  constructor({ sfx, music, vehicle = 0, onDone, attract = false }) {
    this.g = new Game({ sfx, music, vehicle, zone: 0, tutorial: true });
    this.vi = new VirtualInput();
    this.onDone = onDone;
    this.attract = attract;
    this.T = 0;
    this.i = -1;
    this.finished = false;
    if (!attract) music.play('select', true);
    this.next();
  }

  get p() { return this.g.player; }

  add(kind, dx, extra) {
    const b = makeBollard(kind, this.p.x + dx, extra);
    this.g.bollards.push(b); this.objs.push(b);
    return b;
  }

  last() { return this.objs.reduce((m, b) => Math.max(m, b.x), -1e9); }

  next() {
    this.i++;
    if (this.i >= STEPS.length) { this.finish(); return; }
    const p = this.p;
    p.armor = p.maxArmor; p.boosts = Math.max(p.boosts, 3);
    this.objs = []; this.t = 0; this.fired = false; this.saw = false; this.heli = null;
    this.step = STEPS[this.i];
    this.step.setup?.(this);
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.g.sfx.engineUpdate(false, 0, false);
    this.onDone?.();
  }

  update(dt, input) {
    if (this.finished) return;
    this.T += dt; this.t += dt;
    if (!this.attract && this.T > 0.4 && (input.pressed('start') || input.pressed('pause'))) { this.g.sfx.select(); this.finish(); return; }
    const vi = this.vi;
    for (const a of ['right', 'left', 'fire']) vi.set(a, false);
    this.step.ctl(this, vi, this.p);
    this.g.update(dt, vi);
    this.g.banner = null;
    vi.consume();
    if (this.p.state === 'drive' && this.p.armor < this.p.maxArmor * 0.5) this.p.armor = this.p.maxArmor * 0.5;
    if (this.step.done(this, this.p) || this.t > 12) this.next();
  }

  /** Caption panel; the world/HUD are drawn by the caller like a normal game. */
  draw(ctx, T) {
    const s = this.step;
    if (!s) return;
    const y = 26, h = 30;
    ctx.fillStyle = 'rgba(8,4,24,0.82)'; ctx.fillRect(0, y, W, h);
    ctx.fillStyle = '#F4B223'; ctx.fillRect(0, y, W, 1); ctx.fillRect(0, y + h - 1, W, 1);
    drawText(ctx, 'HOW TO DRIVE', 6, y + 4, { color: '#F4B223' });
    for (let k = 0; k < STEPS.length; k++) { ctx.fillStyle = k < this.i ? '#7dff7a' : k === this.i ? '#ffffff' : '#3a3260'; ctx.fillRect(6 + k * 7, y + 14, 5, 3); }
    // key caps, lit while the driver is holding / just pressed them
    let x = 86;
    for (const key of s.keys) {
      const lit = this.lit(key.a);
      x += drawKey(ctx, key.k, x, y + 4, lit) + 4;
    }
    drawText(ctx, s.cap, x + 2, y + 6, { color: '#ffffff', shadow: '#120a1c' });
    drawText(ctx, s.sub, 86, y + 18, { color: '#c8c0e0' });
    if (!this.attract && Math.floor(T * 2) % 2) drawText(ctx, say('ENTER: SKIP', 'TAP: SKIP'), W - 4, y + 4, { color: '#8a7ab0', align: 'right' });
  }

  /** Is the scripted driver using this control right now? */
  lit(a) { return this.vi.down(a) || this.flashKey(a); }

  /** Momentary actions (jump/boost) stay lit briefly after the tap. */
  flashKey(a) {
    const p = this.p;
    if (a === 'jump') return !p.grounded && p.airT < 0.25;
    if (a === 'boost') return p.boostT > 0;
    return false;
  }
}
