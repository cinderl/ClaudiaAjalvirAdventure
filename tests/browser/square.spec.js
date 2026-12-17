import { test, expect } from '@playwright/test';
import { continueIntro } from './intro-helpers.js';

async function start(page) {
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('square'));
  await continueIntro(page);
  await page.waitForFunction(() => game.scene.isActive('SquareScene') && game.scene.getScene('SquareScene').player.body.blocked.down);
}

test('the square uses both supplied images over a solid paving floor', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await start(page);
  const state = await page.evaluate(() => {
    const scene = game.scene.getScene('SquareScene');
    const church = scene.children.list.find((item) => item.texture?.key === 'intro-church');
    const trees = scene.children.list.find((item) => item.texture?.key === 'intro-trees-overlay');
    const ground = scene.solids.getChildren()[0];
    return {
      church: church && { width: church.displayWidth, height: church.displayHeight, depth: church.depth },
      trees: trees && { width: trees.displayWidth, height: trees.displayHeight, depth: trees.depth },
      groundAlpha: ground.alpha,
      groundEnabled: ground.body.enable,
      floor: Math.round(scene.player.body.bottom),
      visualBottom: scene.player.visual.y,
    };
  });
  expect(state.church).toEqual({ width: 960, height: 540, depth: -120 });
  expect(state.trees).toEqual({ width: 960, height: 540, depth: -119 });
  expect(state.groundAlpha).toBe(0);
  expect(state.groundEnabled).toBe(true);
  expect(state.floor).toBe(470);
  expect(state.visualBottom).toBe(534);
  expect(errors).toEqual([]);
});

test('the hidden exit cannot complete the level before the survival timer opens it', async ({ page }) => {
  await start(page);
  const locked = await page.evaluate(() => {
    const scene = game.scene.getScene('SquareScene');
    scene.player.respawn(scene.levelData.goal.x, 470);
    return {
      unlocked: scene.goalUnlocked,
      visible: scene.goalImage.visible,
      enabled: scene.goal.body.enable,
      duration: scene.levelData.survivalDurationMs,
      remaining: scene.survivalRemainingMs,
    };
  });
  expect(locked.unlocked).toBe(false);
  expect(locked.visible).toBe(false);
  expect(locked.enabled).toBe(false);
  expect(locked.duration).toBe(30000);
  expect(locked.remaining).toBeGreaterThan(25000);
  await page.waitForTimeout(250);
  expect(await page.evaluate(() => game.scene.isActive('SquareScene'))).toBe(true);
  expect(await page.evaluate(() => game.scene.isActive('LevelCompleteScene'))).toBe(false);

  await page.evaluate(() => {
    const scene = game.scene.getScene('SquareScene');
    scene.survivalRemainingMs = 100;
  });
  await page.waitForFunction(() => game.scene.getScene('SquareScene').goalUnlocked);
  expect(await page.evaluate(() => {
    const scene = game.scene.getScene('SquareScene');
    return scene.goalImage.visible && scene.goalLabel.visible && scene.goal.body.enable;
  })).toBe(true);
  await page.waitForFunction(() => game.scene.isActive('LevelCompleteScene'));
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('claudia-ajalvir-save-v1')).completed)).toContain('square');
});

test('two storks fly in opposite directions at different speeds and flap without gravity', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('SquareScene');
    scene.enemies.getChildren().forEach((stork) => { stork._attackTime = 100000; });
    scene.player.invulnerableUntil = Infinity;
    scene.player.respawn(480, 470);
  });
  await expect.poll(() => page.evaluate(() => game.scene.getScene('SquareScene').enemies.getChildren()[0].body.velocity.x)).toBeLessThan(0);
  await expect.poll(() => page.evaluate(() => game.scene.getScene('SquareScene').enemies.getChildren()[1].body.velocity.x)).toBeGreaterThan(0);
  const firstFrame = await page.evaluate(() => game.scene.getScene('SquareScene').enemies.getChildren()[0].texture.key);
  await page.waitForFunction((key) => game.scene.getScene('SquareScene').enemies.getChildren()[0].texture.key !== key, firstFrame);
  expect(await page.evaluate(() => {
    const scene = game.scene.getScene('SquareScene');
    const storks = scene.enemies.getChildren();
    return storks.map((stork) => ({
      allowGravity: stork.body.allowGravity,
      immuneToShots: stork.immuneToShots,
      frames: stork._textureKeys.length,
      speed: Math.abs(stork.body.velocity.x),
      sheetLoaded: scene.textures.exists('stork-flying-sheet'),
      frameTexturesLoaded: stork._textureKeys.every((key) => scene.textures.exists(key)),
    }));
  })).toEqual([
    { allowGravity: false, immuneToShots: true, frames: 8, speed: 72, sheetLoaded: true, frameTexturesLoaded: true },
    { allowGravity: false, immuneToShots: true, frames: 8, speed: 94, sheetLoaded: true, frameTexturesLoaded: true },
  ]);
});

test('storks launch visible aimed eggs into the shared recyclable projectile pool', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('SquareScene');
    const stork = scene.enemies.getChildren()[0];
    scene.enemies.getChildren().slice(1).forEach((enemy) => enemy.disableBody(true, true));
    scene.player.invulnerableUntil = Infinity;
    scene.player.respawn(650, 470);
    stork.body.reset(300, 210);
    stork._attackTime = 0;
  });
  await page.waitForFunction(() => game.scene.getScene('SquareScene').enemyProjectiles.getChildren().some((shot) => shot.active && shot.isStorkDrop));
  const shot = await page.evaluate(() => {
    const projectile = game.scene.getScene('SquareScene').enemyProjectiles.getChildren().find((item) => item.active && item.isStorkDrop);
    return { texture: projectile.texture.key, velocityX: projectile.body.velocity.x, velocityY: projectile.body.velocity.y };
  });
  expect(shot.texture).toBe('claudia-ajalvir-enemy-stork-drop');
  expect(shot.velocityX).toBeGreaterThan(0);
  expect(shot.velocityY).toBeGreaterThan(0);
  expect(shot.velocityY).toBeLessThan(245);
  await expect.poll(() => page.evaluate(() => game.scene.getScene('SquareScene').enemyProjectiles.countActive(true))).toBe(0);
});

test('pause freezes the countdown and restarting begins fresh 30 seconds', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { game.scene.getScene('SquareScene').player.invulnerableUntil = Infinity; });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => game.scene.isActive('PauseScene'));
  const before = await page.evaluate(() => game.scene.getScene('SquareScene').survivalRemainingMs);
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => game.scene.getScene('SquareScene').survivalRemainingMs)).toBe(before);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => game.scene.isActive('SquareScene'));
  await expect.poll(() => page.evaluate(() => game.scene.getScene('SquareScene').survivalRemainingMs)).toBeLessThan(before);
  await page.evaluate(() => {
    const scene = game.scene.getScene('SquareScene');
    scene.survivalRemainingMs = 5000;
    scene.scene.restart({ restart: true });
  });
  await page.waitForFunction(() => game.scene.isActive('SquareScene') && game.scene.getScene('SquareScene').survivalRemainingMs > 25000);
  const restarted = await page.evaluate(() => {
    const scene = game.scene.getScene('SquareScene');
    return { unlocked: scene.goalUnlocked, visible: scene.goalImage.visible, enabled: scene.goal.body.enable };
  });
  expect(restarted).toEqual({ unlocked: false, visible: false, enabled: false });
});

test('a falling egg damages Claudia and is recycled', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('SquareScene');
    scene.enemies.getChildren().slice(1).forEach((enemy) => enemy.disableBody(true, true));
    const stork = scene.enemies.getChildren()[0];
    stork.body.reset(480, 180);
    stork.speed = 0;
    stork._attackTime = 0;
    scene.player.respawn(490, 470);
    scene.player.invulnerableUntil = 0;
  });
  await expect.poll(() => page.evaluate(() => game.scene.getScene('SquareScene').health), { timeout: 20000, intervals: [100, 200, 500] }).toBeLessThan(5);
  await expect.poll(() => page.evaluate(() => game.scene.getScene('SquareScene').enemyProjectiles.countActive(true))).toBe(0);
});

for (const [attack, key] of [['star', 'z'], ['dog', 'd']]) {
  test(`${attack} destroys a stork egg`, async ({ page }) => {
    await start(page);
    await page.evaluate(() => {
      const scene = game.scene.getScene('SquareScene');
      scene.enemies.getChildren().forEach((stork) => stork.disableBody(true, true));
      scene.player.respawn(400, 470);
      scene.player.facing = 1;
      const x = scene.player.x + 150;
      const y = scene.player.body.y + 51;
      const egg = scene.enemyProjectiles.get(x, y, 'claudia-ajalvir-enemy-stork-drop');
      egg.setTexture('claudia-ajalvir-enemy-stork-drop').setActive(true).setVisible(true).setPosition(x, y);
      egg.enableBody(true, x, y, true, true);
      egg.body.setAllowGravity(false);
      egg.body.setSize(14, 18);
      egg.body.reset(x, y);
      egg.isStorkDrop = true;
      egg.isFlipFlop = false;
      egg.isBook = false;
    });
    await page.keyboard.press(key);
    await page.waitForFunction(() => game.scene.getScene('SquareScene').enemyProjectiles.countActive(true) === 0);
  });
}
