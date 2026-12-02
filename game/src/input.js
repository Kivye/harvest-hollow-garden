// input.js — mouse and keyboard, translated into game actions.
// One job: read the pointer and keys. Hit-testing lives in render.js;
// what an action does lives in main.js.

import { plotAt, seedSlotAt, toolAt, topButtonAt, shopBuyAt, titleButtonAt, overButtonAt } from './render.js';
import { CROPS } from './config.js';

export function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

// handlers: { onPlot, onSeed, onTool, onButton, onShopBuy, onStart, onRestart,
//   onEndDay, onToggleMute, onToggleHelp, onToggleShop, onCycleSeed }
export function attachInput(canvas, getState, handlers) {
  let hover = { x: -1, y: -1 };

  canvas.addEventListener('pointermove', (event) => {
    hover = canvasPos(canvas, event);
  });
  canvas.addEventListener('pointerleave', () => {
    hover = { x: -1, y: -1 };
  });

  canvas.addEventListener('pointerdown', (event) => {
    const pos = canvasPos(canvas, event);
    const state = getState();
    if (state.screen === 'title') {
      const b = titleButtonAt(pos.x, pos.y);
      if (b === 'start') handlers.onStart();
      return;
    }
    if (state.screen === 'over') {
      const b = overButtonAt(pos.x, pos.y);
      if (b === 'restart') handlers.onRestart();
      return;
    }
    if (state.screen === 'shop') {
      const buy = shopBuyAt(state, pos.x, pos.y);
      if (buy) {
        handlers.onShopBuy(buy);
        return;
      }
      const b = topButtonAt(state, pos.x, pos.y);
      if (b === 'shop') handlers.onToggleShop();
      return;
    }
    // play screen
    const top = topButtonAt(state, pos.x, pos.y);
    if (top) {
      handlers.onButton(top);
      return;
    }
    const tool = toolAt(pos.x, pos.y);
    if (tool) {
      handlers.onTool(tool);
      return;
    }
    const seed = seedSlotAt(state, pos.x, pos.y);
    if (seed) {
      handlers.onSeed(seed);
      return;
    }
    const plot = plotAt(pos.x, pos.y);
    if (plot >= 0) {
      handlers.onPlot(plot);
    }
  });

  window.addEventListener('keydown', (event) => {
    const state = getState();
    if (event.key === 'm' || event.key === 'M') {
      handlers.onToggleMute();
      return;
    }
    if (state.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      handlers.onStart();
      return;
    }
    if (state.screen === 'over' && (event.key === 'Enter' || event.key === ' ')) {
      handlers.onRestart();
      return;
    }
    if (event.key === 'Escape') {
      if (state.screen === 'shop') handlers.onToggleShop();
      else if (state.screen === 'help') handlers.onToggleHelp();
      return;
    }
    if (state.screen !== 'play') return;
    if (event.key >= '1' && event.key <= '4') {
      const tools = ['seed', 'water', 'harvest', 'fertilizer'];
      handlers.onTool(tools[Number(event.key) - 1]);
      return;
    }
    if (event.key === 'q' || event.key === 'Q') {
      handlers.onCycleSeed(-1);
      return;
    }
    if (event.key === 'e' || event.key === 'E') {
      handlers.onCycleSeed(1);
      return;
    }
    if (event.key === 's' || event.key === 'S') {
      handlers.onToggleShop();
      return;
    }
    if (event.key === 'h' || event.key === 'H') {
      handlers.onToggleHelp();
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      handlers.onEndDay();
    }
  });

  return {
    hoverPos() {
      return hover;
    },
  };
}

export function cycleSeedId(currentId, dir) {
  const idx = CROPS.findIndex((c) => c.id === currentId);
  const next = (idx + dir + CROPS.length) % CROPS.length;
  return CROPS[next].id;
}
