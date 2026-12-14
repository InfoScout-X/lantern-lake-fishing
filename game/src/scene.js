// Painting the lake: sky by the hour, pine shore, the lantern dock, the
// angler and the bending rod, water with reflections, and the line running
// out to the bobber — or to the fish that is dragging it.
import { DOCK_X, SPOTS, VIEW, WATER_Y } from './config.js';
import { drawFish, drawFishShadow } from './fish.js';
import {
  PHASE_CASTING, PHASE_CHARGING, PHASE_FIGHTING, PHASE_READY, PHASE_WAITING,
} from './world.js';

const SKIES = {
  afternoon: { top: '#7db8d9', mid: '#bfe0e8', low: '#f6e8c8', water: ['#3d7f96', '#1d4e63'], sun: '#fff3c4', dark: 0 },
  golden: { top: '#5f7fb8', mid: '#e8a06a', low: '#ffd9a0', water: ['#4a6f8c', '#223f5c'], sun: '#ffb347', dark: 0.25 },
  dusk: { top: '#2e3a68', mid: '#8c5a7d', low: '#e88a5a', water: ['#33506e', '#16283e'], sun: '#ff8a5c', dark: 0.55 },
  night: { top: '#101a38', mid: '#1d2c52', low: '#3a4470', water: ['#1d3550', '#0c1c30'], sun: '#e8ecf4', dark: 0.85 },
};

function ridge(ctx, baseY, amp, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y + 4);
  for (let x = 0; x <= VIEW.width; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.013 + seed * 2) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.width, WATER_Y + 4);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, y - h * 0.18, 4, h * 0.18);
  for (let i = 0; i < 3; i += 1) {
    const w = h * (0.42 - i * 0.1);
    const ty = y - h * (0.12 + i * 0.3);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, ty);
    ctx.lineTo(x, ty - h * 0.42);
    ctx.lineTo(x + w / 2, ty);
    ctx.closePath();
    ctx.fill();
  }
}

function lantern(ctx, x, y, glow, time, phase) {
  ctx.strokeStyle = 'rgba(40,30,24,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 26);
  ctx.lineTo(x, y - 12);
  ctx.stroke();
  const flicker = 0.9 + Math.sin(time * 7 + x) * 0.08;
  if (glow > 0.05) {
    const g = ctx.createRadialGradient(x, y, 2, x, y, 74 * flicker);
    g.addColorStop(0, `rgba(255,190,90,${0.5 * glow})`);
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 80, y - 80, 160, 160);
  }
  ctx.fillStyle = phase === 'afternoon' ? '#e8dcc0' : '#ffd9a0';
  ctx.beginPath();
  ctx.ellipse(x, y, 11, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,80,40,0.8)';
  ctx.lineWidth = 1.4;
  for (const off of [-6, 0, 6]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(2, 11 - Math.abs(off)), 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    void off;
  }
  ctx.fillStyle = '#5a3a28';
  ctx.fillRect(x - 6, y - 17, 12, 4);
  ctx.fillRect(x - 6, y + 13, 12, 4);
}

export function rodTip(state) {
  const bend = state.phase === PHASE_FIGHTING && state.fight
    ? Math.min(1, state.fight.tension) * 46
    : state.phase === PHASE_CHARGING ? state.power * 30 : 0;
  return { x: 352 + bend * 0.55, y: 296 + bend, bend };
}

function drawAngler(ctx, state, time) {
  const x = DOCK_X;
  const groundY = 452;
  const bob = Math.sin(time * 1.6) * 1.6;
  const tip = rodTip(state);
  ctx.save();
  // Legs and boots on the dock boards.
  ctx.fillStyle = '#33404f';
  ctx.fillRect(x - 13, groundY - 58 + bob * 0.3, 11, 58);
  ctx.fillRect(x + 4, groundY - 58 + bob * 0.3, 11, 58);
  ctx.fillStyle = '#22303c';
  ctx.fillRect(x - 16, groundY - 7, 18, 7);
  ctx.fillRect(x + 2, groundY - 7, 18, 7);
  // Coat, scarf, head, hat.
  ctx.fillStyle = '#b8542f';
  ctx.beginPath();
  ctx.moveTo(x - 19, groundY - 52 + bob);
  ctx.quadraticCurveTo(x - 22, groundY - 108 + bob, x - 8, groundY - 122 + bob);
  ctx.lineTo(x + 16, groundY - 122 + bob);
  ctx.quadraticCurveTo(x + 24, groundY - 84 + bob, x + 19, groundY - 52 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.fillRect(x - 10, groundY - 128 + bob, 26, 9);
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(x + 3, groundY - 142 + bob, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#40536b';
  ctx.beginPath();
  ctx.ellipse(x + 3, groundY - 152 + bob, 24, 6, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 11, groundY - 168 + bob, 28, 17);
  // Arm reaching to the rod grip; the rod bends with charge and tension.
  const grip = { x: x + 42, y: groundY - 96 + bob };
  ctx.strokeStyle = '#b8542f';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 12, groundY - 112 + bob);
  ctx.quadraticCurveTo(x + 34, groundY - 104 + bob, grip.x, grip.y);
  ctx.stroke();
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(x + 26, groundY - 82 + bob);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - 26, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9ced6';
  ctx.beginPath();
  ctx.arc(grip.x - 4, grip.y + 13, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7c8594';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  return tip;
}

function drawDock(ctx, state, time) {
  const phase = state.phaseId;
  const glow = phase === 'night' ? 1 : phase === 'dusk' ? 0.75 : phase === 'golden' ? 0.35 : 0.06;
  // Posts and boards.
  ctx.fillStyle = '#4a3626';
  for (const px of [36, 150, 264, 356]) ctx.fillRect(px, 452, 13, 96);
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 ? '#7a5a3d' : '#86664a';
    ctx.fillRect(8, 438 + i * 3, 384, 3);
  }
  ctx.fillStyle = '#8a6a48';
  ctx.fillRect(0, 434, 398, 10);
  ctx.strokeStyle = 'rgba(60,40,24,0.55)';
  ctx.lineWidth = 1.5;
  for (let x = 24; x < 398; x += 42) {
    ctx.beginPath(); ctx.moveTo(x, 434); ctx.lineTo(x, 444); ctx.stroke();
  }
  // Lantern posts along the dock and a creel basket by the angler's feet.
  for (const lx of [52, 168, 372]) {
    ctx.fillStyle = '#4a3626';
    ctx.fillRect(lx - 3, 330, 6, 106);
    ctx.fillRect(lx - 3, 330, 26, 5);
    lantern(ctx, lx + 20, 362, glow, time, phase);
  }
  ctx.fillStyle = '#a97d4f';
  ctx.beginPath();
  ctx.moveTo(DOCK_X + 58, 452);
  ctx.lineTo(DOCK_X + 66, 414);
  ctx.lineTo(DOCK_X + 112, 414);
  ctx.lineTo(DOCK_X + 120, 452);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,32,0.7)';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(DOCK_X + 62 + i * 2, 444 - i * 9);
    ctx.lineTo(DOCK_X + 116 - i * 2, 444 - i * 9);
    ctx.stroke();
  }
  if (state.creel.length > 0) {
    const top = state.creel[state.creel.length - 1];
    drawFish(ctx, top.species, DOCK_X + 89, 410, 62, 1, { flop: Math.sin(time * 3) * 0.08 });
  }
}

function drawSpotDecor(ctx, state, time) {
  const spotId = SPOTS[state.spotIndex].id;
  const sway = Math.sin(time * 1.4) * 3;
  if (spotId === 'reeds' || spotId === 'lilies') {
    // Reed stems at both edges of the fishing water.
    ctx.strokeStyle = 'rgba(62,94,58,0.9)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 16; i += 1) {
      const x = 420 + i * 17 + Math.sin(i * 7.3) * 6;
      const h = 62 + ((i * 37) % 44);
      ctx.beginPath();
      ctx.moveTo(x, 486);
      ctx.quadraticCurveTo(x + sway, 486 - h * 0.6, x + sway * 1.8, 486 - h);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#6b4a2f';
        ctx.fillRect(x + sway * 1.8 - 3, 486 - h - 16, 6, 20);
      }
    }
  }
  if (spotId === 'lilies') {
    for (let i = 0; i < 9; i += 1) {
      const x = 560 + i * 78 + Math.sin(i * 5.1) * 22;
      const y = 492 + ((i * 53) % 130);
      ctx.fillStyle = 'rgba(58,110,66,0.92)';
      ctx.beginPath();
      ctx.ellipse(x, y, 34, 11, 0, 0.25, Math.PI * 2 - 0.25);
      ctx.lineTo(x, y);
      ctx.fill();
      if (i % 3 === 1) {
        ctx.fillStyle = '#e8a7bf';
        for (let p = 0; p < 5; p += 1) {
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(p * 1.26) * 7, y - 6 + Math.sin(p * 1.26) * 3, 7, 4, p, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  if (spotId === 'channel') {
    // Marker buoys over the deep water.
    for (const bx of [760, 1010]) {
      const by = 470 + Math.sin(time * 1.8 + bx) * 3;
      ctx.fillStyle = '#c94f38';
      ctx.beginPath();
      ctx.moveTo(bx - 13, by);
      ctx.lineTo(bx, by - 26);
      ctx.lineTo(bx + 13, by);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2e8d8';
      ctx.fillRect(bx - 8, by - 13, 16, 5);
    }
  }
  if (spotId === 'dock') {
    // Extra lanterns strung over the water on a sagging rope.
    ctx.strokeStyle = 'rgba(30,24,20,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(392, 336);
    ctx.quadraticCurveTo(760, 420, 1150, 352);
    ctx.stroke();
    const glow = state.phaseId === 'night' ? 1 : state.phaseId === 'dusk' ? 0.8 : 0.3;
    for (let i = 0; i < 6; i += 1) {
      const t = 0.1 + i * 0.16;
      const x = (1 - t) * (1 - t) * 392 + 2 * (1 - t) * t * 760 + t * t * 1150;
      const y = (1 - t) * (1 - t) * 336 + 2 * (1 - t) * t * 420 + t * t * 352;
      lantern(ctx, x, y + 30, glow, time + i, state.phaseId);
    }
  }
}

export function drawScene(ctx, world) {
  const state = world.state;
  state.phaseId = world.phase().id;
  const sky = SKIES[state.phaseId];
  const time = state.time;

  // Sky, sun or moon, stars after dusk.
  const skyGrad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  skyGrad.addColorStop(0, sky.top);
  skyGrad.addColorStop(0.62, sky.mid);
  skyGrad.addColorStop(1, sky.low);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIEW.width, WATER_Y + 2);
  if (sky.dark > 0.3) {
    ctx.fillStyle = `rgba(255,255,255,${(sky.dark - 0.3) * 0.9})`;
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 173) % VIEW.width;
      const y = (i * 97) % 250;
      const tw = 0.5 + 0.5 * Math.sin(time * 2 + i * 1.7);
      ctx.globalAlpha = tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  const sunX = state.phaseId === 'night' ? 1052 : 980;
  const sunY = state.phaseId === 'afternoon' ? 104 : state.phaseId === 'golden' ? 252 : state.phaseId === 'dusk' ? 348 : 96;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 150);
  sunGlow.addColorStop(0, state.phaseId === 'night' ? 'rgba(220,228,250,0.5)' : 'rgba(255,190,100,0.55)');
  sunGlow.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, state.phaseId === 'night' ? 30 : 38, 0, Math.PI * 2);
  ctx.fill();
  if (state.phaseId === 'night') {
    ctx.fillStyle = 'rgba(180,190,215,0.5)';
    for (const [dx, dy, r] of [[-10, -6, 6], [8, 8, 4], [12, -12, 3]]) {
      ctx.beginPath(); ctx.arc(sunX + dx, sunY + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Clouds drifting.
  ctx.fillStyle = `rgba(255,244,230,${0.5 - sky.dark * 0.32})`;
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 310 + time * (6 + i * 2)) % 1500) - 120;
    const cy = 62 + i * 34;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Far shore: two ridges and a pine line.
  ridge(ctx, 318, 86, sky.dark > 0.5 ? '#24304e' : '#5d7d8c', 1.3);
  ridge(ctx, 366, 54, sky.dark > 0.5 ? '#1a2740' : '#46655e', 4.1);
  for (let i = 0; i < 26; i += 1) {
    const x = 18 + i * 50 + Math.sin(i * 9.7) * 12;
    pine(ctx, x, WATER_Y + 6, 58 + ((i * 41) % 52), sky.dark > 0.5 ? '#14213a' : '#33503f');
  }

  // Water.
  const waterGrad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW.height);
  waterGrad.addColorStop(0, sky.water[0]);
  waterGrad.addColorStop(1, sky.water[1]);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, WATER_Y, VIEW.width, VIEW.height - WATER_Y);
  // Sun/moon glitter path.
  ctx.fillStyle = state.phaseId === 'night' ? 'rgba(220,230,255,0.35)' : 'rgba(255,205,130,0.4)';
  for (let i = 0; i < 42; i += 1) {
    const y = WATER_Y + 12 + i * 7.4;
    const w = 16 + i * 2.6 + Math.sin(time * 2.4 + i * 2.1) * 14;
    ctx.globalAlpha = 0.16 + 0.2 * Math.abs(Math.sin(time * 1.7 + i));
    ctx.fillRect(sunX - w / 2 + Math.sin(i * 12.9) * 18, y, w, 2.4);
  }
  ctx.globalAlpha = 1;
  // Gentle wave strokes.
  ctx.strokeStyle = 'rgba(230,244,250,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const y = WATER_Y + 26 + ((i * 61) % 280);
    const x = ((i * 197 + time * (10 + (i % 5) * 4)) % 1400) - 60;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 26, y - 3, x + 52, y);
    ctx.stroke();
  }

  // Cruising fish shadows, then spot decor over them.
  for (const s of state.shadows) {
    drawFishShadow(ctx, s.species, s.x, s.y, 56 * s.size, s.vx >= 0 ? -1 : 1, time);
  }
  drawSpotDecor(ctx, state, time);

  // Aim marker and band rings while choosing the cast.
  if (state.phase === PHASE_READY || state.phase === PHASE_CHARGING) {
    const ax = state.aimX;
    const ay = 452 + state.power * 118;
    ctx.strokeStyle = 'rgba(255,240,200,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.ellipse(ax, ay, 44, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,240,200,0.9)';
    ctx.beginPath();
    ctx.arc(ax, ay, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawDock(ctx, state, time);
  const tip = drawAngler(ctx, state, time);

  // Ripples and splash droplets.
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(235,248,252,${0.55 * (1 - r.age / 1.6)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The line, the bobber, and — when hooked — the fish on the end of it.
  const inWater = [PHASE_CASTING, PHASE_WAITING, PHASE_FIGHTING].includes(state.phase);
  if (inWater) {
    const b = state.bobber;
    const sag = state.phase === PHASE_FIGHTING ? 6 : 34;
    ctx.strokeStyle = state.phase === PHASE_FIGHTING && state.fight && state.fight.tension > 0.75
      ? 'rgba(255,120,90,0.95)' : 'rgba(245,248,250,0.9)';
    ctx.lineWidth = state.phase === PHASE_FIGHTING ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) + sag, b.x, b.y - 6);
    ctx.stroke();

    if (state.phase === PHASE_FIGHTING && state.fight) {
      const fight = state.fight;
      const len = 64 + fight.fish.kg * 26;
      const leapY = fight.leap > 0 ? Math.sin(Math.min(1, fight.leap) * Math.PI) * 74 : 0;
      const dir = fight.angle >= 0 ? 1 : -1;
      drawFishShadow(ctx, fight.fish.species, b.x + dir * 30, b.y + 26, len * 1.05, dir, time);
      drawFish(ctx, fight.fish.species, b.x + dir * 26, b.y - 6 - leapY, len, dir,
        { flop: Math.sin(time * 9) * 0.14 - leapY * 0.004, alpha: leapY > 4 ? 1 : 0.92 });
      if (fight.surge) {
        ctx.fillStyle = 'rgba(255,150,110,0.95)';
        ctx.font = '700 21px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('surging — ease off!', b.x, b.y - 74 - leapY);
      }
    } else {
      // Bobber: red over white, dipping on nibbles, under on the bite.
      const dipY = b.dip * 13 + Math.sin(time * 2.6) * 1.8;
      ctx.fillStyle = '#f4f1e6';
      ctx.beginPath();
      ctx.arc(b.x, b.y + dipY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d94f38';
      ctx.beginPath();
      ctx.arc(b.x, b.y + dipY, 9, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,40,48,0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(b.x, b.y + dipY, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#2c3e4a';
      ctx.fillRect(b.x - 1.5, b.y + dipY - 20, 3, 12);
    }
    if (state.bite) {
      const frac = Math.max(0, state.bite.left / state.bite.window);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(b.x, b.y - 34, 17, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.font = '900 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', b.x, b.y - 22);
    }
  }

  for (const p of state.splashes) {
    ctx.fillStyle = `rgba(235,248,252,${0.85 * (1 - p.age / 0.85)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fireflies once the lanterns take over.
  if (sky.dark > 0.45) {
    for (let i = 0; i < 22; i += 1) {
      const x = 80 + ((i * 211 + Math.sin(time * 0.7 + i * 2.4) * 60 + 1200) % 1140);
      const y = 360 + ((i * 83) % 210) + Math.sin(time * 1.3 + i) * 14;
      const a = 0.25 + 0.55 * Math.abs(Math.sin(time * 1.9 + i * 1.3));
      ctx.fillStyle = `rgba(255,230,150,${a})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
