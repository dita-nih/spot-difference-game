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

// ---------- 1. Harbor Dawn ----------
function paintHarborDawn(ctx, v, rng) {
  sky(ctx, '#7ec8e8', '#bfe6f2', '#ffe3b3');
  sun(ctx, 492, 58, v.sunSize ?? 22);
  cloud(ctx, 120, 60, 1); cloud(ctx, 330 + (v.cloudShift ?? 0), 66, 1.15); cloud(ctx, 460, 110, 0.8);
  gull(ctx, 200, 90); gull(ctx, 240, 110, 0.8); gull(ctx, 90, 130, 0.9);
  if (v.extraGull) gull(ctx, 452, 84);
  // sea
  const g = ctx.createLinearGradient(0, 250, 0, 400);
  g.addColorStop(0, '#3d9bc4'); g.addColorStop(1, '#1f6f9e');
  ctx.fillStyle = g; ctx.fillRect(0, 250, 560, 150);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = 268 + i * 15, x = rng() * 480;
    ctx.beginPath(); ctx.arc(x, y, 14, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 60, y + 6, 11, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  }
  // shore + lighthouse rock
  ellipse(ctx, 118, 262, 90, 22, '#8a7a5e'); rect(ctx, 0, 262, 210, 138, '#a08b66');
  rect(ctx, 0, 262, 210, 10, '#bfa87c');
  // lighthouse
  tri(ctx, 100, 258, 136, 258, 130, 150, '#f2ede2'); tri(ctx, 100, 258, 136, 258, 130, 150, 'rgba(0,0,0,0)');
  rect(ctx, 104, 196, 28, 16, '#e84c3d'); rect(ctx, 107, 168, 22, 14, '#e84c3d');
  rect(ctx, 106, 132, 24, 22, '#3a3a4a');
  circle(ctx, 118, 143, 7, (v.lampOn ?? true) ? '#ffe98a' : '#5a5a6a');
  tri(ctx, 102, 132, 134, 132, 118, 112, '#3a3a4a');
  flag(ctx, 118, 112, v.flagColor ?? '#3d9be8');
  windowRect(ctx, 112, 216, 12, 14, true);
  // cottage
  house(ctx, 440, 262, 92, 62, '#f7e8c9', '#c9573d');
  windowRect(ctx, 474, 184, 22, 22, (v.cottageWindow ?? '#9fc4d8') === '#ffe9a3');
  rect(ctx, 500, 168, 10, 20, '#9a9a9a'); cloud(ctx, 508, 158, 0.35, 'rgba(255,255,255,0.7)');
  tree(ctx, 420, 262, 1.1);
  // boats
  boat(ctx, 250, 286, 1.15, '#c9573d', v.sailColor ?? '#ffffff');
  if (v.redBoat ?? true) boat(ctx, 392, 300, 1.0, '#e84c3d', '#ffe9a3');
  boat(ctx, 490, 330, 0.8, '#3d7dc4', '#ffffff');
  // dock, barrels, buoy, rope
  rect(ctx, 60, 318, 150, 8, '#7a5c38');
  for (let i = 0; i < 5; i++) rect(ctx, 68 + i * 34, 318, 6, 26, '#6b4e2e');
  const barrels = v.barrelCount ?? 3;
  for (let i = 0; i < barrels; i++) {
    rect(ctx, 52 + i * 26, 316, 20, 26, '#a5713d');
    line(ctx, 52 + i * 26, 324, 72 + i * 26, 324, '#6b4e2e', 2);
    line(ctx, 52 + i * 26, 334, 72 + i * 26, 334, '#6b4e2e', 2);
  }
  circle(ctx, 180, 344, 11, v.buoyColor ?? '#e84c3d');
  rect(ctx, 172, 338, 16, 5, '#ffffff');
  if (v.ropeCoil) {
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(300, 350, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(300, 350, 7, 0, Math.PI * 2); ctx.stroke();
  }
  for (let i = 0; i < 6; i++) flower(ctx, 16 + rng() * 180, 300 + rng() * 80, 0.8, '#e87ab0');
}

// ---------- 2. Market Morning ----------
function paintMarketMorning(ctx, v, rng) {
  sky(ctx, '#8fd0f0', '#cdeef7', '#fff0c9');
  sun(ctx, 70, 58, 20); cloud(ctx, 300, 56, 1); cloud(ctx, 470, 84, 0.85);
  // back buildings
  house(ctx, 16, 240, 110, 130, '#f2d5a7', '#b5522f');
  house(ctx, 430, 240, 116, 140, '#f7e3bd', '#a34a3a');
  windowRect(ctx, 492, 158, 24, 24, (v.shopWindow ?? '#9fc4d8') === '#ffe9a3');
  windowRect(ctx, 40, 150, 22, 22, false); windowRect(ctx, 78, 150, 22, 22, true);
  // bunting
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(60, 60); ctx.quadraticCurveTo(280, 110, 500, 62); ctx.stroke();
  const bunt = ['#e84c3d', '#ffd94d', '#3d9be8', '#57b84c', v.buntingColor ?? '#e87ab0'];
  for (let i = 0; i < 9; i++) {
    const t = i / 8, x = 60 + t * 440, y = 60 + Math.sin(t * Math.PI) * 26;
    tri(ctx, x - 9, y, x + 9, y, x, y + 18, bunt[i % bunt.length]);
  }
  // ground
  rect(ctx, 0, 300, 560, 100, '#d9b77c');
  ctx.strokeStyle = 'rgba(150,115,70,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) line(ctx, 0, 312 + i * 14, 560, 312 + i * 14, 'rgba(150,115,70,0.35)', 2);
  // fruit stall (left)
  rect(ctx, 66, 236, 168, 66, '#a5713d');
  for (let i = 0; i < 6; i++) rect(ctx, 70 + i * 28, 150, 26, 12, i % 2 ? '#ffffff' : (v.awningColor ?? '#e84c3d'));
  rect(ctx, 76, 160, 8, 76, '#7a5230'); rect(ctx, 216, 160, 8, 76, '#7a5230');
  const apples = v.appleCount ?? 8;
  for (let i = 0; i < apples; i++) {
    const x = 88 + (i % 4) * 26, y = 248 + Math.floor(i / 4) * 22;
    circle(ctx, x, y, 10, i % 3 === 0 ? '#57b84c' : '#e84c3d');
    line(ctx, x, y - 9, x + 3, y - 14, '#6b4630', 2);
  }
  for (let i = 0; i < 4; i++) circle(ctx, 180 + i * 16, 268, 8, '#f59b3d');
  // bread stall (right)
  rect(ctx, 330, 238, 150, 64, '#96683a');
  for (let i = 0; i < 5; i++) rect(ctx, 334 + i * 30, 156, 28, 12, i % 2 ? '#3d9be8' : '#ffffff');
  rect(ctx, 340, 166, 8, 72, '#7a5230'); rect(ctx, 462, 166, 8, 72, '#7a5230');
  const breads = v.breadCount ?? 4;
  for (let i = 0; i < breads; i++) ellipse(ctx, 362 + i * 28, 256, 13, 8, '#e0a24e');
  for (let i = 0; i < 3; i++) circle(ctx, 356 + i * 30, 282, 9, '#f2c14e');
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
  const pots = v.extraPot ? 4 : 3;
  for (let i = 0; i < pots; i++) {
    tri(ctx, 196 + i * 24, 316, 214 + i * 24, 316, 210 + i * 24, 334, '#c46a3d');
    rect(ctx, 196 + i * 24, 310, 18, 7, '#a5522f');
  }
  if (v.catVisible ?? true) cat(ctx, 470, 330, 1.05, '#8a8a9a');
  const px = 90 + (v.pigeonShift ?? 0);
  ellipse(ctx, px, 338, 12, 8, '#9aa5b8'); circle(ctx, px + 11, 330, 5.5, '#7d8aa0');
  tri(ctx, px + 16, 330, px + 22, 332, px + 16, 334, '#f59b3d');
  tree(ctx, 270, 300, 0.9);
  for (let i = 0; i < 5; i++) flower(ctx, 20 + rng() * 520, 360 + rng() * 30, 0.7, '#e87ab0');
}

// ---------- 3. Forest Camp ----------
function paintForestCamp(ctx, v, rng) {
  sky(ctx, '#141c3d', '#24305e', '#3d4a7a');
  scatterStars(ctx, rng, 42, 200);
  if (v.extraStar) star(ctx, 180, 60, 9);
  if ((v.moonPhase ?? 'full') === 'full') { circle(ctx, 486, 62, 24, '#f5efce'); circle(ctx, 478, 54, 5, '#e2d9b8'); }
  else { circle(ctx, 486, 62, 24, '#f5efce'); circle(ctx, 498, 54, 20, '#1a2447'); }
  // pine forest layers
  for (let i = 0; i < 7; i++) pine(ctx, 30 + i * 84 + rng() * 20, 250, 1.3, '#1f4d33');
  pine(ctx, 330 + (v.pineShift ?? 0), 262, 1.7, '#265c3d');
  pine(ctx, 60, 268, 1.6); pine(ctx, 500, 268, 1.5);
  rect(ctx, 0, 252, 560, 148, '#2b4a33');
  ellipse(ctx, 280, 330, 260, 60, '#35603f');
  // owl
  if (v.owlVisible ?? true) {
    ellipse(ctx, 452, 128, 11, 14, '#a5713d');
    circle(ctx, 447, 122, 4.5, '#fff3c9'); circle(ctx, 457, 122, 4.5, '#fff3c9');
    circle(ctx, 447, 122, 2, '#2b2b2b'); circle(ctx, 457, 122, 2, '#2b2b2b');
    tri(ctx, 449, 127, 455, 127, 452, 132, '#f59b3d');
  }
  // tent
  const tent = v.tentColor ?? '#e8873d';
  tri(ctx, 62, 306, 198, 306, 130, 222, tent);
  tri(ctx, 108, 306, 152, 306, 130, 254, '#8a5a2e');
  line(ctx, 130, 222, 130, 306, '#6b4630', 2);
  flag(ctx, 130, 222, '#ffd94d');
  // campfire
  const fire = v.fireSize ?? 18;
  const logs = v.extraLog ? 4 : 3;
  for (let i = 0; i < logs; i++) {
    ctx.save(); ctx.translate(280, 322); ctx.rotate(-0.4 + i * 0.28);
    rect(ctx, -26, -4, 52, 8, '#7a5230'); ctx.restore();
  }
  ellipse(ctx, 280, 312, fire, fire * 1.25, '#f59b3d');
  ellipse(ctx, 280, 316, fire * 0.6, fire * 0.85, '#ffd94d');
  circle(ctx, 280, 296, 34, 'rgba(255,180,80,0.18)');
  // kettle + lantern
  rect(ctx, 308, 276, 20, 16, v.kettleColor ?? '#9aa5b8');
  line(ctx, 312, 276, 318, 266, '#5a4632', 2);
  rect(ctx, 200, 240, 18, 24, '#3a3a4a');
  circle(ctx, 209, 252, 6, (v.lanternOn ?? true) ? '#ffe98a' : '#5a5a6a');
  // mushrooms, fox, fireflies
  const mush = v.mushroomCount ?? 4;
  for (let i = 0; i < mush; i++) {
    const x = 70 + i * 22, y = 352;
    rect(ctx, x - 3, y - 8, 6, 8, '#f2ede2');
    ctx.fillStyle = '#e84c3d'; ctx.beginPath(); ctx.arc(x, y - 8, 9, Math.PI, 0); ctx.fill();
    circle(ctx, x - 3, y - 12, 2, '#ffffff'); circle(ctx, x + 3, y - 10, 1.6, '#ffffff');
  }
  if (v.foxVisible) {
    ellipse(ctx, 480, 306, 18, 10, '#e8873d');
    circle(ctx, 498, 298, 8, '#e8873d');
    tri(ctx, 492, 292, 495, 284, 499, 291, '#e8873d');
    ellipse(ctx, 460, 300, 12, 6, '#f2ede2');
  }
  for (let i = 0; i < 8; i++) circle(ctx, 40 + rng() * 480, 220 + rng() * 130, 2, 'rgba(255,240,150,0.85)');
  for (let i = 0; i < 5; i++) flower(ctx, 380 + rng() * 160, 350 + rng() * 30, 0.7, '#b48ae8');
}

// ---------- 4. Kitchen Nook ----------
function paintKitchenNook(ctx, v, rng) {
  rect(ctx, 0, 0, 560, 400, '#f7e8c9');
  rect(ctx, 0, 300, 560, 100, '#c9a06a');
  ctx.strokeStyle = 'rgba(150,110,60,0.4)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) line(ctx, i * 100, 300, i * 100 - 30, 400, 'rgba(150,110,60,0.4)', 2);
  // window + curtains
  rect(ctx, 70, 60, 120, 130, '#bfe6f2');
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 5; ctx.strokeRect(70, 60, 120, 130);
  line(ctx, 130, 60, 130, 190, '#8a6a44', 3); line(ctx, 70, 125, 190, 125, '#8a6a44', 3);
  sun(ctx, 100, 92, 12, false); cloud(ctx, 155, 88, 0.55);
  const curt = v.curtainColor ?? '#e87ab0';
  rect(ctx, 60, 52, 26, 140, curt); rect(ctx, 174, 52, 26, 140, curt);
  rect(ctx, 56, 46, 148, 10, '#8a6a44');
  if (v.windowBird) { ellipse(ctx, 470, 112, 11, 7, '#3d9be8'); circle(ctx, 480, 106, 5, '#3d9be8'); tri(ctx, 484, 106, 490, 108, 484, 110, '#f59b3d'); }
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
  // counter + kettle + cups + fruit
  rect(ctx, 160, 262, 330, 14, '#a5713d'); rect(ctx, 170, 276, 310, 60, '#f2d5a7');
  rect(ctx, 196, 230, 30, 24, v.kettleColor ?? '#e84c3d');
  tri(ctx, 226, 238, 240, 232, 226, 248, v.kettleColor ?? '#e84c3d');
  line(ctx, 202, 230, 211, 218, '#5a4632', 2.5);
  const cups = v.extraCup ? 3 : 2;
  for (let i = 0; i < cups; i++) { rect(ctx, 322 + i * 26, 248, 18, 14, '#ffffff'); ctx.strokeStyle = '#9aa5b8'; ctx.strokeRect(322 + i * 26, 248, 18, 14); }
  ellipse(ctx, 420, 272, 26, 9, '#c9573d');
  const fruits = v.fruitCount ?? 4;
  for (let i = 0; i < fruits; i++) circle(ctx, 406 + i * 13, 262, 8, i % 2 ? '#f59b3d' : '#e84c3d');
  // plant, rug, cat, stool
  const leaves = v.plantLeaves ?? 5;
  rect(ctx, 472, 232, 28, 22, '#c46a3d');
  for (let i = 0; i < leaves; i++) {
    const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.45;
    ellipse(ctx, 486 + Math.cos(a) * 16, 224 + Math.sin(a) * 16, 7, 12, '#4e9e4e');
  }
  ellipse(ctx, 280, 356, 120, 26, v.rugColor ?? '#e84c3d');
  ellipse(ctx, 280, 356, 84, 17, 'rgba(255,255,255,0.35)');
  if (v.catVisible ?? true) cat(ctx, 96, 326, 1.1, '#5a5a6a');
  rect(ctx, 470, 300, 44, 8, '#8a6a44'); rect(ctx, 476, 308, 7, 30, '#7a5230'); rect(ctx, 502, 308, 7, 30, '#7a5230');
  circle(ctx, 492, 296, 10, '#ffd94d');
  for (let i = 0; i < 4; i++) circle(ctx, 220 + i * 40, 300, 3, '#8a6a44');
}

// ---------- 5. Garden Party ----------
function paintGardenParty(ctx, v, rng) {
  sky(ctx, '#8fd0f0', '#d6f0f7', '#fff6d9');
  sun(ctx, 80, 64, 22, v.sunRays ?? true);
  cloud(ctx, 300, 60, 1); cloud(ctx, 470, 96, 0.8);
  rect(ctx, 0, 260, 560, 140, '#7ec46a');
  ellipse(ctx, 280, 330, 300, 70, '#8fd07c');
  // fence
  for (let i = 0; i < 14; i++) {
    if (i === 12 && !(v.fencePlank ?? true)) continue;
    rect(ctx, 8 + i * 40, 268, 12, 44, '#f2ede2');
    tri(ctx, 8 + i * 40, 268, 20 + i * 40, 268, 14 + i * 40, 258, '#f2ede2');
  }
  rect(ctx, 0, 282, 560, 6, '#e2d9c9');
  tree(ctx, 500, 272, 1.3); tree(ctx, 40, 280, 1.0, '#57b84c');
  // birdhouse
  const bx = 470 + (v.birdhouseShift ?? 0);
  line(ctx, bx, 262, bx, 210, '#7a5230', 4);
  rect(ctx, bx - 16, 176, 32, 34, '#e8873d');
  tri(ctx, bx - 20, 176, bx + 20, 176, bx, 158, '#c9573d');
  circle(ctx, bx, 192, 6, '#3a2a1a');
  // party table
  rect(ctx, 220, 268, 170, 12, '#ffffff'); rect(ctx, 232, 280, 10, 44, '#c9c9c9'); rect(ctx, 368, 280, 10, 44, '#c9c9c9');
  tri(ctx, 252, 180, 408, 180, 330, 128, v.umbrellaColor ?? '#e87ab0');
  line(ctx, 330, 180, 330, 268, '#5a4632', 3);
  // teapot + cake + cups
  ellipse(ctx, 290, 262, 15, 11, v.teapotColor ?? '#e84c3d');
  tri(ctx, 304, 258, 316, 254, 304, 266, v.teapotColor ?? '#e84c3d');
  circle(ctx, 290, 250, 4, '#5a4632');
  const slices = v.cakeSlices ?? 3;
  rect(ctx, 338, 252, 44, 16, '#f7c8d8'); rect(ctx, 338, 244, 44, 9, '#ffffff');
  for (let i = 0; i < slices; i++) circle(ctx, 348 + i * 13, 241, 4, '#e84c3d');
  rect(ctx, 246, 256, 14, 11, '#ffffff'); rect(ctx, 316, 256, 14, 11, '#ffffff');
  // roses + flowers
  const roses = v.flowerCount ?? 7;
  for (let i = 0; i < roses; i++) flower(ctx, 60 + i * 30 + rng() * 8, 348 + rng() * 26, 1.1, i === 2 ? (v.roseColor ?? '#e84c3d') : '#e87ab0');
  for (let i = 0; i < 6; i++) flower(ctx, 400 + rng() * 140, 350 + rng() * 30, 0.9, '#ffd94d');
  // butterfly, bee, cat
  if (v.butterflyVisible ?? true) {
    ellipse(ctx, 392, 140, 10, 6, '#b48ae8'); ellipse(ctx, 408, 140, 10, 6, '#b48ae8');
    ellipse(ctx, 400, 142, 3, 8, '#5a4632');
  }
  const bees = v.extraBee ? 2 : 1;
  for (let i = 0; i < bees; i++) {
    const x = 150 + i * 34, y = 200 - i * 12;
    ellipse(ctx, x, y, 8, 6, '#ffd94d'); line(ctx, x - 2, y - 5, x - 2, y + 5, '#2b2b2b', 2);
    ellipse(ctx, x, y - 8, 6, 3, 'rgba(255,255,255,0.8)');
  }
  if (v.catVisible) cat(ctx, 90, 218, 0.95, '#e8873d');
  // bunting between trees
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(50, 220); ctx.quadraticCurveTo(280, 268, 500, 214); ctx.stroke();
  const cols = ['#e84c3d', '#ffd94d', '#3d9be8', '#57b84c'];
  for (let i = 0; i < 8; i++) {
    const t = i / 7, x = 60 + t * 430, y = 222 + Math.sin(t * Math.PI) * 22;
    tri(ctx, x - 8, y, x + 8, y, x, y + 15, cols[i % 4]);
  }
}

// ---------- 6. Beach Day ----------
function paintBeachDay(ctx, v, rng) {
  sky(ctx, '#6fc3ec', '#bfe9f7', '#eafaf2');
  sun(ctx, 490, 60, 24); cloud(ctx, 140, 64, 1);
  if (v.extraCloud) cloud(ctx, 120, 70, 1.1);
  cloud(ctx, 330, 90, 0.8);
  const gulls = v.gullCount ?? 3;
  for (let i = 0; i < gulls; i++) gull(ctx, 300 + i * 40, 84 + (i % 2) * 18, 0.9);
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
  boat(ctx, 450, 196, 1.1, '#ffffff', v.sailColor ?? '#3d9be8');
  boat(ctx, 250, 216, 0.8, '#c9573d', '#ffffff');
  // lifeguard tower
  rect(ctx, 52, 190, 56, 10, '#c9573d'); rect(ctx, 58, 200, 8, 70, '#a5713d'); rect(ctx, 94, 200, 8, 70, '#a5713d');
  rect(ctx, 56, 158, 48, 32, '#f7e8c9'); tri(ctx, 50, 158, 110, 158, 80, 136, '#c9573d');
  if (v.towerFlag ?? true) flag(ctx, 80, 136, '#e84c3d');
  windowRect(ctx, 70, 166, 20, 16, false);
  // umbrella + towel
  tri(ctx, 88, 224, 212, 224, 150, 176, v.umbrellaColor ?? '#e84c3d');
  line(ctx, 150, 224, 158, 282, '#5a4632', 3);
  rect(ctx, 110, 288, 90, 34, '#3d9be8'); rect(ctx, 110, 298, 90, 8, '#ffffff'); rect(ctx, 110, 312, 90, 8, '#ffffff');
  // ball, bucket, shells, crab, starfish, castle
  const bx = 320 + (v.ballShift ?? 0);
  circle(ctx, bx, 308, 15, '#ffffff');
  ctx.fillStyle = '#e84c3d'; ctx.beginPath(); ctx.arc(bx, 308, 15, -0.6, 0.9); ctx.fill();
  ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(bx, 308, 15, 2.2, 3.6); ctx.fill();
  tri(ctx, 178, 314, 202, 314, 198, 336, v.bucketColor ?? '#e84c3d');
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(190, 314, 11, Math.PI, 0); ctx.stroke();
  const shells = v.shellCount ?? 4;
  for (let i = 0; i < shells; i++) {
    const x = 220 + i * 22, y = 352;
    ctx.fillStyle = '#f7c8d8'; ctx.beginPath(); ctx.arc(x, y, 8, Math.PI, 0); ctx.fill();
    line(ctx, x, y - 8, x, y, '#d88aa8', 1.5);
  }
  if (v.crabVisible ?? true) {
    ellipse(ctx, 420, 338, 13, 8, '#e84c3d');
    circle(ctx, 404, 330, 6, '#e84c3d'); circle(ctx, 436, 330, 6, '#e84c3d');
    circle(ctx, 416, 331, 2, '#2b2b2b'); circle(ctx, 424, 331, 2, '#2b2b2b');
    line(ctx, 408, 344, 398, 350, '#e84c3d', 2); line(ctx, 432, 344, 442, 350, '#e84c3d', 2);
  }
  star(ctx, 500, 306, 11, v.starfishColor ?? '#f59b3d');
  rect(ctx, 448, 272, 46, 26, '#eed49a'); rect(ctx, 458, 256, 26, 18, '#eed49a');
  if (v.castleFlag) flag(ctx, 471, 256, '#3d9be8');
  circle(ctx, 471, 288, 6, '#d9b77c');
  for (let i = 0; i < 5; i++) flower(ctx, 20 + rng() * 90, 360 + rng() * 24, 0.7, '#e87ab0');
}

// ---------- 7. Library Corner ----------
function paintLibraryCorner(ctx, v, rng) {
  rect(ctx, 0, 0, 560, 400, '#e8d3ae');
  rect(ctx, 0, 310, 560, 90, '#a5713d');
  ctx.strokeStyle = 'rgba(110,75,40,0.45)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) line(ctx, 0, 322 + i * 14, 560, 322 + i * 14, 'rgba(110,75,40,0.4)', 2);
  // bookshelves
  const shelfCols = ['#e84c3d', '#3d9be8', '#ffd94d', '#57b84c', '#7d4fc9', '#e8873d'];
  for (let s = 0; s < 3; s++) {
    const y = 110 + s * 62;
    rect(ctx, 30, y + 34, 200, 8, '#7a5230');
    for (let i = 0; i < 9; i++) {
      const c = (s === 1 && i === 4) ? (v.bookColor ?? '#3d9be8') : shelfCols[(i + s * 3) % 6];
      rect(ctx, 38 + i * 21, y + 34 - 30 - (i % 3) * 3, 17, 30 + (i % 3) * 3, c);
    }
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
  scatterStars(ctx, rng, 8, 150);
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
  if (v.teacupVisible) { rect(ctx, 414, 258, 16, 12, '#ffffff'); ctx.strokeStyle = '#9aa5b8'; ctx.strokeRect(414, 258, 16, 12); }
  // candles, globe, plant, cat
  const candles = v.candleCount ?? 2;
  for (let i = 0; i < candles; i++) {
    rect(ctx, 204 + i * 18, 232, 10, 22, '#f2ede2');
    ellipse(ctx, 209 + i * 18, 226, 3.5, 6, '#ffd94d');
  }
  const gx = 460 + (v.globeShift ?? 0);
  circle(ctx, gx, 250, 20, '#3d9be8');
  ellipse(ctx, gx - 6, 244, 8, 5, '#57b84c'); ellipse(ctx, gx + 7, 256, 7, 4, '#57b84c');
  line(ctx, gx, 270, gx, 284, '#5a4632', 3); rect(ctx, gx - 12, 284, 24, 6, '#7a5230');
  if (v.extraPlant) {
    rect(ctx, 58, 272, 24, 20, '#c46a3d');
    for (let i = 0; i < 5; i++) ellipse(ctx, 70 + (i - 2) * 8, 262 - Math.abs(i - 2) * -4, 6, 11, '#4e9e4e');
  }
  ellipse(ctx, 280, 352, 130, 24, '#7d4fc9'); ellipse(ctx, 280, 352, 92, 15, 'rgba(255,255,255,0.22)');
  if (v.catVisible ?? true) cat(ctx, 170, 338, 1.05, '#e8873d');
  rect(ctx, 240, 330, 30, 8, '#e84c3d'); rect(ctx, 244, 322, 26, 8, '#3d9be8');
}

// ---------- 8. Winter Village ----------
function paintWinterVillage(ctx, v, rng) {
  sky(ctx, '#2a3560', '#46548c', '#8fa3cc');
  scatterStars(ctx, rng, 30, 170);
  if (v.moonVisible ?? true) { circle(ctx, 90, 64, 22, '#f5efce'); circle(ctx, 82, 58, 4, '#e2d9b8'); }
  rect(ctx, 0, 262, 560, 138, '#eef3fa');
  ellipse(ctx, 280, 320, 300, 60, '#ffffff');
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
  for (let i = 0; i < icicles; i++) tri(ctx, 282 + i * 24, 196, 292 + i * 24, 196, 287 + i * 24, 212, '#cfe8f7');
  // wreath
  circle(ctx, 390, 252, 12, '#2e6b46'); circle(ctx, 390, 252, 6, '#f2d5a7');
  circle(ctx, 390, 262, 4, v.wreathColor ?? '#e84c3d');
  // decorated tree
  pine(ctx, 460, 300, 2.2, '#2e6b46');
  const baubles = ['#e84c3d', '#ffd94d', '#3d9be8', '#e87ab0'];
  for (let i = 0; i < 8; i++) circle(ctx, 440 + rng() * 40, 190 + rng() * 80, 3.5, baubles[i % 4]);
  if (v.treeStar ?? true) star(ctx, 460, 132, 10, '#ffd94d');
  pine(ctx, 200, 292, 1.5, '#35754f'); pine(ctx, 530, 296, 1.3, '#35754f');
  // snowman
  const sx = 150 + (v.snowmanShift ?? 0);
  circle(ctx, sx, 310, 24, '#ffffff'); circle(ctx, sx, 272, 17, '#ffffff'); circle(ctx, sx, 244, 12, '#ffffff');
  circle(ctx, sx - 4, 241, 1.8, '#2b2b2b'); circle(ctx, sx + 4, 241, 1.8, '#2b2b2b');
  tri(ctx, sx, 245, sx + 12, 247, sx, 249, '#f59b3d');
  rect(ctx, sx - 12, 254, 24, 6, v.scarfColor ?? '#e84c3d');
  if (v.snowmanHat ?? true) { rect(ctx, sx - 13, 232, 26, 4, '#3a3a4a'); rect(ctx, sx - 8, 218, 16, 14, '#3a3a4a'); }
  line(ctx, sx - 14, 272, sx - 34, 256, '#7a5230', 3); line(ctx, sx + 14, 272, sx + 32, 258, '#7a5230', 3);
  // sled, lamp, robin, snowfall
  rect(ctx, 232, 330, 56, 8, v.sledColor ?? '#e84c3d');
  line(ctx, 236, 344, 284, 344, '#9aa5b8', 3); line(ctx, 244, 338, 244, 344, '#9aa5b8', 3); line(ctx, 276, 338, 276, 344, '#9aa5b8', 3);
  line(ctx, 60, 262, 60, 214, '#3a3a4a', 4);
  circle(ctx, 60, 208, 9, (v.lampOn ?? true) ? '#ffe98a' : '#8a8a9a');
  if (v.extraBird) { ellipse(ctx, 480, 256, 9, 7, '#e84c3d'); circle(ctx, 488, 250, 4.5, '#c9573d'); tri(ctx, 492, 250, 498, 252, 492, 254, '#f59b3d'); }
  for (let i = 0; i < 26; i++) circle(ctx, rng() * 560, rng() * 400, 1.6 + rng() * 1.6, 'rgba(255,255,255,0.85)');
}

// ---------- 9. Space Dock ----------
function paintSpaceDock(ctx, v, rng) {
  sky(ctx, '#0b1026', '#141c3d', '#24305e');
  const stars = v.starCount ?? 14;
  scatterStars(ctx, rng, stars, 260);
  for (let i = 0; i < 5; i++) star(ctx, 40 + rng() * 480, 30 + rng() * 160, 4 + rng() * 3);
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
  // moon surface
  ellipse(ctx, 280, 430, 340, 90, '#9aa5b8');
  rect(ctx, 0, 340, 560, 60, '#8a95a8');
  const craters = v.extraCrater ? 4 : 3;
  for (let i = 0; i < craters; i++) {
    const x = 60 + i * 130 + rng() * 30, y = 356 + rng() * 26;
    ellipse(ctx, x, y, 16, 6, '#767f92'); ellipse(ctx, x, y - 2, 11, 4, '#aab4c4');
  }
  if (v.extraCrater) { ellipse(ctx, 480, 330, 18, 7, '#767f92'); }
  // rocket
  const rx = 150 + (v.rocketShift ?? 0);
  ellipse(ctx, rx, 230, 22, 62, '#f2ede2');
  tri(ctx, rx - 22, 196, rx + 22, 196, rx, 152, '#e84c3d');
  circle(ctx, rx, 222, 10, (v.windowLit ?? true) ? '#ffe98a' : '#5a6a8a');
  ctx.strokeStyle = '#9aa5b8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(rx, 222, 10, 0, Math.PI * 2); ctx.stroke();
  tri(ctx, rx - 22, 262, rx - 40, 300, rx - 18, 296, '#e84c3d');
  tri(ctx, rx + 22, 262, rx + 40, 300, rx + 18, 296, '#e84c3d');
  rect(ctx, rx - 22, 256, 44, 8, '#3d9be8');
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
}

// ---------- 10. Festival Night ----------
function paintFestivalNight(ctx, v, rng) {
  sky(ctx, '#1a1440', '#2c2060', '#4a2a6e');
  scatterStars(ctx, rng, 34, 200);
  if (v.extraStar) star(ctx, 90, 60, 9);
  if ((v.moonPhase ?? 'crescent') === 'full') circle(ctx, 70, 70, 20, '#f5efce');
  else { circle(ctx, 70, 70, 20, '#f5efce'); circle(ctx, 80, 64, 17, '#221a4e'); }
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
  // string lights
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(240, 70); ctx.quadraticCurveTo(360, 116, 520, 76); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const t = i / 8, x = 246 + t * 266, y = 72 + Math.sin(t * Math.PI) * 22;
    circle(ctx, x, y + 6, 4.5, i % 2 ? '#ffd94d' : (v.stringColor ?? '#e87ab0'));
  }
  // balloons
  const balloons = v.balloonCount ?? 5;
  const bCols = ['#e84c3d', '#3d9be8', '#ffd94d', '#57b84c', '#e87ab0'];
  for (let i = 0; i < balloons; i++) {
    const x = 398 + i * 20, y = 104 + (i % 2) * 16;
    ellipse(ctx, x, y, 11, 14, bCols[i % 5]);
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
  for (let i = 0; i < lamps; i++) {
    const x = 150 + i * 34;
    line(ctx, x, 340, x, 316, '#3a3a4a', 3);
    circle(ctx, x, 310, 7, '#ffe98a');
  }
  if (v.popcornVisible) {
    rect(ctx, 236, 306, 30, 26, '#e84c3d'); rect(ctx, 236, 306, 30, 7, '#ffffff');
    for (let i = 0; i < 4; i++) circle(ctx, 242 + i * 7, 304, 4.5, '#fff3c9');
  }
  // crowd silhouettes
  for (let i = 0; i < 7; i++) {
    const x = 40 + i * 74 + rng() * 20, y = 366 + rng() * 14;
    circle(ctx, x, y - 16, 7, '#14102e'); rect(ctx, x - 8, y - 9, 16, 18, '#14102e');
  }
}
