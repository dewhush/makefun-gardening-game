// Sunpatch Garden — game state and rules. No drawing here: render.js reads this state, input.js calls it.

import {
  CROPS,
  CROP_ORDER,
  HARVEST_STOCK_CAP,
  PLOT_COUNT,
  PLOTS_PER_BED,
  SEASON_DAYS,
  SEED_STOCK_CAP,
  STAGE_COUNT,
  START_COINS,
  WATER_MAX,
} from './config.js';

export { CROPS, CROP_ORDER, PLOT_COUNT, SEASON_DAYS };


/** Thrown by mutating actions; main.js turns it into a HUD toast instead of a crash. */
export class RuleError extends Error {
  constructor(message) {
    super(message);
    this.name = 'RuleError';
  }
}

export function plotIndex(bed, slot) {
  return bed * PLOTS_PER_BED + slot;
}

export function plotBed(index) {
  return Math.floor(index / PLOTS_PER_BED);
}

export function plotSlot(index) {
  return index % PLOTS_PER_BED;
}

/** Watered days a crop still needs before it can be harvested. */
export function daysToMature(crop, grown) {
  if (crop === null) return 0;
  return Math.max(0, CROPS[crop].days - grown);
}

/** Stage 0..3 for a crop with `grown` watered days; the last stage is maturity. */
export function stageFor(crop, grown) {
  if (crop === null) return 0;
  const total = CROPS[crop].days;
  if (grown >= total) return STAGE_COUNT - 1;
  return Math.min(STAGE_COUNT - 2, Math.max(0, grown));
}

/** The single write path for a plot's stage, so `stage` never drifts from `grown`. */
function sync(plot) {
  plot.stage = stageFor(plot.crop, plot.grown);
  return plot;
}

export function isMature(plot) {
  return plot.crop !== null && plot.stage >= STAGE_COUNT - 1;
}

/** Coins a mature crop pays today; Spring's Radish bonus is already applied. */
export function harvestValue(crop) {
  const data = CROPS[crop];
  return Math.round(data.price * (1 + data.springBonus));
}

export function springBonusPercent(crop) {
  return Math.round(CROPS[crop].springBonus * 100);
}

export function totalCount(counts) {
  return CROP_ORDER.reduce((sum, id) => sum + (counts[id] ?? 0), 0);
}

function emptyCounts() {
  return { radish: 0, tomato: 0, pumpkin: 0 };
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.day = 1;
    this.coins = START_COINS;
    this.tool = 'plant';
    this.selectedSeed = 'radish';
    this.gameOver = false;
    this.plots = Array.from({ length: PLOT_COUNT }, () => ({ crop: null, grown: 0, stage: 0, water: 0 }));
    this.seeds = emptyCounts();
    this.basket = emptyCounts();
    this.seeds.radish = 4;
    this.seeds.tomato = 2;
    this.seeds.pumpkin = 1;
    this.earned = 0;
    this.spent = 0;
    this.harvestedTotal = 0;
    this.actions = 0;
    this.lastMessage = 'Welcome to Sunpatch Garden';
  }

  get daysLeftInSeason() {
    return SEASON_DAYS - (this.day - 1);
  }

  /** One run is one Spring. */
  get isSpring() {
    return true;
  }

  occupancy() {
    let empty = 0;
    let growing = 0;
    let mature = 0;
    let thirsty = 0;
    for (const plot of this.plots) {
      if (plot.crop === null) empty += 1;
      else if (isMature(plot)) mature += 1;
      else growing += 1;
      if (plot.crop !== null && plot.water === 0) thirsty += 1;
    }
    return { empty, growing, mature, thirsty };
  }

  /** Plant a seed; a plot that already holds something refuses. */
  plant(index, cropId) {
    const plot = this.plots[index];
    if (!plot) throw new RuleError('No such plot');
    const crop = CROPS[cropId];
    if (!crop) throw new RuleError('Pick a seed first');
    if (plot.crop !== null) throw new RuleError('That plot is already growing');
    if ((this.seeds[cropId] ?? 0) <= 0) throw new RuleError(`No ${crop.name} seeds — click the seed tin to buy`);
    this.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.grown = 0;
    plot.water = 0;
    sync(plot);
    this.actions += 1;
    this.lastMessage = `Planted ${crop.name}`;
    return { kind: 'plant', crop: cropId };
  }

  /** Water to full; watering is what turns a day into a growth day. */
  water(index) {
    const plot = this.plots[index];
    if (!plot) throw new RuleError('No such plot');
    if (plot.crop === null) throw new RuleError('Nothing planted there');
    if (plot.water >= WATER_MAX) throw new RuleError('Already well watered');
    plot.water = WATER_MAX;
    this.actions += 1;
    this.lastMessage = 'Watered — growth is set for tonight';
    return { kind: 'water' };
  }

  /** Harvest only mature crops; adds coins (Spring bonus applied) and the harvest count. */
  harvest(index) {
    const plot = this.plots[index];
    if (!plot) throw new RuleError('No such plot');
    if (plot.crop === null) throw new RuleError('Nothing planted there');
    if (!isMature(plot)) throw new RuleError('Still growing — water it and end the day');
    const cropId = plot.crop;
    const value = harvestValue(cropId);
    this.coins += value;
    this.earned += value;
    this.basket[cropId] = Math.min(HARVEST_STOCK_CAP, (this.basket[cropId] ?? 0) + 1);
    this.harvestedTotal += 1;
    plot.crop = null;
    plot.grown = 0;
    plot.water = 0;
    sync(plot);
    this.actions += 1;
    this.lastMessage = `${CROPS[cropId].name} harvested: +${value}c`;
    return { kind: 'harvest', crop: cropId, value };
  }

  canBuy(cropId) {
    const crop = CROPS[cropId];
    return !!crop && !this.gameOver && this.coins >= crop.seedCost && this.seeds[cropId] < SEED_STOCK_CAP;
  }

  /** Buy one seed. Buying selects that seed for planting too. */
  buySeed(cropId) {
    const crop = CROPS[cropId];
    if (!crop) throw new RuleError('Unknown seed');
    if (this.gameOver) throw new RuleError('The season is over');
    if ((this.seeds[cropId] ?? 0) >= SEED_STOCK_CAP) throw new RuleError('Seed tin is full');
    if (this.coins < crop.seedCost) throw new RuleError('Not enough coins');
    this.coins -= crop.seedCost;
    this.spent += crop.seedCost;
    this.seeds[cropId] = (this.seeds[cropId] ?? 0) + 1;
    this.selectedSeed = cropId;
    this.actions += 1;
    this.lastMessage = `Bought ${crop.name} seed`;
    return { kind: 'buy', crop: cropId };
  }

  /**
   * Advance one day: planted, watered crops gain one grown day (and so a stage), then every
   * watered plot dries by one. Mature crops wait to be harvested.
   */
  endDay() {
    if (this.gameOver) throw new RuleError('The season is over');
    let grew = 0;
    let matured = 0;
    for (const plot of this.plots) {
      if (plot.crop === null || isMature(plot) || plot.water <= 0) continue;
      const before = plot.stage;
      plot.grown += 1;
      sync(plot);
      grew += 1;
      if (plot.stage >= STAGE_COUNT - 1 && before < STAGE_COUNT - 1) matured += 1;
    }
    for (const plot of this.plots) {
      if (plot.water > 0) plot.water -= 1;
    }
    this.day += 1;
    this.actions += 1;
    if (this.day > SEASON_DAYS) {
      this.day = SEASON_DAYS + 1;
      this.gameOver = true;
      this.lastMessage = 'Season complete';
    } else if (matured > 0) {
      this.lastMessage = 'A crop is ready to harvest';
    } else if (grew > 0) {
      this.lastMessage = `${grew} crop${grew === 1 ? '' : 's'} grew overnight`;
    } else {
      this.lastMessage = 'Dry soil — nothing grew. Water before nightfall';
    }
    return { grew, matured, gameOver: this.gameOver };
  }

  /** Plot value if harvested right now (0 unless mature). */
  plotValue(index) {
    const plot = this.plots[index];
    return plot && isMature(plot) ? harvestValue(plot.crop) : 0;
  }

  finalTotals() {
    return {
      coins: this.coins,
      earned: this.earned,
      harvested: { ...this.basket },
      harvestedTotal: this.harvestedTotal,
      days: Math.min(this.day, SEASON_DAYS),
    };
  }

}



/** A brand new Day 1 garden. */
export function createWorld(seed = 1) {
  return new World(seed);
}
