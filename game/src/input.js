// input.js — mouse and keyboard handling: panel clicks, buttons, the
// keyboard reticle, and shortcut keys. Translates raw events into game
// actions and sound/effect feedback.

import { PANEL_LEFT, PANEL_RIGHT, layoutButtons, sceneToView, viewToScene } from './render.js';
import { markAt, useHint, startLevel } from './state.js';
import { SCENE_W, SCENE_H } from './differences.js';
import * as sfx from './audio.js';

const PANELS = [PANEL_LEFT, PANEL_RIGHT];
const BURST_COLORS = ['#e4572e', '#f2b01e', '#1b8a7a', '#e87ab0', '#3d9be8'];

export function panelPointAt(x, y) {
  for (let i = 0; i < 2; i++) {
    const p = PANELS[i];
    if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
      const s = viewToScene(p, x, y); // panels render at 1.1x scene scale
      return { panel: i, x: s.x, y: s.y };
    }
  }
  return null;
}

function buttonAt(game, x, y) {
  const buttons = layoutButtons(game);
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

export function hoverIdAt(game, x, y) {
  const b = buttonAt(game, x, y);
  return b ? b.id : '';
}

function addFindEffects(game, diff, points) {
  diff.foundAt = game.now;
  for (const panel of PANELS) {
    const { x, y } = sceneToView(panel, diff.x, diff.y);
    const particles = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      particles.push({
        vx: Math.cos(a) * (60 + (i % 4) * 26),
        vy: Math.sin(a) * (60 + (i % 3) * 30) - 40,
        r: 3 + (i % 3), color: BURST_COLORS[i % BURST_COLORS.length],
      });
    }
    game.effects.push({ kind: 'burst', x, y, born: game.now, particles });
  }
  const pop = sceneToView(PANEL_LEFT, diff.x, diff.y);
  game.effects.push({
    kind: 'popup', label: `+${points}`,
    x: pop.x, y: pop.y - 30, born: game.now,
  });
}

function applyMark(game, sceneX, sceneY, panelIndex) {
  const event = markAt(game, sceneX, sceneY);
  if (event.type === 'find' || event.type === 'win') {
    addFindEffects(game, event.diff, event.points);
    sfx.playFind(event.streak - 1);
    if (event.type === 'win') sfx.playWin();
  } else if (event.type === 'wrong') {
    const panel = PANELS[panelIndex];
    const v = sceneToView(panel, sceneX, sceneY);
    game.effects.push({ kind: 'xmark', x: v.x, y: v.y, born: game.now });
    sfx.playWrong();
  } else if (event.type === 'lose') {
    sfx.playWrong(); sfx.playLose();
  }
  return event;
}

export function pressButton(game, id) {
  sfx.playClick();
  if (id === 'play') { startLevel(game, game.unlocked); return; }
  if (id.startsWith('level:')) {
    const i = Number(id.slice(6));
    if (i <= game.unlocked) startLevel(game, i);
    return;
  }
  switch (id) {
    case 'hint': {
      const t = useHint(game);
      if (t) sfx.playHint();
      break;
    }
    case 'magnifier': game.magnifier = !game.magnifier; break;
    case 'pause':
      if (game.screen === 'play') game.screen = 'paused';
      else if (game.screen === 'paused') game.screen = 'play';
      break;
    case 'help':
      game.helpReturn = game.screen === 'title' ? 'title' : 'play';
      game.screen = 'help';
      break;
    case 'close-help': game.screen = game.helpReturn; break;
    case 'map': game.screen = 'title'; break;
    case 'mute':
      game.muted = !game.muted;
      sfx.setMuted(game.muted);
      break;
    case 'restart': case 'replay': startLevel(game, game.levelIndex); break;
    case 'next':
      if (game.levelIndex >= 9) game.screen = 'title';
      else startLevel(game, game.levelIndex + 1);
      break;
    default: break;
  }
}

export function handlePointerDown(game, x, y) {
  const b = buttonAt(game, x, y);
  if (b && !b.disabled) { pressButton(game, b.id); return; }
  if (game.screen !== 'play') return;
  const hit = panelPointAt(x, y);
  if (hit) applyMark(game, hit.x, hit.y, hit.panel);
}

export function handlePointerMove(game, x, y) {
  const hit = panelPointAt(x, y);
  if (hit) game.pointer = { x: hit.x, y: hit.y, panel: hit.panel };
  else game.pointer.panel = -1;
}

export function handleKey(game, key) {
  const k = key.toLowerCase();
  if (k === 'm') { pressButton(game, 'mute'); return; }
  if (game.screen === 'help') {
    if (k === 'escape' || k === 'enter') pressButton(game, 'close-help');
    return;
  }
  if (game.screen === 'title') {
    if (k === 'enter' || k === ' ') pressButton(game, 'play');
    return;
  }
  if (game.screen === 'win') {
    if (k === 'enter') pressButton(game, 'next');
    return;
  }
  if (game.screen === 'lose') {
    if (k === 'enter') pressButton(game, 'replay');
    return;
  }
  // play / paused
  if (k === 'p' || k === 'escape') { pressButton(game, 'pause'); return; }
  if (game.screen !== 'play') return;
  if (k === 'h') { pressButton(game, 'hint'); return; }
  if (k === 'z') { pressButton(game, 'magnifier'); return; }
  const step = 14;
  const r = game.reticle;
  if (k === 'arrowleft') { r.x = Math.max(0, r.x - step); r.visible = true; }
  else if (k === 'arrowright') { r.x = Math.min(SCENE_W, r.x + step); r.visible = true; }
  else if (k === 'arrowup') { r.y = Math.max(0, r.y - step); r.visible = true; }
  else if (k === 'arrowdown') { r.y = Math.min(SCENE_H, r.y + step); r.visible = true; }
  else if (k === 'enter' && r.visible) applyMark(game, r.x, r.y, 0);
}
