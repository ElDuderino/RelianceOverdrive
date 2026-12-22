// OVERDRIVE: boot, attract mode, vehicle select, play loop, bonus stage and high scores.
import { W, H, STEP, makeCanvas } from './core/util.js';
import { TOUCH, say } from './core/platform.js';
import { Input } from './core/input.js';
import { Presenter } from './core/crt.js';
import './core/brand.js'; // starts loading the logo files
import { chromeText, drawText } from './core/font.js';
import { buildSprites } from './gfx/sprites.js';
import { Synth } from './audio/synth.js';
import { Music } from './audio/music.js';
import { SFX, SILENT } from './audio/sfx.js';
import { Game } from './game/game.js';
import { Range } from './game/range.js';
import { Tutorial } from './game/tutorial.js';
import { ZONES } from './game/zones.js';
import { VEHICLES } from './game/vehicles.js';
import { renderWorld } from './game/render.js';
import { drawHud, drawBanner, drawIntro, drawTally, drawContinue } from './ui/hud.js';
import * as S from './ui/screens.js';

const screen = makeCanvas(W, H);
const sctx = screen.getContext('2d');
const presenter = new Presenter(document.getElementById('screen'), TOUCH);
const input = new Input();
const synth = new Synth();
const music = new Music(synth);
const sfx = new SFX(synth);
buildSprites();

const params = new URLSearchParams(location.search);
const START_ZONE = Math.max(0, Math.min(ZONES.length - 1, parseInt(params.get('zone') || '1', 10) - 1));
const AUTOPILOT = params.has('autopilot');

// ---------------------------------------------------------------- persistence
const SETTINGS_KEY = 'overdrive.settings';
const SCORES_KEY = 'overdrive.scores.v2';
const RANGE_KEY = 'overdrive.rangeBest';
let settings = {};
try { settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch { settings = {}; }
presenter.crt = settings.crt !== false;
synth.muted = !!settings.mute;
const saveSettings = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ crt: presenter.crt, mute: synth.muted, vehicle: lastVehicle })); } catch { /* private mode */ } };
let lastVehicle = settings.vehicle ?? 0;
let rangeBest = 0;
try { rangeBest = parseInt(localStorage.getItem(RANGE_KEY) || '0', 10) || 0; } catch { rangeBest = 0; }

const DEFAULT_SCORES = [
  ['K12', 500000, 5], ['ACE', 400000, 5], ['M50', 320000, 4], ['RF1', 250000, 4], ['GT4', 190000, 3],
  ['VRM', 140000, 3], ['4X4', 100000, 2], ['MTO', 70000, 2], ['BLD', 40000, 1], ['RAD', 20000, 1],
].map(([name, score, zone]) => ({ name, score, zone }));

function loadScores() {
  try {
    const s = JSON.parse(localStorage.getItem(SCORES_KEY));
    if (Array.isArray(s) && s.length >= 10) return s;
  } catch { /* ignore */ }
  return DEFAULT_SCORES.slice();
}
let scores = loadScores();
const hiscore = () => scores[0].score;

// ---------------------------------------------------------------- state
let state = 'power';
let stateT = 0;
let credits = 0;
let game = null;
let demo = null;
let range = null;
let tutorial = null;
let paused = false;
let entry = null;
let highlight = -1;
let finalResult = null;
let sel = { index: lastVehicle, timer: 15 };
let garageIdx = 0;
const PAGES = [['brand', 5], ['title', 10], ['howto', 60], ['guide', 10], ['demo', 30], ['foes', 10], ['garage', 12], ['scores', 8]];
let page = 0;
let pageT = 0;

function setState(s) { state = s; stateT = 0; }

function gotoPage(i) {
  page = ((i % PAGES.length) + PAGES.length) % PAGES.length;
  pageT = 0;
  if (PAGES[page][0] === 'demo') {
    demo = new Game({
      sfx: SILENT, music, demo: true, zone: Math.floor(Math.random() * ZONES.length), vehicle: Math.floor(Math.random() * VEHICLES.length),
      onEvent: (ev) => { if (ev === 'demoEnd' && state === 'attract') gotoPage(page + 1); },
    });
  } else demo = null;
  tutorial = PAGES[page][0] === 'howto'
    ? new Tutorial({ sfx: SILENT, music: SILENT, attract: true, vehicle: Math.floor(Math.random() * VEHICLES.length), onDone: () => { if (state === 'attract') gotoPage(page + 1); } })
    : null;
  if (PAGES[page][0] !== 'scores') highlight = -1;
}

function toSelect() {
  if (credits > 0) credits--;
  sfx.start();
  demo = null;
  sel = { index: lastVehicle, timer: 15 };
  music.play('select', true);
  if (params.has('vehicle') || AUTOPILOT) { sel.index = Math.max(0, Math.min(3, parseInt(params.get('vehicle') || '0', 10))); startGame(); return; }
  setState('select');
}

function startGame() {
  lastVehicle = sel.index; saveSettings();
  if (START_ZONE === 0 && !AUTOPILOT && !params.has('range') && !params.has('notut')) {
    tutorial = new Tutorial({ sfx, music, vehicle: sel.index, onDone: () => { tutorial = null; beginRun(); } });
    setState('howto');
    return;
  }
  beginRun();
}

function beginRun() {
  sfx.announce();
  game = new Game({ sfx, music, zone: START_ZONE, vehicle: sel.index, onEvent: onGameEvent, autopilot: AUTOPILOT });
  paused = false;
  setState('play');
  if (params.has('range')) startRange();
}

function startRange() {
  range = new Range({ sfx, music, vehicle: game.v, best: rangeBest, autopilot: AUTOPILOT, onDone: onRangeDone });
  setState('range');
}

function onRangeDone(res) {
  if (res.dist > rangeBest) { rangeBest = res.dist; try { localStorage.setItem(RANGE_KEY, String(rangeBest)); } catch { /* ignore */ } }
  range = null;
  game.nextZone({ boosts: res.boosts, score: res.score });
  setState('play');
}

function onGameEvent(ev, data) {
  if (ev === 'continue') { if (credits > 0) credits--; }
  if (ev === 'gameover') { finalResult = data; setState('gameover'); sfx.gameOver(); music.stop(); }
  if (ev === 'zoneClear') startRange();
}

function toAttract(pageName = 'title') {
  game = null; range = null; tutorial = null;
  setState('attract');
  gotoPage(PAGES.findIndex((p) => p[0] === pageName));
  music.play('title');
  music.setMuffle(false);
}

// audio + fullscreen need a real user gesture
function gesture() { synth.init(); synth.resume(); if (synth.muted) synth.setMuted(true); }
window.addEventListener('keydown', (e) => {
  gesture();
  if (e.code === 'KeyF' && state !== 'initials') {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }
});
window.addEventListener('pointerdown', gesture);

// phones and tablets only; desktops never load this module
let touch = null;
if (TOUCH) {
  import('./ui/touch.js').then((m) => {
    touch = m.initTouch({
      input, synth, unlockAudio: gesture,
      view: () => ({
        state, paused, crt: presenter.crt, muted: synth.muted, sel: sel.index,
        phase: state === 'range' ? range?.phase : state === 'play' ? game?.phase : '',
        lit: (a) => !!tutorial?.lit(a),
      }),
      pick: (i) => { sel.index = i; sfx.select(); },
      hidden: () => {
        if (!paused && (state === 'range' || (state === 'play' && game.phase !== 'continue'))) { paused = true; music.setMuffle(true); }
      },
    });
  });
}

// ---------------------------------------------------------------- update
function update(dt) {
  stateT += dt;
  if (state !== 'initials' && state !== 'power') {
    if (input.pressed('mute')) { synth.setMuted(!synth.muted); saveSettings(); }
    if (input.pressed('crt')) { presenter.crt = !presenter.crt; saveSettings(); }
  }

  switch (state) {
    case 'power':
      if (input.anyPressed() || params.has('skip')) {
        gesture();
        sfx.powerOn();
        presenter.power = params.has('skip') ? 1 : 0;
        setState('boot');
      }
      break;

    case 'boot':
      presenter.power = Math.min(1, stateT / 0.7);
      if (stateT > 3.1 || (stateT > 1 && input.pressed('start')) || params.has('skip')) { presenter.power = 1; toAttract(params.has('skip') ? 'title' : 'brand'); }
      break;

    case 'attract': {
      pageT += dt;
      sfx.engineUpdate(false, 0, false);
      sfx.rotorUpdate(0);
      if (input.pressed('coin')) { credits = Math.min(99, credits + 1); sfx.coin(); }
      if (input.pressed('start') || (params.has('play') && stateT > 0.5)) {
        if (credits === 0) { credits = 1; sfx.coin(); }
        toSelect();
        return;
      }
      if (PAGES[page][0] === 'garage' && pageT > 3 * (garageIdx + 1)) garageIdx = (garageIdx + 1) % VEHICLES.length;
      if (input.pressed('right')) gotoPage(page + 1);
      else if (input.pressed('left')) gotoPage(page - 1);
      if (demo) demo.update(dt, input);
      if (tutorial) tutorial.update(dt, input);
      if (pageT > PAGES[page][1]) { gotoPage(page + 1); garageIdx = 0; }
      break;
    }

    case 'select':
      sel.timer -= dt;
      if (input.pressed('left')) { sel.index = (sel.index + VEHICLES.length - 1) % VEHICLES.length; sfx.select(); }
      if (input.pressed('right')) { sel.index = (sel.index + 1) % VEHICLES.length; sfx.select(); }
      if (input.pressed('start') || input.pressed('jump') || sel.timer <= 0) startGame();
      break;

    case 'play':
      if (input.pressed('pause') && game.phase !== 'continue') {
        paused = !paused;
        music.setMuffle(paused);
        sfx.select();
      }
      if (input.pressed('coin')) { credits = Math.min(99, credits + 1); sfx.coin(); }
      if (!paused) game.update(dt, input);
      else { sfx.engineUpdate(false, 0, false); sfx.rotorUpdate(0); }
      break;

    case 'howto':
      tutorial.update(dt, input);
      break;

    case 'range':
      sfx.engineUpdate(false, 0, false); sfx.rotorUpdate(0);
      if (input.pressed('pause')) { paused = !paused; music.setMuffle(paused); }
      if (!paused) range.update(dt, input);
      break;

    case 'gameover':
      game.update(dt, input);
      sfx.engineUpdate(false, 0, false); sfx.rotorUpdate(0);
      if (stateT > 3.6) {
        const r = finalResult || { score: 0, zone: 1 };
        if (r.score > scores[scores.length - 1].score) {
          entry = { chars: ['A', 'A', 'A'], pos: 0, score: r.score, zone: r.zone };
          sfx.highScore();
          music.play('title');
          input.takeTyped();
          setState('initials');
        } else toAttract('scores');
      }
      break;

    case 'initials': {
      const idx = (c) => S.ALPHA.indexOf(c);
      const typed = input.takeTyped();
      if (entry.pos < 3) {
        for (const k of typed) {
          if (k === 'BACK') { entry.pos = Math.max(0, entry.pos - 1); continue; }
          if (entry.pos < 3 && idx(k) >= 0) { entry.chars[entry.pos] = k; entry.pos++; sfx.select(); }
        }
        if (entry.pos < 3 && typed.length === 0) {
          const cur = idx(entry.chars[entry.pos]);
          if (input.pressed('up')) { entry.chars[entry.pos] = S.ALPHA[(cur + 1) % S.ALPHA.length]; sfx.select(); }
          if (input.pressed('down')) { entry.chars[entry.pos] = S.ALPHA[(cur - 1 + S.ALPHA.length) % S.ALPHA.length]; sfx.select(); }
          if (input.pressed('left')) entry.pos = Math.max(0, entry.pos - 1);
          if (input.pressed('right') || input.pressed('start') || input.pressed('jump')) { entry.pos++; sfx.select(); }
        }
      }
      if (entry.pos >= 3) {
        if (!entry.doneT) entry.doneT = stateT;
        if (stateT - entry.doneT > 0.6) {
          const rec = { name: entry.chars.join(''), score: entry.score, zone: entry.zone };
          scores.push(rec);
          scores.sort((a, b) => b.score - a.score);
          scores = scores.slice(0, 10);
          const h = scores.indexOf(rec);
          try { localStorage.setItem(SCORES_KEY, JSON.stringify(scores)); } catch { /* ignore */ }
          toAttract('scores');
          highlight = h;
        }
      }
      break;
    }
  }
}

// ---------------------------------------------------------------- render
function renderGame(g, T, info) {
  sctx.save();
  if (g.shake) sctx.translate(Math.round((Math.random() - 0.5) * g.shake), Math.round((Math.random() - 0.5) * g.shake));
  renderWorld(sctx, g, T);
  sctx.restore();
  if (g.flash > 0) { sctx.fillStyle = `rgba(255,255,255,${g.flash * 0.45})`; sctx.fillRect(0, 0, W, H); }
  drawHud(sctx, g, info, T);
  drawIntro(sctx, g, T);
  drawBanner(sctx, g, T);
  drawTally(sctx, g, T);
  drawContinue(sctx, g, info, T);
}

function render(T) {
  const info = { hiscore: hiscore(), credits };
  switch (state) {
    case 'power': S.drawPower(sctx, T); break;
    case 'boot': S.drawBoot(sctx, stateT); break;
    case 'attract': {
      const name = PAGES[page][0];
      if (name === 'brand') S.drawBrandSplash(sctx, pageT, PAGES[page][1]);
      else if (name === 'title') S.drawTitle(sctx, pageT, info);
      else if (name === 'demo' && demo) { renderGame(demo, T, info); S.drawDemoOverlay(sctx, T, info); }
      else if (name === 'howto' && tutorial) { renderGame(tutorial.g, T, info); tutorial.draw(sctx, T); if (Math.floor(T * 2) % 2) drawText(sctx, say('DEMO - PRESS ENTER TO PLAY', 'DEMO - TAP TO PLAY'), W / 2, 60, { color: '#ffffff', align: 'center', shadow: '#120a1c' }); }
      else if (name === 'guide') S.drawGuide(sctx, pageT, info);
      else if (name === 'foes') S.drawFoes(sctx, pageT, info);
      else if (name === 'garage') S.drawSelect(sctx, T, { index: garageIdx, timer: 0 }, info, true);
      else if (name === 'scores') S.drawScores(sctx, T, info, scores, highlight);
      break;
    }
    case 'select': S.drawSelect(sctx, T, sel, info); break;
    case 'play':
      renderGame(game, T, info);
      if (paused) S.drawPaused(sctx, T);
      break;
    case 'howto':
      if (tutorial) { renderGame(tutorial.g, T, info); tutorial.draw(sctx, T); }
      break;
    case 'range':
      range.draw(sctx, T);
      if (paused) S.drawPaused(sctx, T);
      break;
    case 'gameover': {
      renderGame(game, T, info);
      sctx.fillStyle = 'rgba(6,1,18,0.55)';
      sctx.fillRect(0, 0, W, H);
      const img = chromeText('GAME OVER', 4, 'fire');
      sctx.drawImage(img, Math.round(W / 2 - img.width / 2), 70);
      drawText(sctx, 'FINAL SCORE ' + (finalResult?.score ?? 0), W / 2, 120, { color: '#ffffff', align: 'center' });
      break;
    }
    case 'initials': S.drawInitials(sctx, T, entry); break;
  }
  touch?.frame();
  presenter.present(screen, T);
}

// ---------------------------------------------------------------- loop
const TURBO = params.has('turbo'); // test-only: lets slow headless browsers keep real time
const MAX_STEPS = TURBO ? 40 : 6;
let last = performance.now();
let acc = 0;
let T = 0;
function frame(now) {
  const dt = Math.min(TURBO ? 0.5 : 0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  T += dt;
  requestAnimationFrame(frame); // schedule first so one bad frame can never freeze the cabinet
  input.poll();
  let steps = 0;
  try {
    while (acc >= STEP && steps < MAX_STEPS) {
      update(STEP);
      input.consume();
      acc -= STEP;
      steps++;
    }
    if (steps === MAX_STEPS) acc = 0;
    render(T);
  } catch (e) {
    acc = 0;
    if (!frame.warned) { frame.warned = true; console.error(e); }
  }
}
requestAnimationFrame(frame);

// test / debug hook
window.OD = {
  get state() { return state; }, get game() { return game; }, get demo() { return demo; }, get range() { return range; }, get tutorial() { return tutorial; },
  get page() { return PAGES[page][0]; }, gotoPage: (n) => gotoPage(PAGES.findIndex((p) => p[0] === n)),
  toBoss() { if (game) { const p = game.player; p.x = game.zoneEnd - 260; game.camX = p.x - 100; game.bollards = []; game.craters = []; game.ramps = []; game.level.nextX = p.x + 200; game.checkpoint = 5; } },
};
