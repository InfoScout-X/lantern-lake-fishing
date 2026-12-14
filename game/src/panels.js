// The interface that stays out of the water: a slim top bar, spot tabs, one
// context prompt with the cast/tension meter, and the log, shop, help and
// catch cards. Rectangles are exported so mouse clicks land where they look.
import { DAY_GOAL_COINS, GEAR, SPOTS, VIEW } from './config.js';
import { drawFish } from './fish.js';
import {
  PHASE_CAUGHT, PHASE_CHARGING, PHASE_DAY_END, PHASE_FIGHTING, PHASE_MESSAGE,
  PHASE_READY, PHASE_WAITING, PHASE_CASTING,
} from './world.js';

export const SPOT_TABS = SPOTS.map((spot, i) => ({ x: 24 + i * 196, y: 648, w: 184, h: 52, spot }));
export const SHOP_ROWS = GEAR.map((gear, i) => ({ x: 742, y: 196 + i * 92, w: 452, h: 80, gear }));
export const SELL_BUTTON = { x: 742, y: 574, w: 452, h: 52 };

const INK = '#f6efdd';
const DIM = 'rgba(246,239,221,0.72)';
const PANEL = 'rgba(18,30,44,0.88)';
const EDGE = 'rgba(255,209,102,0.55)';
const GOLD = '#ffd166';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}
function text(ctx, str, x, y, size = 19, color = INK, align = 'left', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}
export function clockLabel(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function drawHud(ctx, world) {
  const s = world.state;
  panel(ctx, 18, 14, VIEW.width - 36, 56, 14);
  text(ctx, 'Lantern Lake', 40, 51, 27, GOLD, 'left', 800);
  text(ctx, `Day ${s.day} · ${clockLabel(s.clockMin)} · ${world.phase().name}`, 252, 50, 20);
  text(ctx, `Coins ${s.coins}`, 598, 50, 20, GOLD);
  text(ctx, `Creel ${s.creel.length} · ${world.creelWorth()}c`, 730, 50, 20);
  text(ctx, `Day worth ${world.dayWorth()}c / ${DAY_GOAL_COINS}c`, 1224, 50, 20,
    world.dayWorth() >= DAY_GOAL_COINS ? '#9fe8a8' : INK, 'right');
  // Goal bar under the day-worth figure.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(1224 - 226, 58, 226, 5);
  ctx.fillStyle = '#9fe8a8';
  ctx.fillRect(1224 - 226, 58, 226 * Math.min(1, world.dayWorth() / DAY_GOAL_COINS), 5);
}

export function drawSpotTabs(ctx, world) {
  const s = world.state;
  for (const [i, tab] of SPOT_TABS.entries()) {
    const active = i === s.spotIndex;
    ctx.fillStyle = active ? 'rgba(120,72,32,0.92)' : 'rgba(18,30,44,0.78)';
    ctx.strokeStyle = active ? GOLD : 'rgba(246,239,221,0.35)';
    ctx.lineWidth = active ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.roundRect(tab.x, tab.y, tab.w, tab.h, 12);
    ctx.fill();
    ctx.stroke();
    text(ctx, `${tab.spot.key}  ${tab.spot.name}`, tab.x + 14, tab.y + 24, 18, active ? GOLD : INK, 'left', 750);
    text(ctx, tab.spot.depth === 'deep' ? 'deep · heavy fish' : tab.spot.depth === 'shallow' ? 'shallow · fast bites' : 'mid water', tab.x + 14, tab.y + 44, 14, DIM);
  }
  text(ctx, 'L log · B shop · H help · M mute', VIEW.width - 24, 690, 16, DIM, 'right');
}

function meter(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = 'rgba(10,20,32,0.75)';
  ctx.beginPath();
  ctx.roundRect(x - 8, y - 26, w + 16, 52, 12);
  ctx.fill();
  text(ctx, label, x, y - 8, 16, INK, 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 14, 7);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(10, w * Math.min(1, frac)), 14, 7);
  ctx.fill();
}

export function drawPrompt(ctx, world) {
  const s = world.state;
  const cx = VIEW.width / 2;
  let line = '';
  if (s.phase === PHASE_READY) line = `At ${world.spot().name}. Mouse or A/D aims — hold Space or mouse to charge the cast.`;
  else if (s.phase === PHASE_CHARGING) line = 'Release to cast — farther water, bigger fish, more snags in cover.';
  else if (s.phase === PHASE_CASTING) line = 'Out it goes…';
  else if (s.phase === PHASE_WAITING) line = s.bite ? 'BITE! Space or click — now!' : 'Watch the bobber. A nibble dips halfway; a real bite pulls it under.';
  else if (s.phase === PHASE_FIGHTING) line = s.fight?.surge ? 'It is surging — let go, let it run, keep the line whole.' : 'Calm water — hold Space or mouse to reel it in.';
  if (line) {
    ctx.font = '600 20px Georgia, serif';
    const w = ctx.measureText(line).width + 44;
    ctx.fillStyle = 'rgba(10,20,32,0.72)';
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, 84, w, 40, 20);
    ctx.fill();
    text(ctx, line, cx, 111, 20, s.bite ? GOLD : INK, 'center', s.bite ? 850 : 600);
  }
  if (s.phase === PHASE_CHARGING) {
    const band = s.power <= 0.38 ? 'near bank' : s.power <= 0.72 ? 'open water' : 'far water';
    meter(ctx, cx - 210, 596, 420, s.power, s.power > 0.72 ? '#ff9a5c' : GOLD, `Cast power — ${band}`);
  }
  if (s.phase === PHASE_FIGHTING && s.fight) {
    const limit = world.gearTier('line').limit;
    const frac = s.fight.tension / limit;
    meter(ctx, cx - 210, 596, 420, frac, frac > 0.78 ? '#ff6b57' : frac > 0.5 ? '#ffb35c' : '#8fd694',
      `Line tension — ${Math.round(s.fight.distance)} m out${s.fight.surge ? ' · surging' : ''}`);
  }
}

function catchRow(ctx, fish, x, y, w) {
  drawFish(ctx, fish.species, x + 44, y - 8, 72, 1);
  text(ctx, fish.species.name, x + 96, y - 12, 19, INK, 'left', 750);
  text(ctx, `${fish.kg.toFixed(2)} kg · ${fish.spot} · ${clockLabel(fish.clockMin)}`, x + 96, y + 12, 15, DIM);
  text(ctx, `${fish.value}c`, x + w - 8, y - 4, 20, GOLD, 'right', 800);
}

export function drawLog(ctx, world, compact = false) {
  const s = world.state;
  const x = compact ? 856 : 700;
  const y = compact ? 86 : 92;
  const w = compact ? 398 : 492;
  const rows = compact ? 4 : 7;
  panel(ctx, x, y, w, 96 + rows * 56);
  text(ctx, "Catch log — today's worth", x + 24, y + 40, 24, GOLD, 'left', 800);
  text(ctx, `${s.caughtCount} caught · creel ${world.creelWorth()}c · sold ${s.daySold}c · day ${world.dayWorth()}c`,
    x + 24, y + 68, 17, DIM);
  const recent = s.log.slice(-rows).reverse();
  if (recent.length === 0) text(ctx, 'Nothing yet. The lake is patient; be patient back.', x + 24, y + 112, 17, DIM);
  recent.forEach((fish, i) => catchRow(ctx, fish, x + 18, y + 112 + i * 56, w - 36));
  if (!compact) text(ctx, 'L or click to close', x + w - 24, y + 84 + rows * 56, 15, DIM, 'right');
}

export function drawShop(ctx, world) {
  const s = world.state;
  panel(ctx, 56, 92, 1168, 548);
  text(ctx, 'The Lantern Shop', 88, 146, 32, GOLD, 'left', 850);
  text(ctx, `Coins ${s.coins} · creel ${s.creel.length} fish worth ${world.creelWorth()}c · day worth ${world.dayWorth()}c`,
    88, 178, 19, DIM);
  // Left: the creel, priced fish by fish — what the day was worth.
  text(ctx, 'In your creel', 88, 222, 21, INK, 'left', 800);
  const recent = s.creel.slice(-6).reverse();
  if (recent.length === 0) text(ctx, 'Empty. Sell after a few casts, then upgrade.', 88, 258, 17, DIM);
  recent.forEach((fish, i) => catchRow(ctx, fish, 80, 262 + i * 56, 600));
  // Right: gear tracks, click or press 1–4.
  SHOP_ROWS.forEach((row, i) => {
    const tierIndex = s.gear[row.gear.id];
    const current = row.gear.tiers[tierIndex];
    const next = row.gear.tiers[tierIndex + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.strokeStyle = next && s.coins >= next.cost ? EDGE : 'rgba(246,239,221,0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(row.x, row.y, row.w, row.h, 12);
    ctx.fill();
    ctx.stroke();
    text(ctx, `${i + 1}  ${row.gear.name}: ${current.name}`, row.x + 18, row.y + 30, 20, INK, 'left', 780);
    text(ctx, row.gear.note, row.x + 18, row.y + 56, 15, DIM);
    text(ctx, next ? `${next.name} — ${next.cost}c` : 'best there is', row.x + row.w - 18, row.y + 30, 18,
      next && s.coins >= next.cost ? GOLD : DIM, 'right', 800);
  });
  ctx.fillStyle = world.creelWorth() > 0 ? 'rgba(120,72,32,0.95)' : 'rgba(255,255,255,0.08)';
  ctx.strokeStyle = EDGE;
  ctx.beginPath();
  ctx.roundRect(SELL_BUTTON.x, SELL_BUTTON.y, SELL_BUTTON.w, SELL_BUTTON.h, 12);
  ctx.fill();
  ctx.stroke();
  text(ctx, world.creelWorth() > 0 ? `Sell the creel — ${world.creelWorth()}c  (S)` : 'Creel is empty',
    SELL_BUTTON.x + SELL_BUTTON.w / 2, SELL_BUTTON.y + 34, 21, GOLD, 'center', 800);
  text(ctx, 'B or click outside to close', 88, 612, 15, DIM);
}

export function drawHelp(ctx) {
  panel(ctx, 300, 104, 680, 512);
  text(ctx, 'How to fish Lantern Lake', 640, 158, 30, GOLD, 'center', 850);
  const lines = [
    '1–4 or click a tab: choose a spot. Spots, cast distance',
    'and the hour decide which fish are under your bobber.',
    '',
    'Mouse or A/D aims. Hold Space or the mouse button to',
    'charge, release to cast. Far water holds heavier fish.',
    '',
    'A nibble dips the bobber halfway — do not strike.',
    'A real bite pulls it under with a gold ring: strike then.',
    '',
    'Hooked? Hold to reel while the fish is calm. When it',
    'surges, let go: reeling into a surge snaps the line.',
    '',
    'Sell the creel at the shop (B) and buy rod, line, lure',
    'and lantern. A day worth 320c before 23:00 is a triumph.',
    '',
    'L log · B shop · P pause · M mute · H help',
  ];
  lines.forEach((line, i) => text(ctx, line, 360, 202 + i * 27, 19, i === lines.length - 1 ? DIM : INK));
}

export function drawCaughtCard(ctx, world) {
  const fish = world.state.lastCatch;
  if (!fish) return;
  panel(ctx, 386, 168, 508, 330);
  text(ctx, 'Caught!', 640, 222, 34, GOLD, 'center', 850);
  drawFish(ctx, fish.species, 640, 300, 250, 1, { flop: Math.sin(world.state.time * 4) * 0.05 });
  text(ctx, fish.species.name, 640, 382, 30, INK, 'center', 850);
  text(ctx, `${fish.kg.toFixed(2)} kg · worth ${fish.value}c · ${fish.spot}`, 640, 416, 20, DIM, 'center');
  text(ctx, `Creel: ${world.state.creel.length} fish · ${world.creelWorth()}c — day worth ${world.dayWorth()}c`,
    640, 450, 18, GOLD, 'center', 750);
  text(ctx, 'Space or click to cast again · B shop · L log', 640, 482, 16, DIM, 'center');
}

export function drawMessageCard(ctx, world) {
  const s = world.state;
  panel(ctx, 366, 226, 548, 196);
  text(ctx, s.message, 640, 292, 30, '#ffb35c', 'center', 850);
  // Wrap the explanation by hand at a readable width.
  const words = s.messageSub.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > 52) { lines.push(line.trim()); line = word; }
    else line += ' ' + word;
  }
  if (line.trim()) lines.push(line.trim());
  lines.forEach((l, i) => text(ctx, l, 640, 332 + i * 26, 18, INK, 'center'));
  text(ctx, 'Space or click to cast again', 640, 402, 16, DIM, 'center');
}

export function drawDayEnd(ctx, world, best) {
  const s = world.state;
  panel(ctx, 316, 118, 648, 484);
  text(ctx, `Day ${s.day} at Lantern Lake`, 640, 178, 34, GOLD, 'center', 850);
  const worth = world.dayWorth();
  text(ctx, worth >= DAY_GOAL_COINS ? 'A triumph — the lanterns approve.' : 'The lake keeps some secrets for tomorrow.',
    640, 216, 20, INK, 'center');
  const rows = [
    ['Fish caught', `${s.caughtCount}`],
    ['Got away', `${s.escapedCount}`],
    ['Sold today', `${s.daySold}c`],
    ['Still in the creel', `${world.creelWorth()}c`],
    ['The day was worth', `${worth}c  (goal ${DAY_GOAL_COINS}c)`],
    ['Best day so far', `${Math.max(best, worth)}c`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 420, 272 + i * 40, 20, DIM);
    text(ctx, value, 860, 272 + i * 40, 20, i === 4 ? GOLD : INK, 'right', 800);
  });
  text(ctx, 'Enter or click: sell up and fish tomorrow (gear and coins carry over)', 640, 556, 16, DIM, 'center');
}

export function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(8,16,28,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 316, 128, 648, 420);
  text(ctx, 'Lantern Lake', 640, 212, 58, GOLD, 'center', 900);
  text(ctx, 'Fish from afternoon to lantern-light.', 640, 254, 22, INK, 'center');
  text(ctx, 'Read the nibbles. Reel the calm, ease the surge.', 640, 288, 22, INK, 'center');
  text(ctx, 'Sell the day at the shop; buy gear; chase the Moon Koi.', 640, 322, 22, INK, 'center');
  text(ctx, `A day worth ${DAY_GOAL_COINS}c before 23:00 wins the lake.`, 640, 366, 20, DIM, 'center');
  if (best > 0) text(ctx, `Best day so far: ${best}c`, 640, 400, 19, GOLD, 'center', 750);
  text(ctx, 'Space, Enter or click to start fishing', 640, 462, 24, INK, 'center', 850);
  text(ctx, 'Keyboard and mouse · H for help · sound on M', 640, 500, 16, DIM, 'center');
  void world;
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,16,28,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 476, 286, 328, 140);
  text(ctx, 'Paused', 640, 348, 36, GOLD, 'center', 850);
  text(ctx, 'P or click to keep fishing', 640, 392, 17, DIM, 'center');
}

export { PHASE_DAY_END, PHASE_CAUGHT, PHASE_MESSAGE };
