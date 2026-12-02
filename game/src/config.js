// Sunpatch Garden — shared constants. Every tunable number and colour lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SEASON_NAME = 'Spring';
export const SEASON_DAYS = 28;
export const START_COINS = 30;
export const WATER_MAX = 2;
export const STAGE_COUNT = 4;
export const SEED_STOCK_CAP = 24;
export const HARVEST_STOCK_CAP = 99;

// 3 beds x 4 plots, laid out left to right and top to bottom.
export const BED_COUNT = 3;
export const PLOTS_PER_BED = 4;
export const PLOT_COUNT = BED_COUNT * PLOTS_PER_BED;

// Garden card, plot grid and panel. render.js and input.js both derive from these.
export const CARD_X = 40;
export const CARD_Y = 100;
export const CARD_W = 800;
export const CARD_H = 560;

export const GRID_X = 110;
export const GRID_Y = 214;
export const PLOT_W = 158;
export const PLOT_H = 98;
export const PLOT_GAP = 12;
export const BED_PAD = 16;
export const BED_W = PLOTS_PER_BED * PLOT_W + (PLOTS_PER_BED - 1) * PLOT_GAP + BED_PAD * 2;
export const BED_H = PLOT_H + BED_PAD * 2;
export const BED_STEP_Y = PLOT_H + BED_PAD * 2 + 16;

export const PANEL_X = 868;
export const PANEL_Y = 100;
export const PANEL_W = 384;
export const PANEL_H = 560;

export const CROP_ORDER = ['radish', 'tomato', 'pumpkin'];
export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Radish',
    days: 2,
    seedCost: 2,
    price: 6,
    springBonus: 0.5,
    key: '1',
    leaf: '#63b04a',
    leafDark: '#3d7f33',
    seedColor: '#c0836a',
    fruit: '#d94f5c',
    fruitDark: '#a83345',
    accent: '#ff9aa6',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    days: 4,
    seedCost: 5,
    price: 16,
    springBonus: 0,
    key: '2',
    leaf: '#4e9a3f',
    leafDark: '#357230',
    seedColor: '#c0836a',
    fruit: '#e8622f',
    fruitDark: '#b8441c',
    accent: '#ffb08a',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    days: 7,
    seedCost: 9,
    price: 34,
    springBonus: 0,
    key: '3',
    leaf: '#4f9445',
    leafDark: '#326b2c',
    seedColor: '#c0836a',
    fruit: '#e8912e',
    fruitDark: '#b46818',
    accent: '#ffc46b',
  },
};

export const TOOLS = [
  { id: 'plant', name: 'Plant', key: 'Q', color: '#5aa543' },
  { id: 'water', name: 'Water', key: 'W', color: '#4a8fc4' },
  { id: 'harvest', name: 'Harvest', key: 'E', color: '#e8912e' },
];
export const DEFAULT_TOOL = 'plant';

export const FONT = 'system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const COLORS = {
  cream: '#f6edda',
  creamDark: '#e7dcc2',
  ink: '#3b3527',
  inkSoft: '#6d6450',
  inkFaint: '#9a9078',
  card: '#fbf6e9',
  cardEdge: '#e0d3b4',
  gold: '#f0b429',
  goldDark: '#c98a12',
  soilDry: '#a37a52',
  soilDamp: '#7b5334',
  soilWet: '#5a3a23',
  soilRim: '#8a5f3d',
  bedWood: '#a9764a',
  bedWoodDark: '#7d5332',
  water: '#5fa8d8',
  waterDeep: '#3d7fa8',
  sky: '#dfeef2',
  grass: '#a8cf7a',
  grassDark: '#8fba63',
  rust: '#c05b3a',
  rustDark: '#933f26',
  panelLine: '#dfd2b3',
  disabled: '#bfb49c',
  white: '#fffdf6',
  skyBlue: '#8cc6e0',
};

// ---- Derived layout: one source for drawing and hit tests. ----
export const HUD_H = 88;
export const SEED_ROW_X = 884;
export const SEED_ROW_Y = 152;
export const SEED_ROW_W = 352;
export const SEED_ROW_H = 52;
export const SEED_ROW_STEP = 60;
export const TOOL_BTN_Y = 470;
export const TOOL_BTN_W = 112;
export const TOOL_BTN_H = 54;
export const END_DAY_RECT = { x: 884, y: 536, w: 352, h: 52 };
export const START_BTN = { x: 540, y: 596, w: 200, h: 48 };
export const END_BTN = { x: 540, y: 528, w: 200, h: 48 };

/** Plot rectangle for a 0-based plot index (bed * 4 + slot). */
export function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const slot = index % PLOTS_PER_BED;
  return {
    x: GRID_X + slot * (PLOT_W + PLOT_GAP),
    y: GRID_Y + bed * BED_STEP_Y,
    w: PLOT_W,
    h: PLOT_H,
  };
}

/** Wooden bed frame around one bed. */
export function bedRect(bed) {
  return {
    x: GRID_X - BED_PAD,
    y: GRID_Y + bed * BED_STEP_Y - BED_PAD,
    w: BED_W,
    h: BED_H,
  };
}

export function seedRowRect(i) {
  return { x: SEED_ROW_X, y: SEED_ROW_Y + i * SEED_ROW_STEP, w: SEED_ROW_W, h: SEED_ROW_H };
}

/** The "+buy" badge inside a seed row. */
export function seedBuyRect(i) {
  return { x: SEED_ROW_X + 282, y: SEED_ROW_Y + i * SEED_ROW_STEP + 11, w: 62, h: 30 };
}

export function toolRect(i) {
  return { x: SEED_ROW_X + i * 120, y: TOOL_BTN_Y, w: TOOL_BTN_W, h: TOOL_BTN_H };
}

export function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
