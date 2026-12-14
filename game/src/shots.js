// Screenshot scenes (?shot=cover|bite|caught|shop). Each one plays the real
// rules forward with a patient autopilot — charge, wait out the nibbles,
// strike on the bite, reel the calm and ease the surge — so every frame is
// a moment a player genuinely reaches, and the same seed gives the same frame.
import { STEP } from './config.js';
import {
  PHASE_CAUGHT, PHASE_CHARGING, PHASE_FIGHTING, PHASE_MESSAGE,
  PHASE_READY, PHASE_WAITING,
} from './world.js';
import { SCREEN_PLAY } from './render.js';

const CAST_PLAN = [
  { spot: 3, power: 0.62, aim: 920 }, // Lantern Dock, open water
  { spot: 1, power: 0.5, aim: 840 }, // Lily Cove
  { spot: 2, power: 0.86, aim: 1040 }, // Deep Channel, far cast
  { spot: 0, power: 0.34, aim: 700 }, // Reed Shallows
  { spot: 3, power: 0.66, aim: 960 }, // back to the lanterns as light fades
  { spot: 1, power: 0.58, aim: 900 },
  { spot: 2, power: 0.8, aim: 1020 },
  { spot: 3, power: 0.7, aim: 980 },
];

// One autopilot decision per step. Returns true when the scene is staged.
function autopilot(world, goal) {
  const s = world.state;
  if (goal.done(s)) return true;
  if (s.phase === PHASE_READY) {
    const plan = CAST_PLAN[s.casts % CAST_PLAN.length];
    world.chooseSpot(plan.spot);
    world.setAim(plan.aim);
    world.beginCharge();
  } else if (s.phase === PHASE_CHARGING) {
    const plan = CAST_PLAN[(s.casts) % CAST_PLAN.length];
    if (s.power >= plan.power && s.powerDir > 0) world.releaseCast();
  } else if (s.phase === PHASE_WAITING) {
    if (s.bite && s.bite.left < s.bite.window - 0.12) world.hookPress();
  } else if (s.phase === PHASE_CAUGHT || s.phase === PHASE_MESSAGE) {
    if (!goal.holdCard || !goal.holdCard(s)) world.dismissCard();
  }
  return goal.done(s);
}

function reelDecision(world) {
  const s = world.state;
  if (s.phase !== PHASE_FIGHTING || !s.fight) return false;
  const limit = world.gearTier('line').limit;
  // Reel the calm; in a surge, only touch the reel if tension is low.
  return !s.fight.surge || s.fight.tension < limit * 0.35;
}

function playUntil(world, goal, maxSeconds = 420) {
  for (let i = 0; i < maxSeconds / STEP; i += 1) {
    if (autopilot(world, goal)) return true;
    world.step(STEP, { reeling: reelDecision(world) });
    if (goal.done(world.state)) return true;
  }
  return goal.done(world.state);
}

export function stageShot(name, world) {
  const s = world.state;
  s.showLog = false;
  if (name === 'bite') {
    // Two fish in the creel, then freeze on the gold-ring bite.
    playUntil(world, { done: (st) => st.caughtCount >= 2 });
    playUntil(world, { done: (st) => Boolean(st.bite) });
  } else if (name === 'caught') {
    playUntil(world, {
      done: (st) => st.caughtCount >= 3 && st.phase === PHASE_CAUGHT,
      holdCard: (st) => st.caughtCount >= 3,
    });
  } else if (name === 'shop') {
    playUntil(world, { done: (st) => st.caughtCount >= 5 });
    if (s.phase === PHASE_CAUGHT || s.phase === PHASE_MESSAGE) world.dismissCard();
    s.panel = 'shop';
  } else {
    // Cover: four fish counted in the log, a fifth on the line, mid-fight.
    playUntil(world, { done: (st) => st.caughtCount >= 4 });
    playUntil(world, {
      done: (st) => st.phase === PHASE_FIGHTING && st.fight
        && st.fight.distance < st.fight.maxDistance * 0.62,
    });
    s.showLog = true;
  }
  return { screen: SCREEN_PLAY, best: 0 };
}
