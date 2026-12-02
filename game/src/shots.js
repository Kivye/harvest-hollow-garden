// shots.js — deterministic staged states for the maker's screenshots.
// One job: put a fresh game into a photogenic state for ?shot=<name>.
// No randomness: the same query always renders the same picture.

import { newGame, seasonIndexOfDay } from './state.js';

function setPlot(state, index, cropId, daysGrown, water, extra = {}) {
  const plot = state.plots[index];
  plot.cropId = cropId;
  plot.daysGrown = daysGrown;
  plot.water = water;
  Object.assign(plot, extra);
}

function setSeeds(state, counts) {
  for (const [id, n] of Object.entries(counts)) state.seeds[id] = n;
}

function setHarvested(state, counts) {
  for (const [id, n] of Object.entries(counts)) state.harvested[id] = n;
}

// Cover: Summer day 12, beds at every stage, watering can in hand,
// seed pouch + harvest basket full, season calendar on screen.
export function shotCover() {
  const state = newGame();
  state.screen = 'play';
  state.day = 12;
  state.seasonIndex = seasonIndexOfDay(12);
  state.weatherId = 'sunny';
  state.coins = 248;
  state.score = 312;
  state.earned = 312;
  state.harvests = 9;
  state.combo = 3;
  state.bestCombo = 4;
  state.tool = 'water';
  state.selectedSeed = 'tomato';
  state.forecastId = 'sunny';
  state.order = { cropId: 'tomato', count: 4, done: 2, deadline: 14, bonus: 48, issuedDay: 10 };
  setPlot(state, 0, 'lettuce', 4, 85);
  setPlot(state, 1, 'tomato', 4, 90, { golden: true });
  setPlot(state, 2, 'corn', 3, 100, { fertilized: true });
  setPlot(state, 3, 'pumpkin', 5, 45, { pest: true });
  setPlot(state, 4, 'strawberry', 2, 70);
  setPlot(state, 5, 'sunflower', 2, 95);
  setPlot(state, 6, 'carrot', 0, 60);
  setPlot(state, 7, 'kale', 3, 55);
  setPlot(state, 8, 'pea', 4, 80);
  setPlot(state, 9, 'cabbage', 2, 35);
  setPlot(state, 10, 'frostberry', 1, 75);
  setPlot(state, 11, 'turnip', 5, 90);
  setSeeds(state, {
    lettuce: 2, tomato: 3, corn: 1, pumpkin: 2, strawberry: 1, sunflower: 4,
    carrot: 2, cabbage: 1, kale: 2, turnip: 1, frostberry: 1, pea: 2,
  });
  setHarvested(state, { tomato: 4, lettuce: 2, corn: 2 });
  state.message = 'Summer Day 12 — the golden tomato is ready! Harvest it before the heat dries the beds.';
  return state;
}

// Shop open on the first day of Summer, mid-game.
export function shotShop() {
  const state = newGame();
  state.screen = 'shop';
  state.day = 8;
  state.seasonIndex = seasonIndexOfDay(8);
  state.weatherId = 'cloudy';
  state.coins = 180;
  state.score = 96;
  state.earned = 96;
  state.harvests = 4;
  state.forecastId = 'rain';
  state.order = { cropId: 'sunflower', count: 3, done: 1, deadline: 13, bonus: 25, issuedDay: 8 };
  setPlot(state, 0, 'lettuce', 2, 80);
  setPlot(state, 1, 'tomato', 1, 90);
  setPlot(state, 4, 'sunflower', 3, 70);
  setPlot(state, 5, 'corn', 2, 60);
  setSeeds(state, { lettuce: 1, tomato: 2, sunflower: 1 });
  setHarvested(state, { lettuce: 4 });
  state.message = 'The shop stocks this season and the next — plan ahead for Autumn.';
  return state;
}

// Harvest rush: rainy Autumn day, five ready crops, combo x5, golden pumpkin.
export function shotHarvest() {
  const state = newGame();
  state.screen = 'play';
  state.day = 19;
  state.seasonIndex = seasonIndexOfDay(19);
  state.weatherId = 'rain';
  state.coins = 512;
  state.score = 640;
  state.earned = 640;
  state.harvests = 24;
  state.combo = 5;
  state.bestCombo = 5;
  state.tool = 'harvest';
  state.selectedSeed = 'pumpkin';
  state.forecastId = 'cloudy';
  state.order = { cropId: 'pumpkin', count: 4, done: 3, deadline: 21, bonus: 82, issuedDay: 17 };
  setPlot(state, 0, 'pumpkin', 6, 100, { golden: true });
  setPlot(state, 1, 'carrot', 3, 100);
  setPlot(state, 2, 'cabbage', 4, 100);
  setPlot(state, 3, 'pumpkin', 6, 90);
  setPlot(state, 4, 'tomato', 4, 85);
  setPlot(state, 5, 'corn', 5, 95);
  setPlot(state, 6, 'kale', 3, 80);
  setPlot(state, 7, 'turnip', 4, 100);
  setPlot(state, 8, 'lettuce', 2, 70);
  setPlot(state, 9, 'strawberry', 4, 60);
  setPlot(state, 10, 'sunflower', 3, 75);
  setPlot(state, 11, 'pea', 3, 65);
  setSeeds(state, { pumpkin: 3, carrot: 2, cabbage: 2, kale: 1 });
  setHarvested(state, { tomato: 6, corn: 4, carrot: 4, pumpkin: 2, lettuce: 4 });
  state.message = 'Rain watered everything for free — harvest the whole row for a ×5 combo!';
  return state;
}

// Game over: the full year played out, final score on screen.
export function shotEnd() {
  const state = newGame();
  state.screen = 'over';
  state.day = 28;
  state.seasonIndex = 3;
  state.weatherId = 'cloudy';
  state.coins = 486;
  state.score = 1240;
  state.earned = 1240;
  state.harvests = 46;
  state.bestCombo = 5;
  state.forecastId = null;
  state.order = null;
  state.stats = { planted: 52, watered: 88, wilted: 2, pestsCleared: 6, golden: 3 };
  // A few mature crops stay visible at the panel's edges.
  setPlot(state, 0, 'kale', 3, 80);
  setPlot(state, 4, 'turnip', 4, 85);
  setPlot(state, 8, 'frostberry', 5, 70);
  setPlot(state, 11, 'cabbage', 4, 75);
  setHarvested(state, { tomato: 10, corn: 6, pumpkin: 4, carrot: 8, lettuce: 6, strawberry: 4 });
  state.message = 'The year is over — what a garden!';
  return state;
}

export function applyShot(name) {
  if (name === 'cover') return shotCover();
  if (name === 'shop') return shotShop();
  if (name === 'harvest') return shotHarvest();
  if (name === 'end') return shotEnd();
  return null;
}
