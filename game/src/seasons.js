// seasons.js — calendar, seasons and weather.
// One job: what day it is, what season it is, what the sky does.

import { DAYS_PER_SEASON, SEASONS, TOTAL_DAYS, WEATHERS } from './config.js';
import { seasonIndexOfDay } from './state.js';

export function seasonOfDay(day) {
  return SEASONS[seasonIndexOfDay(day)];
}

export function seasonName(day) {
  return seasonOfDay(day).name;
}

// Days are grouped in season blocks for the calendar strip.
export function calendarCells(day) {
  const cells = [];
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    cells.push({
      day: d,
      season: seasonIndexOfDay(d),
      current: d === day,
      past: d < day,
    });
  }
  return cells;
}

// Weather is drawn once per day. Rain is rarer in summer, heatwaves only
// in summer; winter never gets a heatwave. Returns a WEATHERS entry.
export function rollWeather(day, rand) {
  const season = seasonIndexOfDay(day);
  const r = rand();
  if (season === 1) { // summer
    if (r < 0.45) return WEATHERS[0];
    if (r < 0.65) return WEATHERS[1];
    if (r < 0.85) return WEATHERS[2];
    return WEATHERS[3];
  }
  if (season === 3) { // winter
    if (r < 0.30) return WEATHERS[0];
    if (r < 0.70) return WEATHERS[1];
    return WEATHERS[2];
  }
  if (r < 0.35) return WEATHERS[0];
  if (r < 0.65) return WEATHERS[1];
  return WEATHERS[2];
}

export function weatherById(id) {
  return WEATHERS.find((w) => w.id === id) ?? WEATHERS[0];
}

// Season length left, for the "3 days of Summer left" line.
export function daysLeftInSeason(day) {
  return DAYS_PER_SEASON - ((day - 1) % DAYS_PER_SEASON);
}
