import { GAME_WIDTH, GAME_HEIGHT, DEPTH } from '../core/constants.js';

const GROUND_Y = 445;
const TEXTURE_SETS = new WeakMap();

function randomSource(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function rect(graphics, color, x, y, width, height, alpha = 1) {
  if (width <= 0 || height <= 0) return;
  graphics.fillStyle(color, alpha);
  graphics.fillRect(
    Math.round(x),
    Math.round(y),
    Math.max(1, Math.round(width)),
    Math.max(1, Math.round(height)),
  );
}

function polygon(graphics, color, points, alpha = 1) {
  graphics.fillStyle(color, alpha);
  graphics.beginPath();
  graphics.moveTo(Math.round(points[0][0]), Math.round(points[0][1]));
  for (let index = 1; index < points.length; index += 1) {
    graphics.lineTo(Math.round(points[index][0]), Math.round(points[index][1]));
  }
  graphics.closePath();
  graphics.fillPath();
}

function line(graphics, color, x1, y1, x2, y2, width = 2, alpha = 1) {
  graphics.lineStyle(width, color, alpha);
  graphics.beginPath();
  graphics.moveTo(Math.round(x1), Math.round(y1));
  graphics.lineTo(Math.round(x2), Math.round(y2));
  graphics.strokePath();
}

function border(graphics, color, x, y, width, height, thickness = 2, alpha = 1) {
  rect(graphics, color, x, y, width, thickness, alpha);
  rect(graphics, color, x, y + height - thickness, width, thickness, alpha);
  rect(graphics, color, x, y, thickness, height, alpha);
  rect(graphics, color, x + width - thickness, y, thickness, height, alpha);
}

// Horizontal raster strips keep foliage, smoke, and clouds deliberately blocky.
function pixelOval(graphics, color, cx, cy, rx, ry, step = 4, alpha = 1) {
  const unit = Math.max(1, Math.round(step));
  for (let y = -ry; y < ry; y += unit) {
    const sampleY = y + unit * 0.5;
    const curve = Math.max(0, 1 - (sampleY * sampleY) / (ry * ry));
    const halfWidth = Math.floor((rx * Math.sqrt(curve)) / unit) * unit;
    if (halfWidth > 0) {
      rect(graphics, color, cx - halfWidth, cy + y, halfWidth * 2, unit, alpha);
    }
  }
}

function paintTexture(scene, key, width, height, painter) {
  if (scene.textures.exists(key)) return;
  const graphics = scene.add.graphics();
  painter(graphics, width, height);
  graphics.generateTexture(key, width, height);
  graphics.destroy();

  const nearest = globalThis.Phaser?.Textures?.FilterMode?.NEAREST;
  const texture = scene.textures.get(key);
  if (nearest !== undefined && texture?.setFilter) texture.setFilter(nearest);
}

function drawCloud(graphics, x, y, scale = 1, warm = false) {
  const unit = Math.max(2, Math.round(scale * 4));
  const shade = warm ? 0xd6d6c5 : 0xa9d2df;
  const middle = warm ? 0xeee9d2 : 0xe3f1ed;
  const light = warm ? 0xfff8df : 0xfffdf0;

  pixelOval(graphics, shade, x, y + 12 * scale, 68 * scale, 19 * scale, unit, 0.9);
  pixelOval(graphics, shade, x - 31 * scale, y, 28 * scale, 25 * scale, unit, 0.9);
  pixelOval(graphics, shade, x + 5 * scale, y - 10 * scale, 38 * scale, 34 * scale, unit, 0.9);
  pixelOval(graphics, shade, x + 39 * scale, y + 2 * scale, 28 * scale, 24 * scale, unit, 0.9);

  pixelOval(graphics, middle, x, y + 6 * scale, 65 * scale, 16 * scale, unit);
  pixelOval(graphics, light, x - 31 * scale, y - 5 * scale, 24 * scale, 21 * scale, unit);
  pixelOval(graphics, light, x + 3 * scale, y - 15 * scale, 32 * scale, 29 * scale, unit);
  pixelOval(graphics, middle, x + 39 * scale, y - 2 * scale, 23 * scale, 20 * scale, unit);
  rect(graphics, light, x - 24 * scale, y - 20 * scale, 17 * scale, 5 * scale, 0.75);
  rect(graphics, light, x - 2 * scale, y - 35 * scale, 17 * scale, 5 * scale, 0.8);
  rect(graphics, shade, x - 43 * scale, y + 17 * scale, 72 * scale, 4 * scale, 0.42);
}

function drawTree(graphics, x, baseY, scale = 1, background = false) {
  const unit = Math.max(2, Math.round(4 * scale));
  const outline = background ? 0x315f55 : 0x244c3d;
  const dark = background ? 0x477860 : 0x326747;
  const middle = background ? 0x60906b : 0x4f8b4d;
  const light = background ? 0x82a879 : 0x83b95a;
  const trunkDark = background ? 0x4c5d4c : 0x493b32;
  const trunk = background ? 0x68745a : 0x79523a;

  polygon(graphics, trunkDark, [
    [x - 14 * scale, baseY],
    [x + 15 * scale, baseY],
    [x + 9 * scale, baseY - 91 * scale],
    [x + 1 * scale, baseY - 125 * scale],
    [x - 7 * scale, baseY - 91 * scale],
  ]);
  polygon(graphics, trunk, [
    [x - 7 * scale, baseY - 3 * scale],
    [x + 7 * scale, baseY - 3 * scale],
    [x + 4 * scale, baseY - 90 * scale],
    [x, baseY - 111 * scale],
    [x - 2 * scale, baseY - 73 * scale],
  ]);
  polygon(graphics, trunkDark, [
    [x + 2 * scale, baseY - 76 * scale],
    [x + 35 * scale, baseY - 109 * scale],
    [x + 39 * scale, baseY - 105 * scale],
    [x + 8 * scale, baseY - 63 * scale],
  ]);
  rect(graphics, 0xb07a4d, x - 3 * scale, baseY - 61 * scale, 4 * scale, 32 * scale, background ? 0.25 : 0.65);
  rect(graphics, trunkDark, x - 20 * scale, baseY - 5 * scale, 40 * scale, 6 * scale);

  const clusters = [
    [-38, -116, 42, 39],
    [2, -143, 49, 44],
    [43, -116, 43, 39],
    [-6, -99, 59, 40],
    [-52, -88, 33, 29],
    [48, -86, 35, 30],
  ];
  for (const [dx, dy, rx, ry] of clusters) {
    pixelOval(graphics, outline, x + dx * scale, baseY + dy * scale, rx * scale, ry * scale, unit);
  }
  const innerClusters = [
    [-38, -120, 35, 31],
    [0, -148, 41, 36],
    [41, -119, 35, 31],
    [-8, -102, 51, 31],
    [-51, -91, 26, 22],
    [47, -89, 28, 23],
  ];
  for (let index = 0; index < innerClusters.length; index += 1) {
    const [dx, dy, rx, ry] = innerClusters[index];
    pixelOval(graphics, index % 3 === 0 ? dark : middle, x + dx * scale, baseY + dy * scale, rx * scale, ry * scale, unit);
  }
  pixelOval(graphics, light, x - 19 * scale, baseY - 158 * scale, 25 * scale, 16 * scale, unit, 0.9);
  pixelOval(graphics, light, x - 52 * scale, baseY - 126 * scale, 17 * scale, 13 * scale, unit, 0.8);
  pixelOval(graphics, light, x + 26 * scale, baseY - 137 * scale, 20 * scale, 13 * scale, unit, 0.7);
  rect(graphics, light, x - 43 * scale, baseY - 108 * scale, 12 * scale, 7 * scale, 0.65);
  rect(graphics, dark, x + 21 * scale, baseY - 91 * scale, 22 * scale, 8 * scale, 0.8);
}

function drawFarmhouse(graphics, x, baseY, variant = 0) {
  const width = variant === 1 ? 174 : 206;
  const wallHeight = variant === 1 ? 86 : 100;
  const left = x;
  const top = baseY - wallHeight;
  const wall = variant === 1 ? 0xe3c994 : 0xf2dfad;
  const wallShade = variant === 1 ? 0xba9d72 : 0xd0b583;

  rect(graphics, 0x42564a, left - 7, baseY - 5, width + 18, 9, 0.28);
  rect(graphics, 0x5c493e, left - 5, top - 3, width + 10, wallHeight + 7);
  rect(graphics, wall, left, top, width, wallHeight);
  rect(graphics, wallShade, left + width - 30, top, 30, wallHeight);
  rect(graphics, 0x9a8769, left, baseY - 18, width, 18);
  for (let row = 0; row < 2; row += 1) {
    for (let column = 0; column < Math.floor(width / 24); column += 1) {
      const offset = row % 2 ? 12 : 0;
      rect(graphics, column % 3 === 0 ? 0xb5a17e : 0xc4b28e, left + column * 24 + offset, baseY - 16 + row * 8, 19, 5);
    }
  }

  polygon(graphics, 0x683f36, [
    [left - 17, top + 3],
    [left + 28, top - 43],
    [left + width - 28, top - 43],
    [left + width + 18, top + 3],
  ]);
  polygon(graphics, variant === 1 ? 0xa85b3f : 0xb96845, [
    [left - 10, top - 1],
    [left + 31, top - 36],
    [left + width - 31, top - 36],
    [left + width + 11, top - 1],
  ]);
  rect(graphics, 0xd58b58, left + 25, top - 36, width - 50, 5);
  for (let tileX = left + 4; tileX < left + width - 4; tileX += 18) {
    line(graphics, 0x7e4938, tileX, top - 25, tileX + 11, top - 3, 2, 0.8);
  }
  line(graphics, 0xe39a63, left + 8, top - 14, left + width - 6, top - 14, 2, 0.8);

  const doorX = left + Math.floor(width * 0.43);
  rect(graphics, 0x69503c, doorX - 4, baseY - 65, 36, 65);
  rect(graphics, 0x31554c, doorX, baseY - 61, 28, 61);
  rect(graphics, 0x487265, doorX + 4, baseY - 56, 20, 23);
  rect(graphics, 0xe7c26d, doorX + 21, baseY - 29, 4, 4);

  for (const windowX of [left + 22, left + width - 58]) {
    rect(graphics, 0x6f5a43, windowX - 5, top + 25, 43, 39);
    rect(graphics, 0x77b6bd, windowX, top + 30, 33, 28);
    rect(graphics, 0xbfe1d3, windowX + 4, top + 33, 9, 19);
    rect(graphics, 0xf6e8bd, windowX + 15, top + 29, 4, 31);
    rect(graphics, 0xf6e8bd, windowX, top + 42, 33, 4);
    rect(graphics, 0x4d7154, windowX - 10, top + 27, 7, 35);
    rect(graphics, 0x4d7154, windowX + 36, top + 27, 7, 35);
  }

  rect(graphics, 0x735043, left + width - 42, top - 57, 22, 35);
  rect(graphics, 0xb27a57, left + width - 39, top - 55, 16, 30);
  rect(graphics, 0x5d4038, left + width - 45, top - 60, 28, 6);
  rect(graphics, 0xffe6a3, left + 12, top + 10, 30, 4, 0.65);
}

function drawBarn(graphics, x, baseY) {
  rect(graphics, 0x3c4c42, x - 6, baseY - 5, 177, 9, 0.25);
  rect(graphics, 0x563c35, x, baseY - 93, 160, 93);
  rect(graphics, 0x9b5540, x + 5, baseY - 88, 150, 88);
  for (let plank = 0; plank < 10; plank += 1) {
    rect(graphics, plank % 2 ? 0xa96045 : 0x92503d, x + 7 + plank * 15, baseY - 86, 11, 84);
    rect(graphics, 0xd08356, x + 8 + plank * 15, baseY - 83, 2, 70, 0.45);
  }
  polygon(graphics, 0x4b3935, [[x - 12, baseY - 88], [x + 30, baseY - 126], [x + 130, baseY - 126], [x + 172, baseY - 88]]);
  polygon(graphics, 0x74503e, [[x - 5, baseY - 90], [x + 33, baseY - 119], [x + 127, baseY - 119], [x + 165, baseY - 90]]);
  rect(graphics, 0xc17b4e, x + 30, baseY - 118, 100, 5);
  rect(graphics, 0x493a32, x + 47, baseY - 69, 67, 69);
  rect(graphics, 0x6c4938, x + 52, baseY - 64, 57, 64);
  line(graphics, 0xc08a58, x + 52, baseY - 64, x + 109, baseY, 5);
  line(graphics, 0xc08a58, x + 109, baseY - 64, x + 52, baseY, 5);
  border(graphics, 0xd1a069, x + 47, baseY - 69, 67, 69, 4);
  rect(graphics, 0x342f2c, x + 66, baseY - 108, 30, 25);
  rect(graphics, 0xe0b66d, x + 71, baseY - 103, 20, 15, 0.55);
}

function drawBellHouse(graphics, x, baseY) {
  rect(graphics, 0x5d5142, x, baseY - 116, 150, 116);
  rect(graphics, 0xe2d1a4, x + 5, baseY - 111, 140, 111);
  rect(graphics, 0xc1ac82, x + 113, baseY - 111, 32, 111);
  polygon(graphics, 0x66443a, [[x - 12, baseY - 110], [x + 28, baseY - 144], [x + 124, baseY - 144], [x + 162, baseY - 110]]);
  polygon(graphics, 0xa75f43, [[x - 5, baseY - 112], [x + 31, baseY - 137], [x + 121, baseY - 137], [x + 155, baseY - 112]]);
  rect(graphics, 0x5b4c3e, x + 48, baseY - 193, 58, 66);
  rect(graphics, 0xe8d8ad, x + 53, baseY - 188, 48, 61);
  polygon(graphics, 0x7d4a39, [[x + 43, baseY - 188], [x + 77, baseY - 215], [x + 111, baseY - 188]]);
  rect(graphics, 0x3c4440, x + 66, baseY - 177, 23, 31);
  pixelOval(graphics, 0x9b753c, x + 78, baseY - 158, 8, 9, 2);
  rect(graphics, 0x66513b, x + 76, baseY - 160, 4, 14);
  rect(graphics, 0x574b3d, x + 77, baseY - 218, 4, 15);
  rect(graphics, 0x574b3d, x + 70, baseY - 213, 18, 4);
  rect(graphics, 0x51453a, x + 59, baseY - 67, 39, 67);
  rect(graphics, 0x49655a, x + 64, baseY - 62, 29, 62);
  rect(graphics, 0x6e8872, x + 68, baseY - 57, 21, 23);
  for (const windowX of [x + 17, x + 116]) {
    rect(graphics, 0x6c5a45, windowX, baseY - 88, 22, 35);
    rect(graphics, 0x79a9a5, windowX + 4, baseY - 84, 14, 27);
    rect(graphics, 0xd8e3c4, windowX + 9, baseY - 83, 3, 25);
  }
  rect(graphics, 0x9d8b6b, x + 5, baseY - 15, 140, 15);
  for (let stone = 0; stone < 7; stone += 1) {
    rect(graphics, 0xc1ae85, x + 9 + stone * 20, baseY - 12, 14, 7);
  }
}

function paintHillBand(graphics, width, height, base, amplitude, color, ridge, phase, step = 16) {
  for (let x = 0; x < width; x += step) {
    const angle = (x / width) * Math.PI * 2;
    const top = Math.round((base + Math.sin(angle * 2 + phase) * amplitude + Math.cos(angle * 3 - phase) * amplitude * 0.35) / 6) * 6;
    rect(graphics, color, x, top, step, height - top);
    if (ridge) rect(graphics, ridge, x, top, step, 4, 0.8);
  }
}

function createCountrysideTextures(scene) {
  paintTexture(scene, 'claudia.env.country.sky', GAME_WIDTH, GAME_HEIGHT, (g) => {
    const bands = [0x55b4e2, 0x5dbce5, 0x67c2e7, 0x73c9e8, 0x80cee7, 0x8ed4e5, 0x9ed9e2, 0xadddde, 0xb9e1d8, 0xc8e5d2, 0xd4e7cb, 0xdce7c4];
    for (let index = 0; index < bands.length; index += 1) {
      rect(g, bands[index], 0, index * 36, GAME_WIDTH, 36);
    }
    rect(g, 0xdce7c4, 0, 432, GAME_WIDTH, GAME_HEIGHT - 432);
    pixelOval(g, 0xffe7a0, 766, 91, 45, 45, 6, 0.35);
    pixelOval(g, 0xffedac, 766, 91, 34, 34, 5, 0.9);
    pixelOval(g, 0xfff4c4, 758, 83, 23, 23, 4, 0.95);
    const random = randomSource(1103);
    for (let index = 0; index < 75; index += 1) {
      const x = Math.floor(random() * GAME_WIDTH);
      const y = Math.floor(random() * 310);
      rect(g, 0xf2f6dc, x, y, random() > 0.8 ? 5 : 3, 2, 0.1 + random() * 0.12);
    }
  });

  paintTexture(scene, 'claudia.env.country.clouds-far', 1536, 150, (g) => {
    drawCloud(g, 170, 69, 0.58);
    drawCloud(g, 515, 45, 0.42, true);
    drawCloud(g, 835, 91, 0.52);
    drawCloud(g, 1200, 54, 0.62);
    drawCloud(g, 1450, 112, 0.36, true);
  });

  paintTexture(scene, 'claudia.env.country.clouds-near', 2048, 170, (g) => {
    drawCloud(g, 240, 91, 0.95);
    drawCloud(g, 770, 65, 0.72, true);
    drawCloud(g, 1260, 108, 1.08);
    drawCloud(g, 1810, 62, 0.78);
    line(g, 0x527f87, 1030, 49, 1036, 45, 2, 0.55);
    line(g, 0x527f87, 1036, 45, 1042, 49, 2, 0.55);
    line(g, 0x527f87, 1080, 71, 1085, 68, 2, 0.45);
    line(g, 0x527f87, 1085, 68, 1090, 71, 2, 0.45);
  });

  paintTexture(scene, 'claudia.env.country.hills-far', 1536, 240, (g, width, height) => {
    paintHillBand(g, width, height, 72, 25, 0xa1c5ac, 0xc0d7b5, 0.4);
    paintHillBand(g, width, height, 121, 31, 0x79aa8b, 0xa4c792, 1.7);
    paintHillBand(g, width, height, 172, 18, 0x679777, 0x8fb383, 2.8);
    const random = randomSource(98);
    for (let index = 0; index < 110; index += 1) {
      const x = random() * width;
      const y = 135 + random() * 99;
      rect(g, random() > 0.5 ? 0xadc58d : 0x527f68, x, y, 5 + random() * 9, 3, 0.28);
    }
  });

  paintTexture(scene, 'claudia.env.country.hills-near', 1536, 220, (g, width, height) => {
    paintHillBand(g, width, height, 53, 25, 0x5f9663, 0x91b875, 0.8);
    polygon(g, 0x86aa5f, [[0, 115], [235, 76], [490, 108], [730, 66], [990, 111], [1260, 75], [1536, 105], [1536, 220], [0, 220]]);
    polygon(g, 0xb8bd68, [[95, 126], [291, 91], [430, 112], [377, 177], [112, 181]]);
    polygon(g, 0x749b52, [[486, 116], [725, 79], [889, 108], [826, 184], [545, 183]]);
    polygon(g, 0xc4b968, [[966, 119], [1227, 89], [1422, 115], [1375, 180], [1031, 184]]);
    for (let stripe = 0; stripe < 7; stripe += 1) {
      line(g, 0xd6ca7b, 113, 133 + stripe * 7, 370, 119 + stripe * 8, 3, 0.55);
      line(g, 0x98a956, 559, 122 + stripe * 8, 827, 108 + stripe * 9, 3, 0.6);
      line(g, 0xe0c980, 1027, 130 + stripe * 7, 1371, 118 + stripe * 8, 3, 0.52);
    }
    rect(g, 0x416f4d, 0, 185, width, 35);
    const random = randomSource(456);
    for (let index = 0; index < 120; index += 1) {
      const x = random() * width;
      const y = 151 + random() * 65;
      rect(g, random() > 0.55 ? 0x91ae5f : 0x355f48, x, y, 4 + random() * 8, 3 + random() * 3, 0.7);
    }
    for (const x of [70, 458, 940, 1470]) {
      pixelOval(g, 0x365f49, x, 133, 22, 18, 4);
      pixelOval(g, 0x578051, x - 3, 127, 17, 14, 4);
      rect(g, 0x4c5941, x - 2, 144, 4, 21);
    }
  });

  paintTexture(scene, 'claudia.env.country.village', 1536, 220, (g) => {
    drawFarmhouse(g, 65, 220, 0);
    drawBarn(g, 448, 220);
    drawFarmhouse(g, 790, 220, 1);
    drawBellHouse(g, 1190, 220);
    // Kitchen gardens, hay, and a tiny orchard connect the buildings.
    for (const x of [318, 340, 362, 1040, 1062, 1084]) {
      rect(g, 0x486344, x, 199, 4, 20);
      pixelOval(g, 0x6e914e, x + 2, 197, 12, 9, 3);
      rect(g, 0xaec16e, x - 3, 193, 5, 4);
    }
    pixelOval(g, 0x6c583b, 711, 207, 29, 13, 4);
    rect(g, 0xc99c52, 684, 181, 55, 30);
    pixelOval(g, 0xe0ba67, 711, 181, 28, 13, 4);
    for (let band = 0; band < 4; band += 1) {
      rect(g, 0x9c763f, 688 + band * 13, 184, 3, 25, 0.65);
    }
  });

  paintTexture(scene, 'claudia.env.country.trees', 1536, 180, (g) => {
    drawTree(g, 85, 180, 0.66, true);
    drawTree(g, 325, 180, 0.83, true);
    drawTree(g, 635, 180, 0.58, true);
    drawTree(g, 895, 180, 0.76, true);
    drawTree(g, 1190, 180, 0.62, true);
    drawTree(g, 1430, 180, 0.8, true);
    for (const [x, width] of [[0, 152], [210, 122], [480, 185], [755, 135], [1010, 176], [1320, 150]]) {
      pixelOval(g, 0x315b45, x + width * 0.5, 171, width * 0.55, 25, 5);
      pixelOval(g, 0x57834e, x + width * 0.45, 162, width * 0.45, 20, 5);
      rect(g, 0x83a75d, x + width * 0.25, 149, width * 0.28, 5, 0.65);
    }
  });

  paintTexture(scene, 'claudia.env.country.fences', 1024, 110, (g) => {
    // Low dry-stone wall with irregular capstones.
    rect(g, 0x5d6352, 0, 68, 280, 42);
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 8; column += 1) {
        const x = column * 38 - (row % 2) * 17;
        rect(g, (column + row) % 3 === 0 ? 0xa69d7c : 0x8b8970, x + 2, 70 + row * 10, 32, 7);
        rect(g, 0xc0b28a, x + 5, 70 + row * 10, 18, 2, 0.65);
      }
    }
    for (const x of [0, 43, 91, 137, 187, 233]) {
      rect(g, 0x696c57, x, 61, 39, 9);
      rect(g, 0xb4aa87, x + 3, 59, 32, 7);
    }

    // Chestnut rails, wire, post caps, and climbing leaves.
    for (const x of [332, 474, 616, 758, 900]) {
      rect(g, 0x493f31, x - 4, 30, 20, 80);
      rect(g, 0x826344, x, 32, 12, 78);
      rect(g, 0xb58a54, x + 2, 34, 4, 68);
      polygon(g, 0x594632, [[x - 5, 32], [x + 6, 22], [x + 17, 32]]);
      rect(g, 0xd0a266, x, 29, 12, 4);
    }
    for (const y of [51, 82]) {
      rect(g, 0x493f31, 326, y, 600, 12);
      rect(g, 0x8f6c45, 330, y + 2, 592, 7);
      rect(g, 0xc09559, 333, y + 2, 586, 2, 0.8);
    }
    line(g, 0x6b7160, 922, 44, 1024, 44, 2);
    line(g, 0x6b7160, 922, 73, 1024, 73, 2);
    rect(g, 0x4f5b48, 969, 27, 9, 83);
    for (const [x, y] of [[470, 47], [485, 61], [608, 78], [760, 47], [775, 57], [890, 80]]) {
      rect(g, 0x3f7048, x, y, 12, 6);
      rect(g, 0x75a257, x + 4, y - 5, 8, 6);
    }
  });

  paintTexture(scene, 'claudia.env.country.ground', 512, GAME_HEIGHT - GROUND_Y, (g, width, height) => {
    rect(g, 0x304e37, 0, 0, width, 6);
    rect(g, 0x5f923f, 0, 5, width, 9);
    rect(g, 0x94b94f, 0, 6, width, 4);
    rect(g, 0x79563a, 0, 14, width, height - 14);
    rect(g, 0x98704a, 0, 18, width, 19);
    rect(g, 0x86603f, 0, 39, width, 21);
    rect(g, 0x684b37, 0, 63, width, height - 63);
    rect(g, 0xb18a58, 0, 19, width, 4, 0.75);
    const random = randomSource(831);
    for (let index = 0; index < 150; index += 1) {
      const x = random() * width;
      const y = 19 + random() * (height - 22);
      const light = random() > 0.56;
      rect(g, light ? 0xc09964 : 0x503e32, x, y, 2 + random() * 7, 2 + random() * 3, light ? 0.55 : 0.65);
    }
    for (const x of [30, 119, 218, 336, 448]) {
      line(g, 0x4e4131, x, 18, x + 7, 41, 2, 0.65);
      line(g, 0x4e4131, x + 7, 40, x - 3, 57, 2, 0.65);
    }
    for (let x = 5; x < width; x += 19) {
      rect(g, x % 3 ? 0x7fa747 : 0xb3c863, x, 2 - (x % 4), 3, 7 + (x % 4));
    }
  });

  paintTexture(scene, 'claudia.env.country.foreground-tree', 180, 205, (g) => {
    drawTree(g, 90, 205, 1.03, false);
    rect(g, 0x2f4c38, 48, 198, 88, 7, 0.3);
  });

  paintTexture(scene, 'claudia.env.country.bush', 104, 60, (g) => {
    pixelOval(g, 0x294c3b, 51, 39, 50, 22, 4);
    pixelOval(g, 0x3f7647, 29, 31, 27, 24, 4);
    pixelOval(g, 0x4e874b, 60, 27, 34, 27, 4);
    pixelOval(g, 0x3b6a42, 87, 38, 20, 18, 4);
    pixelOval(g, 0x7faa52, 48, 16, 20, 13, 4);
    rect(g, 0xa4c267, 20, 21, 15, 6);
    rect(g, 0x86b65c, 71, 19, 13, 6);
    for (const [x, y, color] of [[18, 35, 0xf3c45e], [43, 27, 0xef7671], [76, 35, 0xf6df83], [88, 27, 0xd893bd]]) {
      rect(g, color, x, y, 5, 5);
      rect(g, 0xffedba, x + 2, y + 1, 2, 2);
    }
  });

  paintTexture(scene, 'claudia.env.country.flowers', 76, 44, (g) => {
    const stems = [[9, 21, 0xef6f72], [23, 12, 0xffd468], [36, 25, 0xf6ecbc], [49, 15, 0xd88cb7], [63, 23, 0xffcb5c]];
    for (const [x, top, color] of stems) {
      rect(g, 0x37613f, x, top + 5, 3, 39 - top);
      rect(g, 0x67934c, x - 5, top + 16, 7, 4);
      rect(g, 0x82a951, x + 3, top + 11, 6, 4);
      rect(g, color, x - 3, top, 9, 5);
      rect(g, color, x, top - 3, 4, 11);
      rect(g, 0x7b5738, x + 1, top + 1, 3, 3);
    }
    rect(g, 0x36583c, 2, 40, 70, 4, 0.6);
  });

  paintTexture(scene, 'claudia.env.country.hay', 100, 64, (g) => {
    rect(g, 0x614c34, 7, 57, 88, 7, 0.35);
    rect(g, 0x8d693b, 8, 18, 83, 43);
    rect(g, 0xc69a4f, 12, 14, 75, 43);
    pixelOval(g, 0xdfb661, 49, 16, 38, 13, 4);
    rect(g, 0xedc875, 17, 18, 59, 5, 0.65);
    for (const x of [29, 67]) {
      rect(g, 0x806039, x, 15, 5, 45);
      rect(g, 0xad8444, x + 1, 17, 2, 40);
    }
    for (let x = 18; x < 85; x += 13) {
      line(g, 0x9c753d, x, 28, x + 8, 50, 2, 0.65);
    }
  });

  paintTexture(scene, 'claudia.env.country.turbine-tower', 58, 190, (g) => {
    polygon(g, 0x637b78, [[16, 190], [43, 190], [35, 28], [24, 28]]);
    polygon(g, 0xd4ded1, [[21, 188], [37, 188], [32, 31], [26, 31]]);
    polygon(g, 0xf1eed9, [[22, 188], [28, 188], [29, 31], [26, 31]]);
    rect(g, 0x526967, 12, 185, 36, 5);
    rect(g, 0x9aaba0, 17, 180, 25, 5);
    rect(g, 0x5a706f, 19, 20, 32, 16);
    rect(g, 0xdbe2d4, 20, 17, 32, 14);
    rect(g, 0xf7f0d9, 23, 18, 22, 4);
    rect(g, 0x8c9e94, 43, 22, 10, 7);
    rect(g, 0x697e77, 28, 157, 7, 20);
    rect(g, 0xb9c7b7, 30, 159, 3, 15);
    for (let y = 51; y < 168; y += 24) rect(g, 0x94a79d, 24, y, 12, 2, 0.55);
  });

  paintTexture(scene, 'claudia.env.country.turbine-rotor', 104, 104, (g) => {
    const rotate = (points, angle) => points.map(([x, y]) => {
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      return [52 + x * cosine - y * sine, 52 + x * sine + y * cosine];
    });
    const outer = [[-5, -3], [-8, -36], [-3, -49], [3, -47], [6, -13], [5, -3]];
    const inner = [[-2, -7], [-4, -35], [-1, -43], [1, -40], [3, -14], [2, -6]];
    for (let blade = 0; blade < 3; blade += 1) {
      const angle = blade * Math.PI * 2 / 3;
      polygon(g, 0x667d79, rotate(outer, angle));
      polygon(g, 0xe5e7d8, rotate(inner, angle));
      const highlight = rotate([[-2, -36], [-1, -42], [1, -38], [1, -31]], angle);
      polygon(g, 0xfff3d9, highlight);
    }
    pixelOval(g, 0x5b706e, 52, 52, 11, 11, 2);
    pixelOval(g, 0xd9dfd2, 52, 52, 8, 8, 2);
    rect(g, 0xfff2d4, 48, 47, 6, 4);
  });
}

function drawFactoryBuilding(graphics, x, baseY, width, height, seed) {
  const random = randomSource(seed);
  const top = baseY - height;
  const body = seed % 2 ? 0x354552 : 0x3d4952;
  const panel = seed % 2 ? 0x465761 : 0x4b555b;

  rect(graphics, 0x182832, x - 5, top - 5, width + 10, height + 5);
  rect(graphics, body, x, top, width, height);
  rect(graphics, 0x293944, x + width - 28, top, 28, height);
  rect(graphics, panel, x + 7, top + 9, width - 42, 12);
  rect(graphics, 0x657078, x + 4, top + 3, width - 8, 4);
  rect(graphics, 0x202f39, x, baseY - 17, width, 17);
  for (let column = 0; column < Math.floor(width / 38); column += 1) {
    const panelX = x + 10 + column * 38;
    rect(graphics, 0x293b46, panelX, top + 30, 2, height - 53, 0.75);
    for (let row = 0; row < Math.floor((height - 57) / 30); row += 1) {
      if (random() > 0.26) {
        const windowY = top + 39 + row * 30;
        rect(graphics, 0x1b2931, panelX + 5, windowY - 2, 24, 14);
        rect(graphics, random() > 0.72 ? 0xd79b58 : 0x66868a, panelX + 8, windowY, 18, 9, random() > 0.72 ? 0.78 : 0.48);
        rect(graphics, 0xa8c0ad, panelX + 9, windowY + 1, 3, 6, 0.32);
      }
    }
  }
  for (let vent = 0; vent < Math.max(1, Math.floor(width / 110)); vent += 1) {
    const ventX = x + 19 + vent * 103;
    rect(graphics, 0x1d2c35, ventX, top - 16, 37, 16);
    for (let slat = 0; slat < 5; slat += 1) rect(graphics, 0x69747a, ventX + 4 + slat * 7, top - 13, 3, 12);
  }
  rect(graphics, 0x172832, x + width - 67, baseY - 58, 42, 58);
  rect(graphics, 0x56636a, x + width - 63, baseY - 54, 34, 54);
  for (let stripe = 0; stripe < 5; stripe += 1) {
    polygon(graphics, stripe % 2 ? 0x2d3435 : 0xc49746, [
      [x + width - 67 + stripe * 9, baseY - 12],
      [x + width - 61 + stripe * 9, baseY - 12],
      [x + width - 49 + stripe * 9, baseY],
      [x + width - 55 + stripe * 9, baseY],
    ]);
  }
}

function drawTank(graphics, x, baseY, width, height, color = 0x53636a) {
  const top = baseY - height;
  rect(graphics, 0x1d3039, x - 4, top + 8, width + 8, height - 8);
  rect(graphics, color, x, top + 7, width, height - 7);
  pixelOval(graphics, 0x758188, x + width / 2, top + 9, width / 2, 13, 4);
  pixelOval(graphics, 0x9aa19c, x + width / 2 - 5, top + 6, width / 2 - 9, 7, 3, 0.65);
  rect(graphics, 0x354852, x + width - 18, top + 12, 18, height - 12);
  for (let y = top + 34; y < baseY - 8; y += 36) {
    rect(graphics, 0x263b45, x - 3, y, width + 6, 5);
    rect(graphics, 0x7d898b, x, y, width, 2);
  }
  rect(graphics, 0x253943, x + 14, baseY - 4, 10, 15);
  rect(graphics, 0x253943, x + width - 24, baseY - 4, 10, 15);
  line(graphics, 0x253741, x + width - 10, top + 27, x + width - 10, baseY - 9, 3);
  line(graphics, 0x89908a, x + width - 21, top + 27, x + width - 21, baseY - 9, 3);
  for (let y = top + 31; y < baseY - 10; y += 12) line(graphics, 0x7d8886, x + width - 21, y, x + width - 10, y, 2);
  rect(graphics, 0xd0a34f, x + 13, top + 28, 28, 17);
  border(graphics, 0x343e3d, x + 13, top + 28, 28, 17, 2);
  line(graphics, 0x45443a, x + 19, top + 40, x + 26, top + 32, 2);
  line(graphics, 0x45443a, x + 26, top + 32, x + 34, top + 40, 2);
}

function createFactoryTextures(scene) {
  paintTexture(scene, 'claudia.env.factory.sky', GAME_WIDTH, GAME_HEIGHT, (g) => {
    const bands = [0x152536, 0x192a3b, 0x203142, 0x293a48, 0x34434f, 0x404c56, 0x4b555c, 0x575d61, 0x646467, 0x716a68, 0x82716a, 0x93796d];
    for (let index = 0; index < bands.length; index += 1) {
      rect(g, bands[index], 0, index * 36, GAME_WIDTH, 36);
    }
    rect(g, 0x9b7e6e, 0, 432, GAME_WIDTH, GAME_HEIGHT - 432);
    pixelOval(g, 0xd99a68, 746, 189, 81, 55, 8, 0.09);
    pixelOval(g, 0xe3ad77, 746, 189, 47, 36, 6, 0.13);
    const random = randomSource(775);
    for (let index = 0; index < 105; index += 1) {
      rect(g, random() > 0.5 ? 0xa89b83 : 0x101f2d, random() * GAME_WIDTH, random() * 365, 3 + random() * 7, 2, 0.08 + random() * 0.08);
    }
    rect(g, 0xd8a074, 0, 354, GAME_WIDTH, 3, 0.1);
  });

  paintTexture(scene, 'claudia.env.factory.smog-far', 1536, 160, (g) => {
    for (const [x, y, scale] of [[160, 75, 1.2], [490, 43, 0.8], [800, 97, 1.4], [1170, 58, 1], [1470, 110, 0.75]]) {
      pixelOval(g, 0x1a2b39, x, y, 105 * scale, 24 * scale, 8, 0.24);
      pixelOval(g, 0x52606a, x - 24 * scale, y - 13 * scale, 62 * scale, 27 * scale, 7, 0.13);
      rect(g, 0x82908f, x - 59 * scale, y + 7 * scale, 109 * scale, 4, 0.07);
    }
  });

  paintTexture(scene, 'claudia.env.factory.smog-near', 2048, 180, (g) => {
    for (const [x, y, scale] of [[250, 93, 1.1], [880, 61, 0.82], [1410, 115, 1.25], [1920, 53, 0.75]]) {
      pixelOval(g, 0x293944, x, y, 128 * scale, 28 * scale, 8, 0.27);
      pixelOval(g, 0x77807d, x + 24 * scale, y - 11 * scale, 68 * scale, 23 * scale, 6, 0.1);
      rect(g, 0x172a36, x - 94 * scale, y + 17 * scale, 180 * scale, 7 * scale, 0.14);
    }
  });

  paintTexture(scene, 'claudia.env.factory.far-skyline', 1536, 260, (g, width) => {
    const random = randomSource(9921);
    let x = 0;
    let building = 0;
    while (x < width) {
      const buildingWidth = 72 + Math.floor(random() * 90);
      const height = 65 + Math.floor(random() * 135);
      const top = 260 - height;
      rect(g, building % 2 ? 0x263844 : 0x2b3c47, x, top, buildingWidth, height);
      rect(g, 0x1c303c, x + buildingWidth - 13, top, 13, height);
      rect(g, 0x536068, x + 5, top + 4, buildingWidth - 19, 3, 0.35);
      if (building % 3 === 0) {
        rect(g, 0x20333f, x + 17, top - 36, 17, 36);
        rect(g, 0x59646a, x + 15, top - 39, 21, 5);
        line(g, 0x3b4b54, x + buildingWidth - 25, top, x + buildingWidth - 25, top - 38, 3);
        line(g, 0x3b4b54, x + buildingWidth - 37, top - 27, x + buildingWidth - 13, top - 27, 2);
      }
      for (let windowY = top + 20; windowY < 245; windowY += 24) {
        for (let windowX = x + 11; windowX < x + buildingWidth - 17; windowX += 22) {
          if (random() > 0.72) rect(g, random() > 0.45 ? 0xb38354 : 0x587477, windowX, windowY, 5, 7, 0.45);
        }
      }
      x += buildingWidth + 9;
      building += 1;
    }
    // A distant lattice crane breaks up the rectangular roofline.
    line(g, 0x243641, 1090, 82, 1090, 242, 5);
    line(g, 0x243641, 1062, 94, 1308, 94, 5);
    line(g, 0x243641, 1090, 82, 1160, 94, 4);
    for (let brace = 0; brace < 8; brace += 1) {
      line(g, 0x3b4950, 1070 + brace * 29, 94, 1090 + brace * 29, 105, 2);
    }
    line(g, 0x273943, 1275, 95, 1275, 161, 2);
    rect(g, 0x273943, 1268, 158, 14, 7);
  });

  paintTexture(scene, 'claudia.env.factory.skyline', 2048, 300, (g) => {
    drawFactoryBuilding(g, 10, 300, 275, 150, 13);
    drawFactoryBuilding(g, 340, 300, 225, 215, 22);
    drawFactoryBuilding(g, 642, 300, 314, 139, 35);
    drawFactoryBuilding(g, 1035, 300, 245, 192, 48);
    drawFactoryBuilding(g, 1360, 300, 340, 159, 59);
    drawFactoryBuilding(g, 1790, 300, 235, 229, 66);
    drawTank(g, 250, 300, 78, 107, 0x485a61);
    drawTank(g, 1268, 300, 78, 126, 0x4d5e63);
    // Elevated ducts and their supports join the plant into one silhouette.
    rect(g, 0x1a2c35, 530, 123, 144, 22);
    rect(g, 0x66747a, 530, 127, 144, 13);
    rect(g, 0x9a9c8f, 532, 128, 140, 3, 0.55);
    for (const x of [548, 628]) {
      rect(g, 0x253943, x, 143, 8, 103);
      polygon(g, 0x253943, [[x, 197], [x - 18, 222], [x - 12, 225], [x + 8, 201]]);
    }
    rect(g, 0x1b2e38, 1659, 108, 150, 25);
    rect(g, 0x53656d, 1659, 113, 150, 14);
    for (const x of [1672, 1720, 1768]) border(g, 0x2a3d46, x, 110, 10, 21, 3);
    for (const [x, height] of [[83, 82], [881, 98], [1515, 91]]) {
      rect(g, 0x1d3039, x, 300 - height - 153, 30, 153);
      rect(g, 0x526169, x + 5, 300 - height - 149, 19, 149);
      rect(g, 0x8c684f, x + 5, 300 - height - 104, 19, 20);
      rect(g, 0x172a34, x - 4, 300 - height - 158, 38, 9);
    }
  });

  paintTexture(scene, 'claudia.env.factory.pipes', 1536, 190, (g, width) => {
    // Rear tanks and machines.
    drawTank(g, 55, 190, 142, 152, 0x52646a);
    drawTank(g, 735, 190, 164, 134, 0x495e65);
    drawTank(g, 1255, 190, 130, 161, 0x526067);
    for (const x of [270, 1020]) {
      rect(g, 0x20343e, x, 80, 174, 110);
      rect(g, 0x465b62, x + 6, 86, 162, 104);
      rect(g, 0x64747a, x + 12, 93, 150, 9);
      for (let slat = 0; slat < 8; slat += 1) rect(g, 0x283e48, x + 17 + slat * 18, 117, 9, 45);
      rect(g, 0xd1a04d, x + 18, 169, 47, 8);
      for (let stripe = 0; stripe < 5; stripe += 1) polygon(g, 0x343b38, [[x + 18 + stripe * 10, 169], [x + 24 + stripe * 10, 169], [x + 18 + stripe * 10, 177], [x + 12 + stripe * 10, 177]]);
    }

    // Continuous horizontal runs tile cleanly at both edges.
    rect(g, 0x182c36, 0, 46, width, 31);
    rect(g, 0x526a73, 0, 51, width, 20);
    rect(g, 0x91a09e, 0, 53, width, 5);
    rect(g, 0x344c57, 0, 65, width, 6);
    for (let x = 40; x < width; x += 256) {
      rect(g, 0x1c313b, x, 43, 17, 37);
      rect(g, 0x71838a, x + 4, 47, 9, 29);
      for (const y of [49, 71]) {
        rect(g, 0xb0afa0, x + 6, y, 3, 3);
        rect(g, 0xb0afa0, x + 11, y, 3, 3);
      }
    }
    rect(g, 0x1a2d36, 0, 104, width, 21);
    rect(g, 0x3f5660, 0, 108, width, 12);
    rect(g, 0x71838a, 0, 109, width, 3);

    for (const x of [388, 1122]) {
      rect(g, 0x1a2e38, x, 16, 31, 174);
      rect(g, 0x60747b, x + 5, 17, 20, 173);
      rect(g, 0x96a19b, x + 7, 18, 4, 169, 0.7);
      rect(g, 0x263c46, x - 5, 26, 41, 10);
      rect(g, 0x263c46, x - 5, 88, 41, 10);
      pixelOval(g, 0x26363b, x + 15, 72, 28, 28, 4);
      pixelOval(g, 0xa66c46, x + 15, 72, 23, 23, 4);
      pixelOval(g, 0x354b52, x + 15, 72, 14, 14, 4);
      line(g, 0xc18a53, x - 4, 72, x + 34, 72, 4);
      line(g, 0xc18a53, x + 15, 53, x + 15, 91, 4);
      pixelOval(g, 0xb38a59, x + 15, 72, 5, 5, 2);
    }

    // Grated catwalk and diagonal braces.
    rect(g, 0x1c3039, 0, 139, width, 9);
    rect(g, 0x718087, 0, 139, width, 3);
    for (let x = 0; x < width; x += 20) rect(g, 0x334b55, x, 143, 11, 3);
    for (let x = 15; x < width; x += 192) {
      rect(g, 0x223842, x, 148, 8, 42);
      line(g, 0x2b424c, x + 4, 151, x + 42, 187, 4);
    }
  });

  paintTexture(scene, 'claudia.env.factory.ground', 512, GAME_HEIGHT - GROUND_Y, (g, width, height) => {
    rect(g, 0x152a33, 0, 0, width, 6);
    rect(g, 0x65747a, 0, 5, width, 10);
    rect(g, 0x9a9f96, 0, 6, width, 3);
    rect(g, 0x2c4149, 0, 15, width, 26);
    rect(g, 0x243840, 0, 41, width, height - 41);
    rect(g, 0x1c3038, 0, 67, width, 5);
    for (let x = 0; x < width; x += 64) {
      border(g, 0x182e37, x + 2, 17, 60, 22, 2);
      rect(g, 0x43565d, x + 7, 21, 50, 3, 0.65);
      for (const rivetX of [x + 7, x + 55]) {
        rect(g, 0x8e9995, rivetX, 20, 3, 3);
        rect(g, 0x61747a, rivetX, 34, 3, 3);
      }
    }
    for (let x = 0; x < width; x += 32) {
      polygon(g, x % 64 === 0 ? 0xc49745 : 0x283638, [[x, 8], [x + 16, 8], [x + 8, 15], [x - 8, 15]]);
    }
    const random = randomSource(5150);
    for (let index = 0; index < 85; index += 1) {
      rect(g, random() > 0.5 ? 0x526169 : 0x122832, random() * width, 44 + random() * (height - 46), 3 + random() * 10, 2 + random() * 3, 0.55);
    }
    for (const x of [92, 348]) {
      rect(g, 0x122730, x, 48, 74, 25);
      for (let slat = 0; slat < 7; slat += 1) rect(g, 0x4d6067, x + 6 + slat * 10, 51, 4, 19);
    }
  });

  paintTexture(scene, 'claudia.env.factory.stack', 112, 280, (g) => {
    polygon(g, 0x172b35, [[20, 280], [95, 280], [78, 22], [39, 22]]);
    polygon(g, 0x59656a, [[27, 276], [87, 276], [72, 27], [43, 27]]);
    polygon(g, 0x788079, [[32, 275], [52, 275], [53, 28], [44, 28]]);
    polygon(g, 0x3a4d56, [[67, 275], [87, 275], [72, 27], [62, 27]]);
    for (let y = 56; y < 267; y += 34) {
      const inset = (y - 22) * 0.065;
      rect(g, 0x263b45, 37 - inset * 0.35, y, 42 + inset * 0.7, 6);
      rect(g, 0x8b8d82, 39 - inset * 0.35, y, 36 + inset * 0.65, 2);
    }
    rect(g, 0x9a7256, 40, 56, 36, 24);
    rect(g, 0xb6a183, 42, 58, 15, 20, 0.55);
    rect(g, 0x253942, 34, 16, 49, 15);
    rect(g, 0x7d8580, 36, 13, 45, 12);
    rect(g, 0x172a33, 40, 13, 37, 7);
    rect(g, 0xa0a398, 38, 24, 41, 4);
    // Ladder, stand-offs, and rivets.
    line(g, 0x263b43, 71, 47, 82, 259, 3);
    line(g, 0x8c938b, 63, 47, 73, 259, 3);
    for (let y = 55; y < 250; y += 14) {
      const offset = (y - 47) * 0.052;
      line(g, 0x9a9a88, 64 + offset, y, 73 + offset, y, 2);
    }
    for (let y = 94; y < 254; y += 32) {
      rect(g, 0xb1aa91, 42, y, 3, 3);
      rect(g, 0x263c45, 58, y + 14, 3, 3);
    }
    rect(g, 0x1b303a, 15, 273, 85, 7);
  });

  for (const variant of ['a', 'b']) {
    paintTexture(scene, `claudia.env.factory.smoke-${variant}`, 56, 56, (g) => {
      const offset = variant === 'a' ? 0 : 5;
      pixelOval(g, 0x283b46, 27, 31, 25, 20, 5, 0.34);
      pixelOval(g, 0x657079, 19 + offset, 26, 17, 17, 4, 0.46);
      pixelOval(g, 0x7e8586, 36 - offset, 24, 17, 19, 4, 0.42);
      pixelOval(g, 0x9a9b91, 27, 17, 15, 15, 4, 0.32);
      rect(g, 0xb0aa98, 18 + offset, 13, 12, 5, 0.18);
      rect(g, 0x263a45, 13, 39, 30, 5, 0.18);
    });
  }

  paintTexture(scene, 'claudia.env.factory.steam', 40, 40, (g) => {
    pixelOval(g, 0xb6c4bd, 20, 23, 18, 14, 4, 0.5);
    pixelOval(g, 0xe0dfc9, 15, 16, 12, 12, 3, 0.58);
    pixelOval(g, 0x8fa7a4, 27, 15, 11, 12, 3, 0.4);
    rect(g, 0xf1e8ce, 11, 10, 8, 4, 0.45);
  });

  paintTexture(scene, 'claudia.env.factory.vent', 120, 130, (g) => {
    rect(g, 0x172d37, 14, 124, 100, 6);
    rect(g, 0x203640, 27, 52, 38, 76);
    rect(g, 0x5b7078, 33, 53, 26, 75);
    rect(g, 0x94a09a, 36, 55, 5, 69, 0.7);
    rect(g, 0x1c313b, 27, 45, 86, 31);
    rect(g, 0x61767d, 33, 50, 80, 20);
    rect(g, 0x9ba69e, 35, 52, 75, 5);
    rect(g, 0x263c45, 102, 43, 13, 34);
    rect(g, 0x7e8e8e, 105, 48, 7, 23);
    for (const y of [83, 111]) {
      rect(g, 0x203640, 24, y, 44, 8);
      rect(g, 0x7b8a8b, 29, y + 2, 34, 3);
    }
    pixelOval(g, 0x27383d, 45, 98, 24, 24, 4);
    pixelOval(g, 0xa87445, 45, 98, 19, 19, 4);
    pixelOval(g, 0x334c54, 45, 98, 11, 11, 4);
    line(g, 0xc18d52, 29, 98, 61, 98, 3);
    line(g, 0xc18d52, 45, 82, 45, 114, 3);
    rect(g, 0xd0a04e, 69, 91, 29, 23);
    border(g, 0x283a3c, 69, 91, 29, 23, 2);
    polygon(g, 0x3c4038, [[80, 95], [88, 95], [84, 102], [90, 102], [78, 111], [81, 104], [76, 104]]);
  });

  paintTexture(scene, 'claudia.env.factory.warning-pole', 44, 110, (g) => {
    rect(g, 0x142a33, 6, 103, 34, 7);
    rect(g, 0x253c45, 17, 19, 12, 88);
    rect(g, 0x687b80, 20, 20, 6, 85);
    rect(g, 0x9ba29a, 21, 23, 2, 75, 0.65);
    rect(g, 0x1c313a, 9, 9, 28, 19);
    rect(g, 0x596c71, 13, 12, 20, 13);
    rect(g, 0xc39948, 0, 48, 38, 31);
    border(g, 0x26383a, 0, 48, 38, 31, 3);
    polygon(g, 0x343a36, [[19, 53], [30, 72], [8, 72]]);
    rect(g, 0xd7b15a, 18, 59, 4, 8);
    rect(g, 0xd7b15a, 18, 69, 4, 3);
    for (const y of [88, 98]) rect(g, 0x344b53, 12, y, 22, 4);
  });

  paintTexture(scene, 'claudia.env.factory.beacon', 24, 24, (g) => {
    rect(g, 0x172a32, 3, 17, 18, 7);
    rect(g, 0x6b5542, 5, 15, 14, 5);
    pixelOval(g, 0x6e342d, 12, 10, 9, 10, 2);
    pixelOval(g, 0xe0643e, 12, 9, 7, 8, 2);
    rect(g, 0xffc064, 8, 4, 5, 5);
    rect(g, 0xffe0a0, 9, 4, 3, 2);
  });

  paintTexture(scene, 'claudia.env.factory.beacon-glow', 64, 64, (g) => {
    pixelOval(g, 0xff7b3e, 32, 32, 30, 30, 5, 0.07);
    pixelOval(g, 0xff8b43, 32, 32, 22, 22, 4, 0.12);
    pixelOval(g, 0xffb454, 32, 32, 14, 14, 3, 0.18);
  });

  paintTexture(scene, 'claudia.env.factory.weeds', 62, 42, (g) => {
    for (const [x, height, lean] of [[7, 25, -6], [18, 36, 4], [30, 24, -2], [42, 33, 7], [53, 20, 3]]) {
      line(g, 0x596344, x, 40, x + lean, 40 - height, 3);
      rect(g, 0x7d8050, x + lean - 3, 37 - height, 7, 4);
      line(g, 0x3e5541, x, 31, x - 6, 24, 2);
    }
    rect(g, 0x1d3338, 2, 38, 58, 4, 0.65);
  });

  paintTexture(scene, 'claudia.env.factory.scrap', 88, 44, (g) => {
    rect(g, 0x172d35, 4, 38, 80, 6, 0.55);
    polygon(g, 0x293f47, [[8, 35], [24, 14], [52, 18], [69, 37]]);
    polygon(g, 0x5b696a, [[13, 33], [27, 18], [48, 21], [61, 34]]);
    rect(g, 0x879087, 28, 20, 18, 4, 0.65);
    rect(g, 0x253b43, 53, 10, 27, 13);
    rect(g, 0x718081, 56, 12, 21, 7);
    for (const [x, y] of [[19, 29], [42, 26], [62, 33]]) rect(g, 0xb0a78d, x, y, 4, 4);
    line(g, 0x8b6648, 9, 38, 79, 22, 3, 0.65);
  });
}

function createBullringTextures(scene) {
  // Scale the supplied panorama so its sand meets the physical arena floor.
  if (!scene.textures.exists('claudia.env.bullring.panorama')) {
    const source = scene.textures.get('bullring-background').getSourceImage();
    const scale = 450 / 550;
    const width = Math.round(source.width * scale);
    const height = Math.round(source.height * scale);
    const texture = scene.textures.createCanvas('claudia.env.bullring.panorama', width, height);
    texture.getContext().drawImage(source, 0, 0, width, height);
    texture.refresh();
  }

  for (let frame = 0; frame < 2; frame += 1) {
    paintTexture(scene, `claudia.env.bullring.stands-${frame}`, 960, 90, (g) => {
      // Transparent overlay keeps the supplied stone terraces visible.
      for (let row = 0; row < 2; row += 1) {
        const y = row * 34;
        for (let col = 0; col < 30; col += 1) {
          const x = col * 33 + (row % 2) * 15;
          const shirt = [0x4086a2, 0xe9ad42, 0xb54640, 0xf2e5c7, 0x618963][(col + row * 2) % 5];
          rect(g, 0x754638, x + 4, y + 3, 15, 16);
          rect(g, 0xe6b58a, x + 5, y + 5, 13, 13);
          rect(g, 0x493730, x + 4, y + 2, 15, 5);
          rect(g, shirt, x + 2, y + 19, 19, 15);
          const handsTogether = (col + row + frame) % 2 === 0;
          rect(g, 0xe6b58a, x + (handsTogether ? 8 : -2), y + (handsTogether ? 21 : 16), 5, 5);
          rect(g, 0xe6b58a, x + (handsTogether ? 13 : 22), y + (handsTogether ? 21 : 16), 5, 5);
        }
      }
      // A small brass band in a balcony: trumpets, tuba and a drum.
      rect(g, 0x743b32, 348, 51, 264, 36);
      rect(g, 0xefc380, 352, 51, 256, 4);
      for (let musician = 0; musician < 5; musician += 1) {
        const x = 370 + musician * 48;
        rect(g, 0x263b5c, x, 58, 20, 27);
        rect(g, 0xe7b48b, x + 3, 48, 14, 13);
        rect(g, 0x243451, x + 1, 43, 18, 7);
        rect(g, 0xffd166, x + 3, 45, 14, 2);
        if (musician === 2) {
          pixelOval(g, 0xffd166, x + 19, 75, 13, 12, 2);
          pixelOval(g, 0x9e6936, x + 19, 75, 7, 7, 2);
        } else if (musician === 4) {
          rect(g, 0xf8e8c7, x + 13, 69, 22, 17);
          rect(g, 0xc9473c, x + 13, 75, 22, 5);
        } else {
          rect(g, 0xffd166, x + 13, 64 + frame, 24, 5);
          rect(g, 0xffd166, x + 33, 60 + frame, 5, 13);
        }
      }
      for (const x of [170, 720]) {
        rect(g, 0xb82332, x, 42, 36, 23);
        rect(g, 0xf3c447, x, 48, 36, 11);
      }
    });
  }
}

function ensureTextures(scene, theme) {
  let initialized = TEXTURE_SETS.get(scene.textures);
  if (initialized?.has(theme)) return;
  if (theme === 'countryside') createCountrysideTextures(scene);
  else if (theme === 'factory') createFactoryTextures(scene);
  else if (theme === 'bullring') createBullringTextures(scene);
  if (!initialized) {
    initialized = new Set();
    TEXTURE_SETS.set(scene.textures, initialized);
  }
  initialized.add(theme);
}

function fixedImage(scene, state, key, x, y, depth) {
  const image = scene.add.image(x, y, key).setOrigin(0).setScrollFactor(0).setDepth(depth);
  state.objects.push(image);
  return image;
}

function tiledLayer(scene, state, key, y, height, parallax, depth, drift = 0) {
  const tile = scene.add.tileSprite(0, y, GAME_WIDTH, height, key)
    .setOrigin(0)
    .setScrollFactor(0)
    .setDepth(depth);
  state.objects.push(tile);
  state.layers.push({ tile, parallax, drift });
  return tile;
}

function worldImage(scene, state, key, x, y, depth, scale = 1) {
  const image = scene.add.image(Math.round(x), y, key)
    .setOrigin(0.5, 1)
    .setScale(scale)
    .setDepth(depth);
  state.objects.push(image);
  return image;
}

function buildCountryside(scene, state, worldWidth) {
  const random = randomSource(202603 + Math.floor(worldWidth));
  fixedImage(scene, state, 'claudia.env.country.sky', 0, 0, DEPTH.backdrop - 20);
  tiledLayer(scene, state, 'claudia.env.country.clouds-far', 25, 150, 0.035, DEPTH.backdrop - 15, 0.0025);
  tiledLayer(scene, state, 'claudia.env.country.clouds-near', 78, 170, 0.075, DEPTH.backdrop - 12, 0.005);
  tiledLayer(scene, state, 'claudia.env.country.hills-far', 174, 240, 0.12, DEPTH.backdrop - 8);
  tiledLayer(scene, state, 'claudia.env.country.hills-near', 225, 220, 0.24, DEPTH.backdrop - 3);
  tiledLayer(scene, state, 'claudia.env.country.village', 225, 220, 0.43, DEPTH.backdrop + 20);
  tiledLayer(scene, state, 'claudia.env.country.trees', 265, 180, 0.66, DEPTH.scenery - 15);
  tiledLayer(scene, state, 'claudia.env.country.fences', 335, 110, 0.88, DEPTH.scenery);
  tiledLayer(scene, state, 'claudia.env.country.ground', GROUND_Y, GAME_HEIGHT - GROUND_Y, 1, DEPTH.decoration - 7);

  const turbineCount = Math.ceil(worldWidth / 1250) + 1;
  for (let index = 0; index < turbineCount; index += 1) {
    const worldX = 390 + index * 1270 + random() * 240;
    const scale = 0.72 + random() * 0.17;
    const baseY = 369 + Math.round(random() * 10);
    const tower = scene.add.image(worldX, baseY, 'claudia.env.country.turbine-tower')
      .setOrigin(0.5, 1)
      .setScale(scale)
      .setScrollFactor(0)
      .setDepth(DEPTH.backdrop - 5);
    const rotor = scene.add.image(worldX, baseY - 166 * scale, 'claudia.env.country.turbine-rotor')
      .setScale(scale)
      .setScrollFactor(0)
      .setDepth(DEPTH.backdrop - 4);
    state.objects.push(tower, rotor);
    state.turbines.push({
      tower,
      rotor,
      worldX,
      baseY,
      scale,
      parallax: 0.18,
      phase: random() * Math.PI * 2,
      speed: 0.00022 + random() * 0.00016,
    });
  }

  for (let x = 690; x < worldWidth + 300; x += 930 + random() * 420) {
    worldImage(scene, state, 'claudia.env.country.foreground-tree', x, GROUND_Y + 3, DEPTH.decoration - 3, 0.72 + random() * 0.2);
  }
  let detailIndex = 0;
  for (let x = 210; x < worldWidth + 150; x += 235 + random() * 180) {
    const key = detailIndex % 3 === 1 ? 'claudia.env.country.bush' : 'claudia.env.country.flowers';
    worldImage(scene, state, key, x, GROUND_Y + 4, DEPTH.decoration - 2, 0.72 + random() * 0.32);
    detailIndex += 1;
  }
  for (let x = 1420; x < worldWidth; x += 1750 + random() * 500) {
    worldImage(scene, state, 'claudia.env.country.hay', x, GROUND_Y + 3, DEPTH.decoration - 3, 0.78 + random() * 0.15);
  }
}

function buildFactory(scene, state, worldWidth) {
  const random = randomSource(770031 + Math.floor(worldWidth));
  fixedImage(scene, state, 'claudia.env.factory.sky', 0, 0, DEPTH.backdrop - 20);
  tiledLayer(scene, state, 'claudia.env.factory.smog-far', 52, 160, 0.025, DEPTH.backdrop - 16, 0.0018);
  tiledLayer(scene, state, 'claudia.env.factory.smog-near', 115, 180, 0.065, DEPTH.backdrop - 13, -0.003);
  tiledLayer(scene, state, 'claudia.env.factory.far-skyline', 174, 260, 0.12, DEPTH.backdrop - 8);
  tiledLayer(scene, state, 'claudia.env.factory.skyline', 145, 300, 0.29, DEPTH.backdrop + 2);
  tiledLayer(scene, state, 'claudia.env.factory.pipes', 255, 190, 0.64, DEPTH.scenery - 13);
  tiledLayer(scene, state, 'claudia.env.factory.ground', GROUND_Y, GAME_HEIGHT - GROUND_Y, 1, DEPTH.decoration - 7);

  const stackCount = Math.ceil(worldWidth / 1450) + 1;
  for (let index = 0; index < stackCount; index += 1) {
    const worldX = 520 + index * 1470 + random() * 220;
    const scale = 0.76 + random() * 0.19;
    const parallax = 0.41;
    const stack = scene.add.image(worldX, GROUND_Y, 'claudia.env.factory.stack')
      .setOrigin(0.5, 1)
      .setScale(scale)
      .setScrollFactor(0)
      .setDepth(DEPTH.backdrop + 12);
    state.objects.push(stack);
    const puffs = [];
    for (let puffIndex = 0; puffIndex < 5; puffIndex += 1) {
      const puff = scene.add.image(worldX, 180, `claudia.env.factory.smoke-${puffIndex % 2 ? 'a' : 'b'}`)
        .setScrollFactor(0)
        .setDepth(DEPTH.backdrop + 13);
      state.objects.push(puff);
      puffs.push({ image: puff, offset: puffIndex / 5, sway: random() * Math.PI * 2 });
    }
    state.stacks.push({ stack, puffs, worldX, scale, parallax, speed: 0.000055 + random() * 0.000025 });
  }

  for (let x = 930; x < worldWidth + 300; x += 1280 + random() * 350) {
    const scale = 0.78 + random() * 0.15;
    const vent = worldImage(scene, state, 'claudia.env.factory.vent', x, GROUND_Y + 2, DEPTH.scenery + 7, scale);
    const puffs = [];
    for (let puffIndex = 0; puffIndex < 4; puffIndex += 1) {
      const puff = scene.add.image(x, 330, 'claudia.env.factory.steam').setDepth(DEPTH.scenery + 8);
      state.objects.push(puff);
      puffs.push({ image: puff, offset: puffIndex / 4, sway: random() * Math.PI * 2 });
    }
    state.vents.push({ vent, puffs, scale, speed: 0.00016 + random() * 0.00006 });
  }

  for (let x = 520; x < worldWidth + 200; x += 760 + random() * 260) {
    const pole = worldImage(scene, state, 'claudia.env.factory.warning-pole', x, GROUND_Y + 2, DEPTH.decoration - 3, 0.9);
    const beaconY = GROUND_Y + 2 - 101 * 0.9;
    const glow = scene.add.image(x, beaconY, 'claudia.env.factory.beacon-glow')
      .setDepth(DEPTH.decoration - 2)
      .setAlpha(0.1);
    const beacon = scene.add.image(x, beaconY, 'claudia.env.factory.beacon')
      .setDepth(DEPTH.decoration - 1);
    state.objects.push(glow, beacon);
    state.lights.push({ pole, glow, beacon, phase: random() * Math.PI * 2, speed: 0.004 + random() * 0.002 });
  }

  let detailIndex = 0;
  for (let x = 260; x < worldWidth + 150; x += 290 + random() * 210) {
    const key = detailIndex % 3 === 1 ? 'claudia.env.factory.scrap' : 'claudia.env.factory.weeds';
    worldImage(scene, state, key, x, GROUND_Y + 4, DEPTH.decoration - 2, 0.7 + random() * 0.32);
    detailIndex += 1;
  }
}

function buildBullring(scene, state) {
  tiledLayer(scene, state, 'claudia.env.bullring.panorama', 0, GAME_HEIGHT, 0.85, DEPTH.backdrop - 20);
  const stands = tiledLayer(scene, state, 'claudia.env.bullring.stands-0', 184, 90, 0.85, DEPTH.scenery);
  state.crowd = stands;
}

function buildSquare(scene, state) {
  // The square is one screen wide, so the supplied artwork can stay fixed and
  // fill the arena without cropping or repeating the church and trees.
  fixedImage(scene, state, 'intro-church', 0, 0, DEPTH.backdrop - 20)
    .setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
  fixedImage(scene, state, 'intro-trees-overlay', 0, 0, DEPTH.backdrop - 19)
    .setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
}

function buildHome(scene, state) {
  // A warm living-room backdrop, drawn separately from the arena's floor body.
  const g = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.backdrop - 20);
  state.objects.push(g);
  g.fillStyle(0xe8d4bd).fillRect(0, 0, 960, 420);
  g.fillStyle(0xbb8a63).fillRect(0, 420, 960, 120);
  g.lineStyle(2, 0x9f7050, 0.35);
  for (let y = 435; y < 540; y += 20) g.lineBetween(0, y, 960, y);
  g.fillStyle(0x756f79).fillRoundedRect(125, 300, 300, 120, 20);
  g.fillStyle(0x948a93).fillRoundedRect(140, 278, 125, 80, 16).fillRoundedRect(270, 278, 135, 80, 16);
  g.fillStyle(0xd8aa50).fillRoundedRect(320, 330, 50, 38, 8);
  g.fillStyle(0x513b31).fillRect(20, 235, 110, 115).fillRect(510, 240, 125, 10);
  g.fillStyle(0x2b3440).fillRect(27, 242, 96, 90);
  g.fillStyle(0x626158).fillRect(535, 258, 75, 150);
  g.fillStyle(0xf2e6d4).fillRect(710, 190, 190, 190);
  g.fillStyle(0x91bbc0).fillRect(720, 200, 170, 170);
  g.lineStyle(7, 0xf2e6d4).lineBetween(805, 200, 805, 370).lineBetween(720, 285, 890, 285);
  g.fillStyle(0x6d4b37).fillRect(660, 350, 32, 70);
  g.fillStyle(0x467a4d).fillCircle(676, 325, 38).fillCircle(650, 345, 24).fillCircle(701, 345, 24);
}

/**
 * Creates a non-colliding procedural parallax environment. Call update from the
 * scene's update loop; shutdown cleans up automatically, or call destroy early.
 * @param {Phaser.Scene} scene Scene that owns the display objects and textures.
 * @param {'countryside'|'factory'|'bullring'|'square'|'home'} theme Environment palette and scenery set.
 * @param {number} worldWidth Level width used to distribute foreground details.
 * @returns {{update(time: number, delta: number): void, destroy(): void}}
 */
export function createEnvironment(scene, theme, worldWidth) {
  if (!['countryside', 'factory', 'bullring', 'square', 'home'].includes(theme)) {
    throw new Error(`Unknown environment theme: ${theme}`);
  }

  const width = Math.max(GAME_WIDTH, Number.isFinite(worldWidth) ? worldWidth : GAME_WIDTH);
  const state = {
    objects: [],
    layers: [],
    turbines: [],
    stacks: [],
    vents: [],
    lights: [],
  };
  let destroyed = false;

  ensureTextures(scene, theme);
  if (theme === 'countryside') buildCountryside(scene, state, width);
  else if (theme === 'factory') buildFactory(scene, state, width);
  else if (theme === 'bullring') buildBullring(scene, state);
  else if (theme === 'square') buildSquare(scene, state);
  else buildHome(scene, state);

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (scene.events?.off) {
      scene.events.off('shutdown', destroy);
      scene.events.off('destroy', destroy);
    }
    for (let index = state.objects.length - 1; index >= 0; index -= 1) {
      const object = state.objects[index];
      if (object?.scene) object.destroy();
    }
    state.objects.length = 0;
    state.layers.length = 0;
    state.turbines.length = 0;
    state.stacks.length = 0;
    state.vents.length = 0;
    state.lights.length = 0;
  }

  function update(time, delta) {
    if (destroyed) return;
    if (scene.sys?.isActive && !scene.sys.isActive()) return;
    const camera = scene.cameras?.main;
    if (!camera) return;

    const now = Number.isFinite(time) ? time : 0;
    const scrollX = Number.isFinite(camera.scrollX) ? camera.scrollX : 0;
    const frameDelta = Number.isFinite(delta) ? Math.max(0, Math.min(delta, 50)) : 0;

    for (const layer of state.layers) {
      if (layer.tile.scene) {
        layer.tile.tilePositionX = Math.round(scrollX * layer.parallax + now * layer.drift);
      }
    }

    if (state.crowd?.scene) {
      state.crowd.setTexture(`claudia.env.bullring.stands-${Math.floor(now / 360) % 2}`);
    }

    for (const turbine of state.turbines) {
      if (!turbine.tower.scene || !turbine.rotor.scene) continue;
      const x = Math.round(turbine.worldX - scrollX * turbine.parallax);
      turbine.tower.x = x;
      turbine.rotor.x = x;
      turbine.rotor.y = Math.round(turbine.baseY - 166 * turbine.scale);
      // The tiny delta term avoids a motionless first frame on zero-based clocks.
      turbine.rotor.rotation = turbine.phase + (now + frameDelta) * turbine.speed;
    }

    for (const source of state.stacks) {
      if (!source.stack.scene) continue;
      const x = source.worldX - scrollX * source.parallax;
      const sourceY = GROUND_Y - 263 * source.scale;
      source.stack.x = Math.round(x);
      for (const puff of source.puffs) {
        if (!puff.image.scene) continue;
        const progress = (now * source.speed + puff.offset) % 1;
        const fade = Math.sin(progress * Math.PI);
        puff.image.x = Math.round(x + progress * 48 + Math.sin(now * 0.0012 + puff.sway) * (4 + progress * 7));
        puff.image.y = Math.round(sourceY - progress * 142);
        puff.image.setScale(source.scale * (0.35 + progress * 1.35));
        puff.image.setAlpha(fade * 0.58);
        puff.image.rotation = puff.sway * 0.08 + progress * 0.35;
      }
    }

    for (const source of state.vents) {
      if (!source.vent.scene) continue;
      const sourceX = source.vent.x + 33 * source.scale;
      const sourceY = source.vent.y - 82 * source.scale;
      for (const puff of source.puffs) {
        if (!puff.image.scene) continue;
        const progress = (now * source.speed + puff.offset) % 1;
        const fade = Math.sin(progress * Math.PI);
        puff.image.x = Math.round(sourceX + progress * 24 + Math.sin(now * 0.002 + puff.sway) * 4);
        puff.image.y = Math.round(sourceY - progress * 82);
        puff.image.setScale(source.scale * (0.28 + progress * 0.9));
        puff.image.setAlpha(fade * 0.68);
        puff.image.rotation = progress * 0.45;
      }
    }

    for (const light of state.lights) {
      if (!light.beacon.scene || !light.glow.scene) continue;
      const wave = Math.max(0, Math.sin(now * light.speed + light.phase));
      const pulse = wave * wave * wave;
      light.beacon.setAlpha(0.5 + pulse * 0.5);
      light.glow.setAlpha(0.03 + pulse * 0.65);
      light.glow.setScale(0.8 + pulse * 0.42);
    }
  }

  scene.events.once('shutdown', destroy);
  scene.events.once('destroy', destroy);

  return { update, destroy };
}
