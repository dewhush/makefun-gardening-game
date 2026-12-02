// Sunpatch Garden — all drawing. render.js owns the visuals; it never mutates world state
// except through the small animation bookkeeping it keeps for itself (pops, particles).

import {
  BED_COUNT,
  CROPS,
  CROP_ORDER,
  COLORS,
  END_BTN,
  END_DAY_RECT,
  FONT,
  GRID_X,
  GRID_Y,
  HUD_H,
  PANEL_H,
  PANEL_W,
  PANEL_X,
  PANEL_Y,
  PLOTS_PER_BED,
  PLOT_H,
  PLOT_W,
  SEASON_DAYS,
  SEASON_NAME,
  SEED_ROW_STEP,
  STAGE_COUNT,
  START_BTN,
  TOOLS,
  VIEW_H,
  VIEW_W,
  WATER_MAX,
  bedRect,
  plotRect,
  pointInRect,
  seedBuyRect,
  seedRowRect,
  toolRect,
} from './config.js';
import { noise2, Rng } from './random.js';
import { daysToMature, harvestValue, isMature, springBonusPercent } from './world.js';

const R = new Rng(9137);
const TEXT_MAIN = (size, weight = '600') => `${weight} ${size}px ${FONT}`;
const DAY_MS = 1000;

// ---------- generic helpers ----------

function rr(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fillRR(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  rr(ctx, x, y, w, h, r);
  ctx.fill();
}

function strokeRR(ctx, x, y, w, h, r, color, width = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
  ctx.stroke();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function label(ctx, text, x, y, size, color, align = 'left', weight = '600') {
  ctx.font = TEXT_MAIN(size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function shadowedLabel(ctx, text, x, y, size, color, align = 'left', weight = '700') {
  ctx.font = TEXT_MAIN(size, weight);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(40,32,18,0.28)';
  ctx.fillText(text, x + 1, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** A leaf: pointed ellipse rotated about (x, y). */
function leafShape(ctx, x, y, len, wide, angle, fill, vein) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(wide, -len * 0.45, 0, -len);
  ctx.quadraticCurveTo(-wide, -len * 0.45, 0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  if (vein) {
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, -len * 0.8);
    ctx.strokeStyle = vein;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

function seedMound(ctx, cx, cy, crop, t) {
  ctx.fillStyle = 'rgba(66,42,24,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, 26 + Math.sin(t * 2) * 1.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d6a48';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, 22, 11, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#6e5036';
  for (let i = 0; i < 4; i += 1) {
    const a = -0.4 + i * 0.7;
    circle(ctx, cx + Math.cos(a) * 12, cy - 3 + Math.sin(a) * 3, 2.1);
  }
  // the seed poking out of the mound
  ctx.fillStyle = CROPS[crop]?.seedColor ?? '#c0836a';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 6, 4.6, 3.2, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function sprout(ctx, cx, cy, crop, t) {
  const data = CROPS[crop] ?? CROPS.radish;
  const sway = Math.sin(t * 2.2) * 0.09;
  ctx.strokeStyle = data.leafDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 4);
  ctx.quadraticCurveTo(cx + 2, cy - 10, cx + 4, cy - 22);
  ctx.stroke();
  leafShape(ctx, cx + 3, cy - 20, 17, 8, sway - 0.5, data.leaf, data.leafDark);
  leafShape(ctx, cx + 5, cy - 16, 14, 7, sway + 0.9, data.leafDark, null);
  ctx.fillStyle = data.leaf;
  circle(ctx, cx + 4, cy - 23, 2.6);
}

function leafy(ctx, cx, cy, crop, t) {
  const data = CROPS[crop] ?? CROPS.radish;
  const sway = Math.sin(t * 1.7) * 0.07;
  ctx.fillStyle = 'rgba(50,32,16,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 12, 30, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    leafShape(
      ctx,
      cx + Math.cos(a) * 5,
      cy + 6 + Math.sin(a) * 3,
      26 + (i % 2) * 5,
      11,
      a + sway,
      i % 2 ? data.leaf : data.leafDark,
      i % 2 ? data.leafDark : null,
    );
  }
  ctx.fillStyle = data.leaf;
  circle(ctx, cx, cy + 2, 5);
}

function matureCrop(ctx, cx, cy, crop, t, seed = 0) {
  const data = CROPS[crop] ?? CROPS.radish;
  ctx.fillStyle = 'rgba(45,28,14,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 20, crop === 'pumpkin' ? 38 : 27, crop === 'pumpkin' ? 10 : 8, 0, 0, Math.PI * 2);
  ctx.fill();
  const bob = Math.sin(t * 1.8 + seed) * 1.2;

  if (crop === 'radish') {
    // leafy top
    for (let i = 0; i < 4; i += 1) {
      const a = -1.9 + i * 0.55;
      leafShape(ctx, cx, cy - 2, 20, 8, a, i % 2 ? data.leaf : data.leafDark, null);
    }
    // red root poking out, with a white band
    ctx.fillStyle = data.fruitDark;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 11, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = data.fruit;
    ctx.beginPath();
    ctx.ellipse(cx - 1, cy + 7, 9.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fdf3ea';
    ctx.beginPath();
    ctx.ellipse(cx - 1, cy + 15, 6.4, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e7a3ab';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + 4);
    ctx.lineTo(cx - 4, cy + 11);
    ctx.moveTo(cx + 2, cy + 2);
    ctx.lineTo(cx + 2, cy + 10);
    ctx.stroke();
  } else if (crop === 'tomato') {
    // cage-ish stem and leaves
    ctx.strokeStyle = '#3d6b2c';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    ctx.quadraticCurveTo(cx - 2, cy - 2, cx + 2, cy - 18);
    ctx.stroke();
    for (let i = 0; i < 3; i += 1) {
      leafShape(ctx, cx, cy + 4 - i * 8, 16, 7, -1.4 + i * 1.1, data.leaf, data.leafDark);
      leafShape(ctx, cx + 2, cy + 2 - i * 8, 14, 6, 1.3 - i * 0.9, data.leafDark, null);
    }
    const fruits = [
      [cx - 12, cy + 6, 4.5],
      [cx + 11, cy + 12, 4],
      [cx - 4, cy - 6, 3.6],
      [cx + 9, cy - 2, 3.2],
    ];
    for (const [fx, fy, fr] of fruits) {
      ctx.fillStyle = '#c7511f';
      circle(ctx, fx, fy + bob * 0.4, fr);
      ctx.fillStyle = data.fruit;
      circle(ctx, fx - 0.8, fy - 0.8, fr * 0.82);
      ctx.fillStyle = '#ffd4bd';
      circle(ctx, fx - fr * 0.35, fy - fr * 0.4, fr * 0.24);
      ctx.fillStyle = '#4c7a34';
      ctx.beginPath();
      ctx.ellipse(fx, fy - fr - 1, fr * 0.7, fr * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // pumpkin vine plus ribs
    ctx.strokeStyle = data.leafDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 30, cy + 14);
    ctx.quadraticCurveTo(cx - 10, cy + 4, cx + 12, cy + 8);
    ctx.stroke();
    leafShape(ctx, cx - 26, cy + 12, 18, 9, -1.8, data.leaf, data.leafDark);
    leafShape(ctx, cx + 24, cy + 8, 16, 8, -0.4, data.leaf, null);
    const py = cy + 6 + bob;
    ctx.fillStyle = data.fruitDark;
    ctx.beginPath();
    ctx.ellipse(cx, py + 2, 26, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = data.fruit;
    ctx.beginPath();
    ctx.ellipse(cx - 1, py, 24, 17.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = data.fruitDark;
    ctx.lineWidth = 1.6;
    for (const off of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.ellipse(cx - 1 + off * 0.4, py, 7 + Math.abs(off) * 0.25, 16.5, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#6f6a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, py - 17);
    ctx.lineTo(cx + 3, py - 26);
    ctx.stroke();
  }
}

/** Crop-at-stage dispatch: distinct silhouette at every stage, per crop. */
export function drawCropAt(ctx, crop, stage, cx, cy, t, seed = 0) {
  if (crop === null) return;
  if (stage >= STAGE_COUNT - 1) matureCrop(ctx, cx, cy, crop, t, seed);
  else if (stage === 2) leafy(ctx, cx, cy, crop, t);
  else if (stage === 1) sprout(ctx, cx, cy, crop, t);
  else seedMound(ctx, cx, cy, crop, t);
}

function waterDrops(ctx, x, y, water, t) {
  for (let i = 0; i < WATER_MAX; i += 1) {
    const filled = i < water;
    const dx = x + i * 13;
    ctx.beginPath();
    ctx.moveTo(dx, y - 6);
    ctx.bezierCurveTo(dx + 5, y - 1, dx + 5, y + 4, dx, y + 4);
    ctx.bezierCurveTo(dx - 5, y + 4, dx - 5, y - 1, dx, y - 6);
    ctx.fillStyle = filled ? COLORS.water : 'rgba(90,120,130,0.18)';
    ctx.fill();
    if (!filled) {
      ctx.strokeStyle = 'rgba(70,95,105,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  if (water > 0) {
    const a = 0.35 + Math.sin(t * 3 + x) * 0.12;
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
    circle(ctx, x + 1, y - 2, 1.2);
  }
}

// ---------- scenery ----------

function sunBeam(ctx, x, y, r, t) {
  const pulse = 1 + Math.sin(t * 0.8) * 0.03;
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(x, y, r * 2.6 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = '#ffe17a';
  ctx.beginPath();
  ctx.arc(x, y, r * 1.25 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd15c';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff2bf';
  ctx.beginPath();
  ctx.arc(x - r * 0.2, y - r * 0.2, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function backdrop(ctx, t, seed) {
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, '#e8f2f4');
  sky.addColorStop(1, 'rgba(246,237,218,0)');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 300);

  ctx.fillStyle = COLORS.cream;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // gentle hills
  ctx.fillStyle = 'rgba(178,206,140,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 250);
  ctx.quadraticCurveTo(240, 180, 520, 236);
  ctx.quadraticCurveTo(820, 292, VIEW_W, 200);
  ctx.lineTo(VIEW_W, 300);
  ctx.lineTo(0, 300);
  ctx.fill();

  // grass band under the card area
  ctx.fillStyle = COLORS.grass;
  ctx.beginPath();
  ctx.moveTo(0, 660);
  ctx.quadraticCurveTo(320, 640, 640, 658);
  ctx.quadraticCurveTo(960, 676, VIEW_W, 646);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.fill();
  ctx.fillStyle = COLORS.grassDark;
  ctx.beginPath();
  ctx.moveTo(0, 690);
  ctx.quadraticCurveTo(420, 668, 780, 692);
  ctx.quadraticCurveTo(1040, 708, VIEW_W, 684);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.fill();

  // grass tufts: deterministic, no per-frame randomness
  ctx.strokeStyle = 'rgba(96,138,68,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 70; i += 1) {
    const gx = noise2(seed, i, 1) * VIEW_W;
    const gy = 664 + noise2(seed, i, 2) * 52;
    const h = 6 + noise2(seed, i, 3) * 9;
    const lean = (noise2(seed, i, 4) - 0.5) * 6;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + lean * 0.4, gy - h * 0.6, gx + lean, gy - h);
    ctx.stroke();
  }

  sunBeam(ctx, 1130, 52, 46, t);
  // a couple of soft clouds, drifting very slowly
  for (let i = 0; i < 3; i += 1) {
    const cx = ((noise2(seed, i, 9) * VIEW_W + t * (6 + i * 3)) % (VIEW_W + 240)) - 120;
    const cy = 52 + i * 34;
    ctx.fillStyle = `rgba(255,253,246,${0.55 - i * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 46, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function gardenSign(ctx) {
  ctx.save();
  ctx.translate(64, 128);
  ctx.fillStyle = 'rgba(70,50,26,0.18)';
  ctx.beginPath();
  ctx.ellipse(96, 16, 104, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.bedWood;
  fillRR(ctx, -4, -26, 14, 42, 5, COLORS.bedWoodDark);
  fillRR(ctx, 182, -26, 14, 42, 5, COLORS.bedWoodDark);
  fillRR(ctx, -12, -34, 208, 36, 8, COLORS.bedWood);
  strokeRR(ctx, -12, -34, 208, 36, 8, '#6c462a', 2);
  label(ctx, 'SUNPATCH GARDEN', 92, -16, 19, '#fdf3df', 'center', '700');
  ctx.restore();
}

// ---------- HUD ----------

function calendar(ctx, world, t) {
  const x0 = 226;
  const y = 36;
  for (let i = 0; i < SEASON_DAYS; i += 1) {
    const day = i + 1;
    const x = x0 + i * 19;
    const today = day === world.day;
    const past = day < world.day;
    if (today) {
      const pulse = 3 + Math.sin(t * 3) * 1.2;
      ctx.fillStyle = 'rgba(240,180,41,0.28)';
      circle(ctx, x, y, 8 + pulse);
    }
    ctx.fillStyle = today ? COLORS.gold : past ? '#b9aa84' : 'rgba(160,148,120,0.32)';
    circle(ctx, x, y, today ? 7.5 : 4.6);
    if (today) {
      ctx.strokeStyle = '#8a5a08';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 8.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#5a3c05';
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x + 3, y);
      ctx.lineTo(x, y + 4);
      ctx.lineTo(x - 3, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  label(ctx, `${SEASON_NAME} · day ${Math.min(world.day, SEASON_DAYS)} of ${SEASON_DAYS}`, x0, y + 26, 14, COLORS.inkSoft, 'left', '500');
}

function hud(ctx, world, t) {
  ctx.fillStyle = 'rgba(251,246,233,0.92)';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = COLORS.panelLine;
  ctx.fillRect(0, HUD_H - 2, VIEW_W, 2);

  label(ctx, 'SUNPATCH', 40, 28, 24, COLORS.ink, 'left', '800');
  label(ctx, 'GARDEN', 40, 52, 24, COLORS.rust, 'left', '800');

  // Day block
  ctx.fillStyle = COLORS.white;
  fillRR(ctx, 158, 20, 56, 50, 12, COLORS.white);
  strokeRR(ctx, 158, 20, 56, 50, 12, COLORS.cardEdge, 2);
  label(ctx, 'DAY', 186, 33, 11, COLORS.inkFaint, 'center', '700');
  label(ctx, `${Math.min(world.day, SEASON_DAYS)}`, 186, 52, 24, COLORS.ink, 'center', '800');

  calendar(ctx, world, t);

  // Spring bonus note
  const bonus = springBonusPercent('radish');
  fillRR(ctx, 760, 18, 148, 52, 12, '#eef7e2');
  strokeRR(ctx, 760, 18, 148, 52, 12, '#cfe3b4', 2);
  label(ctx, 'SPRING BONUS', 834, 34, 11, '#5c7a3a', 'center', '700');
  label(ctx, `Radish +${bonus}%`, 834, 53, 17, '#3f6428', 'center', '800');

  // Coins
  ctx.fillStyle = COLORS.gold;
  circle(ctx, 964, 46, 15);
  ctx.fillStyle = COLORS.goldDark;
  ctx.beginPath();
  ctx.arc(964, 46, 15, 0.4, Math.PI * 1.6);
  ctx.stroke();
  ctx.strokeStyle = COLORS.goldDark;
  ctx.lineWidth = 3;
  circle(ctx, 964, 46, 10);
  ctx.strokeStyle = '#fdf0c9';
  ctx.lineWidth = 2;
  circle(ctx, 964, 46, 6.5);
  label(ctx, 'COINS', 990, 32, 11, COLORS.inkFaint, 'left', '700');
  label(ctx, `${world.coins}c`, 990, 54, 25, COLORS.ink, 'left', '800');

  fillRR(ctx, 1108, 20, 132, 50, 12, 'rgba(255,255,255,0.6)');
  label(ctx, 'SEASON LEFT', 1174, 33, 10, COLORS.inkFaint, 'center', '700');
  label(ctx, `${world.daysLeftInSeason} days`, 1174, 53, 17, COLORS.ink, 'center', '700');
}

// ---------- garden card + plots ----------

function plotVisual(ctx, plot, index, world, t, seed, hover, activeTool) {
  const r = plotRect(index);
  const { x, y, w, h } = r;
  const crop = plot.crop;

  // moisture-tinted soil
  const moisture = crop === null ? 0 : plot.water;
  const soil = moisture === 0 ? COLORS.soilDry : moisture === 1 ? COLORS.soilDamp : COLORS.soilWet;
  ctx.fillStyle = '#d9cab0';
  fillRR(ctx, x, y, w, h, 10, '#d9cab0');
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, soil);
  g.addColorStop(1, moisture >= 2 ? '#472c18' : '#6b4529');
  ctx.fillStyle = g;
  rr(ctx, x + 3, y + 3, w - 6, h - 6, 8);
  ctx.fill();

  // furrows
  ctx.strokeStyle = 'rgba(52,32,16,0.22)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 8, y + (h / 4) * i);
    ctx.lineTo(x + w - 8, y + (h / 4) * i);
    ctx.stroke();
  }

  // wet sheen
  if (moisture >= 2) {
    ctx.fillStyle = 'rgba(120,175,205,0.16)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.38, y + h * 0.62, w * 0.3, h * 0.18, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (crop !== null) {
    const cx = x + w / 2;
    const cy = y + h / 2 + 4;
    const seedN = noise2(seed, index, 7);
    ctx.save();
    if (isMature(plot) && activeTool === 'harvest') {
      ctx.shadowColor = 'rgba(255,213,110,0.9)';
      ctx.shadowBlur = 14 + Math.sin(t * 4) * 4;
    }
    drawCropAt(ctx, crop, plot.stage, cx, cy, t, seedN * 6.28);
    ctx.restore();

    // growth ring
    const total = CROPS[crop].days;
    const frac = isMature(plot) ? 1 : plot.grown / total;
    const bx = x + 10;
    const by = y + h - 13;
    const bw = w - 20;
    ctx.fillStyle = 'rgba(30,20,10,0.28)';
    fillRR(ctx, bx, by, bw, 6, 3, 'rgba(30,20,10,0.28)');
    ctx.fillStyle = isMature(plot) ? COLORS.gold : COLORS.water;
    fillRR(ctx, bx, by, Math.max(4, bw * frac), 6, 3, isMature(plot) ? COLORS.gold : COLORS.water);

    // seed-packet style label
    const chipW = 74;
    fillRR(ctx, x + w - chipW - 8, y + 7, chipW, 19, 6, 'rgba(30,20,10,0.4)');
    label(ctx, `${CROPS[crop].name}`, x + w - chipW / 2 - 8, y + 17, 11, '#fff6e2', 'center', '700');

    if (isMature(plot)) {
      const v = harvestValue(crop);
      fillRR(ctx, x + 8, y + 7, 46, 19, 6, COLORS.gold);
      label(ctx, `${v}c`, x + 31, y + 17, 11, '#4a3005', 'center', '800');
      // ready sparkle
      const spark = 0.5 + Math.sin(t * 3 + index) * 0.5;
      ctx.globalAlpha = 0.5 + spark * 0.5;
      ctx.fillStyle = '#fff6d8';
      circle(ctx, x + w - 20, y + h - 26, 2.4);
      ctx.globalAlpha = 1;
    } else {
      const needed = daysToMature(crop, plot.grown);
      label(ctx, `${needed} day${needed === 1 ? '' : 's'}`, x + 12, y + 17, 12, '#f5e8cb', 'left', '600');
    }

    waterDrops(ctx, x + 16, y + h - 24, plot.water, t);
  } else {
    label(ctx, 'empty', x + w / 2, y + h / 2 - 2, 14, 'rgba(255,244,222,0.42)', 'center', '600');
    // dashed plant-me prompt
    ctx.strokeStyle = 'rgba(255,244,222,0.2)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2 - 14, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, '+', x + w / 2, y + h / 2 - 14, 18, 'rgba(255,244,222,0.3)', 'center', '500');
  }

  // hover / valid-action affordance
  if (hover) {
    const can = (activeTool === 'plant' && crop === null)
      || (activeTool === 'water' && crop !== null && plot.water < WATER_MAX)
      || (activeTool === 'harvest' && isMature(plot));
    ctx.strokeStyle = can ? '#ffe6a1' : 'rgba(255,235,200,0.5)';
    ctx.lineWidth = 3;
    ctx.setLineDash(can ? [] : [6, 5]);
    rr(ctx, x + 2, y + 2, w - 4, h - 4, 9);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function gardenCard(ctx, world, t, seed, hover, view) {
  const g = ctx.createLinearGradient(0, 124, 0, 620);
  g.addColorStop(0, 'rgba(255,255,255,0.4)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(28, 108, 824, 540);

  for (let bed = 0; bed < BED_COUNT; bed += 1) {
    const b = bedRect(bed);
    fillRR(ctx, b.x + 3, b.y + 6, b.w, b.h, 16, 'rgba(70,50,26,0.18)');
    const wood = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    wood.addColorStop(0, COLORS.bedWood);
    wood.addColorStop(1, COLORS.bedWoodDark);
    ctx.fillStyle = wood;
    rr(ctx, b.x, b.y, b.w, b.h, 16);
    ctx.fill();
    strokeRR(ctx, b.x, b.y, b.w, b.h, 16, '#6c462a', 3);
    // plank seams
    ctx.strokeStyle = 'rgba(60,38,20,0.25)';
    ctx.lineWidth = 2;
    for (let px = b.x + 30; px < b.x + b.w - 10; px += 42) {
      ctx.beginPath();
      ctx.moveTo(px, b.y + 4);
      ctx.lineTo(px, b.y + 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px, b.y + b.h - 12);
      ctx.lineTo(px, b.y + b.h - 4);
      ctx.stroke();
    }
    // bed tag
    fillRR(ctx, b.x + 20, b.y + 2, 66, 15, 4, 'rgba(60,38,20,0.35)');
    label(ctx, `BED ${bed + 1}`, b.x + 53, b.y + 10, 10, '#f7ecd2', 'center', '700');
  }

  for (let i = 0; i < PLOTS_PER_BED * BED_COUNT; i += 1) {
    plotVisual(ctx, world.plots[i], i, world, t, seed, view.hoverPlot === i && !view.gameOver, world.tool);
  }

  if (world.gameOver) {
    ctx.fillStyle = 'rgba(246,237,218,0.55)';
    fillRR(ctx, GRID_X - 12, GRID_Y - 12, PLOTS_PER_BED * (PLOT_W + 12) + 8, 566, 20, 'rgba(246,237,218,0.6)');
  }
}

// ---------- right panel ----------

function coinsIcon(ctx, x, y, r) {
  ctx.fillStyle = COLORS.gold;
  circle(ctx, x, y, r);
  ctx.strokeStyle = COLORS.goldDark;
  ctx.lineWidth = 2;
  circle(ctx, x, y, r * 0.66);
  ctx.beginPath();
  ctx.arc(x, y, r, 0.35, Math.PI * 1.55);
  ctx.stroke();
}

function panel(ctx, world, t, view) {
  const x = PANEL_X;
  const y = PANEL_Y;
  fillRR(ctx, x + 4, y + 8, PANEL_W, PANEL_H, 20, 'rgba(70,50,26,0.14)');
  fillRR(ctx, x, y, PANEL_W, PANEL_H, 20, COLORS.card);
  strokeRR(ctx, x, y, PANEL_W, PANEL_H, 20, COLORS.cardEdge, 2);

  label(ctx, 'SEED TIN', x + 24, y + 28, 13, COLORS.inkFaint, 'left', '800');
  label(ctx, 'click a seed to select · click + to buy', x + PANEL_W - 24, y + 28, 11, COLORS.inkFaint, 'right', '500');

  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const id = CROP_ORDER[i];
    const crop = CROPS[id];
    const r = seedRowRect(i);
    const selected = world.selectedSeed === id;
    const hovered = view.hoverSeed === i;
    fillRR(ctx, r.x, r.y, r.w, r.h, 12, selected ? '#fdf0cd' : hovered ? '#f5edd9' : '#f7f2e6');
    strokeRR(ctx, r.x, r.y, r.w, r.h, 12, selected ? COLORS.gold : COLORS.cardEdge, selected ? 2.5 : 1.5);

    // seed icon: little packet with a crop mark
    fillRR(ctx, r.x + 12, r.y + 10, 32, 32, 8, '#efe2c6');
    ctx.fillStyle = crop.leaf;
    circle(ctx, r.x + 28, r.y + 30, 8);
    ctx.fillStyle = crop.fruit;
    circle(ctx, r.x + 28, r.y + 30, 5.4);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    circle(ctx, r.x + 26, r.y + 28, 1.8);

    label(ctx, crop.name, r.x + 54, r.y + 18, 15, COLORS.ink, 'left', '700');
    label(ctx, `${crop.days}d · sells ${harvestValue(id)}c`, r.x + 54, r.y + 36, 11, COLORS.inkSoft, 'left', '500');
    if (crop.springBonus > 0) {
      fillRR(ctx, r.x + 158, r.y + 28, 78, 17, 5, '#e7f3d5');
      label(ctx, `+${springBonusPercent(id)}% spring`, r.x + 197, r.y + 37, 9, '#4b7030', 'center', '700');
    }

    label(ctx, `${world.seeds[id]}`, r.x + 246, r.y + 17, 17, world.seeds[id] > 0 ? COLORS.ink : COLORS.inkFaint, 'right', '800');
    label(ctx, 'seeds', r.x + 246, r.y + 35, 9, COLORS.inkFaint, 'right', '600');

    const b = seedBuyRect(i);
    const can = world.canBuy(id);
    fillRR(ctx, b.x, b.y, b.w, b.h, 8, can ? (hovered ? '#ffe6a5' : '#fff8e3') : '#efe9db');
    strokeRR(ctx, b.x, b.y, b.w, b.h, 8, can ? COLORS.gold : COLORS.cardEdge, 1.5);
    label(ctx, `+ ${crop.seedCost}c`, b.x + b.w / 2, b.y + b.h / 2 + 1, 12, can ? '#7a5207' : COLORS.disabled, 'center', '800');

    // keycap
    ctx.fillStyle = 'rgba(59,53,39,0.08)';
    fillRR(ctx, r.x + 12, r.y + 10, 32, 32, 8, 'rgba(59,53,39,0.03)');
    fillRR(ctx, r.x + 4, r.y + 4, 16, 16, 5, COLORS.white);
    label(ctx, crop.key, r.x + 12, r.y + 12, 10, COLORS.inkSoft, 'center', '700');
  }

  // divider
  const divY = y + 340;
  ctx.strokeStyle = COLORS.panelLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 20, divY);
  ctx.lineTo(x + PANEL_W - 20, divY);
  ctx.stroke();

  label(ctx, 'HARVEST BASKET', x + 24, divY + 20, 13, COLORS.inkFaint, 'left', '800');
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const id = CROP_ORDER[i];
    const crop = CROPS[id];
    const bx = x + 26 + i * 116;
    const by = divY + 36;
    fillRR(ctx, bx, by, 104, 48, 10, '#f5eedd');
    ctx.fillStyle = crop.fruit;
    circle(ctx, bx + 20, by + 24, 11);
    ctx.fillStyle = crop.fruitDark;
    ctx.beginPath();
    ctx.arc(bx + 20, by + 24, 11, 0.5, Math.PI * 1.5);
    ctx.stroke();
    label(ctx, `${world.basket[id]}`, bx + 62, by + 17, 16, COLORS.ink, 'left', '800');
    label(ctx, crop.name, bx + 62, by + 34, 9, COLORS.inkSoft, 'left', '600');
  }

  // tools
  const ty = y + 442;
  label(ctx, 'TOOLS', x + 24, ty - 8, 13, COLORS.inkFaint, 'left', '800');
  for (let i = 0; i < TOOLS.length; i += 1) {
    const tool = TOOLS[i];
    const r = toolRect(i);
    const active = world.tool === tool.id;
    const hovered = view.hoverTool === i;
    fillRR(ctx, r.x, r.y, r.w, r.h, 12, active ? tool.color : hovered ? '#f0e8d5' : '#f5efdf');
    if (active) {
      fillRR(ctx, r.x, r.y, r.w, r.h, 12, tool.color);
      strokeRR(ctx, r.x, r.y, r.w, r.h, 12, 'rgba(255,255,255,0.35)', 2);
    } else {
      strokeRR(ctx, r.x, r.y, r.w, r.h, 12, COLORS.cardEdge, 1.5);
    }
    ctx.save();
    ctx.translate(r.x + 22, r.y + 27);
    drawToolGlyph(ctx, tool.id, 15, active ? '#fff8e8' : COLORS.inkSoft);
    ctx.restore();
    label(ctx, tool.name, r.x + 44, r.y + 27, 14, active ? '#fffdf3' : COLORS.ink, 'left', '700');
    // keycap
    fillRR(ctx, r.x + r.w - 24, r.y + 5, 18, 16, 5, active ? 'rgba(255,255,255,0.25)' : 'rgba(59,53,39,0.07)');
    label(ctx, tool.key, r.x + r.w - 15, r.y + 13, 9, active ? '#fffdf3' : COLORS.inkSoft, 'center', '700');
  }

  // end day
  const b = END_DAY_RECT;
  const hovered = view.hoverEndDay;
  const ready = world.occupancy().mature;
  fillRR(ctx, b.x + 2, b.y + 4, b.w, b.h, 14, 'rgba(115,60,25,0.18)');
  fillRR(ctx, b.x, b.y, b.w, b.h, 14, hovered ? '#c9683f' : COLORS.rust);
  strokeRR(ctx, b.x, b.y, b.w, b.h, 14, 'rgba(255,255,255,0.22)', 2);
  label(ctx, 'END DAY', b.x + 22, b.y + 21, 17, '#fff5e4', 'left', '800');
  label(ctx, 'Space', b.x + 22, b.y + 38, 11, 'rgba(255,245,228,0.72)', 'left', '600');
  if (ready > 0) {
    fillRR(ctx, b.x + b.w - 128, b.y + 15, 112, 22, 8, 'rgba(255,244,214,0.22)');
    label(ctx, `${ready} ready`, b.x + b.w - 72, b.y + 26, 12, '#ffeab8', 'center', '700');
  }
  const next = world.day + 1;
  label(ctx, `night falls → day ${Math.min(next, SEASON_DAYS)}`, b.x + b.w - 22, b.y + 26, 12, 'rgba(255,245,228,0.82)', 'right', '600');
}

/** Small glyphs for the tool buttons and the cursor can. */
export function drawToolGlyph(ctx, tool, s, color) {
  if (tool === 'plant') {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, s);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-s * 0.5, -s * 0.18, s * 0.5, s * 0.28, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(s * 0.5, -s * 0.4, s * 0.5, s * 0.28, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'water') {
    // watering can: body, handle, spout
    ctx.fillStyle = color;
    fillRR(ctx, -s * 0.75, -s * 0.2, s * 1.1, s * 0.95, s * 0.18, color);
    ctx.strokeStyle = color;
    ctx.lineWidth = s * 0.18;
    ctx.beginPath();
    ctx.arc(-s * 0.2, -s * 0.3, s * 0.42, Math.PI, Math.PI * 2.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.35, s * 0.15);
    ctx.lineTo(s * 0.95, -s * 0.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(s * 0.98, -s * 0.4, s * 0.26, s * 0.14, -0.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // sickle / harvest hook
    ctx.strokeStyle = color;
    ctx.lineWidth = s * 0.2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.6, s * 0.7);
    ctx.lineTo(s * 0.1, -s * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 0.05, -s * 0.15, s * 0.55, -0.5, Math.PI * 0.9);
    ctx.stroke();
  }
}

/** Cursor-attached tool indicator. */
export function drawCursor(ctx, tool, x, y, ok) {
  if (x === null || y === null) return;
  ctx.save();
  ctx.translate(x + 16, y + 16);
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = 'rgba(30,22,10,0.16)';
  circle(ctx, 2, 4, 17);
  ctx.fillStyle = ok ? '#fff8e6' : '#f1e8d4';
  circle(ctx, 0, 0, 16);
  ctx.strokeStyle = ok ? COLORS.gold : COLORS.disabled;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.stroke();
  drawToolGlyph(ctx, tool, 10, ok ? COLORS.ink : COLORS.disabled);
  ctx.restore();
}

// ---------- feedback ----------

function pops(ctx, world, view) {
  for (const p of view.pops) {
    const age = (view.time - p.born) / p.life;
    if (age < 0 || age > 1) continue;
    const rise = -34 * age;
    const scale = 1 + 0.25 * Math.sin(Math.min(1, age * 2.2) * Math.PI);
    ctx.save();
    ctx.globalAlpha = 1 - Math.max(0, age - 0.55) / 0.45;
    ctx.translate(p.x, p.y + rise);
    ctx.scale(scale, scale);
    ctx.font = TEXT_MAIN(17, '800');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(40,28,10,0.3)';
    ctx.fillText(p.text, 1, 2);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, 0, 0);
    ctx.restore();
  }
  for (const q of view.particles) {
    const age = (view.time - q.born) / q.life;
    if (age < 0 || age > 1) continue;
    const px = q.x + q.vx * age;
    const py = q.y + q.vy * age + 90 * age * age;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = q.color;
    if (q.shape === 'leaf') {
      ctx.translate(px, py);
      ctx.rotate(age * q.spin);
      ctx.beginPath();
      ctx.ellipse(0, 0, q.r, q.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      circle(ctx, px, py, Math.max(1, q.r * (1 - age * 0.5)));
    }
    ctx.restore();
  }
}

/** Toast near the top of the garden card (last action outcome). */
function toast(ctx, view) {
  if (!view.toast || view.time - view.toast.born > 2.2) return;
  const age = view.time - view.toast.born;
  const alpha = age < 0.15 ? age / 0.15 : age > 1.7 ? Math.max(0, 1 - (age - 1.7) / 0.5) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = TEXT_MAIN(13, '700');
  const w = Math.max(150, ctx.measureText(view.toast.text).width + 34);
  const x = 440 - w / 2;
  fillRR(ctx, x, 646, w, 30, 15, 'rgba(59,53,39,0.88)');
  label(ctx, view.toast.text, 440, 661, 13, '#fdf6e3', 'center', '700');
  ctx.restore();
}

// ---------- screens ----------

function titleScreen(ctx, t, seed) {
  ctx.fillStyle = 'rgba(40,30,14,0.28)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // decorative plot strip behind the card
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 4; i += 1) {
    const x = 200 + i * 240;
    ctx.fillStyle = COLORS.soilDamp;
    fillRR(ctx, x, 470, 180, 74, 12, COLORS.soilDamp);
    const crops = ['radish', 'tomato', 'pumpkin', 'radish'];
    drawCropAt(ctx, crops[i], i === 3 ? 2 : 3, x + 90, 512, t, i);
  }
  ctx.restore();

  const cx = VIEW_W / 2;
  fillRR(ctx, cx - 300, 118, 600, 470, 26, 'rgba(251,246,233,0.97)');
  strokeRR(ctx, cx - 300, 118, 600, 470, 26, COLORS.cardEdge, 2);
  fillRR(ctx, cx - 300, 118, 600, 14, 7, COLORS.gold);

  // little sun mark
  sunBeam(ctx, cx + 210, 182, 22, t);
  ctx.save();
  ctx.translate(cx, 196);
  ctx.rotate(Math.sin(t * 0.4) * 0.03);
  shadowedLabel(ctx, 'SUNPATCH', 0, 0, 62, COLORS.ink, 'center', '800');
  shadowedLabel(ctx, 'GARDEN', 0, 56, 62, COLORS.rust, 'center', '800');
  ctx.restore();
  label(ctx, 'a small, sunlit gardening game', cx, 288, 15, COLORS.inkSoft, 'center', '500');

  const rows = [
    ['1 / 2 / 3', 'select a seed, then buy more with the + button'],
    ['Q / W / E', 'Plant · Water · Harvest — or click a tool'],
    ['Click', 'a plot to use the current tool on it'],
    ['Space', 'end the day: watered crops grow, soil dries'],
  ];
  rows.forEach(([key, text], i) => {
    const y = 330 + i * 36;
    const kw = 96;
    fillRR(ctx, cx - 236, y - 14, kw, 27, 7, '#f0e6cf');
    label(ctx, key, cx - 236 + kw / 2, y, 12, COLORS.ink, 'center', '700');
    label(ctx, text, cx - 126, y, 13, COLORS.inkSoft, 'left', '500');
  });

  const goal = 'Grow Radish, Tomato and Pumpkin. Water before you end the day. Radish pays';
  const goal2 = `+${springBonusPercent('radish')}% all Spring — your 28 days run out, so spend coins on seeds.`;
  label(ctx, goal, cx, 478, 12.5, COLORS.inkSoft, 'center', '500');
  label(ctx, goal2, cx, 497, 12.5, COLORS.inkSoft, 'center', '500');

  const pulse = 1 + Math.sin(t * 2.4) * 0.025;
  ctx.save();
  ctx.translate(START_BTN.x + START_BTN.w / 2, START_BTN.y + START_BTN.h / 2);
  ctx.scale(pulse, pulse);
  fillRR(ctx, -START_BTN.w / 2 + 2, -START_BTN.h / 2 + 4, START_BTN.w, START_BTN.h, 14, 'rgba(115,60,25,0.2)');
  fillRR(ctx, -START_BTN.w / 2, -START_BTN.h / 2, START_BTN.w, START_BTN.h, 14, COLORS.rust);
  label(ctx, 'Start gardening', 0, 1, 17, '#fff5e4', 'center', '800');
  ctx.restore();
  label(ctx, 'click, or press Enter — the garden is yours', cx, 626, 12, COLORS.inkFaint, 'center', '500');
}

function endScreen(ctx, world, t, view) {
  ctx.fillStyle = 'rgba(40,30,14,0.34)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;
  const totals = world.finalTotals();

  fillRR(ctx, cx - 320, 112, 640, 470, 26, 'rgba(251,246,233,0.98)');
  strokeRR(ctx, cx - 320, 112, 640, 470, 26, COLORS.cardEdge, 2);
  fillRR(ctx, cx - 320, 112, 640, 14, 7, COLORS.gold);

  label(ctx, 'SEASON COMPLETE', cx, 168, 14, COLORS.inkFaint, 'center', '800');
  shadowedLabel(ctx, `${SEASON_NAME} has come and gone`, cx, 208, 34, COLORS.ink, 'center', '800');

  // final coins card
  fillRR(ctx, cx - 230, 244, 460, 104, 16, '#fdf2cf');
  strokeRR(ctx, cx - 230, 244, 460, 104, 16, '#efd79a', 2);
  coinsIcon(ctx, cx - 168, 296, 26);
  label(ctx, 'FINAL COINS', cx - 124, 278, 12, '#8a6a1f', 'left', '700');
  label(ctx, `${totals.coins}c`, cx - 124, 310, 40, '#5c3f05', 'left', '800');
  label(ctx, `${totals.harvestedTotal} crops sold`, cx + 210, 282, 13, '#8a6a1f', 'right', '600');
  label(ctx, `${totals.earned}c earned`, cx + 210, 306, 13, '#8a6a1f', 'right', '600');

  // harvest totals row
  label(ctx, 'HARVEST TOTALS', cx, 380, 12, COLORS.inkFaint, 'center', '800');
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const id = CROP_ORDER[i];
    const crop = CROPS[id];
    const bx = cx - 236 + i * 160;
    fillRR(ctx, bx, 396, 148, 66, 12, '#f7f1e3');
    const bob = Math.sin(t * 1.6 + i) * 1.4;
    ctx.save();
    ctx.translate(bx + 36, 430 + bob);
    ctx.scale(0.82, 0.82);
    if (id === 'radish') {
      ctx.fillStyle = crop.leafDark;
      ctx.beginPath();
      ctx.ellipse(0, -12, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, 2, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fdf3ea';
      ctx.beginPath();
      ctx.ellipse(0, 13, 6, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'tomato') {
      ctx.fillStyle = crop.fruit;
      circle(ctx, 0, 0, 14);
      ctx.fillStyle = '#ffd4bd';
      circle(ctx, -4, -5, 4);
      ctx.fillStyle = crop.leafDark;
      ctx.beginPath();
      ctx.ellipse(0, -13, 8, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = crop.fruitDark;
      ctx.beginPath();
      ctx.ellipse(0, 2, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(-1, 1, 15.5, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = crop.fruitDark;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 1, 5, 11, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    ctx.restore();
    label(ctx, `${totals.harvested[id]}`, bx + 82, 422, 20, COLORS.ink, 'left', '800');
    label(ctx, crop.name, bx + 82, 443, 11, COLORS.inkSoft, 'left', '600');
  }

  const note = totals.coins >= 120 ? 'A storied gardener. The stall sets out your best table yet.' : totals.coins >= 70 ? 'A green-thumbed season. The market knew your name.' : 'Seeds, sun and patience — next Spring runs deeper.';
  label(ctx, note, cx, 500, 13, COLORS.inkSoft, 'center', '500');

  fillRR(ctx, END_BTN.x + 2, END_BTN.y + 4, END_BTN.w, END_BTN.h, 12, 'rgba(115,60,25,0.18)');
  fillRR(ctx, END_BTN.x, END_BTN.y, END_BTN.w, END_BTN.h, 12, view.hoverRestart ? '#c9683f' : COLORS.rust);
  label(ctx, 'Restart — R', END_BTN.x + END_BTN.w / 2, END_BTN.y + 25, 16, '#fff5e4', 'center', '800');
  label(ctx, `shot ${view.seed}`, cx, 606, 11, COLORS.inkFaint, 'center', '500');
}

// ---------- public API ----------

/**
 * Draw one frame. `view` carries the transient UI state: clock, hover target, active screen,
 * toast and particles. Returns the plot index under the cursor (used by input for hover).
 */
export function render(ctx, world, view) {
  const t = view.time;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  backdrop(ctx, t, world.seed);

  if (view.screen === 'title') {
    titleScreen(ctx, t, world.seed);
    return;
  }

  gardenSign(ctx);
  gardenCard(ctx, world, t, world.seed, view.hoverPlot, view);
  panel(ctx, world, t, view);
  hud(ctx, world, t);
  pops(ctx, world, view);
  toast(ctx, view);

  if (view.screen === 'playing' && view.showCursor) {
    drawCursor(ctx, world.tool, view.mouseX, view.mouseY, view.cursorOk);
  }
  if (view.screen === 'end') endScreen(ctx, world, t, view);
}

/** Fresh per-frame UI state; main.js owns it and keeps it across frames. */
export function createView(seed) {
  return {
    screen: 'title',
    time: 0,
    seed,
    mouseX: null,
    mouseY: null,
    showCursor: false,
    cursorOk: true,
    hoverPlot: -1,
    hoverSeed: -1,
    hoverTool: -1,
    hoverEndDay: false,
    hoverRestart: false,
    pops: [],
    particles: [],
    toast: null,
    shake: 0,
  };
}

/** Spawn a floating label and a small burst at a plot. */
export function spawnPop(view, x, y, text, color, kind = 'spark') {
  view.pops.push({ x, y, text, color, born: view.time, life: 1.1 });
  const palette = kind === 'water'
    ? ['#8fd0f0', '#5fa8d8', '#d8f0fb']
    : kind === 'harvest'
      ? ['#f0b429', '#ffe6a1', '#c98a12', '#fff6d8']
      : kind === 'buy'
        ? ['#f0b429', '#fff1b8']
        : ['#8fba63', '#63b04a', '#d7ecb8'];
  const n = kind === 'harvest' ? 14 : kind === 'water' ? 9 : 7;
  for (let i = 0; i < n; i += 1) {
    view.particles.push({
      x,
      y,
      vx: (R.float() - 0.5) * 70,
      vy: -30 - R.float() * 70,
      r: 2 + R.float() * 3,
      color: R.pick(palette),
      born: view.time,
      life: 0.55 + R.float() * 0.45,
      spin: (R.float() - 0.5) * 8,
      shape: kind === 'harvest' && i % 3 === 0 ? 'leaf' : 'dot',
    });
  }
  if (view.particles.length > 220) view.particles.splice(0, view.particles.length - 220);
  if (view.pops.length > 24) view.pops.splice(0, view.pops.length - 24);
}

export function setToast(view, text) {
  view.toast = { text, born: view.time };
}

export { pointInRect, seedRowRect, seedBuyRect, toolRect, plotRect, END_DAY_RECT, START_BTN, END_BTN, SEED_ROW_STEP };
