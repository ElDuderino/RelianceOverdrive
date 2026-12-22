// Touch controls and phone layouts. main.js only imports this file on touch-first devices.
import { H, clamp } from '../core/util.js';
import { VEHICLES } from '../game/vehicles.js';

const TAP_GUARD = 600; // ms before a new screen accepts taps, so mashing in play can't skip it
const LINEUP_Y = 155;  // vehicle select: the row of cars starts here (internal pixels)

const CSS = `
html, body { position: fixed; inset: 0; width: 100%; overscroll-behavior: none; }
body, #touch, #touch * {
  touch-action: none; -webkit-user-select: none; user-select: none;
  -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent;
}
html { --t: env(safe-area-inset-top, 0px); --b: env(safe-area-inset-bottom, 0px);
       --l: env(safe-area-inset-left, 0px); --r: env(safe-area-inset-right, 0px);
       --vh: 100vh; --deck: 0px; }
@supports (height: 100dvh) { html { --vh: 100dvh; } }
html.portrait { --deck: calc(250px + var(--b)); }
body { box-sizing: border-box; height: var(--vh); }
html.portrait body { padding: var(--t) 0 var(--deck); }
#screen {
  --ah: calc(var(--vh) - var(--deck));
  flex: none; touch-action: none; border-radius: 8px;
  width: min(100vw, calc(var(--ah) * 16 / 9)); height: min(var(--ah), calc(100vw * 9 / 16));
}

#touch { position: fixed; inset: 0; pointer-events: none; font: 700 13px/1 ui-monospace, Menlo, Consolas, monospace; color: #fff; }
#touch [hidden] { display: none !important; }
#touch button {
  position: absolute; margin: 0; padding: 0; color: inherit; font: inherit; letter-spacing: 1px; pointer-events: auto;
  background: rgba(20, 6, 44, 0.5); border: 2px solid var(--c); border-radius: 50%;
}
#touch button.on { background: var(--c); color: #0a0318; }
#touch.lesson button { pointer-events: none; }
#jump { --c: #7dff7a; width: 100px; height: 100px; right: calc(var(--r) + 14px); bottom: calc(var(--b) + 16px); }
#boost { --c: #36e6ff; width: 80px; height: 80px; right: calc(var(--r) + 24px); bottom: calc(var(--b) + 126px); }
#brake { --c: #ff5a48; width: 80px; height: 80px; left: calc(var(--l) + 14px); bottom: calc(var(--b) + 16px); }
#fire { --c: #ffd23a; width: 80px; height: 80px; left: calc(var(--l) + 14px); bottom: calc(var(--b) + 108px); }
#tools { position: absolute; top: 12%; right: calc(var(--r) + 6px); display: flex; flex-direction: column; gap: 6px; }
#touch #tools button { position: static; min-width: 62px; height: 38px; padding: 0 6px; border-radius: 8px; border-width: 1px;
  font-size: 11px; letter-spacing: 0; --c: #8a7ab0; }
html.portrait #tools { top: auto; bottom: calc(var(--b) + 200px); left: 0; right: 0; flex-direction: row; justify-content: center; }
#hint { position: absolute; left: 0; right: 0; bottom: calc(var(--b) + 150px); text-align: center; color: #8a7ab0; }
html:not(.portrait) #hint { display: none; }
#keys { position: absolute; left: calc(var(--l) + 6px); right: calc(var(--r) + 6px); bottom: calc(var(--b) + 6px);
  display: grid; gap: 4px; grid-template-columns: repeat(13, 1fr); grid-auto-rows: min(40px, 9vh); }
html.portrait #keys { grid-template-columns: repeat(8, 1fr); grid-auto-rows: 42px; }
#touch #keys button { position: static; border-radius: 6px; border-width: 1px; font-size: 16px; --c: #36e6ff; }

/* tablets: the picture goes to the top, leaving the space underneath for thumbs */
@media (orientation: landscape) and (max-aspect-ratio: 3/2) {
  body { align-items: flex-start; }
  #tools { top: auto; bottom: calc(var(--b) + 16px); left: 0; right: 0; flex-direction: row; justify-content: center; }
}
`;

function el(tag, id, parent, text = '') {
  const e = document.createElement(tag);
  if (id) e.id = id;
  e.textContent = text;
  parent.appendChild(e);
  return e;
}

// view() -> { state, phase, paused, crt, muted, sel, lit(action) }
export function initTouch({ input, synth, view, pick, unlockAudio, hidden }) {
  const root = document.documentElement;
  const canvas = document.getElementById('screen');
  document.head.appendChild(document.createElement('style')).textContent = CSS;
  document.querySelector('meta[name=viewport]').content =
    'width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no';

  const ui = el('div', 'touch', document.body);
  const hint = el('div', 'hint', ui, 'ROTATE FOR A BIGGER PICTURE');
  const tools = el('div', 'tools', ui);
  const keys = el('div', 'keys', ui);

  // ---------------------------------------------------------------- held controls
  const held = {};
  const pads = {};
  for (const [id, action] of [['brake', 'left'], ['fire', 'fire'], ['boost', 'boost'], ['jump', 'jump']]) {
    const b = el('button', id, ui, id.toUpperCase());
    const fingers = new Set();
    const sync = () => { held[action] = fingers.size > 0; b.classList.toggle('on', held[action]); };
    b.addEventListener('pointerdown', (e) => { fingers.add(e.pointerId); input.latch[action] = true; sync(); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      b.addEventListener(n, (e) => { fingers.delete(e.pointerId); sync(); });
    }
    pads[action] = { b, release: () => { fingers.clear(); sync(); } };
  }
  const releaseAll = () => { for (const a in pads) pads[a].release(); };

  // called from Input.poll(), after the keyboard and gamepad
  input.touch = (raw) => {
    if (mode !== 'drive' && mode !== 'range') return;
    for (const a in held) if (held[a]) raw[a] = true;
    if (mode === 'drive' && !raw.left) raw.right = true; // gas is automatic unless braking
  };

  // ---------------------------------------------------------------- small buttons
  // click, not pointerdown: fullscreen needs a completed tap
  function tool(text, fn) {
    const b = el('button', '', tools, text);
    b.addEventListener('click', fn);
    return b;
  }
  const latch = (a) => () => { input.latch[a] = true; };
  const bPause = tool('PAUSE', latch('pause'));
  const bMute = tool('SOUND', latch('mute'));
  const bCrt = tool('CRT', latch('crt'));
  const bFull = tool('FULL', () => {
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    // Android can also turn the picture landscape for us; elsewhere the lock just fails
    root.requestFullscreen().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  });
  const canFull = !!(document.fullscreenEnabled && root.requestFullscreen); // not on iPhone

  for (const k of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') {
    el('button', '', keys, k).addEventListener('pointerdown', () => input.typed.push(k));
  }
  el('button', '', keys, '<').addEventListener('pointerdown', () => input.typed.push('BACK'));

  // ---------------------------------------------------------------- tap / swipe on the picture
  let mode = '';
  let screenId = '';
  let screenAt = 0;
  let down = null;
  window.addEventListener('pointerdown', (e) => {
    down = null;
    if (e.target.closest?.('button')) return;
    if (mode === 'range') input.latch.jump = true; // meters are about timing: act on touch, not on release
    else down = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, screenId };
  });
  window.addEventListener('pointerup', (e) => {
    const d = down;
    if (!d || d.id !== e.pointerId) return;
    down = null;
    if (mode !== 'tap' || d.screenId !== screenId || d.at - screenAt < TAP_GUARD) return;
    const v = view();
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (v.paused) { input.latch.pause = true; return; }
    if ((v.state === 'attract' || v.state === 'select') && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      input.latch[dx < 0 ? 'right' : 'left'] = true;
      return;
    }
    if (Math.hypot(dx, dy) > 24) return;
    if (v.state === 'select') {
      const r = canvas.getBoundingClientRect();
      const i = clamp(Math.floor(((e.clientX - r.left) / r.width) * VEHICLES.length), 0, VEHICLES.length - 1);
      const y = ((e.clientY - r.top) / r.height) * H;
      if (y > LINEUP_Y && y < H && i !== v.sel) { pick(i); return; }
    }
    input.latch.start = true;
  });

  // ---------------------------------------------------------------- phone housekeeping
  // Phones only unlock audio when the finger lifts.
  window.addEventListener('pointerup', () => { unlockAudio(); if (synth.ctx?.state !== 'running') synth.ctx?.resume(); });
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { releaseAll(); hidden(); synth.ctx?.suspend(); } else synth.ctx?.resume();
  });

  // ---------------------------------------------------------------- per frame
  let last = '';
  return {
    frame() {
      const v = view();
      const portrait = innerHeight > innerWidth;
      const lesson = v.state === 'howto'; // the lesson lights up the real buttons as it "presses" them
      if (lesson) for (const a in pads) pads[a].b.classList.toggle('on', v.lit(a));

      const key = [v.state, v.paused, v.phase, portrait, v.crt, v.muted].join();
      if (key === last) return;
      last = key;
      const next = v.state === 'initials' ? 'keys'
        : v.paused || v.phase === 'continue' ? 'tap'
          : v.state === 'play' ? 'drive' : v.state === 'range' ? 'range' : 'tap';
      const id = next + v.state;
      if (id !== screenId) { releaseAll(); mode = next; screenId = id; screenAt = performance.now(); }

      root.classList.toggle('portrait', portrait);
      ui.classList.toggle('lesson', lesson);
      for (const a in pads) pads[a].b.hidden = !(mode === 'drive' || lesson || (mode === 'range' && a === 'boost' && v.phase === 'fly'));
      keys.hidden = mode !== 'keys';
      hint.hidden = v.state !== 'attract';
      const menu = v.paused || v.state === 'attract';
      bPause.hidden = !(v.paused || mode === 'drive' || mode === 'range');
      bPause.textContent = v.paused ? 'RESUME' : 'PAUSE';
      bMute.hidden = bCrt.hidden = !menu;
      bFull.hidden = !menu || !canFull;
      bMute.textContent = v.muted ? 'MUTED' : 'SOUND';
      bCrt.textContent = v.crt ? 'CRT ON' : 'CRT OFF';
    },
  };
}
