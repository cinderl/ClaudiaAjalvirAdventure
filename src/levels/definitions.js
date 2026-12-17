/**
 * Declarative level data. Coordinates use a 960x540 logical canvas; `y` is the
 * top of a platform. Ground segments leave real pits rather than painted gaps.
 */
const countrysideGround = [
  [0, 1550], [1740, 1680], [3610, 1620], [5480, 1820],
];
const COUNTRYSIDE_GROUND_Y = 450;
const COUNTRYSIDE_GRASS_OFFSET = 36;

export const COUNTRYSIDE = {
  id: 'countryside', theme: 'countryside', width: 7300, killY: 620,
  spawn: { x: 130, y: COUNTRYSIDE_GROUND_Y + COUNTRYSIDE_GRASS_OFFSET - 2 }, goal: { x: 7110, y: COUNTRYSIDE_GROUND_Y + COUNTRYSIDE_GRASS_OFFSET - 97 },
  ground: countrysideGround.map(([x, width]) => ({
    x, y: COUNTRYSIDE_GROUND_Y, width, height: 100, kind: 'earth', surfaceOffsetY: COUNTRYSIDE_GRASS_OFFSET,
  })),
  platforms: [
    { x: 560, y: 340, width: 300, height: 28 },
    { x: 1110, y: 290, width: 280, height: 28 },
    { x: 1510, y: 340, width: 300, height: 28 },
    { x: 2580, y: 290, width: 300, height: 28 },
    { x: 3310, y: 340, width: 300, height: 28 },
    { x: 3970, y: 340, width: 320, height: 28 },
    { x: 5180, y: 340, width: 350, height: 28 },
    { x: 6430, y: 290, width: 300, height: 28 },
  ],
  obstacles: [],
  movingPlatforms: [],
  checkpoints: [
    { x: 130, y: 486 }, { x: 1930, y: 486 }, { x: 3910, y: 486 }, { x: 5630, y: 486 },
  ],
  enemies: [
    ['veal', 900, 486], ['seal', 1500, 486], ['veal', 2010, 486],
    ['seal', 2310, 486], ['hunter', 2790, 486], ['veal', 3200, 486],
    ['peacock', 3970, 486], ['seal', 4230, 486], ['hunter', 4510, 486],
    ['veal', 5180, 486], ['seal', 5800, 486], ['peacock', 6110, 486],
    ['hunter', 6550, 486], ['peacock', 6810, 486],
  ],
  collectibles: [
    [350, 431], [610, 270], [750, 270], [1120, 215], [1320, 215], [1510, 431],
    [1790, 431], [2010, 270], [2190, 270], [2600, 215], [2790, 215], [3000, 431],
    [3380, 238], [3500, 431], [3860, 431], [4000, 255], [4200, 255], [4450, 431],
    [4660, 210], [4850, 210], [5010, 431], [5320, 431], [5650, 431], [5840, 255],
    [6040, 255], [6470, 210], [6660, 210], [6940, 431],
  ],
};

export const FACTORY = {
  id: 'factory', theme: 'factory', width: 7600, killY: 620,
  spawn: { x: 130, y: 448 }, goal: { x: 7420, y: 353 },
  ground: [[0, 1260], [1450, 1420], [3070, 1560], [4850, 2750]].map(([x, width]) => ({ x, y: 450, width, height: 100, kind: 'metal' })),
  platforms: [
    { x: 450, y: 330, width: 230, height: 28, kind: 'metal' }, { x: 850, y: 265, width: 190, height: 28, kind: 'metal' },
    { x: 1190, y: 345, width: 140, height: 26, kind: 'metal' }, { x: 1370, y: 310, width: 130, height: 26, kind: 'metal' },
    { x: 1750, y: 335, width: 240, height: 28, kind: 'metal' }, { x: 2250, y: 280, width: 230, height: 28, kind: 'metal' },
    { x: 2780, y: 350, width: 130, height: 26, kind: 'metal' }, { x: 2940, y: 295, width: 140, height: 26, kind: 'metal' },
    { x: 3290, y: 335, width: 250, height: 28, kind: 'metal' }, { x: 3880, y: 270, width: 220, height: 28, kind: 'metal' },
    { x: 4520, y: 350, width: 140, height: 26, kind: 'metal' }, { x: 4730, y: 295, width: 150, height: 26, kind: 'metal' },
    { x: 5110, y: 335, width: 250, height: 28, kind: 'metal' }, { x: 5680, y: 275, width: 200, height: 28, kind: 'metal' },
    { x: 6320, y: 335, width: 220, height: 28, kind: 'metal' },
  ],
  obstacles: [
    { x: 2000, y: 330, width: 220, height: 42, kind: 'pipe' },
    { x: 5410, y: 330, width: 250, height: 42, kind: 'pipe' },
  ],
  movingPlatforms: [
    { x: 2600, y: 330, width: 125, height: 24, axis: 'y', distance: 80, period: 2800, kind: 'metal' },
    { x: 4650, y: 335, width: 125, height: 24, axis: 'x', distance: 75, period: 2400, kind: 'metal' },
  ],
  conveyors: [
    { x: 1500, y: 426, width: 300, height: 24, direction: 1 },
    { x: 3630, y: 426, width: 300, height: 24, direction: -1 },
  ],
  steamVents: [3370, 5580, 6500],
  cogs: [4300, 6100],
  checkpoints: [
    { x: 130, y: 448 }, { x: 1570, y: 448 }, { x: 3220, y: 448 }, { x: 4960, y: 448 }, { x: 6630, y: 448 },
  ],
  enemies: [
    ['beetle', 760, 440], ['turret', 1120, 440], ['sprout', 1630, 440],
    ['brute', 2390, 270], ['turret', 2710, 440], ['beetle', 3260, 440],
    ['brute', 3730, 440], ['turret', 4200, 440], ['beetle', 5080, 440],
    ['brute', 5800, 440], ['turret', 6170, 440], ['boss', 7040, 440, { patrol: 180 }],
  ],
  collectibles: [
    [300, 395], [510, 280], [610, 280], [900, 215], [970, 215], [1240, 295],
    [1430, 260], [1810, 285], [1900, 285], [2070, 405], [2310, 230], [2400, 230],
    [2640, 260], [3000, 245], [3360, 285], [3450, 285], [3950, 220], [4040, 220],
    [4570, 300], [4780, 245], [5170, 285], [5260, 285], [5490, 405], [5740, 225],
    [5820, 225], [6370, 285], [6460, 285], [6810, 395], [7280, 395],
  ],
};

// Low, solid barriers offer refuge from the chasing bulls.
export const BULLRING = {
  id: 'bullring', theme: 'bullring', width: 5300, killY: 620,
  spawn: { x: 130, y: 448 }, goal: { x: 5110, y: 353 },
  ground: [{ x: 0, y: 450, width: 5300, height: 100, kind: 'sand' }],
  platforms: [],
  obstacles: [
    { x: 1200, y: 370, width: 110, height: 80, kind: 'barrier' },
    { x: 2600, y: 370, width: 110, height: 80, kind: 'barrier' },
    { x: 4000, y: 370, width: 110, height: 80, kind: 'barrier' },
  ],
  movingPlatforms: [],
  checkpoints: [
    { x: 130, y: 448 }, { x: 1500, y: 448 },
    { x: 2900, y: 448 }, { x: 4300, y: 448 },
  ],
  enemies: [
    ['bull', 750, 440], ['bull', 1050, 440],
    ['bull', 1950, 440], ['bull', 2300, 440],
    ['bull', 3300, 440], ['bull', 3650, 440],
    ['bull', 4650, 440], ['bull', 4950, 440],
  ],
  collectibles: [
    [320, 395], [430, 395], [660, 330], [850, 320], [1040, 330],
    [1320, 395], [1600, 395], [1850, 330], [2050, 320], [2250, 330],
    [2650, 395], [3010, 395], [3250, 330], [3450, 320], [3650, 330],
    [4050, 395], [4410, 395], [4560, 330], [4750, 320], [4930, 330],
  ],
};

// A compact survival arena: the exit appears after 30 seconds of active play.
export const SQUARE = {
  id: 'square', theme: 'square', width: 960, killY: 620,
  playerVisualOffsetY: 64, playerBodyInsetY: 64,
  spawn: { x: 120, y: 468 }, goal: { x: 840, y: 373 },
  survivalDurationMs: 30000,
  ground: [{ x: 0, y: 470, width: 960, height: 60, kind: 'paving' }],
  platforms: [],
  obstacles: [],
  movingPlatforms: [],
  checkpoints: [{ x: 120, y: 468 }],
  enemies: [
    ['stork', 285, 185, { initialShotDelay: 1200, speed: 72, facing: -1, leftBound: 70, rightBound: 650 }],
    ['stork', 700, 145, { initialShotDelay: 2100, speed: 94, facing: 1, leftBound: 310, rightBound: 890 }],
  ],
  collectibles: [
    [230, 415], [350, 415], [470, 415], [590, 415], [710, 415],
    [290, 345], [410, 330], [530, 345], [650, 330], [770, 345],
  ],
};

// A single-screen peacock boss encounter using the Square scenery.
export const PEACOCK = {
  id: 'peacock', theme: 'square', width: 960, killY: 620,
  playerVisualOffsetY: 64, playerBodyInsetY: 64,
  spawn: SQUARE.spawn, goal: SQUARE.goal,
  ground: SQUARE.ground,
  platforms: [], obstacles: [], movingPlatforms: [],
  checkpoints: [{ x: 120, y: 468 }],
  enemies: [['peacockboss', 710, 470, { leftBound: 160, rightBound: 900, shootRange: 1000 }]],
  collectibles: [],
};

// The last encounter takes place in a single-screen arena.
export const HOME = {
  id: 'home', theme: 'home', width: 960, killY: 620,
  spawn: { x: 120, y: 478 }, goal: { x: 850, y: 383 },
  ground: [{ x: 0, y: 480, width: 960, height: 60, kind: 'floor' }],
  platforms: [], obstacles: [], movingPlatforms: [],
  checkpoints: [{ x: 120, y: 478 }],
  enemies: [['mum', 710, 478, { leftBound: 180, rightBound: 900, shootRange: 1000 }]],
  collectibles: [],
};

// A schoolyard encounter with the same rules as the home boss arena.
export const SCHOOL = {
  id: 'school', theme: 'school', width: 960, killY: 620,
  spawn: { x: 120, y: 478 }, goal: { x: 850, y: 383 },
  ground: [{ x: 0, y: 480, width: 960, height: 60, kind: 'floor' }],
  platforms: [], obstacles: [], movingPlatforms: [],
  checkpoints: [{ x: 120, y: 478 }],
  enemies: [['teacher', 710, 478, { leftBound: 180, rightBound: 900, shootRange: 1000 }]],
  collectibles: [],
};

// A scrolling garden route, ending in a clear, flat encounter with Dad.
export const PATIO = {
  id: 'patio', theme: 'patio', width: 5200, killY: 620,
  spawn: { x: 130, y: 448 }, goal: { x: 5070, y: 353 },
  ground: [[0, 1250], [1420, 1320], [2910, 1160], [4240, 960]]
    .map(([x, width]) => ({ x, y: 450, width, height: 100, kind: 'earth' })),
  platforms: [
    { x: 350, y: 355, width: 220, height: 24 },
    { x: 690, y: 300, width: 210, height: 24 },
    { x: 1120, y: 355, width: 200, height: 24 },
    { x: 1360, y: 350, width: 200, height: 24 },
    { x: 1700, y: 345, width: 230, height: 24 },
    { x: 2100, y: 295, width: 220, height: 24 },
    { x: 2620, y: 355, width: 200, height: 24 },
    { x: 2840, y: 350, width: 200, height: 24 },
    { x: 3290, y: 350, width: 220, height: 24 },
    { x: 3650, y: 295, width: 220, height: 24 },
    { x: 3960, y: 355, width: 200, height: 24 },
    { x: 4180, y: 350, width: 200, height: 24 },
  ],
  obstacles: [], movingPlatforms: [],
  checkpoints: [{ x: 130, y: 448 }, { x: 1550, y: 448 }, { x: 3060, y: 448 }, { x: 4400, y: 448 }],
  enemies: [
    ['dog', 760, 440, { patrol: 130 }],
    ['peacock', 1080, 440],
    ['mum', 1940, 440, { isBoss: false, health: 6, leftBound: 1750, rightBound: 2250, activeRange: 550 }],
    ['dog', 2440, 440, { patrol: 110 }],
    ['stork', 3100, 190, { leftBound: 2940, rightBound: 3480, initialShotDelay: 1800, activeRange: 700 }],
    ['peacock', 3690, 440], ['dog', 3900, 440, { patrol: 90 }],
    ['dad', 4800, 448, { leftBound: 4560, rightBound: 5000, shootRange: 650, activeRange: 700 }],
  ],
  collectibles: [
    [300, 395], [420, 305], [510, 305], [750, 250], [830, 250], [1050, 395],
    [1190, 305], [1460, 300], [1760, 295], [1850, 295], [2160, 245], [2250, 245],
    [2500, 395], [2690, 305], [2940, 300], [3160, 395], [3350, 300], [3440, 300],
    [3710, 245], [3800, 245], [4020, 305], [4270, 300], [4490, 395],
  ],
};
