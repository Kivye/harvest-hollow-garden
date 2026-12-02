// main.js — the game loop and the wiring between input, rules and drawing.
// One job: run the game. Rules live in crops/pests/shop/seasons; drawing in render.

import { CANVAS_W, CANVAS_H, TOTAL_DAYS, WEATHERS } from './config.js';
import { newGame, seasonIndexOfDay } from './state.js';
import { rollWeather, weatherById } from './seasons.js';
import { plant, water, fertilize, harvest, overnight, isReady } from './crops.js';
import { overnightPests, clearPest } from './pests.js';
import { buySeed, buyShopItem } from './shop.js';
import { render } from './render.js';
import { attachInput, cycleSeedId } from './input.js';
import { applyShot } from './shots.js';
import {
  sfxPlant, sfxWater, sfxHarvest, sfxCoin, sfxError, sfxDay, sfxPest,
  startMusic, stopMusic, setMuted,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let state = newGame();
let musicStarted = false;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  const staged = applyShot(shotName);
  if (staged) state = staged;
} else {
  state.weatherId = rollWeather(1, Math.random).id;
}

function say(text) {
  state.message = text;
  if (statusEl) statusEl.textContent = text;
}

function playSfx(fn) {
  if (!state.muted) fn();
}

// ---- day advance: one night passes over every bed ----
export function endDay() {
  if (state.screen !== 'play') return;
  const weather = weatherById(state.weatherId);
  let wiltedNow = 0;
  for (const plot of state.plots) {
    overnight(plot, state.day, weather, Math.random);
    if (plot.wilted) {
      wiltedNow += 1;
      plot.wilted = false;
    }
  }
  state.stats.wilted += wiltedNow;
  const pestHit = overnightPests(state, Math.random);
  state.combo = 0;
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.screen = 'over';
    state.day = TOTAL_DAYS;
    stopMusic();
    say(`The year is over! Final score ${state.score} — ${state.harvests} crops harvested.`);
    return;
  }
  state.seasonIndex = seasonIndexOfDay(state.day);
  state.weatherId = rollWeather(state.day, Math.random).id;
  const nextWeather = weatherById(state.weatherId);
  playSfx(sfxDay);
  let text = `Day ${state.day} — ${nextWeather.name}. `;
  if (nextWeather.id === 'rain') text += 'Rain watered every bed for free!';
  else if (nextWeather.id === 'heatwave') text += 'Heatwave! Water everything or the soil dries out.';
  else text += 'A new day in the garden.';
  if (wiltedNow > 0) text += ` ${wiltedNow} crop${wiltedNow === 1 ? '' : 's'} wilted from dry soil.`;
  if (pestHit >= 0) {
    text += ` Aphids on bed ${pestHit + 1}!`;
    playSfx(sfxPest);
  }
  say(text);
}

function onPlot(index) {
  const plot = state.plots[index];
  if (!plot) return;
  let text = null;
  if (state.tool === 'seed') {
    text = plant(state, index, state.selectedSeed);
    if (text && text.startsWith('Planted')) playSfx(sfxPlant);
    else if (text) playSfx(sfxError);
  } else if (state.tool === 'water') {
    text = water(state, index);
    playSfx(sfxWater);
  } else if (state.tool === 'harvest') {
    if (plot.pest) {
      text = clearPest(state, index);
      playSfx(sfxPest);
    } else if (plot.cropId && isReady(plot, state.day)) {
      const result = harvest(state, index, state.day, Math.random);
      if (result) {
        text = result.text;
        playSfx(sfxHarvest);
        playSfx(sfxCoin);
      }
    } else if (plot.cropId) {
      text = 'Not ready yet — it still needs a few watered days.';
      playSfx(sfxError);
    } else {
      text = 'Nothing to harvest on an empty bed.';
      playSfx(sfxError);
    }
  } else if (state.tool === 'fertilizer') {
    text = fertilize(state, index);
    if (text && text.startsWith('Fertilizer')) playSfx(sfxPlant);
    else if (text) playSfx(sfxError);
  }
  if (text) say(text);
}

function onSeed(cropId) {
  state.selectedSeed = cropId;
  state.tool = 'seed';
  say(`Selected ${cropId} seeds. Click an empty bed to plant.`);
}

function onTool(toolId) {
  state.tool = toolId;
  const names = { seed: 'Seeds', water: 'Watering Can', harvest: 'Harvest Glove', fertilizer: 'Fertilizer' };
  say(`${names[toolId]} in hand.`);
}

function onButton(name) {
  if (name === 'shop') {
    state.screen = state.screen === 'shop' ? 'play' : 'shop';
  } else if (name === 'endday') {
    endDay();
  } else if (name === 'help') {
    state.screen = state.screen === 'help' ? 'play' : 'help';
  } else if (name === 'sound') {
    state.muted = !state.muted;
    setMuted(state.muted);
    say(state.muted ? 'Sound off.' : 'Sound on.');
  }
}

function onShopBuy(buy) {
  let text = null;
  if (buy.kind === 'seed') text = buySeed(state, buy.id);
  else text = buyShopItem(state, buy.id);
  if (text) {
    say(text);
    if (text.startsWith('Bought')) playSfx(sfxCoin);
    else playSfx(sfxError);
  }
}

function onStart() {
  state.screen = 'play';
  if (!musicStarted) {
    startMusic();
    musicStarted = true;
  }
  say('Day 1 — plant your first seeds, then water them!');
}

function onRestart() {
  state = newGame();
  state.screen = 'play';
  state.weatherId = rollWeather(1, Math.random).id;
  if (!musicStarted) {
    startMusic();
    musicStarted = true;
  }
  say('A new year! Day 1 — plant your first seeds, then water them!');
}

const input = attachInput(canvas, () => state, {
  onPlot,
  onSeed,
  onTool,
  onButton,
  onShopBuy,
  onStart,
  onRestart,
  onEndDay: endDay,
  onToggleMute: () => onButton('sound'),
  onToggleHelp: () => onButton('help'),
  onToggleShop: () => onButton('shop'),
  onCycleSeed: (dir) => onSeed(cycleSeedId(state.selectedSeed, dir)),
});

// ---- the loop ----
function frame(now) {
  render(ctx, state, input.hoverPos(), now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: the automated play-test drives the game through this.
window.__garden = {
  get state() {
    return state;
  },
  endDay,
  onPlot,
  onSeed,
  onTool,
  onButton,
  onShopBuy,
  onStart,
  onRestart,
  weatherList: WEATHERS,
};

if (shotName) window.__shotReady = true;
