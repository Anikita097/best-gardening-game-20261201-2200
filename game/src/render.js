// Dewdrop Hollow's renderer: every pixel of the garden, drawn on one canvas.
// No images and no fonts are loaded — plants, the gardener, the watering can,
// the calendar and the panels are all shapes and text, so the game runs
// offline from its own files. Each draw rebuilds the list of clickable
// regions, so the main loop can answer a click by name.

import {
  CROPS, CROP_ORDER, FIELD, FESTIVAL_DAY, GARDENER, PALETTE, PANEL,
  PLOTS, SEASONS, STAR_THRESHOLDS, TOOLBAR, WATER,
} from './config.js';
import { growthStage, isMature, plotRect } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_FESTIVAL = 'festival';

const SEASON_COLORS = { Spring: '#7ed957', Summer: '#ffb703', Autumn: '#fb8500', Winter: '#8ecae6' };
const WEATHER_ICONS = { sunny: '☀️', cloudy: '☁️', rain: '🌧️', bees: '🐝', market: '🛍️' };
const TOOL_LABELS = { seeds: 'Seeds', can: 'Watering Can', trowel: 'Trowel' };
const TOOL_ICONS = { seeds: '🌱', can: '💧', trowel: '⛏️' };
const TOOL_KEYS = { seeds: '1', can: '2', trowel: '3' };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${'"Trebuchet MS", "Segoe UI", system-ui, sans-serif'}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let regions = [];

  function region(id, x, y, w, h, data = null) {
    regions.push({ id, x, y, w, h, data });
  }

  function hit(x, y) {
    for (let i = regions.length - 1; i >= 0; i -= 1) {
      const r = regions[i];
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r;
    }
    return null;
  }

  // ---- crops: one recognisable drawing per crop and stage -----------------
  function drawCrop(cropId, stage, cx, baseY, size, sway, maturePulse) {
    const crop = CROPS[cropId];
    const s = size;
    ctx.save();
    ctx.translate(cx + sway, baseY);
    if (stage === 5) {
      // Withered: brown, drooping.
      ctx.strokeStyle = '#8a6d3b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-s * 0.18, -s * 0.25, -s * 0.3, -s * 0.12);
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 0.16, -s * 0.28, s * 0.3, -s * 0.1);
      ctx.stroke();
      ctx.fillStyle = '#a08248';
      ellipse(ctx, -s * 0.3, -s * 0.1, s * 0.09, s * 0.05);
      ellipse(ctx, s * 0.3, -s * 0.08, s * 0.09, s * 0.05);
      ctx.restore();
      return;
    }
    if (stage === 0) {
      ctx.fillStyle = '#5d4037';
      ellipse(ctx, -s * 0.14, -s * 0.03, s * 0.06, s * 0.045);
      ellipse(ctx, s * 0.12, -s * 0.02, s * 0.06, s * 0.045);
      ellipse(ctx, 0, -s * 0.06, s * 0.06, s * 0.045);
      ctx.restore();
      return;
    }
    const leaf = crop.leaf;
    const fruit = crop.fruit;
    const stemH = s * (0.22 + stage * 0.16);
    ctx.strokeStyle = '#3e7d32';
    ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -stemH);
    ctx.stroke();
    // Leaves at every sprouting stage.
    ctx.fillStyle = leaf;
    const leafR = s * (0.1 + stage * 0.05);
    ctx.save();
    ctx.translate(0, -stemH * 0.55);
    ctx.rotate(-0.6);
    ellipse(ctx, 0, 0, leafR, leafR * 0.55);
    ctx.restore();
    ctx.save();
    ctx.translate(0, -stemH * 0.7);
    ctx.rotate(0.6);
    ellipse(ctx, 0, 0, leafR, leafR * 0.55);
    ctx.restore();

    if (stage === 1) { ctx.restore(); return; }
    if (stage === 2) {
      ctx.fillStyle = leaf;
      ellipse(ctx, 0, -stemH * 0.9, leafR * 0.9, leafR * 0.5);
      ctx.restore();
      return;
    }
    // Stages 3-4: the crop itself, drawn differently per crop.
    const top = -stemH;
    if (cropId === 'corn') {
      ctx.fillStyle = fruit;
      ctx.save();
      ctx.translate(s * 0.12, top - s * 0.08);
      ctx.rotate(0.12);
      roundRect(ctx, -s * 0.09, -s * 0.22, s * 0.18, s * 0.34, s * 0.08);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#8bc34a';
      ellipse(ctx, -s * 0.2, top + s * 0.05, s * 0.16, s * 0.05);
    } else if (cropId === 'sunflower') {
      ctx.fillStyle = fruit;
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        ellipse(ctx, Math.cos(a) * s * 0.22, top - s * 0.1 + Math.sin(a) * s * 0.22, s * 0.09, s * 0.05);
      }
      ctx.fillStyle = '#6d4c41';
      ellipse(ctx, 0, top - s * 0.1, s * 0.17, s * 0.17);
    } else if (cropId === 'pumpkin') {
      ctx.fillStyle = fruit;
      ellipse(ctx, 0, -s * 0.16, s * (stage === 4 ? 0.34 : 0.22), s * (stage === 4 ? 0.26 : 0.17));
      ctx.strokeStyle = '#e76f00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.16 - s * 0.2);
      ctx.quadraticCurveTo(s * 0.05, -s * 0.42, s * 0.1, -s * 0.4);
      ctx.stroke();
    } else if (cropId === 'carrot') {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, -s * 0.02);
      ctx.lineTo(s * 0.1, -s * 0.02);
      ctx.lineTo(0, s * 0.22);
      ctx.closePath();
      ctx.fill();
    } else if (cropId === 'lettuce' || cropId === 'cabbage') {
      ctx.fillStyle = fruit;
      ellipse(ctx, 0, -s * 0.12, s * (stage === 4 ? 0.3 : 0.2), s * (stage === 4 ? 0.22 : 0.14));
      ctx.fillStyle = leaf;
      ellipse(ctx, -s * 0.12, -s * 0.2, s * 0.12, s * 0.07);
      ellipse(ctx, s * 0.12, -s * 0.2, s * 0.12, s * 0.07);
    } else {
      // Tomato, strawberry: berries on the bush.
      const n = stage === 4 ? 4 : 2;
      ctx.fillStyle = fruit;
      const spots = [[-0.16, -0.28], [0.16, -0.32], [0, -0.42], [0.2, -0.14]];
      for (let i = 0; i < n; i += 1) {
        const r = s * (stage === 4 ? 0.11 : 0.07);
        ellipse(ctx, spots[i][0] * s * 1.6, spots[i][1] * s * 1.6 + top * 0.4, r, r);
      }
      if (stage === 4) {
        ctx.fillStyle = '#fff';
        ellipse(ctx, -s * 0.2, -s * 0.5, s * 0.03, s * 0.03);
      }
    }
    if (stage === 4 && maturePulse > 0) {
      ctx.strokeStyle = `rgba(242, 183, 5, ${0.35 + 0.35 * maturePulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -stemH * 0.6, s * 0.55, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- the gardener, watering can in hand --------------------------------
  function drawGardener(g, time, tool, watering) {
    const { x, y } = g;
    const bob = Math.sin(time * 6) * (g.moving ? 2 : 0.5);
    const flip = g.face < 0 ? -1 : 1;
    ctx.save();
    ctx.translate(x, y + bob * 0.3);
    ctx.scale(flip, 1);
    // Legs
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-9, -2, 7, 12);
    ctx.fillRect(2, -2, 7, 12);
    // Body: green apron over a cream shirt
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, -13, -26, 26, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#6a9e4f';
    roundRect(ctx, -13, -18, 26, 18, 6);
    ctx.fill();
    // Head + straw hat
    ctx.fillStyle = '#ffdbac';
    ellipse(ctx, 0, -34, 11, 11);
    ctx.fillStyle = '#f2c94c';
    ellipse(ctx, 0, -42, 17, 5);
    ctx.fillStyle = '#e0a92e';
    ctx.fillRect(-9, -52, 18, 10);
    // Face
    ctx.fillStyle = '#3b2f23';
    ellipse(ctx, -4, -35, 1.6, 2.2);
    ellipse(ctx, 4, -35, 1.6, 2.2);
    ctx.strokeStyle = '#3b2f23';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -31, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // Arm + tool in hand
    ctx.strokeStyle = '#ffdbac';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, -20);
    ctx.lineTo(20, -10);
    ctx.stroke();
    if (tool === 'can') {
      // The watering can, held out to the side, tilted while watering.
      ctx.save();
      ctx.translate(26, -14);
      ctx.rotate(watering ? -0.5 : -0.15);
      ctx.fillStyle = '#4aa8dd';
      roundRect(ctx, -12, -10, 24, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#3a8bc2';
      ctx.fillRect(-12, -14, 24, 5);
      ctx.fillStyle = '#4aa8dd';
      ctx.beginPath();
      ctx.moveTo(11, -4);
      ctx.lineTo(24, 2);
      ctx.lineTo(24, 6);
      ctx.lineTo(11, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3a8bc2';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-6, -12, 8, Math.PI, 0);
      ctx.stroke();
      ctx.restore();
    } else if (tool === 'seeds') {
      ctx.fillStyle = '#e07840';
      ctx.save();
      ctx.translate(24, -8);
      ctx.rotate(0.2);
      roundRect(ctx, -8, -11, 16, 22, 3);
      ctx.fill();
      ctx.fillStyle = '#fff';
      text(ctx, '🌱', 0, 7, 13, '#fff', '700', 'center');
      ctx.restore();
    } else {
      ctx.strokeStyle = '#9aa5b1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(22, -22);
      ctx.lineTo(30, -2);
      ctx.stroke();
      ctx.fillStyle = '#c0c8d0';
      ctx.beginPath();
      ctx.moveTo(30, -2);
      ctx.lineTo(38, 6);
      ctx.lineTo(32, 10);
      ctx.lineTo(26, 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTopBar(world, screen) {
    ctx.fillStyle = PALETTE.topbar;
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.topbarDark;
    ctx.fillRect(0, 60, FIELD.width, 4);
    text(ctx, '🌱 Dewdrop Hollow', 20, 40, 26, PALETTE.title, '800');
    const s = world.state;
    const season = world.season();
    const weather = world.weatherToday();
    text(ctx, `Day ${s.day} / ${FESTIVAL_DAY}`, 330, 30, 18, '#e8f5d8', '700');
    text(ctx, `${season} ${WEATHER_ICONS[weather]} ${weather}`, 330, 52, 15, '#cfe8b8', '600');
    // Day progress bar
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    roundRect(ctx, 560, 22, 150, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    roundRect(ctx, 560, 22, 150 * s.dayTime, 10, 5);
    ctx.fill();
    text(ctx, 'daylight', 560, 48, 12, '#cfe8b8', '600');
    // Coins + basket
    text(ctx, `🪙 ${s.coins}`, 760, 40, 22, '#ffd23f', '800');
    text(ctx, `🧺 ${world.basketValue()}`, 880, 40, 18, PALETTE.title, '700');
    // Buttons
    const buttons = [
      { id: 'help', label: '? Help', x: 1000 },
      { id: 'mute', label: s.muted ? '🔇 Sound' : '🔊 Sound', x: 1085 },
      { id: 'pause', label: '⏸ Pause', x: 1180 },
    ];
    for (const b of buttons) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      roundRect(ctx, b.x, 14, 88, 36, 8);
      ctx.fill();
      text(ctx, b.label, b.x + 44, 38, 14, '#fff', '700', 'center');
      region(b.id, b.x, 14, 88, 36);
    }
    void screen;
  }

  function drawGarden(world, time, gardener, hoverPlot, wateringPlot) {
    // Grass with a soft checker and flower dots.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 64, FIELD.width, TOOLBAR.y - 64);
    ctx.fillStyle = PALETTE.grassDark;
    for (let gy = 0; gy < 8; gy += 1) {
      for (let gx = 0; gx < 16; gx += 1) {
        if ((gx + gy) % 2 === 0) ctx.fillRect(gx * 80, 64 + gy * 64, 80, 64);
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    const flowers = [[120, 600], [700, 120], [60, 300], [790, 480], [400, 660]];
    for (const [fx, fy] of flowers) {
      ellipse(ctx, fx, fy, 4, 4);
      ellipse(ctx, fx + 6, fy + 3, 3, 3);
    }
    // Beds
    for (let i = 0; i < 12; i += 1) {
      const r = plotRect(i);
      const plot = world.state.plots[i];
      ctx.fillStyle = PALETTE.bedWood;
      roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.bedWoodDark;
      roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, 12, 8);
      ctx.fill();
      const wet = plot.moisture / 100;
      ctx.fillStyle = wet > 0.45 ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fill();
      // Furrows
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 3;
      for (let f = 1; f < 4; f += 1) {
        ctx.beginPath();
        ctx.moveTo(r.x + 8, r.y + (r.h / 4) * f);
        ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * f);
        ctx.stroke();
      }
      // Moisture sheen
      if (wet > 0.45) {
        ctx.fillStyle = 'rgba(74,168,221,0.18)';
        roundRect(ctx, r.x, r.y, r.w, r.h, 6);
        ctx.fill();
      }
      if (plot.crop) {
        const sway = Math.sin(time * 1.6 + i) * 1.6;
        const pulse = isMature(plot) ? (Math.sin(time * 3 + i) + 1) / 2 : 0;
        drawCrop(plot.crop, growthStage(plot), r.x + r.w / 2, r.y + r.h - 16, 84, sway, pulse);
        if (isMature(plot)) {
          text(ctx, 'READY!', r.x + r.w / 2, r.y + 22, 13, '#ffd23f', '800', 'center');
        } else if (plot.withered) {
          text(ctx, '🥀 withered', r.x + r.w / 2, r.y + 22, 13, '#fff', '700', 'center');
        } else if (plot.moisture <= 5) {
          text(ctx, '💧 thirsty', r.x + r.w / 2, r.y + 22, 13, '#bde0fe', '700', 'center');
        }
        // Growth progress ticks
        const pct = plot.progress;
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        roundRect(ctx, r.x + 10, r.y + r.h - 12, r.w - 20, 6, 3);
        ctx.fill();
        ctx.fillStyle = '#a8e063';
        roundRect(ctx, r.x + 10, r.y + r.h - 12, (r.w - 20) * pct, 6, 3);
        ctx.fill();
      } else {
        text(ctx, 'empty bed', r.x + r.w / 2, r.y + r.h / 2 - 6, 14, 'rgba(255,255,255,0.55)', '600', 'center');
        text(ctx, 'plant a seed 🌱', r.x + r.w / 2, r.y + r.h / 2 + 14, 12, 'rgba(255,255,255,0.45)', '600', 'center');
      }
      if (i === hoverPlot) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 8);
        ctx.stroke();
      }
      region(`plot:${i}`, r.x, r.y, r.w, r.h, { plot: i });
    }
    // Watering droplets over the plot being watered.
    if (wateringPlot !== null && wateringPlot >= 0) {
      const r = plotRect(wateringPlot);
      ctx.fillStyle = 'rgba(74,168,221,0.9)';
      for (let d = 0; d < 8; d += 1) {
        const dx = r.x + 30 + d * 18 + Math.sin(time * 9 + d) * 4;
        const dy = r.y + 30 + ((time * 160 + d * 23) % 90);
        ellipse(ctx, dx, dy, 3, 5);
      }
    }
  }

  function drawToolbar(world, gardener) {
    const s = world.state;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(TOOLBAR.x - 8, TOOLBAR.y - 8, TOOLBAR.w + 16, TOOLBAR.h + 8);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, TOOLBAR.x - 8, TOOLBAR.y - 8, TOOLBAR.w + 16, TOOLBAR.h + 8, 12);
    ctx.stroke();
    text(ctx, 'Tools — click a plot, or walk there and press Space', TOOLBAR.x + 4, TOOLBAR.y + 18, 14, PALETTE.muted, '600');
    const tools = ['seeds', 'can', 'trowel'];
    tools.forEach((tool, i) => {
      const x = TOOLBAR.x + i * 128;
      const y = TOOLBAR.y + 28;
      const selected = s.tool === tool;
      ctx.fillStyle = selected ? '#dcefc8' : '#f3ead6';
      roundRect(ctx, x, y, 118, 82, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? '#6a9e4f' : PALETTE.panelEdge;
      ctx.lineWidth = selected ? 3 : 2;
      roundRect(ctx, x, y, 118, 82, 10);
      ctx.stroke();
      text(ctx, TOOL_ICONS[tool], x + 59, y + 36, 26, PALETTE.text, '700', 'center');
      text(ctx, TOOL_LABELS[tool], x + 59, y + 60, 13, PALETTE.text, '700', 'center');
      text(ctx, `key ${TOOL_KEYS[tool]}`, x + 59, y + 76, 11, PALETTE.muted, '600', 'center');
      region(`tool:${tool}`, x, y, 118, 82);
    });
    // Selected seed packet
    const crop = CROPS[s.seed];
    const sx = TOOLBAR.x + 396;
    const sy = TOOLBAR.y + 28;
    ctx.fillStyle = '#fff3d6';
    roundRect(ctx, sx, sy, 150, 82, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, sx, sy, 150, 82, 10);
    ctx.stroke();
    text(ctx, '◀ Q', sx + 16, sy + 44, 13, PALETTE.muted, '700');
    text(ctx, `${crop.emoji} ${crop.name}`, sx + 75, sy + 34, 15, PALETTE.text, '800', 'center');
    text(ctx, `×${s.seeds[s.seed] ?? 0} seeds · ${crop.days}d`, sx + 75, sy + 56, 12, PALETTE.muted, '600', 'center');
    text(ctx, 'E ▶', sx + 134, sy + 44, 13, PALETTE.muted, '700', 'right');
    region('seed:prev', sx, sy, 34, 82);
    region('seed:next', sx + 116, sy, 34, 82);
    // Pond: refill the can
    const px = TOOLBAR.x + 558;
    const py = TOOLBAR.y + 28;
    ctx.fillStyle = '#bde0fe';
    ellipse(ctx, px + 46, py + 41, 48, 36);
    ctx.fillStyle = '#4aa8dd';
    ellipse(ctx, px + 46, py + 41, 40, 29);
    ctx.fillStyle = '#fff';
    ellipse(ctx, px + 30, py + 30, 10, 4);
    ellipse(ctx, px + 58, py + 50, 12, 4);
    text(ctx, '🏞️ Pond', px + 46, py + 66, 13, PALETTE.text, '700', 'center');
    text(ctx, 'refill can (R)', px + 46, py + 80, 11, PALETTE.muted, '600', 'center');
    region('pond', px - 2, py + 2, 96, 80);
    // Can water level
    text(ctx, `can 💧 ${Math.round(s.canWater)}%`, px + 46, py + 98, 11, '#2f6da3', '700', 'center');
    // End Day button
    const ex = TOOLBAR.x + 664;
    const ey = TOOLBAR.y + 28;
    ctx.fillStyle = '#6a9e4f';
    roundRect(ctx, ex, ey, 94, 82, 10);
    ctx.fill();
    text(ctx, '🌙', ex + 47, ey + 38, 26, '#fff', '700', 'center');
    text(ctx, 'End Day', ex + 47, ey + 62, 14, '#fff', '800', 'center');
    text(ctx, '(N)', ex + 47, ey + 77, 11, '#dcefc8', '600', 'center');
    region('endday', ex, ey, 94, 82);
    void gardener;
  }

  function drawPanel(world) {
    const s = world.state;
    const x = PANEL.x;
    const w = PANEL.w;
    // ---- Calendar ----
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, PANEL.calendarY, w, PANEL.calendarH, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, x, PANEL.calendarY, w, PANEL.calendarH, 12);
    ctx.stroke();
    text(ctx, '📅 Season Calendar — a 28-day year', x + 14, PANEL.calendarY + 24, 15, PALETTE.text, '800');
    const calX = x + 14;
    const calY = PANEL.calendarY + 36;
    const cellW = 52;
    const cellH = 32;
    const labelW = 62;
    SEASONS.forEach((seasonName, si) => {
      const rowY = calY + si * (cellH + 4);
      text(ctx, seasonName, calX, rowY + 21, 12, SEASON_COLORS[seasonName], '800');
      for (let d = 0; d < 7; d += 1) {
        const day = si * 7 + d + 1;
        const cx = calX + labelW + d * (cellW + 2);
        const isToday = day === s.day;
        const isPast = day < s.day;
        ctx.fillStyle = isToday ? '#ffe08a' : isPast ? '#efe6d0' : '#fbf6ea';
        roundRect(ctx, cx, rowY, cellW, cellH, 6);
        ctx.fill();
        ctx.strokeStyle = isToday ? '#e07840' : PALETTE.panelEdge;
        ctx.lineWidth = isToday ? 2.5 : 1;
        roundRect(ctx, cx, rowY, cellW, cellH, 6);
        ctx.stroke();
        text(ctx, `${day}`, cx + 6, rowY + 13, 10, PALETTE.muted, '700');
        text(ctx, WEATHER_ICONS[s.weather[day - 1] ?? 'sunny'], cx + cellW - 6, rowY + 24, 13, PALETTE.text, '600', 'right');
      }
    });
    // ---- Seed shop ----
    const sy = PANEL.seedsY;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, sy, w, PANEL.seedsH, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, x, sy, w, PANEL.seedsH, 12);
    ctx.stroke();
    text(ctx, '🌱 Seed Shop — click + to buy seeds', x + 14, sy + 24, 15, PALETTE.text, '800');
    CROP_ORDER.forEach((cropId, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const px = x + 14 + col * 106;
      const py = sy + 34 + row * 62;
      const crop = CROPS[cropId];
      const inSeason = crop.seasons.includes(world.season());
      const owned = s.seeds[cropId] ?? 0;
      ctx.fillStyle = s.seed === cropId && s.tool === 'seeds' ? '#dcefc8' : '#fbf6ea';
      roundRect(ctx, px, py, 100, 56, 8);
      ctx.fill();
      ctx.strokeStyle = inSeason ? '#6a9e4f' : PALETTE.panelEdge;
      ctx.lineWidth = inSeason ? 2 : 1;
      roundRect(ctx, px, py, 100, 56, 8);
      ctx.stroke();
      text(ctx, `${crop.emoji} ${crop.name}`, px + 8, py + 16, 11, PALETTE.text, '800');
      text(ctx, `×${owned} · 🪙${crop.seedPrice} · ${crop.days}d`, px + 8, py + 32, 11, PALETTE.muted, '600');
      text(ctx, inSeason ? '★ in season' : crop.seasons[0] + (crop.seasons.length > 1 ? ' +1' : ''), px + 8, py + 48, 10, inSeason ? '#4a7d33' : PALETTE.muted, '700');
      ctx.fillStyle = '#6a9e4f';
      roundRect(ctx, px + 76, py + 32, 20, 20, 6);
      ctx.fill();
      text(ctx, '+', px + 86, py + 47, 14, '#fff', '800', 'center');
      region(`seedpacket:${cropId}`, px, py, 100, 56, { crop: cropId });
      region(`buyseed:${cropId}`, px + 76, py + 32, 20, 20, { crop: cropId });
    });
    // ---- Harvest basket ----
    const by = PANEL.basketY;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, by, w, PANEL.basketH, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, x, by, w, PANEL.basketH, 12);
    ctx.stroke();
    text(ctx, '🧺 Harvest Basket', x + 14, by + 24, 15, PALETTE.text, '800');
    const entries = Object.entries(s.basket).filter(([, n]) => n > 0);
    if (entries.length === 0) {
      text(ctx, 'Nothing yet — harvest a ripe crop with the trowel.', x + 14, by + 58, 13, PALETTE.muted, '600');
    } else {
      entries.forEach(([cropId, n], i) => {
        const crop = CROPS[cropId];
        const cx = x + 14 + i * 92;
        text(ctx, `${crop.emoji} ×${n}`, cx, by + 56, 15, PALETTE.text, '700');
        text(ctx, `🪙${crop.sellPrice * n}`, cx, by + 76, 12, PALETTE.muted, '600');
      });
    }
    const value = world.basketValue();
    ctx.fillStyle = value > 0 ? '#e07840' : '#cbbd9f';
    roundRect(ctx, x + w - 128, by + 34, 114, 56, 10);
    ctx.fill();
    text(ctx, 'Sell all', x + w - 71, by + 58, 15, '#fff', '800', 'center');
    text(ctx, value > 0 ? `for ${value} 🪙${world.marketMultiplier() > 1 ? ' (1.5×!)' : ''}` : 'basket empty', x + w - 71, by + 78, 11, '#fff', '600', 'center');
    region('sell', x + w - 128, by + 34, 114, 56);
    text(ctx, `Harvested this year: ${s.harvested}  ·  Earned: ${s.earned} 🪙`, x + 14, by + 102, 12, PALETTE.muted, '600');
    // ---- Festival goal ----
    const gy = PANEL.goalY;
    ctx.fillStyle = '#fff3d6';
    roundRect(ctx, x, gy, w, PANEL.goalH, 12);
    ctx.fill();
    ctx.strokeStyle = '#e8c97a';
    ctx.lineWidth = 2;
    roundRect(ctx, x, gy, w, PANEL.goalH, 12);
    ctx.stroke();
    const score = world.festivalScore();
    const daysLeft = Math.max(0, FESTIVAL_DAY - s.day);
    text(ctx, `🎪 Harvest Festival in ${daysLeft} day${daysLeft === 1 ? '' : 's'} — your feast total: ${score.total} 🪙`, x + 14, gy + 26, 14, PALETTE.text, '800');
    const barW = w - 28;
    ctx.fillStyle = '#e8ddc0';
    roundRect(ctx, x + 14, gy + 38, barW, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#e07840';
    roundRect(ctx, x + 14, gy + 38, barW * Math.min(1, score.total / 400), 12, 6);
    ctx.fill();
    STAR_THRESHOLDS.forEach((t, i) => {
      const tx = Math.min(x + 14 + (barW * t) / 400, x + w - 40);
      text(ctx, '⭐'.repeat(i + 1), tx, gy + 70, 11, score.total >= t ? '#b8860b' : '#b9a67e', '700', 'center');
    });
  }

  function drawToasts(world) {
    const lines = world.state.log.slice(-3);
    lines.forEach((line, i) => {
      const y = TOOLBAR.y - 14 - (lines.length - 1 - i) * 22;
      ctx.fillStyle = 'rgba(59,47,35,0.78)';
      const w = ctx.measureText(line).width + 24;
      roundRect(ctx, 28, y - 16, Math.min(w + 60, 700), 20, 10);
      ctx.fill();
      text(ctx, line, 40, y - 1, 13, '#fff8e7', '600');
    });
  }

  function drawHoverTip(world, hoverPlot, mouse) {
    if (hoverPlot < 0 || !mouse.inside) return;
    const plot = world.state.plots[hoverPlot];
    const lines = [];
    if (!plot.crop) lines.push('Empty bed — plant a seed here');
    else {
      const crop = CROPS[plot.crop];
      lines.push(`${crop.emoji} ${crop.name} — ${crop.blurb}`);
      if (plot.withered) lines.push('Withered! Clear it with the trowel.');
      else if (isMature(plot)) lines.push('Ripe! Harvest it with the trowel.');
      else lines.push(`Growing: ${Math.round(plot.progress * 100)}% · stage ${growthStage(plot) + 1}/5`);
      lines.push(`Soil moisture: ${Math.round(plot.moisture)}%${plot.moisture <= 5 ? ' — thirsty!' : ''}`);
    }
    const w = 260;
    const h = lines.length * 20 + 14;
    let tx = Math.min(mouse.x + 16, FIELD.width - w - 8);
    let ty = Math.min(mouse.y + 16, FIELD.height - h - 8);
    tx = Math.max(8, tx);
    ty = Math.max(72, ty);
    ctx.fillStyle = 'rgba(59,47,35,0.92)';
    roundRect(ctx, tx, ty, w, h, 8);
    ctx.fill();
    lines.forEach((line, i) => text(ctx, line, tx + 12, ty + 22 + i * 20, 13, '#fff8e7', '600'));
  }

  function drawTitle(world, best) {
    // A painted garden behind the title.
    ctx.fillStyle = '#a8d98a';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#8fce6e';
    for (let i = 0; i < 40; i += 1) {
      ellipse(ctx, (i * 173) % 1280, 120 + ((i * 97) % 480), 60, 26);
    }
    for (let i = 0; i < 12; i += 1) {
      const r = plotRect(i);
      ctx.fillStyle = PALETTE.bedWood;
      roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 10);
      ctx.fill();
      ctx.fillStyle = i % 3 === 0 ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fill();
      const cropId = CROP_ORDER[i % CROP_ORDER.length];
      drawCrop(cropId, (i % 4) + 1, r.x + r.w / 2, r.y + r.h - 18, 62, Math.sin(i) * 2, 0);
    }
    ctx.fillStyle = 'rgba(59,47,35,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, 240, 130, 800, 460, 20);
    ctx.fill();
    ctx.strokeStyle = '#e8c97a';
    ctx.lineWidth = 3;
    roundRect(ctx, 240, 130, 800, 460, 20);
    ctx.stroke();
    text(ctx, '🌱 Dewdrop Hollow', 640, 210, 52, PALETTE.text, '800', 'center');
    text(ctx, 'A year in the garden — plant, water, harvest, feast', 640, 248, 20, PALETTE.muted, '600', 'center');
    text(ctx, '28 days. Four seasons. Eight crops. One Harvest Festival.', 640, 282, 16, PALETTE.text, '600', 'center');
    const how = [
      '🌱 1 / 2 / 3 — pick Seeds, Watering Can or Trowel · Q / E — choose a seed',
      '🖱️ Click a bed to use your tool · WASD / arrows — walk the gardener',
      '💧 Water every day or crops thirst and wither · 🌧️ Rain waters for free',
      '🧺 Harvest ripe crops, sell them at the basket · 🎪 Feast total wins stars',
      '⭐ In-season crops grow faster — plant by the calendar!',
    ];
    how.forEach((line, i) => text(ctx, line, 640, 330 + i * 30, 16, PALETTE.text, '600', 'center'));
    if (best && best.stars > 0) {
      text(ctx, `Your best festival: ${'⭐'.repeat(best.stars)} (${best.total} 🪙)`, 640, 500, 16, '#b8860b', '800', 'center');
    }
    text(ctx, '▶  Click anywhere or press Enter to start', 640, 540, 20, '#e07840', '800', 'center');
    region('start', 0, 0, FIELD.width, FIELD.height);
  }

  function drawFestival(world, best) {
    const s = world.state;
    ctx.fillStyle = '#3b2f23';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Fireworks dots
    for (let i = 0; i < 24; i += 1) {
      ctx.fillStyle = ['#f2b705', '#e07840', '#7ed957', '#4aa8dd'][i % 4];
      ellipse(ctx, (i * 211) % 1280, 60 + ((i * 131) % 200), 5, 5);
    }
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, 290, 110, 700, 500, 20);
    ctx.fill();
    ctx.strokeStyle = '#e8c97a';
    ctx.lineWidth = 3;
    roundRect(ctx, 290, 110, 700, 500, 20);
    ctx.stroke();
    text(ctx, '🎪 The Harvest Festival!', 640, 180, 40, PALETTE.text, '800', 'center');
    text(ctx, 'Your year in Dewdrop Hollow is done.', 640, 216, 17, PALETTE.muted, '600', 'center');
    const stars = '⭐'.repeat(s.festivalStars) + '☆'.repeat(3 - s.festivalStars);
    text(ctx, stars, 640, 290, 56, '#f2b705', '800', 'center');
    text(ctx, `Feast total: ${s.festivalTotal} coins`, 640, 340, 24, PALETTE.text, '800', 'center');
    text(ctx, `Coins in hand: ${s.coins}  ·  Basket value: ${s.festivalTotal - s.coins}`, 640, 372, 16, PALETTE.muted, '600', 'center');
    text(ctx, `Crops harvested: ${s.harvested}  ·  Coins earned: ${s.earned}`, 640, 400, 16, PALETTE.muted, '600', 'center');
    const verdict = s.festivalStars >= 3
      ? 'A legendary gardener! The village feasts for a week.'
      : s.festivalStars === 2
        ? 'A fine harvest — the village eats well tonight.'
        : s.festivalStars === 1
          ? 'A modest harvest. The soil will forgive you — try again?'
          : 'The beds went hungry. Next year, water every day!';
    text(ctx, verdict, 640, 448, 17, PALETTE.text, '700', 'center');
    if (best && best.total >= s.festivalTotal && best.stars >= s.festivalStars && s.festivalTotal > 0) {
      text(ctx, `Best so far: ${'⭐'.repeat(best.stars)} (${best.total} 🪙)`, 640, 486, 15, '#b8860b', '700', 'center');
    }
    text(ctx, '▶  Press Enter or click to play another year', 640, 540, 19, '#e07840', '800', 'center');
    region('restart', 0, 0, FIELD.width, FIELD.height);
  }

  function drawHelpOverlay() {
    ctx.fillStyle = 'rgba(59,47,35,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, 340, 150, 600, 420, 16);
    ctx.fill();
    text(ctx, 'How to play', 640, 200, 28, PALETTE.text, '800', 'center');
    const lines = [
      ['🌱 Seeds (1)', 'Pick a seed packet, click an empty bed to plant. Seeds cost coins.'],
      ['💧 Watering Can (2)', 'Click a bed to water it. Crops only grow in damp soil.'],
      ['⛏️ Trowel (3)', 'Click a ripe crop to harvest it, or a withered one to clear it.'],
      ['🏞️ Pond (R)', 'Refill your watering can when it runs dry.'],
      ['🧺 Basket', 'Harvest goes to the basket — press Sell to turn it into coins.'],
      ['📅 Calendar', 'Plant in-season crops: they grow 25% faster. Rain waters free.'],
      ['🌙 End Day (N)', 'Crops grow overnight. After day 28 comes the Harvest Festival.'],
      ['⌨️ Keys', 'WASD/arrows walk · Space use tool · Q/E seed · P pause · M sound'],
    ];
    lines.forEach(([head, body], i) => {
      text(ctx, head, 380, 244 + i * 36, 15, PALETTE.text, '800');
      text(ctx, body, 380, 262 + i * 36, 13, PALETTE.muted, '600');
    });
    text(ctx, 'Click anywhere or press H to close', 640, 545, 15, '#e07840', '700', 'center');
    region('closehelp', 0, 0, FIELD.width, FIELD.height);
  }

  function drawPauseOverlay() {
    ctx.fillStyle = 'rgba(59,47,35,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, '⏸ Paused', 640, 340, 44, '#fff', '800', 'center');
    text(ctx, 'Press P or click to keep gardening', 640, 386, 18, '#fff8e7', '600', 'center');
    region('resume', 0, 0, FIELD.width, FIELD.height);
  }

  function draw(game) {
    const { world, screen, time, gardener, particles, floaters, bees, hoverPlot, wateringPlot, showHelp, paused, best } = game;
    regions = [];
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    if (screen === SCREEN_TITLE) {
      drawTitle(world, best);
    } else if (screen === SCREEN_FESTIVAL) {
      drawFestival(world, best);
    } else {
      // Grass under everything, so no bare backdrop shows at the edges.
      ctx.fillStyle = PALETTE.grass;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawTopBar(world, screen);
      drawGarden(world, time, gardener, hoverPlot, wateringPlot);
      drawToolbar(world, gardener);
      drawPanel(world);
      drawGardener(gardener, time, world.state.tool, wateringPlot !== null);
      // Bees
      ctx.fillStyle = '#f2b705';
      for (const bee of bees) {
        ellipse(ctx, bee.x, bee.y, 4, 3);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ellipse(ctx, bee.x - 2, bee.y - 4, 4, 2);
        ctx.fillStyle = '#f2b705';
      }
      // Particles (water droplets, sparkles)
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ellipse(ctx, p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      // Floating score texts
      for (const f of floaters) {
        ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
        text(ctx, f.text, f.x, f.y, 18, f.color, '800', 'center');
      }
      ctx.globalAlpha = 1;
      drawToasts(world);
      drawHoverTip(world, hoverPlot, game.mouse);
      if (paused) drawPauseOverlay();
      if (showHelp) drawHelpOverlay();
    }
    return regions;
  }

  return { draw, hit, canvas, ctx };
}
