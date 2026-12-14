// Keyboard and mouse, translated into named actions the main loop drains.
// Hold Space (or the mouse button) to charge and to reel; tap it to hook.
export const ACT_PRESS = 1; // space / mouse went down
export const ACT_RELEASE = 2; // space / mouse came up
export const ACT_LOG = 4;
export const ACT_SHOP = 8;
export const ACT_HELP = 16;
export const ACT_PAUSE = 32;
export const ACT_MUTE = 64;
export const ACT_CONFIRM = 128; // Enter
export const ACT_SPOT = 256; // a spot key; index in spotIndex
export const ACT_BUY = 512; // a shop number key; index in buyIndex
export const ACT_SELL = 1024;

export function createInput(canvas, view) {
  let actions = 0;
  let held = false;
  let spotIndex = -1;
  let buyIndex = -1;
  let mouseX = view.width * 0.68;
  let mouseY = view.height * 0.62;
  let usingMouse = false;
  const keys = new Set();

  function press() { if (!held) { held = true; actions |= ACT_PRESS; } }
  function release() { if (held) { held = false; actions |= ACT_RELEASE; } }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    keys.add(key);
    if (key === ' ' || key === 'arrowdown') { event.preventDefault(); press(); }
    else if (key === 'enter') actions |= ACT_CONFIRM;
    else if (key === 'l' || key === 'tab') { event.preventDefault(); actions |= ACT_LOG; }
    else if (key === 'b') actions |= ACT_SHOP;
    else if (key === 'h' || key === '?') actions |= ACT_HELP;
    else if (key === 'p' || key === 'escape') actions |= ACT_PAUSE;
    else if (key === 'm') actions |= ACT_MUTE;
    else if (key === 's') actions |= ACT_SELL;
    else if (key >= '1' && key <= '4') { spotIndex = Number(key) - 1; buyIndex = Number(key) - 1; actions |= ACT_SPOT | ACT_BUY; }
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    keys.delete(key);
    if (key === ' ' || key === 'arrowdown') release();
  });

  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * view.width;
    mouseY = ((event.clientY - rect.top) / rect.height) * view.height;
  }
  canvas.addEventListener('pointermove', (event) => { usingMouse = true; toView(event); });
  canvas.addEventListener('pointerdown', (event) => { usingMouse = true; toView(event); canvas.focus(); press(); });
  window.addEventListener('pointerup', release);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    get held() { return held; },
    get spotIndex() { return spotIndex; },
    get buyIndex() { return buyIndex; },
    get mouse() { return { x: mouseX, y: mouseY, active: usingMouse }; },
    // A/D and the arrow keys slide the aim when the mouse is idle.
    aimDelta(dt) {
      let delta = 0;
      if (keys.has('a') || keys.has('arrowleft')) delta -= 460 * dt;
      if (keys.has('d') || keys.has('arrowright')) delta += 460 * dt;
      return delta;
    },
  };
}
