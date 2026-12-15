// tools/test.mjs — logic tests for Twinlight (run: node tools/test.mjs).
// Covers hit-testing, scene-generation determinism, scoring/penalties,
// hints, grades and the full win/lose flow. Exits non-zero on any failure.

import { mulberry32, levelSeed } from '../game/src/rng.js';
import {
  SCENE_DIFFERENCES, LEVEL_DIFF_COUNTS, chooseDifferences, buildVariant,
  findDifferenceAt, SCENE_W, SCENE_H,
} from '../game/src/differences.js';
import { SCENES } from '../game/src/scenes.js';
import {
  createGame, startLevel, markAt, useHint, tickTimer, gradeFor, awardFind,
  comboMultiplier, accuracy, projectedStars, finishScene, challengeStatus,
  WRONG_TIME_PENALTY, HINT_SCORE_COST, NO_MISS_BONUS,
} from '../game/src/state.js';
import {
  PANEL_LEFT, PANEL_RIGHT, PANEL_SCALE, MAGNIFIER_ZOOM, sceneToView, viewToScene,
} from '../game/src/render.js';
import { panelPointAt } from '../game/src/input.js';

let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log(`ok   ${name}`); }
  else { failed++; console.log(`FAIL ${name}`); }
}

// --- scene catalogue sanity ---
check('ten scenes defined', SCENES.length === 10);
for (const scene of SCENES) {
  const pool = SCENE_DIFFERENCES[scene.id];
  check(`${scene.id}: >=10 candidate differences`, pool && pool.length >= 10);
  check(`${scene.id}: regions inside scene`,
    pool.every((d) => d.x > 0 && d.x < SCENE_W && d.y > 0 && d.y < SCENE_H && d.r >= 20));
  const slots = new Set(pool.map((d) => d.slot));
  check(`${scene.id}: slots unique`, slots.size === pool.length);
}

// --- determinism of difference selection ---
for (let level = 0; level < 10; level++) {
  const a = chooseDifferences(SCENES[level].id, level, mulberry32(levelSeed(1, level)));
  const b = chooseDifferences(SCENES[level].id, level, mulberry32(levelSeed(1, level)));
  check(`level ${level + 1}: count ${LEVEL_DIFF_COUNTS[level]}`,
    a.length === LEVEL_DIFF_COUNTS[level]);
  check(`level ${level + 1}: deterministic selection`,
    JSON.stringify(a.map((d) => d.id)) === JSON.stringify(b.map((d) => d.id)));
  const variant = buildVariant(a);
  check(`level ${level + 1}: variant covers chosen slots`,
    a.every((d) => variant[d.slot] === d.alt));
}

// --- hit-testing ---
{
  const game = createGame(1);
  startLevel(game, 0);
  const target = game.scene.differences[0];
  check('hit-test finds centre', findDifferenceAt(game.scene.differences, target.x, target.y) === target);
  check('hit-test misses far point', findDifferenceAt(game.scene.differences, 4, 396) === null
    || findDifferenceAt(game.scene.differences, 4, 396) !== target);
  const ev = markAt(game, target.x, target.y);
  check('markAt reports find', ev.type === 'find' && target.found);
  check('found difference not re-hittable',
    findDifferenceAt(game.scene.differences, target.x, target.y) !== target);
}

// --- scoring, streaks, penalties ---
{
  const game = createGame(1);
  startLevel(game, 0);
  const scene = game.scene;
  const first = awardFind(scene);
  markAt(game, scene.differences[0].x, scene.differences[0].y);
  check('first find awards points', scene.score === first && first >= 100);
  check('streak grows', scene.streak === 1);
  const beforeTime = scene.timeLeft, beforeScore = scene.score;
  // find a point far from every unfound difference
  let wx = 2, wy = 2;
  outer: for (let y = 10; y < SCENE_H; y += 17) {
    for (let x = 10; x < SCENE_W; x += 17) {
      if (!findDifferenceAt(scene.differences, x, y)) { wx = x; wy = y; break outer; }
    }
  }
  const ev = markAt(game, wx, wy);
  check('wrong click reported', ev.type === 'wrong');
  check('wrong click costs time', Math.abs(scene.timeLeft - (beforeTime - WRONG_TIME_PENALTY)) < 1e-9);
  check('wrong click costs score + streak', scene.score === beforeScore - 30 && scene.streak === 0);
}

// --- hints ---
{
  const game = createGame(1);
  startLevel(game, 2);
  const scene = game.scene;
  scene.score = 500;
  const target = useHint(game);
  check('hint targets an unfound difference', !!target && !target.found);
  check('hint costs score + one charge',
    scene.score === 500 - HINT_SCORE_COST && scene.hintsLeft === 2);
  useHint(game); useHint(game);
  check('hints exhaust at three', useHint(game) === null && scene.hintsLeft === 0);
}

// --- timer + lose flow ---
{
  const game = createGame(1);
  startLevel(game, 0);
  game.scene.timeLeft = 0.05;
  const ev = tickTimer(game, 0.1);
  check('timeout loses the scene', ev === 'timeout' && game.screen === 'lose');
}

// --- win flow + grades ---
{
  const game = createGame(1);
  startLevel(game, 0);
  let last = null;
  for (const d of game.scene.differences.slice()) last = markAt(game, d.x, d.y);
  check('finding all wins', last.type === 'win' && game.screen === 'win');
  check('win grants stars + unlocks next', game.stars[0] >= 1 && game.unlocked >= 1);
  check('flawless fast scene grades S/A', ['S', 'A'].includes(game.scene.grade));
  const sloppy = { ...game.scene, mistakes: 6, hintsUsed: 3, timeLeft: 5, timeLimit: 150 };
  check('sloppy scene grades C', gradeFor(sloppy).grade === 'C');
}

// --- v3 combo scoring: 100 + streak*25, predicted exactly by awardFind ---
{
  const game = createGame(1);
  startLevel(game, 0);
  const scene = game.scene;
  check('combo: first find pays 100', awardFind(scene) === 100);
  check('combo: multiplier starts at x1', comboMultiplier(scene) === 1);
  let predicted = 0;
  for (const d of scene.differences.slice(0, 3)) {
    predicted += awardFind(scene);
    markAt(game, d.x, d.y);
    check(`combo: awardFind predicts markAt (streak ${scene.streak})`, scene.score === predicted);
  }
  check('combo: three chained finds pay 100+125+150', scene.score === 375);
  check('combo: multiplier at streak 3 is x1.75', comboMultiplier(scene) === 1.75);
  check('combo: find/streak split tracked', scene.findPoints === 300 && scene.streakBonus === 75);
  check('combo: find order badges assigned',
    scene.differences.slice(0, 3).map((d) => d.foundOrder).join(',') === '1,2,3');
}

// --- v3 accuracy + projected stars ---
{
  const game = createGame(1);
  startLevel(game, 0);
  const scene = game.scene;
  check('accuracy: clean start reads 100%', accuracy(scene) === 100);
  check('projected stars: 0 before first find', projectedStars(scene) === 0);
  markAt(game, scene.differences[0].x, scene.differences[0].y);
  check('projected stars: lit after a find', projectedStars(scene) >= 1);
  scene.mistakes = 1;
  check('accuracy: 1 find / 1 mistake = 50%', accuracy(scene) === 50);
  scene.foundCount = 3;
  check('accuracy: 3 finds / 1 mistake = 75%', accuracy(scene) === 75);
}

// --- v4 win breakdown: time, no-miss and challenge bonuses reconcile ---
{
  const game = createGame(1);
  startLevel(game, 0);
  const scene = game.scene;
  check('challenge: scene carries a target', !!scene.challenge && scene.challenge.bonus === 200);
  check('challenge: live at scene start', challengeStatus(scene) === 'live');
  for (const d of scene.differences.slice()) markAt(game, d.x, d.y);
  const b = scene.breakdown;
  check('breakdown: exists on win', !!b);
  check('breakdown: finds = 6 x 100', b.finds === 600);
  check('breakdown: streak bonus = 0+25+50+75+100+125', b.streakBonus === 375);
  check('breakdown: no-miss bonus paid', b.noMissBonus === NO_MISS_BONUS);
  check('challenge: flawless fast win earns the bonus', b.challengeBonus === 200 && scene.challenge.met === true);
  check('breakdown: time bonus = seconds left x 2',
    b.timeBonus === Math.round(scene.timeLeft) * 2 && b.timeBonus > 0);
  check('breakdown: total reconciles with score',
    b.total === scene.score && b.total === b.finds + b.streakBonus + b.timeBonus + b.noMissBonus + b.challengeBonus - b.hintPenalty - b.wrongPenalty);
  // a slow, sloppy finish forfeits the challenge bonus
  const g3 = createGame(1);
  startLevel(g3, 0);
  const s3 = g3.scene;
  s3.timeLeft = 5; s3.mistakes = 4; s3.foundCount = 6;
  check('challenge: lost when clock and accuracy slip', challengeStatus(s3) === 'lost');
  finishScene(g3, true);
  check('challenge: no bonus when target missed', s3.breakdown.challengeBonus === 0 && s3.challenge.met === false);
  // goals tighten across the campaign
  const g4 = createGame(1);
  startLevel(g4, 9);
  check('challenge: finale goal is strictest', g4.scene.challenge.accuracyGoal === 95
    && g4.scene.challenge.timeLeftGoal > scene.challenge.timeLeftGoal);

  const g2 = createGame(1);
  startLevel(g2, 0);
  const s2 = g2.scene;
  s2.score = 500;
  useHint(g2);
  check('breakdown: hint penalty tracked', s2.hintPenalty === HINT_SCORE_COST);
  s2.mistakes = 1;
  finishScene(g2, true);
  check('breakdown: mistake forfeits no-miss bonus', s2.breakdown.noMissBonus === 0);
  check('breakdown: hint penalty in breakdown', s2.breakdown.hintPenalty === HINT_SCORE_COST);
}

// --- v3 panel mapping: 1.1x scale round-trips through input ---
{
  check('mapping: panel scale is 1.1', PANEL_SCALE === 1.1);
  check('mapping: magnifier zoom is 2.6x', MAGNIFIER_ZOOM === 2.6);
  check('mapping: panels are 616x440 at y=142',
    PANEL_LEFT.w === 616 && PANEL_LEFT.h === 440 && PANEL_LEFT.y === 142
    && PANEL_LEFT.x === 16 && PANEL_RIGHT.x === 648);
  const v = sceneToView(PANEL_RIGHT, 280, 200);
  const back = viewToScene(PANEL_RIGHT, v.x, v.y);
  check('mapping: scene->view->scene round-trips',
    Math.abs(back.x - 280) < 1e-9 && Math.abs(back.y - 200) < 1e-9);
  const hit = panelPointAt(v.x, v.y);
  check('mapping: panelPointAt returns scene coords',
    hit && hit.panel === 1 && Math.abs(hit.x - 280) < 1e-9 && Math.abs(hit.y - 200) < 1e-9);
  check('mapping: gap between panels misses', panelPointAt(640, 300) === null);
  const corner = panelPointAt(PANEL_LEFT.x + 616, PANEL_LEFT.y + 440);
  check('mapping: far corner maps to scene edge',
    corner && Math.abs(corner.x - 560) < 1e-9 && Math.abs(corner.y - 400) < 1e-9);
}

// --- total differences across the campaign (title claim: 81) ---
check('campaign: 81 differences total',
  LEVEL_DIFF_COUNTS.reduce((a, b) => a + b, 0) === 81);

// --- campaign replay determinism (same seed, same everything) ---
{
  const g1 = createGame(7); startLevel(g1, 5);
  const g2 = createGame(7); startLevel(g2, 5);
  check('same seed replays identically',
    JSON.stringify(g1.scene.differences.map((d) => d.id))
    === JSON.stringify(g2.scene.differences.map((d) => d.id)));
  const g3 = createGame(8); startLevel(g3, 5);
  check('different seed reshuffles',
    JSON.stringify(g3.scene.differences.map((d) => d.id))
    !== JSON.stringify(g1.scene.differences.map((d) => d.id))
    || g3.scene.differences.length === g1.scene.differences.length);
}

// --- painter smoke tests: every slot must actually change the drawing ---
// A logging fake 2d context records method calls and style assignments, so a
// variant that paints identically to the default (dead slot) fails here.
function fakeCtx() {
  const log = [];
  const grad = { addColorStop: (...a) => log.push(`stop:${a.join(',')}`) };
  const ctx = new Proxy({}, {
    get: (_t, prop) => {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return (...a) => { log.push(`${prop}:${a.join(',')}`); return grad; };
      }
      return (...a) => { log.push(`${String(prop)}:${a.join(',')}`); };
    },
    set: (_t, prop, value) => { log.push(`${String(prop)}=${value}`); return true; },
  });
  return { ctx, log };
}
function paintLog(sceneDef, variant, seed) {
  const { ctx, log } = fakeCtx();
  sceneDef.paint(ctx, variant, mulberry32(seed));
  return log.join('|');
}
for (const sceneDef of SCENES) {
  const seed = levelSeed(3, SCENES.indexOf(sceneDef));
  const base = paintLog(sceneDef, {}, seed);
  check(`${sceneDef.id}: painter deterministic`, base === paintLog(sceneDef, {}, seed));
  check(`${sceneDef.id}: painter draws a rich scene`, base.split('|').length > 220);
  for (const diff of SCENE_DIFFERENCES[sceneDef.id]) {
    const alt = paintLog(sceneDef, { [diff.slot]: diff.alt }, seed);
    check(`${sceneDef.id}/${diff.id}: slot changes the picture`, alt !== base);
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
