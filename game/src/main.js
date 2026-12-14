// Boot and the one loop. Input actions drive the world; the world advances in
// fixed 1/60 steps; events become sound and screen-reader announcements.
// ?seed=N fixes the lake. ?shot=cover|bite|caught|shop stages that scene with
// the autopilot in shots.js, paints it and sets window.__shotReady.
import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EV_BITE, EV_CAUGHT, EV_ESCAPED, EV_HOOKED, EV_NIBBLE,
  EV_SNAPPED, EV_SPLASH, PHASE_CAUGHT, PHASE_CHARGING, PHASE_DAY_END,
  PHASE_FIGHTING, PHASE_MESSAGE, PHASE_READY, PHASE_WAITING,
} from './world.js';
import {
  ACT_BUY, ACT_CONFIRM, ACT_HELP, ACT_LOG, ACT_MUTE, ACT_PAUSE, ACT_PRESS,
  ACT_RELEASE, ACT_SELL, ACT_SHOP, ACT_SPOT, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { SELL_BUTTON, SHOP_ROWS, SPOT_TABS } from './panels.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private window */ }
}

if (shot) {
  const scene = stageShot(shot, world);
  let painted = 0;
  const paint = () => {
    renderer.draw(world, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  runGame();
}

function runGame() {
  const input = createInput(canvas, VIEW);
  let screen = SCREEN_TITLE;
  let best = readBest();
  world.state.bestDay = best;
  let accumulator = 0;
  let last = performance.now();
  let reelClickTimer = 0;

  const announce = (msg) => { status.textContent = msg; };
  const inside = (rect, p) => p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;

  function onPress() {
    audio.unlock();
    const s = world.state;
    const mouse = input.mouse;
    if (screen === SCREEN_TITLE) { screen = SCREEN_PLAY; announce('Fishing. Hold Space to charge a cast.'); return; }
    if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; return; }
    if (s.panel === 'shop') {
      const row = SHOP_ROWS.find((r) => inside(r, mouse));
      if (row && world.buyGear(row.gear.id)) { audio.buy(); announce(`Bought ${row.gear.name} upgrade.`); }
      else if (inside(SELL_BUTTON, mouse)) sell();
      else if (mouse.y < 92 || mouse.y > 640) s.panel = null;
      return;
    }
    if (s.panel) { s.panel = null; return; }
    const tab = SPOT_TABS.find((t) => inside(t, mouse));
    if (tab && (s.phase === PHASE_READY || s.phase === PHASE_CHARGING) && mouse.active) {
      world.chooseSpot(SPOT_TABS.indexOf(tab));
      return;
    }
    if (s.phase === PHASE_READY) world.beginCharge();
    else if (s.phase === PHASE_WAITING) handleEvents(world.hookPress());
    else if (s.phase === PHASE_CAUGHT || s.phase === PHASE_MESSAGE) dismiss();
    else if (s.phase === PHASE_DAY_END) nextDay();
  }

  function onRelease() {
    const s = world.state;
    if (screen !== SCREEN_PLAY || s.panel) return;
    if (s.phase === PHASE_CHARGING) { if (world.releaseCast()) audio.cast(); }
  }

  function dismiss() {
    const before = world.state.phase;
    world.dismissCard();
    if (before !== PHASE_DAY_END && world.state.phase === PHASE_DAY_END) {
      if (world.dayWorth() > best) { best = world.dayWorth(); saveBest(best); }
      announce(`Day over. The day was worth ${world.dayWorth()} coins.`);
    }
  }
  function nextDay() {
    if (world.nextDay()) { audio.coin(); announce(`Day ${world.state.day}. Afternoon light, full creel to fill.`); }
  }
  function sell() {
    const got = world.sellCreel();
    if (got > 0) { audio.coin(); announce(`Sold the creel for ${got} coins.`); }
  }

  function handleEvents(events) {
    const s = world.state;
    if (events & EV_SPLASH) audio.splash();
    if (events & EV_NIBBLE) audio.nibble();
    if (events & EV_BITE) { audio.bite(); announce('Bite! Strike now.'); }
    if (events & EV_HOOKED) { audio.hooked(); announce(`Hooked a ${s.fight?.fish.species.name ?? 'fish'}! Reel in the calm, ease off in a surge.`); }
    if (events & EV_CAUGHT) {
      audio.caught();
      const f = s.lastCatch;
      announce(`Caught a ${f.species.name}, ${f.kg.toFixed(2)} kilograms, worth ${f.value} coins. Creel ${s.creel.length} fish.`);
    }
    if (events & EV_SNAPPED) { audio.snapped(); announce(s.message); }
    else if (events & EV_ESCAPED) { audio.escaped(); announce(s.message); }
  }

  function handleActions() {
    const actions = input.takeActions();
    const s = world.state;
    if (!actions) return;
    if (actions & ACT_MUTE) { audio.unlock(); announce(audio.toggleMute() ? 'Sound off.' : 'Sound on.'); }
    if (actions & ACT_PAUSE && screen === SCREEN_PLAY) {
      if (s.panel) s.panel = null;
      else screen = SCREEN_PAUSED;
      return;
    }
    if (actions & ACT_PAUSE && screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; return; }
    if (actions & ACT_LOG && screen === SCREEN_PLAY) s.panel = s.panel === 'log' ? null : 'log';
    if (actions & ACT_SHOP && screen === SCREEN_PLAY) s.panel = s.panel === 'shop' ? null : 'shop';
    if (actions & ACT_HELP && screen === SCREEN_PLAY) s.panel = s.panel === 'help' ? null : 'help';
    if (s.panel === 'shop') {
      if (actions & ACT_SELL) sell();
      if (actions & ACT_BUY) {
        const gear = SHOP_ROWS[input.buyIndex]?.gear;
        if (gear && world.buyGear(gear.id)) { audio.buy(); announce(`Bought ${gear.name} upgrade.`); }
      }
    } else if ((actions & ACT_SPOT) && screen === SCREEN_PLAY && !s.panel) {
      world.chooseSpot(input.spotIndex);
    }
    if (actions & ACT_CONFIRM) {
      if (screen === SCREEN_TITLE) { audio.unlock(); screen = SCREEN_PLAY; }
      else if (s.phase === PHASE_DAY_END && !s.panel) nextDay();
      else if ((s.phase === PHASE_CAUGHT || s.phase === PHASE_MESSAGE) && !s.panel) dismiss();
    }
    if (actions & ACT_PRESS) onPress();
    if (actions & ACT_RELEASE) onRelease();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    handleActions();
    const s = world.state;
    if (screen === SCREEN_PLAY && !s.panel) {
      if (input.mouse.active && s.phase === PHASE_READY) world.setAim(input.mouse.x);
      const delta = input.aimDelta(dt);
      if (delta && s.phase === PHASE_READY) world.setAim(s.aimX + delta);
      accumulator += dt;
      while (accumulator >= STEP) {
        handleEvents(world.step(STEP, { reeling: input.held && s.phase === PHASE_FIGHTING }));
        accumulator -= STEP;
      }
      if (input.held && s.phase === PHASE_FIGHTING) {
        reelClickTimer -= dt;
        if (reelClickTimer <= 0) { reelClickTimer = 0.11; audio.reelClick(); }
      }
      audio.update(dt);
    } else {
      accumulator = 0;
      // The lake stays alive behind the title and panels.
      world.step(Math.min(dt, STEP), {});
      if (s.panel) { /* step() itself holds still while a panel is open */ }
    }
    renderer.draw(world, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });
  announce('Lantern Lake. Press Space or click to start fishing.');
  // A read-only handle for automated playtests; the game never reads it back.
  window.__lanternLake = { world, screen: () => screen };
  requestAnimationFrame(frame);
}
