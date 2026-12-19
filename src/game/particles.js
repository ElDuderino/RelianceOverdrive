// Particle effects. Positions are world x / screen y; the road surface is at GROUND.
import { GROUND, rand, pick, glowSprite } from '../core/util.js';

export class Particles {
  constructor() { this.list = []; this.texts = []; }

  add(p) {
    if (this.list.length > 700) this.list.shift();
    this.list.push(p);
  }

  sparks(x, y, n = 10, color = '#ffe08a', speed = 160) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), s = rand(0.3, 1) * speed;
      this.add({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: rand(0.2, 0.5), t: 0, color, g: 300 });
    }
  }

  debris(x, y, colors, n = 8, power = 1, vx0 = 0) {
    for (let i = 0; i < n; i++) {
      this.add({ k: 'chunk', x, y, vx: vx0 + rand(-60, 160) * power, vy: rand(-260, -80) * power, life: rand(0.8, 1.6), t: 0,
        color: pick(colors), size: pick([2, 2, 3, 4]), g: 700, rot: rand(0, 6) });
    }
  }

  smoke(x, y, n = 1, color = '#5a5468', vx0 = 0) {
    for (let i = 0; i < n; i++) {
      this.add({ k: 'smoke', x: x + rand(-3, 3), y: y + rand(-2, 2), vx: vx0 + rand(-15, 15), vy: rand(-30, -10), life: rand(0.5, 1.1), t: 0, r: rand(2, 4), color });
    }
  }

  dust(x, n = 4, vx0 = 0, color = '#b8a890') {
    for (let i = 0; i < n; i++) {
      this.add({ k: 'smoke', x: x + rand(-6, 6), y: GROUND - rand(0, 3), vx: vx0 + rand(-30, 10), vy: rand(-20, -4), life: rand(0.3, 0.6), t: 0, r: rand(1.5, 3), color });
    }
  }

  flame(x, y, vx0) {
    this.add({ k: 'flame', x, y: y + rand(-1, 1), vx: vx0 - rand(40, 90), vy: rand(-8, 8), life: rand(0.12, 0.22), t: 0, r: rand(2, 3.5) });
  }

  explosion(x, y, scale = 1) {
    for (let i = 0; i < 10 * scale; i++) {
      const a = rand(0, Math.PI * 2), s = rand(10, 90) * scale;
      this.add({ k: 'fire', x: x + rand(-4, 4) * scale, y: y + rand(-4, 4) * scale, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: rand(0.35, 0.7), t: 0, r: rand(3, 7) * scale });
    }
    this.sparks(x, y, 10 * scale, '#ffd23a', 220 * scale);
    for (let i = 0; i < 4 * scale; i++) this.smoke(x + rand(-8, 8) * scale, y + rand(-6, 6), 1, '#3a3448');
    this.add({ k: 'ring', x, y, life: 0.3, t: 0, r: 30 * scale });
  }

  confetti(x, y, n = 20) {
    for (let i = 0; i < n; i++) {
      this.add({ k: 'chunk', x, y, vx: rand(-120, 120), vy: rand(-300, -120), life: rand(1, 1.8), t: 0,
        color: pick(['#ffd23a', '#36e6ff', '#ff3fb4', '#7dff7a', '#ffffff', '#E0592A']), size: 2, g: 420, rot: 0 });
    }
  }

  pop(x, y, text, color = '#ffffff', big = false) {
    this.texts.push({ x, y, text, color, t: 0, life: big ? 1.3 : 0.9, big });
  }

  update(dt) {
    for (const p of this.list) {
      p.t += dt;
      p.x += (p.vx || 0) * dt;
      p.y += (p.vy || 0) * dt;
      if (p.g) p.vy += p.g * dt;
      if (p.k === 'chunk' && p.y > GROUND && p.vy > 0) { p.y = GROUND; p.vy *= -0.35; p.vx *= 0.6; }
      if (p.k === 'smoke') { p.vx *= 0.97; p.r += dt * 4; }
    }
    this.list = this.list.filter((p) => p.t < p.life);
    for (const t of this.texts) { t.t += dt; t.y -= dt * (t.big ? 14 : 24); }
    this.texts = this.texts.filter((t) => t.t < t.life);
  }

  draw(ctx, camX) {
    for (const p of this.list) {
      const x = Math.round(p.x - camX), y = Math.round(p.y);
      const f = 1 - p.t / p.life;
      switch (p.k) {
        case 'spark':
          ctx.fillStyle = p.color; ctx.fillRect(x, y, f > 0.5 ? 2 : 1, 1);
          break;
        case 'chunk':
          ctx.fillStyle = p.color; ctx.fillRect(x, y, p.size, p.size);
          break;
        case 'smoke':
          ctx.globalAlpha = f * 0.7; ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
          break;
        case 'flame': {
          ctx.fillStyle = f > 0.6 ? '#fff6a0' : f > 0.3 ? '#ff8a1e' : '#c8102e';
          ctx.fillRect(x - 1, y - 1, Math.ceil(p.r * f + 1), Math.ceil(p.r * f));
          break;
        }
        case 'fire': {
          const r = p.r * (0.6 + 0.6 * (1 - f));
          ctx.fillStyle = f > 0.7 ? '#fff6c8' : f > 0.45 ? '#ffd23a' : f > 0.25 ? '#ff6a1e' : '#5a3040';
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
          if (f > 0.5) { ctx.globalCompositeOperation = 'lighter'; const g = glowSprite('#ff8a1e', r * 2.2); ctx.drawImage(g, x - g.width / 2, y - g.height / 2); ctx.globalCompositeOperation = 'source-over'; }
          break;
        }
        case 'ring':
          ctx.strokeStyle = `rgba(255,240,200,${f})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x, y, p.r * (1 - f) + 4, 0, Math.PI * 2); ctx.stroke();
          break;
      }
    }
  }
}
