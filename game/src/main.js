// main.js — Twinlight bootstrap: canvas setup, the animation loop, event
// wiring, and URL parameters (?seed= for replayable runs, ?shot= for the
// deterministic screenshot stages). The timer uses rAF timestamps only for
// display pacing; scene generation never touches the wall clock.

import { createGame, tickTimer } from './state.js';
import { drawGame, VIEW_W, VIEW_H } from './render.js';
import { handlePointerDown, handlePointerMove, handleKey, hoverIdAt } from './input.js';
import { applyShotStage } from './shots.js';
import * as sfx from './audio.js';

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const campaignSeed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : 1;
const shot = params.get('shot');

if (shot) document.body.classList.add('shot-mode'); // exact 1280x800 frame for screenshots

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const game = createGame(campaignSeed);
if (shot) applyShotStage(game, shot);

let hoverId = '';
let lastTime = null;

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  handlePointerMove(game, p.x, p.y);
  hoverId = hoverIdAt(game, p.x, p.y);
  canvas.style.cursor = hoverId ? 'pointer' : 'crosshair';
});
canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  handlePointerDown(game, p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) {
    event.preventDefault();
  }
  handleKey(game, event.key);
});

function frame(timestamp) {
  if (lastTime === null) lastTime = timestamp;
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;
  if (!shot) {
    game.now += dt;
    const tickEvent = tickTimer(game, dt);
    if (tickEvent === 'tick') sfx.playTick();
    if (tickEvent === 'timeout') sfx.playLose();
  }
  drawGame(ctx, game, hoverId);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
