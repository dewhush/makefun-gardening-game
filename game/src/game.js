// Sunpatch Garden — a 28-day spring gardening game.
// Plant, water and harvest radishes, tomatoes and pumpkins across
// 3 beds of 4 plots. Sell the harvest, mind the calendar, finish rich.

const W = 1280;
const H = 900;
const SEASON_DAYS = 28;

const CROPS = {
  radish:  { name: "Radish",  growDays: 2, seedCost: 2, sellPrice: 9,  color: "#d94f6a", leaf: "#5da85f" },
  tomato:  { name: "Tomato",  growDays: 4, seedCost: 5, sellPrice: 16, color: "#e4572e", leaf: "#4c9455" },
  pumpkin: { name: "Pumpkin", growDays: 7, seedCost: 9, sellPrice: 34, color: "#ef8f2e", leaf: "#6aa84f" },
};
const CROP_IDS = Object.keys(CROPS);

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stageOf(plot) {
  if (!plot.crop) return "empty";
  const need = CROPS[plot.crop].growDays;
  if (plot.grown >= need) return "mature";
  if (plot.grown >= Math.ceil(need / 2)) return "leafy";
  if (plot.grown >= 1) return "sprout";
  return "seed";
}

function freshWorld(seed) {
  return {
    rng: mulberry(seed || 1),
    day: 1,
    coins: 30,
    earned: 0,
    spent: 0,
    harvestedTotal: 0,
    tool: "plant",
    selectedSeed: "radish",
    seeds: { radish: 4, tomato: 2, pumpkin: 1 },
    basket: { radish: 0, tomato: 0, pumpkin: 0 },
    plots: Array.from({ length: 12 }, () => ({ crop: null, grown: 0, water: 0 })),
    gameOver: false,
    message: "Pick a seed, click a plot to plant. Water daily!",
  };
}

function endDay(world) {
  if (world.gameOver) return;
  for (const plot of world.plots) {
    if (plot.crop && plot.water > 0) plot.grown += 1;
    plot.water = Math.max(0, plot.water - 1);
  }
  world.day += 1;
  if (world.day > SEASON_DAYS) {
    world.gameOver = true;
    world.message = "Season complete";
  } else {
    world.message = `Day ${world.day} of ${SEASON_DAYS} — water your crops`;
  }
}

function clickPlot(world, index) {
  if (world.gameOver) return;
  const plot = world.plots[index];
  if (world.tool === "plant") {
    if (plot.crop) { world.message = "That plot is taken"; return; }
    const id = world.selectedSeed;
    if (world.seeds[id] <= 0) { world.message = `No ${CROPS[id].name} seeds — buy more`; return; }
    world.seeds[id] -= 1;
    plot.crop = id; plot.grown = 0; plot.water = 1;
    world.message = `Planted ${CROPS[id].name}`;
  } else if (world.tool === "water") {
    plot.water = 2;
    world.message = "Watered";
  } else if (world.tool === "harvest") {
    if (plot.crop && stageOf(plot) === "mature") {
      world.basket[plot.crop] += 1;
      world.harvestedTotal += 1;
      world.message = `Harvested ${CROPS[plot.crop].name}`;
      plot.crop = null; plot.grown = 0; plot.water = 0;
    } else {
      world.message = "Not ready yet";
    }
  }
}

function buySeed(world, id) {
  const cost = CROPS[id].seedCost;
  if (world.coins < cost) { world.message = "Not enough coins"; return; }
  world.coins -= cost; world.spent += cost;
  world.seeds[id] += 1;
  world.selectedSeed = id;
  world.message = `Bought ${CROPS[id].name} seed`;
}

function sellBasket(world) {
  let total = 0;
  for (const id of CROP_IDS) {
    total += world.basket[id] * CROPS[id].sellPrice;
    world.basket[id] = 0;
  }
  if (total === 0) { world.message = "Basket is empty"; return; }
  world.coins += total; world.earned += total;
  world.message = `Sold harvest for ${total}c`;
}

// ---- shot states (deterministic, for screenshots) ----
function applyShot(world, view, shot) {
  if (shot === "start") { view.screen = "title"; return; }
  if (shot === "play") {
    world.day = 9; world.coins = 47; world.earned = 61; world.spent = 29;
    world.harvestedTotal = 7;
    world.seeds = { radish: 5, tomato: 3, pumpkin: 2 };
    world.basket = { radish: 4, tomato: 2, pumpkin: 1 };
    const put = (i, crop, grown, water) => { world.plots[i] = { crop, grown, water }; };
    put(0, "radish", 2, 1); put(1, "radish", 1, 2); put(2, "pumpkin", 7, 0);
    put(4, "tomato", 4, 1); put(5, "tomato", 3, 2); put(6, "pumpkin", 5, 2);
    put(7, "radish", 0, 2); put(8, "pumpkin", 1, 0); put(9, "tomato", 1, 1);
    put(10, "pumpkin", 7, 1);
    world.tool = "water"; world.selectedSeed = "tomato";
    world.message = "Mature crops glow gold — harvest them";
    view.screen = "playing";
    return;
  }
  if (shot === "end") {
    world.day = SEASON_DAYS + 1; world.gameOver = true;
    world.coins = 118; world.earned = 118; world.spent = 74; world.harvestedTotal = 15;
    world.seeds = { radish: 2, tomato: 1, pumpkin: 0 };
    world.basket = { radish: 9, tomato: 4, pumpkin: 2 };
    const put = (i, crop, grown, water) => { world.plots[i] = { crop, grown, water }; };
    put(0, "radish", 2, 0); put(1, "tomato", 4, 0); put(2, "pumpkin", 7, 0);
    put(4, "tomato", 3, 0); put(6, "pumpkin", 5, 0); put(8, "pumpkin", 7, 0);
    put(9, "radish", 1, 0); put(10, "tomato", 2, 0);
    world.message = "Season complete";
    view.screen = "end";
  }
}

// ---- rendering ----
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function roundRect(x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function text(str, x, y, size, color, align = "left", bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? "bold " : ""}${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

function drawCrop(plot, cx, cy, s) {
  const stage = stageOf(plot);
  if (stage === "empty") {
    text("+ empty", cx, cy + 6, 18, "#c9b18c", "center");
    return;
  }
  const crop = CROPS[plot.crop];
  if (stage === "seed") {
    ctx.fillStyle = "#8a6b45";
    ctx.beginPath(); ctx.ellipse(cx, cy + 14 * s, 30 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
    text("seeded", cx, cy + 40 * s, 14, "#e8d9b8", "center");
    return;
  }
  // stem + leaves
  ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.moveTo(cx, cy + 18 * s); ctx.lineTo(cx, cy - 16 * s); ctx.stroke();
  ctx.fillStyle = crop.leaf;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + dir * 16 * s, cy - 8 * s, 16 * s, 8 * s, dir * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === "mature") {
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(cx, cy - 26 * s, 15 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#f5c542"; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.arc(cx, cy - 26 * s, 20 * s, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawPlot(world, index, x, y, w, h) {
  const plot = world.plots[index];
  const wet = plot.water > 0;
  roundRect(x, y, w, h, 14, wet ? "#6d5136" : "#8a6b45");
  ctx.strokeStyle = "#5d4630"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
  // soil rows
  ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(x + 10, y + (h / 4) * i); ctx.lineTo(x + w - 10, y + (h / 4) * i); ctx.stroke();
  }
  drawCrop(plot, x + w / 2, y + h / 2, 1.1);
  if (plot.crop) {
    const need = CROPS[plot.crop].growDays;
    const frac = Math.min(1, plot.grown / need);
    roundRect(x + 12, y + h - 18, w - 24, 8, 4, "rgba(0,0,0,.35)");
    roundRect(x + 12, y + h - 18, (w - 24) * frac, 8, 4, stageOf(plot) === "mature" ? "#f5c542" : "#7fc4e8");
    text(CROPS[plot.crop].name, x + w - 10, y + 22, 15, "#fff3d6", "right", true);
    if (stageOf(plot) === "mature") text(`${CROPS[plot.crop].sellPrice}c`, x + 10, y + 22, 15, "#f5c542", "left", true);
    else text(`${need - plot.grown}d`, x + 10, y + 22, 14, "#e8d9b8", "left");
  }
  // water drops
  ctx.fillStyle = "#7fc4e8";
  for (let i = 0; i < plot.water; i++) {
    ctx.beginPath(); ctx.arc(x + 16 + i * 14, y + h - 30, 5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHeader(world) {
  text("SUNPATCH", 40, 58, 34, "#4a3b26", "left", true);
  text("GARDEN", 40, 94, 34, "#c0532f", "left", true);
  // calendar strip
  roundRect(250, 30, 560, 74, 12, "#fff8e8");
  ctx.strokeStyle = "#d9c9a3"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(250, 30, 560, 74, 12); ctx.stroke();
  text(`DAY ${Math.min(world.day, SEASON_DAYS)}`, 272, 62, 22, "#4a3b26", "left", true);
  text(`Spring · day ${Math.min(world.day, SEASON_DAYS)} of ${SEASON_DAYS}`, 272, 90, 16, "#8a7a5a");
  for (let i = 0; i < SEASON_DAYS; i++) {
    const cx = 430 + i * 13.4;
    ctx.fillStyle = i < world.day - 1 ? "#c0532f" : i === world.day - 1 ? "#f5c542" : "#e3d5b5";
    ctx.beginPath(); ctx.arc(cx, 52, i === world.day - 1 ? 7 : 5, 0, Math.PI * 2); ctx.fill();
  }
  roundRect(850, 30, 190, 74, 12, "#eaf6df");
  text("SPRING BONUS", 868, 56, 14, "#5d7a3a", "left", true);
  text("Radish +50%", 868, 84, 22, "#3f6212", "left", true);
  text("COINS", 1080, 52, 14, "#8a7a5a", "left", true);
  ctx.fillStyle = "#f5c542";
  ctx.beginPath(); ctx.arc(1092, 76, 13, 0, Math.PI * 2); ctx.fill();
  text(`${world.coins}c`, 1114, 86, 30, "#4a3b26", "left", true);
  text("SEASON LEFT", 1080, 116, 12, "#8a7a5a", "left", true);
  text(`${Math.max(0, SEASON_DAYS - world.day + 1)} days`, 1180, 116, 16, "#4a3b26", "left", true);
  const toolHint = { plant: "Planting: click a plot", water: "Watering can in hand: click a plot", harvest: "Harvesting: click a gold crop" }[world.tool];
  text(toolHint, 850, 132, 14, "#8a7a5a", "left", true);
}

function drawSide(world) {
  const x = 880, y = 140, w = 360;
  roundRect(x, y, w, 560, 16, "#fff8e8");
  ctx.strokeStyle = "#d9c9a3"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, 560, 16); ctx.stroke();
  text("SEED TIN", x + 20, y + 36, 18, "#4a3b26", "left", true);
  text("click a seed to select · + to buy", x + w - 20, y + 36, 12, "#a08c66", "right");
  CROP_IDS.forEach((id, i) => {
    const c = CROPS[id];
    const ry = y + 54 + i * 86;
    const sel = world.selectedSeed === id;
    roundRect(x + 16, ry, w - 32, 74, 12, sel ? "#fdf0c2" : "#ffffff");
    ctx.strokeStyle = sel ? "#f5c542" : "#e3d5b5"; ctx.lineWidth = sel ? 3 : 2;
    ctx.beginPath(); ctx.roundRect(x + 16, ry, w - 32, 74, 12); ctx.stroke();
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(x + 48, ry + 37, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.leaf;
    ctx.beginPath(); ctx.ellipse(x + 48, ry + 18, 9, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    text(c.name, x + 76, ry + 32, 20, "#4a3b26", "left", true);
    text(`${c.growDays}d · sells ${c.sellPrice}c`, x + 76, ry + 56, 14, "#8a7a5a");
    text(`${world.seeds[id]}`, x + w - 96, ry + 34, 24, "#4a3b26", "right", true);
    text("seeds", x + w - 96, ry + 56, 12, "#a08c66", "right");
    roundRect(x + w - 82, ry + 18, 58, 38, 10, "#ffffff");
    ctx.strokeStyle = "#f5c542"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x + w - 82, ry + 18, 58, 38, 10); ctx.stroke();
    text(`+ ${c.seedCost}c`, x + w - 53, ry + 43, 16, "#b8860b", "center", true);
  });
  const by = y + 54 + 3 * 86 + 14;
  text("HARVEST BASKET", x + 20, by + 20, 16, "#4a3b26", "left", true);
  const counts = CROP_IDS.map((id) => `${CROPS[id].name} ${world.basket[id]}`).join(" · ");
  text(counts, x + 20, by + 46, 15, "#8a7a5a");
  roundRect(x + 16, by + 58, w - 32, 44, 10, "#eaf6df");
  text("SELL BASKET", x + w / 2, by + 87, 18, "#3f6212", "center", true);
  // tools
  const ty = by + 118;
  text("TOOLS", x + 20, ty + 18, 16, "#4a3b26", "left", true);
  const tools = [["plant", "Plant", "Q"], ["water", "Water", "W"], ["harvest", "Harvest", "E"]];
  tools.forEach(([id, label, key], i) => {
    const tx = x + 16 + i * 112;
    const active = world.tool === id;
    roundRect(tx, ty + 28, 104, 54, 12, active ? "#57a773" : "#ffffff");
    ctx.strokeStyle = active ? "#3f7d55" : "#e3d5b5"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(tx, ty + 28, 104, 54, 12); ctx.stroke();
    text(label, tx + 52, ty + 60, 18, active ? "#ffffff" : "#4a3b26", "center", true);
    text(key, tx + 92, ty + 44, 12, active ? "#dff5e6" : "#a08c66", "center", true);
  });
  roundRect(x + 16, ty + 94, w - 32, 58, 12, "#c0532f");
  text("END DAY", x + 36, ty + 120, 22, "#ffffff", "left", true);
  text("Space", x + 36, ty + 142, 13, "#ffd9c9");
  text(`night falls · day ${Math.min(world.day + 1, SEASON_DAYS)}`, x + w - 36, ty + 128, 14, "#ffd9c9", "right");
}

function drawPlaying(world) {
  drawHeader(world);
  // grass
  ctx.fillStyle = "#b7dd8a";
  ctx.fillRect(0, 760, W, 140);
  ctx.fillStyle = "#a3cf74";
  for (let i = 0; i < 60; i++) {
    const gx = (i * 173) % W;
    ctx.fillRect(gx, 770 + (i * 37) % 110, 3, 12);
  }
  const bedX = 60, bedY = 150, plotW = 180, plotH = 150, gap = 14;
  for (let bed = 0; bed < 3; bed++) {
    const by = bedY + bed * (plotH + 52);
    roundRect(bedX - 14, by - 30, plotW * 4 + gap * 3 + 28, plotH + 46, 16, "#a9805a");
    text(`BED ${bed + 1}`, bedX, by - 8, 15, "#fff3d6", "left", true);
    for (let col = 0; col < 4; col++) {
      drawPlot(world, bed * 4 + col, bedX + col * (plotW + gap), by, plotW, plotH);
    }
  }
  drawSide(world);
  text(world.message, 60, 742, 18, "#6b5a3e", "left", true);
}

function drawTitle(world) {
  drawPlaying(world);
  ctx.fillStyle = "rgba(60,45,20,.55)";
  ctx.fillRect(0, 0, W, H);
  roundRect(340, 240, 600, 380, 20, "#fff8e8");
  text("SUNPATCH GARDEN", W / 2, 330, 44, "#4a3b26", "center", true);
  text("Plant · Water · Harvest · Sell", W / 2, 372, 22, "#c0532f", "center", true);
  text("28 days of spring. Three beds, three crops,", W / 2, 424, 19, "#6b5a3e", "center");
  text("one watering can. Finish the season rich.", W / 2, 452, 19, "#6b5a3e", "center");
  roundRect(490, 500, 300, 64, 14, "#57a773");
  text("START SEASON", W / 2, 542, 24, "#ffffff", "center", true);
}

function drawEnd(world) {
  drawPlaying(world);
  ctx.fillStyle = "rgba(60,45,20,.55)";
  ctx.fillRect(0, 0, W, H);
  roundRect(340, 220, 600, 440, 20, "#fff8e8");
  text("SEASON COMPLETE", W / 2, 300, 40, "#4a3b26", "center", true);
  text(`Coins: ${world.coins}c`, W / 2, 360, 26, "#b8860b", "center", true);
  text(`Earned ${world.earned}c · Spent ${world.spent}c`, W / 2, 400, 19, "#6b5a3e", "center");
  text(`Harvested ${world.harvestedTotal} crops`, W / 2, 432, 19, "#6b5a3e", "center");
  text(`Basket left: ${CROP_IDS.map((id) => `${CROPS[id].name} ${world.basket[id]}`).join(" · ")}`, W / 2, 464, 17, "#8a7a5a", "center");
  roundRect(490, 520, 300, 64, 14, "#57a773");
  text("PLAY AGAIN", W / 2, 562, 24, "#ffffff", "center", true);
}

// ---- input ----
const view = { screen: "title" };
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 1);
let world = freshWorld(seed);
applyShot(world, view, params.get("shot"));

function render() {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#fbf6e9";
  ctx.fillRect(0, 0, W, H);
  if (view.screen === "title") drawTitle(world);
  else if (view.screen === "end" || world.gameOver) drawEnd(world);
  else drawPlaying(world);
}

function plotAt(mx, my) {
  const bedX = 60, bedY = 150, plotW = 180, plotH = 150, gap = 14;
  for (let bed = 0; bed < 3; bed++) {
    const by = bedY + bed * (plotH + 52);
    for (let col = 0; col < 4; col++) {
      const x = bedX + col * (plotW + gap);
      if (mx >= x && mx <= x + plotW && my >= by && my <= by + plotH) return bed * 4 + col;
    }
  }
  return -1;
}

canvas.addEventListener("click", (ev) => {
  const rect = canvas.getBoundingClientRect();
  const mx = ((ev.clientX - rect.left) / rect.width) * W;
  const my = ((ev.clientY - rect.top) / rect.height) * H;
  if (view.screen === "title") {
    if (mx >= 490 && mx <= 790 && my >= 500 && my <= 564) { view.screen = "playing"; render(); }
    return;
  }
  if (view.screen === "end" || world.gameOver) {
    if (mx >= 490 && mx <= 790 && my >= 520 && my <= 584) {
      world = freshWorld(seed + 1); view.screen = "playing"; render();
    }
    return;
  }
  const idx = plotAt(mx, my);
  if (idx >= 0) { clickPlot(world, idx); render(); return; }
  // side panel
  const x = 880, y = 140, w = 360;
  CROP_IDS.forEach((id, i) => {
    const ry = y + 54 + i * 86;
    if (mx >= x + w - 82 && mx <= x + w - 24 && my >= ry + 18 && my <= ry + 56) buySeed(world, id);
    else if (mx >= x + 16 && mx <= x + w - 32 && my >= ry && my <= ry + 74) { world.selectedSeed = id; world.tool = "plant"; }
  });
  const by = y + 54 + 3 * 86 + 14;
  if (mx >= x + 16 && mx <= x + w - 16 && my >= by + 58 && my <= by + 102) sellBasket(world);
  const ty = by + 118;
  [["plant"], ["water"], ["harvest"]].forEach(([id], i) => {
    const tx = x + 16 + i * 112;
    if (mx >= tx && mx <= tx + 104 && my >= ty + 28 && my <= ty + 82) world.tool = id;
  });
  if (mx >= x + 16 && mx <= x + w - 16 && my >= ty + 94 && my <= ty + 152) {
    endDay(world);
    if (world.gameOver) view.screen = "end";
  }
  render();
});

window.addEventListener("keydown", (ev) => {
  if (view.screen !== "playing") return;
  if (ev.key === "q" || ev.key === "Q") world.tool = "plant";
  else if (ev.key === "w" || ev.key === "W") world.tool = "water";
  else if (ev.key === "e" || ev.key === "E") world.tool = "harvest";
  else if (ev.key === " ") { ev.preventDefault(); endDay(world); if (world.gameOver) view.screen = "end"; }
  else if (ev.key >= "1" && ev.key <= "3") world.selectedSeed = CROP_IDS[Number(ev.key) - 1];
  else if (ev.key === "s" || ev.key === "S") sellBasket(world);
  else if (ev.key === "b" || ev.key === "B") buySeed(world, world.selectedSeed);
  render();
});

render();
