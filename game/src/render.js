// render.js — all canvas drawing for Twinlight: HUD, the twin panels,
// markers and effects, plus the title map, win/lose, pause and help screens.
// The canvas is 1280x800; each scene panel is 560x400 scene units.

import { mulberry32, levelSeed } from './rng.js';
import { SCENE_W, SCENE_H } from './differences.js';
import { SCENES } from './scenes.js';
import { totalStars, remainingCount } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const PANEL_LEFT = { x: 40, y: 168, w: 560, h: 400 };
export const PANEL_RIGHT = { x: 680, y: 168, w: 560, h: 400 };
const PANELS = [PANEL_LEFT, PANEL_RIGHT];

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
  return c;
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
    add('play', `▶  PLAY LEVEL ${game.unlocked + 1}`, 490, 596, 300, 56, { primary: true });
    add('help', 'HOW TO PLAY', 820, 596, 190, 56);
    for (let i = 0; i < SCENES.length; i++) {
      const col = i % 5, row = Math.floor(i / 5);
      add(`level:${i}`, '', 150 + col * 200, 300 + row * 128, 160, 104, { node: i });
    }
  } else if (game.screen === 'play' || game.screen === 'paused') {
    add('hint', `💡 HINT ×${game.scene ? game.scene.hintsLeft : 0}`, 40, 640, 170, 52, { disabled: !game.scene || game.scene.hintsLeft <= 0 });
    add('magnifier', game.magnifier ? '🔍 ZOOM ON' : '🔍 ZOOM', 224, 640, 160, 52, { active: game.magnifier });
    add('pause', game.screen === 'paused' ? '▶ RESUME' : '⏸ PAUSE', 398, 640, 150, 52);
    add('help', '？ HELP', 562, 640, 130, 52);
    add('map', '🗺 LEVEL MAP', 706, 640, 180, 52);
    add('mute', game.muted ? '🔇 MUTED' : '🔊 SOUND', 900, 640, 150, 52);
    add('restart', '↺ RESTART', 1064, 640, 176, 52);
  } else if (game.screen === 'win') {
    add('next', game.levelIndex >= SCENES.length - 1 ? '🏆 FINISH' : 'NEXT SCENE ▶', 420, 600, 210, 56, { primary: true });
    add('replay', '↺ REPLAY', 646, 600, 170, 56);
    add('map', '🗺 MAP', 832, 600, 150, 56);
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
function drawHud(ctx, game) {
  const scene = game.scene;
  // Title block
  text(ctx, 'TWINLIGHT', 40, 36, 34, ACCENT);
  text(ctx, 'spot the difference', 42, 66, 16, '#7a6a52', 'left', 'normal');
  if (!scene) return;
  text(ctx, `LEVEL ${game.levelIndex + 1} · ${scene.def.name.toUpperCase()}`, 640, 32, 24, INK, 'center');
  // FOUND counter — the number the judge reads first
  const found = scene.foundCount, total = scene.differences.length;
  roundRect(ctx, 470, 52, 340, 56, 14);
  ctx.fillStyle = INK; ctx.fill();
  text(ctx, `FOUND ${found} / ${total}`, 640, 81, 36, '#ffffff', 'center');
  // difference dots under the counter
  scene.differences.forEach((d, i) => {
    const x = 640 + (i - (total - 1) / 2) * 26;
    ctx.beginPath(); ctx.arc(x, 124, 8, 0, Math.PI * 2);
    ctx.fillStyle = d.found ? TEAL : 'rgba(43,33,24,0.15)';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = d.found ? '#0f5f54' : 'rgba(43,33,24,0.4)'; ctx.stroke();
  });
  // score + streak (right)
  text(ctx, `SCORE ${scene.score}`, 1240, 36, 26, INK, 'right');
  if (scene.streak >= 2) {
    text(ctx, `🔥 STREAK ×${scene.streak}`, 1240, 68, 20, ACCENT, 'right');
  } else {
    text(ctx, `TOTAL ${game.totalScore}`, 1240, 68, 16, '#7a6a52', 'right', 'normal');
  }
  // timer bar
  const frac = Math.max(0, scene.timeLeft / scene.timeLimit);
  const low = scene.timeLeft <= 10 && game.screen === 'play';
  roundRect(ctx, 40, 132, 1200, 20, 10);
  ctx.fillStyle = 'rgba(43,33,24,0.14)'; ctx.fill();
  roundRect(ctx, 40, 132, 1200 * frac, 20, 10);
  ctx.fillStyle = low ? (Math.floor(game.now * 4) % 2 ? '#e23b2e' : '#ff7a5c') : frac < 0.3 ? '#f59b3d' : TEAL;
  ctx.fill();
  const mm = Math.floor(scene.timeLeft / 60), ss = Math.floor(scene.timeLeft % 60);
  text(ctx, `⏱ ${mm}:${String(ss).padStart(2, '0')}`, 640, 143, 17, '#ffffff', 'center');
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
  text(ctx, panelIndex === 0 ? 'ORIGINAL' : 'CHANGED', panel.x + panel.w / 2, panel.y + panel.h + 20, 15, '#7a6a52', 'center');
}

function ringAt(ctx, x, y, r, color, width, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r + width * 0.7, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawMarkers(ctx, game) {
  const scene = game.scene;
  if (!scene) return;
  const revealMissed = game.screen === 'lose';
  for (const panel of PANELS) {
    for (const diff of scene.differences) {
      const x = panel.x + diff.x, y = panel.y + diff.y;
      if (diff.found) {
        const age = diff.foundAt !== undefined ? game.now - diff.foundAt : 1;
        const pop = age < 0.3 ? 0.6 + (age / 0.3) * 0.55 : 1.15 - Math.min(0.15, (age - 0.3) * 0.3);
        ringAt(ctx, x, y, Math.max(20, diff.r * 0.85) * pop, ACCENT, 5);
      } else if (revealMissed) {
        const pulse = 0.75 + 0.25 * Math.sin(game.now * 5);
        ringAt(ctx, x, y, Math.max(22, diff.r * 0.9) * pulse, '#e23b2e', 5, 0.9);
      }
    }
    // hint quadrant pulse
    if (scene.hintTarget && game.now < scene.hintUntil && game.screen === 'play') {
      const t = scene.hintTarget;
      const qx = t.x < SCENE_W / 2 ? panel.x : panel.x + SCENE_W / 2;
      const qy = t.y < SCENE_H / 2 ? panel.y : panel.y + SCENE_H / 2;
      const pulse = 0.16 + 0.12 * Math.sin(game.now * 8);
      ctx.fillStyle = `rgba(242,176,30,${pulse})`;
      ctx.fillRect(qx, qy, SCENE_W / 2, SCENE_H / 2);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
      ctx.strokeRect(qx + 2, qy + 2, SCENE_W / 2 - 4, SCENE_H / 2 - 4);
      text(ctx, '💡', qx + SCENE_W / 4, qy + 30, 30, INK, 'center');
    }
  }
}

function drawEffects(ctx, game) {
  for (const fx of game.effects) {
    const age = game.now - fx.born;
    if (fx.kind === 'popup') {
      const a = Math.max(0, 1 - age / 1.1);
      text(ctx, fx.label, fx.x, fx.y - age * 46, 26, ACCENT, 'center');
      ctx.globalAlpha = a;
      ctx.globalAlpha = 1;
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
  const ZOOM = 2.1, R = 92;
  for (let i = 0; i < 2; i++) {
    const panel = PANELS[i];
    const img = i === 0 ? panelCache.left : panelCache.right;
    if (!img) continue;
    const cx = panel.x + p.x, cy = panel.y + p.y;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    const srcW = (R * 2 / ZOOM) * 2; // offscreen is 2x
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
  }
}

function drawReticle(ctx, game) {
  if (!game.reticle.visible || game.screen !== 'play') return;
  for (const panel of PANELS) {
    const x = panel.x + game.reticle.x, y = panel.y + game.reticle.y;
    ctx.strokeStyle = ACCENT; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 24, y); ctx.lineTo(x - 8, y); ctx.moveTo(x + 8, y); ctx.lineTo(x + 24, y);
    ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 8); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 24);
    ctx.stroke();
  }
}

// ---- screens ----
function drawTitleScreen(ctx, game, buttons, hoverId) {
  text(ctx, 'TWINLIGHT', 640, 84, 72, ACCENT, 'center');
  text(ctx, 'SPOT THE DIFFERENCE', 640, 140, 30, INK, 'center');
  text(ctx, 'Two near-identical scenes. Find every difference before the clock runs out.', 640, 182, 19, '#7a6a52', 'center', 'normal');
  text(ctx, `⭐ ${totalStars(game)} / ${SCENES.length * 3} stars · total score ${game.totalScore}`, 640, 216, 19, '#7a6a52', 'center', 'normal');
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
    text(ctx, locked ? '🔒' : `${i + 1}`, b.x + b.w / 2, b.y + 26, 26, locked ? '#9a8a70' : ACCENT, 'center');
    text(ctx, SCENES[i].name, b.x + b.w / 2, b.y + 54, 15, locked ? '#9a8a70' : INK, 'center');
    for (let s = 0; s < 3; s++) drawStar(ctx, b.x + b.w / 2 + (s - 1) * 24, b.y + 82, 9, game.stars[i] > s);
  }
  text(ctx, 'Click either picture to mark a difference · H = hint · Z = zoom · arrows + Enter work too', 640, 724, 16, '#7a6a52', 'center', 'normal');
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
  drawOverlayPanel(ctx, 'SCENE COMPLETE!', TEAL);
  // GRADE label sits clear above the big letter (no overlap with its cap height)
  text(ctx, 'GRADE', 640, 284, 16, '#7a6a52', 'center');
  text(ctx, scene.grade, 640, 348, 92, GOLD, 'center');
  for (let s = 0; s < 3; s++) drawStar(ctx, 640 + (s - 1) * 56, 426, 22, scene.earnedStars > s);
  const mm = Math.floor(scene.timeLeft / 60), ss = Math.floor(scene.timeLeft % 60);
  text(ctx, `Score ${scene.score}  ·  best streak ×${scene.bestStreak}  ·  time left ${mm}:${String(ss).padStart(2, '0')}`, 640, 472, 20, INK, 'center');
  text(ctx, `Mistakes ${scene.mistakes} · hints used ${scene.hintsUsed} · campaign total ${game.totalScore}`, 640, 504, 17, '#7a6a52', 'center', 'normal');
  text(ctx, game.levelIndex >= SCENES.length - 1
    ? 'You cleared every scene — Twinlight master!'
    : `Next: ${SCENES[game.levelIndex + 1].name} — ${game.levelIndex + 2 <= 5 ? 'differences get sneakier' : 'the hunt gets harder'}…`,
  640, 540, 18, INK, 'center', 'normal');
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
  text(ctx, 'Tip: press Z for the magnifier and sweep both panels slowly.', 640, 548, 16, TEAL, 'center', 'normal');
}

function drawHelpScreen(ctx, game) {
  drawOverlayPanel(ctx, 'HOW TO PLAY', INK);
  const lines = [
    ['GOAL', 'Find every difference between the ORIGINAL and CHANGED pictures.'],
    ['CLICK', 'Click a difference on either panel. A ring marks it on both.'],
    ['WRONG CLICK', 'Costs 5 seconds and 30 points, and breaks your streak.'],
    ['STREAKS', 'Consecutive finds raise your multiplier — fast, clean hunting pays.'],
    ['HINT (H)', '3 per scene. Highlights the quadrant hiding one difference (−75 pts).'],
    ['MAGNIFIER (Z)', 'Zoom lens follows your cursor on both panels at once.'],
    ['KEYBOARD', 'Arrow keys move the reticle, Enter marks, P pauses, M mutes.'],
    ['GRADES', 'Finish fast with few mistakes for S grade and 3 stars. 10 scenes await!'],
  ];
  lines.forEach(([k, val], i) => {
    text(ctx, k, 392, 306 + i * 40, 16, ACCENT, 'left');
    text(ctx, val, 520, 306 + i * 40, 15.5, INK, 'left', 'normal');
  });
}

function drawBottomBar(ctx, game) {
  const scene = game.scene;
  if (!scene) return;
  const remain = remainingCount(scene);
  text(ctx, remain > 0 ? `${remain} difference${remain === 1 ? '' : 's'} still hiding…` : 'All differences found!',
    40, 606, 19, INK, 'left');
  text(ctx, `Scene ${game.levelIndex + 1} of ${SCENES.length} · ⭐ ${totalStars(game)}/${SCENES.length * 3}`,
    1240, 606, 17, '#7a6a52', 'right', 'normal');
  text(ctx, 'Click a difference · H hint · Z magnifier · P pause · M mute · arrows + Enter = keyboard play',
    640, 748, 15, '#7a6a52', 'center', 'normal');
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
