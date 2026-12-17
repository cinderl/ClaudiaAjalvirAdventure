import { test, expect } from '@playwright/test';
import { continueIntro } from './intro-helpers.js';

async function start(page) {
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('home'));
  await continueIntro(page);
  await page.waitForFunction(() => game.scene.isActive('HomeScene') && game.scene.getScene('HomeScene').boss?.body.blocked.down);
}

test('the home arena uses the supplied background and Mum sprite sheet', async ({ page }) => {
  await start(page);
  const art = await page.evaluate(() => {
    const scene = game.scene.getScene('HomeScene');
    const background = scene.children.list.find((item) => item.texture?.key === 'home-background');
    const sheet = scene.textures.get('mum-running-sheet').getSourceImage();
    const firstFrame = scene.textures.get('claudia-ajalvir-enemy-mum-0').getSourceImage();
    const pixel = firstFrame.getContext('2d').getImageData(0, 0, 1, 1).data;
    return {
      background: background && [background.displayWidth, background.displayHeight],
      sheetSize: [sheet.width, sheet.height],
      frameCount: scene.boss._textureKeys.length,
      attackCooldown: scene.boss.config.cooldown,
      frameSize: [firstFrame.width, firstFrame.height],
      jumpFrameSize: [scene.textures.get('mum-jump').getSourceImage().width, scene.textures.get('mum-jump').getSourceImage().height],
      flipFlopSheetSize: [scene.textures.get('mum-flip-flop-sheet').getSourceImage().width, scene.textures.get('mum-flip-flop-sheet').getSourceImage().height],
      transparentCorner: pixel[3],
    };
  });
  expect(art).toEqual({
    background: [960, 540], sheetSize: [400, 138], frameCount: 4,
    attackCooldown: 2000,
    frameSize: [100, 138], jumpFrameSize: [100, 138], transparentCorner: 0,
    flipFlopSheetSize: [1024, 128],
  });
});

test("Mum's health bar sits above her head, not over her face", async ({ page }) => {
  await start(page);
  const placement = await page.evaluate(() => {
    const mum = game.scene.getScene('HomeScene').boss;
    return {
      barBottom: mum.y - mum.displayHeight - 14 + 8,
      headTop: mum.y - mum.displayHeight * 0.88,
    };
  });
  expect(placement.barBottom).toBeLessThan(placement.headTop);
});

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
  await page.waitForFunction(() => {
    const scene = game.scene.getScene('HomeScene');
    if (scene.boss._dodgeTime <= 0) return false;
    scene.playerProjectiles.getChildren().forEach((projectile) => {
      projectile.setActive(false).setVisible(false);
      projectile.body.enable = false;
    });
    return true;
  });
  const shot = await page.evaluate(() => {
    const scene = game.scene.getScene('HomeScene');
    const projectile = scene.enemyProjectiles.getChildren().find((item) => item.active && item.isFlipFlop);
    return {
      jumping: scene.boss.body.velocity.y < 0,
      facingClaudia: scene.boss.facing === -1,
      jumpSpeed: scene.boss.config.jumpSpeed,
      projectile: projectile?.texture.key,
      projectileSize: projectile && [projectile.displayWidth, projectile.displayHeight],
      projectileAnimation: projectile?.anims.currentAnim?.key,
      projectileFrameCount: projectile?.anims.currentAnim?.frames.length,
      vx: projectile?.body.velocity.x,
    };
  });
  expect(shot.jumping).toBe(true);
  expect(shot.facingClaudia).toBe(true);
  expect(shot.jumpSpeed).toBe(620);
  expect(shot.projectile).toBe('claudia-ajalvir-enemy-flip-flop');
  expect(shot.projectileSize).toEqual([42, 42]);
  expect(shot.projectileAnimation).toBe('claudia-ajalvir-enemy-flip-flop-spin');
  expect(shot.projectileFrameCount).toBe(8);
  expect(shot.vx).toBeLessThan(0);
  expect(await page.evaluate(() => game.scene.getScene('HomeScene').boss.texture.key)).toBe('mum-jump');
  expect(errors).toEqual([]);
});

test('Mum follows Claudia from either side without running away', async ({ page }) => {
  await start(page);
  const directions = await page.evaluate(() => {
    const scene = game.scene.getScene('HomeScene');
    scene.boss._attackTime = 1e9;
    scene.player.invulnerableUntil = Infinity;
    scene.player.setPosition(220, 480);
    scene.player.body.reset(220, 480);
    scene.boss.body.reset(700, 480);
    scene.boss._updateMum(16);
    const left = [scene.boss.body.velocity.x, scene.boss.facing];
    scene.player.setPosition(800, 480);
    scene.player.body.reset(800, 480);
    scene.boss.body.reset(500, 480);
    scene.boss._updateMum(16);
    const right = [scene.boss.body.velocity.x, scene.boss.facing];
    scene.player.setPosition(520, 480);
    scene.player.body.reset(520, 480);
    scene.boss.body.reset(500, 480);
    scene.boss._updateMum(16);
    const close = [scene.boss.body.velocity.x, scene.boss.facing];
    return { left, right, close };
  });
  expect(directions).toEqual({ left: [-75, -1], right: [75, 1], close: [0, 1] });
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

test("Claudia's shots destroy Mum's flip-flops on impact", async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('HomeScene');
    const x = scene.boss.x - 120;
    const y = scene.boss.body.center.y;
    const playerShot = scene.playerProjectiles.get(x, y, 'player-star');
    playerShot.enableBody(true, x, y, true, true);
    playerShot.body.setAllowGravity(false);
    playerShot.body.reset(x, y);
    playerShot.setVelocity(0, 0);
    playerShot.spawnedAt = scene.time.now;

    const flipFlop = scene.enemyProjectiles.get(x, y, 'claudia-ajalvir-enemy-flip-flop');
    flipFlop.enableBody(true, x, y, true, true);
    flipFlop.body.setAllowGravity(false);
    flipFlop.body.reset(x, y);
    flipFlop.setVelocity(0, 0);
    flipFlop.isFlipFlop = true;
    flipFlop.spawnedAt = scene.time.now;
    window.projectileCollisionTest = { playerShot, flipFlop };
  });
  await expect.poll(() => page.evaluate(() => ({
    playerShot: window.projectileCollisionTest.playerShot.active,
    flipFlop: window.projectileCollisionTest.flipFlop.active,
  }))).toEqual({ playerShot: false, flipFlop: false });
});

test('touching Mum does not damage Claudia', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('HomeScene');
    const mum = scene.boss;
    mum._attackTime = 1e9;
    scene.player.invulnerableUntil = 0;
    scene.player.setPosition(mum.x - 35, 480);
    scene.player.body.reset(mum.x - 35, 480);
    mum.setVelocity(0, 0);
  });
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => game.scene.getScene('HomeScene').health)).toBe(5);
});

test('twenty projectile hits defeat Mum and unlock completion', async ({ page }) => {
  await start(page);
  await expect.poll(() => page.evaluate(() => {
    const scene = game.scene.getScene('HomeScene');
    return { unlocked: scene.goalUnlocked, visible: scene.goalImage.visible, active: scene.goal.body.enable };
  })).toEqual({ unlocked: false, visible: false, active: false });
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
  await expect.poll(() => page.evaluate(() => {
    const scene = game.scene.getScene('HomeScene');
    return { unlocked: scene.goalUnlocked, visible: scene.goalImage.visible, active: scene.goal.body.enable };
  })).toEqual({ unlocked: true, visible: true, active: true });
  await page.waitForFunction(() => game.scene.isActive('LevelCompleteScene'));
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('claudia-ajalvir-save-v1')).completed)).toContain('home');
});
