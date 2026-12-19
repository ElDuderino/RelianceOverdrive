// Autopilot used by the attract-mode demo (and ?autopilot for testing).
import { W } from '../core/util.js';

export function autopilot(g, vi) {
  const p = g.player, v = g.v;
  vi.set('left', false);
  vi.set('right', true);
  const onScreen = (x) => x - g.camX > 10 && x - g.camX < W - 10;
  vi.set('fire', g.helis.some((h) => onScreen(h.x)) || (g.boss && g.boss.type !== 'juggernaut') || g.falling.some((f) => onScreen(f.x)));
  if (p.state !== 'drive') return;
  if (!g.ai) g.ai = { launch: false };
  const ai = g.ai;

  // keep away from the Ripper's tracks
  if (g.boss && g.boss.type === 'ripper' && p.x + p.hw > g.boss.x - 110) vi.set('right', false);

  // nearest standing obstacle ahead
  let best = null, bd = 1e9;
  for (const b of g.bollards) {
    if (b.state !== 'up' || (b.kind !== 'retract' && b.h < 6)) continue;
    const d = b.x - b.w / 2 - (p.x + p.hw);
    if (d > -2 && d < bd) { bd = d; best = b; }
  }
  for (const c of g.craters) {
    const d = c.x - c.w / 2 + 8 - p.x;
    if (d > -2 && d < bd) { bd = d; best = c; }
  }
  if (!best) return;
  const isCrater = best.size !== undefined;
  let span = 0;
  if (!isCrater) for (const b of g.bollards) if (b !== best && b.state === 'up' && b.x > best.x && b.x - best.x < 90) span = Math.max(span, b.x - best.x);

  if (p.grounded) {
    const crashy = !isCrater && (best.kind === 'crash' || best.kind === 'retract' || span > 0);
    if (p.speed < v.jumpSpeed + 10 && bd < 220 && p.boosts > 0 && crashy) vi.tap('boost');
    const lead = isCrater ? p.speed * 0.06 : p.speed * 0.1 + 5 + (span > 0 ? 2 : 0);
    if (bd <= lead) {
      vi.tap('jump');
      ai.launch = span > 40 && p.boosts > 0;
    }
  } else if (ai.launch && !p.launched && p.vy < 220) {
    vi.tap('boost');
    ai.launch = false;
  }
}
