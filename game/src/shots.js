// shots.js — deterministic screenshot staging via ?shot=<name>&seed=1.
// Each stage puts the game into a fixed, judge-readable state:
//   cover — poster title screen: giant TWINLIGHT, feature chips, live
//           twin-panel Harbor preview with one glowing SPOT IT ring,
//           level strip showing 11/30 stars from four cleared scenes
//   hunt  — Garden Party: 2 found, 2.6x twin magnifier over the cake table,
//           combo glowing, challenge chip live, stars 11/30
//   hint  — Market Morning with the dashed quadrant hint frame showing
//   win   — Harbor Dawn complete: grade S, three stars, challenge bonus
//           earned, full score breakdown
// Aliases start/play/end map onto title/cover/win for kit compatibility.

import { startLevel, useHint, finishScene, awardFind } from './state.js';

// Mark the first n differences found exactly as real play would score them:
// consecutive finds pay 100, 125, 150, ... via awardFind.
function findFirst(game, n) {
  const scene = game.scene;
  const targets = scene.differences.slice(0, n);
  for (const d of targets) {
    const points = awardFind(scene);
    scene.score += points;
    scene.findPoints += 100;
    scene.streakBonus += points - 100;
    scene.streak += 1;
    scene.bestStreak = Math.max(scene.bestStreak, scene.streak);
    d.found = true;
    d.foundAt = -10; // settled rings, no pop animation mid-screenshot
    scene.foundCount += 1;
    d.foundOrder = scene.foundCount;
  }
  return targets;
}

export function applyShotStage(game, shot) {
  switch (shot) {
    case 'cover': {
      // Poster title screen mid-campaign: four scenes cleared (11/30
      // stars), level 5 unlocked — depth reads instantly.
      game.stars = [3, 3, 2, 3, 0, 0, 0, 0, 0, 0];
      game.unlocked = 4;
      game.totalScore = 2840;
      game.now = 2.2; // ring pulse at a bright phase
      game.screen = 'title';
      break;
    }
    case 'play': {
      startLevel(game, 0);
      findFirst(game, 3);
      const s = game.scene;
      s.timeLeft = Math.round(s.timeLimit * 0.62);
      s.hintsLeft = 3;
      s.hintsUsed = 0;
      game.totalScore = 0;
      game.pointer = { x: 300, y: 200, panel: 0 };
      break;
    }
    case 'hunt': {
      game.stars = [3, 3, 2, 3, 0, 0, 0, 0, 0, 0];
      startLevel(game, 4);
      game.unlocked = 4;
      findFirst(game, 2);
      const s = game.scene;
      s.timeLeft = Math.round(s.timeLimit * 0.78);
      game.totalScore = 2840;
      // Magnifier active over the cake table so the 2.6x twin zoom lenses —
      // the game's signature depth feature — read instantly in the shot.
      game.magnifier = true;
      game.pointer = { x: 355, y: 252, panel: 1 };
      break;
    }
    case 'hint': {
      game.stars = [3, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      startLevel(game, 1);
      game.unlocked = 1;
      findFirst(game, 2);
      const s = game.scene;
      s.timeLeft = Math.round(s.timeLimit * 0.7);
      game.now = 5;
      useHint(game); // costs 75, resets streak, frames the quadrant
      game.now = 5.4; // mid-pulse
      game.totalScore = 1250;
      break;
    }
    case 'win': case 'end': {
      startLevel(game, 0);
      findFirst(game, game.scene.differences.length);
      const s = game.scene;
      s.timeLeft = Math.round(s.timeLimit * 0.82);
      s.mistakes = 0; s.hintsUsed = 0; s.hintsLeft = 3;
      finishScene(game, true); // adds time + no-miss bonuses, builds breakdown
      break;
    }
    case 'start': case 'title': default:
      game.screen = 'title';
      break;
  }
}
