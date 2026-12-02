// orders.js — market orders: the goal loop v1 did not have.
// One job: roll an order, track its deadline. Progress is counted in
// crops.js at harvest time; the bonus is paid in main.js.

import { CROPS } from './config.js';
import { seasonIndexOfDay } from './state.js';

const SEASON_IDS = ['spring', 'summer', 'autumn', 'winter'];

// An order always asks for a crop of the current or the next season — the
// same two seasons the shop stocks, so it is always plantable in time.
export function rollOrder(state, rand) {
  const sIdx = seasonIndexOfDay(state.day);
  const seasons = [SEASON_IDS[sIdx], SEASON_IDS[Math.min(3, sIdx + 1)]];
  const pool = CROPS.filter((c) => seasons.includes(c.season));
  const crop = pool[Math.floor(rand() * pool.length)];
  const count = 3 + Math.floor(rand() * 3); // 3..5 units
  // Enough slack to plant and grow the crop even off-season (+2 days).
  const window = crop.growDays + 5 + Math.floor(rand() * 3);
  const deadline = Math.min(28, state.day + window);
  const bonus = Math.round(count * crop.value * 0.6);
  return { cropId: crop.id, count, done: 0, deadline, bonus, issuedDay: state.day };
}

// True when the active order's deadline has passed unfulfilled.
export function orderExpired(state) {
  return !!state.order && state.order.done < state.order.count && state.day > state.order.deadline;
}
