import { test, expect } from '@playwright/test';

async function startPatio(page) {
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('patio'));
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
