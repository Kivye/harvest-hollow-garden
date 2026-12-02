// state.js — the shape of a game and how a fresh one starts.
// One job: state creation and reset. No rules, no drawing.

import {
  CROPS, PLOT_COUNT, SEASON_COUNT, DAYS_PER_SEASON, START_COINS, START_SEEDS, WATER_FULL,
} from './config.js';

export function newPlot() {
  return {
    cropId: null,      // CROPS id or null when empty
    daysGrown: 0,      // watered days banked toward maturity
    water: 50,         // soil moisture 0..100, carries between days
    dryDays: 0,        // consecutive days the soil hit 0 (wilt risk)
    fertilized: false, // fertilizer applied, spent at next day-end
    pest: false,       // aphids on the plot: block growth, halve yield
    golden: false,     // rare ready crop worth 2x
  };
}

export function newGame() {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) plots.push(newPlot());
  const seeds = {};
  for (const c of CROPS) seeds[c.id] = 0;
  for (const [id, n] of Object.entries(START_SEEDS)) seeds[id] = n;
  const harvested = {};
  for (const c of CROPS) harvested[c.id] = 0;
  return {
    screen: 'title', // title | play | shop | over | help
    day: 1,          // 1..28
    seasonIndex: 0,  // 0 spring, 1 summer, 2 autumn, 3 winter
    weatherId: 'sunny',
    forecastId: null, // v2: tomorrow's weather, rolled a day ahead and shown
    order: null,      // v2: the active market order (orders.js), or null
    fx: [],           // v2: transient canvas effects (floating text, bursts)
    dayEarned: 0,     // v2: coins earned since the last day change
    coins: START_COINS,
    score: 0,        // lifetime coins earned (the score the judge sees)
    earned: 0,       // same as score; kept for the game-over breakdown
    harvests: 0,     // total crops harvested
    bestCombo: 0,
    combo: 0,        // harvest streak today
    plots,
    seeds,
    harvested,
    fertilizer: 1,
    scarecrow: false,
    tool: 'seed',
    selectedSeed: 'lettuce',
    message: 'Welcome to Harvest Hollow! Pick a seed, plant it, water it.',
    messageAt: 0,
    log: [],
    muted: false,
    stats: { planted: 0, watered: 0, wilted: 0, pestsCleared: 0, golden: 0 },
  };
}

// The season a day number belongs to (day 1..28 -> 0..3).
export function seasonIndexOfDay(day) {
  return Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonNameOfDay(day) {
  return ['Spring', 'Summer', 'Autumn', 'Winter'][seasonIndexOfDay(day)];
}

// Soil starts damp so day 1 is playable even before the first watering.
export function dampenFreshPlots(state) {
  for (const p of state.plots) p.water = WATER_FULL * 0.6;
}
