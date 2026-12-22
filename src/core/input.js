// Keyboard + gamepad input with edge detection that survives variable frame rates.
// No Shift bindings: tapping Shift repeatedly on Windows triggers Sticky Keys.

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'jump',
  KeyX: 'boost', KeyK: 'boost',
  KeyZ: 'fire', KeyJ: 'fire',
  KeyC: 'coin', Digit5: 'coin',
  Enter: 'start', NumpadEnter: 'start', Digit1: 'start',
  KeyP: 'pause', Escape: 'pause',
  KeyM: 'mute', KeyF: 'fullscreen', KeyV: 'crt',
};

const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'boost', 'fire', 'coin', 'start', 'pause', 'mute', 'fullscreen', 'crt'];

export class Input {
  constructor() {
    this.keys = new Set();
    this.prev = {};
    this.state = {};
    this.latch = {};
    this.anyLatch = false;
    this.typed = [];
    this.touch = null; // set by ui/touch.js on phones and tablets
    for (const a of ACTIONS) { this.prev[a] = false; this.state[a] = false; this.latch[a] = false; }

    window.addEventListener('keydown', (e) => {
      if (KEYMAP[e.code] || e.code === 'Tab') e.preventDefault();
      if (!e.repeat) {
        this.anyLatch = true;
        const a = KEYMAP[e.code];
        if (a) this.latch[a] = true; // survives press+release within one frame
        if (/^[a-zA-Z0-9]$/.test(e.key)) this.typed.push(e.key.toUpperCase());
        if (e.key === 'Backspace') this.typed.push('BACK');
      }
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('pointerdown', () => { this.anyLatch = true; });
  }

  poll() {
    const raw = {};
    for (const a of ACTIONS) raw[a] = false;
    for (const code of this.keys) { const a = KEYMAP[code]; if (a) raw[a] = true; }

    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p) continue;
      const b = (i) => p.buttons[i] && p.buttons[i].pressed;
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      if (b(14) || ax < -0.4) raw.left = true;
      if (b(15) || ax > 0.4 || b(7)) raw.right = true; // RT = gas
      if (b(6)) raw.left = true;                         // LT = brake
      if (b(12) || ay < -0.5) raw.up = true;
      if (b(13) || ay > 0.5) raw.down = true;
      if (b(0)) raw.jump = true;
      if (b(1) || b(5)) raw.boost = true;
      if (b(2) || b(3) || b(4)) raw.fire = true;
      if (b(9)) raw.start = true;
      if (b(8)) raw.coin = true;
      for (let i = 0; i < p.buttons.length; i++) if (p.buttons[i].pressed && !this._padPrev?.[i]) this.anyLatch = true;
      this._padPrev = p.buttons.map((x) => x.pressed);
    }

    if (this.touch) this.touch(raw);

    for (const a of ACTIONS) {
      if (raw[a] && !this.prev[a]) this.latch[a] = true;
      this.state[a] = raw[a];
      this.prev[a] = raw[a];
    }
  }

  down(a) { return this.state[a]; }
  pressed(a) { return this.latch[a]; }
  anyPressed() { return this.anyLatch; }
  takeTyped() { const t = this.typed; this.typed = []; return t; }

  consume() {
    for (const a of ACTIONS) this.latch[a] = false;
    this.anyLatch = false;
  }
}

/** A fake input driven by code (attract-mode demo / autopilot). */
export class VirtualInput {
  constructor() { this.state = {}; this.latch = {}; }
  set(a, v) { if (v && !this.state[a]) this.latch[a] = true; this.state[a] = v; }
  tap(a) { this.latch[a] = true; }
  down(a) { return !!this.state[a]; }
  pressed(a) { return !!this.latch[a]; }
  consume() { this.latch = {}; }
}
