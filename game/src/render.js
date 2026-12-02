// render.js — everything the player sees, drawn on one canvas.
// One job: drawing + hit-testing (geometry lives here so clicks match pixels).

import {
  CANVAS_W, CANVAS_H, CROPS, CROP_BY_ID, PLOT_COLS, PLOT_ROWS, SEASONS,
  TOOLS, TOTAL_DAYS, WEATHERS,
} from './config.js';
import { calendarCells } from './seasons.js';
import { cropOf, stageOf, isReady, daysToMature } from './crops.js';
import { shopStock } from './shop.js';

// ---- geometry (shared by drawing and hit-testing) ----
export const PLOT_X0 = 24;
export const PLOT_Y0 = 112;
export const PLOT_W = 208;
export const PLOT_H = 164;
export const PLOT_GAP = 12;
export const PANEL_X = 908;
export const PANEL_W = 348;
export const TOP_BTN = {
  shop: { x: 908, y: 10, w: 84, h: 36 },
  endday: { x: 1000, y: 10, w: 104, h: 36 },
  help: { x: 1112, y: 10, w: 56, h: 36 },
  sound: { x: 1176, y: 10, w: 56, h: 36 },
};
const TOOL_X0 = 24;
const TOOL_Y0 = 660;
const TOOL_W = 118;
const TOOL_H = 64;
const SEED_CELL_W = 164;
const SEED_CELL_H = 58;

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function plotAt(x, y) {
  for (let row = 0; row < PLOT_ROWS; row++) {
    for (let col = 0; col < PLOT_COLS; col++) {
      const px = PLOT_X0 + col * (PLOT_W + PLOT_GAP);
      const py = PLOT_Y0 + row * (PLOT_H + PLOT_GAP);
      if (x >= px && x <= px + PLOT_W && y >= py && y <= py + PLOT_H) {
        return row * PLOT_COLS + col;
      }
    }
  }
  return -1;
}

export function seedSlotAt(state, x, y) {
  for (let i = 0; i < CROPS.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = PANEL_X + 8 + col * (SEED_CELL_W + 8);
    const sy = 140 + row * (SEED_CELL_H + 4);
    if (x >= sx && x <= sx + SEED_CELL_W && y >= sy && y <= sy + SEED_CELL_H) {
      return CROPS[i].id;
    }
  }
  return null;
}

export function toolAt(x, y) {
  for (let i = 0; i < TOOLS.length; i++) {
    const r = { x: TOOL_X0 + i * (TOOL_W + 8), y: TOOL_Y0, w: TOOL_W, h: TOOL_H };
    if (inRect(x, y, r)) return TOOLS[i].id;
  }
  return null;
}

export function topButtonAt(state, x, y) {
  if (inRect(x, y, TOP_BTN.shop)) return 'shop';
  if (inRect(x, y, TOP_BTN.endday)) return 'endday';
  if (inRect(x, y, TOP_BTN.help)) return 'help';
  if (inRect(x, y, TOP_BTN.sound)) return 'sound';
  return null;
}

export function titleButtonAt(x, y) {
  return inRect(x, y, { x: 490, y: 520, w: 300, h: 64 }) ? 'start' : null;
}

export function overButtonAt(x, y) {
  return inRect(x, y, { x: 490, y: 560, w: 300, h: 64 }) ? 'restart' : null;
}

export function shopBuyAt(state, x, y) {
  const stock = shopStock(state.day);
  for (let i = 0; i < stock.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const bx = 280 + col * 260;
    const by = 210 + row * 108;
    if (inRect(x, y, { x: bx + 150, y: by + 62, w: 80, h: 30 })) {
      return { kind: 'seed', id: stock[i].id };
    }
  }
  // Fertilizer and scarecrow buttons sit under the seed grid.
  if (inRect(x, y, { x: 300, y: 596, w: 180, h: 36 })) return { kind: 'item', id: 'fertilizer' };
  if (inRect(x, y, { x: 520, y: 596, w: 180, h: 36 })) return { kind: 'item', id: 'scarecrow' };
  return null;
}

// ---- palette ----
const INK = '#2d2a26';
const PAPER = '#f7f3e8';
const SOIL_DRY = '#8a5a33';
const SOIL_WET = '#5d3a1e';
const GRASS = '#79b264';
const GRASS_DARK = '#5d9c4e';

// v2: the world itself changes with the season (v1 drew the same flat
// backdrop all year). Surround strip + grass per season index.
const SEASON_WORLD = [
  { surround: '#a5d6a7', grass: '#79b264' }, // spring — the v1 look
  { surround: '#c5e1a5', grass: '#8bc34a' }, // summer — brighter, warmer
  { surround: '#e8cfa3', grass: '#c99a4a' }, // autumn — dry gold
  { surround: '#e3edf2', grass: '#b9cdd6' }, // winter — pale frost
];

// Deterministic 0..1 hash so ambient particles need no state.
function hash01(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

// v2: seasonal weather made visible — petals, pollen, leaves or snow
// drifting over the garden (clipped to the garden, or full-screen on title).
function drawSeasonParticles(ctx, seasonIndex, now, full) {
  const kinds = [
    { n: 22, color: 'rgba(244,167,185,0.85)', r: 4, fall: 26, sway: 14 },
    { n: 16, color: 'rgba(255,235,150,0.9)', r: 2.5, fall: -9, sway: 8 },
    { n: 22, color: 'rgba(216,120,40,0.85)', r: 4, fall: 34, sway: 22 },
    { n: 34, color: 'rgba(255,255,255,0.95)', r: 3, fall: 20, sway: 10 },
  ];
  const k = kinds[seasonIndex];
  ctx.save();
  if (!full) {
    ctx.beginPath();
    ctx.rect(0, 56, 900, 596);
    ctx.clip();
  }
  const areaW = full ? CANVAS_W : 900;
  for (let i = 0; i < k.n; i++) {
    const bx = hash01(i * 3 + seasonIndex * 11) * areaW;
    const speed = k.fall * (0.6 + hash01(i * 7) * 0.8);
    let y = (hash01(i * 5 + seasonIndex * 2) * CANVAS_H + (now / 1000) * speed) % CANVAS_H;
    if (y < 0) y += CANVAS_H;
    const x = bx + Math.sin(now / 900 + i * 1.7) * k.sway;
    ctx.fillStyle = k.color;
    ctx.beginPath();
    if (seasonIndex === 0 || seasonIndex === 2) ctx.ellipse(x, y, k.r, k.r * 0.6, i, 0, Math.PI * 2);
    else ctx.arc(x, y, k.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- tiny glyphs (drawn, never emoji: headless fonts may lack emoji) ----
function drawSun(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3));
    ctx.lineTo(x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8));
    ctx.stroke();
  }
}

function drawCloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 9 * s, 0, Math.PI * 2);
  ctx.arc(x + 10 * s, y - 4 * s, 11 * s, 0, Math.PI * 2);
  ctx.arc(x + 22 * s, y, 9 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 9 * s, y, 31 * s, 8 * s);
}

function drawRain(ctx, x, y) {
  drawCloud(ctx, x, y, 0.8, '#9aa5b1');
  ctx.strokeStyle = '#4a90d9';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 9, y + 12);
    ctx.lineTo(x + i * 9 - 3, y + 20);
    ctx.stroke();
  }
}

function drawWeatherGlyph(ctx, weatherId, x, y) {
  if (weatherId === 'sunny') drawSun(ctx, x, y, 9, '#f2b705');
  else if (weatherId === 'cloudy') drawCloud(ctx, x, y, 0.9, '#b0bec5');
  else if (weatherId === 'rain') drawRain(ctx, x, y);
  else drawSun(ctx, x, y, 9, '#e65100');
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f2b705';
  ctx.strokeStyle = '#a67c00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#a67c00';
  ctx.font = `bold ${Math.round(r)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', x, y + 1);
}

// ---- plants: one recognisable drawing per crop shape, per stage ----
function drawPlant(ctx, crop, stage, cx, baseY, size, golden, now) {
  const s = size / 100;
  ctx.save();
  ctx.translate(cx, baseY);
  // v2: a living garden sways a little (real-time renders only; the staged
  // panel glyphs pass now=0 and stay still).
  if (now > 0 && stage >= 2) ctx.rotate(Math.sin(now / 800 + cx * 0.013) * 0.035);
  if (stage === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = crop.fruit;
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(dx * s, -4 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -14 * s);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(-8 * s, -14 * s, 8 * s, 4 * s, -0.5, 0, Math.PI * 2);
    ctx.ellipse(8 * s, -14 * s, 8 * s, 4 * s, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  // Stages 2..4: stem, leaves, then fruit.
  const height = stage === 2 ? 34 : stage === 3 ? 52 : 66;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  if (crop.shape === 'vine') {
    ctx.quadraticCurveTo(10 * s, -height * 0.5 * s, -6 * s, -height * s);
  } else {
    ctx.lineTo(0, -height * s);
  }
  ctx.stroke();
  ctx.fillStyle = crop.leaf;
  const leafY = -height * 0.55 * s;
  ctx.beginPath();
  ctx.ellipse(-12 * s, leafY, 13 * s, 6 * s, -0.6, 0, Math.PI * 2);
  ctx.ellipse(12 * s, leafY - 4 * s, 13 * s, 6 * s, 0.6, 0, Math.PI * 2);
  ctx.fill();
  if (crop.shape === 'leafy' || crop.shape === 'round') {
    // A bushy head of leaves.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-14, -height * 0.75, 14], [14, -height * 0.75, 14], [0, -height * 0.9, 16]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (crop.shape === 'stalk') {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(-16 * s, -height * 0.4 * s, 18 * s, 6 * s, -0.7, 0, Math.PI * 2);
    ctx.ellipse(16 * s, -height * 0.6 * s, 18 * s, 6 * s, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 3) {
    // Fruit / flower / root, per shape.
    ctx.fillStyle = crop.fruit;
    if (crop.shape === 'flower') {
      const fy = -height * s;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 14 * s, fy + Math.sin(a) * 14 * s, 8 * s, 5 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6d4c41';
      ctx.beginPath();
      ctx.arc(0, fy, 10 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.shape === 'round') {
      ctx.beginPath();
      ctx.arc(0, -14 * s, (stage === 4 ? 26 : 16) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7a4a12';
      ctx.lineWidth = 2 * s;
      for (const dx of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.moveTo(dx * s, -38 * s);
        ctx.quadraticCurveTo(dx * s + 4, -14 * s, dx * s, 8 * s);
        ctx.stroke();
      }
    } else if (crop.shape === 'root') {
      // A root crop: only its coloured crown peeks out of the soil.
      ctx.beginPath();
      ctx.ellipse(0, -2 * s, (stage === 4 ? 13 : 9) * s, 6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // berry / vine / stalk fruit: a cluster of round fruit.
      const spots = crop.shape === 'stalk'
        ? [[0, -height * 0.5, 9]]
        : [[-12, -height * 0.6, 7], [12, -height * 0.65, 7], [0, -height * 0.8, 8]];
      for (const [dx, dy, r] of spots) {
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, (stage === 4 ? r + 2 : r) * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (golden && stage === 4) {
    // Golden sparkle ring: the rare 2x crop.
    const pulse = 0.5 + 0.5 * Math.sin(now / 300);
    ctx.strokeStyle = `rgba(242, 183, 5, ${0.5 + 0.5 * pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -height * 0.5 * s, 34 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f2b705';
    ctx.font = `bold ${Math.round(16 * s)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('★', 0, -height * s - 14 * s);
  }
  ctx.restore();
}

// ---- the gardener, watering can in hand ----
function drawGardener(ctx, tool, now) {
  const x = 640;
  const y = 786;
  ctx.save();
  // Body: green apron over a shirt.
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(x - 26, y - 78, 52, 50);
  ctx.fillStyle = '#558b2f';
  ctx.fillRect(x - 26, y - 62, 52, 34);
  // Head + straw hat.
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(x, y - 96, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.ellipse(x, y - 108, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 16, y - 128, 32, 20);
  // Eyes + smile.
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x - 7, y - 98, 2, 0, Math.PI * 2);
  ctx.arc(x + 7, y - 98, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - 90, 7, 0.2, Math.PI - 0.2);
  ctx.stroke();
  // Arm + watering can, tilted when it is the active tool.
  const tilt = tool === 'water' ? -0.5 : -0.15;
  ctx.save();
  ctx.translate(x + 30, y - 58);
  ctx.rotate(tilt);
  ctx.fillStyle = '#78909c';
  ctx.fillRect(-6, -12, 34, 24);
  ctx.fillRect(28, -8, 22, 6);
  ctx.fillStyle = '#546e7a';
  ctx.fillRect(-12, -16, 8, 32);
  ctx.restore();
  if (tool === 'water') {
    // Droplets falling from the spout.
    const dropY = ((now / 240) % 3) * 8;
    ctx.fillStyle = '#4a90d9';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x + 62 + i * 4, y - 40 + dropY + i * 10, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---- panels ----
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawButton(ctx, r, label, active, disabled) {
  ctx.fillStyle = disabled ? '#cfd8dc' : active ? '#2e7d32' : '#ffffff';
  ctx.strokeStyle = '#2d2a26';
  ctx.lineWidth = 1.5;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = disabled ? '#78909c' : active ? '#ffffff' : INK;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#3e7a34';
  ctx.fillRect(0, 0, CANVAS_W, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  drawSun(ctx, 40, 28, 10, '#f2b705');
  ctx.fillText('Harvest Hollow', 58, 29);
  // Coins and score, then the live combo right after the score.
  drawCoin(ctx, 296, 28, 11);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`${state.coins}`, 314, 29);
  ctx.fillStyle = '#ffe082';
  ctx.fillText(`Score ${state.score}`, 400, 29);
  if (state.combo > 1) {
    ctx.fillStyle = '#ffca28';
    ctx.fillText(`×${state.combo}`, 520, 29);
  }
  // Day / season / weather.
  const season = SEASONS[state.seasonIndex];
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Day ${state.day}/${TOTAL_DAYS} · ${season.name}`, 570, 29);
  drawWeatherGlyph(ctx, state.weatherId, 772, 28);
  ctx.font = '16px system-ui, sans-serif';
  const weatherName = { sunny: 'Sunny', cloudy: 'Cloudy', rain: 'Rain', heatwave: 'Heatwave' }[state.weatherId];
  ctx.fillText(weatherName, 812, 29);
  drawButton(ctx, TOP_BTN.shop, 'Shop (S)', state.screen === 'shop', false);
  drawButton(ctx, TOP_BTN.endday, 'End Day', false, state.screen !== 'play');
  drawButton(ctx, TOP_BTN.help, 'Help', state.screen === 'help', false);
  drawButton(ctx, TOP_BTN.sound, state.muted ? 'Muted' : 'Sound', false, false);
}

function drawCalendar(ctx, state) {
  const cells = calendarCells(state.day);
  const x0 = 24;
  const y0 = 64;
  const cw = (CANVAS_W - 48) / TOTAL_DAYS;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const cell of cells) {
    const x = x0 + (cell.day - 1) * cw;
    const season = SEASONS[cell.season];
    ctx.fillStyle = cell.past ? '#d7ccc8' : season.light;
    ctx.fillRect(x + 1, y0, cw - 2, 30);
    if (cell.current) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 1, y0, cw - 2, 30);
    }
    ctx.fillStyle = cell.current ? INK : '#5d4037';
    ctx.fillText(String(cell.day), x + cw / 2, y0 + 15);
  }
  ctx.fillStyle = '#5d4037';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Season calendar — today is outlined. Each season lasts 7 days; crops love their own season.', 24, 102);
  ctx.textAlign = 'right';
  const left = 7 - ((state.day - 1) % 7);
  // v2: tomorrow's forecast, rolled a day ahead — watering can be planned.
  const forecast = state.forecastId ? WEATHERS.find((w) => w.id === state.forecastId) : null;
  ctx.fillText(
    `${left} day${left === 1 ? '' : 's'} of ${SEASONS[state.seasonIndex].name} left${forecast ? ` · tomorrow: ${forecast.name}` : ''}`,
    CANVAS_W - 24, 102,
  );
  ctx.textAlign = 'left';
}

function drawPlot(ctx, state, index, now) {
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  const x = PLOT_X0 + col * (PLOT_W + PLOT_GAP);
  const y = PLOT_Y0 + row * (PLOT_H + PLOT_GAP);
  const plot = state.plots[index];
  const crop = cropOf(plot);
  // Soil: darker when wet.
  const wet = plot.water / 100;
  ctx.fillStyle = wet > 0.6 ? SOIL_WET : wet > 0.25 ? '#7a4a26' : SOIL_DRY;
  roundRect(ctx, x, y, PLOT_W, PLOT_H, 10);
  ctx.fill();
  ctx.strokeStyle = '#4e342e';
  ctx.lineWidth = 2;
  ctx.stroke();
  // v2: winter lays a rim of snow along the top of every bed.
  if (state.seasonIndex === 3) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 3);
    ctx.lineTo(x + PLOT_W - 10, y + 3);
    ctx.stroke();
  }
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 10, y + (PLOT_H / 4) * i);
    ctx.lineTo(x + PLOT_W - 10, y + (PLOT_H / 4) * i);
    ctx.stroke();
  }
  // Moisture bar.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x + 10, y + PLOT_H - 16, PLOT_W - 20, 7);
  ctx.fillStyle = plot.water >= 30 ? '#4a90d9' : '#e65100';
  ctx.fillRect(x + 10, y + PLOT_H - 16, (PLOT_W - 20) * wet, 7);
  ctx.fillStyle = '#ffffff';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`water ${Math.round(plot.water)}%`, x + 12, y + PLOT_H - 20);
  if (crop) {
    const stage = stageOf(plot, state.day);
    drawPlant(ctx, crop, stage, x + PLOT_W / 2, y + PLOT_H - 34, 100, plot.golden, now);
    // Name + stage label.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const ready = isReady(plot, state.day);
    ctx.fillText(
      ready ? `${crop.name} — READY!` : crop.name,
      x + PLOT_W / 2,
      y + 18,
    );
    if (!ready) {
      // v2: growth pips — filled = watered days banked, hollow = days left
      // until harvest. v1 showed nothing between planting and READY.
      const need = daysToMature(crop, state.day);
      const totalW = need * 11 - 3;
      const px0 = x + PLOT_W / 2 - totalW / 2;
      for (let i = 0; i < need; i++) {
        ctx.beginPath();
        ctx.arc(px0 + i * 11 + 4, y + 32, 4, 0, Math.PI * 2);
        ctx.fillStyle = i < plot.daysGrown ? '#a8d88a' : 'rgba(255,255,255,0.3)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    if (ready) {
      const pulse = 0.6 + 0.4 * Math.sin(now / 250);
      ctx.strokeStyle = `rgba(255, 202, 40, ${pulse})`;
      ctx.lineWidth = 3;
      roundRect(ctx, x + 2, y + 2, PLOT_W - 4, PLOT_H - 4, 10);
      ctx.stroke();
    }
    if (plot.fertilized) {
      ctx.fillStyle = '#ffca28';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('✦ fed', x + PLOT_W - 10, y + 18);
      ctx.textAlign = 'center';
    }
    if (plot.pest) {
      // Aphids: dark dots + a warning bubble.
      ctx.fillStyle = '#212121';
      for (const [dx, dy] of [[-30, -70], [-18, -62], [-38, -58]]) {
        ctx.beginPath();
        ctx.arc(x + PLOT_W / 2 + dx, y + PLOT_H - 34 + dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.arc(x + PLOT_W - 22, y + 24, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText('!', x + PLOT_W - 22, y + 29);
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed — plant a seed', x + PLOT_W / 2, y + PLOT_H / 2);
  }
  // Bed number.
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`bed ${index + 1}`, x + PLOT_W - 8, y + PLOT_H - 20);
  ctx.textAlign = 'left';
}

function drawSeedPanel(ctx, state, now) {
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2d2a26';
  ctx.lineWidth = 1.5;
  roundRect(ctx, PANEL_X, PLOT_Y0, PANEL_W, 516, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Seed Pouch — click to pick', PANEL_X + 12, PLOT_Y0 + 22);
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = PANEL_X + 8 + col * (SEED_CELL_W + 8);
    const sy = 140 + row * (SEED_CELL_H + 4);
    const owned = state.seeds[crop.id] ?? 0;
    const selected = state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#e8f5e9' : owned > 0 ? '#fafafa' : '#eeeeee';
    ctx.strokeStyle = selected ? '#2e7d32' : '#bdbdbd';
    ctx.lineWidth = selected ? 2.5 : 1;
    roundRect(ctx, sx, sy, SEED_CELL_W, SEED_CELL_H, 8);
    ctx.fill();
    ctx.stroke();
    // Mini plant glyph.
    drawPlant(ctx, crop, 3, sx + 24, sy + 46, 46, false, 0);
    ctx.fillStyle = owned > 0 ? INK : '#9e9e9e';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, sx + 44, sy + 20);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#5d4037';
    ctx.fillText(`${crop.growDays}d · ${crop.value}c · ${crop.season}`, sx + 44, sy + 37);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = owned > 0 ? '#2e7d32' : '#b71c1c';
    ctx.textAlign = 'right';
    ctx.fillText(`×${owned}`, sx + SEED_CELL_W - 10, sy + 22);
    ctx.textAlign = 'left';
  }
  // v2: the Market Order card sits between the pouch and the basket.
  drawOrderCard(ctx, state);
  // Harvest basket (compressed: the header carries the totals line v1
  // printed separately at the panel's foot).
  const hy = 578;
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Harvest Basket — ${state.harvests} harvested · best combo ×${state.bestCombo}`, PANEL_X + 12, hy);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#5d4037';
  const got = CROPS.filter((c) => (state.harvested[c.id] ?? 0) > 0);
  if (got.length === 0) {
    ctx.fillText('Nothing harvested yet.', PANEL_X + 12, hy + 20);
  } else {
    const shown = got.slice(0, 4);
    shown.forEach((c, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const label = i === 3 && got.length > 4
        ? `+${got.length - 3} more kinds`
        : `${c.name} ×${state.harvested[c.id]}`;
      ctx.fillText(label, PANEL_X + 12 + col * 170, hy + 20 + row * 17);
    });
  }
  // v2: until the first seed is planted, the pouch pulses — the first
  // action a new player must take is the one thing that glows.
  if (state.stats.planted === 0 && state.screen === 'play') {
    const pulse = 0.45 + 0.35 * Math.sin(now / 350);
    ctx.strokeStyle = `rgba(46, 125, 50, ${pulse})`;
    ctx.lineWidth = 3;
    roundRect(ctx, PANEL_X - 2, PLOT_Y0 - 2, PANEL_W + 4, 520, 12);
    ctx.stroke();
  }
}

// v2: the active market order, its bonus and its progress pips.
function drawOrderCard(ctx, state) {
  const x = PANEL_X + 8;
  const y = 518;
  const w = PANEL_W - 16;
  const h = 50;
  ctx.fillStyle = '#fff8e1';
  ctx.strokeStyle = '#a67c00';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const order = state.order;
  if (!order) {
    ctx.fillStyle = INK;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('MARKET ORDER', x + 10, y + 20);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#5d4037';
    ctx.fillText('No open order right now.', x + 10, y + 38);
    return;
  }
  const crop = CROP_BY_ID[order.cropId];
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('MARKET ORDER', x + 10, y + 19);
  ctx.fillStyle = '#a67c00';
  ctx.textAlign = 'right';
  ctx.fillText(`bonus +${order.bonus}c`, x + w - 10, y + 19);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Harvest ${order.count}× ${crop.name} by Day ${order.deadline}`, x + 10, y + 38);
  const px0 = x + w - 10 - order.count * 13;
  for (let i = 0; i < order.count; i++) {
    ctx.beginPath();
    ctx.arc(px0 + i * 13 + 5, y + 34, 5, 0, Math.PI * 2);
    ctx.fillStyle = i < order.done ? '#2e7d32' : 'rgba(0,0,0,0.12)';
    ctx.fill();
  }
}

function drawToolBelt(ctx, state) {
  for (let i = 0; i < TOOLS.length; i++) {
    const tool = TOOLS[i];
    const r = { x: TOOL_X0 + i * (TOOL_W + 8), y: TOOL_Y0, w: TOOL_W, h: TOOL_H };
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#2e7d32' : '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = active ? 2.5 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#ffffff' : INK;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tool.name, r.x + r.w / 2, r.y + 24);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = active ? '#dcedc8' : '#5d4037';
    ctx.fillText(`key ${tool.key}`, r.x + r.w / 2, r.y + 44);
    if (tool.id === 'fertilizer') {
      ctx.fillText(`bags: ${state.fertilizer}`, r.x + r.w / 2, r.y + 58);
    }
  }
  ctx.fillStyle = '#5d4037';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const tool = TOOLS.find((t) => t.id === state.tool);
  ctx.fillText(tool.hint, TOOL_X0, TOOL_Y0 + 84);
  const crop = CROP_BY_ID[state.selectedSeed];
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`Selected seed: ${crop.name} (${crop.season}, ${crop.growDays} days, ${crop.value} coins) — Q/E to change`, TOOL_X0, TOOL_Y0 + 104);
}

function drawMessage(ctx, state) {
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2d2a26';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 780, 660, 476, 64, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  wrapText(ctx, state.message, 794, 684, 448, 18);
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(30, 30, 20, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRect(ctx, 240, 100, 800, 600, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Garden Shop', 270, 140);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#5d4037';
  ctx.fillText('Seeds for this season and the next. Your coins: ' + state.coins, 270, 164);
  const stock = shopStock(state.day);
  for (let i = 0; i < stock.length; i++) {
    const crop = stock[i];
    const col = i % 3;
    const row = Math.floor(i / 3);
    const bx = 280 + col * 260;
    const by = 210 + row * 108;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#bdbdbd';
    ctx.lineWidth = 1.5;
    roundRect(ctx, bx, by, 240, 96, 8);
    ctx.fill();
    ctx.stroke();
    drawPlant(ctx, crop, 4, bx + 30, by + 78, 60, false, 0);
    ctx.fillStyle = INK;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, bx + 56, by + 28);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#5d4037';
    ctx.fillText(`${crop.season} · ${crop.growDays} days · ${crop.value}c each`, bx + 56, by + 48);
    ctx.fillText(`Owned: ${state.seeds[crop.id] ?? 0}`, bx + 56, by + 66);
    const afford = state.coins >= crop.seedCost;
    drawButton(ctx, { x: bx + 150, y: by + 62, w: 80, h: 30 }, `Buy ${crop.seedCost}c`, false, !afford);
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('Tools & Upgrades', 270, 580);
  drawButton(ctx, { x: 300, y: 596, w: 180, h: 36 }, `Fertilizer ${10}c (×${state.fertilizer})`, false, state.coins < 10);
  drawButton(ctx, { x: 520, y: 596, w: 180, h: 36 }, state.scarecrow ? 'Scarecrow ✓' : 'Scarecrow 40c', false, state.scarecrow || state.coins < 40);
  ctx.fillStyle = '#5d4037';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Press S, Esc or the Shop button to close.', 270, 668);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(30, 30, 20, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRect(ctx, 340, 130, 600, 540, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('How to play', 370, 175);
  const lines = [
    '1. Pick a seed in the Seed Pouch, then click an empty bed to plant it.',
    '2. Water every bed with the Watering Can (key 2). Wet soil grows crops.',
    '3. End the Day (Space) — crops grow overnight if their soil stayed wet.',
    '4. Harvest ready crops with the Glove (key 3). Streaks build a combo ×5.',
    '5. Crops love their own season: +25% coins, faster growth. Off-season',
    '   crops take 2 extra days — choose what to plant now vs next season.',
    '6. Rain waters everything for free. Heatwaves dry the soil fast.',
    '7. Aphids block growth and halve value — click them with the Glove.',
    '8. Buy seeds, fertilizer and a scarecrow in the Shop (key S).',
    '9. The year lasts 28 days (4 seasons × 7). Best score wins!',
    '10. Fill the Market Order in the side panel for bonus coins.',
    '11. Tomorrow\'s forecast sits under the calendar — if rain is',
    '    coming, save the watering for the beds that need it most.',
    '',
    'Keys: 1-4 tools · Q/E change seed · Space end day · M mute · H help',
  ];
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#3e2723';
  lines.forEach((line, i) => ctx.fillText(line, 370, 210 + i * 26));
  ctx.fillStyle = '#5d4037';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Press H or Esc to close.', 370, 640);
}

function drawTitle(ctx, now) {
  ctx.fillStyle = '#8bc34a';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Rolling hills.
  ctx.fillStyle = GRASS_DARK;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.quadraticCurveTo(320, 480, 640, 560);
  ctx.quadraticCurveTo(960, 640, 1280, 540);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  drawSun(ctx, 1120, 110, 46, '#ffeb3b');
  // A row of demo plants.
  const demo = ['lettuce', 'tomato', 'sunflower', 'pumpkin', 'carrot', 'strawberry'];
  demo.forEach((id, i) => {
    drawPlant(ctx, CROP_BY_ID[id], 4, 180 + i * 180, 700, 120, false, now);
  });
  // v2: spring petals drift over the title too — the world is alive
  // before the first click.
  drawSeasonParticles(ctx, 0, now, true);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Harvest Hollow', CANVAS_W / 2, 210);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#fff8e1';
  ctx.fillText('A 4-season garden game — 12 crops, market orders, weather & a shop', CANVAS_W / 2, 260);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Plant · Water · Harvest — fill the market orders across 28 days.', CANVAS_W / 2, 300);
  ctx.fillText('Mouse + keyboard (1-4 tools, Q/E seeds, Space ends the day).', CANVAS_W / 2, 332);
  const pulse = 0.75 + 0.25 * Math.sin(now / 400);
  ctx.globalAlpha = pulse;
  drawButton(ctx, { x: 490, y: 520, w: 300, h: 64 }, 'Start Gardening', true, false);
  ctx.globalAlpha = 1;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Original art, sounds and music — drawn and synthesized for this game.', CANVAS_W / 2, 775);
  ctx.textAlign = 'left';
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(30, 30, 20, 0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRect(ctx, 340, 90, 600, 560, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('The Year Is Over!', CANVAS_W / 2, 160);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#2e7d32';
  ctx.fillText(`Final Score: ${state.score}`, CANVAS_W / 2, 220);
  const rows = [
    ['Coins earned', String(state.earned)],
    ['Crops harvested', String(state.harvests)],
    ['Seeds planted', String(state.stats.planted)],
    ['Beds watered', String(state.stats.watered)],
    ['Best combo', `×${state.bestCombo}`],
    ['Golden crops', String(state.stats.golden)],
    ['Crops wilted', String(state.stats.wilted)],
    ['Aphids shooed', String(state.stats.pestsCleared)],
  ];
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = INK;
  rows.forEach(([label, value], i) => {
    const y = 270 + i * 36;
    ctx.textAlign = 'left';
    ctx.fillText(label, 420, y);
    ctx.textAlign = 'right';
    ctx.fillText(value, 860, y);
  });
  drawButton(ctx, { x: 490, y: 560, w: 300, h: 64 }, 'Play Again', true, false);
  ctx.textAlign = 'left';
}

// v2: transient effects — floating reward text rises and fades over the
// bed that earned it; sparkles burst on every harvest (bigger for golden).
function drawFx(ctx, state, now) {
  if (!state.fx || state.fx.length === 0) return;
  state.fx = state.fx.filter((f) => now - f.born < 1000);
  for (const f of state.fx) {
    const age = (now - f.born) / 1000;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age);
    if (f.kind === 'float') {
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      const y = f.y - age * 46;
      ctx.strokeText(f.text, f.x, y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, y);
    } else {
      const n = f.big ? 12 : 8;
      const rad = 6 + age * (f.big ? 46 : 30);
      ctx.fillStyle = f.big ? '#f2b705' : '#a8d88a';
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.arc(f.x + Math.cos(a) * rad, f.y + Math.sin(a) * rad * 0.7, f.big ? 3.4 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

// ---- main entry: draw the whole game ----
export function render(ctx, state, hover, now) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (state.screen === 'title') {
    drawTitle(ctx, now);
    return;
  }
  // Garden backdrop — v2: tinted by the season being played.
  const world = SEASON_WORLD[state.seasonIndex];
  ctx.fillStyle = world.surround;
  ctx.fillRect(0, 56, CANVAS_W, CANVAS_H - 56);
  ctx.fillStyle = world.grass;
  ctx.fillRect(0, 104, CANVAS_W, 540);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  for (let i = 0; i < state.plots.length; i++) drawPlot(ctx, state, i, now);
  drawSeedPanel(ctx, state, now);
  drawToolBelt(ctx, state);
  drawGardener(ctx, state.tool, now);
  drawMessage(ctx, state);
  drawSeasonParticles(ctx, state.seasonIndex, now, false);
  drawFx(ctx, state, now);
  // Watering-can cursor when the can is the active tool.
  if (state.tool === 'water' && hover.x >= 0 && state.screen === 'play') {
    ctx.save();
    ctx.translate(hover.x + 14, hover.y - 10);
    ctx.fillStyle = '#78909c';
    ctx.fillRect(-6, -10, 30, 20);
    ctx.fillRect(24, -6, 18, 5);
    ctx.fillStyle = '#546e7a';
    ctx.fillRect(-11, -13, 7, 26);
    ctx.restore();
  }
  if (state.screen === 'shop') drawShop(ctx, state);
  else if (state.screen === 'help') drawHelp(ctx);
  else if (state.screen === 'over') drawGameOver(ctx, state);
}
