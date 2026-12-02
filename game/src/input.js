// Sunpatch Garden — mouse and keyboard. Hit tests use the shared layout rects from config.js;
// actions themselves live in main.js so this file stays a pure input layer.

import {
  END_BTN,
  END_DAY_RECT,
  PLOT_COUNT,
  SEED_ROW_STEP,
  plotRect,
  pointInRect,
  seedBuyRect,
  seedRowRect,
  toolRect,
} from './config.js';
import { CROP_ORDER } from './world.js';

/** Map a DOM pointer position onto the 1280x720 logical canvas (letterboxed). */
export function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / 1280, rect.height / 720);
  const ox = (rect.width - 1280 * scale) / 2;
  const oy = (rect.height - 720 * scale) / 2;
  return {
    x: (clientX - rect.left - ox) / scale,
    y: (clientY - rect.top - oy) / scale,
  };
}

export function attachInput(canvas, app, actions) {
  const view = app.view;

  function updateHover(x, y) {
    const world = app.world;
    view.mouseX = x;
    view.mouseY = y;
    view.showCursor = view.screen === 'playing' && x >= 0 && y >= 0;
    view.hoverPlot = -1;
    view.hoverSeed = -1;
    view.hoverTool = -1;
    view.hoverEndDay = false;
    view.hoverRestart = false;
    if (view.screen !== 'playing') {
      view.cursorOk = true;
      return;
    }
    if (pointInRect(x, y, END_DAY_RECT)) {
      view.hoverEndDay = true;
      return;
    }
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      if (pointInRect(x, y, seedRowRect(i)) || pointInRect(x, y, seedBuyRect(i))) {
        view.hoverSeed = i;
        return;
      }
      if (pointInRect(x, y, toolRect(i))) {
        view.hoverTool = i;
        return;
      }
    }
    for (let i = 0; i < PLOT_COUNT; i += 1) {
      if (pointInRect(x, y, plotRect(i))) {
        view.hoverPlot = i;
        const plot = world.plots[i];
        view.cursorOk = (world.tool === 'plant' && plot.crop === null)
          || (world.tool === 'water' && plot.crop !== null && plot.water < 2)
          || (world.tool === 'harvest' && plot.crop !== null && plot.stage === 3);
        return;
      }
    }
    view.cursorOk = true;
  }

  function clearHover() {
    view.showCursor = false;
    view.hoverPlot = -1;
    view.hoverSeed = -1;
    view.hoverTool = -1;
    view.hoverEndDay = false;
    view.hoverRestart = false;
  }

  function click(x, y) {
    const world = app.world;
    if (view.screen === 'title') {
      actions.start();
      return;
    }
    if (view.screen === 'end') {
      if (pointInRect(x, y, END_BTN)) actions.restart();
      return;
    }
    if (pointInRect(x, y, END_DAY_RECT)) {
      actions.endDay();
      return;
    }
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      if (pointInRect(x, y, seedBuyRect(i))) {
        actions.buySeed(i);
        return;
      }
      if (pointInRect(x, y, seedRowRect(i))) {
        actions.selectSeed(i);
        return;
      }
      if (pointInRect(x, y, toolRect(i))) {
        actions.selectTool(i);
        return;
      }
    }
    for (let i = 0; i < PLOT_COUNT; i += 1) {
      if (pointInRect(x, y, plotRect(i))) {
        actions.useTool(i);
        return;
      }
    }
    void world;
  }

  canvas.addEventListener('pointermove', (ev) => {
    const p = toLogical(canvas, ev.clientX, ev.clientY);
    updateHover(p.x, p.y);
  });

  canvas.addEventListener('pointerleave', clearHover);

  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    const p = toLogical(canvas, ev.clientX, ev.clientY);
    updateHover(p.x, p.y);
    click(p.x, p.y);
  });

  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  window.addEventListener('keydown', (ev) => {
    const key = ev.key;
    const lower = key.toLowerCase();
    if (key === ' ' || key === 'Spacebar') {
      ev.preventDefault();
      if (view.screen === 'playing') actions.endDay();
      return;
    }
    if (key === 'Enter') {
      ev.preventDefault();
      if (view.screen === 'title') actions.start();
      else if (view.screen === 'end') actions.restart();
      return;
    }
    if (lower === 'r') {
      if (view.screen === 'end') actions.restart();
      return;
    }
    if (view.screen !== 'playing') return;

    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      if (key === String(i + 1)) {
        ev.preventDefault();
        if (ev.shiftKey) actions.buySeed(i);
        else actions.selectSeed(i);
        return;
      }
    }
    const toolIndex = { q: 0, w: 1, e: 2 }[lower];
    if (toolIndex !== undefined) {
      ev.preventDefault();
      actions.selectTool(toolIndex);
    }
  });
}
