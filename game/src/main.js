// Dewdrop Hollow — the loop that ties it together: the title screen, the
// garden, the Harvest Festival, the gardener's walk, the clicks and keys,
// the particles and the bees. The world holds the rules; the renderer holds
// the pictures; this file holds the play.

import { BEST_KEY, CROP_ORDER, FIELD, GARDENER, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  TOOL_CAN, TOOL_SEEDS, TOOL_TROWEL,
  EVENT_BUY, EVENT_DAY, EVENT_ERROR, EVENT_FESTIVAL, EVENT_HARVEST,
  EVENT_PLANT, EVENT_SELL, EVENT_WATER,
  createWorld, plotAt, plotCentre,
} from './world.js';
import { createInput, ACTION_END_DAY, ACTION_HELP, ACTION_MUTE, ACTION_PAUSE, ACTION_REFILL, ACTION_SEED_NEXT, ACTION_SEED_PREV, ACTION_USE } from './input.js';
import { createRenderer, SCREEN_FESTIVAL, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;

const random = createRandom(seed);
const world = createWorld(random);
const input = createInput(canvas);
const renderer = createRenderer(canvas);
const audio = createAudio();

let screen = SCREEN_TITLE;
let showHelp = false;
let paused = false;
let time = 0;
let best = loadBest();
let hoverPlot = -1;
let wateringPlot = null;
let wateringTimer = 0;
let shotMode = false;

const gardener = { x: 640, y: 620, face: 1, moving: false, target: null };
const particles = [];
const floaters = [];
const bees = [
  { x: 300, y: 200, phase: 0, speed: 0.7 },
  { x: 500, y: 160, phase: 2, speed: 0.9 },
  { x: 200, y: 340, phase: 4, speed: 0.6 },
];

function loadBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    if (!raw) return { stars: 0, total: 0 };
    const parsed = JSON.parse(raw);
    return { stars: parsed.stars | 0, total: parsed.total | 0 };
  } catch {
    return { stars: 0, total: 0 };
  }
}

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    // Private mode or no storage: the festival still counts this visit.
  }
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function burst(x, y, color, count, size = 4) {
  for (let i = 0; i < count; i += 1) {
    const angle = random() * Math.PI * 2;
    const speed = 30 + random() * 70;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      size: size * (0.6 + random() * 0.8),
      color,
      life: 0.7, maxLife: 0.7,
    });
  }
}

function floater(x, y, text, color) {
  floaters.push({ x, y, text, color, life: 1.2, maxLife: 1.2 });
}

function handleEvents(events, plotIndex = -1) {
  if (events & EVENT_PLANT) {
    audio.play('plant');
    const c = plotCentre(plotIndex);
    burst(c.x, c.y, '#7ed957', 10);
  }
  if (events & EVENT_WATER) {
    audio.play('water');
    wateringPlot = plotIndex;
    wateringTimer = 0.6;
    const c = plotCentre(plotIndex);
    for (let i = 0; i < 10; i += 1) {
      particles.push({
        x: c.x - 60 + random() * 120, y: c.y - 40,
        vx: (random() - 0.5) * 20, vy: 90 + random() * 60,
        size: 3.5, color: '#4aa8dd', life: 0.6, maxLife: 0.6,
      });
    }
  }
  if (events & EVENT_HARVEST) {
    audio.play('harvest');
    if (plotIndex >= 0) {
      const c = plotCentre(plotIndex);
      burst(c.x, c.y - 20, '#ffd23f', 12);
      floater(c.x, c.y - 50, '+1 🧺', '#e07840');
    }
  }
  if (events & EVENT_SELL) {
    audio.play('sell');
    floater(1180, 540, `+${world.state.earned} 🪙`, '#e07840');
  }
  if (events & EVENT_BUY) audio.play('buy');
  if (events & EVENT_DAY) audio.play('day');
  if (events & EVENT_ERROR) audio.play('error');
  if (events & EVENT_FESTIVAL) {
    audio.play('festival');
    const s = world.state;
    if (s.festivalTotal > best.total || s.festivalStars > best.stars) {
      best = { stars: s.festivalStars, total: s.festivalTotal };
      saveBest();
    }
    screen = SCREEN_FESTIVAL;
    announce(`The Harvest Festival! ${s.festivalStars} stars, ${s.festivalTotal} coins.`);
  }
}

function cycleSeed(direction) {
  const order = CROP_ORDER;
  const index = order.indexOf(world.state.seed);
  const next = order[(index + direction + order.length) % order.length];
  world.state.seed = next;
  world.state.tool = TOOL_SEEDS;
}

function nearestPlot(maxDist) {
  let bestIndex = -1;
  let bestDist = maxDist;
  for (let i = 0; i < 12; i += 1) {
    const c = plotCentre(i);
    const d = Math.hypot(c.x - gardener.x, c.y - gardener.y);
    if (d < bestDist) {
      bestDist = d;
      bestIndex = i;
    }
  }
  return bestIndex;
}

function useToolOn(plotIndex) {
  if (plotIndex < 0) return;
  const events = world.useTool(plotIndex);
  handleEvents(events, plotIndex);
  const c = plotCentre(plotIndex);
  gardener.target = { x: c.x - 105, y: c.y + 44 };
}

function endDay() {
  const events = world.endDay();
  handleEvents(events);
  if (world.state.festival) return;
  announce(`Day ${world.state.day} of ${28}: ${world.season()}, ${world.weatherToday()}.`);
}

function startGame() {
  world.reset();
  gardener.x = 640;
  gardener.y = 620;
  gardener.target = null;
  particles.length = 0;
  floaters.length = 0;
  screen = SCREEN_PLAY;
  showHelp = false;
  paused = false;
  announce('Day 1 of spring. Plant a seed, water it, and watch it grow.');
}

function handleClick(click) {
  audio.unlock();
  const region = renderer.hit(click.x, click.y);
  if (screen === SCREEN_TITLE) {
    startGame();
    return;
  }
  if (screen === SCREEN_FESTIVAL) {
    startGame();
    return;
  }
  if (showHelp) {
    showHelp = false;
    return;
  }
  if (paused) {
    paused = false;
    return;
  }
  if (!region) return;
  const [kind, arg] = region.id.split(':');
  switch (kind) {
    case 'help':
      showHelp = true;
      break;
    case 'mute':
      world.state.muted = !world.state.muted;
      audio.setMuted(world.state.muted);
      break;
    case 'pause':
      paused = true;
      break;
    case 'tool':
      world.state.tool = arg;
      break;
    case 'seed':
      if (arg === 'prev') cycleSeed(-1);
      else cycleSeed(1);
      break;
    case 'seedpacket': {
      world.state.seed = region.data.crop;
      world.state.tool = TOOL_SEEDS;
      break;
    }
    case 'buyseed': {
      const events = world.buySeed(region.data.crop);
      handleEvents(events);
      break;
    }
    case 'pond': {
      const events = world.refillCan();
      handleEvents(events);
      break;
    }
    case 'endday':
      endDay();
      break;
    case 'sell': {
      const events = world.sellBasket();
      handleEvents(events);
      break;
    }
    case 'plot':
      useToolOn(region.data.plot);
      break;
    default:
      break;
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - (frame.last ?? now)) / 1000 || STEP);
  frame.last = now;
  time += dt;

  // Input: steering, queued clicks, one-shot keys.
  const steer = input.steer();
  const clicks = [];
  let queuedClick = input.takeClick();
  while (queuedClick !== null) {
    clicks.push(queuedClick);
    queuedClick = input.takeClick();
  }
  const actions = input.takeActions();
  const toolKey = input.takeToolKey();

  if (shotMode) {
    // Frozen frame for the screenshot: sway and bees still breathe, but the
    // day never turns and no input is answered.
  } else if (screen === SCREEN_TITLE) {
    for (const queued of clicks) handleClick(queued);
    if (actions & ACTION_USE) startGame();
  } else if (screen === SCREEN_FESTIVAL) {
    for (const queued of clicks) handleClick(queued);
    if (actions & ACTION_USE) startGame();
  } else {
    if (actions & ACTION_MUTE) {
      world.state.muted = !world.state.muted;
      audio.setMuted(world.state.muted);
    }
    if (actions & ACTION_HELP) showHelp = !showHelp;
    if (actions & ACTION_PAUSE) paused = !paused;
    for (const queued of clicks) handleClick(queued);
    if (toolKey === 'Digit1') world.state.tool = TOOL_SEEDS;
    if (toolKey === 'Digit2') world.state.tool = TOOL_CAN;
    if (toolKey === 'Digit3') world.state.tool = TOOL_TROWEL;
    if (!paused && !showHelp) {
      if (actions & ACTION_END_DAY) endDay();
      if (actions & ACTION_REFILL) handleEvents(world.refillCan());
      if (actions & ACTION_SEED_PREV) cycleSeed(-1);
      if (actions & ACTION_SEED_NEXT) cycleSeed(1);
      if (actions & ACTION_USE) useToolOn(nearestPlot(170));
      // Walk the gardener.
      if (steer.x !== 0 || steer.y !== 0) {
        gardener.target = null;
        gardener.moving = true;
        gardener.face = steer.x !== 0 ? steer.x : gardener.face;
        gardener.x = Math.max(24, Math.min(788, gardener.x + steer.x * GARDENER.speed * dt));
        gardener.y = Math.max(88, Math.min(556, gardener.y + steer.y * GARDENER.speed * dt));
      } else if (gardener.target) {
        const dx = gardener.target.x - gardener.x;
        const dy = gardener.target.y - gardener.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          gardener.target = null;
          gardener.moving = false;
        } else {
          gardener.moving = true;
          gardener.face = dx !== 0 ? Math.sign(dx) : gardener.face;
          const step = Math.min(dist, GARDENER.speed * dt);
          gardener.x += (dx / dist) * step;
          gardener.y += (dy / dist) * step;
        }
      } else {
        gardener.moving = false;
      }
      // The day clock runs.
      let accumulator = (frame.accumulator ?? 0) + dt;
      while (accumulator >= STEP) {
        const events = world.step(STEP);
        accumulator -= STEP;
        if (events) handleEvents(events);
        if (world.state.festival) break;
      }
      frame.accumulator = accumulator;
    }
  }

  // Hovered plot (mouse over a bed).
  const mouse = input.mouse;
  hoverPlot = mouse.inside && screen === SCREEN_PLAY ? plotAt(mouse.x, mouse.y) : -1;

  // Watering animation fades.
  if (wateringTimer > 0) {
    wateringTimer -= dt;
    if (wateringTimer <= 0) wateringPlot = null;
  }

  // Particles and floaters age.
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i -= 1) {
    const f = floaters[i];
    f.life -= dt;
    f.y -= 28 * dt;
    if (f.life <= 0) floaters.splice(i, 1);
  }
  // Bees wander.
  for (const bee of bees) {
    bee.phase += dt * bee.speed;
    bee.x += Math.sin(bee.phase * 1.3) * 22 * dt;
    bee.y += Math.cos(bee.phase * 1.7) * 16 * dt;
    if (bee.x < 40) bee.x = 40;
    if (bee.x > 780) bee.x = 780;
    if (bee.y < 100) bee.y = 100;
    if (bee.y > 540) bee.y = 540;
  }

  renderer.draw({
    world,
    screen,
    time,
    gardener,
    particles,
    floaters,
    bees,
    hoverPlot,
    wateringPlot,
    showHelp,
    paused,
    best,
    mouse,
  });
}

// Screenshot mode: stage one frozen scene from the real rules.
if (shotName) {
  shotMode = true;
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  gardener.x = staged.gardener.x;
  gardener.y = staged.gardener.y;
  gardener.face = staged.gardener.face;
  wateringPlot = staged.wateringPlot ?? null;
  if (staged.best) best = staged.best;
} else {
  world.reset();
}

// Debug handle for play-testing (read-only state inspection from the console).
window.__dewdrop = world;

requestAnimationFrame(frame);
