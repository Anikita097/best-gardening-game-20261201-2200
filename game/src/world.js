// Dewdrop Hollow's rules and state, with no drawing and no browser in it: the
// twelve beds, the eight crops, water and soil, the four seasons, the weather,
// the seed shop, the harvest basket and the Harvest Festival on day 28.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can play sounds without the world knowing about screens or audio.

import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, DAY_LENGTH_SECONDS, FESTIVAL_DAY,
  PLOTS, SEASONS, STAR_THRESHOLDS, WATER, WEATHER, YEAR_DAYS,
} from './config.js';
import { clamp, pickWeighted } from './random.js';

export const TOOL_SEEDS = 'seeds';
export const TOOL_CAN = 'can';
export const TOOL_TROWEL = 'trowel';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_DAY = 16;
export const EVENT_ERROR = 32;
export const EVENT_FESTIVAL = 64;
export const EVENT_BUY = 128;

export const SEASON_OF_DAY = (day) => SEASONS[Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON))];

function emptyPlot() {
  return { crop: null, progress: 0, moisture: 40, dryDays: 0, withered: false };
}

export function plotRect(index) {
  const col = index % PLOTS.cols;
  const row = Math.floor(index / PLOTS.cols);
  return {
    x: PLOTS.x + col * (PLOTS.w + PLOTS.gapX),
    y: PLOTS.y + row * (PLOTS.h + PLOTS.gapY),
    w: PLOTS.w,
    h: PLOTS.h,
  };
}

export function plotCentre(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function plotAt(x, y) {
  for (let i = 0; i < PLOTS.cols * PLOTS.rows; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

export function growthStage(plot) {
  if (!plot.crop) return -1;
  if (plot.withered) return 5;
  return Math.min(4, Math.floor(plot.progress * 5));
}

export function isMature(plot) {
  return plot.crop !== null && !plot.withered && plot.progress >= 1;
}

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < PLOTS.cols * PLOTS.rows; i += 1) plots.push(emptyPlot());

  const state = {
    plots,
    day: 1,
    dayTime: 0,
    coins: 40,
    canWater: WATER.canCapacity,
    seeds: { lettuce: 4, carrot: 4, strawberry: 3, tomato: 0, corn: 0, sunflower: 2, pumpkin: 0, cabbage: 0 },
    basket: {},
    harvested: 0,
    earned: 0,
    spent: 0,
    tool: TOOL_CAN,
    seed: 'lettuce',
    weather: [],
    festival: false,
    festivalStars: 0,
    festivalTotal: 0,
    log: [],
    muted: false,
    elapsed: 0,
  };

  function season() {
    return SEASON_OF_DAY(state.day);
  }

  function weatherToday() {
    return state.weather[state.day - 1] ?? 'sunny';
  }

  function marketMultiplier() {
    return weatherToday() === 'market' ? 1.5 : 1;
  }

  function rollYearWeather() {
    state.weather = [];
    const table = Object.entries(WEATHER).map(([id, w]) => ({ id, weight: w.weight }));
    for (let d = 0; d < YEAR_DAYS; d += 1) {
      state.weather.push(pickWeighted(random, table).id);
    }
    // Day 1 is always kind: sunny, so the first morning teaches planting.
    state.weather[0] = 'sunny';
  }

  function say(text) {
    state.log.push(text);
    if (state.log.length > 4) state.log.shift();
  }

  function reset() {
    for (let i = 0; i < plots.length; i += 1) plots[i] = emptyPlot();
    state.day = 1;
    state.dayTime = 0;
    state.coins = 40;
    state.canWater = WATER.canCapacity;
    state.seeds = { lettuce: 4, carrot: 4, strawberry: 3, tomato: 0, corn: 0, sunflower: 2, pumpkin: 0, cabbage: 0 };
    state.basket = {};
    state.harvested = 0;
    state.earned = 0;
    state.spent = 0;
    state.tool = TOOL_CAN;
    state.seed = 'lettuce';
    state.festival = false;
    state.festivalStars = 0;
    state.festivalTotal = 0;
    state.log = [];
    state.elapsed = 0;
    rollYearWeather();
  }

  /** Growth gained in one day for a crop in the current season and weather. */
  function dailyGrowth(cropId) {
    const crop = CROPS[cropId];
    const s = season();
    let factor = crop.seasons.includes(s) ? 1.25 : 0.5;
    if (s === 'Winter' && !crop.seasons.includes('Winter')) factor = 0.25;
    if (weatherToday() === 'bees') factor *= 1.3;
    return (1 / crop.days) * factor;
  }

  function dailyDry() {
    const s = season();
    if (s === 'Summer') return WATER.summerDry;
    if (s === 'Winter') return WATER.winterDry;
    return WATER.dailyDry;
  }

  function applyWeatherToMorning() {
    const w = weatherToday();
    if (w === 'rain') {
      for (const p of plots) p.moisture = 100;
      state.canWater = WATER.canCapacity;
      say('🌧️ Rain soaked every bed — and filled your can!');
    } else if (w === 'bees') {
      say('🐝 Bees are visiting! Crops grow faster today.');
    } else if (w === 'market') {
      say('🛍️ Market Day! Harvest sells for 1.5× today.');
    }
  }

  function plant(index) {
    const plot = plots[index];
    if (plot.crop) return EVENT_ERROR;
    const cropId = state.seed;
    if ((state.seeds[cropId] ?? 0) <= 0) {
      say(`No ${CROPS[cropId].name} seeds left — buy more in the seed shop!`);
      return EVENT_ERROR;
    }
    state.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.progress = 0;
    plot.dryDays = 0;
    plot.withered = false;
    if (plot.moisture < 25) plot.moisture = 25;
    say(`Planted ${CROPS[cropId].name} ${CROPS[cropId].emoji}`);
    return EVENT_PLANT;
  }

  function water(index) {
    const plot = plots[index];
    if (state.canWater < WATER.perWatering) {
      say('Your can is empty — refill at the pond (click it, or press R).');
      return EVENT_ERROR;
    }
    state.canWater -= WATER.perWatering;
    plot.moisture = clamp(plot.moisture + WATER.moisturePerWater, 0, 100);
    plot.dryDays = 0;
    return EVENT_WATER;
  }

  function trowel(index) {
    const plot = plots[index];
    if (!plot.crop) return EVENT_ERROR;
    if (plot.withered) {
      say(`Cleared a withered ${CROPS[plot.crop].name}.`);
      plots[index] = emptyPlot();
      plots[index].moisture = 30;
      return EVENT_HARVEST;
    }
    if (!isMature(plot)) {
      say(`${CROPS[plot.crop].name} isn't ripe yet — give it sun and water.`);
      return EVENT_ERROR;
    }
    const crop = CROPS[plot.crop];
    state.basket[plot.crop] = (state.basket[plot.crop] ?? 0) + 1;
    state.harvested += 1;
    say(`Harvested a ${crop.name}! ${crop.emoji} (+1 to basket)`);
    plots[index] = emptyPlot();
    plots[index].moisture = 35;
    return EVENT_HARVEST;
  }

  /** Use the selected tool on a plot. Returns event flags. */
  function useTool(index) {
    if (index < 0 || index >= plots.length) return 0;
    if (state.tool === TOOL_SEEDS) return plant(index);
    if (state.tool === TOOL_CAN) return water(index);
    return trowel(index);
  }

  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (state.coins < crop.seedPrice) {
      say(`Not enough coins for ${crop.name} seeds (${crop.seedPrice}🪙).`);
      return EVENT_ERROR;
    }
    state.coins -= crop.seedPrice;
    state.spent += crop.seedPrice;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    return EVENT_BUY;
  }

  function basketValue() {
    let total = 0;
    for (const [id, count] of Object.entries(state.basket)) {
      total += CROPS[id].sellPrice * count;
    }
    return Math.round(total * marketMultiplier());
  }

  function sellBasket() {
    const value = basketValue();
    if (value <= 0) {
      say('Your basket is empty — harvest something ripe first!');
      return EVENT_ERROR;
    }
    state.coins += value;
    state.earned += value;
    state.basket = {};
    say(`Sold the harvest for ${value} coins! 🪙`);
    return EVENT_SELL;
  }

  function refillCan() {
    if (state.canWater >= WATER.canCapacity) return 0;
    state.canWater = WATER.canCapacity;
    say('Can refilled at the pond. 💧');
    return EVENT_WATER;
  }

  function festivalScore() {
    const total = state.coins + basketValue();
    let stars = 0;
    for (const t of STAR_THRESHOLDS) if (total >= t) stars += 1;
    return { total, stars };
  }

  function endDay() {
    let grown = 0;
    let withered = 0;
    for (const plot of plots) {
      if (!plot.crop || plot.withered) continue;
      if (plot.moisture > 0) {
        const before = plot.progress;
        plot.progress = clamp(plot.progress + dailyGrowth(plot.crop), 0, 1);
        if (plot.progress > before) grown += 1;
        plot.dryDays = 0;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= WATER.witherDryDays) {
          plot.withered = true;
          withered += 1;
        }
      }
      plot.moisture = clamp(plot.moisture - dailyDry(), 0, 100);
    }
    if (grown > 0) say(`☀️ ${grown} crop${grown > 1 ? 's' : ''} grew overnight.`);
    if (withered > 0) say(`🥀 ${withered} crop${withered > 1 ? 's' : ''} withered from thirst!`);
    state.day += 1;
    state.dayTime = 0;
    if (state.day > FESTIVAL_DAY) {
      state.festival = true;
      const score = festivalScore();
      state.festivalTotal = score.total;
      state.festivalStars = score.stars;
      return EVENT_FESTIVAL;
    }
    applyWeatherToMorning();
    return EVENT_DAY;
  }

  /**
   * Stage a garden for a screenshot: set the day, coins, seeds, basket and each
   * plot exactly, as a real game could look after honest play.
   */
  function stageGarden(plan) {
    reset();
    state.day = plan.day ?? 1;
    state.coins = plan.coins ?? 40;
    if (plan.seeds) state.seeds = { ...state.seeds, ...plan.seeds };
    if (plan.basket) state.basket = { ...plan.basket };
    if (plan.canWater !== undefined) state.canWater = plan.canWater;
    if (plan.tool) state.tool = plan.tool;
    if (plan.seed) state.seed = plan.seed;
    if (plan.weather) state.weather = [...plan.weather];
    (plan.plots ?? []).forEach((spec, i) => {
      if (i >= plots.length) return;
      plots[i] = {
        crop: spec.crop ?? null,
        progress: spec.progress ?? 0,
        moisture: spec.moisture ?? 60,
        dryDays: 0,
        withered: spec.withered ?? false,
      };
    });
    state.harvested = plan.harvested ?? 0;
    state.earned = plan.earned ?? 0;
    state.log = plan.log ?? [];
    state.dayTime = plan.dayTime ?? 0.4;
  }

  /** One fixed step: the day clock runs; at its end the day turns over. */
  function step(dt) {
    state.elapsed += dt;
    if (state.festival) return 0;
    state.dayTime += dt / DAY_LENGTH_SECONDS;
    if (state.dayTime >= 1) return endDay();
    return 0;
  }

  return {
    state,
    reset,
    step,
    season,
    weatherToday,
    marketMultiplier,
    plant,
    water,
    trowel,
    useTool,
    buySeed,
    sellBasket,
    refillCan,
    basketValue,
    festivalScore,
    endDay,
    stageGarden,
    dailyGrowth,
    say,
  };
}

export { CROP_ORDER, CROPS };
