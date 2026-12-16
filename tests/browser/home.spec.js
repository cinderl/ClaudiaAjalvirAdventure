import { test, expect } from '@playwright/test';

async function start(page) {
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('home'));
  await page.waitForFunction(() => game.scene.isActive('HomeScene') && game.scene.getScene('HomeScene').boss?.body.blocked.down);
}

test('Mum dodges shots and throws damaging flip-flops', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('HomeScene');
    scene.player.invulnerableUntil = Infinity;
    const mum = scene.boss;
    mum.speed = 0;
    mum._attackTime = 0;
    const shot = scene.playerProjectiles.get(mum.x - 150, mum.body.center.y, 'player-star');
    shot.enableBody(true, mum.x - 150, mum.body.center.y, true, true);
    shot.body.setAllowGravity(false);
    shot.setVelocity(590, 0);
    shot.spawnedAt = scene.time.now;
  });
  await page.waitForFunction(() => game.scene.getScene('HomeScene').boss._dodgeTime > 0);
  const shot = await page.evaluate(() => {
    const scene = game.scene.getScene('HomeScene');
    const projectile = scene.enemyProjectiles.getChildren().find((item) => item.active && item.isFlipFlop);
    return { jumping: scene.boss.body.velocity.y < 0, projectile: projectile?.texture.key, vx: projectile?.body.velocity.x };
  });
  expect(shot.jumping).toBe(true);
  expect(shot.projectile).toBe('claudia-ajalvir-enemy-flip-flop');
  expect(shot.vx).toBeLessThan(0);
  expect(errors).toEqual([]);
});

test('a flip-flop damages Claudia and is recycled', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('HomeScene');
    scene.boss.speed = 0;
    scene.boss._attackTime = 0;
    scene.player.invulnerableUntil = 0;
  });
  await expect.poll(() => page.evaluate(() => game.scene.getScene('HomeScene').health), { timeout: 10000 }).toBeLessThan(5);
});

test('twenty projectile hits defeat Mum and unlock completion', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('HomeScene');
    scene.player.invulnerableUntil = Infinity;
    scene.boss.speed = 0;
    scene.boss._attackTime = 1e9;
    scene.boss._dodgeTime = 1e9;
    scene.player.respawn(scene.levelData.goal.x, 480);
  });
  await page.waitForTimeout(250);
  expect(await page.evaluate(() => game.scene.isActive('LevelCompleteScene'))).toBe(false);
  for (let i = 0; i < 20; i += 1) {
    await page.evaluate(() => {
      const scene = game.scene.getScene('HomeScene');
      const mum = scene.boss;
      const shot = scene.playerProjectiles.get(mum.x, mum.body.center.y, 'player-star');
      shot.enableBody(true, mum.x, mum.body.center.y, true, true);
      shot.body.setAllowGravity(false);
      shot.setVelocity(0, 0);
      shot.spawnedAt = scene.time.now;
    });
    await expect.poll(() => page.evaluate(() => game.scene.getScene('HomeScene').boss.health)).toBe(19 - i);
  }
  await page.waitForFunction(() => game.scene.isActive('LevelCompleteScene'));
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('claudia-ajalvir-save-v1')).completed)).toContain('home');
});
