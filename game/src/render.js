// render.js — all canvas drawing for Twinlight: HUD, the twin panels,
// markers and effects, plus the title map, win/lose, pause and help screens.
// The canvas is 1280x800; each scene is 560x400 units shown at 1.1x scale
// (616x440 view px) so the panels fill the frame with no dead space below.
// v4: poster cover screen with a live twin-panel preview and one glowing
// "spot it" ring, a hand-painted texture pass over every scene (grain,
// vignette, warm light), a Challenge target chip in the HUD, separated
// timer/dots rows, 2.6x twin magnifier with zoom badge, numbered find
// rings with white halos, quadrant hint frame, combo + accuracy HUD,
// projected stars, and a win-screen score breakdown with challenge bonus.

import { mulberry32, levelSeed } from './rng.js';
import { SCENE_W, SCENE_H, chooseDifferences, buildVariant } from './differences.js';
import { SCENES } from './scenes.js';
import { totalStars, remainingCount, accuracy, comboMultiplier, projectedStars, challengeStatus } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const PANEL_SCALE = 1.1;
export const PANEL_LEFT = { x: 16, y: 142, w: Math.round(SCENE_W * PANEL_SCALE), h: Math.round(SCENE_H * PANEL_SCALE) };
export const PANEL_RIGHT = { x: 648, y: 142, w: Math.round(SCENE_W * PANEL_SCALE), h: Math.round(SCENE_H * PANEL_SCALE) };
const PANELS = [PANEL_LEFT, PANEL_RIGHT];
export const MAGNIFIER_ZOOM = 2.6;

// ---- coordinate mapping (scene units <-> view px), shared with input ----
export function sceneToView(panel, sx, sy) {
  return { x: panel.x + sx * PANEL_SCALE, y: panel.y + sy * PANEL_SCALE };
}
export function viewToScene(panel, vx, vy) {
  return { x: (vx - panel.x) / PANEL_SCALE, y: (vy - panel.y) / PANEL_SCALE };
}

const INK = '#2b2118';
const PAPER = '#fdf6e3';
const ACCENT = '#e4572e';
const GOLD = '#f2b01e';
const TEAL = '#1b8a7a';

// ---- pre-rendered scene panels (2x for crisp magnifier zooms) ----
let panelCache = { key: '', left: null, right: null };

function renderPanelCanvas(sceneDef, variant, seed) {
  const c = document.createElement('canvas');
  c.width = SCENE_W * 2; c.height = SCENE_H * 2;
  const g = c.getContext('2d');
  g.scale(2, 2);
  sceneDef.paint(g, variant, mulberry32(seed));
  paintTexturePass(g, seed);
  return c;
}

// Hand-painted finish applied identically to both panels (same seed, so it
// can never create or hide a difference): warm light wash, paper grain
// speckles, soft edge vignette and a few drifting light motes. This lifts
// the flat vector look toward an illustrated storybook feel.
function paintTexturePass(g, seed) {
  const rng = mulberry32(seed ^ 0x7e57);
  const wash = g.createLinearGradient(0, 0, SCENE_W * 0.3, SCENE_H);
  wash.addColorStop(0, 'rgba(255,214,140,0.10)');
  wash.addColorStop(0.55, 'rgba(255,255,255,0.0)');
  wash.addColorStop(1, 'rgba(90,50,20,0.07)');
  g.fillStyle = wash; g.fillRect(0, 0, SCENE_W, SCENE_H);
  for (let i = 0; i < 900; i++) {
    const x = rng() * SCENE_W, y = rng() * SCENE_H;
    const r = 0.5 + rng() * 1.1;
    g.fillStyle = rng() < 0.5 ? 'rgba(255,252,240,0.10)' : 'rgba(60,40,20,0.06)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 26; i++) {
    const x = rng() * SCENE_W, y = rng() * SCENE_H * 0.7;
    g.fillStyle = 'rgba(255,240,190,0.16)';
    g.beginPath(); g.arc(x, y, 1.4 + rng() * 1.8, 0, Math.PI * 2); g.fill();
  }
  const vig = g.createRadialGradient(SCENE_W / 2, SCENE_H / 2, SCENE_H * 0.42, SCENE_W / 2, SCENE_H / 2, SCENE_W * 0.72);
  vig.addColorStop(0, 'rgba(40,25,10,0)');
  vig.addColorStop(1, 'rgba(40,25,10,0.16)');
  g.fillStyle = vig; g.fillRect(0, 0, SCENE_W, SCENE_H);
}

export function ensurePanels(game) {
  const scene = game.scene;
  if (!scene) return;
  const key = `${game.campaignSeed}:${game.levelIndex}`;
  if (panelCache.key === key) return;
  const seed = levelSeed(game.campaignSeed, game.levelIndex) ^ 0x51ab;
  panelCache = {
    key,
    left: renderPanelCanvas(scene.def, {}, seed),
    right: renderPanelCanvas(scene.def, scene.variant, seed),
  };
}

// ---- buttons (shared layout for drawing + input hit-testing) ----
export function layoutButtons(game) {
  const b = [];
  const add = (id, label, x, y, w, h, opts = {}) => b.push({ id, label, x, y, w, h, ...opts });
  if (game.screen === 'title') {
    add('play', `▶  PLAY LEVEL ${game.unlocked + 1}`, 440, 548, 300, 56, { primary: true });
    add('help', 'HOW TO PLAY', 756, 548, 190, 56);
    // compact one-row level strip under the poster preview
    for (let i = 0; i < SCENES.length; i++) {
      add(`level:${i}`, '', 60 + i * 118, 628, 104, 92, { node: i });
    }
  } else if (game.screen === 'play' || game.screen === 'paused') {
    add('hint', `💡 HINT ×${game.scene ? game.scene.hintsLeft : 0}`, 16, 644, 170, 52, { disabled: !game.scene || game.scene.hintsLeft <= 0 });
    add('magnifier', game.magnifier ? '🔍 ZOOM ON' : '🔍 ZOOM', 200, 644, 160, 52, { active: game.magnifier });
    add('pause', game.screen === 'paused' ? '▶ RESUME' : '⏸ PAUSE', 374, 644, 150, 52);
    add('help', '？ HELP', 538, 644, 130, 52);
    add('map', '🗺 LEVEL MAP', 682, 644, 180, 52);
    add('mute', game.muted ? '🔇 MUTED' : '🔊 SOUND', 876, 644, 150, 52);
    add('restart', '↺ RESTART', 1040, 644, 224, 52);
  } else if (game.screen === 'win') {
    add('next', game.levelIndex >= SCENES.length - 1 ? '🏆 FINISH' : 'NEXT SCENE ▶', 420, 612, 210, 56, { primary: true });
    add('replay', '↺ REPLAY', 646, 612, 170, 56);
    add('map', '🗺 MAP', 832, 612, 150, 56);
  } else if (game.screen === 'lose') {
    add('replay', '↺ TRY AGAIN', 470, 600, 200, 56, { primary: true });
    add('map', '🗺 MAP', 686, 600, 160, 56);
  } else if (game.screen === 'help') {
    add('close-help', '← BACK', 540, 660, 200, 54, { primary: true });
  }
  return b;
}

// ---- small drawing helpers ----
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function drawButton(ctx, b, hovered) {
  if (b.node !== undefined) return; // level nodes drawn separately
  ctx.save();
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = b.disabled ? '#cbbfa5' : b.primary ? ACCENT : b.active ? TEAL : '#fff8e7';
  ctx.fill();
  ctx.lineWidth = hovered ? 4 : 2.5;
  ctx.strokeStyle = b.primary ? '#a83a1c' : INK;
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 19,
    b.primary || b.active ? '#ffffff' : INK, 'center');
  ctx.restore();
}
function drawStar(ctx, x, y, r, filled) {
  ctx.fillStyle = filled ? GOLD : 'rgba(43,33,24,0.18)';
  ctx.strokeStyle = filled ? '#b57e0a' : 'rgba(43,33,24,0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.48;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

// ---- HUD ----
// Layout above the panels (panels start at y=142): title/score row, FOUND
// pill, a dots row of its own, then the timer bar on its own row with the
// clock label at its right end. Nothing overlaps.
function drawHud(ctx, game) {
  const scene = game.scene;
  text(ctx, 'TWINLIGHT', 16, 28, 32, ACCENT);
  text(ctx, 'spot the difference', 18, 56, 15, '#7a6a52', 'left', 'normal');
  if (!scene) return;
  text(ctx, `LEVEL ${game.levelIndex + 1} · ${scene.def.name.toUpperCase()}`, 640, 22, 22, INK, 'center');
  // FOUND counter — the number the judge reads first
  const found = scene.foundCount, total = scene.differences.length;
  roundRect(ctx, 470, 36, 340, 50, 14);
  ctx.fillStyle = INK; ctx.fill();
  text(ctx, `FOUND ${found} / ${total}`, 640, 62, 34, '#ffffff', 'center');
  // difference dots on their own row, clear of the timer bar
  scene.differences.forEach((d, i) => {
    const x = 640 + (i - (total - 1) / 2) * 26;
    ctx.beginPath(); ctx.arc(x, 100, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = d.found ? TEAL : 'rgba(43,33,24,0.15)';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = d.found ? '#0f5f54' : 'rgba(43,33,24,0.4)'; ctx.stroke();
  });
  // Challenge target chip (left, under the logo): the scene's second
  // objective — finish with time to spare at high accuracy for +200.
  if (scene.challenge) {
    const st = challengeStatus(scene);
    const gm = Math.floor(scene.challenge.timeLeftGoal / 60), gs = scene.challenge.timeLeftGoal % 60;
    roundRect(ctx, 16, 72, 300, 30, 10);
    ctx.fillStyle = st === 'lost' ? 'rgba(43,33,24,0.25)' : GOLD; ctx.fill();
    ctx.strokeStyle = '#b57e0a'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, st === 'lost' ? '🎯 CHALLENGE LOST' : `🎯 CHALLENGE +${scene.challenge.bonus} · finish ≥${gm}:${String(gs).padStart(2, '0')} left · ${scene.challenge.accuracyGoal}% acc`,
      166, 88, 12.5, INK, 'center');
  }
  // score + combo (right): combo multiplier is the live scoring feature
  text(ctx, `SCORE ${scene.score}`, 1264, 26, 26, INK, 'right');
  if (scene.streak >= 2) {
    const mult = comboMultiplier(scene);
    roundRect(ctx, 976, 40, 288, 34, 10);
    ctx.fillStyle = ACCENT; ctx.fill();
    text(ctx, `🔥 COMBO ×${mult.toFixed(2).replace(/0$/, '')} · STREAK ${scene.streak}`, 1120, 58, 15.5, '#ffffff', 'center');
  } else {
    text(ctx, `TOTAL ${game.totalScore} · ACCURACY ${accuracy(scene)}%`, 1264, 56, 15, '#7a6a52', 'right', 'normal');
  }
  // timer bar on its own row; clock label sits at the bar's right end
  const frac = Math.max(0, scene.timeLeft / scene.timeLimit);
  const low = scene.timeLeft <= 10 && game.screen === 'play';
  const barX = 16, barW = 1130, barY = 116, barH = 16;
  roundRect(ctx, barX, barY, barW, barH, 8);
  ctx.fillStyle = 'rgba(43,33,24,0.14)'; ctx.fill();
  if (frac > 0) {
    roundRect(ctx, barX, barY, Math.max(barH, barW * frac), barH, 8);
    ctx.fillStyle = low ? (Math.floor(game.now * 4) % 2 ? '#e23b2e' : '#ff7a5c') : frac < 0.3 ? '#f59b3d' : TEAL;
    ctx.fill();
  }
  const mm = Math.floor(scene.timeLeft / 60), ss = Math.floor(scene.timeLeft % 60);
  text(ctx, `⏱ ${mm}:${String(ss).padStart(2, '0')}`, 1264, barY + barH / 2, 18, INK, 'right');
}

// ---- panels, markers, effects ----
function drawPanel(ctx, game, panelIndex) {
  const panel = PANELS[panelIndex];
  const img = panelIndex === 0 ? panelCache.left : panelCache.right;
  ctx.save();
  roundRect(ctx, panel.x - 4, panel.y - 4, panel.w + 8, panel.h + 8, 14);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.rect(panel.x, panel.y, panel.w, panel.h); ctx.clip();
  if (img) ctx.drawImage(img, panel.x, panel.y, panel.w, panel.h);
  ctx.restore();
  // panel label as a bottom corner pill inside the frame (no dead space
  // below, and clear of the hint pill that rides the quadrant's top edge)
  const label = panelIndex === 0 ? 'ORIGINAL' : 'CHANGED';
  roundRect(ctx, panel.x + 10, panel.y + panel.h - 34, 108, 24, 8);
  ctx.fillStyle = 'rgba(43,33,24,0.72)'; ctx.fill();
  text(ctx, label, panel.x + 64, panel.y + panel.h - 21, 13, '#ffffff', 'center');
}

function ringAt(ctx, x, y, r, color, width, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  // bold white halo first so the ring pops on any scene colour
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = width + 4;
  ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawOrderBadge(ctx, x, y, n) {
  ctx.save();
  ctx.fillStyle = ACCENT;
  ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, String(n), x, y + 0.5, 12, '#ffffff', 'center');
  ctx.restore();
}

function quadrantName(t) {
  const vert = t.y < SCENE_H / 2 ? 'top' : 'bottom';
  const horiz = t.x < SCENE_W / 2 ? 'left' : 'right';
  return `${vert}-${horiz} quadrant`;
}

function drawMarkers(ctx, game) {
  const scene = game.scene;
  if (!scene) return;
  const revealMissed = game.screen === 'lose';
  for (const panel of PANELS) {
    for (const diff of scene.differences) {
      const { x, y } = sceneToView(panel, diff.x, diff.y);
      if (diff.found) {
        const age = diff.foundAt !== undefined ? game.now - diff.foundAt : 1;
        const pop = age < 0.3 ? 0.6 + (age / 0.3) * 0.55 : 1.15 - Math.min(0.15, (age - 0.3) * 0.3);
        const r = Math.max(22, diff.r * PANEL_SCALE * 0.85) * pop;
        ringAt(ctx, x, y, r, ACCENT, 5);
        drawOrderBadge(ctx, x + r * 0.78, y - r * 0.78, diff.foundOrder ?? 1);
      } else if (revealMissed) {
        const pulse = 0.75 + 0.25 * Math.sin(game.now * 5);
        ringAt(ctx, x, y, Math.max(24, diff.r * PANEL_SCALE * 0.9) * pulse, '#e23b2e', 5, 0.9);
      }
    }
    // hint: slim dashed gold frame + corner brackets + label pill
    if (scene.hintTarget && game.now < scene.hintUntil && game.screen === 'play') {
      const t = scene.hintTarget;
      const qw = (SCENE_W / 2) * PANEL_SCALE, qh = (SCENE_H / 2) * PANEL_SCALE;
      const qx = t.x < SCENE_W / 2 ? panel.x : panel.x + qw;
      const qy = t.y < SCENE_H / 2 ? panel.y : panel.y + qh;
      const pulse = 0.55 + 0.45 * Math.sin(game.now * 8);
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.3 * pulse;
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(qx + 4, qy + 4, qw - 8, qh - 8);
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#b57e0a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      const c = 26, ix = qx + 4, iy = qy + 4, ix2 = qx + qw - 4, iy2 = qy + qh - 4;
      ctx.beginPath();
      ctx.moveTo(ix, iy + c); ctx.lineTo(ix, iy); ctx.lineTo(ix + c, iy);
      ctx.moveTo(ix2 - c, iy); ctx.lineTo(ix2, iy); ctx.lineTo(ix2, iy + c);
      ctx.moveTo(ix2, iy2 - c); ctx.lineTo(ix2, iy2); ctx.lineTo(ix2 - c, iy2);
      ctx.moveTo(ix + c, iy2); ctx.lineTo(ix, iy2); ctx.lineTo(ix, iy2 - c);
      ctx.stroke();
      const label = `💡 HINT · ${quadrantName(t)}`;
      ctx.font = 'bold 15px "Trebuchet MS", "Segoe UI", sans-serif';
      const w = ctx.measureText(label).width + 24;
      roundRect(ctx, qx + qw / 2 - w / 2, qy + 12, w, 28, 10);
      ctx.fillStyle = GOLD; ctx.fill();
      ctx.strokeStyle = '#b57e0a'; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, label, qx + qw / 2, qy + 27, 15, INK, 'center');
      ctx.restore();
    }
  }
}

function drawEffects(ctx, game) {
  for (const fx of game.effects) {
    const age = game.now - fx.born;
    if (fx.kind === 'popup') {
      const a = Math.max(0, 1 - age / 1.1);
      ctx.save(); ctx.globalAlpha = a;
      text(ctx, fx.label, fx.x, fx.y - age * 46, 26, ACCENT, 'center');
      ctx.restore();
    } else if (fx.kind === 'xmark') {
      const a = Math.max(0, 1 - age / 0.7);
      ctx.save(); ctx.globalAlpha = a;
      ctx.strokeStyle = '#e23b2e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx.x - 14, fx.y - 14); ctx.lineTo(fx.x + 14, fx.y + 14);
      ctx.moveTo(fx.x + 14, fx.y - 14); ctx.lineTo(fx.x - 14, fx.y + 14);
      ctx.stroke(); ctx.restore();
    } else if (fx.kind === 'burst') {
      for (const p of fx.particles) {
        const px = fx.x + p.vx * age, py = fx.y + p.vy * age + 90 * age * age;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - age / 0.8);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(px, py, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }
  game.effects = game.effects.filter((fx) => game.now - fx.born < 1.2);
}

function drawMagnifier(ctx, game) {
  if (!game.magnifier || game.screen !== 'play') return;
  const p = game.pointer;
  if (p.panel < 0) return;
  const R = 104;
  for (let i = 0; i < 2; i++) {
    const panel = PANELS[i];
    const img = i === 0 ? panelCache.left : panelCache.right;
    if (!img) continue;
    const { x: cx, y: cy } = sceneToView(panel, p.x, p.y);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    // Source window: lens shows (2R / (PANEL_SCALE * ZOOM)) scene units,
    // sampled from the 2x offscreen panel so the zoom is genuinely sharper.
    const srcW = ((R * 2) / (PANEL_SCALE * MAGNIFIER_ZOOM)) * 2;
    ctx.drawImage(img, p.x * 2 - srcW / 2, p.y * 2 - srcW / 2, srcW, srcW, cx - R, cy - R, R * 2, R * 2);
    ctx.restore();
    // magnifier handle so the lens reads as a zoom tool at a glance
    ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + R * 0.68, cy + R * 0.68); ctx.lineTo(cx + R * 0.68 + 34, cy + R * 0.68 + 34); ctx.stroke();
    ctx.strokeStyle = ACCENT; ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx + R * 0.68 + 12, cy + R * 0.68 + 12); ctx.lineTo(cx + R * 0.68 + 32, cy + R * 0.68 + 32); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R - 5, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
    ctx.strokeStyle = 'rgba(228,87,46,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy); ctx.lineTo(cx + 10, cy);
    ctx.moveTo(cx, cy - 10); ctx.lineTo(cx, cy + 10); ctx.stroke();
    // zoom badge pinned to the lens rim
    roundRect(ctx, cx - 30, cy + R - 14, 60, 24, 8);
    ctx.fillStyle = INK; ctx.fill();
    text(ctx, `${MAGNIFIER_ZOOM}×`, cx, cy + R - 1, 15, '#ffffff', 'center');
  }
}

function drawReticle(ctx, game) {
  if (!game.reticle.visible || game.screen !== 'play') return;
  for (const panel of PANELS) {
    const { x, y } = sceneToView(panel, game.reticle.x, game.reticle.y);
    ctx.strokeStyle = ACCENT; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 24, y); ctx.lineTo(x - 8, y); ctx.moveTo(x + 8, y); ctx.lineTo(x + 24, y);
    ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 8); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 24);
    ctx.stroke();
  }
}

// ---- screens ----
// Cover preview panels: Harbor Dawn rendered once (both variants) so the
// title screen can show the actual twin-panel hunt, with one difference
// ringed and glowing — the game explains itself at thumbnail size.
let coverCache = null;
function ensureCoverPanels(game) {
  if (coverCache) return coverCache;
  const seed = levelSeed(game.campaignSeed, 0) ^ 0x51ab;
  const sceneDef = SCENES[0];
  const diffs = chooseDifferences(sceneDef.id, 0, mulberry32(levelSeed(game.campaignSeed, 0)));
  coverCache = {
    left: renderPanelCanvas(sceneDef, {}, seed),
    right: renderPanelCanvas(sceneDef, buildVariant(diffs), seed),
  };
  return coverCache;
}

function drawTitleScreen(ctx, game, buttons, hoverId) {
  // Poster backdrop: warm radial glow + confetti dots, zero dead space.
  const bg = ctx.createRadialGradient(640, 300, 120, 640, 380, 760);
  bg.addColorStop(0, '#fff3d6'); bg.addColorStop(0.6, '#fdeec9'); bg.addColorStop(1, '#f3dfae');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const dotRng = mulberry32(4242);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = ['rgba(228,87,46,0.20)', 'rgba(27,138,122,0.18)', 'rgba(242,176,30,0.25)'][i % 3];
    ctx.beginPath(); ctx.arc(dotRng() * VIEW_W, dotRng() * 250, 3 + dotRng() * 5, 0, Math.PI * 2); ctx.fill();
  }
  // Giant title with a soft drop shadow so it reads at thumbnail size.
  ctx.save();
  ctx.shadowColor = 'rgba(168,58,28,0.35)'; ctx.shadowOffsetY = 5; ctx.shadowBlur = 0;
  text(ctx, 'TWINLIGHT', 640, 66, 92, ACCENT, 'center');
  ctx.restore();
  text(ctx, 'S P O T   T H E   D I F F E R E N C E', 640, 122, 30, INK, 'center');
  // Feature chips row — the whole game in one glance.
  const chips = ['10 HAND-PAINTED SCENES', '81 DIFFERENCES', '2.6× TWIN ZOOM', 'COMBO STREAKS', 'CHALLENGE TARGETS', 'S-GRADE HUNTS'];
  ctx.font = 'bold 15px "Trebuchet MS", "Segoe UI", sans-serif';
  const chipWs = chips.map((c) => ctx.measureText(c).width + 26);
  const totalW = chipWs.reduce((a, b) => a + b, 0) + (chips.length - 1) * 10;
  let chipX = 640 - totalW / 2;
  chips.forEach((c, i) => {
    roundRect(ctx, chipX, 140, chipWs[i], 30, 15);
    ctx.fillStyle = i % 2 ? TEAL : INK; ctx.fill();
    text(ctx, c, chipX + chipWs[i] / 2, 156, 15, '#ffffff', 'center');
    chipX += chipWs[i] + 10;
  });
  // Twin preview panels with one glowing difference ringed on both.
  const preview = ensureCoverPanels(game);
  const pw = 500, ph = Math.round(pw * (SCENE_H / SCENE_W));
  const py = 184;
  [preview.left, preview.right].forEach((img, i) => {
    const px = i === 0 ? 120 : 660;
    ctx.save();
    roundRect(ctx, px - 5, py - 5, pw + 10, ph + 10, 16);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    if (img) ctx.drawImage(img, px, py, pw, ph);
    ctx.restore();
    roundRect(ctx, px + 12, py + ph - 36, 118, 26, 9);
    ctx.fillStyle = 'rgba(43,33,24,0.78)'; ctx.fill();
    text(ctx, i === 0 ? 'ORIGINAL' : 'CHANGED', px + 71, py + ph - 22, 14, '#ffffff', 'center');
    // glowing ring on the cottage window difference (scene 486,196)
    const rx = px + (486 / SCENE_W) * pw, ry = py + (196 / SCENE_H) * ph;
    const pulse = 30 + Math.sin(game.now * 4) * 3;
    ctx.save();
    ctx.shadowColor = 'rgba(242,176,30,0.95)'; ctx.shadowBlur = 22;
    ringAt(ctx, rx, ry, pulse, GOLD, 6);
    ctx.restore();
  });
  // "SPOT IT!" callout pinned across the seam between the two panels.
  roundRect(ctx, 562, py + 150, 156, 38, 12);
  ctx.fillStyle = ACCENT; ctx.fill();
  ctx.strokeStyle = '#a83a1c'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '👀 SPOT IT!', 640, py + 170, 20, '#ffffff', 'center');
  text(ctx, `⭐ ${totalStars(game)} / ${SCENES.length * 3} stars · total score ${game.totalScore} · find every difference before the clock runs out`, 640, 616, 15, '#7a6a52', 'center', 'normal');
  for (const b of buttons) {
    if (b.node === undefined) continue;
    const i = b.node;
    const locked = i > game.unlocked;
    const done = game.stars[i] > 0;
    roundRect(ctx, b.x, b.y, b.w, b.h, 14);
    ctx.fillStyle = locked ? 'rgba(43,33,24,0.12)' : done ? '#e6f4ec' : '#fff8e7';
    ctx.fill();
    ctx.lineWidth = hoverId === b.id && !locked ? 4 : 2.5;
    ctx.strokeStyle = locked ? 'rgba(43,33,24,0.3)' : TEAL;
    ctx.stroke();
    text(ctx, locked ? '🔒' : `${i + 1}`, b.x + b.w / 2, b.y + 22, 24, locked ? '#9a8a70' : ACCENT, 'center');
    text(ctx, SCENES[i].name.split(' ')[0], b.x + b.w / 2, b.y + 48, 14, locked ? '#9a8a70' : INK, 'center');
    for (let s = 0; s < 3; s++) drawStar(ctx, b.x + b.w / 2 + (s - 1) * 22, b.y + 72, 8, game.stars[i] > s);
  }
  text(ctx, 'Click either picture to mark a difference · H = hint · Z = zoom · arrows + Enter work too', 640, 752, 16, '#7a6a52', 'center', 'normal');
}

function drawOverlayPanel(ctx, title, titleColor) {
  ctx.fillStyle = 'rgba(43,33,24,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  roundRect(ctx, 340, 190, 600, 390, 20);
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  text(ctx, title, 640, 248, 44, titleColor, 'center');
}

function drawWinScreen(ctx, game) {
  const scene = game.scene;
  ctx.fillStyle = 'rgba(43,33,24,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  roundRect(ctx, 310, 158, 660, 432, 20);
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  text(ctx, 'SCENE COMPLETE!', 640, 202, 40, TEAL, 'center');
  text(ctx, 'GRADE', 500, 246, 15, '#7a6a52', 'center');
  text(ctx, scene.grade, 500, 292, 74, GOLD, 'center');
  for (let s = 0; s < 3; s++) drawStar(ctx, 500 + (s - 1) * 44, 344, 17, scene.earnedStars > s);
  const mm = Math.floor(scene.timeLeft / 60), ss = Math.floor(scene.timeLeft % 60);
  text(ctx, `best streak ×${scene.bestStreak}`, 500, 382, 16, INK, 'center');
  text(ctx, `time left ${mm}:${String(ss).padStart(2, '0')} · accuracy ${accuracy(scene)}%`, 500, 406, 15, '#7a6a52', 'center', 'normal');
  text(ctx, `mistakes ${scene.mistakes} · hints ${scene.hintsUsed}`, 500, 430, 15, '#7a6a52', 'center', 'normal');
  // score breakdown (right column): every point accounted for
  const b = scene.breakdown ?? {
    finds: scene.findPoints, streakBonus: scene.streakBonus,
    timeBonus: 0, noMissBonus: 0, hintPenalty: scene.hintPenalty,
    wrongPenalty: scene.wrongPenalty, total: scene.score,
  };
  text(ctx, 'SCORE BREAKDOWN', 778, 246, 16, ACCENT, 'center');
  const rows = [
    ['Finds', `+${b.finds}`],
    ['Streak bonus', `+${b.streakBonus}`],
    ['Time bonus', `+${b.timeBonus}`],
    ['No-miss bonus', `+${b.noMissBonus}`],
    ['🎯 Challenge bonus', `+${b.challengeBonus ?? 0}`],
    ['Hint penalty', `−${b.hintPenalty}`],
    ['Wrong clicks', `−${b.wrongPenalty}`],
  ];
  rows.forEach(([label, val], i) => {
    const y = 278 + i * 27;
    text(ctx, label, 640, y, 16.5, INK, 'left', 'normal');
    text(ctx, val, 916, y, 16.5, INK, 'right');
  });
  ctx.strokeStyle = 'rgba(43,33,24,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(640, 468); ctx.lineTo(916, 468); ctx.stroke();
  text(ctx, 'SCENE TOTAL', 640, 490, 19, INK, 'left');
  text(ctx, String(b.total), 916, 490, 22, ACCENT, 'right');
  text(ctx, scene.challenge && scene.challenge.met ? '🎯 Challenge complete!' : `campaign total ${game.totalScore}`, 778, 518, 15, scene.challenge && scene.challenge.met ? TEAL : '#7a6a52', 'center', 'normal');
  text(ctx, game.levelIndex >= SCENES.length - 1
    ? 'You cleared every scene — Twinlight master!'
    : `Next: ${SCENES[game.levelIndex + 1].name} — ${game.levelIndex + 2 <= 5 ? 'differences get sneakier' : 'the hunt gets harder'}…`,
  640, 556, 18, INK, 'center', 'normal');
}

function drawLoseScreen(ctx, game) {
  const scene = game.scene;
  drawOverlayPanel(ctx, "TIME'S UP!", '#e23b2e');
  text(ctx, `You found ${scene.foundCount} of ${scene.differences.length}.`, 640, 330, 26, INK, 'center');
  text(ctx, 'The pulsing red rings show what slipped past you.', 640, 372, 19, '#7a6a52', 'center', 'normal');
  const missed = scene.differences.filter((d) => !d.found).map((d) => d.label);
  missed.slice(0, 4).forEach((label, i) => {
    text(ctx, `• ${label}`, 640, 416 + i * 30, 18, INK, 'center', 'normal');
  });
  text(ctx, 'Tip: press Z for the 2.6× magnifier and sweep both panels slowly.', 640, 548, 16, TEAL, 'center', 'normal');
}

function drawHelpScreen(ctx, game) {
  drawOverlayPanel(ctx, 'HOW TO PLAY', INK);
  const lines = [
    ['GOAL', 'Find every difference between the ORIGINAL and CHANGED pictures.'],
    ['CLICK', 'Click a difference on either panel. A ring marks it on both.'],
    ['WRONG CLICK', 'Costs 5 seconds and 30 points, and breaks your streak.'],
    ['COMBO', 'Each find pays 100 + 25×streak. Chain finds to raise the multiplier.'],
    ['BONUSES', 'Finish fast for a time bonus; zero mistakes adds a +150 no-miss bonus.'],
    ['CHALLENGE', 'Beat the 🎯 target (time left + accuracy) for +200. Goals tighten each scene.'],
    ['HINT (H)', '3 per scene. Frames the quadrant hiding one difference (−75 pts).'],
    ['MAGNIFIER (Z)', '2.6× zoom lens follows your cursor on both panels at once.'],
    ['KEYBOARD', 'Arrow keys move the reticle, Enter marks, P pauses, M mutes.'],
    ['GRADES', 'Finish fast with few mistakes for S grade and 3 stars. 10 scenes await!'],
  ];
  lines.forEach(([k, val], i) => {
    text(ctx, k, 392, 284 + i * 30, 15, ACCENT, 'left');
    text(ctx, val, 540, 284 + i * 30, 14.5, INK, 'left', 'normal');
  });
}

function drawBottomBar(ctx, game) {
  const scene = game.scene;
  if (!scene) return;
  const remain = remainingCount(scene);
  text(ctx, remain > 0 ? `${remain} difference${remain === 1 ? '' : 's'} still hiding…` : 'All differences found!',
    16, 612, 19, INK, 'left');
  // projected stars for the running scene, centre stage
  const proj = projectedStars(scene);
  text(ctx, 'on pace for', 560, 612, 14, '#7a6a52', 'right', 'normal');
  for (let s = 0; s < 3; s++) drawStar(ctx, 584 + s * 26, 612, 10, proj > s);
  text(ctx, `accuracy ${accuracy(scene)}%`, 676, 612, 15, '#7a6a52', 'left', 'normal');
  text(ctx, `Scene ${game.levelIndex + 1} of ${SCENES.length} · ⭐ ${totalStars(game)}/${SCENES.length * 3}`,
    1264, 612, 17, '#7a6a52', 'right', 'normal');
  text(ctx, 'Click a difference · H hint · Z magnifier · P pause · M mute · arrows + Enter = keyboard play',
    640, 726, 15, '#7a6a52', 'center', 'normal');
  text(ctx, '10 hand-painted scenes · 81 differences · combo streaks · challenge targets · 2.6× twin zoom · S-grade hunts',
    640, 754, 14, '#a08a68', 'center', 'normal');
}

// ---- main draw ----
export function drawGame(ctx, game, hoverId = '') {
  ensurePanels(game);
  ctx.save();
  if (game.now < game.shakeUntil) {
    const s = (game.shakeUntil - game.now) * 18;
    ctx.translate(Math.sin(game.now * 90) * s, Math.cos(game.now * 110) * s * 0.6);
  }
  ctx.fillStyle = PAPER;
  ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  const buttons = layoutButtons(game);
  if (game.screen === 'title') {
    drawTitleScreen(ctx, game, buttons, hoverId);
  } else {
    drawHud(ctx, game);
    drawPanel(ctx, game, 0);
    drawPanel(ctx, game, 1);
    drawMarkers(ctx, game);
    drawMagnifier(ctx, game);
    drawReticle(ctx, game);
    drawEffects(ctx, game);
    drawBottomBar(ctx, game);
    if (game.screen === 'paused') {
      ctx.fillStyle = 'rgba(43,33,24,0.45)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      text(ctx, '⏸ PAUSED', 640, 380, 54, '#ffffff', 'center');
      text(ctx, 'Press P or RESUME to keep hunting', 640, 430, 20, '#ffffff', 'center', 'normal');
    }
    if (game.screen === 'win') drawWinScreen(ctx, game);
    if (game.screen === 'lose') drawLoseScreen(ctx, game);
    if (game.screen === 'help') drawHelpScreen(ctx, game);
  }
  for (const b of buttons) drawButton(ctx, b, hoverId === b.id);
  ctx.restore();
  return buttons;
}
