// state.js — game state machine, scoring, timer and campaign progress.
// Pure logic lives here (no canvas access) so tools/test.mjs can exercise it
// under Node: createGame, startLevel, markAt, useHint, tickTimer, gradeFor.

import { mulberry32, levelSeed } from './rng.js';
import {
  LEVEL_TIME_LIMITS, chooseDifferences, buildVariant, findDifferenceAt,
} from './differences.js';
import { SCENES } from './scenes.js';

export const HINTS_PER_SCENE = 3;
export const WRONG_TIME_PENALTY = 5;   // seconds
export const WRONG_SCORE_PENALTY = 30;
export const HINT_SCORE_COST = 75;
export const HINT_SECONDS = 2.6;

export function createGame(campaignSeed = 1) {
  return {
    campaignSeed,
    screen: 'title',           // title | play | paused | win | lose | help
    helpReturn: 'title',
    levelIndex: 0,
    unlocked: 0,               // highest level index playable
    stars: new Array(SCENES.length).fill(0),
    totalScore: 0,
    scene: null,               // active scene state, see startLevel
    muted: false,
    magnifier: false,
    reticle: { x: 280, y: 200, visible: false },
    pointer: { x: -1, y: -1, panel: -1 }, // scene coords + panel 0/1
    effects: [],               // transient visual effects (rings, popups, X marks)
    shakeUntil: 0,
    now: 0,                    // seconds, advanced by the render loop
  };
}

export function startLevel(game, levelIndex) {
  const rng = mulberry32(levelSeed(game.campaignSeed, levelIndex));
  const sceneDef = SCENES[levelIndex];
  const differences = chooseDifferences(sceneDef.id, levelIndex, rng);
  game.levelIndex = levelIndex;
  game.scene = {
    def: sceneDef,
    differences,
    variant: buildVariant(differences),
    foundCount: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    mistakes: 0,
    hintsLeft: HINTS_PER_SCENE,
    hintsUsed: 0,
    timeLimit: LEVEL_TIME_LIMITS[levelIndex],
    timeLeft: LEVEL_TIME_LIMITS[levelIndex],
    hintUntil: 0,
    hintTarget: null,
    lastTickSecond: -1,
    grade: null,
    earnedStars: 0,
  };
  game.effects = [];
  game.reticle = { x: 280, y: 200, visible: false };
  game.screen = 'play';
  return game.scene;
}

// Points for one find: base + speed bonus, scaled by the streak multiplier.
export function awardFind(scene) {
  const speedBonus = Math.round(50 * (scene.timeLeft / scene.timeLimit));
  const multiplier = 1 + Math.min(scene.streak, 8) * 0.25;
  return Math.round((100 + speedBonus) * multiplier);
}

// Attempt to mark scene-space point (x, y). Returns an event object the
// caller turns into sound/effects: { type: 'find'|'wrong'|'win', ... }.
export function markAt(game, x, y) {
  const scene = game.scene;
  if (!scene || game.screen !== 'play') return { type: 'ignored' };
  const diff = findDifferenceAt(scene.differences, x, y);
  if (diff) {
    diff.found = true;
    scene.foundCount += 1;
    const points = awardFind(scene);
    scene.score += points;
    scene.streak += 1;
    scene.bestStreak = Math.max(scene.bestStreak, scene.streak);
    const event = { type: 'find', diff, points, streak: scene.streak };
    if (scene.foundCount >= scene.differences.length) {
      finishScene(game, true);
      return { ...event, type: 'win' };
    }
    return event;
  }
  scene.mistakes += 1;
  scene.streak = 0;
  scene.score = Math.max(0, scene.score - WRONG_SCORE_PENALTY);
  scene.timeLeft = Math.max(0, scene.timeLeft - WRONG_TIME_PENALTY);
  game.shakeUntil = game.now + 0.25;
  if (scene.timeLeft <= 0) { finishScene(game, false); return { type: 'lose' }; }
  return { type: 'wrong' };
}

// Spend a hint: highlight the quadrant holding one unfound difference.
export function useHint(game) {
  const scene = game.scene;
  if (!scene || game.screen !== 'play' || scene.hintsLeft <= 0) return null;
  const unfound = scene.differences.filter((d) => !d.found);
  if (unfound.length === 0) return null;
  const target = unfound[0];
  scene.hintsLeft -= 1;
  scene.hintsUsed += 1;
  scene.score = Math.max(0, scene.score - HINT_SCORE_COST);
  scene.streak = 0;
  scene.hintTarget = target;
  scene.hintUntil = game.now + HINT_SECONDS;
  return target;
}

// Advance the countdown. Returns 'tick' on each whole second under 10s,
// 'timeout' when the clock runs out, otherwise null.
export function tickTimer(game, dt) {
  const scene = game.scene;
  if (!scene || game.screen !== 'play') return null;
  scene.timeLeft -= dt;
  if (scene.timeLeft <= 0) {
    scene.timeLeft = 0;
    finishScene(game, false);
    return 'timeout';
  }
  const whole = Math.ceil(scene.timeLeft);
  if (whole <= 10 && whole !== scene.lastTickSecond) {
    scene.lastTickSecond = whole;
    return 'tick';
  }
  return null;
}

// Grade from accuracy, speed and hint use. S is flawless-ish and fast.
export function gradeFor(scene) {
  const total = scene.differences.length;
  const timeFrac = scene.timeLeft / scene.timeLimit;
  const penalty = scene.mistakes * 6 + scene.hintsUsed * 8;
  const rating = 55 + timeFrac * 45 - penalty;
  if (rating >= 88) return { grade: 'S', stars: 3 };
  if (rating >= 72) return { grade: 'A', stars: 3 };
  if (rating >= 55) return { grade: 'B', stars: 2 };
  return { grade: 'C', stars: 1 };
}

export function finishScene(game, won) {
  const scene = game.scene;
  if (!scene) return;
  if (won) {
    const { grade, stars } = gradeFor(scene);
    scene.grade = grade;
    scene.earnedStars = stars;
    scene.score += Math.round(scene.timeLeft) * 2; // time bonus
    game.totalScore += scene.score;
    game.stars[game.levelIndex] = Math.max(game.stars[game.levelIndex], stars);
    game.unlocked = Math.min(SCENES.length - 1, Math.max(game.unlocked, game.levelIndex + 1));
    game.screen = 'win';
  } else {
    game.screen = 'lose';
  }
}

export function totalStars(game) { return game.stars.reduce((a, b) => a + b, 0); }
export function remainingCount(scene) { return scene.differences.length - scene.foundCount; }
