// The renderer: fits the 1280x720 lake into the window and paints, in order,
// the scene, the HUD, the prompt, and whichever card or panel is open.
import { VIEW } from './config.js';
import { drawScene } from './scene.js';
import {
  drawCaughtCard, drawDayEnd, drawHelp, drawHud, drawLog, drawMessageCard,
  drawPaused, drawPrompt, drawShop, drawSpotTabs, drawTitle,
} from './panels.js';
import { PHASE_CAUGHT, PHASE_DAY_END, PHASE_MESSAGE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = Math.round(VIEW.width * scale * (window.devicePixelRatio || 1));
    canvas.height = Math.round(VIEW.height * scale * (window.devicePixelRatio || 1));
    canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  function draw(world, screen, best) {
    const sx = canvas.width / VIEW.width;
    const sy = canvas.height / VIEW.height;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    drawScene(ctx, world);
    drawHud(ctx, world);
    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, world, best);
      return;
    }
    drawSpotTabs(ctx, world);
    const s = world.state;
    if (!s.panel) drawPrompt(ctx, world);
    if (s.phase === PHASE_CAUGHT && !s.panel) drawCaughtCard(ctx, world);
    else if (s.phase === PHASE_MESSAGE && !s.panel) drawMessageCard(ctx, world);
    else if (s.phase === PHASE_DAY_END) drawDayEnd(ctx, world, best);
    if (s.panel === 'log') drawLog(ctx, world);
    else if (s.panel === 'shop') drawShop(ctx, world);
    else if (s.panel === 'help') drawHelp(ctx);
    else if (s.showLog) drawLog(ctx, world, true);
    if (screen === SCREEN_PAUSED) drawPaused(ctx);
  }
  return { draw };
}
