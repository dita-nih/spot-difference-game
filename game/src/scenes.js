// scenes.js — procedural painters for the ten Twinlight scenes.
// Each painter draws one 560x400 picture from a variant object: the left
// panel uses defaults, the right panel passes mutation overrides, so the two
// panels are identical except where a difference says otherwise. Decorative
// scatter comes from a seeded rng rebuilt per panel, keeping panels in sync.

export const SCENES = [
  { id: 'harbor', name: 'Harbor Dawn', paint: paintHarborDawn },
  { id: 'market', name: 'Market Morning', paint: paintMarketMorning },
  { id: 'forest', name: 'Forest Camp', paint: paintForestCamp },
  { id: 'kitchen', name: 'Kitchen Nook', paint: paintKitchenNook },
  { id: 'garden', name: 'Garden Party', paint: paintGardenParty },
  { id: 'beach', name: 'Beach Day', paint: paintBeachDay },
  { id: 'library', name: 'Library Corner', paint: paintLibraryCorner },
  { id: 'winter', name: 'Winter Village', paint: paintWinterVillage },
  { id: 'space', name: 'Space Dock', paint: paintSpaceDock },
  { id: 'festival', name: 'Festival Night', paint: paintFestivalNight },
];

// ---------- shared primitives ----------
function sky(ctx, top, mid, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, 400);
  g.addColorStop(0, top); g.addColorStop(0.6, mid); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 560, 400);
}
function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function rect(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
function tri(ctx, x1, y1, x2, y2, x3, y3, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
}
function line(ctx, x1, y1, x2, y2, color, w = 2) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function cloud(ctx, x, y, s, color = 'rgba(255,255,255,0.92)') {
  ellipse(ctx, x, y, 34 * s, 15 * s, color);
  ellipse(ctx, x - 22 * s, y + 5 * s, 22 * s, 11 * s, color);
  ellipse(ctx, x + 24 * s, y + 5 * s, 24 * s, 12 * s, color);
}
function sun(ctx, x, y, r, rays = true) {
  if (rays) {
    ctx.strokeStyle = 'rgba(255,190,60,0.55)'; ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      line(ctx, x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5),
        x + Math.cos(a) * (r + 15), y + Math.sin(a) * (r + 15), 'rgba(255,190,60,0.55)', 4);
    }
  }
  circle(ctx, x, y, r, '#ffd94d'); circle(ctx, x, y, r * 0.78, '#ffe98a');
}
function gull(ctx, x, y, s = 1, color = '#ffffff') {
  ctx.strokeStyle = color; ctx.lineWidth = 2.4 * s; ctx.beginPath();
  ctx.arc(x - 7 * s, y, 7 * s, Math.PI * 1.15, Math.PI * 1.95);
  ctx.arc(x + 7 * s, y, 7 * s, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();
}
function star(ctx, x, y, r, color = '#fff6c9') {
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}
function tree(ctx, x, y, s, leaf = '#4e9e4e') {
  rect(ctx, x - 4 * s, y - 26 * s, 8 * s, 26 * s, '#7a5230');
  circle(ctx, x, y - 44 * s, 20 * s, leaf);
  circle(ctx, x - 14 * s, y - 30 * s, 13 * s, leaf);
  circle(ctx, x + 14 * s, y - 30 * s, 13 * s, leaf);
}
function pine(ctx, x, y, s, color = '#2e6b46') {
  rect(ctx, x - 3 * s, y - 14 * s, 6 * s, 14 * s, '#6b4630');
  tri(ctx, x - 20 * s, y - 12 * s, x + 20 * s, y - 12 * s, x, y - 44 * s, color);
  tri(ctx, x - 16 * s, y - 32 * s, x + 16 * s, y - 32 * s, x, y - 62 * s, color);
  tri(ctx, x - 12 * s, y - 50 * s, x + 12 * s, y - 50 * s, x, y - 78 * s, color);
}
function house(ctx, x, y, w, h, wall, roof) {
  rect(ctx, x, y - h, w, h, wall);
  tri(ctx, x - 6, y - h, x + w + 6, y - h, x + w / 2, y - h - h * 0.55, roof);
  rect(ctx, x + w / 2 - 8, y - 26, 16, 26, '#6b4630');
}
function windowRect(ctx, x, y, w, h, lit) {
  rect(ctx, x, y, w, h, lit ? '#ffe9a3' : '#9fc4d8');
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  line(ctx, x + w / 2, y, x + w / 2, y + h, '#5a4632', 1.5);
}
function cat(ctx, x, y, s = 1, color = '#e8873d') {
  ellipse(ctx, x, y, 16 * s, 9 * s, color);
  circle(ctx, x + 14 * s, y - 6 * s, 8 * s, color);
  tri(ctx, x + 8 * s, y - 12 * s, x + 12 * s, y - 19 * s, x + 15 * s, y - 12 * s, color);
  tri(ctx, x + 15 * s, y - 12 * s, x + 19 * s, y - 19 * s, x + 21 * s, y - 11 * s, color);
  ctx.strokeStyle = color; ctx.lineWidth = 3 * s; ctx.beginPath();
  ctx.arc(x - 18 * s, y - 6 * s, 8 * s, Math.PI * 0.6, Math.PI * 1.7); ctx.stroke();
  circle(ctx, x + 16 * s, y - 7 * s, 1.6 * s, '#2b2b2b');
}
function flower(ctx, x, y, s, petal) {
  line(ctx, x, y, x, y - 10 * s, '#3d8b3d', 2);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    circle(ctx, x + Math.cos(a) * 4 * s, y - 12 * s + Math.sin(a) * 4 * s, 3.4 * s, petal);
  }
  circle(ctx, x, y - 12 * s, 2.6 * s, '#ffd94d');
}
function flag(ctx, x, y, color, flip = false) {
  line(ctx, x, y, x, y - 22, '#5a4632', 2);
  tri(ctx, x, y - 22, x + (flip ? -16 : 16), y - 17, x, y - 12, color);
}
function boat(ctx, x, y, s, hull, sail) {
  tri(ctx, x - 26 * s, y, x + 26 * s, y, x + 16 * s, y + 13 * s, hull);
  rect(ctx, x - 26 * s, y - 3 * s, 52 * s, 4 * s, hull);
  line(ctx, x, y, x, y - 38 * s, '#5a4632', 2.4 * s);
  tri(ctx, x + 2 * s, y - 37 * s, x + 2 * s, y - 4 * s, x + 20 * s, y - 4 * s, sail);
  tri(ctx, x - 2 * s, y - 30 * s, x - 2 * s, y - 4 * s, x - 14 * s, y - 4 * s, sail);
}
function clockFace(ctx, x, y, r, hour) {
  circle(ctx, x, y, r, '#fff8e7');
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  const a = ((hour % 12) / 12) * Math.PI * 2 - Math.PI / 2;
  line(ctx, x, y, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, '#2b2b2b', 3);
  line(ctx, x, y, x, y - r * 0.78, '#2b2b2b', 2);
  circle(ctx, x, y, 2.5, '#2b2b2b');
}
function moon(ctx, x, y, r, phase) {
  circle(ctx, x, y, r, '#f5efce');
  if (phase === 'crescent') circle(ctx, x + r * 0.55, y - r * 0.2, r * 0.85, 'rgba(20,26,54,0.0)');
}
function scatterStars(ctx, rng, n, maxY = 180) {
  for (let i = 0; i < n; i++) {
    const x = rng() * 560, y = rng() * maxY, r = 1 + rng() * 2.2;
    circle(ctx, x, y, r, `rgba(255,246,201,${0.5 + rng() * 0.5})`);
  }
}

// ---------- texture / depth helpers (v2 polish layer) ----------
// Soft contact shadow under large objects so scenes feel grounded.
function shadow(ctx, x, y, rx, ry, a = 0.16) {
  ellipse(ctx, x, y, rx, ry, `rgba(28,22,14,${a})`);
}
// Radial glow (lamps, moon, sun, nebulae).
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
// Four-point sparkles (water glitter, snow, star twinkle).
function sparkles(ctx, rng, n, x0, x1, y0, y1, color = 'rgba(255,255,255,0.8)', s = 5) {
  ctx.strokeStyle = color; ctx.lineWidth = 1.6;
  for (let i = 0; i < n; i++) {
    const x = x0 + rng() * (x1 - x0), y = y0 + rng() * (y1 - y0), r = s * (0.5 + rng() * 0.7);
    ctx.beginPath();
    ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
  }
}
// Short horizontal dashes = sun glitter path on water.
function waterGlitter(ctx, rng, cx, y0, y1, n, spread = 26) {
  ctx.strokeStyle = 'rgba(255,236,170,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const y = y0 + rng() * (y1 - y0);
    const w = 6 + rng() * 16;
    const x = cx + (rng() - 0.5) * spread * 2 * (0.4 + (y - y0) / (y1 - y0));
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.stroke();
  }
}
// Grass tufts: little three-blade fans.
function grassTufts(ctx, rng, n, x0, x1, y0, y1, color = '#3f8f43') {
  ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = x0 + rng() * (x1 - x0), y = y0 + rng() * (y1 - y0), h = 6 + rng() * 6;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 3, y - h);
    ctx.moveTo(x, y); ctx.lineTo(x, y - h - 2);
    ctx.moveTo(x, y); ctx.lineTo(x + 3, y - h);
    ctx.stroke();
  }
}
// Speckle texture inside a rect (stone, sand, soil).
function speckle(ctx, rng, x, y, w, h, n, color, rMax = 2.4) {
  for (let i = 0; i < n; i++) {
    circle(ctx, x + rng() * w, y + rng() * h, 0.8 + rng() * rMax, color);
  }
}
// Wood grain: a few wavy darker lines across a plank area.
function woodGrain(ctx, rng, x, y, w, h, n = 4) {
  ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < n; i++) {
    const yy = y + (h / (n + 1)) * (i + 1) + (rng() - 0.5) * 3;
    ctx.beginPath(); ctx.moveTo(x + 2, yy);
    ctx.quadraticCurveTo(x + w / 2, yy + (rng() - 0.5) * 5, x + w - 2, yy); ctx.stroke();
  }
}
// Stone cracks: short jagged polylines.
function cracks(ctx, rng, x, y, w, h, n = 5) {
  ctx.strokeStyle = 'rgba(60,45,28,0.45)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < n; i++) {
    let px = x + rng() * w, py = y + rng() * h * 0.4;
    ctx.beginPath(); ctx.moveTo(px, py);
    for (let s = 0; s < 3; s++) { px += (rng() - 0.5) * 14; py += 8 + rng() * 10; ctx.lineTo(px, py); }
    ctx.stroke();
  }
}
// Smoke curl: stacked soft puffs drifting up.
function smoke(ctx, x, y, n = 4, s = 1) {
  for (let i = 0; i < n; i++) {
    circle(ctx, x + i * 4 * s, y - i * 11 * s, (5 + i * 2.2) * s, `rgba(255,255,255,${0.55 - i * 0.1})`);
  }
}
// Bush: clustered circles with tiny blossom dots.
function bush(ctx, x, y, s, leaf = '#4e9e4e', blossom = '#e87ab0') {
  circle(ctx, x, y, 16 * s, leaf);
  circle(ctx, x - 13 * s, y + 4 * s, 11 * s, leaf);
  circle(ctx, x + 13 * s, y + 4 * s, 11 * s, leaf);
  circle(ctx, x - 6 * s, y - 4 * s, 2.2 * s, blossom);
  circle(ctx, x + 7 * s, y - 2 * s, 2.2 * s, blossom);
  circle(ctx, x + 1 * s, y + 5 * s, 2 * s, blossom);
}

// ---------- v3 richness helpers ----------
// Deterministic hash scatter: positions depend only on the index, never on
// the panel rng, so decorative density is byte-identical in both panels.
function hash01(i, salt = 0) {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function layeredClouds(ctx, salt, n, yMax, tint = 'rgba(255,255,255,0.9)') {
  for (let i = 0; i < n; i++) {
    const x = 30 + hash01(i, salt) * 500, y = 24 + hash01(i, salt + 1) * yMax;
    cloud(ctx, x, y, 0.45 + hash01(i, salt + 2) * 0.5, tint);
  }
}
function birdFlock(ctx, salt, n, yBase, color = '#ffffff') {
  for (let i = 0; i < n; i++) {
    gull(ctx, 40 + hash01(i, salt) * 480, yBase + hash01(i, salt + 1) * 46,
      0.45 + hash01(i, salt + 2) * 0.4, color);
  }
}
function flowerBed(ctx, salt, x0, x1, y, n, cols) {
  for (let i = 0; i < n; i++) {
    const x = x0 + hash01(i, salt) * (x1 - x0);
    flower(ctx, x, y + hash01(i, salt + 1) * 16, 0.8 + hash01(i, salt + 2) * 0.5, cols[i % cols.length]);
  }
}
function foregroundGrass(ctx, salt, y0, color = '#3f8f43', n = 22) {
  ctx.strokeStyle = color; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = 8 + hash01(i, salt) * 544, y = y0 + hash01(i, salt + 1) * 22, h = 10 + hash01(i, salt + 2) * 12;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 4, y - h);
    ctx.moveTo(x, y); ctx.lineTo(x + 1, y - h - 3);
    ctx.moveTo(x, y); ctx.lineTo(x + 5, y - h);
    ctx.stroke();
  }
}
function foregroundRocks(ctx, salt, y, n = 6, color = '#8a95a8') {
  for (let i = 0; i < n; i++) {
    const x = 20 + hash01(i, salt) * 520, r = 7 + hash01(i, salt + 1) * 10;
    ellipse(ctx, x, y + hash01(i, salt + 2) * 14, r, r * 0.55, color);
    ellipse(ctx, x - r * 0.3, y + hash01(i, salt + 2) * 14 - r * 0.25, r * 0.5, r * 0.28, 'rgba(255,255,255,0.35)');
  }
}
function buntingLayer(ctx, x0, x1, y, sag, cols, n = 9) {
  ctx.strokeStyle = 'rgba(90,70,50,0.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0, y);
  ctx.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); ctx.stroke();
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const x = x0 + t * (x1 - x0), yy = y + Math.sin(t * Math.PI) * sag;
    tri(ctx, x - 8, yy, x + 8, yy, x, yy + 16, cols[i % cols.length]);
  }
}
function lanternString(ctx, x0, x1, y, sag, n = 7) {
  ctx.strokeStyle = 'rgba(90,70,50,0.8)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(x0, y);
  ctx.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); ctx.stroke();
  const cols = ['#e84c3d', '#ffd94d', '#e87ab0', '#7fd0e8'];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const x = x0 + t * (x1 - x0), yy = y + Math.sin(t * Math.PI) * sag;
    glow(ctx, x, yy + 10, 13, 'rgba(255,220,130,0.35)');
    ellipse(ctx, x, yy + 10, 7, 9, cols[i % cols.length]);
    rect(ctx, x - 3, yy, 6, 3, '#5a4632');
  }
}
function cobbleRows(ctx, salt, y0, rows = 3) {
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < 12; i++) {
      const x = 16 + i * 46 + hash01(i + r * 20, salt) * 16;
      ellipse(ctx, x, y0 + r * 22, 17, 6, 'rgba(165,130,78,0.4)');
      ellipse(ctx, x - 4, y0 + r * 22 - 2, 8, 2.6, 'rgba(255,240,200,0.35)');
    }
  }
}
function crateStack(ctx, x, y, cols = ['#b07f45', '#c08d4e']) {
  shadow(ctx, x + 16, y + 4, 26, 4, 0.18);
  rect(ctx, x, y - 22, 32, 24, cols[0]); rect(ctx, x, y - 14, 32, 5, 'rgba(90,60,30,0.5)');
  rect(ctx, x + 5, y - 42, 24, 20, cols[1]); rect(ctx, x + 5, y - 35, 24, 4, 'rgba(90,60,30,0.45)');
  circle(ctx, x + 11, y - 45, 5, '#e84c3d'); circle(ctx, x + 20, y - 46, 5, '#f59b3d'); circle(ctx, x + 16, y - 50, 5, '#57b84c');
}

// ---------- 1. Harbor Dawn ----------
function paintHarborDawn(ctx, v, rng) {
  sky(ctx, '#6fc0e8', '#c4e9f4', '#ffe0ac');
  glow(ctx, 492, 58, 74, 'rgba(255,205,90,0.5)');
  sun(ctx, 492, 58, v.sunSize ?? 22);
  cloud(ctx, 120, 60, 1); cloud(ctx, 330 + (v.cloudShift ?? 0), 66, 1.15); cloud(ctx, 460, 110, 0.8);
  cloud(ctx, 210, 38, 0.6, 'rgba(255,255,255,0.75)');
  gull(ctx, 200, 90); gull(ctx, 240, 110, 0.8); gull(ctx, 90, 130, 0.9); gull(ctx, 300, 132, 0.65);
  // same gull in both panels: faint and distant by default, bold when changed
  if (v.extraGull) gull(ctx, 452, 84, 1.15);
  else gull(ctx, 452, 84, 0.55, 'rgba(255,255,255,0.55)');
  // distant headland + far sails (depth layer, identical in both panels)
  ctx.fillStyle = 'rgba(70,130,165,0.55)';
  ctx.beginPath(); ctx.moveTo(330, 250); ctx.quadraticCurveTo(420, 222, 560, 244);
  ctx.lineTo(560, 250); ctx.closePath(); ctx.fill();
  boat(ctx, 352, 238, 0.42, 'rgba(90,110,140,0.8)', 'rgba(255,255,255,0.85)');
  boat(ctx, 530, 244, 0.36, 'rgba(90,110,140,0.8)', 'rgba(255,255,255,0.85)');
  // sea
  const g = ctx.createLinearGradient(0, 250, 0, 400);
  g.addColorStop(0, '#42a5cf'); g.addColorStop(0.55, '#2c86b8'); g.addColorStop(1, '#1c6694');
  ctx.fillStyle = g; ctx.fillRect(0, 250, 560, 150);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = 268 + i * 15, x = rng() * 480;
    ctx.beginPath(); ctx.arc(x, y, 14, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 60, y + 6, 11, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  }
  // sun glitter path on the water (variant widens it into a bright lane)
  // fixed dash count so the rng stream stays in sync; the variant widens the lane
  waterGlitter(ctx, rng, 492, 256, 392, 34, (v.sunReflection ?? false) ? 46 : 20);
  sparkles(ctx, rng, 8, 230, 540, 262, 380, 'rgba(255,255,255,0.55)', 4);
  // jumping fish + splash rings
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(320, 322, 12, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
  ctx.beginPath(); ctx.arc(320, 322, 20, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ellipse(ctx, 320, 312, 7, 3.4, '#7fd0e8'); tri(ctx, 326, 312, 332, 308, 332, 316, '#7fd0e8');
  // cliff: layered rock with strata, cracks, speckle and a grassy lip
  ctx.fillStyle = '#9c8461';
  ctx.beginPath();
  ctx.moveTo(0, 262); ctx.lineTo(210, 262); ctx.lineTo(196, 330); ctx.lineTo(204, 400); ctx.lineTo(0, 400);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,95,60,0.5)';
  ctx.beginPath(); ctx.moveTo(0, 300); ctx.lineTo(202, 296); ctx.lineTo(198, 322); ctx.lineTo(0, 326); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 356); ctx.lineTo(200, 350); ctx.lineTo(203, 374); ctx.lineTo(0, 380); ctx.closePath(); ctx.fill();
  speckle(ctx, rng, 4, 268, 196, 126, 46, 'rgba(70,52,30,0.35)');
  speckle(ctx, rng, 4, 268, 196, 126, 26, 'rgba(255,240,200,0.3)', 1.6);
  cracks(ctx, rng, 10, 272, 180, 110, 6);
  ellipse(ctx, 118, 262, 92, 20, '#7fae5e');
  ellipse(ctx, 118, 258, 92, 16, '#8fbf6a');
  grassTufts(ctx, rng, 16, 8, 205, 258, 272, '#4e8f3f');
  // foam where cliff meets sea
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(198, 330); ctx.quadraticCurveTo(214, 340, 202, 356); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(204, 368); ctx.quadraticCurveTo(218, 376, 206, 390); ctx.stroke();
  // wooden stairs down the cliff to the dock
  for (let i = 0; i < 5; i++) rect(ctx, 196 - i * 6, 286 + i * 12, 30, 5, '#8a6a44');
  line(ctx, 224, 282, 196, 348, '#6b4e2e', 3);
  // lighthouse (shadowed base, striped tower, glowing lamp)
  shadow(ctx, 118, 260, 30, 7, 0.25);
  ctx.fillStyle = '#f5f0e2';
  ctx.beginPath(); ctx.moveTo(100, 258); ctx.lineTo(136, 258); ctx.lineTo(129, 150); ctx.lineTo(107, 150); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.07)';
  ctx.beginPath(); ctx.moveTo(118, 258); ctx.lineTo(136, 258); ctx.lineTo(129, 150); ctx.lineTo(118, 150); ctx.closePath(); ctx.fill();
  rect(ctx, 104, 196, 28, 16, '#e84c3d'); rect(ctx, 107, 168, 22, 14, '#e84c3d');
  rect(ctx, 102, 150, 32, 6, '#5a4632');
  rect(ctx, 106, 132, 24, 22, '#3a3a4a');
  if (v.lampOn ?? true) glow(ctx, 118, 143, 30, 'rgba(255,225,120,0.55)');
  circle(ctx, 118, 143, 7, (v.lampOn ?? true) ? '#ffe98a' : '#5a5a6a');
  tri(ctx, 102, 132, 134, 132, 118, 112, '#3a3a4a');
  flag(ctx, 118, 112, v.flagColor ?? '#3d9be8');
  windowRect(ctx, 112, 216, 12, 14, true);
  // cottage with roof variant, flower box, smoke and path
  shadow(ctx, 486, 264, 52, 8, 0.18);
  house(ctx, 440, 262, 92, 62, '#f7e8c9', v.roofColor ?? '#c9573d');
  const cottageLit = (v.cottageWindow ?? '#9fc4d8') === '#ffe9a3';
  windowRect(ctx, 474, 184, 22, 22, cottageLit);
  if (cottageLit) {
    // lit window gains open shutters + a flower box (same window, transformed)
    rect(ctx, 464, 184, 8, 22, '#57b84c'); rect(ctx, 498, 184, 8, 22, '#57b84c');
    rect(ctx, 472, 208, 26, 6, '#a5522f');
    circle(ctx, 477, 207, 3, '#e87ab0'); circle(ctx, 485, 206, 3, '#e84c3d'); circle(ctx, 493, 207, 3, '#ffd94d');
  } else {
    rect(ctx, 466, 184, 6, 22, '#9aa5b8'); rect(ctx, 498, 184, 6, 22, '#9aa5b8');
    rect(ctx, 472, 208, 26, 6, '#8a6a44');
  }
  rect(ctx, 500, 168, 10, 20, '#9a9a9a'); smoke(ctx, 505, 164, 4, 0.8);
  tree(ctx, 420, 262, 1.1); shadow(ctx, 420, 264, 20, 5, 0.18);
  bush(ctx, 536, 258, 0.85); bush(ctx, 448, 260, 0.7, '#57b84c', '#ffd94d');
  for (let i = 0; i < 4; i++) ellipse(ctx, 476 + i * 3, 270 + i * 8, 9 - i, 3.4, 'rgba(150,130,95,0.8)');
  // boats with reflections and wakes
  shadow(ctx, 250, 302, 34, 5, 0.22);
  boat(ctx, 250, 286, 1.15, '#c9573d', v.sailColor ?? '#ffffff');
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(222, 304); ctx.quadraticCurveTo(250, 310, 278, 304); ctx.stroke();
  // the boat is always there: red with sails up, or grey with sails furled
  shadow(ctx, 392, 314, 30, 5, 0.22);
  if (v.redBoat ?? true) boat(ctx, 392, 300, 1.0, '#e84c3d', '#ffe9a3');
  else {
    tri(ctx, 366, 300, 418, 300, 408, 313, '#7d8aa0'); rect(ctx, 366, 297, 52, 4, '#7d8aa0');
    line(ctx, 392, 300, 392, 268, '#5a4632', 2.4);
    rect(ctx, 384, 292, 16, 5, '#9aa5b8'); // furled sail bundle
  }
  boat(ctx, 490, 330, 0.8, '#3d7dc4', '#ffffff');
  // dock planks with grain, mooring posts + sagging rope, pelican
  rect(ctx, 60, 318, 150, 8, '#7a5c38'); woodGrain(ctx, rng, 62, 318, 146, 8, 2);
  for (let i = 0; i < 5; i++) rect(ctx, 68 + i * 34, 318, 6, 26, '#6b4e2e');
  rect(ctx, 64, 306, 7, 14, '#6b4e2e'); rect(ctx, 198, 306, 7, 14, '#6b4e2e');
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(67, 308); ctx.quadraticCurveTo(135, 322, 201, 308); ctx.stroke();
  ellipse(ctx, 67, 300, 8, 5.5, '#ffffff'); circle(ctx, 74, 295, 4, '#ffffff');
  tri(ctx, 77, 295, 90, 298, 77, 300, '#f59b3d');
  // barrels + crates (stripe colour is a subtle variant)
  const barrels = v.barrelCount ?? 3;
  for (let i = 0; i < 3; i++) {
    if (i < barrels) {
      rect(ctx, 52 + i * 26, 316, 20, 26, '#a5713d');
      line(ctx, 52 + i * 26, 324, 72 + i * 26, 324, '#6b4e2e', 2);
      line(ctx, 52 + i * 26, 334, 72 + i * 26, 334, '#6b4e2e', 2);
    } else {
      // third barrel becomes a bucket (same spot, transformed object)
      tri(ctx, 54 + i * 26, 322, 70 + i * 26, 322, 67 + i * 26, 342, '#7d9ec4');
      ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(62 + i * 26, 322, 7, Math.PI, 0); ctx.stroke();
    }
  }
  shadow(ctx, 152, 346, 30, 5, 0.2);
  rect(ctx, 132, 322, 24, 22, '#b07f45'); rect(ctx, 132, 330, 24, 5, v.crateStripe ?? '#e84c3d');
  rect(ctx, 138, 304, 20, 18, '#c08d4e'); rect(ctx, 138, 311, 20, 4, v.crateStripe ?? '#e84c3d');
  woodGrain(ctx, rng, 134, 324, 20, 18, 2);
  // same buoy in both panels: plain red with a band, or blue target-striped
  if ((v.buoyColor ?? '#e84c3d') === '#3d9be8') {
    circle(ctx, 180, 344, 12, '#3d9be8');
    circle(ctx, 180, 344, 8.5, '#ffffff'); circle(ctx, 180, 344, 5, '#3d9be8'); circle(ctx, 180, 344, 2.2, '#ffffff');
  } else {
    circle(ctx, 180, 344, 11, '#e84c3d');
    rect(ctx, 172, 338, 16, 5, '#ffffff');
  }
  shadow(ctx, 180, 356, 12, 3, 0.2);
  // rope is always on the dock: laid straight, or coiled into rings
  if (v.ropeCoil) {
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(300, 350, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(300, 350, 7, 0, Math.PI * 2); ctx.stroke();
  } else {
    // a single loose rope loop on a plank (the coil variant winds it tight)
    rect(ctx, 282, 354, 36, 6, '#8a6a44');
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(300, 348, 13, 6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(312, 350); ctx.quadraticCurveTo(322, 354, 330, 350); ctx.stroke();
  }
  // anchor + lantern post on the grass
  ctx.strokeStyle = '#4a5568'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(36, 292, 5, 0, Math.PI * 2); ctx.stroke();
  line(ctx, 36, 297, 36, 316, '#4a5568', 3.4);
  ctx.beginPath(); ctx.arc(36, 310, 11, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  line(ctx, 168, 262, 168, 232, '#3a3a4a', 3.4);
  glow(ctx, 168, 228, 16, 'rgba(255,225,120,0.5)');
  circle(ctx, 168, 228, 5.5, '#ffe98a'); tri(ctx, 160, 224, 176, 224, 168, 216, '#3a3a4a');
  for (let i = 0; i < 6; i++) flower(ctx, 16 + rng() * 180, 300 + rng() * 80, 0.8, '#e87ab0');
  // v3 density: layered sky, gull flock, cottage fence, foreground pier + rocks
  layeredClouds(ctx, 11, 5, 70);
  birdFlock(ctx, 12, 6, 96);
  for (let i = 0; i < 5; i++) rect(ctx, 404 + i * 16, 248, 4, 14, '#c9a86a');
  rect(ctx, 402, 252, 78, 3, '#c9a86a');
  flowerBed(ctx, 13, 408, 530, 276, 7, ['#e87ab0', '#ffd94d', '#e84c3d']);
  rect(ctx, 0, 378, 240, 22, '#7a5c38'); woodGrain(ctx, rng, 4, 380, 232, 16, 2);
  for (let i = 0; i < 6; i++) rect(ctx, 10 + i * 40, 378, 6, 22, '#6b4e2e');
  rect(ctx, 24, 362, 8, 18, '#6b4e2e'); rect(ctx, 208, 362, 8, 18, '#6b4e2e');
  crateStack(ctx, 150, 378);
  foregroundRocks(ctx, 14, 382, 5, '#7d8aa0');
  flowerBed(ctx, 15, 12, 190, 372, 6, ['#e87ab0', '#ffd94d']);
  sparkles(ctx, rng, 8, 240, 548, 300, 390, 'rgba(255,255,255,0.5)', 3.6);
  // v4: lighthouse light beam sweeping the dawn sky, foam-laced foreground
  // waves and a second gull flock so the sky and sea both feel alive
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffe98a';
  ctx.beginPath(); ctx.moveTo(118, 143); ctx.lineTo(330, 96); ctx.lineTo(330, 168); ctx.closePath(); ctx.fill();
  ctx.restore();
  birdFlock(ctx, 21, 7, 130);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(270 + i * 78, 388, 26, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
  }
  foregroundRocks(ctx, 22, 394, 4, '#5d7086');
  flowerBed(ctx, 23, 408, 545, 292, 6, ['#ffffff', '#e87ab0', '#ffd94d']);
}

// ---------- 2. Market Morning ----------
function paintMarketMorning(ctx, v, rng) {
  sky(ctx, '#84c8ee', '#d2f0f8', '#ffedb8');
  glow(ctx, 70, 58, 62, 'rgba(255,205,90,0.45)');
  sun(ctx, 70, 58, 20); cloud(ctx, 300, 56, 1); cloud(ctx, 470, 84, 0.85);
  cloud(ctx, 180, 40, 0.55, 'rgba(255,255,255,0.75)');
  gull(ctx, 150, 96, 0.7); gull(ctx, 400, 52, 0.6);
  // distant rooftops layer
  ctx.fillStyle = 'rgba(180,120,80,0.5)';
  tri(ctx, 140, 210, 230, 210, 185, 168, 'rgba(180,120,80,0.5)');
  rect(ctx, 150, 210, 70, 40, 'rgba(220,180,130,0.5)');
  tri(ctx, 300, 214, 390, 214, 345, 174, 'rgba(180,120,80,0.45)');
  rect(ctx, 310, 214, 70, 36, 'rgba(220,180,130,0.45)');
  // back buildings
  house(ctx, 16, 240, 110, 130, '#f2d5a7', '#b5522f');
  house(ctx, 430, 240, 116, 140, '#f7e3bd', '#a34a3a');
  // roof pigeons + chimney smoke + hanging baskets
  ellipse(ctx, 60, 104, 8, 5, '#9aa5b8'); circle(ctx, 67, 100, 3.6, '#7d8aa0');
  ellipse(ctx, 470, 96, 8, 5, '#9aa5b8'); circle(ctx, 477, 92, 3.6, '#7d8aa0');
  smoke(ctx, 540, 118, 3, 0.7);
  for (const hx of [150, 416]) {
    line(ctx, hx, 196, hx, 208, '#5a4632', 2);
    tri(ctx, hx - 11, 208, hx + 11, 208, hx + 6, 222, '#a5522f'); tri(ctx, hx - 11, 208, hx + 11, 208, hx - 6, 222, '#a5522f');
    circle(ctx, hx - 5, 206, 4, '#57b84c'); circle(ctx, hx + 4, 205, 4.4, '#57b84c');
    circle(ctx, hx - 2, 203, 2.4, '#e87ab0'); circle(ctx, hx + 6, 207, 2.2, '#ffd94d');
  }
  const shopLit = (v.shopWindow ?? '#9fc4d8') === '#ffe9a3';
  windowRect(ctx, 492, 158, 24, 24, shopLit);
  if (shopLit) {
    rect(ctx, 482, 158, 8, 24, '#57b84c'); rect(ctx, 518, 158, 8, 24, '#57b84c');
    rect(ctx, 490, 184, 28, 6, '#a5522f');
    circle(ctx, 496, 183, 3, '#e84c3d'); circle(ctx, 504, 182, 3, '#ffd94d'); circle(ctx, 512, 183, 3, '#e87ab0');
  } else { rect(ctx, 484, 158, 6, 24, '#9aa5b8'); rect(ctx, 518, 158, 6, 24, '#9aa5b8'); }
  windowRect(ctx, 40, 150, 22, 22, false); windowRect(ctx, 78, 150, 22, 22, true);
  // bunting
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(60, 60); ctx.quadraticCurveTo(280, 110, 500, 62); ctx.stroke();
  const bunt = ['#e84c3d', '#ffd94d', '#3d9be8', '#57b84c', v.buntingColor ?? '#e87ab0'];
  for (let i = 0; i < 9; i++) {
    const t = i / 8, x = 60 + t * 440, y = 60 + Math.sin(t * Math.PI) * 26;
    tri(ctx, x - 9, y, x + 9, y, x, y + 18, bunt[i % bunt.length]);
  }
  // ground: cobblestones with soft stall shadows
  rect(ctx, 0, 300, 560, 100, '#dcbd82');
  ctx.strokeStyle = 'rgba(150,115,70,0.4)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) line(ctx, 0, 312 + i * 14, 560, 312 + i * 14, 'rgba(150,115,70,0.3)', 2);
  for (let i = 0; i < 16; i++) {
    const x = 14 + (i % 8) * 68 + rng() * 18, y = 316 + Math.floor(i / 8) * 40 + rng() * 12;
    ellipse(ctx, x, y, 16 + rng() * 8, 5, 'rgba(170,135,80,0.35)');
  }
  speckle(ctx, rng, 0, 302, 560, 94, 40, 'rgba(140,105,60,0.3)', 1.8);
  shadow(ctx, 150, 306, 92, 9, 0.16); shadow(ctx, 405, 306, 82, 9, 0.16);
  // fruit stall (left)
  rect(ctx, 66, 236, 168, 66, '#a5713d');
  woodGrain(ctx, rng, 70, 240, 160, 56, 3);
  for (let i = 0; i < 6; i++) rect(ctx, 70 + i * 28, 150, 26, 12, i % 2 ? '#ffffff' : (v.awningColor ?? '#e84c3d'));
  rect(ctx, 76, 160, 8, 76, '#7a5230'); rect(ctx, 216, 160, 8, 76, '#7a5230');
  const apples = v.appleCount ?? 8;
  for (let i = 0; i < 8; i++) {
    const x = 88 + (i % 4) * 26, y = 248 + Math.floor(i / 4) * 22;
    if (i < apples) {
      circle(ctx, x, y, 10, i % 3 === 0 ? '#57b84c' : '#e84c3d');
      line(ctx, x, y - 9, x + 3, y - 14, '#6b4630', 2);
    } else circle(ctx, x, y, 9.5, '#f59b3d'); // apples become oranges
  }
  for (let i = 0; i < 4; i++) circle(ctx, 180 + i * 16, 268, 8, '#f59b3d');
  // scalloped awning edge + hanging garlic string
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : (v.awningColor ?? '#e84c3d'); ctx.beginPath(); ctx.arc(80 + i * 20, 163, 10, 0, Math.PI); ctx.fill(); }
  for (let i = 0; i < 4; i++) ellipse(ctx, 230, 176 + i * 13, 5, 6.5, '#f2ede2');
  line(ctx, 230, 168, 230, 222, '#c9a86a', 1.6);
  // bread stall (right)
  rect(ctx, 330, 238, 150, 64, '#96683a');
  woodGrain(ctx, rng, 334, 242, 142, 54, 3);
  for (let i = 0; i < 5; i++) rect(ctx, 334 + i * 30, 156, 28, 12, i % 2 ? '#3d9be8' : '#ffffff');
  rect(ctx, 340, 166, 8, 72, '#7a5230'); rect(ctx, 462, 166, 8, 72, '#7a5230');
  const breads = v.breadCount ?? 4;
  for (let i = 0; i < 4; i++) {
    if (i < breads) {
      ellipse(ctx, 362 + i * 28, 256, 13, 8, '#e0a24e');
      line(ctx, 356 + i * 28, 252, 362 + i * 28, 249, '#b57e3a', 1.8);
      line(ctx, 364 + i * 28, 252, 370 + i * 28, 249, '#b57e3a', 1.8);
    } else { // loaf becomes a croissant crescent
      ctx.strokeStyle = '#d98e3d'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(362 + i * 28, 258, 9, Math.PI * 1.15, Math.PI * 1.95); ctx.stroke();
    }
  }
  for (let i = 0; i < 3; i++) circle(ctx, 356 + i * 30, 282, 9, '#f2c14e');
  // clay jug on the bread counter (tint is a subtle variant)
  ellipse(ctx, 458, 282, 9, 11, v.jugColor ?? '#7d9ec4');
  rect(ctx, 454, 266, 8, 7, v.jugColor ?? '#7d9ec4');
  ctx.strokeStyle = v.jugColor ?? '#7d9ec4'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(468, 280, 6, -Math.PI * 0.4, Math.PI * 0.5); ctx.stroke();
  // sacks + crate stack by the stalls (crate count is a variant)
  ellipse(ctx, 316, 292, 13, 10, '#c9a86a'); ellipse(ctx, 316, 284, 8, 5, '#b8935a');
  const crates = v.crateCount ?? 3;
  for (let i = 0; i < 3; i++) {
    if (i < crates) {
      rect(ctx, 18 + (i % 2) * 26, 322 - Math.floor(i / 2) * 22, 24, 20, '#b07f45');
      rect(ctx, 18 + (i % 2) * 26, 330 - Math.floor(i / 2) * 22, 24, 4, '#8a6a44');
    } else ellipse(ctx, 30 + (i % 2) * 26, 312 - Math.floor(i / 2) * 22, 12, 9, '#c9a86a'); // crate becomes a sack
  }
  // chalkboard A-frame
  tri(ctx, 252, 336, 276, 336, 264, 306, '#4a5568');
  rect(ctx, 254, 312, 20, 20, '#3a3a4a');
  line(ctx, 258, 318, 270, 318, 'rgba(255,255,255,0.8)', 1.8);
  line(ctx, 258, 324, 268, 324, 'rgba(255,255,255,0.6)', 1.8);
  // sign + lantern
  rect(ctx, 292, 100, 76, 30, '#7a5230'); rect(ctx, 296, 104, 68, 22, '#f7e8c9');
  ctx.fillStyle = '#7a3b2e'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(v.signText ?? 'FRUIT', 330, 121);
  line(ctx, 250, 60, 250, 84, '#5a4632', 2);
  circle(ctx, 250, 96, 10, v.lanternOn ? '#ffe98a' : '#c9c9c9');
  rect(ctx, 242, 82, 16, 5, '#3a3a4a');
  // umbrella, pots, cat, pigeon
  if (v.umbrellaOpen ?? true) {
    tri(ctx, 356, 214, 444, 214, 400, 176, '#e87ab0');
    line(ctx, 400, 214, 400, 252, '#5a4632', 3);
  } else line(ctx, 400, 176, 400, 252, '#5a4632', 4);
  for (let i = 0; i < 4; i++) {
    if (i < 3 || v.extraPot) {
      tri(ctx, 196 + i * 24, 316, 214 + i * 24, 316, 210 + i * 24, 334, '#c46a3d');
      rect(ctx, 196 + i * 24, 310, 18, 7, '#a5522f');
      if (i === 3) flower(ctx, 205 + i * 24, 312, 0.8, '#e87ab0');
    } else { // fourth spot holds a saucer of soil until the pot appears
      ellipse(ctx, 205 + i * 24, 330, 10, 3.4, '#a5522f');
      ellipse(ctx, 205 + i * 24, 327, 7, 2.6, '#6b4e2e');
    }
  }
  shadow(ctx, 470, 340, 18, 4, 0.2);
  if (v.catVisible ?? true) cat(ctx, 470, 330, 1.05, '#8a8a9a');
  else { // same cat, curled asleep instead of sitting up
    ellipse(ctx, 470, 334, 15, 7, '#8a8a9a'); circle(ctx, 482, 331, 6, '#8a8a9a');
    tri(ctx, 478, 327, 481, 321, 484, 327, '#8a8a9a');
    ctx.strokeStyle = '#8a8a9a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(458, 332, 7, Math.PI * 0.5, Math.PI * 1.6); ctx.stroke();
  }
  const px = 90 + (v.pigeonShift ?? 0);
  shadow(ctx, px, 346, 13, 3, 0.18);
  ellipse(ctx, px, 338, 12, 8, '#9aa5b8'); circle(ctx, px + 11, 330, 5.5, '#7d8aa0');
  tri(ctx, px + 16, 330, px + 22, 332, px + 16, 334, '#f59b3d');
  // two more pecking pigeons so the shifted one hides in a flock
  ellipse(ctx, 128, 352, 10, 6.5, '#aab4c4'); circle(ctx, 137, 346, 4.6, '#7d8aa0');
  ellipse(ctx, 66, 360, 9, 6, '#9aa5b8'); circle(ctx, 58, 356, 4.4, '#7d8aa0');
  speckle(ctx, rng, 40, 350, 120, 14, 10, '#d9b77c', 1.6);
  tree(ctx, 270, 300, 0.9); shadow(ctx, 270, 302, 18, 4, 0.18);
  bush(ctx, 532, 322, 0.8);
  for (let i = 0; i < 5; i++) flower(ctx, 20 + rng() * 520, 360 + rng() * 30, 0.7, '#e87ab0');
  // v3 density: lantern string, second bunting, cobble rows, foreground crates + jars
  lanternString(ctx, 90, 470, 128, 18, 7);
  buntingLayer(ctx, 130, 430, 206, 14, ['#e84c3d', '#ffd94d', '#3d9be8', '#57b84c'], 8);
  cobbleRows(ctx, 21, 340, 3);
  crateStack(ctx, 492, 392);
  crateStack(ctx, 96, 396, ['#c08d4e', '#b07f45']);
  for (let i = 0; i < 4; i++) {
    rect(ctx, 352 + i * 22, 216, 13, 18, i % 2 ? '#bfe6f2' : '#f7c8d8');
    rect(ctx, 354 + i * 22, 211, 9, 5, '#e84c3d');
  }
  flowerBed(ctx, 22, 240, 340, 380, 6, ['#e87ab0', '#ffd94d', '#e84c3d']);
  layeredClouds(ctx, 23, 4, 56);
}

// ---------- 3. Forest Camp ----------
function paintForestCamp(ctx, v, rng) {
  sky(ctx, '#101735', '#22305e', '#42548a');
  scatterStars(ctx, rng, 42, 200);
  sparkles(ctx, rng, 7, 20, 540, 16, 170, 'rgba(255,246,201,0.7)', 5);
  if (v.extraStar) star(ctx, 180, 60, 9);
  else star(ctx, 180, 60, 3.4, 'rgba(255,246,201,0.45)'); // same star, dimmer
  glow(ctx, 486, 62, 58, 'rgba(240,235,200,0.35)');
  if ((v.moonPhase ?? 'full') === 'full') { circle(ctx, 486, 62, 24, '#f5efce'); circle(ctx, 478, 54, 5, '#e2d9b8'); circle(ctx, 494, 70, 3.4, '#e2d9b8'); }
  else { circle(ctx, 486, 62, 24, '#f5efce'); circle(ctx, 498, 54, 20, '#1a2447'); }
  // far ridge + pine forest layers
  ctx.fillStyle = 'rgba(24,44,40,0.7)';
  ctx.beginPath(); ctx.moveTo(0, 238); ctx.quadraticCurveTo(150, 204, 300, 232);
  ctx.quadraticCurveTo(440, 206, 560, 230); ctx.lineTo(560, 252); ctx.lineTo(0, 252); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 7; i++) pine(ctx, 30 + i * 84 + rng() * 20, 250, 1.3, '#1f4d33');
  pine(ctx, 330 + (v.pineShift ?? 0), 262, 1.7, '#265c3d');
  pine(ctx, 60, 268, 1.6); pine(ctx, 500, 268, 1.5);
  rect(ctx, 0, 252, 560, 148, '#2b4a33');
  ellipse(ctx, 280, 330, 260, 60, '#35603f');
  // ground mist bands + texture
  ellipse(ctx, 140, 282, 150, 12, 'rgba(200,220,240,0.12)');
  ellipse(ctx, 430, 296, 170, 13, 'rgba(200,220,240,0.1)');
  grassTufts(ctx, rng, 26, 6, 554, 300, 392, '#2f6b3f');
  speckle(ctx, rng, 0, 300, 560, 92, 30, 'rgba(20,40,24,0.4)', 2);
  // stepping-stone path to the tent + rocks and a stump
  for (let i = 0; i < 5; i++) ellipse(ctx, 150 + i * 26, 330 + i * 9, 11 - i * 0.6, 4.4, '#8a95a8');
  ellipse(ctx, 420, 352, 17, 9, '#7d8aa0'); ellipse(ctx, 414, 346, 9, 5, '#9aa5b8');
  ellipse(ctx, 60, 374, 13, 7, '#7d8aa0');
  rect(ctx, 500, 336, 22, 16, '#7a5230'); ellipse(ctx, 511, 336, 11, 4.4, '#c9a06a');
  circle(ctx, 511, 336, 4, '#a5713d');
  // owl
  line(ctx, 436, 140, 468, 140, '#6b4630', 3.4); // owl's branch is always there
  if (v.owlVisible ?? true) {
    ellipse(ctx, 452, 128, 11, 14, '#a5713d');
    circle(ctx, 447, 122, 4.5, '#fff3c9'); circle(ctx, 457, 122, 4.5, '#fff3c9');
    circle(ctx, 447, 122, 2, '#2b2b2b'); circle(ctx, 457, 122, 2, '#2b2b2b');
    tri(ctx, 449, 127, 455, 127, 452, 132, '#f59b3d');
  } else { // owl gone: a leaf cluster sits on the same branch
    circle(ctx, 452, 130, 9, '#2f6b3f'); circle(ctx, 444, 134, 6, '#35754f'); circle(ctx, 460, 134, 6, '#35754f');
  }
  // tent with warm inner glow, guy ropes and a backpack (tint is a variant)
  shadow(ctx, 130, 308, 72, 8, 0.3);
  const tent = v.tentColor ?? '#e8873d';
  tri(ctx, 62, 306, 198, 306, 130, 222, tent);
  tri(ctx, 130, 222, 198, 306, 130, 306, 'rgba(0,0,0,0.12)');
  tri(ctx, 108, 306, 152, 306, 130, 254, '#8a5a2e');
  tri(ctx, 118, 306, 142, 306, 130, 268, 'rgba(255,190,90,0.75)');
  line(ctx, 130, 222, 130, 306, '#6b4630', 2);
  line(ctx, 92, 264, 70, 304, 'rgba(255,255,255,0.35)', 1.6);
  line(ctx, 168, 264, 190, 304, 'rgba(255,255,255,0.35)', 1.6);
  flag(ctx, 130, 222, '#ffd94d');
  rect(ctx, 172, 286, 20, 20, v.backpackColor ?? '#3d7dc4');
  rect(ctx, 172, 286, 20, 7, 'rgba(0,0,0,0.2)');
  rect(ctx, 178, 296, 8, 8, 'rgba(255,255,255,0.35)');
  line(ctx, 172, 290, 166, 304, '#5a4632', 2);
  // campfire
  const fire = v.fireSize ?? 18;
  const logs = v.extraLog ? 4 : 3;
  for (let i = 0; i < logs; i++) {
    ctx.save(); ctx.translate(280, 322); ctx.rotate(-0.4 + i * 0.28);
    rect(ctx, -26, -4, 52, 8, '#7a5230'); ctx.restore();
  }
  ellipse(ctx, 280, 312, fire, fire * 1.25, '#f59b3d');
  ellipse(ctx, 280, 316, fire * 0.6, fire * 0.85, '#ffd94d');
  glow(ctx, 280, 306, 66, 'rgba(255,170,70,0.28)');
  smoke(ctx, 282, 282, 4, 0.85);
  sparkles(ctx, rng, 6, 258, 302, 262, 300, 'rgba(255,200,90,0.9)', 3.4);
  // stone ring + sitting log with a mug
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ellipse(ctx, 280 + Math.cos(a) * 36, 326 + Math.sin(a) * 9, 7, 4.4, '#8a95a8');
  }
  rect(ctx, 330, 330, 52, 11, '#7a5230'); ellipse(ctx, 382, 335, 6, 5.5, '#c9a06a');
  if (v.extraLog) { rect(ctx, 338, 318, 44, 10, '#8a6a44'); ellipse(ctx, 382, 323, 5.4, 5, '#d9b77c'); }
  rect(ctx, 344, 320, 9, 10, '#e84c3d');
  // kettle + lantern
  rect(ctx, 308, 276, 20, 16, v.kettleColor ?? '#9aa5b8');
  line(ctx, 312, 276, 318, 266, '#5a4632', 2);
  rect(ctx, 200, 240, 18, 24, '#3a3a4a');
  circle(ctx, 209, 252, 6, (v.lanternOn ?? true) ? '#ffe98a' : '#5a5a6a');
  // mushrooms, fox, fireflies
  const mush = v.mushroomCount ?? 4;
  for (let i = 0; i < 4; i++) {
    const x = 70 + i * 22, y = 352;
    if (i < mush) {
      rect(ctx, x - 3, y - 8, 6, 8, '#f2ede2');
      ctx.fillStyle = '#e84c3d'; ctx.beginPath(); ctx.arc(x, y - 8, 9, Math.PI, 0); ctx.fill();
      circle(ctx, x - 3, y - 12, 2, '#ffffff'); circle(ctx, x + 3, y - 10, 1.6, '#ffffff');
    } else ellipse(ctx, x, y - 3, 8, 4.6, '#7d8aa0'); // mushroom becomes a stone
  }
  bush(ctx, 480, 312, 0.95, '#2f6b3f', '#b48ae8'); // fox's bush is always there
  if (v.foxVisible) {
    ellipse(ctx, 480, 306, 18, 10, '#e8873d');
    circle(ctx, 498, 298, 8, '#e8873d');
    tri(ctx, 492, 292, 495, 284, 499, 291, '#e8873d');
    ellipse(ctx, 460, 300, 12, 6, '#f2ede2');
  }
  const fireflies = v.fireflyCount ?? 8;
  for (let i = 0; i < 8; i++) { // fixed rng draws; extra fireflies dim out
    const fx = 40 + rng() * 480, fy = 220 + rng() * 130;
    if (i < fireflies) {
      glow(ctx, fx, fy, 7, 'rgba(255,240,150,0.35)');
      circle(ctx, fx, fy, 2, 'rgba(255,240,150,0.9)');
    } else circle(ctx, fx, fy, 1.2, 'rgba(200,220,200,0.35)');
  }
  bush(ctx, 250, 366, 0.8, '#2f6b3f', '#b48ae8');
  for (let i = 0; i < 5; i++) flower(ctx, 380 + rng() * 160, 350 + rng() * 30, 0.7, '#b48ae8');
  // v3 density: foreground ferns, rocks, extra pines, mist band
  foregroundGrass(ctx, 31, 384, '#2f6b3f', 26);
  foregroundRocks(ctx, 32, 378, 5, '#5a6a7a');
  pine(ctx, 150, 256, 1.05, '#1f4d33'); pine(ctx, 420, 252, 1.15, '#1f4d33');
  ellipse(ctx, 280, 268, 240, 10, 'rgba(200,220,240,0.1)');
  flowerBed(ctx, 33, 30, 200, 382, 6, ['#b48ae8', '#e87ab0']);
}

// ---------- 4. Kitchen Nook ----------
function paintKitchenNook(ctx, v, rng) {
  rect(ctx, 0, 0, 560, 400, '#f7e8c9');
  // wallpaper dot pattern + wainscot line
  for (let i = 0; i < 40; i++) circle(ctx, 18 + (i % 10) * 56 + (Math.floor(i / 10) % 2) * 24, 26 + Math.floor(i / 10) * 66, 2.6, 'rgba(200,160,100,0.35)');
  rect(ctx, 0, 252, 560, 6, '#e8cf9e');
  rect(ctx, 0, 300, 560, 100, '#c9a06a');
  ctx.strokeStyle = 'rgba(150,110,60,0.4)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) line(ctx, i * 100, 300, i * 100 - 30, 400, 'rgba(150,110,60,0.4)', 2);
  woodGrain(ctx, rng, 6, 306, 548, 86, 4);
  // sunbeam from the window across the floor
  ctx.fillStyle = 'rgba(255,230,160,0.35)';
  ctx.beginPath(); ctx.moveTo(84, 192); ctx.lineTo(190, 192); ctx.lineTo(300, 372); ctx.lineTo(150, 372); ctx.closePath(); ctx.fill();
  // framed picture + hanging pans on the back wall
  rect(ctx, 430, 58, 58, 44, '#8a6a44'); rect(ctx, 436, 64, 46, 32, '#bfe6f2');
  circle(ctx, 448, 76, 6, '#ffd94d'); tri(ctx, 438, 96, 462, 96, 450, 80, '#57b84c'); tri(ctx, 456, 96, 480, 96, 468, 82, '#3f8f43');
  line(ctx, 330, 120, 420, 120, '#8a6a44', 3);
  circle(ctx, 346, 140, 13, '#9aa5b8'); line(ctx, 346, 120, 346, 128, '#5a4632', 2.4);
  circle(ctx, 378, 138, 10, '#7d8aa0'); line(ctx, 378, 120, 378, 129, '#5a4632', 2.4);
  rect(ctx, 402, 126, 14, 20, '#c46a3d'); line(ctx, 409, 120, 409, 126, '#5a4632', 2.4);
  // window + curtains
  rect(ctx, 70, 60, 120, 130, '#bfe6f2');
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 5; ctx.strokeRect(70, 60, 120, 130);
  line(ctx, 130, 60, 130, 190, '#8a6a44', 3); line(ctx, 70, 125, 190, 125, '#8a6a44', 3);
  sun(ctx, 100, 92, 12, false); cloud(ctx, 155, 88, 0.55);
  const curt = v.curtainColor ?? '#e87ab0';
  rect(ctx, 60, 52, 26, 140, curt); rect(ctx, 174, 52, 26, 140, curt);
  rect(ctx, 56, 46, 148, 10, '#8a6a44');
  line(ctx, 452, 122, 492, 122, '#8a6a44', 3); // perch is always there
  if (v.windowBird) { ellipse(ctx, 470, 112, 11, 7, '#3d9be8'); circle(ctx, 480, 106, 5, '#3d9be8'); tri(ctx, 484, 106, 490, 108, 484, 110, '#f59b3d'); }
  else { circle(ctx, 470, 116, 5, '#57b84c'); circle(ctx, 478, 118, 4, '#4e9e4e'); } // leaf sprig on the perch
  // clock + lamp
  clockFace(ctx, 280, 84, 26, v.clockHour ?? 4);
  line(ctx, 380, 0, 380, 52, '#5a4632', 3);
  tri(ctx, 356, 78, 404, 78, 392, 50, '#e8873d');
  circle(ctx, 380, 80, 7, (v.lampOn ?? true) ? '#ffe98a' : '#c9c9c9');
  // shelf with books + jars
  rect(ctx, 36, 216, 110, 8, '#8a6a44');
  const bookCols = ['#e84c3d', v.bookColor ?? '#3d9be8', '#ffd94d', '#57b84c'];
  bookCols.forEach((c, i) => rect(ctx, 46 + i * 16, 184, 13, 32, c));
  rect(ctx, 116, 192, 16, 24, '#bfe6f2'); rect(ctx, 118, 186, 12, 6, '#e84c3d');
  // tile backsplash + jar row behind the counter
  for (let i = 0; i < 8; i++) { rect(ctx, 168 + i * 40, 228, 36, 30, i % 2 ? '#cfe8dd' : '#e2f2e8'); ctx.strokeStyle = 'rgba(120,160,140,0.5)'; ctx.lineWidth = 1.4; ctx.strokeRect(168 + i * 40, 228, 36, 30); }
  rect(ctx, 252, 240, 14, 20, '#bfe6f2'); rect(ctx, 254, 234, 10, 6, '#e8873d');
  rect(ctx, 272, 244, 12, 16, '#f7c8d8'); rect(ctx, 274, 238, 8, 6, '#e84c3d');
  // counter + kettle + cups + fruit
  shadow(ctx, 325, 338, 170, 8, 0.14);
  rect(ctx, 160, 262, 330, 14, '#a5713d'); woodGrain(ctx, rng, 164, 264, 322, 10, 2);
  rect(ctx, 170, 276, 310, 60, '#f2d5a7');
  // cabinet doors + hanging towel (towel tint is a subtle variant)
  ctx.strokeStyle = 'rgba(150,110,60,0.55)'; ctx.lineWidth = 2;
  ctx.strokeRect(184, 284, 62, 44); ctx.strokeRect(262, 284, 62, 44); ctx.strokeRect(396, 284, 62, 44);
  circle(ctx, 240, 306, 3, '#8a6a44'); circle(ctx, 318, 306, 3, '#8a6a44'); circle(ctx, 452, 306, 3, '#8a6a44');
  rect(ctx, 338, 276, 22, 40, v.towelColor ?? '#7fc4a8');
  rect(ctx, 338, 306, 22, 5, 'rgba(255,255,255,0.55)');
  line(ctx, 338, 276, 360, 276, '#8a6a44', 2.4);
  rect(ctx, 196, 230, 30, 24, v.kettleColor ?? '#e84c3d');
  tri(ctx, 226, 238, 240, 232, 226, 248, v.kettleColor ?? '#e84c3d');
  line(ctx, 202, 230, 211, 218, '#5a4632', 2.5);
  for (let i = 0; i < 3; i++) {
    if (i < 2 || v.extraCup) { rect(ctx, 322 + i * 26, 248, 18, 14, '#ffffff'); ctx.strokeStyle = '#9aa5b8'; ctx.strokeRect(322 + i * 26, 248, 18, 14); }
    else ellipse(ctx, 331 + i * 26, 260, 11, 3, '#e2d9c9'); // empty saucer waits for the cup
  }
  ellipse(ctx, 420, 272, 26, 9, '#c9573d');
  const fruits = v.fruitCount ?? 4;
  for (let i = 0; i < 4; i++) {
    if (i < fruits) circle(ctx, 406 + i * 13, 262, 8, i % 2 ? '#f59b3d' : '#e84c3d');
    else ellipse(ctx, 406 + i * 13, 263, 8.6, 6.4, '#ffe98a'); // fruit becomes a lemon
  }
  // plant, rug, cat, stool
  const leaves = v.plantLeaves ?? 5;
  rect(ctx, 472, 232, 28, 22, v.plantPotColor ?? '#c46a3d');
  rect(ctx, 472, 232, 28, 5, 'rgba(0,0,0,0.18)');
  for (let i = 0; i < leaves; i++) {
    const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.45;
    ellipse(ctx, 486 + Math.cos(a) * 16, 224 + Math.sin(a) * 16, 7, 12, '#4e9e4e');
  }
  ellipse(ctx, 280, 356, 120, 26, v.rugColor ?? '#e84c3d');
  ellipse(ctx, 280, 356, 84, 17, 'rgba(255,255,255,0.35)');
  // rug fringe + diamond motif
  ctx.strokeStyle = 'rgba(120,70,40,0.6)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) line(ctx, 176 + i * 26, 374, 176 + i * 26, 382, 'rgba(120,70,40,0.6)', 1.6);
  tri(ctx, 268, 356, 292, 356, 280, 346, 'rgba(255,255,255,0.5)');
  tri(ctx, 268, 356, 292, 356, 280, 366, 'rgba(255,255,255,0.5)');
  shadow(ctx, 96, 338, 20, 4, 0.18);
  if (v.catVisible ?? true) cat(ctx, 96, 326, 1.1, '#5a5a6a');
  else { ellipse(ctx, 96, 332, 17, 7.5, '#5a5a6a'); circle(ctx, 109, 329, 6.4, '#5a5a6a'); tri(ctx, 105, 325, 108, 319, 111, 325, '#5a5a6a'); } // curled asleep
  // milk bottle + bread box on the floor-side counter end
  rect(ctx, 502, 244, 12, 18, '#ffffff'); rect(ctx, 505, 238, 6, 6, '#e84c3d');
  rect(ctx, 440, 246, 34, 16, '#b07f45'); line(ctx, 440, 254, 474, 254, '#8a6a44', 2);
  shadow(ctx, 492, 340, 26, 4, 0.16);
  rect(ctx, 470, 300, 44, 8, '#8a6a44'); rect(ctx, 476, 308, 7, 30, '#7a5230'); rect(ctx, 502, 308, 7, 30, '#7a5230');
  circle(ctx, 492, 296, 10, '#ffd94d');
  for (let i = 0; i < 4; i++) circle(ctx, 220 + i * 40, 300, 3, '#8a6a44');
  // v3 density: wall plates, utensil rail, floor runner pattern, herb pots
  for (let i = 0; i < 3; i++) {
    circle(ctx, 252 + i * 34, 150, 11, '#ffffff');
    ctx.strokeStyle = '#9fc4d8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(252 + i * 34, 150, 7.5, 0, Math.PI * 2); ctx.stroke();
  }
  line(ctx, 430, 128, 520, 128, '#8a6a44', 3);
  for (let i = 0; i < 3; i++) {
    line(ctx, 444 + i * 28, 128, 444 + i * 28, 140, '#5a4632', 2);
    ellipse(ctx, 444 + i * 28, 148, 5, 8, '#c9d4e4');
  }
  for (let i = 0; i < 6; i++) rect(ctx, 196 + i * 28, 348, 16, 4, 'rgba(255,255,255,0.4)');
  for (let i = 0; i < 3; i++) {
    rect(ctx, 84 + i * 26, 196, 16, 12, '#c46a3d');
    circle(ctx, 92 + i * 26, 192, 5, '#57b84c');
  }
}

// ---------- 5. Garden Party ----------
function paintGardenParty(ctx, v, rng) {
  sky(ctx, '#84c8ee', '#dcf3f8', '#fff3c9');
  glow(ctx, 80, 64, 64, 'rgba(255,205,90,0.45)');
  sun(ctx, 80, 64, 22, v.sunRays ?? true);
  cloud(ctx, 300, 60, 1); cloud(ctx, 470, 96, 0.8);
  cloud(ctx, 180, 110, 0.6, 'rgba(255,255,255,0.8)');
  gull(ctx, 380, 70, 0.65); gull(ctx, 420, 88, 0.55);
  rect(ctx, 0, 260, 560, 140, '#7ec46a');
  ellipse(ctx, 280, 330, 300, 70, '#8fd07c');
  // lawn texture: tufts, clover dots, cloud shadows, stepping stones
  grassTufts(ctx, rng, 30, 6, 554, 286, 392, '#4e9e4e');
  speckle(ctx, rng, 0, 286, 560, 104, 26, 'rgba(60,130,60,0.35)', 1.8);
  ellipse(ctx, 150, 320, 70, 12, 'rgba(70,130,70,0.18)');
  ellipse(ctx, 440, 344, 84, 13, 'rgba(70,130,70,0.16)');
  for (let i = 0; i < 4; i++) ellipse(ctx, 250 + i * 30, 352 + (i % 2) * 10, 12, 5, '#d9d3c4');
  bush(ctx, 120, 292, 1.0); bush(ctx, 430, 296, 0.9, '#57b84c', '#ffd94d');
  // the prize rose sits in this bush, exactly where its hit region is
  flower(ctx, 120, 300, 1.5, v.roseColor ?? '#e84c3d');
  flower(ctx, 104, 296, 1.0, '#e87ab0'); flower(ctx, 137, 297, 1.0, '#e87ab0');
  // fence
  for (let i = 0; i < 14; i++) {
    if (i === 12 && !(v.fencePlank ?? true)) {
      // the plank is broken and tilted, not vanished
      ctx.save(); ctx.translate(14 + i * 40, 306); ctx.rotate(0.3);
      rect(ctx, -6, -26, 12, 26, '#e2d9c9'); ctx.restore();
      continue;
    }
    rect(ctx, 8 + i * 40, 268, 12, 44, '#f2ede2');
    tri(ctx, 8 + i * 40, 268, 20 + i * 40, 268, 14 + i * 40, 258, '#f2ede2');
  }
  rect(ctx, 0, 282, 560, 6, '#e2d9c9');
  // hedge row behind the fence-top details (drawn before bird/balloon so
  // it never covers a difference object)
  for (let i = 0; i < 6; i++) bush(ctx, 30 + i * 96, 266, 0.7, '#57b84c', '#e87ab0');
  tree(ctx, 500, 272, 1.3); tree(ctx, 40, 280, 1.0, '#57b84c');
  // birdhouse
  const bx = 470 + (v.birdhouseShift ?? 0);
  line(ctx, bx, 262, bx, 210, '#7a5230', 4);
  rect(ctx, bx - 16, 176, 32, 34, '#e8873d');
  tri(ctx, bx - 20, 176, bx + 20, 176, bx, 158, '#c9573d');
  circle(ctx, bx, 192, 6, '#3a2a1a');
  // bird perched on the fence (variant) + party balloon (variant)
  if (v.fenceBird) {
    ellipse(ctx, 258, 252, 9, 6.5, '#3d9be8'); circle(ctx, 266, 247, 4.6, '#3d9be8');
    tri(ctx, 270, 247, 276, 249, 270, 251, '#f59b3d');
    line(ctx, 256, 258, 256, 264, '#5a4632', 1.8);
  } else { circle(ctx, 258, 256, 5, '#57b84c'); circle(ctx, 266, 258, 4, '#4e9e4e'); } // leaf sprig on the fence
  // same balloon in both panels: plain cream, or party red and bigger
  if (v.partyBalloon) {
    ellipse(ctx, 178, 140, 13, 16, '#e84c3d');
    ellipse(ctx, 174, 134, 4.4, 6.4, 'rgba(255,255,255,0.55)');
    line(ctx, 178, 156, 186, 196, 'rgba(90,70,50,0.7)', 1.4);
  } else {
    ellipse(ctx, 178, 142, 10, 12.5, '#f2ede2');
    ellipse(ctx, 175, 137, 3.4, 5, 'rgba(255,255,255,0.7)');
    line(ctx, 178, 155, 186, 196, 'rgba(90,70,50,0.55)', 1.3);
  }
  // garden gnome + watering can
  tri(ctx, 508, 344, 532, 344, 520, 318, '#e84c3d');
  circle(ctx, 520, 348, 7, '#f2c9a0'); rect(ctx, 512, 352, 16, 14, '#3d7dc4');
  ellipse(ctx, 520, 356, 6, 5, '#ffffff');
  ellipse(ctx, 66, 352, 12, 9, '#7fc4a8'); line(ctx, 76, 348, 88, 342, '#7fc4a8', 3.4);
  ctx.strokeStyle = '#7fc4a8'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(66, 346, 8, Math.PI, 0); ctx.stroke();
  // party table
  shadow(ctx, 305, 328, 92, 8, 0.16);
  rect(ctx, 220, 268, 170, 12, '#ffffff'); rect(ctx, 232, 280, 10, 44, '#c9c9c9'); rect(ctx, 368, 280, 10, 44, '#c9c9c9');
  rect(ctx, 220, 276, 170, 5, '#f7c8d8');
  tri(ctx, 252, 180, 408, 180, 330, 128, v.umbrellaColor ?? '#e87ab0');
  line(ctx, 330, 180, 330, 268, '#5a4632', 3);
  // teapot + cake + cups
  ellipse(ctx, 290, 262, 15, 11, v.teapotColor ?? '#e84c3d');
  tri(ctx, 304, 258, 316, 254, 304, 266, v.teapotColor ?? '#e84c3d');
  circle(ctx, 290, 250, 4, '#5a4632');
  const slices = v.cakeSlices ?? 3;
  rect(ctx, 338, 252, 44, 16, '#f7c8d8'); rect(ctx, 338, 244, 44, 9, '#ffffff');
  rect(ctx, 346, 234, 28, 10, '#ffffff'); rect(ctx, 346, 240, 28, 4, '#f7c8d8'); // top tier
  for (let i = 0; i < 3; i++) {
    if (i < slices) circle(ctx, 348 + i * 13, 241, 4, '#e84c3d');
    else circle(ctx, 348 + i * 13, 241, 3.6, '#5a6ac4'); // cherry becomes a blueberry
  }
  line(ctx, 360, 234, 360, 226, '#ffd94d', 2); circle(ctx, 360, 224, 2.4, '#f59b3d');
  rect(ctx, 246, 256, 14, 11, '#ffffff'); rect(ctx, 316, 256, 14, 11, '#ffffff');
  // lemonade pitcher + plates + cake stand shadow
  shadow(ctx, 360, 272, 26, 4, 0.18);
  ellipse(ctx, 268, 254, 9, 12, '#ffe98a'); rect(ctx, 264, 240, 8, 5, '#f2c14e');
  ellipse(ctx, 268, 244, 5, 3, '#fff3c9');
  ellipse(ctx, 238, 266, 10, 3.4, '#ffffff'); ellipse(ctx, 382, 266, 10, 3.4, '#ffffff');
  circle(ctx, 382, 264, 3, '#e87ab0');
  // roses + flowers
  const roses = v.flowerCount ?? 7;
  for (let i = 0; i < 7; i++) { // fixed rng draws; extra roses become buds
    const fx = 60 + i * 30 + rng() * 8, fy = 348 + rng() * 26;
    if (i < roses) flower(ctx, fx, fy, 1.1, i === 2 ? (v.roseColor ?? '#e84c3d') : '#e87ab0');
    else { line(ctx, fx, fy, fx, fy - 8, '#3d8b3d', 2); circle(ctx, fx, fy - 10, 3, '#57b84c'); }
  }
  for (let i = 0; i < 6; i++) flower(ctx, 400 + rng() * 140, 350 + rng() * 30, 0.9, '#ffd94d');
  // butterfly, bee, cat
  if (v.butterflyVisible ?? true) {
    ellipse(ctx, 392, 140, 10, 6, '#b48ae8'); ellipse(ctx, 408, 140, 10, 6, '#b48ae8');
    ellipse(ctx, 400, 142, 3, 8, '#5a4632');
  } else { // same spot: a plain brown moth instead of the butterfly
    ellipse(ctx, 394, 141, 7, 4.4, '#a5713d'); ellipse(ctx, 406, 141, 7, 4.4, '#a5713d');
    ellipse(ctx, 400, 142, 2.4, 6, '#5a4632');
  }
  for (let i = 0; i < 2; i++) {
    const x = 150 + i * 34, y = 200 - i * 12;
    if (i === 0 || v.extraBee) {
      ellipse(ctx, x, y, 8, 6, '#ffd94d'); line(ctx, x - 2, y - 5, x - 2, y + 5, '#2b2b2b', 2);
      ellipse(ctx, x, y - 8, 6, 3, 'rgba(255,255,255,0.8)');
    } else circle(ctx, x, y, 2.6, '#5a4632'); // tiny fly until the second bee arrives
  }
  bush(ctx, 90, 234, 0.9); // the cat's bush is always there
  if (v.catVisible) cat(ctx, 90, 218, 0.95, '#e8873d');
  // bunting between trees
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(50, 220); ctx.quadraticCurveTo(280, 268, 500, 214); ctx.stroke();
  const cols = ['#e84c3d', '#ffd94d', '#3d9be8', '#57b84c'];
  for (let i = 0; i < 8; i++) {
    const t = i / 7, x = 60 + t * 430, y = 222 + Math.sin(t * Math.PI) * 22;
    tri(ctx, x - 8, y, x + 8, y, x, y + 15, cols[i % 4]);
  }
  // v3 density: second bunting, balloon cluster, hedge, picnic blanket,
  // gift boxes, sunflowers, extra butterflies, flower beds, teapot steam
  buntingLayer(ctx, 60, 500, 150, 20, cols, 10);
  for (let i = 0; i < 3; i++) {
    const bx2 = 404 + i * 16, by2 = 216 + (i % 2) * 12;
    ellipse(ctx, bx2, by2, 9, 11.5, cols[i % 4]);
    ellipse(ctx, bx2 - 3, by2 - 4, 3, 4.6, 'rgba(255,255,255,0.55)');
    line(ctx, bx2, by2 + 12, 396, 262, 'rgba(90,70,50,0.6)', 1.2);
  }
  // picnic blanket: soft pink checker with plates and a basket
  rect(ctx, 120, 362, 120, 30, '#f7c8d8');
  for (let i = 0; i < 4; i++) rect(ctx, 120 + i * 30, 362, 15, 30, 'rgba(255,255,255,0.5)');
  rect(ctx, 120, 374, 120, 6, 'rgba(255,255,255,0.5)');
  ctx.strokeStyle = 'rgba(180,90,120,0.5)'; ctx.lineWidth = 1.6; ctx.strokeRect(120, 362, 120, 30);
  ellipse(ctx, 152, 376, 14, 5, '#ffffff'); ellipse(ctx, 206, 380, 12, 4.6, '#ffffff');
  rect(ctx, 168, 366, 18, 12, '#b07f45'); line(ctx, 168, 372, 186, 372, '#8a6a44', 2);
  rect(ctx, 268, 368, 20, 15, '#3d9be8'); line(ctx, 278, 368, 278, 383, '#ffd94d', 2.6);
  rect(ctx, 292, 372, 15, 11, '#e87ab0'); line(ctx, 299, 372, 299, 383, '#ffffff', 2.2);
  for (let i = 0; i < 3; i++) {
    const sx2 = 452 + i * 30;
    line(ctx, sx2, 392, sx2, 362, '#3d8b3d', 3);
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      circle(ctx, sx2 + Math.cos(a) * 7, 356 + Math.sin(a) * 7, 3.6, '#ffd94d');
    }
    circle(ctx, sx2, 356, 5, '#7a5230');
  }
  ellipse(ctx, 120, 120, 7, 4.4, '#7fd0e8'); ellipse(ctx, 132, 120, 7, 4.4, '#7fd0e8'); ellipse(ctx, 126, 122, 2.4, 6, '#5a4632');
  ellipse(ctx, 470, 150, 6, 4, '#e87ab0'); ellipse(ctx, 481, 150, 6, 4, '#e87ab0'); ellipse(ctx, 475, 152, 2.2, 5.4, '#5a4632');
  flowerBed(ctx, 41, 16, 210, 330, 8, ['#e87ab0', '#ffd94d', '#e84c3d']);
  flowerBed(ctx, 42, 330, 548, 332, 8, ['#ffd94d', '#e87ab0', '#b48ae8']);
  foregroundGrass(ctx, 43, 388, '#4e9e4e', 20);
  smoke(ctx, 290, 242, 3, 0.6);
  layeredClouds(ctx, 44, 4, 60);
  // v4: sunbeam wash, drifting petals and a denser flower foreground so
  // the party scene reads lush and hand-painted at thumbnail size
  ctx.save();
  ctx.globalAlpha = 0.13; ctx.fillStyle = '#ffe98a';
  ctx.beginPath(); ctx.moveTo(80, 64); ctx.lineTo(360, 400); ctx.lineTo(120, 400); ctx.closePath(); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 22; i++) {
    ellipse(ctx, rng() * 560, 90 + rng() * 260, 3.4, 2, i % 2 ? 'rgba(232,122,176,0.65)' : 'rgba(255,255,255,0.7)');
  }
  flowerBed(ctx, 45, 8, 548, 378, 12, ['#e87ab0', '#ffd94d', '#e84c3d', '#ffffff']);
  foregroundGrass(ctx, 46, 396, '#3d8b3d', 26);
  birdFlock(ctx, 47, 5, 70);
}

// ---------- 6. Beach Day ----------
function paintBeachDay(ctx, v, rng) {
  sky(ctx, '#66bde9', '#c2ecf7', '#eafaf2');
  glow(ctx, 490, 60, 70, 'rgba(255,205,90,0.5)');
  sun(ctx, 490, 60, 24); cloud(ctx, 140, 64, 1);
  // same cloud in both panels: small and faint, or big and bright
  if (v.extraCloud) cloud(ctx, 120, 70, 1.15);
  else cloud(ctx, 120, 70, 0.5, 'rgba(255,255,255,0.5)');
  cloud(ctx, 330, 90, 0.8); cloud(ctx, 60, 120, 0.6, 'rgba(255,255,255,0.8)');
  // kite with a ribbon tail
  tri(ctx, 210, 60, 232, 82, 210, 104, '#e87ab0'); tri(ctx, 210, 60, 188, 82, 210, 104, '#3d9be8');
  ctx.strokeStyle = 'rgba(90,70,50,0.6)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(210, 104); ctx.quadraticCurveTo(196, 130, 206, 152); ctx.stroke();
  tri(ctx, 200, 122, 210, 122, 205, 130, '#ffd94d'); tri(ctx, 200, 140, 210, 140, 205, 148, '#e84c3d');
  // distant island
  ellipse(ctx, 90, 196, 46, 9, '#5da87a'); ellipse(ctx, 90, 190, 26, 7, '#6fba8a');
  const gulls = v.gullCount ?? 3;
  for (let i = 0; i < 3; i++) {
    if (i < gulls) gull(ctx, 300 + i * 40, 84 + (i % 2) * 18, 0.9);
    else gull(ctx, 300 + i * 40, 84 + (i % 2) * 18, 0.4, 'rgba(255,255,255,0.5)'); // distant gull
  }
  // sea + shore
  const g = ctx.createLinearGradient(0, 190, 0, 300);
  g.addColorStop(0, '#35a8d8'); g.addColorStop(1, '#7fd0e8');
  ctx.fillStyle = g; ctx.fillRect(0, 190, 560, 110);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    for (let x = 0; x <= 560; x += 28) ctx.lineTo(x, 292 + i * 6 + Math.sin(x / 40 + i) * 3);
    ctx.stroke();
  }
  rect(ctx, 0, 296, 560, 104, '#f7e3ae');
  // wet-sand band, sand speckle, footprints and sea glitter
  rect(ctx, 0, 296, 560, 12, '#eed49a');
  speckle(ctx, rng, 0, 310, 560, 84, 44, 'rgba(190,155,90,0.4)', 1.7);
  waterGlitter(ctx, rng, 490, 196, 286, 18, 30);
  sparkles(ctx, rng, 7, 20, 540, 200, 280, 'rgba(255,255,255,0.6)', 4);
  for (let i = 0; i < 5; i++) {
    ellipse(ctx, 250 + i * 16, 372 - i * 4, 4.4, 6.4, 'rgba(190,155,90,0.55)');
    ellipse(ctx, 258 + i * 16, 378 - i * 4, 4.4, 6.4, 'rgba(190,155,90,0.55)');
  }
  boat(ctx, 450, 196, 1.1, '#ffffff', v.sailColor ?? '#3d9be8');
  boat(ctx, 250, 216, 0.8, '#c9573d', '#ffffff');
  // lifeguard tower
  rect(ctx, 52, 190, 56, 10, '#c9573d'); rect(ctx, 58, 200, 8, 70, '#a5713d'); rect(ctx, 94, 200, 8, 70, '#a5713d');
  rect(ctx, 56, 158, 48, 32, '#f7e8c9'); tri(ctx, 50, 158, 110, 158, 80, 136, '#c9573d');
  if (v.towerFlag ?? true) flag(ctx, 80, 136, '#e84c3d');
  else flag(ctx, 80, 136, '#f2ede2'); // plain white pennant instead of the red flag
  windowRect(ctx, 70, 166, 20, 16, false);
  // lifeguard ring on the tower + palm tree with coconuts
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(96, 228, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#e84c3d'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(96, 228, 9, -0.4, 0.7); ctx.stroke();
  ctx.beginPath(); ctx.arc(96, 228, 9, 2.6, 3.7); ctx.stroke();
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(536, 300); ctx.quadraticCurveTo(524, 240, 500, 206); ctx.stroke();
  ctx.strokeStyle = '#3f9e57'; ctx.lineWidth = 4;
  for (const [dx, dy] of [[-44, -16], [-26, -30], [2, -34], [26, -24], [40, -6]]) {
    ctx.beginPath(); ctx.moveTo(500, 206);
    ctx.quadraticCurveTo(500 + dx * 0.6, 206 + dy, 500 + dx, 206 + dy + 16); ctx.stroke();
  }
  circle(ctx, 494, 212, 5.5, '#7a5230'); circle(ctx, 506, 212, 5.5, '#7a5230'); circle(ctx, 500, 218, 5, '#8a6a44');
  shadow(ctx, 536, 304, 18, 4, 0.18);
  // umbrella + towel (towel tint is a variant)
  shadow(ctx, 150, 292, 56, 7, 0.16);
  tri(ctx, 88, 224, 212, 224, 150, 176, v.umbrellaColor ?? '#e84c3d');
  for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(100 + i * 25, 224, 12, 0, Math.PI); ctx.fill(); }
  line(ctx, 150, 224, 158, 282, '#5a4632', 3);
  rect(ctx, 110, 288, 90, 34, v.towelColor ?? '#3d9be8'); rect(ctx, 110, 298, 90, 8, '#ffffff'); rect(ctx, 110, 312, 90, 8, '#ffffff');
  ctx.strokeStyle = 'rgba(90,70,50,0.5)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 6; i++) line(ctx, 116 + i * 15, 322, 116 + i * 15, 328, 'rgba(90,70,50,0.5)', 1.4);
  // ball, bucket, shells, crab, starfish, castle
  const bx = 320 + (v.ballShift ?? 0);
  circle(ctx, bx, 308, 15, '#ffffff');
  ctx.fillStyle = '#e84c3d'; ctx.beginPath(); ctx.arc(bx, 308, 15, -0.6, 0.9); ctx.fill();
  ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(bx, 308, 15, 2.2, 3.6); ctx.fill();
  tri(ctx, 178, 314, 202, 314, 198, 336, v.bucketColor ?? '#e84c3d');
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(190, 314, 11, Math.PI, 0); ctx.stroke();
  const shells = v.shellCount ?? 4;
  for (let i = 0; i < 4; i++) {
    const x = 220 + i * 22, y = 352;
    if (i < shells) {
      ctx.fillStyle = '#f7c8d8'; ctx.beginPath(); ctx.arc(x, y, 8, Math.PI, 0); ctx.fill();
      line(ctx, x, y - 8, x, y, '#d88aa8', 1.5);
    } else ellipse(ctx, x, y - 2, 7, 4, '#c9b896'); // shell becomes a pebble
  }
  if (v.crabVisible ?? true) {
    ellipse(ctx, 420, 338, 13, 8, '#e84c3d');
    circle(ctx, 404, 330, 6, '#e84c3d'); circle(ctx, 436, 330, 6, '#e84c3d');
    circle(ctx, 416, 331, 2, '#2b2b2b'); circle(ctx, 424, 331, 2, '#2b2b2b');
    line(ctx, 408, 344, 398, 350, '#e84c3d', 2); line(ctx, 432, 344, 442, 350, '#e84c3d', 2);
  } else { // crab's burrow: a hole with a shell cluster around it
    ellipse(ctx, 420, 340, 13, 5.4, '#d9b77c'); ellipse(ctx, 420, 338, 8, 3.4, '#b8935a');
    ctx.fillStyle = '#f7c8d8'; ctx.beginPath(); ctx.arc(404, 342, 6, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(436, 342, 6, Math.PI, 0); ctx.fill();
  }
  star(ctx, 500, 306, 11, v.starfishColor ?? '#f59b3d');
  rect(ctx, 448, 272, 46, 26, '#eed49a'); rect(ctx, 458, 256, 26, 18, '#eed49a');
  if (v.castleFlag) flag(ctx, 471, 256, '#3d9be8');
  else flag(ctx, 471, 256, '#d9c9a8'); // plain sand pennant on the same turret
  circle(ctx, 471, 288, 6, '#d9b77c');
  // castle moat + turret caps + cooler box (cooler tint is a variant)
  ctx.strokeStyle = '#7fd0e8'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(471, 302, 34, 8, 0, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
  tri(ctx, 456, 256, 486, 256, 471, 244, '#e2c98a');
  shadow(ctx, 262, 344, 20, 4, 0.18);
  rect(ctx, 246, 326, 32, 17, v.coolerColor ?? '#e84c3d');
  rect(ctx, 246, 322, 32, 6, '#ffffff');
  line(ctx, 254, 322, 270, 322, '#9aa5b8', 2.4);
  grassTufts(ctx, rng, 8, 8, 120, 350, 392, '#7a9e4e');
  for (let i = 0; i < 5; i++) flower(ctx, 20 + rng() * 90, 360 + rng() * 24, 0.7, '#e87ab0');
  // v3 density: wave layers, foreground shells + grass, beach toys, clouds
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.4;
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    for (let x = 0; x <= 560; x += 30) ctx.lineTo(x, 226 + r * 22 + Math.sin(x / 36 + r * 2) * 3);
    ctx.stroke();
  }
  foregroundGrass(ctx, 51, 390, '#7a9e4e', 16);
  for (let i = 0; i < 6; i++) {
    const x = 30 + hash01(i, 52) * 500, y = 366 + hash01(i, 53) * 26;
    ctx.fillStyle = i % 2 ? '#f7c8d8' : '#ffe9a3';
    ctx.beginPath(); ctx.arc(x, y, 6, Math.PI, 0); ctx.fill();
  }
  tri(ctx, 300, 344, 322, 344, 318, 362, '#ffd94d');
  circle(ctx, 356, 356, 9, '#e87ab0'); rect(ctx, 350, 348, 12, 4, '#ffffff');
  layeredClouds(ctx, 54, 4, 64);
  birdFlock(ctx, 55, 5, 130);
}

// ---------- 7. Library Corner ----------
function paintLibraryCorner(ctx, v, rng) {
  rect(ctx, 0, 0, 560, 400, '#e8d3ae');
  // wall paneling + crown molding
  ctx.strokeStyle = 'rgba(170,135,85,0.5)'; ctx.lineWidth = 2;
  ctx.strokeRect(252, 120, 70, 90); ctx.strokeRect(336, 120, 70, 90);
  rect(ctx, 0, 0, 560, 12, '#d9bd8a');
  rect(ctx, 0, 310, 560, 90, '#a5713d');
  ctx.strokeStyle = 'rgba(110,75,40,0.45)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) line(ctx, 0, 322 + i * 14, 560, 322 + i * 14, 'rgba(110,75,40,0.4)', 2);
  woodGrain(ctx, rng, 6, 316, 548, 76, 4);
  // framed portrait between shelves and window
  rect(ctx, 356, 52, 46, 58, '#7a5230'); rect(ctx, 361, 57, 36, 48, '#f2e3c4');
  circle(ctx, 379, 76, 9, '#e8b98a'); ellipse(ctx, 379, 98, 13, 8, '#7d4fc9');
  // bookshelves
  const shelfCols = ['#e84c3d', '#3d9be8', '#ffd94d', '#57b84c', '#7d4fc9', '#e8873d'];
  for (let s = 0; s < 3; s++) {
    const y = 110 + s * 62;
    rect(ctx, 30, y + 34, 200, 8, '#7a5230');
    for (let i = 0; i < 9; i++) {
      const c = (s === 1 && i === 4) ? (v.bookColor ?? '#3d9be8') : shelfCols[(i + s * 3) % 6];
      const bh = 30 + (i % 3) * 3;
      rect(ctx, 38 + i * 21, y + 34 - bh, 17, bh, c);
      rect(ctx, 38 + i * 21, y + 34 - bh + 4, 17, 2.4, 'rgba(255,230,160,0.75)');
      rect(ctx, 38 + i * 21, y + 34 - 8, 17, 2.4, 'rgba(255,230,160,0.55)');
    }
    // leaning book + small vase at the shelf end
    ctx.save(); ctx.translate(224, y + 34); ctx.rotate(0.22);
    rect(ctx, -6, -28, 12, 28, '#c9573d'); ctx.restore();
    ellipse(ctx, 214, y + 26, 5, 8, '#7fc4a8');
  }
  // ladder
  const lx = 90 + (v.ladderShift ?? 0);
  line(ctx, lx - 16, 300, lx - 6, 120, '#8a6a44', 4); line(ctx, lx + 16, 300, lx + 26, 120, '#8a6a44', 4);
  for (let i = 0; i < 6; i++) line(ctx, lx - 14 + i * 1.6, 278 - i * 28, lx + 18 + i * 1.6, 278 - i * 28, '#8a6a44', 3);
  // window with moon
  rect(ctx, 440, 56, 84, 110, '#24305e');
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 5; ctx.strokeRect(440, 56, 84, 110);
  line(ctx, 482, 56, 482, 166, '#7a5230', 3);
  if (v.windowMoon) { circle(ctx, 500, 86, 13, '#f5efce'); circle(ctx, 506, 82, 11, '#24305e'); }
  else { circle(ctx, 500, 86, 7, 'rgba(245,239,206,0.35)'); } // faint moon behind cloud
  scatterStars(ctx, rng, 8, 150);
  // window curtains + sill plant
  rect(ctx, 434, 50, 16, 120, '#7d4fc9'); rect(ctx, 514, 50, 16, 120, '#7d4fc9');
  rect(ctx, 430, 44, 104, 9, '#7a5230');
  rect(ctx, 496, 158, 20, 14, '#c46a3d');
  circle(ctx, 501, 154, 5, '#4e9e4e'); circle(ctx, 511, 152, 5.4, '#57b84c'); circle(ctx, 506, 148, 4.4, '#4e9e4e');
  // clock
  clockFace(ctx, 280, 70, 24, v.clockHour ?? 5);
  // reading lamp + armchair + table
  line(ctx, 280, 300, 280, 196, '#5a4632', 4);
  tri(ctx, 252, 196, 308, 196, 294, 164, '#e8873d');
  circle(ctx, 280, 198, 8, (v.lampOn ?? true) ? '#ffe98a' : '#c9c9c9');
  if (v.lampOn ?? true) circle(ctx, 280, 210, 60, 'rgba(255,220,130,0.16)');
  const chair = v.chairColor ?? '#c9573d';
  rect(ctx, 316, 252, 68, 56, chair); rect(ctx, 308, 236, 84, 26, chair);
  rect(ctx, 308, 268, 14, 40, chair); rect(ctx, 378, 268, 14, 40, chair);
  rect(ctx, 332, 262, 36, 30, 'rgba(255,255,255,0.25)');
  rect(ctx, 396, 272, 54, 8, '#7a5230'); rect(ctx, 404, 280, 8, 30, '#6b4630'); rect(ctx, 434, 280, 8, 30, '#6b4630');
  ellipse(ctx, 422, 271, 12, 3.4, '#e2d9c9'); // saucer is always on the table
  if (v.teacupVisible) { rect(ctx, 414, 258, 16, 12, '#ffffff'); ctx.strokeStyle = '#9aa5b8'; ctx.strokeRect(414, 258, 16, 12); }
  else rect(ctx, 412, 262, 20, 8, '#3d9be8'); // a closed book instead of the teacup
  // candles, globe, plant, cat
  const candles = v.candleCount ?? 2;
  for (let i = 0; i < 2; i++) {
    rect(ctx, 204 + i * 18, 232, 10, 22, '#f2ede2');
    if (i < candles) ellipse(ctx, 209 + i * 18, 226, 3.5, 6, '#ffd94d');
    else line(ctx, 209 + i * 18, 232, 209 + i * 18, 227, '#5a4632', 1.6); // unlit wick
  }
  const gx = 460 + (v.globeShift ?? 0);
  circle(ctx, gx, 250, 20, '#3d9be8');
  ellipse(ctx, gx - 6, 244, 8, 5, '#57b84c'); ellipse(ctx, gx + 7, 256, 7, 4, '#57b84c');
  line(ctx, gx, 270, gx, 284, '#5a4632', 3); rect(ctx, gx - 12, 284, 24, 6, '#7a5230');
  rect(ctx, 58, 272, 24, 20, '#c46a3d'); // the pot is always there
  if (v.extraPlant) {
    for (let i = 0; i < 5; i++) ellipse(ctx, 70 + (i - 2) * 8, 262 - Math.abs(i - 2) * -4, 6, 11, '#4e9e4e');
  } else ellipse(ctx, 70, 274, 10, 3.4, '#6b4e2e'); // bare soil until the plant grows
  ellipse(ctx, 280, 352, 130, 24, '#7d4fc9');
  ellipse(ctx, 280, 352, 92, 15, v.rugInner ?? 'rgba(255,255,255,0.22)');
  // rug border dots + cat cushion + dust sparkles in the lamplight
  for (let i = 0; i < 10; i++) circle(ctx, 176 + i * 23, 340 + Math.sin(i * 1.2) * 3, 2.4, 'rgba(255,230,160,0.7)');
  ellipse(ctx, 170, 344, 26, 8, '#c9573d');
  sparkles(ctx, rng, 8, 220, 340, 190, 290, 'rgba(255,235,180,0.55)', 3.2);
  if (v.catVisible ?? true) cat(ctx, 170, 338, 1.05, '#e8873d');
  else { // empty cushion with a toy mouse left behind
    ellipse(ctx, 182, 342, 7, 4.4, '#9aa5b8'); circle(ctx, 188, 340, 3.4, '#9aa5b8');
    ctx.strokeStyle = '#9aa5b8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(176, 343); ctx.quadraticCurveTo(168, 338, 164, 343); ctx.stroke();
  }
  // floor book stack (height is a variant)
  shadow(ctx, 255, 342, 24, 4, 0.18);
  const stack = v.bookStack ?? 2;
  const stackCols = ['#e84c3d', '#3d9be8', '#57b84c', '#ffd94d'];
  for (let i = 0; i < stack; i++) rect(ctx, 240 + (i % 2) * 4, 330 - i * 8, 30 - (i % 2) * 4, 8, stackCols[i % 4]);
  // reading glasses left on the side table
  ctx.strokeStyle = '#3a3a4a'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(406, 268, 5, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(420, 268, 5, 0, Math.PI * 2); ctx.stroke();
  line(ctx, 411, 268, 415, 268, '#3a3a4a', 1.8);
  // v3 density: wall frames, shelf-top decor, rug border, floor books
  rect(ctx, 250, 34, 40, 30, '#7a5230'); rect(ctx, 254, 38, 32, 22, '#f2e3c4');
  tri(ctx, 256, 60, 284, 60, 270, 44, '#57b84c');
  rect(ctx, 320, 36, 30, 24, '#7a5230'); rect(ctx, 324, 40, 22, 16, '#bfe6f2');
  circle(ctx, 335, 48, 5, '#ffd94d');
  ellipse(ctx, 60, 96, 8, 11, '#7fc4a8'); ellipse(ctx, 210, 94, 7, 9, '#e87ab0');
  for (let i = 0; i < 12; i++) circle(ctx, 150 + i * 24, 368, 2.2, 'rgba(255,230,160,0.65)');
  rect(ctx, 470, 330, 26, 7, '#e84c3d'); rect(ctx, 474, 323, 22, 7, '#57b84c');
  sparkles(ctx, rng, 6, 240, 360, 180, 280, 'rgba(255,235,180,0.5)', 3);
}

// ---------- 8. Winter Village ----------
function paintWinterVillage(ctx, v, rng) {
  sky(ctx, '#26305c', '#4a5c96', '#93a8d2');
  scatterStars(ctx, rng, 30, 170);
  sparkles(ctx, rng, 6, 20, 540, 14, 150, 'rgba(255,246,201,0.65)', 4.6);
  glow(ctx, 90, 64, 54, 'rgba(240,235,200,0.32)');
  if (v.moonVisible ?? true) { circle(ctx, 90, 64, 22, '#f5efce'); circle(ctx, 82, 58, 4, '#e2d9b8'); circle(ctx, 98, 72, 3, '#e2d9b8'); }
  else { circle(ctx, 90, 64, 22, 'rgba(245,239,206,0.4)'); cloud(ctx, 90, 68, 0.85, 'rgba(160,175,205,0.85)'); } // moon behind cloud
  // snowy hills behind the village
  ellipse(ctx, 120, 268, 190, 34, '#dbe7f5'); ellipse(ctx, 440, 262, 220, 40, '#e4eef9');
  rect(ctx, 0, 262, 560, 138, '#eef3fa');
  ellipse(ctx, 280, 320, 300, 60, '#ffffff');
  // frozen pond with a shine streak
  ellipse(ctx, 96, 356, 62, 15, '#bfe0f2');
  ellipse(ctx, 82, 352, 30, 5, 'rgba(255,255,255,0.75)');
  sparkles(ctx, rng, 5, 44, 148, 346, 364, 'rgba(255,255,255,0.9)', 3.4);
  // fence row along the lane
  for (let i = 0; i < 6; i++) rect(ctx, 356 + i * 22, 316, 5, 20, '#8a6a44');
  rect(ctx, 352, 322, 118, 4, '#8a6a44');
  // chimney smoke over the big house
  rect(ctx, 344, 158, 11, 18, '#9a9a9a'); smoke(ctx, 350, 154, 4, 0.85);
  // houses with lit windows
  const litWindows = v.windowLit ?? 5;
  let litSeen = 0;
  const win = (x, y) => { litSeen++; windowRect(ctx, x, y, 16, 18, litSeen <= litWindows); };
  house(ctx, 270, 282, 100, 86, '#f2d5a7', '#8a4a3a');
  tri(ctx, 264, 196, 376, 196, 320, 152, '#ffffff');
  win(292, 210); win(330, 210); win(292, 242); win(330, 242);
  house(ctx, 404, 282, 88, 72, '#e8c9a0', '#7a4234');
  tri(ctx, 398, 210, 498, 210, 448, 172, '#ffffff');
  win(428, 226); win(458, 226);
  house(ctx, 30, 282, 80, 64, '#f7e3bd', '#8a4a3a');
  tri(ctx, 24, 218, 116, 218, 70, 184, '#ffffff');
  win(56, 232);
  // icicles
  const icicles = v.icicleCount ?? 4;
  for (let i = 0; i < 4; i++) {
    if (i < icicles) tri(ctx, 282 + i * 24, 196, 292 + i * 24, 196, 287 + i * 24, 212, '#cfe8f7');
    else tri(ctx, 284 + i * 24, 196, 290 + i * 24, 196, 287 + i * 24, 202, '#cfe8f7'); // stub icicle
  }
  // wreath
  circle(ctx, 390, 252, 12, '#2e6b46'); circle(ctx, 390, 252, 6, '#f2d5a7');
  circle(ctx, 390, 262, 4, v.wreathColor ?? '#e84c3d');
  // decorated tree
  pine(ctx, 460, 300, 2.2, '#2e6b46');
  const baubles = ['#e84c3d', '#ffd94d', '#3d9be8', '#e87ab0'];
  for (let i = 0; i < 8; i++) circle(ctx, 440 + rng() * 40, 190 + rng() * 80, 3.5, baubles[i % 4]);
  if (v.treeStar ?? true) star(ctx, 460, 132, 10, '#ffd94d');
  else { circle(ctx, 460, 136, 7, '#ffd94d'); circle(ctx, 457, 133, 2.2, '#fff3c9'); } // gold bauble topper
  pine(ctx, 200, 292, 1.5, '#35754f'); pine(ctx, 530, 296, 1.3, '#35754f');
  // snow caps on the pines + gift boxes under the big tree (gift tint is a variant)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(200, 232, 9, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.arc(530, 246, 8, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.arc(460, 158, 11, Math.PI, 0); ctx.fill();
  shadow(ctx, 460, 304, 34, 5, 0.14);
  rect(ctx, 436, 292, 20, 14, v.giftColor ?? '#e84c3d');
  line(ctx, 446, 292, 446, 306, '#ffd94d', 2.6); line(ctx, 436, 299, 456, 299, '#ffd94d', 2.2);
  rect(ctx, 462, 296, 16, 11, '#3d9be8'); line(ctx, 470, 296, 470, 307, '#ffffff', 2.2);
  // footprints crossing the snow (variant): the smooth patch is always there
  ellipse(ctx, 228, 354, 52, 12, 'rgba(215,228,245,0.7)');
  if (v.footprints) {
    for (let i = 0; i < 5; i++) {
      ellipse(ctx, 196 + i * 15, 352 - i * 3, 4, 6, 'rgba(160,180,210,0.7)');
      ellipse(ctx, 204 + i * 15, 358 - i * 3, 4, 6, 'rgba(160,180,210,0.7)');
    }
  }
  // snowman
  const sx = 150 + (v.snowmanShift ?? 0);
  circle(ctx, sx, 310, 24, '#ffffff'); circle(ctx, sx, 272, 17, '#ffffff'); circle(ctx, sx, 244, 12, '#ffffff');
  circle(ctx, sx - 4, 241, 1.8, '#2b2b2b'); circle(ctx, sx + 4, 241, 1.8, '#2b2b2b');
  tri(ctx, sx, 245, sx + 12, 247, sx, 249, '#f59b3d');
  rect(ctx, sx - 12, 254, 24, 6, v.scarfColor ?? '#e84c3d');
  if (v.snowmanHat ?? true) { rect(ctx, sx - 13, 232, 26, 4, '#3a3a4a'); rect(ctx, sx - 8, 218, 16, 14, '#3a3a4a'); }
  else { // earmuffs instead of the top hat
    ctx.strokeStyle = '#e84c3d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx, 240, 12, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    circle(ctx, sx - 12, 242, 5, '#e84c3d'); circle(ctx, sx + 12, 242, 5, '#e84c3d');
  }
  line(ctx, sx - 14, 272, sx - 34, 256, '#7a5230', 3); line(ctx, sx + 14, 272, sx + 32, 258, '#7a5230', 3);
  // sled, lamp, robin, snowfall
  shadow(ctx, 260, 348, 34, 4, 0.14);
  rect(ctx, 232, 330, 56, 8, v.sledColor ?? '#e84c3d');
  line(ctx, 236, 344, 284, 344, '#9aa5b8', 3); line(ctx, 244, 338, 244, 344, '#9aa5b8', 3); line(ctx, 276, 338, 276, 344, '#9aa5b8', 3);
  // sled tracks trailing off
  ctx.strokeStyle = 'rgba(170,190,220,0.8)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(288, 346); ctx.quadraticCurveTo(330, 352, 366, 346); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(288, 352); ctx.quadraticCurveTo(330, 358, 366, 352); ctx.stroke();
  line(ctx, 60, 262, 60, 214, '#3a3a4a', 4);
  if (v.lampOn ?? true) glow(ctx, 60, 208, 30, 'rgba(255,225,120,0.45)');
  circle(ctx, 60, 208, 9, (v.lampOn ?? true) ? '#ffe98a' : '#8a8a9a');
  tri(ctx, 50, 202, 70, 202, 60, 194, '#ffffff');
  // second lamp + snow sparkle field
  line(ctx, 300, 300, 300, 262, '#3a3a4a', 3.4);
  glow(ctx, 300, 256, 24, 'rgba(255,225,120,0.4)');
  circle(ctx, 300, 256, 7, '#ffe98a');
  sparkles(ctx, rng, 10, 10, 550, 290, 392, 'rgba(255,255,255,0.85)', 3.2);
  line(ctx, 466, 262, 496, 262, '#6b4630', 3); // robin's branch is always there
  if (v.extraBird) { ellipse(ctx, 480, 256, 9, 7, '#e84c3d'); circle(ctx, 488, 250, 4.5, '#c9573d'); tri(ctx, 492, 250, 498, 252, 492, 254, '#f59b3d'); }
  else { circle(ctx, 480, 258, 5.4, '#2e6b46'); circle(ctx, 488, 260, 4.4, '#35754f'); } // snowy leaf cluster
  for (let i = 0; i < 26; i++) circle(ctx, rng() * 560, rng() * 400, 1.6 + rng() * 1.6, 'rgba(255,255,255,0.85)');
  // v3 density: foreground drifts, distant houses, garland, denser snowfall
  ellipse(ctx, 90, 396, 130, 20, '#ffffff'); ellipse(ctx, 470, 398, 150, 22, '#f4f8fd');
  ellipse(ctx, 290, 392, 90, 14, 'rgba(255,255,255,0.85)');
  house(ctx, 150, 262, 44, 34, 'rgba(220,200,170,0.75)', 'rgba(140,90,70,0.8)');
  house(ctx, 500, 258, 40, 30, 'rgba(220,200,170,0.7)', 'rgba(140,90,70,0.75)');
  buntingLayer(ctx, 280, 368, 196, 10, ['#e84c3d', '#ffd94d', '#57b84c'], 6);
  for (let i = 0; i < 18; i++) circle(ctx, hash01(i, 61) * 560, hash01(i, 62) * 380, 1.4 + hash01(i, 63) * 1.8, 'rgba(255,255,255,0.8)');
  sparkles(ctx, rng, 8, 16, 544, 300, 390, 'rgba(255,255,255,0.8)', 3);
}

// ---------- 9. Space Dock ----------
function paintSpaceDock(ctx, v, rng) {
  sky(ctx, '#090e24', '#131b3d', '#263462');
  // nebula washes for depth
  glow(ctx, 150, 90, 130, 'rgba(110,70,190,0.3)');
  glow(ctx, 430, 180, 120, 'rgba(40,140,170,0.26)');
  glow(ctx, 300, 40, 90, 'rgba(200,90,150,0.18)');
  const starCount = v.starCount ?? 14;
  for (let i = 0; i < 14; i++) { // fixed rng draws; extra stars dim out
    const sx3 = rng() * 560, sy3 = rng() * 260, sr = 1 + rng() * 2.2;
    circle(ctx, sx3, sy3, sr, i < starCount ? 'rgba(255,246,201,0.9)' : 'rgba(200,210,230,0.25)');
  }
  for (let i = 0; i < 5; i++) star(ctx, 40 + rng() * 480, 30 + rng() * 160, 4 + rng() * 3);
  sparkles(ctx, rng, 8, 16, 544, 14, 230, 'rgba(220,235,255,0.75)', 4.6);
  // tiny Earth rising (variant): a star cluster sits there by default
  if (!v.earthVisible) {
    star(ctx, 300, 62, 4, 'rgba(255,246,201,0.8)');
    circle(ctx, 288, 54, 1.8, 'rgba(255,246,201,0.7)'); circle(ctx, 312, 70, 1.8, 'rgba(255,246,201,0.7)');
  }
  if (v.earthVisible) {
    glow(ctx, 300, 62, 26, 'rgba(110,190,240,0.4)');
    circle(ctx, 300, 62, 13, '#3d9be8');
    ellipse(ctx, 295, 58, 6, 4, '#57b84c'); ellipse(ctx, 306, 67, 5, 3.4, '#57b84c');
    ellipse(ctx, 298, 52, 7, 2.6, 'rgba(255,255,255,0.8)');
  }
  if (!v.cometVisible) line(ctx, 120, 70, 86, 52, 'rgba(140,210,240,0.3)', 2.4); // faint meteor streak
  if (v.cometVisible) {
    circle(ctx, 120, 70, 6, '#bfe9f7');
    line(ctx, 120, 70, 70, 44, 'rgba(140,210,240,0.7)', 4);
    line(ctx, 120, 74, 78, 56, 'rgba(140,210,240,0.4)', 3);
  }
  // planet + ring
  circle(ctx, 460, 100, 34, v.planetColor ?? '#7d4fc9');
  ellipse(ctx, 448, 92, 12, 7, 'rgba(255,255,255,0.25)'); ellipse(ctx, 472, 112, 9, 5, 'rgba(0,0,0,0.18)');
  ctx.strokeStyle = 'rgba(255,217,77,0.8)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(460, 104, 56, 13, -0.25, 0, Math.PI * 2); ctx.stroke();
  // distant moon mountains
  ctx.fillStyle = 'rgba(110,122,148,0.75)';
  ctx.beginPath(); ctx.moveTo(0, 342); ctx.lineTo(70, 300); ctx.lineTo(140, 338);
  ctx.lineTo(230, 306); ctx.lineTo(320, 340); ctx.lineTo(420, 312); ctx.lineTo(560, 342);
  ctx.closePath(); ctx.fill();
  // moon surface
  ellipse(ctx, 280, 430, 340, 90, '#9aa5b8');
  rect(ctx, 0, 340, 560, 60, '#8a95a8');
  speckle(ctx, rng, 0, 344, 560, 50, 36, 'rgba(90,100,120,0.5)', 2);
  speckle(ctx, rng, 0, 344, 560, 50, 18, 'rgba(220,228,240,0.4)', 1.5);
  // astronaut boot prints trailing to the flag
  for (let i = 0; i < 5; i++) {
    ellipse(ctx, 310 - i * 18, 344 + i * 2, 4.6, 3, 'rgba(90,100,120,0.65)');
    ellipse(ctx, 302 - i * 18, 350 + i * 2, 4.6, 3, 'rgba(90,100,120,0.65)');
  }
  for (let i = 0; i < 4; i++) { // fixed rng draws
    const x = 60 + i * 130 + rng() * 30, y = 356 + rng() * 26;
    ellipse(ctx, x, y, 16, 6, '#767f92'); ellipse(ctx, x, y - 2, 11, 4, '#aab4c4');
  }
  // same crater in both panels: shallow dish, or deep with a bright rim
  if (v.extraCrater) {
    ellipse(ctx, 480, 330, 19, 7.4, '#5f6a7d'); ellipse(ctx, 480, 327, 13, 4.6, '#767f92');
    ctx.strokeStyle = 'rgba(230,238,250,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(480, 329, 19, 7.4, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  } else ellipse(ctx, 480, 330, 15, 5.4, '#8a95a8');
  // rocket
  const rx = 150 + (v.rocketShift ?? 0);
  ellipse(ctx, rx, 230, 22, 62, '#f2ede2');
  tri(ctx, rx - 22, 196, rx + 22, 196, rx, 152, '#e84c3d');
  circle(ctx, rx, 222, 10, (v.windowLit ?? true) ? '#ffe98a' : '#5a6a8a');
  ctx.strokeStyle = '#9aa5b8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(rx, 222, 10, 0, Math.PI * 2); ctx.stroke();
  tri(ctx, rx - 22, 262, rx - 40, 300, rx - 18, 296, '#e84c3d');
  tri(ctx, rx + 22, 262, rx + 40, 300, rx + 18, 296, '#e84c3d');
  rect(ctx, rx - 22, 256, 44, 8, '#3d9be8');
  // hull shading, rivets, launch-pad smoke and pad lights
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.beginPath(); ctx.ellipse(rx + 9, 230, 11, 58, 0, -Math.PI / 2, Math.PI / 2); ctx.fill();
  circle(ctx, rx - 12, 240, 2, '#9aa5b8'); circle(ctx, rx + 12, 240, 2, '#9aa5b8'); circle(ctx, rx, 248, 2, '#9aa5b8');
  shadow(ctx, rx, 322, 44, 7, 0.3);
  rect(ctx, rx - 38, 314, 76, 9, '#5a6a8a');
  smoke(ctx, rx - 30, 308, 4, 1.1); smoke(ctx, rx + 32, 310, 3, 0.95);
  circle(ctx, rx - 34, 318, 3, '#ffd94d'); circle(ctx, rx + 34, 318, 3, '#ffd94d');
  // antenna tower
  line(ctx, 90, 340, 90, 168, '#9aa5b8', 4);
  line(ctx, 74, 300, 106, 262, '#9aa5b8', 2); line(ctx, 106, 300, 74, 262, '#9aa5b8', 2);
  ctx.strokeStyle = '#c9d4e4'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(90, 160, 14, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
  circle(ctx, 90, 150, 5, (v.antennaLight ?? true) ? '#e84c3d' : '#5a5a6a');
  // satellite
  const satx = 380 + (v.satelliteShift ?? 0);
  rect(ctx, satx - 10, 152, 20, 16, '#c9d4e4');
  rect(ctx, satx - 42, 154, 28, 12, '#3d9be8'); rect(ctx, satx + 14, 154, 28, 12, '#3d9be8');
  circle(ctx, satx, 160, 4, '#ffd94d');
  // astronaut, flag, rover
  if (!(v.astroVisible ?? true)) { // astronaut's gear crate stays behind
    rect(ctx, 316, 300, 28, 20, '#c9a86a'); rect(ctx, 316, 308, 28, 4, 'rgba(0,0,0,0.2)');
    circle(ctx, 330, 294, 7, '#f2ede2'); circle(ctx, 330, 294, 4.4, '#9fd0e8');
  }
  if (v.astroVisible ?? true) {
    circle(ctx, 330, 282, 11, '#f2ede2'); circle(ctx, 330, 282, 7, '#9fd0e8');
    rect(ctx, 318, 292, 24, 26, '#f2ede2'); rect(ctx, 322, 318, 7, 16, '#d9d9d9'); rect(ctx, 331, 318, 7, 16, '#d9d9d9');
    rect(ctx, 310, 296, 8, 18, '#f2ede2'); rect(ctx, 342, 296, 8, 18, '#f2ede2');
    rect(ctx, 324, 298, 12, 10, '#e84c3d');
  }
  line(ctx, 210, 340, 210, 304, '#c9d4e4', 3);
  rect(ctx, 210, 304, 26, 16, v.flagColor ?? '#3d9be8');
  star(ctx, 223, 312, 5, '#ffffff');
  rect(ctx, 398, 292, 44, 16, v.roverColor ?? '#e8873d');
  circle(ctx, 408, 312, 7, '#3a3a4a'); circle(ctx, 420, 312, 7, '#3a3a4a'); circle(ctx, 432, 312, 7, '#3a3a4a');
  line(ctx, 436, 292, 444, 274, '#9aa5b8', 2.5); circle(ctx, 445, 272, 4, '#e84c3d');
  // rover wheel tracks + supply crates (crate tint is a variant)
  ctx.strokeStyle = 'rgba(90,100,120,0.55)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(396, 320); ctx.quadraticCurveTo(360, 330, 330, 326); ctx.stroke();
  shadow(ctx, 258, 332, 26, 4, 0.25);
  rect(ctx, 242, 312, 22, 18, v.crateColor ?? '#c9a86a');
  rect(ctx, 242, 319, 22, 4, 'rgba(0,0,0,0.2)');
  rect(ctx, 248, 298, 17, 14, '#b8935a'); line(ctx, 248, 305, 265, 305, 'rgba(0,0,0,0.2)', 2.4);
  // signal arcs from the antenna dish
  ctx.strokeStyle = 'rgba(140,210,240,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(90, 150, 22, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke();
  ctx.beginPath(); ctx.arc(90, 150, 32, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
  // v3 density: foreground rocks, small moon, dock arm, extra starfield
  foregroundRocks(ctx, 71, 386, 6, '#767f92');
  circle(ctx, 520, 210, 13, '#c9d4e4'); circle(ctx, 515, 206, 3, '#aab4c4'); circle(ctx, 525, 215, 2.4, '#aab4c4');
  line(ctx, 200, 300, 262, 272, '#9aa5b8', 4); rect(ctx, 258, 264, 16, 12, '#c9d4e4');
  for (let i = 0; i < 16; i++) circle(ctx, hash01(i, 72) * 560, hash01(i, 73) * 240, 1.2 + hash01(i, 74) * 1.6, 'rgba(255,246,201,0.75)');
  glow(ctx, 460, 100, 70, 'rgba(150,110,230,0.22)');
}

// ---------- 10. Festival Night ----------
function paintFestivalNight(ctx, v, rng) {
  sky(ctx, '#171138', '#2e2266', '#54307a');
  glow(ctx, 280, 120, 190, 'rgba(150,90,200,0.16)');
  scatterStars(ctx, rng, 34, 200);
  sparkles(ctx, rng, 7, 16, 544, 12, 180, 'rgba(255,246,201,0.7)', 4.4);
  if (v.extraStar) star(ctx, 90, 60, 9);
  else star(ctx, 90, 60, 3.2, 'rgba(255,246,201,0.45)'); // same star, dimmer
  glow(ctx, 70, 70, 46, 'rgba(240,235,200,0.3)');
  // second, smaller firework (variant): faint sparks sit there by default
  if (!v.firework2) {
    circle(ctx, 300, 58, 2, 'rgba(255,255,255,0.5)');
    circle(ctx, 286, 48, 1.6, 'rgba(127,208,232,0.45)'); circle(ctx, 314, 68, 1.6, 'rgba(87,184,76,0.45)');
  }
  if (v.firework2) {
    const fx = 300, fy = 58;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      line(ctx, fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, fx + Math.cos(a) * 22, fy + Math.sin(a) * 22, i % 2 ? '#7fd0e8' : '#57b84c', 2.2);
      circle(ctx, fx + Math.cos(a) * 25, fy + Math.sin(a) * 25, 2, '#ffffff');
    }
    circle(ctx, fx, fy, 3, '#ffffff');
  }
  if ((v.moonPhase ?? 'crescent') === 'full') circle(ctx, 70, 70, 20, '#f5efce');
  else { circle(ctx, 70, 70, 20, '#f5efce'); circle(ctx, 80, 64, 17, '#221a4e'); }
  if (!(v.fireworkVisible ?? true)) { // spent firework: a soft smoke puff
    circle(ctx, 480, 70, 12, 'rgba(200,200,220,0.28)'); circle(ctx, 492, 62, 8, 'rgba(200,200,220,0.22)');
    circle(ctx, 468, 64, 7, 'rgba(200,200,220,0.2)');
  }
  if (v.fireworkVisible ?? true) {
    const fx = 480, fy = 70;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      line(ctx, fx + Math.cos(a) * 8, fy + Math.sin(a) * 8, fx + Math.cos(a) * 30, fy + Math.sin(a) * 30, i % 2 ? '#ffd94d' : '#e87ab0', 2.5);
      circle(ctx, fx + Math.cos(a) * 34, fy + Math.sin(a) * 34, 2.5, '#ffffff');
    }
    circle(ctx, fx, fy, 4, '#ffffff');
  }
  rect(ctx, 0, 300, 560, 100, '#241a4a');
  ellipse(ctx, 280, 352, 300, 46, '#2e2260');
  // confetti on the ground + warm light pools
  const confetti = ['#e84c3d', '#ffd94d', '#3d9be8', '#57b84c', '#e87ab0'];
  for (let i = 0; i < 26; i++) rect(ctx, rng() * 552, 308 + rng() * 84, 5, 2.6, confetti[i % 5]);
  glow(ctx, 150, 322, 70, 'rgba(255,200,100,0.14)');
  glow(ctx, 460, 326, 66, 'rgba(255,200,100,0.13)');
  // ferris wheel
  const wx = 150, wy = 190;
  ctx.strokeStyle = v.wheelColor ?? '#e87ab0'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(wx, wy, 78, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(wx, wy, 52, 0, Math.PI * 2); ctx.stroke();
  const cabCols = ['#e84c3d', '#ffd94d', '#3d9be8', '#57b84c'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    line(ctx, wx, wy, wx + Math.cos(a) * 78, wy + Math.sin(a) * 78, 'rgba(255,255,255,0.5)', 2);
    rect(ctx, wx + Math.cos(a) * 78 - 9, wy + Math.sin(a) * 78 - 6, 18, 14, cabCols[i % 4]);
  }
  circle(ctx, wx, wy, 8, '#ffd94d');
  line(ctx, wx, wy, wx - 40, 310, '#c9d4e4', 4); line(ctx, wx, wy, wx + 40, 310, '#c9d4e4', 4);
  // rim bulbs + cabin window glints
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    circle(ctx, wx + Math.cos(a) * 78, wy + Math.sin(a) * 78, 2.8, i % 2 ? '#ffe98a' : '#ffffff');
  }
  glow(ctx, wx, wy, 96, 'rgba(255,190,220,0.12)');
  // ticket booth
  rect(ctx, 262, 278, 44, 44, '#7d4fc9');
  tri(ctx, 258, 278, 310, 278, 284, 260, '#e87ab0');
  rect(ctx, 274, 292, 20, 16, '#ffe9a3');
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 9px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('TIX', 284, 287);
  // string lights (two swags; lower swag tint is a variant)
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(240, 70); ctx.quadraticCurveTo(360, 116, 520, 76); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const t = i / 8, x = 246 + t * 266, y = 72 + Math.sin(t * Math.PI) * 22;
    glow(ctx, x, y + 6, 11, 'rgba(255,220,130,0.35)');
    circle(ctx, x, y + 6, 4.5, i % 2 ? '#ffd94d' : (v.stringColor ?? '#e87ab0'));
  }
  ctx.beginPath(); ctx.moveTo(250, 118); ctx.quadraticCurveTo(360, 156, 510, 122); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const t = i / 7, x = 256 + t * 246, y = 120 + Math.sin(t * Math.PI) * 18;
    circle(ctx, x, y + 5, 3.8, i % 2 ? (v.string2Color ?? '#7fd0e8') : '#ffd94d');
  }
  // balloons
  const balloons = v.balloonCount ?? 5;
  const bCols = ['#e84c3d', '#3d9be8', '#ffd94d', '#57b84c', '#e87ab0'];
  for (let i = 0; i < 5; i++) {
    const x = 398 + i * 20, y = 104 + (i % 2) * 16;
    if (i < balloons) {
      ellipse(ctx, x, y, 11, 14, bCols[i % 5]);
      ellipse(ctx, x - 3.4, y - 5, 3.4, 5, 'rgba(255,255,255,0.55)');
    } else { // balloon becomes a glowing paper lantern
      glow(ctx, x, y, 13, 'rgba(255,220,130,0.4)');
      ellipse(ctx, x, y, 8, 10, '#ffe9a3'); rect(ctx, x - 3, y - 12, 6, 3, '#5a4632');
    }
    line(ctx, x, y + 14, 420, 190, 'rgba(255,255,255,0.5)', 1.2);
  }
  // tents + flag + ribbon
  tri(ctx, 420, 322, 500, 322, 460, 256, v.tentColor ?? '#e84c3d');
  tri(ctx, 448, 322, 472, 322, 460, 286, '#7a2a2a');
  const fx2 = 330 + (v.flagShift ?? 0);
  flag(ctx, fx2, 222, '#ffd94d');
  rect(ctx, 368, 244, 24, 12, v.ribbonColor ?? '#3d9be8');
  tri(ctx, 368, 244, 368, 256, 360, 250, v.ribbonColor ?? '#3d9be8');
  tri(ctx, 392, 244, 392, 256, 400, 250, v.ribbonColor ?? '#3d9be8');
  // lamps + popcorn
  const lamps = v.lampCount ?? 3;
  for (let i = 0; i < 3; i++) {
    const x = 150 + i * 34;
    line(ctx, x, 340, x, 316, '#3a3a4a', 3);
    if (i < lamps) { glow(ctx, x, 310, 14, 'rgba(255,220,130,0.35)'); circle(ctx, x, 310, 7, '#ffe98a'); }
    else circle(ctx, x, 310, 7, '#5a5a6a'); // unlit lamp
  }
  // the cart is always there: plain, or stocked with popcorn
  rect(ctx, 236, 306, 30, 26, '#e84c3d'); rect(ctx, 236, 306, 30, 7, '#ffffff');
  circle(ctx, 242, 336, 4, '#3a3a4a'); circle(ctx, 260, 336, 4, '#3a3a4a');
  if (v.popcornVisible) {
    for (let i = 0; i < 4; i++) circle(ctx, 242 + i * 7, 304, 4.5, '#fff3c9');
    rect(ctx, 240, 316, 22, 6, '#ffd94d');
  } else rect(ctx, 240, 316, 22, 6, '#c9c9c9');
  // striped tent roof shading + crowd silhouettes with glow sticks
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(460, 256); ctx.lineTo(438, 322); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(460, 256); ctx.lineTo(482, 322); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const x = 40 + i * 74 + rng() * 20, y = 366 + rng() * 14;
    circle(ctx, x, y - 16, 7, '#14102e'); rect(ctx, x - 8, y - 9, 16, 18, '#14102e');
    if (i % 2 === 0) { line(ctx, x + 8, y - 6, x + 15, y - 18, '#14102e', 3); circle(ctx, x + 16, y - 20, 2.6, confetti[i % 5]); }
  }
  // v3 density: extra booths, bunting, lantern string, denser confetti
  rect(ctx, 318, 292, 40, 34, '#3d9be8'); tri(ctx, 314, 292, 362, 292, 338, 274, '#ffd94d');
  rect(ctx, 330, 302, 16, 12, '#ffe9a3');
  rect(ctx, 52, 296, 36, 30, '#57b84c'); tri(ctx, 48, 296, 92, 296, 70, 280, '#e84c3d');
  buntingLayer(ctx, 240, 520, 168, 16, ['#e84c3d', '#ffd94d', '#7fd0e8', '#e87ab0'], 9);
  lanternString(ctx, 30, 220, 120, 14, 5);
  for (let i = 0; i < 16; i++) rect(ctx, hash01(i, 81) * 552, 312 + hash01(i, 82) * 80, 5, 2.6, confetti[i % 5]);
  sparkles(ctx, rng, 6, 16, 544, 20, 170, 'rgba(255,246,201,0.65)', 4);
}
