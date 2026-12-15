// state.js — game state machine, scoring, timer and campaign progress.
// Pure logic lives here (no canvas access) so tools/test.mjs can exercise it
// under Node: createGame, startLevel, markAt, useHint, tickTimer, gradeFor.
// v4 scoring: each find pays 100 + streak*25 (streak counted before the find),
// finishing adds a time bonus and a no-miss bonus, and the full breakdown is
// kept on the scene for the win screen. Every scene also carries a Challenge
// target — finish within the goal time at the goal accuracy to earn the
// challenge bonus — so each hunt has a visible second objective.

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
export const FIND_BASE_POINTS = 100;
export const STREAK_POINT_STEP = 25;
export const NO_MISS_BONUS = 150;
export const TIME_BONUS_PER_SECOND = 2;
export const CHALLENGE_BONUS = 200;
// Challenge goal per level: finish with at least this fraction of the clock
// left while holding accuracy at or above the goal. Goals tighten as the
// campaign climbs, mirroring the difference counts.
export const CHALLENGE_GOALS = [
  { timeFrac: 0.35, accuracy: 80 }, { timeFrac: 0.35, accuracy: 85 },
  { timeFrac: 0.4, accuracy: 85 }, { timeFrac: 0.4, accuracy: 90 },
  { timeFrac: 0.45, accuracy: 90 }, { timeFrac: 0.45, accuracy: 90 },
  { timeFrac: 0.5, accuracy: 90 }, { timeFrac: 0.5, accuracy: 95 },
  { timeFrac: 0.5, accuracy: 95 }, { timeFrac: 0.55, accuracy: 95 },
];

export function challengeFor(levelIndex, timeLimit) {
  const goal = CHALLENGE_GOALS[Math.min(levelIndex, CHALLENGE_GOALS.length - 1)];
  return {
    timeLeftGoal: Math.round(timeLimit * goal.timeFrac),
    accuracyGoal: goal.accuracy,
    bonus: CHALLENGE_BONUS,
    met: false,
  };
}

// Live challenge status for the HUD: still achievable while the clock and
// accuracy both hold; a single slip past either goal closes it for the run.
export function challengeStatus(scene) {
  if (!scene || !scene.challenge) return 'none';
  if (scene.challenge.met) return 'met';
  const timeOk = scene.timeLeft >= scene.challenge.timeLeftGoal;
  const accOk = accuracy(scene) >= scene.challenge.accuracyGoal;
  return timeOk && accOk ? 'live' : 'lost';
}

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
    challenge: challengeFor(levelIndex, LEVEL_TIME_LIMITS[levelIndex]),
    lastTickSecond: -1,
    grade: null,
    earnedStars: 0,
    // v3 score bookkeeping for the win-screen breakdown
    findPoints: 0,      // sum of base find points (100 per find)
    streakBonus: 0,     // sum of streak*25 bonuses
    hintPenalty: 0,     // points actually deducted by hints
    wrongPenalty: 0,    // points actually deducted by wrong clicks
    breakdown: null,    // filled by finishScene on a win
  };
  game.effects = [];
  game.reticle = { x: 280, y: 200, visible: false };
  game.screen = 'play';
  return game.scene;
}

// Points for one find: base 100 plus 25 per current streak step. The streak
// is the run of consecutive finds BEFORE this one, so the first find of a run
// pays 100, the second 125, the third 150, and so on. awardFind(scene) always
// predicts exactly what markAt will award for the next find.
export function awardFind(scene) {
  return FIND_BASE_POINTS + scene.streak * STREAK_POINT_STEP;
}

// Combo multiplier shown in the HUD: the next find pays this multiple of base.
export function comboMultiplier(scene) {
  return awardFind(scene) / FIND_BASE_POINTS;
}

// Click accuracy as a percentage: found / (found + mistakes). A clean hunt
// with no clicks yet reads 100%.
export function accuracy(scene) {
  const clicks = scene.foundCount + scene.mistakes;
  if (clicks === 0) return 100;
  return Math.round((scene.foundCount / clicks) * 100);
}

// Stars the current run is on pace for (0 before the first find). Uses the
// same rating shape as gradeFor, discounted by the share still unfound, so
// the HUD projection matches the grade the player would earn by finishing
// cleanly from here.
export function projectedStars(scene) {
  if (!scene || scene.foundCount === 0) return 0;
  const total = scene.differences.length;
  const timeFrac = scene.timeLeft / scene.timeLimit;
  const penalty = scene.mistakes * 6 + scene.hintsUsed * 8;
  const remainingShare = (total - scene.foundCount) / total;
  const rating = 55 + timeFrac * 45 - penalty - remainingShare * 15;
  if (rating >= 72) return 3;
  if (rating >= 55) return 2;
  return 1;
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
    diff.foundOrder = scene.foundCount; // 1-based order badge on the ring
    const points = awardFind(scene);
    scene.score += points;
    scene.findPoints += FIND_BASE_POINTS;
    scene.streakBonus += points - FIND_BASE_POINTS;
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
  const deducted = Math.min(scene.score, WRONG_SCORE_PENALTY);
  scene.score -= deducted;
  scene.wrongPenalty += deducted;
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
  const deducted = Math.min(scene.score, HINT_SCORE_COST);
  scene.score -= deducted;
  scene.hintPenalty += deducted;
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
    const timeBonus = Math.round(scene.timeLeft) * TIME_BONUS_PER_SECOND;
    const noMissBonus = scene.mistakes === 0 ? NO_MISS_BONUS : 0;
    const challengeMet = scene.challenge
      && scene.timeLeft >= scene.challenge.timeLeftGoal
      && accuracy(scene) >= scene.challenge.accuracyGoal;
    if (scene.challenge) scene.challenge.met = !!challengeMet;
    const challengeBonus = challengeMet ? scene.challenge.bonus : 0;
    scene.breakdown = {
      finds: scene.findPoints,
      streakBonus: scene.streakBonus,
      timeBonus,
      noMissBonus,
      challengeBonus,
      hintPenalty: scene.hintPenalty,
      wrongPenalty: scene.wrongPenalty,
      total: scene.score + timeBonus + noMissBonus + challengeBonus,
    };
    scene.score = scene.breakdown.total;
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
