// The screenshot scenes behind ?shot=cover|plant|harvest|festival. Each one
// stages the real world to a garden an honest game could reach — beds with
// crops at several stages of growth, the watering can in the gardener's hand,
// a seed and harvest inventory, and the season calendar — then hands the
// frame back. The same seed always gives the same frame.

import { plotCentre } from './world.js';
import { SCREEN_FESTIVAL, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Set `world` to the named scene and return what the frame needs: the screen
 * to draw, the gardener's spot, and which plot (if any) is being watered.
 * Any unknown name is the title scene.
 */
export function stageShot(name, world) {
  const garden = (x, y, face = 1) => ({ x, y, face, moving: false });
  if (name === 'plant') {
    world.stageGarden({
      day: 2, coins: 34, canWater: 100, tool: 'seeds', seed: 'strawberry',
      seeds: { lettuce: 3, carrot: 4, strawberry: 2, tomato: 0, corn: 0, sunflower: 2, pumpkin: 0, cabbage: 0 },
      basket: {},
      plots: [
        { crop: 'lettuce', progress: 0.55, moisture: 80 },
        { crop: 'lettuce', progress: 0.3, moisture: 75 },
        { crop: 'carrot', progress: 0.2, moisture: 70 },
        { crop: null, moisture: 45 },
        { crop: 'strawberry', progress: 0.05, moisture: 85 },
        { crop: null, moisture: 40 },
        { crop: 'carrot', progress: 0.45, moisture: 60 },
        { crop: null, moisture: 40 },
        { crop: null, moisture: 35 },
        { crop: null, moisture: 40 },
        { crop: null, moisture: 35 },
        { crop: null, moisture: 40 },
      ],
      log: ['Planted Strawberry 🍓', 'Water the beds every day!'],
      dayTime: 0.3,
    });
    const c = plotCentre(5);
    return { screen: SCREEN_PLAY, gardener: garden(c.x + 105, c.y + 44, -1), wateringPlot: null, best: { stars: 0, total: 0 } };
  }

  if (name === 'harvest') {
    world.stageGarden({
      day: 13, coins: 214, canWater: 66, tool: 'trowel', seed: 'tomato',
      seeds: { lettuce: 1, carrot: 2, strawberry: 0, tomato: 3, corn: 2, sunflower: 1, pumpkin: 4, cabbage: 0 },
      basket: { tomato: 4, corn: 2, sunflower: 3 },
      harvested: 17, earned: 168,
      plots: [
        { crop: 'tomato', progress: 1, moisture: 55 },
        { crop: 'tomato', progress: 1, moisture: 50 },
        { crop: 'corn', progress: 1, moisture: 60 },
        { crop: 'sunflower', progress: 1, moisture: 45 },
        { crop: 'tomato', progress: 0.8, moisture: 70 },
        { crop: 'corn', progress: 0.65, moisture: 65 },
        { crop: 'sunflower', progress: 0.9, moisture: 40 },
        { crop: 'corn', progress: 0.4, moisture: 75 },
        { crop: 'tomato', progress: 0.5, moisture: 80 },
        { crop: 'sunflower', progress: 0.25, moisture: 70 },
        { crop: 'corn', progress: 0.15, moisture: 65 },
        { crop: null, moisture: 40 },
      ],
      log: ['Harvested a Tomato! 🍅 (+1 to basket)', 'Summer sun — everything is ripe!'],
      dayTime: 0.55,
    });
    const c = plotCentre(4);
    return { screen: SCREEN_PLAY, gardener: garden(c.x + 100, c.y + 44, -1), wateringPlot: null, best: { stars: 2, total: 268 } };
  }

  if (name === 'festival') {
    world.stageGarden({
      day: 28, coins: 320, canWater: 40, tool: 'can', seed: 'cabbage',
      seeds: { lettuce: 0, carrot: 1, strawberry: 0, tomato: 0, corn: 0, sunflower: 0, pumpkin: 2, cabbage: 3 },
      basket: { tomato: 4, corn: 2 },
      harvested: 31, earned: 342,
      plots: [
        { crop: 'cabbage', progress: 0.7, moisture: 50 },
        { crop: 'cabbage', progress: 0.4, moisture: 55 },
        { crop: null, moisture: 30 },
        { crop: null, moisture: 30 },
        { crop: 'pumpkin', progress: 0.9, moisture: 45 },
        { crop: null, moisture: 30 },
        { crop: null, moisture: 30 },
        { crop: null, moisture: 30 },
        { crop: null, moisture: 30 },
        { crop: null, moisture: 30 },
        { crop: null, moisture: 30 },
        { crop: null, moisture: 30 },
      ],
      log: ['The Harvest Festival is here!'],
      dayTime: 0.8,
    });
    world.endDay();
    return { screen: SCREEN_FESTIVAL, gardener: garden(640, 360), wateringPlot: null, best: { stars: 3, total: 412 } };
  }

  // Cover: day 6 of spring, the garden at its liveliest — every growth stage
  // on show, the can in hand mid-watering, full shelves.
  world.stageGarden({
    day: 6, coins: 86, canWater: 66, tool: 'can', seed: 'lettuce',
    seeds: { lettuce: 2, carrot: 3, strawberry: 2, tomato: 4, corn: 2, sunflower: 3, pumpkin: 0, cabbage: 0 },
    basket: { lettuce: 3, carrot: 2 },
    harvested: 5, earned: 42,
    plots: [
      { crop: 'lettuce', progress: 1, moisture: 55 },
      { crop: 'lettuce', progress: 0.75, moisture: 70 },
      { crop: 'carrot', progress: 0.5, moisture: 65 },
      { crop: 'strawberry', progress: 0.35, moisture: 80 },
      { crop: 'carrot', progress: 0.9, moisture: 60 },
      { crop: 'lettuce', progress: 0.25, moisture: 75 },
      { crop: 'strawberry', progress: 0.6, moisture: 70 },
      { crop: 'carrot', progress: 0.15, moisture: 85 },
      { crop: 'lettuce', progress: 0.05, moisture: 90 },
      { crop: 'strawberry', progress: 0.85, moisture: 55 },
      { crop: 'carrot', progress: 0.65, moisture: 60 },
      { crop: null, moisture: 40 },
    ],
    log: ['Planted Strawberry 🍓', 'Water the beds every day!'],
    dayTime: 0.4,
  });
  const c = plotCentre(5);
  return { screen: SCREEN_PLAY, gardener: garden(c.x - 108, c.y + 44, 1), wateringPlot: 5, best: { stars: 0, total: 0 } };
}

export { SCREEN_TITLE };
