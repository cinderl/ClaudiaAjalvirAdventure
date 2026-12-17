import { test, expect } from '@playwright/test';
import { continueIntro } from './intro-helpers.js';

// These integration fixtures move the player to specific level features so
// rare recovery paths can be tested without a long, fragile scripted run.
async function start(page, key = 'CountrysideScene') {
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate((sceneKey) => window.game.scene.getScene('MenuScene').startLevel(sceneKey === 'FactoryScene' ? 'factory' : 'countryside'), key);
  await continueIntro(page);
  await page.waitForFunction((sceneKey) => window.game?.scene.isActive(sceneKey), key);
  await page.waitForFunction((sceneKey) => Boolean(window.game.scene.getScene(sceneKey).player?.body), key);
}

test('player and enemies settle on the ground without losing health', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await start(page);
  await expect.poll(() => page.evaluate(() => {
    const s = game.scene.getScene('CountrysideScene');
    return Math.round(s.player.body.bottom);
  })).toBe(486);
  await expect.poll(() => page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    const enemy = scene.enemies.getChildren().find((item) => item.enemyType === 'veal');
    enemy.speed = 0;
    return Math.round(enemy.body.bottom);
  })).toBe(486);
  expect(await page.evaluate(() => game.scene.getScene('CountrysideScene').health)).toBe(5);
  expect(errors).toEqual([]);
});

test('falling into a pit costs health and returns to the checkpoint', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const s = game.scene.getScene('CountrysideScene');
    s.player.body.reset(1630, 500);
    s.player.setVelocity(0, 200);
  });
  await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').health)).toBe(4);
  await expect.poll(() => page.evaluate(() => Math.round(game.scene.getScene('CountrysideScene').player.x))).toBe(130);
});

test('checkpoint persists through reload but selecting the level starts from the beginning', async ({ page }) => {
  await start(page);
  await page.evaluate(() => game.scene.getScene('CountrysideScene').player.body.reset(1935, 486));
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('claudia-ajalvir-save-v1')).checkpoints.countryside)).toBe(1);
  await page.reload();
  await page.waitForFunction(() => game.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('countryside'));
  await continueIntro(page);
  await page.waitForFunction(() => game.scene.isActive('CountrysideScene'));
  await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').player.x)).toBeLessThan(200);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('claudia-ajalvir-save-v1')).checkpoints.countryside)).toBe(0);
});

test('toggling crouch off under a solid tunnel waits for clearance', async ({ page }) => {
  await start(page, 'FactoryScene');
  await page.waitForFunction(() => game.scene.getScene('FactoryScene').player.body.blocked.down);
  await page.keyboard.down('ArrowDown');
  await expect.poll(() => page.evaluate(() => game.scene.getScene('FactoryScene').player.crouched)).toBe(true);
  await page.evaluate(() => game.scene.getScene('FactoryScene').player.body.reset(2050, 450));
  await page.keyboard.up('ArrowDown');
  await page.keyboard.press('ArrowDown', { delay: 150 });
  await expect.poll(() => page.evaluate(() => game.scene.getScene('FactoryScene').player.crouched)).toBe(true);
  await page.evaluate(() => game.scene.getScene('FactoryScene').player.body.reset(2250, 450));
  await expect.poll(() => page.evaluate(() => game.scene.getScene('FactoryScene').player.crouched)).toBe(false);
});

test('factory boss defeat opens the goal and completion overlay', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await start(page, 'FactoryScene');
  await page.evaluate(() => {
    const s = game.scene.getScene('FactoryScene');
    s.boss.takeDamage(s.boss.health);
    s.player.body.reset(s.levelData.goal.x, 448);
  });
  await page.waitForFunction(() => game.scene.isActive('LevelCompleteScene'));
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('claudia-ajalvir-save-v1')).completed)).toContain('factory');
  expect(errors).toEqual([]);
});

test('a projectile that hits terrain is recycled without destroying terrain', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await start(page);
  await page.evaluate(() => {
    const s = game.scene.getScene('CountrysideScene');
    const shot = s.playerProjectiles.get(300, 430, 'player-star');
    shot.setActive(true).setVisible(true);
    shot.body.enable = true;
    shot.body.reset(300, 430);
    shot.body.setAllowGravity(false).setVelocity(0, 250);
    shot.spawnedAt = s.time.now;
  });
  await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').playerProjectiles.countActive(true))).toBe(0);
  expect(await page.evaluate(() => game.scene.getScene('CountrysideScene').solids.getChildren()[0].active)).toBe(true);
  expect(errors).toEqual([]);
});

test('shooting damages and defeats an enemy', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await start(page);
  await page.evaluate(() => {
    const s = game.scene.getScene('CountrysideScene');
    s.player.body.reset(760, 486);
    const enemy = s.enemies.getChildren()[0];
    enemy.speed = 0;
    enemy.body.reset(900, 440);
    enemy.setVelocity(0, 0);
  });
  await page.keyboard.down('z');
  try {
    await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').registry.get('run').score), { timeout: 12000 }).toBeGreaterThan(0);
  } finally {
    await page.keyboard.up('z');
  }
  expect(errors).toEqual([]);
});

test('game over offers an unlimited checkpoint retry with restored health', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await start(page);
  await page.evaluate(() => {
    const s = game.scene.getScene('CountrysideScene');
    s.player.body.reset(1935, 486);
  });
  await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').checkpointIndex)).toBe(1);
  await page.evaluate(() => {
    const s = game.scene.getScene('CountrysideScene');
    s.health = 1;
    s.player.invulnerableUntil = 0;
    s.player.takeDamage(1);
  });
  await page.waitForFunction(() => game.scene.isActive('GameOverScene'));
  const canvas = page.locator('canvas').first();
  const box = await canvas.boundingBox();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * (285 / 540));
  await page.waitForFunction(() => game.scene.isActive('CountrysideScene'));
  await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').health)).toBe(5);
  expect(await page.evaluate(() => game.scene.getScene('CountrysideScene').player.x)).toBeGreaterThan(1900);
  expect(errors).toEqual([]);
});

test('pause and resume requires a held direction to be pressed again', async ({ page }) => {
  await start(page);
  await page.keyboard.down('ArrowRight');
  await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').player.x)).toBeGreaterThan(140);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => game.scene.isActive('PauseScene'));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => game.scene.isActive('CountrysideScene'));
  await page.waitForTimeout(450);
  const velocity = await page.evaluate(() => game.scene.getScene('CountrysideScene').player.body.velocity.x);
  expect(Math.abs(velocity)).toBeLessThan(1);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('ArrowRight');
  await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').player.body.velocity.x)).toBeGreaterThan(30);
  await page.keyboard.up('ArrowRight');
});

test('blocked Phaser CDN shows a helpful error without a script exception', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('#loading')).toContainText('Phaser could not load');
  expect(errors).toEqual([]);
});

test('the canvas fits within a landscape phone viewport', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto('/?touch=1');
    await page.waitForFunction(() => game.scene.isActive('MenuScene'));
    const bounds = await page.locator('canvas').boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(845);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(391);
  } finally {
    await context.close();
  }
});
