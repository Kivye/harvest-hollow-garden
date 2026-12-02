// pests.js — aphids that move in overnight and how the gardener clears them.
// One job: pest pressure. No drawing, no input.

import { PEST_CHANCE_PER_DAY } from './config.js';

// Each night, one random growing plot may catch aphids — unless the
// scarecrow stands guard for the season. Returns the plot index hit, or -1.
export function overnightPests(state, rand) {
  if (state.scarecrow) return -1;
  if (rand() >= PEST_CHANCE_PER_DAY) return -1;
  const candidates = [];
  state.plots.forEach((p, i) => {
    if (p.cropId && !p.pest) candidates.push(i);
  });
  if (candidates.length === 0) return -1;
  const hit = candidates[Math.floor(rand() * candidates.length)];
  state.plots[hit].pest = true;
  return hit;
}

// Clicking a pest plot with the harvest glove shoos the aphids away.
export function clearPest(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.pest) return null;
  plot.pest = false;
  state.stats.pestsCleared += 1;
  return 'Shooed the aphids away. The crop can grow again.';
}
