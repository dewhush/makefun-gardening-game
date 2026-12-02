// Sunpatch Garden — boot, game loop and the one place input, rules and drawing meet.

import { COLORS, SEASON_DAYS, TOOLS, VIEW_H, VIEW_W, plotRect, seedRowRect } from './config.js';
import { attachInput } from './input.js';
import { readSeed } from './random.js';
import { createView, render, setToast, spawnPop } from './render.js';
import { applyShot } from './shots.js';
import { RuleError, createWorld, isMature, springBonusPercent } from './world.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

function sizeCanvas() {
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  canvas.width = Math.round(VIEW_W * dpr);
  canvas.height = Math.round(VIEW_H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

sizeCanvas();

const params = new URLSearchParams(window.location.search);
const seed = readSeed(window.location.search);
const shot = params.get('shot');
const frozen = shot === 'play' || shot === 'end' || shot === 'start';

const app = {
  seed,
  world: createWorld(seed),
  view: createView(seed),
  elapsed: 0,
};

function plotCenter(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function refuse(err) {
  setToast(app.view, err instanceof RuleError ? err.message : 'That cannot happen right now');
}

/** One action wrapper: every RuleError becomes a toast, every success a pop. */
function attempt(fn) {
  try {
    return fn();
  } catch (err) {
    refuse(err);
    return null;
  }
}

const actions = {
  start() {
    if (shot) return; // screenshot states are frozen
    app.view.screen = 'playing';
    setToast(app.view, 'Pick a seed (1/2/3), then plant a plot');
    app.world.lastMessage = 'Pick a seed (1/2/3), then plant a plot';
  },

  restart() {
    if (shot) return;
    app.world = createWorld(seed);
    app.view.screen = 'playing';
    app.view.pops.length = 0;
    app.view.particles.length = 0;
    setToast(app.view, 'A fresh Spring, day 1');
  },

  selectSeed(i) {
    const id = ['radish', 'tomato', 'pumpkin'][i];
    if (!id) return;
    app.world.selectedSeed = id;
    app.world.tool = 'plant';
    const r = seedRowRect(i);
    spawnPop(app.view, r.x + r.w / 2, r.y - 6, 'selected', COLORS.inkSoft, 'buy');
  },

  selectTool(i) {
    const tool = TOOLS[i];
    if (!tool) return;
    app.world.tool = tool.id;
  },

  buySeed(i) {
    const id = ['radish', 'tomato', 'pumpkin'][i];
    if (!id) return;
    const result = attempt(() => app.world.buySeed(id));
    if (!result) return;
    const r = seedRowRect(i);
    spawnPop(app.view, r.x + 246, r.y + 18, '+1 seed', COLORS.gold, 'buy');
    setToast(app.view, app.world.lastMessage);
  },

  useTool(index) {
    const world = app.world;
    const plot = world.plots[index];
    if (!plot) return;
    const { x, y } = plotCenter(index);
    if (world.tool === 'plant') {
      const result = attempt(() => world.plant(index, world.selectedSeed));
      if (result) spawnPop(app.view, x, y - 18, 'planted', '#63b04a', 'plant');
    } else if (world.tool === 'water') {
      const result = attempt(() => world.water(index));
      if (result) spawnPop(app.view, x, y - 24, 'watered', COLORS.water, 'water');
    } else {
      const value = world.plotValue(index);
      const result = attempt(() => world.harvest(index));
      if (result) spawnPop(app.view, x, y - 20, `+${value}c`, COLORS.gold, 'harvest');
    }
    if (app.view.screen === 'playing') {
      const done = app.view.pops[app.view.pops.length - 1];
      if (done && app.view.time - done.born < 0.001) setToast(app.view, world.lastMessage);
    }
  },

  endDay() {
    const result = attempt(() => {
      if (app.world.gameOver) return null;
      return app.world.endDay();
    });
    if (!result) return;
    setToast(app.view, app.world.lastMessage);
    if (result.gameOver) {
      app.view.screen = 'end';
      setToast(app.view, `Season complete — ${app.world.coins}c`);
      return;
    }
    const r = seedRowRect(0);
    spawnPop(app.view, r.x + 40, r.y - 8, `day ${app.world.day}`, COLORS.inkSoft, 'plant');
  },
};

attachInput(canvas, app, actions);

// Screenshot states are applied once, before the first frame; their view is frozen.
const shotApplied = applyShot(app.world, app.view, shot);

let lastFrame = null;

function frame(now) {
  if (frozen) {
    // Deterministic frame for screenshots: fixed clock, no animation drift.
    app.view.time = 1.35;
  } else {
    if (lastFrame === null) lastFrame = now;
    const dt = Math.min(100, Math.max(0, now - lastFrame));
    lastFrame = now;
    app.view.time += dt / 1000;
    app.elapsed += dt;
  }
  render(ctx, app.world, app.view);
  requestAnimationFrame(frame);
}

// Static verification hook: report a settled frame's summary without screenshots.
if (params.get('probe') === '1') {
  const summary = () => ({
    shot: shot || null,
    seed,
    screen: app.view.screen,
    day: app.world.day,
    coins: app.world.coins,
    tool: app.world.tool,
    planted: app.world.plots.filter((p) => p.crop !== null).length,
    mature: app.world.plots.filter((p) => isMature(p)).length,
    radishBonusPercent: springBonusPercent('radish'),
    days: SEASON_DAYS,
  });
  window.__sunpatch = summary;
  window.__shotApplied = shotApplied;
}

requestAnimationFrame(frame);

if (!frozen) {
  setToast(app.view, 'Sunpatch Garden — press Enter or click to start');
}
export { app, actions };
