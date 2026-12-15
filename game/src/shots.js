// shots.js — deterministic screenshot staging via ?shot=<name>&seed=1.
// Each stage puts the game into a fixed, judge-readable state:
//   cover — Harbor Dawn mid-hunt: 3 rings found, FOUND 3/5, streak glowing
//   hunt  — Garden Party early hunt: 1 found, most still hiding
//   hint  — Market Morning with a hint quadrant pulsing
//   win   — Harbor Dawn complete: grade S, three stars
// Aliases start/play/end map onto title/cover/win for kit compatibility.

import { startLevel, markAt, useHint, finishScene } from './state.js';

function findFirst(game, n) {
  const scene = game.scene;
  const targets = scene.differences.slice(0, n);
  for (const d of targets) {
    d.found = true;
    d.foundAt = -10; // settled rings, no pop animation mid-screenshot
    scene.foundCount += 1;
  }
  return targets;
}

export function applyShotStage(game, shot) {
  switch (shot) {
    case 'cover': case 'play': {
      startLevel(game, 0);
      findFirst(game, 3);
      const s = game.scene;
      s.score = 545; s.streak = 3; s.bestStreak = 3;
      s.timeLeft = Math.round(s.timeLimit * 0.62);
      s.hintsLeft = 2;
      game.totalScore = 0;
      game.pointer = { x: 300, y: 200, panel: 0 };
      break;
    }
    case 'hunt': {
      startLevel(game, 4);
      game.unlocked = 4;
      findFirst(game, 1);
      const s = game.scene;
      s.score = 140; s.streak = 1;
      s.timeLeft = Math.round(s.timeLimit * 0.78);
      game.totalScore = 2840;
      // Magnifier active over the party table so the twin zoom lenses —
      // the game's signature depth feature — read instantly in the shot.
      game.magnifier = true;
      game.pointer = { x: 330, y: 252, panel: 1 };
      break;
    }
    case 'hint': {
      startLevel(game, 1);
      game.unlocked = 1;
      findFirst(game, 2);
      const s = game.scene;
      s.score = 280;
      s.timeLeft = Math.round(s.timeLimit * 0.7);
      game.now = 5;
      useHint(game);
      game.now = 5.4; // mid-pulse
      game.totalScore = 690;
      break;
    }
    case 'win': case 'end': {
      startLevel(game, 0);
      findFirst(game, game.scene.differences.length);
      const s = game.scene;
      s.score = 920; s.bestStreak = 5; s.streak = 5;
      s.timeLeft = Math.round(s.timeLimit * 0.82);
      s.mistakes = 0; s.hintsUsed = 0;
      finishScene(game, true);
      break;
    }
    case 'start': case 'title': default:
      game.screen = 'title';
      break;
  }
}
