// differences.js — mutation definitions and hit-testing for Twinlight.
// Each scene painter reads a "variant" object; a difference is one slot whose
// right-panel value differs from the left panel's default. The click region is
// a circle in scene coordinates (560x400). `subtle` marks hard-to-spot changes
// that later levels prefer.

export const SCENE_W = 560;
export const SCENE_H = 400;

// Differences per level (v4): level 1 has 6, the finale has 11 —
// 81 differences across the campaign, each a same-object transformation.
export const LEVEL_DIFF_COUNTS = [6, 6, 7, 7, 8, 8, 9, 9, 10, 11];
// Seconds on the clock per level (more differences, a little more time).
export const LEVEL_TIME_LIMITS = [150, 150, 165, 165, 180, 180, 195, 195, 210, 240];

const d = (id, slot, alt, x, y, r, label, subtle = false) =>
  ({ id, slot, alt, x, y, r, label, subtle });

// Candidate mutations per scene (10-12 each); a level picks a seeded subset.
export const SCENE_DIFFERENCES = {
  harbor: [
    d('h-flag', 'flagColor', '#e84c3d', 118, 92, 30, 'lighthouse flag colour'),
    d('h-lamp', 'lampOn', false, 118, 130, 26, 'lighthouse lamp off'),
    d('h-boat-red', 'redBoat', false, 392, 292, 38, 'boat sails furled'),
    d('h-boat-sail', 'sailColor', '#ffd94d', 250, 268, 34, 'sail colour'),
    d('h-gull', 'extraGull', true, 452, 84, 30, 'seagull swooped in'),
    d('h-cloud', 'cloudShift', 26, 330, 66, 44, 'cloud moved', true),
    d('h-barrel', 'barrelCount', 2, 70, 330, 30, 'barrel became a bucket'),
    d('h-window', 'cottageWindow', '#ffe9a3', 486, 196, 24, 'cottage window lit', true),
    d('h-buoy', 'buoyColor', '#3d9be8', 180, 338, 26, 'buoy colour'),
    d('h-sun', 'sunSize', 30, 492, 58, 34, 'sun bigger', true),
    d('h-rope', 'ropeCoil', true, 300, 344, 26, 'rope coiled up'),
    d('h-crate', 'crateStripe', '#3d9be8', 144, 322, 24, 'crate stripe colour', true),
    d('h-roof', 'roofColor', '#7d4fc9', 486, 168, 28, 'cottage roof colour', true),
    d('h-glitter', 'sunReflection', true, 492, 322, 34, 'sun glitter lane', true),
  ],
  market: [
    d('m-awning', 'awningColor', '#7d4fc9', 150, 150, 40, 'awning colour'),
    d('m-apples', 'appleCount', 5, 120, 252, 32, 'apples became oranges'),
    d('m-cat', 'catVisible', false, 470, 320, 30, 'cat curled up asleep'),
    d('m-sign', 'signText', 'FISH', 330, 118, 36, 'stall sign word'),
    d('m-lantern', 'lanternOn', true, 250, 96, 26, 'lantern lit', true),
    d('m-bread', 'breadCount', 3, 300, 258, 30, 'loaf became a croissant', true),
    d('m-flag', 'buntingColor', '#e84c3d', 420, 70, 36, 'bunting colour'),
    d('m-pot', 'extraPot', true, 210, 318, 28, 'pot sprouted a flower'),
    d('m-window', 'shopWindow', '#ffe9a3', 505, 170, 24, 'shop window lit', true),
    d('m-bird', 'pigeonShift', 18, 90, 330, 26, 'pigeon moved', true),
    d('m-umbrella', 'umbrellaOpen', false, 400, 210, 34, 'umbrella closed'),
    d('m-jug', 'jugColor', '#e87ab0', 458, 278, 22, 'clay jug colour', true),
    d('m-crate', 'crateCount', 2, 34, 322, 26, 'crate became a sack', true),
  ],
  forest: [
    d('f-fire', 'fireSize', 10, 280, 300, 36, 'campfire smaller'),
    d('f-tent', 'tentColor', '#3d9be8', 130, 280, 42, 'tent colour'),
    d('f-owl', 'owlVisible', false, 452, 130, 28, 'owl left its branch'),
    d('f-moon', 'moonPhase', 'crescent', 486, 62, 30, 'moon shape'),
    d('f-log', 'extraLog', true, 360, 338, 30, 'extra log'),
    d('f-mush', 'mushroomCount', 2, 90, 344, 26, 'mushroom became a stone', true),
    d('f-star', 'extraStar', true, 180, 60, 24, 'extra star', true),
    d('f-lantern', 'lanternOn', false, 210, 252, 24, 'lantern off', true),
    d('f-tree', 'pineShift', 14, 330, 180, 40, 'pine moved', true),
    d('f-fox', 'foxVisible', true, 480, 300, 30, 'fox at its bush'),
    d('f-kettle', 'kettleColor', '#e84c3d', 318, 282, 22, 'kettle colour', true),
    d('f-pack', 'backpackColor', '#e84c3d', 182, 296, 22, 'backpack colour', true),
    d('f-flies', 'fireflyCount', 4, 280, 260, 44, 'fireflies dimmed', true),
  ],
  kitchen: [
    d('k-clock', 'clockHour', 7, 280, 84, 30, 'clock time'),
    d('k-cat', 'catVisible', false, 96, 318, 30, 'cat curled up asleep'),
    d('k-plant', 'plantLeaves', 3, 486, 210, 28, 'plant leaves', true),
    d('k-kettle', 'kettleColor', '#e8b13d', 210, 238, 26, 'kettle colour'),
    d('k-curtain', 'curtainColor', '#3d9be8', 120, 120, 38, 'curtain colour'),
    d('k-cup', 'extraCup', true, 340, 262, 24, 'cup on the saucer'),
    d('k-fruit', 'fruitCount', 2, 420, 268, 28, 'fruit became a lemon', true),
    d('k-window', 'windowBird', true, 470, 110, 26, 'bird on the perch'),
    d('k-rug', 'rugColor', '#7d4fc9', 280, 348, 40, 'rug colour'),
    d('k-book', 'bookColor', '#57b84c', 60, 196, 24, 'book spine', true),
    d('k-lamp', 'lampOn', false, 380, 70, 26, 'lamp off', true),
    d('k-towel', 'towelColor', '#e87ab0', 349, 296, 22, 'towel colour', true),
    d('k-pot', 'plantPotColor', '#3d9be8', 486, 242, 22, 'plant pot colour', true),
  ],
  garden: [
    d('g-rose', 'roseColor', '#ffd94d', 120, 300, 28, 'rose colour'),
    d('g-butterfly', 'butterflyVisible', false, 400, 140, 26, 'moth instead of butterfly'),
    d('g-teapot', 'teapotColor', '#3d9be8', 290, 262, 26, 'teapot colour'),
    d('g-birdhouse', 'birdhouseShift', 16, 470, 190, 30, 'birdhouse moved', true),
    d('g-flower', 'flowerCount', 4, 200, 330, 32, 'roses still buds', true),
    d('g-bee', 'extraBee', true, 180, 200, 24, 'extra bee', true),
    d('g-umbrella', 'umbrellaColor', '#e84c3d', 330, 170, 38, 'parasol colour'),
    d('g-cat', 'catVisible', true, 90, 210, 28, 'cat at its bush'),
    d('g-sun', 'sunRays', false, 80, 64, 32, 'sun rays gone'),
    d('g-cake', 'cakeSlices', 2, 360, 278, 24, 'cherry became a blueberry', true),
    d('g-fence', 'fencePlank', false, 500, 300, 26, 'fence plank broken'),
    d('g-balloon', 'partyBalloon', true, 178, 140, 26, 'balloon turned red'),
    d('g-bird', 'fenceBird', true, 260, 250, 22, 'bird on the fence', true),
  ],
  beach: [
    d('b-umbrella', 'umbrellaColor', '#57b84c', 150, 210, 40, 'umbrella colour'),
    d('b-crab', 'crabVisible', false, 420, 330, 28, 'crab burrow'),
    d('b-sail', 'sailColor', '#e84c3d', 450, 170, 34, 'sail colour'),
    d('b-shell', 'shellCount', 2, 240, 348, 28, 'shell became a pebble', true),
    d('b-ball', 'ballShift', 22, 320, 300, 26, 'beach ball moved', true),
    d('b-cloud', 'extraCloud', true, 120, 70, 40, 'cloud grew bigger'),
    d('b-starfish', 'starfishColor', '#7d4fc9', 500, 300, 24, 'starfish colour', true),
    d('b-tower', 'towerFlag', false, 80, 150, 28, 'tower pennant plain'),
    d('b-bucket', 'bucketColor', '#ffd94d', 190, 320, 24, 'bucket colour'),
    d('b-gull', 'gullCount', 2, 330, 90, 34, 'gull flew farther', true),
    d('b-castle', 'castleFlag', true, 470, 260, 26, 'castle flag raised'),
    d('b-towel', 'towelColor', '#e87ab0', 155, 305, 28, 'towel colour'),
    d('b-cooler', 'coolerColor', '#57b84c', 262, 332, 22, 'cooler colour', true),
  ],
  library: [
    d('l-lamp', 'lampOn', false, 280, 150, 30, 'reading lamp off'),
    d('l-book', 'bookColor', '#e84c3d', 120, 190, 26, 'book spine colour', true),
    d('l-globe', 'globeShift', 14, 460, 250, 30, 'globe moved', true),
    d('l-cat', 'catVisible', false, 170, 330, 28, 'cat curled up asleep'),
    d('l-clock', 'clockHour', 9, 280, 70, 28, 'clock time'),
    d('l-plant', 'extraPlant', true, 70, 260, 26, 'plant sprouted'),
    d('l-window', 'windowMoon', true, 480, 110, 30, 'moon brightened'),
    d('l-chair', 'chairColor', '#3d9be8', 350, 300, 34, 'armchair colour'),
    d('l-candle', 'candleCount', 1, 210, 240, 24, 'candle unlit', true),
    d('l-ladder', 'ladderShift', 18, 90, 220, 32, 'ladder moved', true),
    d('l-teacup', 'teacupVisible', true, 400, 262, 22, 'teacup on the saucer', true),
    d('l-stack', 'bookStack', 4, 255, 322, 24, 'taller book stack', true),
    d('l-rug', 'rugInner', 'rgba(242,176,30,0.5)', 280, 352, 30, 'rug centre tint', true),
  ],
  winter: [
    d('w-snowman', 'snowmanHat', false, 150, 250, 32, 'snowman earmuffs'),
    d('w-window', 'windowLit', 3, 330, 190, 30, 'fewer lit windows', true),
    d('w-tree', 'treeStar', false, 460, 140, 28, 'gold bauble topper'),
    d('w-sled', 'sledColor', '#3d9be8', 260, 330, 32, 'sled colour'),
    d('w-snow', 'snowmanShift', 16, 150, 290, 36, 'snowman moved', true),
    d('w-moon', 'moonVisible', false, 90, 64, 28, 'moon behind cloud'),
    d('w-wreath', 'wreathColor', '#ffd94d', 390, 240, 24, 'wreath ribbon', true),
    d('w-bird', 'extraBird', true, 480, 250, 24, 'robin on its branch'),
    d('w-lamp', 'lampOn', false, 60, 220, 26, 'street lamp off', true),
    d('w-scarf', 'scarfColor', '#57b84c', 150, 222, 24, 'scarf colour', true),
    d('w-icicle', 'icicleCount', 2, 300, 120, 28, 'icicle shrank', true),
    d('w-gift', 'giftColor', '#7d4fc9', 446, 298, 22, 'gift box colour', true),
    d('w-steps', 'footprints', true, 230, 350, 30, 'footprints in snow', true),
  ],
  space: [
    d('s-planet', 'planetColor', '#e84c3d', 460, 100, 38, 'planet colour'),
    d('s-rocket', 'rocketShift', 18, 150, 200, 40, 'rocket moved', true),
    d('s-star', 'starCount', 8, 280, 80, 60, 'stars dimmed', true),
    d('s-antenna', 'antennaLight', false, 90, 150, 24, 'antenna light off', true),
    d('s-astro', 'astroVisible', false, 330, 300, 30, 'astronaut gear crate'),
    d('s-sat', 'satelliteShift', 20, 380, 160, 30, 'satellite moved', true),
    d('s-flag', 'flagColor', '#ffd94d', 210, 330, 26, 'flag colour'),
    d('s-crater', 'extraCrater', true, 480, 320, 30, 'crater deepened'),
    d('s-window', 'windowLit', false, 150, 240, 24, 'rocket window dark', true),
    d('s-comet', 'cometVisible', true, 120, 70, 30, 'comet brightened'),
    d('s-rover', 'roverColor', '#7d4fc9', 420, 300, 28, 'rover colour'),
    d('s-earth', 'earthVisible', true, 300, 62, 26, 'Earth rose'),
    d('s-crate', 'crateColor', '#3d9be8', 253, 320, 22, 'supply crate colour', true),
  ],
  festival: [
    d('t-wheel', 'wheelColor', '#57b84c', 150, 180, 46, 'ferris wheel colour'),
    d('t-balloon', 'balloonCount', 3, 420, 120, 36, 'balloon became a lantern'),
    d('t-lights', 'stringColor', '#3d9be8', 280, 90, 50, 'string lights colour', true),
    d('t-tent', 'tentColor', '#ffd94d', 460, 300, 40, 'tent colour'),
    d('t-firework', 'fireworkVisible', false, 480, 70, 34, 'firework smoke'),
    d('t-star', 'extraStar', true, 90, 60, 24, 'extra star', true),
    d('t-popcorn', 'popcornVisible', true, 250, 320, 26, 'popcorn stocked'),
    d('t-flag', 'flagShift', 14, 330, 200, 26, 'flag moved', true),
    d('t-moon', 'moonPhase', 'full', 70, 70, 28, 'moon shape'),
    d('t-lamp', 'lampCount', 2, 180, 330, 30, 'lamp unlit', true),
    d('t-ribbon', 'ribbonColor', '#e84c3d', 380, 250, 24, 'ribbon colour', true),
    d('t-fire2', 'firework2', true, 300, 58, 28, 'second firework lit'),
    d('t-string2', 'string2Color', '#e87ab0', 380, 138, 36, 'lower lights colour', true),
  ],
};

import { shuffled } from './rng.js';

// Choose this level's differences: seeded, spread across the scene, subtle
// ones favoured more as levels rise. Returns fresh objects with found=false.
export function chooseDifferences(sceneId, levelIndex, rng) {
  const pool = SCENE_DIFFERENCES[sceneId];
  const want = LEVEL_DIFF_COUNTS[levelIndex];
  const subtleBias = levelIndex / (LEVEL_DIFF_COUNTS.length - 1);
  const scored = pool.map((c) => ({
    c, key: rng() + (c.subtle ? subtleBias * 0.9 : 0),
  }));
  scored.sort((a, b) => b.key - a.key);
  const chosen = [];
  for (const { c } of scored) {
    if (chosen.length >= want) break;
    const tooClose = chosen.some((o) => Math.hypot(o.x - c.x, o.y - c.y) < 70);
    if (!tooClose || chosen.length + (scored.length - scored.indexOf({ c })) <= want) {
      if (!tooClose) chosen.push(c);
    }
  }
  // Top up if the spacing rule left us short.
  for (const { c } of scored) {
    if (chosen.length >= want) break;
    if (!chosen.includes(c)) chosen.push(c);
  }
  return shuffled(chosen, rng).map((c) => ({ ...c, found: false }));
}

// Build the right-panel variant object from the chosen differences.
export function buildVariant(differences) {
  const variant = {};
  for (const diff of differences) variant[diff.slot] = diff.alt;
  return variant;
}

// Hit-test a scene-space point against unfound differences. Returns the
// difference or null. Generous radius keeps clicks fair on small details.
export function findDifferenceAt(differences, x, y) {
  let best = null; let bestDist = Infinity;
  for (const diff of differences) {
    if (diff.found) continue;
    const dist = Math.hypot(diff.x - x, diff.y - y);
    if (dist <= Math.max(diff.r, 26) && dist < bestDist) { best = diff; bestDist = dist; }
  }
  return best;
}
