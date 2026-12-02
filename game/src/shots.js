// Sunpatch Garden — screenshot states (?shot=start|play|end). States are built directly in the
// world model, then rendered by the normal renderer. Everything is deterministic per seed.

import { CROP_ORDER } from './config.js';
import { SEASON_DAYS, createWorld, stageFor } from './world.js';

function put(world, index, crop, grown, water) {
  const plot = world.plots[index];
  if (!plot) return;
  plot.crop = crop;
  plot.grown = grown;
  plot.water = water;
  plot.stage = stageFor(crop, grown);
}

function stock(world, seeds, harvest) {
  for (const id of CROP_ORDER) {
    world.seeds[id] = seeds[id] ?? 0;
    world.basket[id] = harvest[id] ?? 0;
  }
}

/** Day 9, mixed growth, moisture and stock. Matches the settle numbers in the shots.json entry. */
function midGame(world) {
  world.day = 9;
  world.coins = 47;
  world.tool = 'water';
  world.selectedSeed = 'tomato';
  stock(world, { radish: 5, tomato: 3, pumpkin: 2 }, { radish: 4, tomato: 2, pumpkin: 1 });
  world.earned = 61;
  world.spent = 29;
  world.harvestedTotal = 7;

  put(world, 0, 'radish', 2, 1); // mature
  put(world, 1, 'radish', 1, 2); // sprout, wet
  put(world, 2, 'pumpkin', 7, 0); // mature, dry soil
  put(world, 3, null, 0, 0); // empty
  put(world, 4, 'tomato', 4, 1); // mature
  put(world, 5, 'tomato', 3, 2); // leafy, wet
  put(world, 6, 'pumpkin', 5, 2); // leafy, wet
  put(world, 7, 'radish', 0, 2); // seed mound, wet
  put(world, 8, 'pumpkin', 1, 0); // sprout
  put(world, 9, 'tomato', 1, 1); // sprout
  put(world, 10, 'pumpkin', 7, 1); // second mature pumpkin
  put(world, 11, null, 0, 0); // empty
  world.tool = 'plant';
  world.selectedSeed = 'tomato';
  world.lastMessage = 'Mature crops are flagged in gold';
}

/** Season end: 28 days played, unsold crops still standing in the beds. */
function finished(world) {
  world.day = SEASON_DAYS + 1;
  world.coins = 118;
  world.gameOver = true;
  world.tool = 'harvest';
  world.selectedSeed = 'pumpkin';
  stock(world, { radish: 2, tomato: 1, pumpkin: 0 }, { radish: 9, tomato: 4, pumpkin: 2 });
  world.earned = 118;
  world.spent = 74;
  world.harvestedTotal = 15;

  put(world, 0, 'radish', 2, 0);
  put(world, 1, 'tomato', 4, 0);
  put(world, 2, 'pumpkin', 7, 0);
  put(world, 4, 'tomato', 3, 0);
  put(world, 6, 'pumpkin', 5, 0);
  put(world, 8, 'pumpkin', 7, 0);
  put(world, 9, 'radish', 1, 0);
  put(world, 10, 'tomato', 2, 0);
  world.lastMessage = 'Season complete';
}

/**
 * Apply a shot state to `world`/`view`. Unknown or absent names leave the normal title flow.
 * Returns true when a shot was applied.
 */
export function applyShot(world, view, shot) {
  if (!shot) return false;
  if (shot === 'start') {
    view.screen = 'title';
    return true;
  }
  if (shot === 'play') {
    midGame(world);
    view.screen = 'playing';
    view.showCursor = false;
    return true;
  }
  if (shot === 'end') {
    finished(world);
    view.screen = 'end';
    view.showCursor = false;
    return true;
  }
  return false;
}

/** Exposed for tests: a fresh world is the title shot's state. */
export function startWorld(seed) {
  return createWorld(seed);
}
