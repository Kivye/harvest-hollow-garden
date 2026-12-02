// crops.js — planting, growing, wilting and harvesting.
// One job: the plant lifecycle. No drawing, no input.

import {
  CROP_BY_ID, COMBO_MAX, GOLDEN_CHANCE, SEASON_BONUS, STAGE_COUNT,
  WATER_GROW_MIN,
} from './config.js';
import { seasonIndexOfDay } from './state.js';

export function cropOf(plot) {
  return plot.cropId ? CROP_BY_ID[plot.cropId] : null;
}

// Days a crop needs to mature. Out-of-season crops take 2 days longer:
// the real choice is what to plant now vs what the season rewards.
export function daysToMature(crop, day) {
  const inSeason = SEASONS_INDEX[crop.season] === seasonIndexOfDay(day);
  return crop.growDays + (inSeason ? 0 : 2);
}

const SEASONS_INDEX = { spring: 0, summer: 1, autumn: 2, winter: 3 };

export function isInSeason(crop, day) {
  return SEASONS_INDEX[crop.season] === seasonIndexOfDay(day);
}

// Display stage 0..4 from banked growth days.
export function stageOf(plot, day) {
  const crop = cropOf(plot);
  if (!crop) return -1;
  const need = daysToMature(crop, day);
  const frac = Math.min(1, plot.daysGrown / need);
  return Math.min(STAGE_COUNT - 1, Math.floor(frac * STAGE_COUNT));
}

export function isReady(plot, day) {
  const crop = cropOf(plot);
  return !!crop && plot.daysGrown >= daysToMature(crop, day);
}

// Plant the selected seed on an empty plot. Returns a message or null.
export function plant(state, plotIndex, cropId) {
  const plot = state.plots[plotIndex];
  if (!plot) return null;
  if (plot.cropId) return 'That bed is already planted.';
  if ((state.seeds[cropId] ?? 0) <= 0) return 'No seeds of that kind left — buy more in the Shop.';
  const crop = CROP_BY_ID[cropId];
  state.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.daysGrown = 0;
  plot.fertilized = false;
  plot.pest = false;
  plot.golden = false;
  plot.dryDays = 0;
  state.stats.planted += 1;
  return `Planted ${crop.name}. Water it tonight so it grows.`;
}

export function water(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return null;
  plot.water = 100;
  state.stats.watered += 1;
  if (plot.cropId) return `Watered the ${CROP_BY_ID[plot.cropId].name}.`;
  return 'Watered the soil. Ready for seeds.';
}

export function fertilize(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return null;
  if (!plot.cropId) return 'Fertilizer only helps a growing crop.';
  if (plot.fertilized) return 'Already fertilized — it works tonight.';
  if (state.fertilizer <= 0) return 'No fertilizer left — buy a bag in the Shop.';
  state.fertilizer -= 1;
  plot.fertilized = true;
  return `Fertilizer on the ${CROP_BY_ID[plot.cropId].name}: +1 growth tonight.`;
}

// Harvest a ready crop. Returns { coins, text } or null when not ready.
export function harvest(state, plotIndex, day, rand) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.cropId) return null;
  if (!isReady(plot, day)) return null;
  const crop = CROP_BY_ID[plot.cropId];
  const wasGolden = plot.golden;
  let value = crop.value * crop.yield;
  if (isInSeason(crop, day)) value = Math.round(value * SEASON_BONUS);
  if (plot.pest) value = Math.max(1, Math.round(value / 2));
  if (wasGolden) value *= 2;
  state.combo = Math.min(COMBO_MAX, state.combo + 1);
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  const paid = value * state.combo;
  state.coins += paid;
  state.score += paid;
  state.earned += paid;
  state.dayEarned += paid;
  state.harvests += 1;
  // v2: market-order progress. Delivering the ordered crop fills the order;
  // main.js pays the bonus and rolls the next one.
  let orderCompleted = false;
  if (state.order && state.order.cropId === crop.id && day <= state.order.deadline) {
    state.order.done = Math.min(state.order.count, state.order.done + crop.yield);
    orderCompleted = state.order.done >= state.order.count;
  }
  state.harvested[crop.id] = (state.harvested[crop.id] ?? 0) + crop.yield;
  if (wasGolden) state.stats.golden += 1;
  const goldenText = wasGolden ? ' GOLDEN! ' : '';
  const pestText = plot.pest ? ' (pests nibbled it — half value)' : '';
  const text = `${goldenText}Harvested ${crop.yield}× ${crop.name} for ${paid} coins (combo ×${state.combo}).${pestText}`;
  plot.cropId = null;
  plot.daysGrown = 0;
  plot.fertilized = false;
  plot.pest = false;
  plot.golden = false;
  plot.water = Math.max(20, plot.water - 20);
  return { coins: paid, text, golden: wasGolden, orderCompleted };
}

// One night passes for a single plot. Water and soil carry between days:
// moisture is spent, growth banks only when the soil stayed wet.
export function overnight(plot, day, weather, rand) {
  if (weather.rain > 0) plot.water = 100;
  else plot.water = Math.max(0, plot.water - weather.dry);
  if (!plot.cropId) {
    plot.dryDays = 0;
    return;
  }
  if (plot.water <= 0) {
    plot.dryDays += 1;
    if (plot.dryDays >= 2) {
      // Wilt: the crop dies and the bed frees up.
      plot.cropId = null;
      plot.daysGrown = 0;
      plot.fertilized = false;
      plot.pest = false;
      plot.golden = false;
      plot.dryDays = 0;
      plot.wilted = true;
    }
    return;
  }
  plot.dryDays = 0;
  if (plot.water >= WATER_GROW_MIN && !plot.pest) {
    plot.daysGrown += 1;
    if (plot.fertilized) {
      plot.daysGrown += 1;
      plot.fertilized = false;
    }
  }
  if (isReady(plot, day) && !plot.golden && rand() < GOLDEN_CHANCE) plot.golden = true;
}
