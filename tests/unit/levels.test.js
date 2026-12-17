import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRYSIDE, FACTORY, BULLRING, SQUARE, PEACOCK, HOME, SCHOOL, PATIO } from '../../src/levels/definitions.js';
import { LEVELS, getNextLevel } from '../../src/levels/registry.js';
import { PLAYER_PHYSICS } from '../../src/core/constants.js';

test('every level has an introduction', () => {
  assert.ok(LEVELS.every((level) => typeof level.introduction === 'string' && level.introduction.trim()));
});

for (const level of [COUNTRYSIDE, FACTORY]) {
  test(`${level.id}: geometry, encounters and checkpoints are coherent`, () => {
    assert.ok(level.width > 4000);
    assert.ok(level.platforms.length > (level.id === 'countryside' ? 6 : 8));
    assert.ok(level.enemies.length >= 4);
    assert.ok(level.collectibles.length > 15);
    if (level.id !== 'countryside') {
      assert.ok(level.obstacles.length >= 1);
      assert.ok(level.movingPlatforms.length >= 1);
    }
    if (level.id === 'countryside') {
      assert.equal(level.checkpoints[0].x, level.spawn.x);
      assert.equal(level.checkpoints[0].y, level.spawn.y + 2);
    } else {
      assert.deepEqual(level.checkpoints[0], level.spawn);
    }
    level.checkpoints.forEach((point) => {
      assert.ok(point.x >= 0 && point.x < level.width);
      assert.ok(Number.isFinite(point.y));
    });
    for (const platform of [...level.ground, ...level.platforms, ...level.obstacles]) {
      assert.ok(platform.width > 0 && platform.height > 0);
      assert.ok(platform.x >= 0 && platform.x + platform.width <= level.width);
    }
    assert.ok(level.goal.x > level.checkpoints.at(-1).x);
  });

  test(`${level.id}: crouch tunnels admit a crouched body but not a standing body`, () => {
    for (const obstacle of level.obstacles) {
      const ground = level.ground.find((part) => obstacle.x >= part.x && obstacle.x + obstacle.width <= part.x + part.width);
      assert.ok(ground, 'low obstacle must be over solid ground');
      const clearance = ground.y - (obstacle.y + obstacle.height);
      assert.ok(clearance >= 62 && clearance < 106, `clearance ${clearance}`);
    }
  });

  test(`${level.id}: registered scene and metadata exist`, () => {
    assert.ok(LEVELS.some((entry) => entry.id === level.id && entry.scene));
  });
}

test('factory has a boss and conveyor belts', () => {
  assert.ok(FACTORY.enemies.some(([type]) => type === 'boss'));
  assert.ok(FACTORY.conveyors.length >= 2);
});

test('patio is a scrolling route with all five encounters and Dad guarding the exit', () => {
  assert.equal(LEVELS[6].id, 'patio');
  assert.equal(LEVELS[6].scene, 'PatioScene');
  assert.equal(getNextLevel('patio').id, 'factory');
  assert.ok(PATIO.width > 4000);
  assert.ok(PATIO.platforms.length >= 8);
  assert.deepEqual(PATIO.checkpoints[0], PATIO.spawn);
  assert.deepEqual([...new Set(PATIO.enemies.map(([type]) => type))].sort(), ['dad', 'dog', 'mum', 'peacock', 'stork']);
  assert.equal(PATIO.enemies.find(([type]) => type === 'mum')[3].isBoss, false);
  const dad = PATIO.enemies.find(([type]) => type === 'dad');
  assert.ok(dad[1] > PATIO.checkpoints.at(-1).x && dad[1] < PATIO.goal.x);
  for (const point of PATIO.checkpoints) {
    assert.ok(PATIO.ground.some((ground) => point.x > ground.x && point.x < ground.x + ground.width));
  }
  assert.ok(PATIO.checkpoints.every((point, index, points) => index === 0 || point.x > points[index - 1].x));
  for (let index = 1; index < PATIO.ground.length; index += 1) {
    const left = PATIO.ground[index - 1];
    const right = PATIO.ground[index];
    assert.ok(right.x > left.x + left.width, 'ground segments leave real gaps');
    assert.ok(PATIO.platforms.some((platform) => platform.x < right.x && platform.x + platform.width > left.x + left.width), 'a platform bridges each gap');
  }
  for (const platform of [...PATIO.ground, ...PATIO.platforms]) {
    assert.ok(platform.x >= 0 && platform.x + platform.width <= PATIO.width);
  }
});

test('countryside uses the supplied wildlife and periodic-bird enemy roster', () => {
  assert.deepEqual([...new Set(COUNTRYSIDE.enemies.map(([type]) => type))].sort(), ['hunter', 'peacock', 'seal', 'veal']);
  assert.ok(COUNTRYSIDE.enemies.some(([type]) => type === 'hunter'));
  assert.ok(COUNTRYSIDE.enemies.some(([type]) => type === 'peacock'));
  assert.equal(COUNTRYSIDE.platforms.length, 8, 'keep the elevated route sparse');
  assert.equal(COUNTRYSIDE.obstacles.length, 0, 'remove the old green-box tunnel obstacles');
  assert.equal(COUNTRYSIDE.movingPlatforms.length, 0, 'avoid cluttering the reduced route');
  assert.ok(COUNTRYSIDE.platforms.every(({ width }) => width >= 280), 'islands should provide broad landing surfaces');
  assert.ok(COUNTRYSIDE.platforms.every((platform) => COUNTRYSIDE.ground.some((ground) =>
    platform.x < ground.x + ground.width && platform.x + platform.width > ground.x)), 'each island remains reachable from solid ground');
  for (let index = 1; index < COUNTRYSIDE.ground.length; index += 1) {
    const leftEdge = COUNTRYSIDE.ground[index - 1].x + COUNTRYSIDE.ground[index - 1].width;
    const rightEdge = COUNTRYSIDE.ground[index].x;
    assert.ok(COUNTRYSIDE.platforms.some((platform) => platform.x <= leftEdge && platform.x + platform.width >= rightEdge),
      `platform bridges the pit from ${leftEdge} to ${rightEdge}`);
  }
  assert.equal(COUNTRYSIDE.ground[0].surfaceOffsetY, 36, 'floor collider follows the visible grass line');
  assert.equal(COUNTRYSIDE.checkpoints[0].x, COUNTRYSIDE.spawn.x);
  assert.equal(COUNTRYSIDE.checkpoints[0].y, COUNTRYSIDE.spawn.y + 2);
});

test('square is a 30-second, single-screen stork survival arena', () => {
  assert.ok(LEVELS.some((entry) => entry.id === SQUARE.id && entry.scene === 'SquareScene'));
  assert.equal(SQUARE.survivalDurationMs, 30000);
  assert.equal(SQUARE.width, 960);
  assert.deepEqual(SQUARE.spawn, { x: 120, y: 468 });
  assert.deepEqual(SQUARE.checkpoints, [SQUARE.spawn]);
  assert.deepEqual(SQUARE.ground.map(({ x, y, width }) => [x, y, width]), [[0, 470, SQUARE.width]]);
  assert.equal(SQUARE.platforms.length, 0);
  assert.equal(SQUARE.obstacles.length, 0);
  assert.equal(SQUARE.movingPlatforms.length, 0);
  assert.equal(SQUARE.enemies.length, 2);
  assert.ok(SQUARE.enemies.every(([type]) => type === 'stork'));
  assert.notEqual(SQUARE.enemies[0][3].facing, SQUARE.enemies[1][3].facing);
  assert.notEqual(SQUARE.enemies[0][3].speed, SQUARE.enemies[1][3].speed);
  assert.ok(SQUARE.goal.x > SQUARE.spawn.x && SQUARE.goal.x < SQUARE.width);
  assert.equal(SQUARE.goal.y + 97, SQUARE.ground[0].y);
  assert.equal(SQUARE.playerVisualOffsetY, 64);
  assert.equal(SQUARE.playerBodyInsetY, 64);
  for (const level of [COUNTRYSIDE, FACTORY, BULLRING, HOME, SCHOOL]) {
    assert.equal(level.playerBodyInsetY, undefined, `${level.id} keeps its default collider`);
  }
});

test('home is a single-screen boss arena', () => {
  assert.ok(LEVELS.some((entry) => entry.id === HOME.id && entry.scene === 'HomeScene'));
  assert.equal(HOME.width, 960);
  assert.deepEqual(HOME.checkpoints, [HOME.spawn]);
  assert.deepEqual(HOME.enemies.map(([type]) => type), ['mum']);
  assert.equal(HOME.goal.y + 97, HOME.ground[0].y);
});

test('Plaza peacock arena keeps Claudia and the peacock aligned to the floor', () => {
  assert.equal(PEACOCK.playerVisualOffsetY, 64);
  assert.equal(PEACOCK.playerBodyInsetY, 64);
  assert.equal(PEACOCK.enemies[0][1], 710);
  assert.equal(PEACOCK.enemies[0][2], PEACOCK.ground[0].y);
});

test('peacock follows the square and reuses its boss-arena scenery', () => {
  assert.equal(LEVELS[1].id, 'peacock');
  assert.equal(LEVELS[1].scene, 'PeacockScene');
  assert.equal(getNextLevel('square').id, 'peacock');
  assert.equal(getNextLevel('peacock').id, 'countryside');
  assert.equal(PEACOCK.width, SQUARE.width);
  assert.equal(PEACOCK.theme, SQUARE.theme);
  assert.deepEqual(PEACOCK.ground, SQUARE.ground);
  assert.deepEqual(PEACOCK.checkpoints, [PEACOCK.spawn]);
  assert.deepEqual(PEACOCK.enemies.map(([type]) => type), ['peacockboss']);
  assert.equal(PEACOCK.playerBodyInsetY, SQUARE.playerBodyInsetY);
  assert.equal(PEACOCK.goal.y + 97, PEACOCK.ground[0].y);
});

test('school follows the peacock and uses a teacher boss arena', () => {
  assert.equal(LEVELS[3].id, 'school');
  assert.equal(LEVELS[3].scene, 'SchoolScene');
  assert.equal(getNextLevel('countryside').id, 'school');
  assert.equal(getNextLevel('school').id, 'bullring');
  assert.equal(SCHOOL.width, HOME.width);
  assert.deepEqual(SCHOOL.checkpoints, [SCHOOL.spawn]);
  assert.deepEqual(SCHOOL.enemies.map(([type]) => type), ['teacher']);
  assert.equal(SCHOOL.goal.y + 97, SCHOOL.ground[0].y);
});

test('bullring has reachable barriers and space between bull encounters', () => {
  assert.ok(LEVELS.some((entry) => entry.id === BULLRING.id && entry.scene === 'BullringScene'));
  assert.deepEqual(BULLRING.checkpoints[0], BULLRING.spawn);
  assert.deepEqual(BULLRING.ground.map(({ x, width }) => [x, width]), [[0, BULLRING.width]]);
  assert.equal(BULLRING.platforms.length, 0);
  assert.ok(BULLRING.obstacles.length >= 3);
  assert.ok(BULLRING.enemies.length >= 8);
  const normalJumpPeak = PLAYER_PHYSICS.jumpVelocity ** 2 / (2 * PLAYER_PHYSICS.gravity);
  assert.ok(normalJumpPeak > 52 + 50, 'bull body has at least 50px of theoretical jump clearance');
  for (const barrier of BULLRING.obstacles) {
    assert.equal(barrier.kind, 'barrier');
    assert.ok(barrier.width >= PLAYER_PHYSICS.standingWidth * 2);
    assert.ok(barrier.height < normalJumpPeak - 30);
    assert.equal(barrier.y + barrier.height, 450);
  }
  const spawns = BULLRING.enemies.map(([type, x]) => {
    assert.equal(type, 'bull');
    return x;
  });
  for (let index = 1; index < spawns.length; index += 1) assert.ok(spawns[index] - spawns[index - 1] >= 250);
  for (const checkpoint of BULLRING.checkpoints) {
    assert.ok(spawns.every((x) => Math.abs(checkpoint.x - x) >= 300));
  }
});
