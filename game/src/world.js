// The lake's rules, with no DOM in sight: cast, wait, read the nibbles, hook,
// fight the fish on a tension line, land it in the creel, sell the day at the
// shop. The renderer only paints state; input only calls these methods; the
// screenshot autopilot and the headless tests drive the same methods.
import {
  BANDS, CAST_MINUTES, DAY_END_MIN, DAY_GOAL_COINS, DAY_START_MIN,
  GEAR, SPOTS, SPECIES, phaseAt,
} from './config.js';

export const PHASE_READY = 'ready'; // aiming, choosing a spot
export const PHASE_CHARGING = 'charging'; // holding to build cast power
export const PHASE_CASTING = 'casting'; // bobber in the air
export const PHASE_WAITING = 'waiting'; // bobber down, fish deciding
export const PHASE_FIGHTING = 'fighting'; // hooked: reel against the surges
export const PHASE_CAUGHT = 'caught'; // the catch card is up
export const PHASE_MESSAGE = 'message'; // escaped / snapped / snagged note
export const PHASE_DAY_END = 'dayEnd'; // the day's worth, tallied

// Events step() returns as a bitmask, so sound and announcements stay outside.
export const EV_SPLASH = 1;
export const EV_NIBBLE = 2;
export const EV_BITE = 4;
export const EV_HOOKED = 8;
export const EV_CAUGHT = 16;
export const EV_ESCAPED = 32;
export const EV_SNAPPED = 64;
export const EV_DAY_END = 128;

const AIM_MIN = 430;
const AIM_MAX = 1180;

export function createWorld(random) {
  const state = {
    phase: PHASE_READY,
    panel: null, // null | 'log' | 'shop' | 'help'
    time: 0, // seconds this visit, for animation
    clockMin: DAY_START_MIN,
    day: 1,
    coins: 24,
    spotIndex: 3, // start at the Lantern Dock: the postcard view
    aimX: 880,
    power: 0, // 0..1 while charging, then the cast that was made
    powerDir: 1,
    band: BANDS[1],
    bobber: { x: 880, y: 470, vx: 0, vy: 0, dip: 0 },
    ripples: [], // {x, y, r, age}
    splashes: [], // {x, y, vx, vy, age}
    shadows: [], // fish silhouettes cruising under the surface
    wait: null, // {timer, nibblesLeft, nibbleAt, biteAt, fish}
    bite: null, // {left, window} while the real bite is on
    fight: null, // {fish, kg, distance, tension, surge, surgeTimer, slack}
    creel: [], // landed fish: {species, kg, value, clockMin, spot}
    log: [], // every catch this visit, newest last
    gear: { rod: 0, line: 0, lure: 0, lantern: 0 },
    casts: 0,
    caughtCount: 0,
    escapedCount: 0,
    message: '',
    messageSub: '',
    lastCatch: null,
    daySold: 0, // coins earned selling today
    bestDay: 0,
  };

  function gearTier(id) {
    const track = GEAR.find((g) => g.id === id);
    return track.tiers[state.gear[id]];
  }
  function spot() { return SPOTS[state.spotIndex]; }
  function phase() { return phaseAt(state.clockMin); }
  function creelWorth() { return state.creel.reduce((sum, f) => sum + f.value, 0); }
  function dayWorth() { return state.daySold + creelWorth(); }

  function addRipple(x, y, big = false) {
    state.ripples.push({ x, y, r: big ? 8 : 4, age: 0, big });
    if (state.ripples.length > 26) state.ripples.shift();
  }
  function addSplash(x, y, count, spread = 90) {
    for (let i = 0; i < count; i += 1) {
      state.splashes.push({
        x, y,
        vx: random.range(-spread, spread),
        vy: random.range(-190, -60),
        age: 0,
      });
    }
    if (state.splashes.length > 140) state.splashes.splice(0, state.splashes.length - 140);
  }

  // Which fish is under this bobber? Spot, band and hour multiply the base
  // weight; the lure and lantern tilt the rare and night fish upward.
  function chooseFish() {
    const lure = gearTier('lure');
    const lantern = gearTier('lantern');
    const entries = SPECIES.map((species) => {
      let weight = species.weight;
      weight *= species.spots.includes(spot().id) ? 2.6 : 0.22;
      weight *= species.bands.includes(state.band.id) ? 2.2 : 0.3;
      weight *= species.phases.includes(phase().id) ? 2.4 : 0.12;
      if (species.weight <= 7) weight *= lure.rare;
      if (phase().id === 'night') weight *= lantern.night;
      return { species, weight };
    });
    const species = random.weighted(entries).species;
    // Size skews small; the rare big one is the story you tell at the shop.
    const t = Math.pow(random.next(), 1.6);
    const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
    // Price grows with the square root of weight: a monster is a prize, not
    // the whole day's goal in one fish.
    const value = Math.max(3, Math.round(6 + Math.sqrt(kg) * species.price * 0.45));
    return { species, kg, value };
  }

  function scheduleWait(first = true) {
    const lure = gearTier('lure');
    const base = spot().depth === 'deep' ? 7.5 : spot().depth === 'shallow' ? 3.6 : 5.2;
    const biteAt = random.range(base * 0.7, base * 1.5) * lure.bite;
    const nibbles = random.int(0, 3);
    state.wait = {
      timer: 0,
      biteAt: first ? biteAt : biteAt * 1.35,
      nibblesLeft: nibbles,
      nibbleAt: nibbles > 0 ? random.range(0.9, Math.max(1.2, biteAt - 1.1)) : Infinity,
      fish: chooseFish(),
    };
    state.bite = null;
  }

  function endCastToMessage(title, sub, event) {
    state.phase = PHASE_MESSAGE;
    state.message = title;
    state.messageSub = sub;
    state.wait = null;
    state.bite = null;
    state.fight = null;
    return event;
  }

  // ---- player actions -----------------------------------------------------

  function chooseSpot(index) {
    if (state.phase !== PHASE_READY && state.phase !== PHASE_CHARGING) return false;
    if (index < 0 || index >= SPOTS.length || index === state.spotIndex) return false;
    state.spotIndex = index;
    return true;
  }

  function setAim(x) {
    state.aimX = Math.max(AIM_MIN, Math.min(AIM_MAX, x));
  }

  function beginCharge() {
    if (state.phase !== PHASE_READY || state.panel) return false;
    state.phase = PHASE_CHARGING;
    state.power = 0;
    state.powerDir = 1;
    return true;
  }

  function releaseCast() {
    if (state.phase !== PHASE_CHARGING) return false;
    state.band = BANDS.find((b) => state.power <= b.maxPower) ?? BANDS[2];
    state.casts += 1;
    state.clockMin += CAST_MINUTES;
    // The bobber flies from the rod tip to the aim point, farther with power.
    const landX = AIM_MIN + (state.aimX - AIM_MIN) * (0.45 + 0.55 * state.power)
      + state.power * 130;
    const targetX = Math.max(AIM_MIN, Math.min(AIM_MAX + 40, landX));
    const targetY = 452 + state.power * 118 + (state.aimX - 800) * 0.03;
    state.bobber = { x: 352, y: 300, dip: 0, t: 0, fromX: 352, fromY: 300, targetX, targetY, flight: 0.72 };
    state.phase = PHASE_CASTING;
    return true;
  }

  // Space / click while waiting: hook on the real bite, scare on a nibble.
  function hookPress() {
    if (state.phase !== PHASE_WAITING) return 0;
    if (state.bite) {
      const fish = state.wait.fish;
      const distance = 16 + state.power * 30 + fish.kg * 2.2;
      state.fight = {
        fish, distance, maxDistance: distance, tension: 0.22,
        surge: false, surgeTimer: random.range(1.1, 2.0), slack: 0,
        angle: random.range(-0.5, 0.5), leap: 0,
      };
      state.wait = null;
      state.bite = null;
      state.phase = PHASE_FIGHTING;
      addSplash(state.bobber.x, state.bobber.y, 22, 130);
      addRipple(state.bobber.x, state.bobber.y, true);
      return EV_HOOKED;
    }
    // Struck at a shadow: the fish bolts, the next wait is longer.
    scheduleWait(false);
    addRipple(state.bobber.x, state.bobber.y, true);
    return EV_NIBBLE;
  }

  function dismissCard() {
    if (state.phase !== PHASE_CAUGHT && state.phase !== PHASE_MESSAGE) return false;
    if (state.clockMin >= DAY_END_MIN) {
      state.phase = PHASE_DAY_END;
      state.panel = null;
      if (dayWorth() > state.bestDay) state.bestDay = dayWorth();
      return true;
    }
    state.phase = PHASE_READY;
    state.power = 0;
    return true;
  }

  function sellCreel() {
    const worth = creelWorth();
    if (worth <= 0) return 0;
    state.coins += worth;
    state.daySold += worth;
    state.creel = [];
    return worth;
  }

  function buyGear(id) {
    const track = GEAR.find((g) => g.id === id);
    if (!track) return false;
    const next = track.tiers[state.gear[id] + 1];
    if (!next || state.coins < next.cost) return false;
    state.coins -= next.cost;
    state.gear[id] += 1;
    return true;
  }

  function nextDay() {
    if (state.phase !== PHASE_DAY_END) return false;
    sellCreel();
    state.day += 1;
    state.clockMin = DAY_START_MIN;
    state.daySold = 0;
    state.phase = PHASE_READY;
    state.panel = null;
    return true;
  }

  // ---- simulation ---------------------------------------------------------

  function stepWaiting(dt) {
    const wait = state.wait;
    wait.timer += dt;
    state.bobber.dip = Math.max(0, state.bobber.dip - dt * 2.6);
    if (state.bite) {
      state.bobber.dip = 1;
      state.bite.left -= dt;
      if (state.bite.left <= 0) {
        return endCastToMessage('Too slow — it spat the hook.',
          'Strike while the bobber is under and the ring is closing.', EV_ESCAPED);
      }
      return 0;
    }
    if (wait.timer >= wait.nibbleAt && wait.nibblesLeft > 0) {
      wait.nibblesLeft -= 1;
      wait.nibbleAt = wait.timer + random.range(0.8, 1.8);
      state.bobber.dip = 0.45; // a nibble: half a dip, no ring
      addRipple(state.bobber.x, state.bobber.y);
      return EV_NIBBLE;
    }
    if (wait.timer >= wait.biteAt) {
      const window = gearTier('lantern').window;
      state.bite = { left: window, window };
      state.bobber.dip = 1;
      addRipple(state.bobber.x, state.bobber.y, true);
      addSplash(state.bobber.x, state.bobber.y, 8, 60);
      return EV_BITE;
    }
    return 0;
  }

  function stepFighting(dt, reeling) {
    const fight = state.fight;
    const rod = gearTier('rod');
    const line = gearTier('line');
    const strength = fight.fish.species.strength * (0.65 + fight.fish.kg * 0.22);

    // The fish runs in surges. The surge is telegraphed by the shadow turning
    // and the line note changing: reel in the calm, ease off in the run.
    fight.surgeTimer -= dt;
    if (fight.surgeTimer <= 0) {
      fight.surge = !fight.surge;
      fight.surgeTimer = fight.surge
        ? random.range(0.8, 1.5) * (0.7 + strength * 0.4)
        : random.range(1.0, 2.1);
      fight.angle = random.range(-0.85, 0.85);
      if (fight.surge && random.chance(0.4)) fight.leap = 1;
    }
    fight.leap = Math.max(0, fight.leap - dt * 1.6);

    const pull = fight.surge ? strength * 1.15 : strength * 0.32;
    if (reeling) {
      const gain = (fight.surge ? 0.9 : 3.4) * rod.reel;
      fight.distance -= gain * dt;
      fight.tension += (pull * (fight.surge ? 1.5 : 0.55) - rod.flex) * dt;
      fight.slack = 0;
    } else {
      fight.distance += (fight.surge ? 2.6 * strength : 0.35) * dt;
      fight.tension -= 0.85 * dt;
      fight.slack += dt;
    }
    fight.tension = Math.max(0, Math.min(1.8, fight.tension));
    fight.distance = Math.min(fight.maxDistance + 14, fight.distance);

    // The bobber is dragged toward the fish; the renderer draws the line to it.
    const closeness = 1 - fight.distance / (fight.maxDistance + 14);
    state.bobber.x += ((430 + closeness * 0 + (1 - closeness) * 620 + fight.angle * 90) - state.bobber.x) * dt * 2.2;
    state.bobber.y = 452 + (1 - closeness) * 118;
    state.bobber.dip = 1;
    if (random.chance(dt * 7)) addRipple(state.bobber.x, state.bobber.y);

    if (fight.tension >= line.limit) {
      state.escapedCount += 1;
      return endCastToMessage('The line snapped!',
        `A ${fight.fish.species.name} was too much for the ${line.name.toLowerCase()}. Ease off during a surge, or buy stronger line.`,
        EV_SNAPPED);
    }
    if (fight.distance >= fight.maxDistance + 13.5) {
      state.escapedCount += 1;
      return endCastToMessage('It ran to deep water and shook free.',
        'Keep some pressure on between surges so it cannot take line back.', EV_ESCAPED);
    }
    if (fight.distance <= 2.2) {
      const caught = {
        species: fight.fish.species, kg: fight.fish.kg, value: fight.fish.value,
        clockMin: state.clockMin, spot: spot().name,
      };
      state.creel.push(caught);
      state.log.push(caught);
      state.caughtCount += 1;
      state.lastCatch = caught;
      state.fight = null;
      state.phase = PHASE_CAUGHT;
      addSplash(392, 452, 30, 150);
      return EV_CAUGHT;
    }
    return 0;
  }

  function step(dt, input = {}) {
    state.time += dt;
    let events = 0;

    // Ambient life: cruising shadows, ripples, splash droplets.
    if (state.shadows.length < 7 && random.chance(dt * 0.7)) {
      state.shadows.push({
        x: random.range(420, 1240), y: random.range(455, 665),
        vx: random.range(14, 42) * (random.chance(0.5) ? -1 : 1),
        size: random.range(0.5, 1.35), species: random.pick(SPECIES),
      });
    }
    for (const s of state.shadows) {
      s.x += s.vx * dt;
      if (s.x < 390 || s.x > 1270) s.vx *= -1;
    }
    for (const r of state.ripples) { r.age += dt; r.r += dt * (r.big ? 46 : 30); }
    state.ripples = state.ripples.filter((r) => r.age < 1.6);
    for (const p of state.splashes) {
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
    }
    state.splashes = state.splashes.filter((p) => p.age < 0.85);

    if (state.panel) return events;

    if (state.phase === PHASE_CHARGING) {
      state.power += state.powerDir * dt * 0.85;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
    } else if (state.phase === PHASE_CASTING) {
      const b = state.bobber;
      b.t += dt / b.flight;
      if (b.t >= 1) {
        b.x = b.targetX; b.y = b.targetY; b.dip = 0.3;
        addRipple(b.x, b.y, true);
        addSplash(b.x, b.y, 14, 80);
        events |= EV_SPLASH;
        if (random.chance(spot().snag * state.power)) {
          events |= endCastToMessage('Snagged in the cover.',
            `${spot().name} tangles far casts. A shorter cast lands cleaner.`, EV_ESCAPED);
        } else {
          state.phase = PHASE_WAITING;
          scheduleWait(true);
        }
      } else {
        b.x = b.fromX + (b.targetX - b.fromX) * b.t;
        b.y = b.fromY + (b.targetY - b.fromY) * b.t - Math.sin(b.t * Math.PI) * 150;
      }
    } else if (state.phase === PHASE_WAITING) {
      events |= stepWaiting(dt);
    } else if (state.phase === PHASE_FIGHTING) {
      events |= stepFighting(dt, Boolean(input.reeling));
    }
    return events;
  }

  return {
    state, step, chooseSpot, setAim, beginCharge, releaseCast, hookPress,
    dismissCard, sellCreel, buyGear, nextDay,
    spot, phase, creelWorth, dayWorth, gearTier,
    goal: DAY_GOAL_COINS,
  };
}
