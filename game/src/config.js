// Dewdrop Hollow — every tuning number, crop, season and colour in one place.
// The garden is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;
export const YEAR_DAYS = 28;
export const FESTIVAL_DAY = 28;

/** Coins at the festival (coins in hand + basket value) for each star. */
export const STAR_THRESHOLDS = [120, 250, 400];

/** A day lasts this long in real seconds before it ends on its own. */
export const DAY_LENGTH_SECONDS = 75;

export const CROPS = {
  lettuce: {
    id: 'lettuce', name: 'Lettuce', emoji: '🥬',
    seasons: ['Spring'], days: 2, seedPrice: 2, sellPrice: 6,
    leaf: '#7ed957', fruit: '#a8e063', soil: '#5b8c3e',
    blurb: 'Quick and leafy. Loves spring.',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', emoji: '🥕',
    seasons: ['Spring', 'Autumn'], days: 3, seedPrice: 3, sellPrice: 9,
    leaf: '#4caf50', fruit: '#ff8c42', soil: '#5b8c3e',
    blurb: 'Sweet roots, spring or autumn.',
  },
  strawberry: {
    id: 'strawberry', name: 'Strawberry', emoji: '🍓',
    seasons: ['Spring'], days: 4, seedPrice: 5, sellPrice: 16,
    leaf: '#2e9e4f', fruit: '#e63946', soil: '#5b8c3e',
    blurb: 'The spring prize. Worth the wait.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', emoji: '🍅',
    seasons: ['Summer'], days: 3, seedPrice: 4, sellPrice: 14,
    leaf: '#3d9b4f', fruit: '#e5383b', soil: '#6b4a2f',
    blurb: 'Summer sun, bottled red.',
  },
  corn: {
    id: 'corn', name: 'Corn', emoji: '🌽',
    seasons: ['Summer'], days: 4, seedPrice: 5, sellPrice: 18,
    leaf: '#57a773', fruit: '#ffd23f', soil: '#6b4a2f',
    blurb: 'Tall, golden, and thirsty.',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', emoji: '🌻',
    seasons: ['Summer'], days: 3, seedPrice: 3, sellPrice: 12,
    leaf: '#4e9b47', fruit: '#ffb703', soil: '#6b4a2f',
    blurb: 'Turns its face to the sun.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', emoji: '🎃',
    seasons: ['Autumn'], days: 5, seedPrice: 7, sellPrice: 26,
    leaf: '#3f7d3a', fruit: '#fb8500', soil: '#7a5230',
    blurb: 'The autumn giant. Five slow days.',
  },
  cabbage: {
    id: 'cabbage', name: 'Cabbage', emoji: '🥬',
    seasons: ['Autumn', 'Winter'], days: 4, seedPrice: 4, sellPrice: 15,
    leaf: '#6abf69', fruit: '#c8e6a0', soil: '#7a5230',
    blurb: 'Hardy enough for winter beds.',
  },
};

export const CROP_ORDER = [
  'lettuce', 'carrot', 'strawberry', 'tomato',
  'corn', 'sunflower', 'pumpkin', 'cabbage',
];

/** Grid of beds: 4 columns x 3 rows of plots. */
export const PLOTS = { cols: 4, rows: 3, x: 28, y: 88, w: 182, h: 148, gapX: 10, gapY: 12 };

/** Right-hand panel geometry (calendar, seed shop, harvest basket, goal). */
export const PANEL = { x: 812, w: 440, calendarY: 88, calendarH: 208, seedsY: 308, seedsH: 162, basketY: 482, basketH: 118, goalY: 612, goalH: 88 };

/** Bottom toolbar geometry. */
export const TOOLBAR = { y: 572, h: 128, x: 28, w: 758 };

export const GARDENER = { radius: 20, speed: 300 };

export const WATER = { canCapacity: 100, perWatering: 34, moisturePerWater: 60, dailyDry: 35, summerDry: 50, winterDry: 20, witherDryDays: 2 };

export const WEATHER = {
  sunny: { label: 'Sunny', icon: '☀️', weight: 46 },
  cloudy: { label: 'Cloudy', icon: '☁️', weight: 24 },
  rain: { label: 'Rain', icon: '🌧️', weight: 20 },
  bees: { label: 'Bees!', icon: '🐝', weight: 5 },
  market: { label: 'Market Day', icon: '🛍️', weight: 5 },
};

export const PALETTE = {
  backdrop: '#f3e9d2',
  grass: '#8fce6e',
  grassDark: '#79bd5c',
  soilDry: '#bd9468',
  soilWet: '#8a5f38',
  bedWood: '#b0824e',
  bedWoodDark: '#96683a',
  panel: '#fffaf0',
  panelEdge: '#d9c49a',
  text: '#3b2f23',
  muted: '#8a7a63',
  accent: '#e07840',
  gold: '#f2b705',
  water: '#4aa8dd',
  topbar: '#5d8a4a',
  topbarDark: '#476b38',
  title: '#fff8e7',
  danger: '#c0392b',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best festival result is kept between visits (this browser only). */
export const BEST_KEY = 'dewdrop-hollow.best';
