// config.js — every tunable number of Harvest Hollow lives here.
// One job: constants. No logic, no drawing, no state.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// A year is 4 seasons x 7 days. The game ends after day 28.
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT;

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', light: '#e8f7d9', dark: '#4c8a2e', icon: '🌱' },
  { id: 'summer', name: 'Summer', color: '#f2b705', light: '#fdf3c4', dark: '#a67c00', icon: '☀️' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', light: '#fdebd9', dark: '#9c4a12', icon: '🍂' },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', light: '#e2eef7', dark: '#3d6f92', icon: '❄️' },
];

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', icon: '☀️', dry: 35, rain: 0 },
  { id: 'cloudy', name: 'Cloudy', icon: '⛅', dry: 20, rain: 0 },
  { id: 'rain', name: 'Rain', icon: '🌧️', dry: 0, rain: 100 },
  { id: 'heatwave', name: 'Heatwave', icon: '🔥', dry: 50, rain: 0 },
];

// 12 crops, 3 per season. growDays = watered days to mature in-season.
// value = coins on harvest. seedCost = shop price. yield = units per harvest.
export const CROPS = [
  // Spring
  { id: 'lettuce', name: 'Lettuce', season: 'spring', growDays: 2, value: 6, seedCost: 2, yield: 2, leaf: '#69b34c', fruit: '#a8d88a', shape: 'leafy' },
  { id: 'pea', name: 'Pea Shoot', season: 'spring', growDays: 3, value: 10, seedCost: 4, yield: 2, leaf: '#4e9b47', fruit: '#7ed957', shape: 'vine' },
  { id: 'strawberry', name: 'Strawberry', season: 'spring', growDays: 4, value: 18, seedCost: 8, yield: 2, leaf: '#3f9142', fruit: '#e63946', shape: 'berry' },
  // Summer
  { id: 'tomato', name: 'Tomato', season: 'summer', growDays: 4, value: 20, seedCost: 9, yield: 2, leaf: '#2f7d32', fruit: '#e53935', shape: 'vine' },
  { id: 'corn', name: 'Corn', season: 'summer', growDays: 5, value: 26, seedCost: 12, yield: 2, leaf: '#558b2f', fruit: '#fdd835', shape: 'stalk' },
  { id: 'sunflower', name: 'Sunflower', season: 'summer', growDays: 3, value: 14, seedCost: 6, yield: 1, leaf: '#33691e', fruit: '#ffca28', shape: 'flower' },
  // Autumn
  { id: 'pumpkin', name: 'Pumpkin', season: 'autumn', growDays: 6, value: 34, seedCost: 15, yield: 1, leaf: '#2e7d32', fruit: '#ef6c00', shape: 'round' },
  { id: 'carrot', name: 'Carrot', season: 'autumn', growDays: 3, value: 12, seedCost: 5, yield: 2, leaf: '#43a047', fruit: '#fb8c00', shape: 'root' },
  { id: 'cabbage', name: 'Cabbage', season: 'autumn', growDays: 4, value: 18, seedCost: 8, yield: 1, leaf: '#66bb6a', fruit: '#c5e1a5', shape: 'leafy' },
  // Winter
  { id: 'kale', name: 'Kale', season: 'winter', growDays: 3, value: 12, seedCost: 5, yield: 2, leaf: '#1b5e20', fruit: '#66bb6a', shape: 'leafy' },
  { id: 'turnip', name: 'Turnip', season: 'winter', growDays: 4, value: 16, seedCost: 7, yield: 2, leaf: '#7cb342', fruit: '#eceff1', shape: 'root' },
  { id: 'frostberry', name: 'Frostberry', season: 'winter', growDays: 5, value: 30, seedCost: 14, yield: 2, leaf: '#5c6bc0', fruit: '#b39ddb', shape: 'berry' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Garden: 4 columns x 3 rows = 12 plots.
export const PLOT_COLS = 4;
export const PLOT_ROWS = 3;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS;

// Growth stages shown on the plant: 0 seed, 1 sprout, 2 young, 3 growing, 4 ready.
export const STAGE_COUNT = 5;

export const START_COINS = 30;
// v2: every starting seed is a Spring crop — a new player's first plantings
// grow at full speed and the first harvest lands on day 3 (v1 handed out two
// off-season seeds that crawled at +2 days).
export const START_SEEDS = { lettuce: 3, pea: 2, strawberry: 1 };
export const WATER_FULL = 100;
export const WATER_GROW_MIN = 30; // a plot needs at least this much water to grow overnight
export const WATER_PER_CLICK = 60;
export const FERTILIZER_COST = 10;
export const SCARECROW_COST = 40;
export const GOLDEN_CHANCE = 0.05; // a ready crop may turn golden: 2x value
export const PEST_CHANCE_PER_DAY = 0.14;
export const COMBO_MAX = 5; // harvest streak multiplier cap
export const SEASON_BONUS = 1.25; // in-season harvest value multiplier

export const TOOLS = [
  { id: 'seed', name: 'Seeds', key: '1', hint: 'Click a plot to plant the selected seed' },
  { id: 'water', name: 'Watering Can', key: '2', hint: 'Click a plot to water it' },
  { id: 'harvest', name: 'Harvest Glove', key: '3', hint: 'Click a ready crop to harvest it' },
  { id: 'fertilizer', name: 'Fertilizer', key: '4', hint: 'Click a growing crop: +1 growth tonight' },
];

export const SHOP_ITEMS = [
  { kind: 'fertilizer', name: 'Fertilizer Bag', cost: FERTILIZER_COST, desc: '+1 growth tonight on one crop' },
  { kind: 'scarecrow', name: 'Scarecrow', cost: SCARECROW_COST, desc: 'No pests for the rest of the season' },
];
