// shop.js — buying seeds, fertilizer and the scarecrow.
// One job: the shop's money rules. No drawing, no input.

import { CROPS, CROP_BY_ID, SHOP_ITEMS } from './config.js';

// The shop only stocks seeds for the current season plus the next one:
// planning ahead is part of the game.
export function shopStock(day) {
  const season = Math.min(3, Math.floor((day - 1) / 7));
  const next = Math.min(3, season + 1);
  const seasons = ['spring', 'summer', 'autumn', 'winter'];
  return CROPS.filter((c) => c.season === seasons[season] || c.season === seasons[next]);
}

export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return null;
  if (state.coins < crop.seedCost) return `Need ${crop.seedCost} coins for ${crop.name} seeds.`;
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  return `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`;
}

export function buyShopItem(state, kind) {
  const item = SHOP_ITEMS.find((i) => i.kind === kind);
  if (!item) return null;
  if (kind === 'scarecrow' && state.scarecrow) return 'The scarecrow already stands guard.';
  if (state.coins < item.cost) return `Need ${item.cost} coins for ${item.name}.`;
  state.coins -= item.cost;
  if (kind === 'fertilizer') {
    state.fertilizer += 1;
    return 'Bought a Fertilizer Bag (+1 growth tonight on one crop).';
  }
  state.scarecrow = true;
  return 'Scarecrow placed! No pests for the rest of this season.';
}
