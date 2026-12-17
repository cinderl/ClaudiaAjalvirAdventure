import { test, expect } from '@playwright/test';
import { continueIntro } from './intro-helpers.js';

async function startPatio(page) {
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('patio'));
  await continueIntro(page);
  await page.waitForFunction(() => game.scene.isActive('PatioScene') && game.scene.getScene('PatioScene').player?.body);
}

test('patio loads supplied platforms and all encounters with Dad as the only boss', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await startPatio(page);
  const result = await page.evaluate(() => {
    const scene = game.scene.getScene('PatioScene');
    return {
      level: scene.level.number,
      types: [...new Set(scene.enemies.getChildren().map((enemy) => enemy.enemyType))].sort(),
      bosses: scene.enemies.getChildren().filter((enemy) => enemy.isBoss).map((enemy) => enemy.enemyType),
      platforms: scene.solids.getChildren().filter((block) => block.platformArtwork).length,
      dadHealth: scene.boss.health,
      mumHealth: scene.enemies.getChildren().find((enemy) => enemy.enemyType === 'mum').health,
    };
  });
  expect(result).toEqual({ level: 7, types: ['dad', 'dog', 'mum', 'peacock', 'stork'], bosses: ['dad'], platforms: 12, dadHealth: 20, mumHealth: 6 });
  await expect.poll(() => page.evaluate(() => Math.round(game.scene.getScene('PatioScene').player.body.bottom))).toBe(450);
  expect(errors).toEqual([]);
});

test('patio panorama covers the full camera scroll without repeating', async ({ page }) => {
  await startPatio(page);
  const panorama = await page.evaluate(() => {
    const scene = game.scene.getScene('PatioScene');
    const image = scene.children.list.find((child) => child.texture?.key === 'patio-panorama');
    const cameraTravel = scene.levelData.width - scene.cameras.main.width;
    return {
      type: image?.type,
      scrollFactor: image?.scrollFactorX,
      displayWidth: image?.displayWidth,
      requiredWidth: scene.cameras.main.width + cameraTravel * image?.scrollFactorX,
      displayHeight: image?.displayHeight,
    };
  });
  expect(panorama.type).toBe('Image');
  expect(panorama.scrollFactor).toBe(0.35);
  expect(panorama.displayWidth).toBeGreaterThanOrEqual(panorama.requiredWidth);
  expect(panorama.displayHeight).toBe(450);
});

test('Mum and Dad keep running animations when blocked at their patrol edges', async ({ page }) => {
  await startPatio(page);

  for (const enemyType of ['mum', 'dad']) {
    await page.evaluate((type) => {
      const scene = game.scene.getScene('PatioScene');
      const enemy = scene.enemies.getChildren().find((item) => item.enemyType === type);
      const playerX = enemy.patrolRight + 120;
      scene.player.body.reset(playerX, 448);
      enemy.setPosition(enemy.patrolRight, 440);
      enemy.body.reset(enemy.patrolRight, 440);
      enemy.setVelocity(0, 0);
    }, enemyType);

    const initialFrame = await page.evaluate((type) => game.scene.getScene('PatioScene')
      .enemies.getChildren().find((item) => item.enemyType === type)._animationFrame, enemyType);
    await expect.poll(() => page.evaluate((type) => game.scene.getScene('PatioScene')
      .enemies.getChildren().find((item) => item.enemyType === type)._animationFrame, enemyType))
      .not.toBe(initialFrame);

    const state = await page.evaluate((type) => {
      const enemy = game.scene.getScene('PatioScene').enemies.getChildren()
        .find((item) => item.enemyType === type);
      return { velocityX: enemy.body.velocity.x, grounded: enemy.body.blocked.down || enemy.body.touching.down };
    }, enemyType);
    expect(state.velocityX).toBeCloseTo(0, 0);
    expect(state.grounded).toBe(true);
  }
});

test('Dad throws an interceptable mug and guards the exit', async ({ page }) => {
  await startPatio(page);
  const shot = await page.evaluate(() => {
    const scene = game.scene.getScene('PatioScene');
    const dad = scene.boss;
    scene.player.body.reset(4600, 448);
    const fired = dad._shootAtPlayer({ x: scene.player.x, y: scene.player.body.center.y });
    const projectile = scene.enemyProjectiles.getChildren().find((item) => item.active);
    return { fired, mug: projectile?.isDadThrow, texture: projectile?.texture.key };
  });
  expect(shot).toEqual({ fired: true, mug: true, texture: 'claudia-ajalvir-enemy-dad-mug' });
  await page.evaluate(() => {
    const scene = game.scene.getScene('PatioScene');
    scene.player.body.reset(scene.levelData.goal.x, 448);
  });
  await expect.poll(() => page.evaluate(() => game.scene.isActive('LevelCompleteScene'))).toBe(false);
  await page.evaluate(() => {
    const scene = game.scene.getScene('PatioScene');
    scene.boss.takeDamage(scene.boss.health);
  });
  await page.waitForFunction(() => game.scene.isActive('LevelCompleteScene'));
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('claudia-ajalvir-save-v1')).completed)).toContain('patio');
});

test('peacock projectiles do not inherit Mum flip-flop animation or size', async ({ page }) => {
  await startPatio(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('PatioScene');
    const mum = scene.enemies.getChildren().find((enemy) => enemy.enemyType === 'mum');
    const peacock = scene.enemies.getChildren().find((enemy) => enemy.enemyType === 'peacock');
    scene.player.body.reset(800, 448);
    mum.setPosition(500, 440);
    mum.body.reset(500, 440);
    mum.speed = 0;
    peacock.setPosition(700, 440);
    peacock.body.reset(700, 440);
    scene.enemies.getChildren().forEach((enemy) => { enemy._attackTime = 1e9; });
    scene.enemyProjectiles.getChildren().forEach((shot) => {
      shot.anims?.stop();
      shot.setActive(false).setVisible(false).setVelocity(0, 0);
      if (shot.body) shot.body.enable = false;
    });

    mum._shootAtPlayer({ x: 350, y: 360 });
    const flipFlop = scene.enemyProjectiles.getChildren().find((shot) => shot.active && shot.isFlipFlop);

    const playerShot = scene.playerProjectiles.get(flipFlop.x, flipFlop.y, 'player-star');
    playerShot.setActive(true).setVisible(true);
    playerShot.enableBody(true, flipFlop.x, flipFlop.y, true, true);
    playerShot.body.setAllowGravity(false);
    playerShot.body.reset(flipFlop.x, flipFlop.y);
    playerShot.setVelocity(0, 0);
    playerShot.spawnedAt = scene.time.now;

    window.flipFlopPoolTest = { flipFlop, peacock, target: { x: 800, y: scene.player.body.center.y } };
  });
  await page.waitForFunction(() => !window.flipFlopPoolTest.flipFlop.active);
  await page.evaluate(() => {
    const { peacock, target } = window.flipFlopPoolTest;
    peacock._throwEggAtPlayer(target);
    window.flipFlopPoolTest.peacockShot = peacock.scene.enemyProjectiles.getChildren()
      .find((shot) => shot.active);
  });
  await page.waitForTimeout(150);

  const shot = await page.evaluate(() => {
    const projectile = window.flipFlopPoolTest.peacockShot;
    return {
      reused: projectile === window.flipFlopPoolTest.flipFlop,
      texture: projectile.texture.key,
      displaySize: [projectile.displayWidth, projectile.displayHeight],
      bodySize: [projectile.body.width, projectile.body.height],
      playingAnimation: projectile.anims.isPlaying,
      isFlipFlop: projectile.isFlipFlop,
      isFeather: projectile.isFeather,
      isEgg: projectile.isEgg,
    };
  });
  expect(shot.reused).toBe(true);
  expect(shot.texture).toBe('claudia-ajalvir-enemy-egg');
  expect(shot.displaySize).toEqual([18, 24]);
  expect(shot.bodySize).toEqual([18, 24]);
  expect(shot.playingAnimation).toBe(false);
  expect(shot.isFlipFlop).toBe(false);
  expect(shot.isFeather).toBe(false);
  expect(shot.isEgg).toBe(true);
});
