// Keyboard and pointer input for Dewdrop Hollow. Held keys steer the gardener;
// one-shot presses (use tool, end day, pause, help, refill, mute, cycle seed)
// are queued as bit flags and taken once by the loop, so a press between two
// frames is never lost and never counted twice. Mouse clicks and the hover
// position are reported in logical field coordinates.

export const ACTION_USE = 1;
export const ACTION_END_DAY = 2;
export const ACTION_PAUSE = 4;
export const ACTION_HELP = 8;
export const ACTION_REFILL = 16;
export const ACTION_MUTE = 32;
export const ACTION_SEED_PREV = 64;
export const ACTION_SEED_NEXT = 128;
export const ACTION_START = 256;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const USE = new Set(['Space', 'Enter']);
const END_DAY = new Set(['KeyN']);
const PAUSE = new Set(['KeyP', 'Escape']);
const HELP = new Set(['KeyH']);
const REFILL = new Set(['KeyR']);
const MUTE = new Set(['KeyM']);
const SEED_PREV = new Set(['KeyQ']);
const SEED_NEXT = new Set(['KeyE']);

export function createInput(canvas) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  let toolKey = null;
  // Clicks queue up: two quick clicks before the next frame must both land,
  // never overwrite each other.
  const clicks = [];
  const mouse = { x: -1, y: -1, inside: false };

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (USE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_USE;
    } else if (END_DAY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (HELP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HELP;
    } else if (REFILL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_REFILL;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (SEED_PREV.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SEED_PREV;
    } else if (SEED_NEXT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SEED_NEXT;
    } else if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3') {
      toolKey = event.code;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    up = down = left = right = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toField(event));
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toField(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.inside = false;
  });

  return {
    /** Normalised steering: {x, y} each -1, 0 or 1. */
    steer() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A tool key (Digit1/2/3) pressed since the last call, else null. */
    takeToolKey() {
      const key = toolKey;
      toolKey = null;
      return key;
    },
    /** The next queued click, in logical field coordinates, else null. */
    takeClick() {
      return clicks.length > 0 ? clicks.shift() : null;
    },
    mouse,
  };
}
