import { DEPTH } from '../core/constants.js';

const INK = 0x17223b;
const CREAM = 0xfff5d6;
const YELLOW = 0xffd166;
const CORAL = 0xef476f;
const MINT = 0x70e1b2;
const SKY = 0x75ccee;
const BLUE = 0x4385be;
const WHITE = 0xffffff;

const TEXTURE_PREFIX = 'claudia-ajalvir-enemy';
const PROJECTILE_TEXTURE = `${TEXTURE_PREFIX}-projectile`;
const STORK_PROJECTILE_TEXTURE = `${TEXTURE_PREFIX}-stork-drop`;
const FLIP_FLOP_TEXTURE = `${TEXTURE_PREFIX}-flip-flop`;
const BOOK_TEXTURE = `${TEXTURE_PREFIX}-book`;
const EGG_TEXTURE = `${TEXTURE_PREFIX}-egg`;
const FEATHER_TEXTURE = `${TEXTURE_PREFIX}-feather`;
const DAD_PROJECTILE_TEXTURE = `${TEXTURE_PREFIX}-dad-mug`;
const SCENE_SHUTDOWN = 'shutdown';

const ENEMY_CONFIG = Object.freeze({
  sprout: Object.freeze({
    health: 2, speed: 54, score: 100, width: 64, height: 76,
    bodyWidth: 38, bodyHeight: 66, frames: 2, animationMs: 190,
    projectileSpeed: 0, cooldown: 0, initialCooldown: 0, muzzleY: 0,
  }),
  beetle: Object.freeze({
    health: 2, speed: 122, score: 150, width: 76, height: 64,
    bodyWidth: 60, bodyHeight: 48, frames: 2, animationMs: 105,
    projectileSpeed: 0, cooldown: 0, initialCooldown: 0, muzzleY: 0,
  }),
  dog: Object.freeze({
    health: 2, speed: 110, score: 150, width: 128, height: 86,
    bodyWidth: 78, bodyHeight: 48, frames: 8, animationMs: 90,
    projectileSpeed: 0, cooldown: 0, initialCooldown: 0, muzzleY: 0,
  }),
  bull: Object.freeze({
    health: 1, speed: 105, score: 0, width: 128, height: 86,
    bodyWidth: 78, bodyHeight: 52, frames: 8, animationMs: 90,
    projectileSpeed: 0, cooldown: 0, initialCooldown: 0, muzzleY: 0,
    immuneToShots: true,
  }),
  stork: Object.freeze({
    health: 1, speed: 105, score: 0, width: 160, height: 110,
    bodyWidth: 94, bodyHeight: 46, frames: 8, animationMs: 100,
    projectileSpeed: 165, cooldown: 2700, initialCooldown: 1500, muzzleY: -8,
    immuneToShots: true, flying: true,
  }),
  hunter: Object.freeze({
    health: 3, speed: 0, score: 250, width: 112, height: 116,
    bodyWidth: 60, bodyHeight: 98, frames: 8, animationMs: 125,
    projectileSpeed: 175, cooldown: 1950, initialCooldown: 900, muzzleY: -58,
    stationary: true,
  }),
  veal: Object.freeze({
    health: 2, speed: 80, score: 150, width: 100, height: 84,
    bodyWidth: 68, bodyHeight: 58, frames: 8, animationMs: 125,
    projectileSpeed: 0, cooldown: 0, initialCooldown: 0, muzzleY: 0,
  }),
  seal: Object.freeze({
    health: 2, speed: 92, score: 150, width: 100, height: 88,
    bodyWidth: 68, bodyHeight: 58, frames: 8, animationMs: 120,
    projectileSpeed: 0, cooldown: 0, initialCooldown: 0, muzzleY: 0,
  }),
  peacock: Object.freeze({
    health: 3, speed: 0, score: 250, width: 112, height: 116,
    bodyWidth: 66, bodyHeight: 100, frames: 4, animationMs: 175,
    projectileSpeed: 190, cooldown: 2300, initialCooldown: 1300, muzzleY: -52,
    stationary: true,
  }),
  peacockboss: Object.freeze({
    health: 20, speed: 75, score: 5000, width: 112, height: 116,
    bodyWidth: 66, bodyHeight: 100, frames: 4, animationMs: 150,
    projectileSpeed: 285, cooldown: 2800, initialCooldown: 1800, muzzleY: -52,
    jumpSpeed: 540,
  }),
  turret: Object.freeze({
    health: 3, speed: 0, score: 225, width: 72, height: 88,
    bodyWidth: 52, bodyHeight: 80, frames: 1, animationMs: 0,
    projectileSpeed: 178, cooldown: 1950, initialCooldown: 800, muzzleY: -16,
    stationary: true,
  }),
  brute: Object.freeze({
    health: 6, speed: 45, score: 450, width: 88, height: 104,
    bodyWidth: 62, bodyHeight: 94, frames: 2, animationMs: 235,
    projectileSpeed: 0, cooldown: 0, initialCooldown: 0, muzzleY: 0,
  }),
  boss: Object.freeze({
    health: 18, speed: 58, score: 2500, width: 112, height: 112,
    bodyWidth: 82, bodyHeight: 102, frames: 2, animationMs: 245,
    projectileSpeed: 205, cooldown: 2850, initialCooldown: 1350, muzzleY: -10,
    telegraphMs: 650, jumpSpeed: 445,
  }),
  mum: Object.freeze({
    health: 20, speed: 75, score: 5000, width: 100, height: 138,
    bodyWidth: 56, bodyHeight: 120, frames: 4, animationMs: 140,
    projectileSpeed: 260, cooldown: 2000, initialCooldown: 1500, muzzleY: -74,
    jumpSpeed: 620,
  }),
  dad: Object.freeze({
    health: 20, speed: 75, score: 5000, width: 100, height: 138,
    bodyWidth: 56, bodyHeight: 120, frames: 4, animationMs: 140,
    projectileSpeed: 260, cooldown: 1750, initialCooldown: 1500, muzzleY: -74,
    jumpSpeed: 520,
  }),
  teacher: Object.freeze({
    health: 20, speed: 75, score: 5000, width: 100, height: 138,
    bodyWidth: 56, bodyHeight: 120, frames: 4, animationMs: 140,
    projectileSpeed: 260, cooldown: 2400, initialCooldown: 1700, muzzleY: -74,
    jumpSpeed: 480,
  }),
});

function textureKey(type, frame = 0) {
  return `${TEXTURE_PREFIX}-${type}-${frame}`;
}

function rect(graphics, color, x, y, width, height, alpha = 1) {
  graphics.fillStyle(color, alpha);
  graphics.fillRect(x, y, width, height);
}

function poly(graphics, color, points, alpha = 1) {
  if (!points.length) return;
  graphics.fillStyle(color, alpha);
  graphics.beginPath();
  graphics.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    graphics.lineTo(points[index][0], points[index][1]);
  }
  graphics.closePath();
  graphics.fillPath();
}

function drawSprout(graphics, frame) {
  const step = frame === 0 ? 0 : 2;

  // A little walking root-vegetable gardener, with a leaf hat and overalls.
  poly(graphics, INK, [[25, 18], [17, 10], [18, 3], [24, 5], [31, 15]]);
  poly(graphics, 0x3c9a62, [[25, 15], [20, 9], [20, 6], [23, 7], [28, 15]]);
  poly(graphics, INK, [[30, 17], [29, 7], [35, 1], [40, 4], [39, 12], [36, 18]]);
  poly(graphics, MINT, [[33, 14], [32, 8], [35, 4], [38, 5], [36, 13]]);
  poly(graphics, INK, [[36, 18], [40, 7], [48, 6], [51, 11], [45, 18]]);
  poly(graphics, 0x54b968, [[39, 15], [42, 10], [47, 9], [48, 11], [43, 16]]);
  rect(graphics, 0x28614b, 31, 13, 5, 10);

  // Root face, deliberately stepped rather than smoothly oval for pixel edges.
  poly(graphics, INK, [[18, 17], [45, 17], [51, 23], [52, 38], [47, 47], [38, 52], [24, 50], [15, 43], [12, 31], [14, 22]]);
  poly(graphics, CREAM, [[19, 20], [43, 20], [48, 24], [49, 37], [44, 44], [37, 48], [25, 47], [18, 41], [15, 31], [17, 24]]);
  rect(graphics, 0xf4cf8b, 17, 35, 5, 7);
  rect(graphics, WHITE, 22, 22, 14, 3, 0.65);
  rect(graphics, 0xe9b878, 41, 40, 4, 3);

  // Grumpy eyebrows, but bright cheeks keep the countryside enemies friendly.
  rect(graphics, INK, 23, 27, 9, 3);
  rect(graphics, INK, 29, 30, 4, 2);
  rect(graphics, INK, 38, 27, 8, 3);
  rect(graphics, INK, 38, 30, 3, 2);
  rect(graphics, WHITE, 26, 32, 6, 5);
  rect(graphics, WHITE, 38, 32, 6, 5);
  rect(graphics, INK, 29, 33, 3, 4);
  rect(graphics, INK, 40, 33, 3, 4);
  rect(graphics, CORAL, 19, 38, 6, 3, 0.72);
  rect(graphics, CORAL, 43, 38, 4, 3, 0.65);
  rect(graphics, 0xb77b58, 33, 37, 4, 4);
  rect(graphics, INK, 30, 43, 10, 2);
  rect(graphics, CREAM, 34, 43, 4, 1);

  // Body, scarf, arms and stitched blue overalls.
  rect(graphics, INK, 17, 47, 34, 22);
  rect(graphics, 0x4ea96c, 20, 48, 28, 17);
  rect(graphics, INK, 10, 49, 10, 8);
  rect(graphics, 0x4ea96c, 12, 50, 8, 5);
  rect(graphics, CREAM, 8, 54, 8, 6);
  rect(graphics, INK, 48, 48, 9, 8);
  rect(graphics, 0x4ea96c, 48, 49, 7, 5);
  rect(graphics, CREAM, 53, 52, 7, 6);
  rect(graphics, CORAL, 19, 47, 29, 4);
  rect(graphics, YELLOW, 21, 49, 4, 4);
  poly(graphics, BLUE, [[23, 53], [29, 53], [29, 57], [38, 57], [38, 53], [45, 53], [46, 68], [21, 68]]);
  rect(graphics, 0x32678f, 24, 61, 18, 4);
  rect(graphics, SKY, 26, 55, 3, 5);
  rect(graphics, SKY, 39, 55, 3, 5);
  rect(graphics, YELLOW, 25, 55, 3, 3);
  rect(graphics, YELLOW, 40, 55, 3, 3);
  rect(graphics, INK, 32, 59, 2, 9);

  // Alternating boots provide a tiny two-frame walking cycle.
  rect(graphics, INK, 21, 66, 10, 7 + step);
  rect(graphics, INK, 37, 66, 10, 9 - step);
  rect(graphics, 0x754f3c, 17 - step, 70, 15, 5);
  rect(graphics, 0x754f3c, 36 + step, 70, 15, 5);
  rect(graphics, 0xa8764e, 18 - step, 70, 11, 2);
  rect(graphics, 0xa8764e, 38 + step, 70, 10, 2);
}

function drawBeetle(graphics, frame) {
  const step = frame === 0 ? 0 : 2;

  // Antennae and six jointed legs sit behind the large, shiny shell.
  rect(graphics, INK, 56, 8, 3, 14);
  rect(graphics, INK, 59, 6, 8, 3);
  rect(graphics, CORAL, 65, 4, 5, 5);
  rect(graphics, INK, 48, 9, 3, 13);
  rect(graphics, INK, 43, 7, 7, 3);
  rect(graphics, YELLOW, 41, 5, 5, 5);

  rect(graphics, INK, 15, 43, 5, 12 + step);
  rect(graphics, INK, 8, 52 + step, 12, 4);
  rect(graphics, INK, 29, 45, 5, 15 - step);
  rect(graphics, INK, 24, 57 - step, 12, 4);
  rect(graphics, INK, 44, 44, 5, 12 + step);
  rect(graphics, INK, 43, 54 + step, 13, 4);
  rect(graphics, INK, 15, 21, 4, 8);
  rect(graphics, INK, 9, 17, 10, 4);
  rect(graphics, INK, 37, 19, 4, 8);
  rect(graphics, INK, 34, 15, 9, 4);

  poly(graphics, INK, [[8, 31], [13, 21], [25, 14], [43, 12], [54, 18], [60, 30], [57, 44], [47, 51], [20, 51], [10, 45]]);
  poly(graphics, 0x397d59, [[12, 31], [17, 23], [27, 18], [42, 16], [51, 21], [56, 31], [53, 41], [45, 47], [21, 47], [14, 42]]);
  poly(graphics, MINT, [[16, 29], [21, 23], [30, 20], [34, 20], [31, 43], [21, 43], [16, 39]]);
  poly(graphics, 0x54b968, [[38, 19], [43, 19], [50, 24], [53, 31], [50, 41], [43, 44], [36, 44]]);
  rect(graphics, INK, 33, 17, 4, 30);
  rect(graphics, 0xc5f0b2, 20, 24, 8, 4, 0.75);
  rect(graphics, YELLOW, 20, 34, 5, 5);
  rect(graphics, YELLOW, 44, 26, 5, 6);
  rect(graphics, 0x28614b, 43, 38, 6, 4);
  rect(graphics, 0x28614b, 25, 29, 4, 4);

  // A cream-coloured face peeks out from under the shell.
  poly(graphics, INK, [[51, 25], [65, 23], [71, 28], [73, 40], [68, 48], [55, 49], [49, 43]]);
  poly(graphics, CREAM, [[55, 28], [64, 27], [68, 30], [69, 39], [65, 44], [56, 45], [53, 41]]);
  rect(graphics, WHITE, 61, 30, 6, 6);
  rect(graphics, INK, 64, 32, 3, 4);
  rect(graphics, INK, 57, 28, 10, 2);
  rect(graphics, INK, 58, 30, 3, 2);
  rect(graphics, CORAL, 55, 38, 5, 3, 0.7);
  rect(graphics, INK, 60, 41, 7, 2);
  rect(graphics, 0xa8764e, 69, 35, 4, 4);
}

function drawStork(graphics, frame) {
  // Long legs trail behind the white body; the two silhouettes flap in flight.
  poly(graphics, INK, [[53, 51], [15, 67], [9, 66], [12, 61], [49, 44]]);
  poly(graphics, 0xe98b4b, [[49, 51], [15, 64], [12, 63], [48, 47]]);
  poly(graphics, INK, [[56, 56], [27, 75], [20, 76], [23, 70], [51, 49]]);
  poly(graphics, 0xe98b4b, [[52, 55], [26, 72], [23, 72], [50, 52]]);

  const wing = frame === 0
    ? [[66, 46], [42, 7], [35, 3], [34, 13], [44, 39], [53, 53]]
    : [[66, 41], [42, 72], [34, 81], [32, 70], [43, 43], [54, 34]];
  poly(graphics, INK, wing);
  const innerWing = frame === 0
    ? [[64, 43], [43, 10], [39, 8], [40, 16], [48, 38], [55, 47]]
    : [[63, 42], [43, 69], [38, 75], [38, 67], [47, 44], [55, 39]];
  poly(graphics, WHITE, innerWing);
  const wingTip = frame === 0
    ? [[42, 7], [35, 3], [34, 13], [39, 25], [45, 20]]
    : [[42, 72], [34, 81], [32, 70], [36, 58], [43, 62]];
  poly(graphics, 0x26374c, wingTip);

  poly(graphics, INK, [[37, 40], [46, 30], [65, 26], [81, 29], [94, 39], [96, 49], [85, 59], [61, 63], [43, 58], [36, 50]]);
  poly(graphics, CREAM, [[42, 41], [49, 34], [65, 31], [79, 33], [89, 40], [91, 48], [82, 54], [61, 58], [46, 54], [41, 49]]);
  poly(graphics, WHITE, [[48, 36], [64, 32], [78, 35], [82, 40], [59, 43], [45, 48]]);
  poly(graphics, 0x26374c, [[42, 49], [59, 53], [82, 49], [82, 55], [61, 58], [46, 54]]);

  // S-shaped neck, face and unmistakable long orange bill.
  poly(graphics, INK, [[78, 41], [82, 27], [88, 17], [98, 13], [108, 17], [112, 26], [107, 35], [96, 37], [91, 49]]);
  poly(graphics, WHITE, [[83, 40], [86, 28], [91, 20], [98, 18], [105, 20], [107, 26], [103, 31], [92, 32], [87, 45]]);
  poly(graphics, INK, [[106, 23], [127, 28], [127, 31], [105, 32]]);
  poly(graphics, 0xf29a4a, [[107, 26], [124, 29], [107, 30]]);
  rect(graphics, WHITE, 99, 21, 6, 6);
  rect(graphics, INK, 102, 22, 3, 4);
  rect(graphics, 0xef7671, 94, 29, 5, 2, 0.6);
}

function drawStorkDrop(graphics) {
  poly(graphics, INK, [[7, 0], [11, 0], [14, 4], [17, 10], [17, 15], [14, 20], [9, 22], [4, 20], [1, 15], [1, 10], [4, 4]]);
  poly(graphics, CREAM, [[7, 3], [10, 3], [12, 6], [14, 11], [14, 15], [12, 18], [9, 19], [6, 18], [4, 14], [4, 10], [6, 6]]);
  rect(graphics, WHITE, 7, 5, 3, 6, 0.8);
  rect(graphics, YELLOW, 10, 13, 3, 3);
  rect(graphics, 0xe9b878, 6, 15, 2, 2);
}

function drawEgg(graphics) {
  poly(graphics, INK, [[9, 0], [14, 2], [17, 8], [18, 15], [15, 21], [9, 23], [3, 21], [0, 15], [1, 8], [4, 2]]);
  poly(graphics, CREAM, [[9, 3], [13, 5], [15, 10], [15, 15], [13, 19], [9, 20], [5, 18], [3, 14], [4, 9], [6, 5]]);
  rect(graphics, WHITE, 6, 6, 3, 5, 0.8);
}

function drawTurret(graphics) {
  // Riveted factory base with hazard stripes.
  rect(graphics, INK, 7, 72, 58, 12);
  rect(graphics, 0x506070, 11, 73, 50, 7);
  rect(graphics, INK, 3, 81, 25, 5);
  rect(graphics, INK, 45, 81, 24, 5);
  rect(graphics, 0x82929b, 10, 69, 52, 7);
  rect(graphics, YELLOW, 13, 70, 9, 5);
  rect(graphics, YELLOW, 31, 70, 9, 5);
  rect(graphics, YELLOW, 49, 70, 9, 5);
  poly(graphics, INK, [[18, 70], [23, 70], [18, 75], [13, 75]]);
  poly(graphics, INK, [[36, 70], [41, 70], [36, 75], [31, 75]]);
  poly(graphics, INK, [[54, 70], [59, 70], [54, 75], [49, 75]]);

  rect(graphics, INK, 22, 43, 30, 28);
  rect(graphics, 0x6c7c86, 26, 44, 22, 24);
  rect(graphics, 0x9eabb0, 28, 45, 6, 20);
  rect(graphics, 0x3d4d5d, 42, 45, 5, 21);
  rect(graphics, CREAM, 28, 48, 3, 3);
  rect(graphics, CREAM, 43, 61, 3, 3);
  rect(graphics, INK, 18, 61, 38, 7);
  rect(graphics, 0x82929b, 22, 62, 30, 3);

  // The barrel is part of the texture and flips with the turret.
  rect(graphics, INK, 45, 23, 25, 16);
  rect(graphics, 0x657682, 49, 26, 20, 10);
  rect(graphics, 0x9eabb0, 51, 27, 15, 3);
  rect(graphics, INK, 66, 21, 5, 20);
  rect(graphics, CORAL, 67, 25, 3, 12);

  poly(graphics, INK, [[15, 15], [45, 12], [54, 19], [55, 40], [47, 48], [17, 48], [10, 40], [10, 23]]);
  poly(graphics, 0x758894, [[17, 18], [43, 16], [50, 21], [51, 38], [45, 44], [18, 44], [14, 38], [14, 24]]);
  rect(graphics, 0xaab6b9, 18, 19, 24, 4);
  rect(graphics, 0x465868, 15, 36, 35, 7);
  rect(graphics, INK, 20, 25, 27, 12);
  rect(graphics, 0x311f35, 23, 27, 21, 8);
  rect(graphics, CORAL, 28, 28, 13, 5);
  rect(graphics, YELLOW, 35, 29, 6, 3);
  rect(graphics, CREAM, 16, 21, 4, 4);
  rect(graphics, CREAM, 44, 38, 4, 4);
  rect(graphics, INK, 18, 10, 5, 7);
  rect(graphics, CORAL, 18, 7, 5, 5);
}

function drawBrute(graphics, frame) {
  const step = frame === 0 ? 0 : 2;

  // Exhaust pipe and heavy segmented head.
  rect(graphics, INK, 55, 1, 10, 20);
  rect(graphics, 0x596b77, 58, 3, 5, 17);
  rect(graphics, INK, 53, 1, 14, 5);
  rect(graphics, CORAL, 57, 2, 6, 2);
  poly(graphics, INK, [[27, 9], [61, 9], [68, 16], [67, 34], [59, 41], [29, 40], [22, 33], [22, 17]]);
  poly(graphics, 0xd6a84d, [[29, 13], [58, 13], [63, 17], [63, 31], [57, 36], [30, 36], [26, 31], [26, 18]]);
  rect(graphics, YELLOW, 30, 14, 27, 5);
  rect(graphics, 0x9b713b, 26, 30, 37, 6);
  rect(graphics, INK, 29, 21, 32, 10);
  rect(graphics, CREAM, 33, 23, 9, 5);
  rect(graphics, CREAM, 48, 23, 9, 5);
  rect(graphics, CORAL, 38, 24, 4, 4);
  rect(graphics, CORAL, 49, 24, 4, 4);
  rect(graphics, INK, 32, 20, 12, 3);
  rect(graphics, INK, 48, 20, 11, 3);
  rect(graphics, CREAM, 27, 15, 4, 4);
  rect(graphics, CREAM, 58, 31, 3, 3);

  // Torso and oversized clamp-like hands.
  poly(graphics, INK, [[19, 36], [67, 36], [75, 47], [71, 76], [62, 84], [24, 83], [14, 73], [12, 48]]);
  poly(graphics, 0xb88840, [[22, 40], [63, 40], [70, 48], [67, 72], [59, 79], [26, 79], [19, 71], [17, 49]]);
  rect(graphics, YELLOW, 23, 42, 39, 7);
  rect(graphics, 0x70533b, 20, 69, 47, 8);
  rect(graphics, INK, 28, 50, 32, 23);
  rect(graphics, 0x3d4d5d, 32, 53, 24, 17);
  rect(graphics, CORAL, 36, 56, 16, 11);
  rect(graphics, YELLOW, 39, 57, 10, 7);
  rect(graphics, CREAM, 42, 58, 5, 4);
  rect(graphics, INK, 36, 65, 16, 3);
  rect(graphics, CREAM, 22, 45, 4, 4);
  rect(graphics, CREAM, 62, 45, 4, 4);

  rect(graphics, INK, 4, 42, 15, 35);
  rect(graphics, 0x9b713b, 7, 45, 9, 27);
  rect(graphics, INK, 1, 63, 18, 18);
  rect(graphics, 0x6c7c86, 4, 65, 12, 11);
  rect(graphics, CREAM, 5, 66, 4, 4);
  rect(graphics, INK, 69, 42, 15, 35);
  rect(graphics, 0x9b713b, 72, 45, 9, 27);
  rect(graphics, INK, 69, 63, 18, 18);
  rect(graphics, 0x6c7c86, 72, 65, 12, 11);
  rect(graphics, CREAM, 78, 66, 4, 4);

  // Hydraulic legs and broad magnetic feet.
  rect(graphics, INK, 24, 78, 16, 20 + step);
  rect(graphics, 0x657682, 28, 80, 8, 16 + step);
  rect(graphics, CREAM, 29, 83, 3, 8);
  rect(graphics, INK, 49, 78, 16, 22 - step);
  rect(graphics, 0x657682, 53, 80, 8, 17 - step);
  rect(graphics, CREAM, 54, 83, 3, 8);
  rect(graphics, INK, 17 - step, 94, 27, 9);
  rect(graphics, 0x506070, 20 - step, 95, 21, 5);
  rect(graphics, INK, 45 + step, 94, 28, 9);
  rect(graphics, 0x506070, 48 + step, 95, 21, 5);
  rect(graphics, YELLOW, 20 - step, 96, 6, 3);
  rect(graphics, YELLOW, 62 + step, 96, 6, 3);
}

function drawBoss(graphics, frame) {
  const step = frame === 0 ? 0 : 2;

  // Factory chimney, antenna and armoured head.
  rect(graphics, INK, 24, 0, 14, 25);
  rect(graphics, 0x536673, 28, 3, 7, 21);
  rect(graphics, INK, 21, 1, 20, 6);
  rect(graphics, 0x82929b, 25, 2, 12, 3);
  rect(graphics, INK, 76, 3, 5, 17);
  rect(graphics, CORAL, 73, 0, 11, 7);
  rect(graphics, YELLOW, 76, 1, 5, 3);
  poly(graphics, INK, [[35, 9], [78, 9], [87, 17], [87, 37], [78, 46], [36, 45], [28, 37], [28, 18]]);
  poly(graphics, 0xc38d42, [[38, 13], [75, 13], [82, 18], [82, 34], [75, 41], [38, 41], [33, 35], [33, 20]]);
  rect(graphics, YELLOW, 39, 14, 35, 6);
  rect(graphics, 0x8c633b, 33, 34, 48, 7);
  rect(graphics, INK, 37, 22, 42, 12);
  rect(graphics, 0x311f35, 40, 24, 36, 8);
  rect(graphics, MINT, 44, 25, 11, 5);
  rect(graphics, MINT, 62, 25, 11, 5);
  rect(graphics, CREAM, 49, 25, 5, 3);
  rect(graphics, CREAM, 67, 25, 5, 3);
  rect(graphics, INK, 40, 20, 17, 3);
  rect(graphics, INK, 61, 20, 16, 3);
  rect(graphics, CREAM, 34, 16, 4, 4);
  rect(graphics, CREAM, 77, 35, 4, 4);

  // Broad torso, boiler core and layered metal plating.
  poly(graphics, INK, [[24, 42], [82, 41], [91, 50], [89, 81], [79, 92], [28, 92], [17, 81], [15, 53]]);
  poly(graphics, 0x8c693f, [[28, 46], [78, 45], [86, 52], [84, 78], [76, 87], [30, 87], [22, 78], [20, 54]]);
  rect(graphics, 0xd6a84d, 29, 47, 48, 8);
  rect(graphics, 0x5e493d, 23, 77, 61, 10);
  rect(graphics, INK, 34, 55, 43, 29);
  rect(graphics, 0x3d4d5d, 38, 58, 35, 23);
  rect(graphics, 0x243347, 42, 61, 27, 17);
  rect(graphics, CORAL, 45, 64, 21, 12);
  rect(graphics, YELLOW, 49, 64, 13, 9);
  rect(graphics, CREAM, 53, 65, 6, 5);
  rect(graphics, INK, 44, 75, 23, 3);
  rect(graphics, CREAM, 26, 50, 5, 5);
  rect(graphics, CREAM, 78, 51, 5, 5);
  rect(graphics, YELLOW, 28, 80, 10, 5);
  rect(graphics, YELLOW, 45, 80, 10, 5);
  rect(graphics, YELLOW, 62, 80, 10, 5);
  poly(graphics, INK, [[34, 79], [39, 79], [33, 86], [28, 86]]);
  poly(graphics, INK, [[51, 79], [56, 79], [50, 86], [45, 86]]);
  poly(graphics, INK, [[68, 79], [73, 79], [67, 86], [62, 86]]);

  // Left claw and right cannon make the boss readable at a glance.
  rect(graphics, INK, 5, 48, 17, 32);
  rect(graphics, 0x657682, 8, 51, 11, 25);
  rect(graphics, CREAM, 9, 53, 4, 7);
  poly(graphics, INK, [[4, 72], [20, 72], [24, 82], [19, 91], [13, 84], [8, 92], [1, 87]]);
  poly(graphics, 0x82929b, [[7, 75], [17, 75], [20, 81], [18, 85], [13, 79], [8, 87], [5, 85]]);
  rect(graphics, INK, 84, 44, 16, 35);
  rect(graphics, 0x657682, 87, 48, 10, 27);
  rect(graphics, INK, 91, 37, 20, 25);
  rect(graphics, 0x526574, 94, 41, 16, 16);
  rect(graphics, 0x9eabb0, 96, 42, 12, 4);
  rect(graphics, INK, 105, 34, 7, 31);
  rect(graphics, CORAL, 107, 39, 4, 20);
  rect(graphics, YELLOW, 87, 66, 9, 5);

  // Heavy articulated legs. The alternate frame moves the pistons and feet.
  rect(graphics, INK, 29, 86, 20, 18 + step);
  rect(graphics, 0x657682, 34, 88, 10, 15 + step);
  rect(graphics, CREAM, 36, 89, 4, 10);
  rect(graphics, INK, 61, 86, 20, 20 - step);
  rect(graphics, 0x657682, 66, 88, 10, 16 - step);
  rect(graphics, CREAM, 68, 89, 4, 10);
  rect(graphics, INK, 20 - step, 101, 34, 10);
  rect(graphics, 0x506070, 24 - step, 102, 26, 5);
  rect(graphics, INK, 57 + step, 101, 35, 10);
  rect(graphics, 0x506070, 61 + step, 102, 26, 5);
  rect(graphics, YELLOW, 25 - step, 103, 8, 3);
  rect(graphics, YELLOW, 79 + step, 103, 8, 3);
}

function drawProjectile(graphics) {
  poly(graphics, INK, [[5, 0], [11, 0], [11, 2], [14, 2], [14, 5], [16, 5], [16, 11], [14, 11], [14, 14], [11, 14], [11, 16], [5, 16], [5, 14], [2, 14], [2, 11], [0, 11], [0, 5], [2, 5], [2, 2], [5, 2]]);
  rect(graphics, CORAL, 4, 3, 8, 10);
  rect(graphics, CORAL, 3, 5, 10, 6);
  rect(graphics, YELLOW, 5, 4, 6, 8);
  rect(graphics, CREAM, 6, 5, 4, 5);
  rect(graphics, WHITE, 7, 5, 2, 3);
}

function drawFlipFlop(g) {
  g.fillStyle(INK).fillRoundedRect(1, 1, 28, 15, 7);
  g.fillStyle(0xef7671).fillRoundedRect(3, 3, 24, 11, 5);
  g.lineStyle(2, CREAM).lineBetween(17, 4, 12, 9).lineBetween(12, 9, 17, 13);
}

function drawBook(g) {
  g.fillStyle(INK).fillRoundedRect(1, 1, 28, 20, 2);
  g.fillStyle(0x9f2429).fillRect(3, 2, 25, 17);
  g.fillStyle(CREAM).fillRect(4, 18, 23, 2);
  g.fillStyle(0xe97764).fillRect(6, 3, 2, 14);
}

function drawDadMug(g) {
  g.lineStyle(3, INK).strokeCircle(25, 10, 5);
  g.fillStyle(INK).fillRoundedRect(1, 2, 24, 18, 3);
  g.fillStyle(0x75ccee).fillRoundedRect(3, 4, 20, 14, 2);
  g.fillStyle(CREAM).fillRect(5, 5, 16, 3);
}

function drawFeather(g) {
  g.fillStyle(INK).fillEllipse(14, 10, 27, 17);
  g.fillStyle(0x39b96b).fillEllipse(13, 9, 23, 13);
  g.fillStyle(0x76d66f).fillTriangle(1, 10, 14, 3, 23, 10);
  g.fillStyle(0xffd166).fillTriangle(13, 9, 28, 10, 16, 13);
  g.lineStyle(2, 0x14734b).lineBetween(3, 11, 25, 10);
  g.lineStyle(1, 0xfff5d6, 0.8).lineBetween(8, 8, 15, 10).lineBetween(11, 6, 17, 9);
}

function ensureEnemyTextures(scene) {
  if (!scene?.textures || !scene?.make?.graphics) return;

  const jobs = [];
  for (const [type, config] of Object.entries(ENEMY_CONFIG)) {
    for (let frame = 0; frame < config.frames; frame += 1) {
      const key = textureKey(type, frame);
      if (!scene.textures.exists(key)) jobs.push({ type, frame, key, config });
    }
  }
  if (!scene.textures.exists(PROJECTILE_TEXTURE)) {
    jobs.push({ type: 'projectile', key: PROJECTILE_TEXTURE, width: 16, height: 16 });
  }
  if (!scene.textures.exists(STORK_PROJECTILE_TEXTURE)) {
    jobs.push({ type: 'storkProjectile', key: STORK_PROJECTILE_TEXTURE, width: 18, height: 22 });
  }
  if (!scene.textures.exists(FLIP_FLOP_TEXTURE)) {
    const sourceKey = 'mum-flip-flop-sheet';
    if (scene.textures.exists(sourceKey)) {
      for (let frame = 0; frame < 8; frame += 1) {
        jobs.push({
          type: 'flipFlopFrame', frame,
          key: frame === 0 ? FLIP_FLOP_TEXTURE : `${FLIP_FLOP_TEXTURE}-${frame}`,
          width: 128, height: 128,
        });
      }
    } else {
      jobs.push({ type: 'flipFlop', key: FLIP_FLOP_TEXTURE, width: 30, height: 17 });
    }
  }
  if (!scene.textures.exists(BOOK_TEXTURE)) {
    jobs.push({ type: 'book', key: BOOK_TEXTURE, width: 30, height: 22 });
  }
  if (!scene.textures.exists(DAD_PROJECTILE_TEXTURE)) {
    jobs.push({ type: 'dadMug', key: DAD_PROJECTILE_TEXTURE, width: 32, height: 22 });
  }
  if (!scene.textures.exists(EGG_TEXTURE)) {
    jobs.push({ type: 'egg', key: EGG_TEXTURE, width: 18, height: 24 });
  }
  if (!scene.textures.exists(FEATHER_TEXTURE)) {
    jobs.push({ type: 'feather', key: FEATHER_TEXTURE, width: 30, height: 20 });
  }
  if (!jobs.length) return;

  const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
  try {
    for (const job of jobs) {
      if (['bull', 'dog', 'mum', 'dad', 'teacher', 'stork', 'hunter', 'veal', 'seal', 'peacock', 'peacockboss'].includes(job.type)) {
        const canvas = scene.textures.createCanvas(job.key, job.config.width, job.config.height);
        const sourceKey = {
          bull: 'bull-running-sheet', dog: 'dog-running-sheet', mum: 'mum-running-sheet', dad: 'dad-running-sheet', teacher: 'teacher-running-sheet', stork: 'stork-flying-sheet',
          hunter: 'hunter-running-sheet', veal: 'veal-running-sheet', seal: 'seal-running-sheet', peacock: 'peacock-running-sheet',
          peacockboss: 'peacock-running-sheet',
        }[job.type];
        const source = scene.textures.get(sourceKey).getSourceImage();
        canvas.getContext().drawImage(source, job.frame * job.config.width, 0, job.config.width, job.config.height, 0, 0, job.config.width, job.config.height);
        canvas.refresh();
        continue;
      }
      if (job.type === 'flipFlopFrame') {
        const canvas = scene.textures.createCanvas(job.key, job.width, job.height);
        const source = scene.textures.get('mum-flip-flop-sheet').getSourceImage();
        canvas.getContext().drawImage(source, job.frame * job.width, 0, job.width, job.height, 0, 0, job.width, job.height);
        canvas.refresh();
        continue;
      }
      graphics.clear();
      if (job.type === 'sprout') drawSprout(graphics, job.frame);
      else if (job.type === 'beetle') drawBeetle(graphics, job.frame);
      else if (job.type === 'stork') drawStork(graphics, job.frame);
      else if (job.type === 'turret') drawTurret(graphics);
      else if (job.type === 'brute') drawBrute(graphics, job.frame);
      else if (job.type === 'boss') drawBoss(graphics, job.frame);
      else if (job.type === 'flipFlop') drawFlipFlop(graphics);
      else if (job.type === 'book') drawBook(graphics);
      else if (job.type === 'dadMug') drawDadMug(graphics);
      else if (job.type === 'egg') drawEgg(graphics);
      else if (job.type === 'feather') drawFeather(graphics);
      else if (job.type === 'storkProjectile') drawStorkDrop(graphics);
      else drawProjectile(graphics);

      const width = job.config?.width ?? job.width;
      const height = job.config?.height ?? job.height;
      graphics.generateTexture(job.key, width, height);
    }
  } finally {
    graphics.destroy();
  }
}

function ensureFlipFlopAnimation(scene) {
  if (!scene?.anims || scene.anims.exists(`${FLIP_FLOP_TEXTURE}-spin`)) return;
  const frames = Array.from({ length: 8 }, (_, index) => ({
    key: index === 0 ? FLIP_FLOP_TEXTURE : `${FLIP_FLOP_TEXTURE}-${index}`,
  }));
  scene.anims.create({ key: `${FLIP_FLOP_TEXTURE}-spin`, frames, frameRate: 16, repeat: -1 });
}

function finiteOption(value, fallback, minimum = -Infinity) {
  return Number.isFinite(value) ? Math.max(minimum, value) : fallback;
}

function isGrounded(body) {
  return Boolean(
    body.blocked.down
    || body.touching.down
    || (typeof body.onFloor === 'function' && body.onFloor()),
  );
}

/** Build small static portraits from the same enemy frames used in gameplay. */
export function prepareEnemyThumbnailTextures(scene) {
  ensureEnemyTextures(scene);
  const textures = {};
  const sourceTypes = { bull: 'bull', peacock: 'peacockboss', teacher: 'teacher', mum: 'mum', dad: 'dad', robot: 'boss' };
  for (const [name, type] of Object.entries(sourceTypes)) {
    const key = `${TEXTURE_PREFIX}-menu-${name}`;
    if (!scene.textures.exists(key)) {
      const config = ENEMY_CONFIG[type];
      const source = scene.textures.get(textureKey(type, 0)).getSourceImage();
      const canvas = scene.textures.createCanvas(key, config.width, config.height);
      canvas.getContext().drawImage(source, 0, 0, config.width, config.height, 0, 0, config.width, config.height);
      canvas.refresh();
    }
    textures[name] = key;
  }
  return textures;
}

/** Shared implementation; use createEnemy() or one of the typed subclasses. */
export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, enemyType, x, y, options = {}) {
    const config = ENEMY_CONFIG[enemyType];
    if (!config) throw new RangeError(`Unknown enemy type: ${enemyType}`);
    ensureEnemyTextures(scene);
    ensureFlipFlopAnimation(scene);
    super(scene, x, y, textureKey(enemyType, 0));

    options = options && typeof options === 'object' ? options : {};
    this.enemyType = enemyType;
    this.config = config;
    this.visualOffsetY = enemyType === 'peacockboss' ? 64 : 0;
    this.visualOffsetY = enemyType === 'peacockboss' ? 64 : 0;
    this.maxHealth = finiteOption(options.health, config.health, 1);
    this.health = this.maxHealth;
    this.isBoss = options.isBoss === false ? false : ['boss', 'mum', 'dad', 'teacher', 'peacockboss'].includes(enemyType);
    this.immuneToShots = Boolean(config.immuneToShots);
    this.scoreValue = config.score;
    this.isDefeated = false;

    this.spawnX = x;
    this.patrol = finiteOption(options.patrol, 90, 0);
    this.speed = finiteOption(options.speed, config.speed, 0);
    this.facing = Number(options.facing) === 1 ? 1 : -1;
    this.shootRange = finiteOption(options.shootRange, 500, 0);
    this.chaseRange = finiteOption(options.chaseRange, 600, 0);
    this.activeRange = finiteOption(options.activeRange, Infinity, 0);
    this.flyBy = enemyType === 'stork' && options.flyBy === true;
    this.patrolLeft = finiteOption(options.leftBound, this.spawnX - this.patrol);
    this.patrolRight = finiteOption(options.rightBound, this.spawnX + this.patrol);
    if (this.patrolLeft > this.patrolRight) {
      [this.patrolLeft, this.patrolRight] = [this.patrolRight, this.patrolLeft];
    }

    this._textureKeys = Array.from(
      { length: config.frames },
      (_, frame) => textureKey(enemyType, frame),
    );
    this._animationFrame = 0;
    this._animationTime = 0;
    this._edgeCheckTime = 0;
    this._hitFlashTime = 0;
    this._attackTime = finiteOption(options.initialShotDelay, config.initialCooldown, 0);
    this._telegraphTime = 0;
    this._jumpTime = finiteOption(options.initialJumpDelay, 1650, 0);
    this._longJumpPause = false;
    this._dodgeTime = 0;
    this._isDodgingShot = false;
    this._dodgePoseUntil = 0;
    this._deathTween = null;
    this.healthBar = null;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1);
    this.setDepth(DEPTH.enemy);
    this.setFlipX(this.facing < 0);

    if (this.visualOffsetY) this.setOrigin(0.5, 1 - this.visualOffsetY / config.height);
    this.body.setSize(config.bodyWidth, config.bodyHeight);
    this.body.setOffset(
      (config.width - config.bodyWidth) / 2,
      config.height - config.bodyHeight - this.visualOffsetY,
    );
    this.body.reset(x, y);
    this.body.setMaxVelocity(500, 900);
    this.body.enable = true;
    if (config.stationary) this.body.setImmovable(true);
    if (config.flying) {
      this.body.setAllowGravity(false);
      this.setCollideWorldBounds(true);
    }
    this.setVelocityX(this.facing * this.speed);

    if (this.maxHealth >= 6) this._createHealthBar();

    // Graphics are separate Game Objects, so explicitly bind their lifetime.
    this.once('destroy', this._cleanupResources, this);
    scene.events?.once?.(SCENE_SHUTDOWN, this._cleanupResources, this);
    this._updateHealthBar();
  }

  /** Turn around without changing patrol bounds or movement speed. */
  setFacing(direction) {
    const next = direction < 0 ? -1 : 1;
    if (next !== this.facing) {
      this.facing = next;
      this._edgeCheckTime = 0;
    }
    this.setFlipX(this.facing < 0);
    return this;
  }

  /**
   * Applies damage and returns true only for the hit that defeats this enemy.
   * Repeated hits during the death tween cannot award a second defeat.
   */
  takeDamage(amount = 1) {
    if (this.immuneToShots || this.isDefeated || !Number.isFinite(amount) || amount <= 0) return false;

    this.health = Math.max(0, this.health - amount);
    this._updateHealthBar();

    if (this.health <= 0) {
      this._defeat();
      return true;
    }

    this._hitFlashTime = 95;
    this.clearTint();
    this.setTintFill(WHITE);
    this.scene?.audio?.play?.('enemyHit');
    return false;
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.body || this.isDefeated) return;

    const dt = Number.isFinite(delta) ? Phaser.Math.Clamp(delta, 0, 100) : 16.67;
    if (!this.active || !this.body.enable) {
      this._updateHealthBar();
      return;
    }

    // Local encounters should not chase or attack from the other end of a long level.
    if (Math.abs((this.scene?.player?.x ?? this.spawnX) - this.spawnX) > this.activeRange) {
      this.setVelocityX(0);
      if (this.config.flying) this.setVelocityY(0);
      if (this.scene?.level?.id === 'patio' && ['mum', 'dad'].includes(this.enemyType)) {
        this._animateWalk(dt, isGrounded(this.body) && !this._isDodgingShot);
      }
      this._updateHealthBar();
      return;
    }

    // State tints are rebuilt each frame; a white damage flash has priority.
    this.clearTint();
    this._hitFlashTime = Math.max(0, this._hitFlashTime - dt);

    if (this.enemyType === 'turret' || this.enemyType === 'hunter') this._updateTurret(dt);
    else if (this.enemyType === 'peacock') this._updatePeacock(dt);
    else if (['mum', 'dad', 'teacher', 'peacockboss'].includes(this.enemyType)) this._updateMum(dt);
    else if (this.isBoss) this._updateBoss(dt);
    else if (this.enemyType === 'bull') this._updateBull(dt);
    else if (this.enemyType === 'stork') this._updateStork(dt);
    else this._updateWalking(dt);

    if (this._hitFlashTime > 0) this.setTintFill(WHITE);
    this._updateHealthBar();
  }

  _updateBull(dt) {
    if (this.scene.time.now < (this.stunnedUntil || 0)) {
      this.setVelocityX(0);
      this._animateWalk(dt, false);
      return;
    }
    const target = this.scene?.player;
    const distance = target && !target.dead ? target.x - this.x : Infinity;
    if (Number.isFinite(distance) && Math.abs(distance) <= this.chaseRange && Math.abs(distance) > 8) {
      // Keep charging in the same direction while Claudia is airborne, so a
      // bull she jumps over cannot immediately turn around underneath her.
      if (target.body && isGrounded(target.body)) this.setFacing(distance < 0 ? -1 : 1);
      this.setVelocityX(this.facing * this.speed);
    } else {
      this.setVelocityX(0);
    }
    this._animateWalk(dt, isGrounded(this.body) && Math.abs(this.body.velocity.x) > 1);
  }

  _updateStork(dt) {
    const target = this.scene?.player;
    const canFollow = target && target.active !== false && !target.dead
      && Number.isFinite(target.x) && Number.isFinite(target.y);

    const bounds = this.scene?.physics?.world?.bounds;
    const leftBound = Math.max(bounds?.left ?? 0, this.patrolLeft);
    const rightBound = Math.min(bounds?.right ?? this.scene.levelData.width, this.patrolRight);
    if (!this.flyBy) {
      if (this.facing < 0 && this.x <= leftBound) this.setFacing(1);
      else if (this.facing > 0 && this.x >= rightBound) this.setFacing(-1);
    }

    // Storks keep crossing the square in their own lanes and directions; they
    // follow Claudia vertically and lead her position when dropping eggs.
    this.setVelocityX(this.facing * this.speed);
    if (canFollow) {
      const targetCenterY = target.body?.center?.y ?? target.y - 50;
      const desiredY = Phaser.Math.Clamp(targetCenterY - 190, 130, 285);
      const dy = desiredY - this.y;
      this.setVelocityY(Phaser.Math.Clamp(dy * 2, -82, 82));

      this._attackTime -= dt;
      if (this._attackTime <= 0) {
        this._attackTime = this._dropAtPlayer(target) ? (this.flyBy ? Infinity : this.config.cooldown) : 200;
      }
    } else {
      this.setVelocityY(Math.sin(this.scene.time.now / 650 + this.spawnX) * 35);
      this._attackTime = Math.min(this._attackTime, 200);
    }

    this._animationTime += dt;
    if (this._animationTime >= this.config.animationMs) {
      this._animationTime %= this.config.animationMs;
      this._animationFrame = (this._animationFrame + 1) % this._textureKeys.length;
      this.setTexture(this._textureKeys[this._animationFrame]);
    }
    this.setFlipX(this.facing < 0);
  }

  _updateWalking(dt) {
    const body = this.body;
    const grounded = isGrounded(body);
    let shouldTurn = false;

    if (this.speed > 0) {
      if (this.facing < 0 && this.x <= this.patrolLeft) shouldTurn = true;
      else if (this.facing > 0 && this.x >= this.patrolRight) shouldTurn = true;

      const wallAhead = this.facing < 0
        ? body.blocked.left || body.touching.left
        : body.blocked.right || body.touching.right;
      if (wallAhead) shouldTurn = true;

      // Probe just in front of the leading foot. This catches real platform
      // edges as well as the explicit patrol limits above.
      if (grounded && !shouldTurn) {
        this._edgeCheckTime -= dt;
        if (this._edgeCheckTime <= 0) {
          this._edgeCheckTime = 65;
          shouldTurn = !this._hasGroundAhead();
        }
      } else if (!grounded) {
        this._edgeCheckTime = 0;
      }
    }

    if (shouldTurn) {
      this.setFacing(-this.facing);
      // Do not immediately reverse again while the leading foot is still at
      // the exact boundary. The next probe happens after moving inward.
      this._edgeCheckTime = 80;
    }

    this.setVelocityX(this.facing * this.speed);
    this._animateWalk(dt, grounded);
    return grounded;
  }

  _hasGroundAhead() {
    const physics = this.scene?.physics;
    if (!physics || typeof physics.overlapRect !== 'function') return true;

    const body = this.body;
    const probeX = this.facing < 0 ? body.left - 4 : body.right + 4;
    const probeY = body.bottom + 4;
    const bounds = physics.world?.bounds;

    // Arcade world bounds are solid but are not returned by overlapRect().
    if (
      bounds
      && body.bottom >= bounds.bottom - 3
      && probeX >= bounds.left
      && probeX <= bounds.right
    ) {
      return true;
    }

    let bodies;
    try {
      bodies = physics.overlapRect(probeX, probeY, 7, 10, true, true);
    } catch {
      // A scene in the middle of shutdown should never break preUpdate().
      return true;
    }
    if (!Array.isArray(bodies)) return true;

    const staticBody = Phaser.Physics.Arcade.STATIC_BODY;
    return bodies.some((candidate) => (
      candidate
      && candidate !== body
      && candidate.enable !== false
      && candidate.checkCollision?.none !== true
      && (candidate.physicsType === staticBody || candidate.immovable || candidate.moves === false)
    ));
  }

  _animateWalk(dt, grounded) {
    if (this._textureKeys.length < 2 || this.speed <= 0 || !grounded) {
      this._animationTime = 0;
      return;
    }

    this._animationTime += dt;
    if (this._animationTime < this.config.animationMs) return;
    this._animationTime %= this.config.animationMs;
    this._animationFrame = (this._animationFrame + 1) % this._textureKeys.length;
    this.setTexture(this._textureKeys[this._animationFrame]);
    this.setFlipX(this.facing < 0);
  }

  _updateTurret(dt) {
    this.setVelocityX(0);
    const target = this._getPlayerTarget();
    if (target && Math.abs(target.x - this.x) > 5) {
      this.setFacing(target.x < this.x ? -1 : 1);
    }

    if (this.enemyType === 'hunter' && this._textureKeys.length > 1) {
      this._animationTime += dt;
      if (this._animationTime >= this.config.animationMs) {
        this._animationTime %= this.config.animationMs;
        this._animationFrame = (this._animationFrame + 1) % this._textureKeys.length;
        this.setTexture(this._textureKeys[this._animationFrame]);
        this.setFlipX(this.facing < 0);
      }
    }

    this._attackTime -= dt;
    if (this._attackTime > 0) return;

    if (target && this._shootAtPlayer(target)) {
      this._attackTime = this.config.cooldown;
    } else {
      // If no group/player is available, wait briefly rather than attempting
      // to acquire a projectile every single frame.
      this._attackTime = 200;
    }
  }

  _updatePeacock(dt) {
    this.setVelocityX(0);
    const player = this.scene?.player;
    const target = player && player.active !== false && !player.dead
      && Number.isFinite(player.x) && Number.isFinite(player.y)
      ? { x: player.x, y: player.body?.center?.y ?? player.y }
      : null;
    if (target && Math.abs(target.x - this.x) > 2) {
      // The source sheet faces right. Flip whenever Claudia crosses sides so
      // the peacock's beak and eyes keep tracking her.
      this.setFacing(target.x < this.x ? -1 : 1);
    }
    this._animationTime += dt;
    if (this._animationTime >= this.config.animationMs) {
      this._animationTime %= this.config.animationMs;
      this._animationFrame = (this._animationFrame + 1) % this._textureKeys.length;
      this.setTexture(this._textureKeys[this._animationFrame]);
      this.setFlipX(this.facing < 0);
    }
    this._attackTime -= dt;
    if (this._attackTime > 0) return;
    if (target && Math.hypot(target.x - this.x, target.y - this.y) <= this.shootRange) {
      this._attackTime = this._throwEggAtPlayer(target) ? this.config.cooldown : 200;
    } else {
      this._attackTime = 200;
    }
  }

  _updateBoss(dt) {
    if (this._telegraphTime > 0) {
      this.setVelocityX(0);
      this._telegraphTime = Math.max(0, this._telegraphTime - dt);
      const elapsed = this.config.telegraphMs - this._telegraphTime;
      const progress = elapsed / this.config.telegraphMs;
      const pulse = 1 + Math.sin(progress * Math.PI * 6) * 0.045;
      this.setScale(pulse);
      this.setTint(progress > 0.65 ? CREAM : YELLOW);

      if (this._telegraphTime <= 0) {
        this.setScale(1);
        this.clearTint();
        this._shootAtPlayer();
        this._attackTime = this.config.cooldown;
        this._jumpTime = Math.max(this._jumpTime, 450);
      }
      return;
    }

    this.setScale(1);
    const target = this._getPlayerTarget();
    this._attackTime -= dt;

    if (this._attackTime <= 0 && target) {
      if (Math.abs(target.x - this.x) > 5) {
        this.setFacing(target.x < this.x ? -1 : 1);
      }
      this._telegraphTime = this.config.telegraphMs;
      this.setVelocityX(0);
      this.setTint(YELLOW);
      this.setScale(1.04);
      return;
    }
    if (this._attackTime <= 0) this._attackTime = 200;

    this._jumpTime -= dt;
    const grounded = this._updateWalking(dt);
    if (this._jumpTime > 0) return;

    if (grounded) {
      this.setVelocityY(-this.config.jumpSpeed);
      this._longJumpPause = !this._longJumpPause;
      this._jumpTime = this._longJumpPause ? 3250 : 2500;
    } else {
      // Wait for a landing instead of repeatedly trying to jump in mid-air.
      this._jumpTime = 120;
    }
  }

  _updateMum(dt) {
    const player = this.scene?.player;
    const canFollow = player && player.active !== false && !player.dead
      && Number.isFinite(player.x) && Number.isFinite(player.y);
    const target = canFollow ? {
      x: player.x,
      y: player.body?.center?.y ?? player.y,
    } : null;
    if (target) target.distance = Math.hypot(target.x - this.x, target.y - this.y);
    this._attackTime -= dt;
    this._dodgeTime = Math.max(0, this._dodgeTime - dt);

    if (target) {
      const dx = target.x - this.x;
      const distance = Math.abs(dx);
      if (distance > 2) this.setFacing(dx < 0 ? -1 : 1);

      // Keep closing in on Claudia from either side. Stop inside contact range
      // so their Arcade bodies overlap and a touch can deal damage, without
      // overshooting her and accidentally running away in the other direction.
      const direction = distance > 42 ? Math.sign(dx) : 0;
      const atPatrolEdge = (direction < 0 && this.x <= this.patrolLeft)
        || (direction > 0 && this.x >= this.patrolRight);
      this.setVelocityX(direction === 0 || atPatrolEdge ? 0 : direction * this.speed);
    } else {
      this.setVelocityX(0);
    }
    const grounded = isGrounded(this.body);
    const patioPursuer = this.scene?.level?.id === 'patio' && ['mum', 'dad'].includes(this.enemyType);
    if (!this._isDodgingShot) {
      this._animateWalk(dt, grounded && (patioPursuer || Math.abs(this.body.velocity.x) > 1));
    }

    // React to shots travelling towards Mum, but leave a cooldown so she can
    // be hit between jumps and cannot dodge indefinitely in mid-air.
    const incoming = this.scene.playerProjectiles?.getChildren().some((shot) => {
      if (!shot.active || !shot.body?.enable) return false;
      const dx = this.x - shot.x;
      return Math.abs(dx) < 230 && dx * shot.body.velocity.x > 0
        && shot.y > this.body.top - 15 && shot.y < this.body.bottom;
    });
    let startedDodge = false;
    if (incoming && grounded && this._dodgeTime <= 0) {
      if (target) this.setFacing(target.x < this.x ? -1 : 1);
      this.setVelocityY(-this.config.jumpSpeed);
      this._dodgeTime = 2000;
      this._isDodgingShot = true;
      startedDodge = true;
      this._dodgePoseUntil = this.scene.time.now + 620;
      if (this.enemyType === 'mum' && this.scene.textures.exists('mum-jump')) this.setTexture('mum-jump');
    }
    if (this.enemyType === 'mum') {
      if (this._isDodgingShot && grounded && !startedDodge) {
        this._isDodgingShot = false;
        this._dodgePoseUntil = 0;
        this._animationTime = 0;
        this.setTexture(this._textureKeys[this._animationFrame]);
      } else if (this._isDodgingShot && this.scene.time.now > this._dodgePoseUntil) {
        this._isDodgingShot = false;
        this._animationTime = 0;
      }
      if (this._isDodgingShot) this.setTexture('mum-jump');
    } else if (this._isDodgingShot && grounded && !startedDodge) {
      this._isDodgingShot = false;
    }
    if (this._attackTime <= 0 && target && target.distance <= this.shootRange) {
      this._attackTime = this._shootAtPlayer(target) ? this.config.cooldown : 200;
    }
  }

  _getPlayerTarget() {
    const player = this.scene?.player;
    if (!player || player.active === false || player.isDefeated) return null;
    if (!Number.isFinite(player.x) || !Number.isFinite(player.y)) return null;

    const bodyCenterY = player.body?.center?.y;
    const target = {
      x: player.x,
      y: Number.isFinite(bodyCenterY) ? bodyCenterY : player.y,
    };
    target.distance = Math.hypot(target.x - this.x, target.y - this.y);
    return target.distance <= this.shootRange ? target : null;
  }

  _dropAtPlayer(player) {
    const projectiles = this.scene?.enemyProjectiles;
    if (!player || !projectiles || typeof projectiles.get !== 'function') return false;

    const startX = this.x + this.facing * 10;
    const startY = this.y + this.config.muzzleY;
    const projectile = projectiles.get(startX, startY, STORK_PROJECTILE_TEXTURE);
    if (!projectile) return false;

    projectile.anims?.stop();
    projectile.setTexture(STORK_PROJECTILE_TEXTURE);
    projectile.setOrigin(0.5, 0.5);
    projectile.setDisplaySize(18, 22);
    projectile.setActive(true);
    projectile.setVisible(true);
    projectile.setPosition(startX, startY);
    projectile.setAlpha(1);
    projectile.setScale(1);
    projectile.setRotation(0);
    projectile.clearTint();
    projectile.setDepth(DEPTH.projectile);
    projectile.enableBody(true, startX, startY, true, true);
    projectile.body.setAllowGravity(false);
    projectile.body.setSize(18, 22).setOffset(0, 0);
    projectile.body.reset(startX, startY);

    // Lead Claudia slightly, but cap the sideways speed so a moving player can
    // always read the falling egg and dodge it.
    const targetFeetY = player.body?.bottom ?? player.y;
    const flightSeconds = Phaser.Math.Clamp((targetFeetY - startY) / this.config.projectileSpeed, 0.45, 1.8);
    const predictedX = player.x + (player.body?.velocity?.x || 0) * 0.28;
    const velocityX = Phaser.Math.Clamp((predictedX - startX) / flightSeconds, -190, 190);
    projectile.setVelocity(velocityX, this.config.projectileSpeed);
    projectile.spawnedAt = this.scene.time.now;
    projectile.isStorkDrop = true;
    projectile.isEgg = true;
    projectile.isFlipFlop = false;
    projectile.isBook = false;
    projectile.isDadThrow = false;
    projectile.isFeather = false;
    this.scene?.audio?.play?.('enemyShoot');
    return true;
  }

  _throwEggAtPlayer(target) {
    const projectiles = this.scene?.enemyProjectiles;
    if (!target || !projectiles || typeof projectiles.get !== 'function') return false;
    const startX = this.x + this.facing * 38;
    const startY = this.y + this.config.muzzleY;
    const projectile = projectiles.get(startX, startY, EGG_TEXTURE);
    if (!projectile) return false;

    projectile.anims?.stop();
    projectile.setTexture(EGG_TEXTURE).setActive(true).setVisible(true)
      .setPosition(startX, startY).setAlpha(1).setScale(1).setRotation(0).clearTint().setDepth(DEPTH.projectile);
    projectile.setOrigin(0.5, 0.5);
    projectile.setDisplaySize(18, 24);
    projectile.enableBody(true, startX, startY, true, true);
    projectile.body.setAllowGravity(false).setSize(18, 24).setOffset(0, 0).reset(startX, startY);
    let dx = target.x - startX;
    let dy = target.y - startY;
    const distance = Math.hypot(dx, dy) || 1;
    dx /= distance;
    dy /= distance;
    projectile.setVelocity(dx * this.config.projectileSpeed, dy * this.config.projectileSpeed);
    projectile.setRotation(Math.atan2(dy, dx));
    projectile.spawnedAt = this.scene.time.now;
    projectile.isEgg = true;
    projectile.isStorkDrop = false;
    projectile.isFlipFlop = false;
    projectile.isBook = false;
    projectile.isDadThrow = false;
    projectile.isFeather = false;
    this.scene?.audio?.play?.('enemyShoot');
    return true;
  }

  _shootAtPlayer(existingTarget = null) {
    const target = existingTarget || this._getPlayerTarget();
    const projectiles = this.scene?.enemyProjectiles;
    if (!target || !projectiles || typeof projectiles.get !== 'function') return false;

    const direction = target.x < this.x ? -1 : 1;
    const muzzleDistance = this.isBoss ? 58 : 38;
    const startX = this.x + direction * muzzleDistance;
    const startY = this.y + this.config.muzzleY + this.visualOffsetY;
    const projectileTexture = this.enemyType === 'dad' ? DAD_PROJECTILE_TEXTURE
      : this.enemyType === 'mum' ? FLIP_FLOP_TEXTURE
      : this.enemyType === 'teacher' ? BOOK_TEXTURE
        : this.enemyType === 'peacockboss' ? FEATHER_TEXTURE : PROJECTILE_TEXTURE;
    const projectile = projectiles.get(startX, startY, projectileTexture);
    if (!projectile) return false;

    // Projectiles share a pool. Stop a prior Mum flip-flop animation before
    // changing textures, or its next animation tick can overwrite this shot.
    projectile.anims?.stop();
    projectile.setTexture(projectileTexture);
    projectile.setActive(true);
    projectile.setVisible(true);
    projectile.setPosition(startX, startY);
    projectile.setAlpha(1);
    projectile.setScale(1);
    projectile.clearTint();
    projectile.setDepth(DEPTH.projectile);
    projectile.enableBody(true, startX, startY, true, true);
    projectile.body.setAllowGravity(false);
    if (this.enemyType === 'mum') {
      projectile.setDisplaySize(42, 42);
      projectile.setOrigin(0.5, 0.5);
      projectile.body.setSize(100, 100).setOffset(14, 14);
      projectile.anims?.play(`${FLIP_FLOP_TEXTURE}-spin`, true);
    } else {
      projectile.anims?.stop();
      projectile.setOrigin(0.5, 0.5);
      projectile.body.setSize(projectile.width, projectile.height).setOffset(0, 0);
      projectile.setDisplaySize(projectile.width, projectile.height);
    }

    let dx = target.x - startX;
    let dy = target.y - startY;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.001) {
      dx = this.facing;
      dy = 0;
    } else {
      dx /= distance;
      dy /= distance;
    }

    const speed = this.config.projectileSpeed;
    projectile.setVelocity(dx * speed, dy * speed);
    projectile.setRotation(Math.atan2(dy, dx));
    projectile.spawnedAt = this.scene.time.now;
    projectile.isStorkDrop = false;
    projectile.isEgg = false;
    projectile.isFeather = false;
    projectile.isFlipFlop = false;
    projectile.isBook = false;
    projectile.isDadThrow = false;
    projectile.isFeather = false;
    projectile.isFlipFlop = this.enemyType === 'mum';
    projectile.isBook = this.enemyType === 'teacher';
    projectile.isDadThrow = this.enemyType === 'dad';
    projectile.isFeather = this.enemyType === 'peacockboss';
    // Lifespan/off-screen cleanup intentionally belongs to BaseLevel's group.
    this.scene?.audio?.play?.('enemyShoot');
    return true;
  }

  _defeat() {
    this.isDefeated = true;
    this.health = 0;
    this._telegraphTime = 0;
    this.setVelocity(0, 0);
    this.body.enable = false;
    this.clearTint();
    this.setTint(this.isBoss ? YELLOW : CREAM);
    this.setScale(1);
    this._destroyHealthBar();
    this.scene?.audio?.play?.('enemyDown');

    const duration = this.isBoss ? 650 : 390;
    if (!this.scene?.tweens?.add) {
      this.destroy();
      return;
    }

    this._deathTween = this.scene.tweens.add({
      targets: this,
      alpha: 0,
      angle: this.facing * 22,
      y: this.y - (this.isBoss ? 36 : 25),
      scaleX: 1.22,
      scaleY: 0.58,
      duration,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this._deathTween = null;
        if (this.scene) this.destroy();
      },
    });
  }

  _createHealthBar() {
    if (!this.scene?.add?.graphics) return;
    this.healthBar = this.scene.add.graphics();
    this.healthBar.setDepth(DEPTH.enemy + 1);
  }

  _updateHealthBar() {
    const bar = this.healthBar;
    if (!bar) return;
    if (this.isDefeated || !this.active || !this.visible) {
      bar.setVisible(false);
      return;
    }

    bar.setVisible(true);
    const width = this.isBoss ? 88 : 64;
    const height = 6;
    const x = Math.round(this.x - width / 2);
    const barOffset = ['mum', 'dad', 'teacher', 'peacockboss'].includes(this.enemyType)
      ? this.displayHeight - this.visualOffsetY
      : this.displayHeight / 2;
    const y = Math.round(this.y - barOffset - 14);
    const ratio = this.maxHealth > 0 ? Phaser.Math.Clamp(this.health / this.maxHealth, 0, 1) : 0;

    bar.clear();
    bar.fillStyle(INK, 0.9);
    bar.fillRect(x - 2, y - 2, width + 4, height + 4);
    bar.fillStyle(CREAM, 0.95);
    bar.fillRect(x - 1, y - 1, width + 2, height + 2);
    bar.fillStyle(INK, 1);
    bar.fillRect(x, y, width, height);
    bar.fillStyle(ratio > 0.34 ? MINT : CORAL, 1);
    bar.fillRect(x, y, Math.ceil(width * ratio), height);
  }

  _destroyHealthBar() {
    if (!this.healthBar) return;
    this.healthBar.destroy();
    this.healthBar = null;
  }

  _cleanupResources() {
    this._destroyHealthBar();
    if (this._deathTween) {
      this._deathTween.stop();
      this._deathTween = null;
    }
    this.scene?.events?.off?.(SCENE_SHUTDOWN, this._cleanupResources, this);
  }
}

export class SproutEnemy extends Enemy {
  constructor(scene, x, y, options = {}) {
    super(scene, 'sprout', x, y, options);
  }
}

export class BeetleEnemy extends Enemy {
  constructor(scene, x, y, options = {}) {
    super(scene, 'beetle', x, y, options);
  }
}

export class BullEnemy extends Enemy {
  constructor(scene, x, y, options = {}) {
    super(scene, 'bull', x, y, options);
  }
}

export class StorkEnemy extends Enemy {
  constructor(scene, x, y, options = {}) {
    super(scene, 'stork', x, y, options);
  }
}

export class TurretEnemy extends Enemy {
  constructor(scene, x, y, options = {}) {
    super(scene, 'turret', x, y, options);
  }
}

export class BruteEnemy extends Enemy {
  constructor(scene, x, y, options = {}) {
    super(scene, 'brute', x, y, options);
  }
}

export class BossEnemy extends Enemy {
  constructor(scene, x, y, options = {}) {
    super(scene, 'boss', x, y, options);
  }
}

export class MumEnemy extends Enemy {
  constructor(scene, x, y, options = {}) {
    super(scene, 'mum', x, y, options);
  }
}

export class TeacherEnemy extends Enemy {
  constructor(scene, x, y, options = {}) {
    super(scene, 'teacher', x, y, options);
  }
}

const ENEMY_CLASSES = Object.freeze({
  sprout: SproutEnemy,
  beetle: BeetleEnemy,
  dog: class DogEnemy extends Enemy { constructor(scene, x, y, options = {}) { super(scene, 'dog', x, y, options); } },
  bull: BullEnemy,
  stork: StorkEnemy,
  hunter: class HunterEnemy extends Enemy { constructor(scene, x, y, options = {}) { super(scene, 'hunter', x, y, options); } },
  veal: class VealEnemy extends Enemy { constructor(scene, x, y, options = {}) { super(scene, 'veal', x, y, options); } },
  seal: class SealEnemy extends Enemy { constructor(scene, x, y, options = {}) { super(scene, 'seal', x, y, options); } },
  peacock: class PeacockEnemy extends Enemy { constructor(scene, x, y, options = {}) { super(scene, 'peacock', x, y, options); } },
  peacockboss: class PeacockBossEnemy extends Enemy { constructor(scene, x, y, options = {}) { super(scene, 'peacockboss', x, y, options); } },
  turret: TurretEnemy,
  brute: BruteEnemy,
  boss: BossEnemy,
  mum: MumEnemy,
  dad: class DadEnemy extends Enemy { constructor(scene, x, y, options = {}) { super(scene, 'dad', x, y, options); } },
  teacher: TeacherEnemy,
});

/** Create a fully textured, physics-enabled enemy of the requested type. */
export function createEnemy(scene, type, x, y, options = {}) {
  const normalizedType = typeof type === 'string' ? type.toLowerCase() : type;
  const EnemyClass = ENEMY_CLASSES[normalizedType];
  if (!EnemyClass) {
    throw new RangeError(`Unknown enemy type "${type}". Expected ${Object.keys(ENEMY_CLASSES).join(', ')}.`);
  }
  return new EnemyClass(scene, x, y, options);
}
