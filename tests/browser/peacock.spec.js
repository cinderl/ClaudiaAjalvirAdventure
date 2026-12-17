import { test, expect } from '@playwright/test';
import { continueIntro } from './intro-helpers.js';

async function start(page) {
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('peacock'));
  await continueIntro(page);
  await page.waitForFunction(() => game.scene.isActive('PeacockScene') && game.scene.getScene('PeacockScene').boss);
}

test('peacock arena uses Square scenery and has a 20-hit dodging boss', async ({ page }) => {
  await start(page);
  await page.waitForFunction(() => {
    const scene = game.scene.getScene('PeacockScene');
    return scene.player.body.blocked.down && scene.boss.body.blocked.down;
  });
  const encounter = await page.evaluate(() => {
    const scene = game.scene.getScene('PeacockScene');
    const boss = scene.boss;
    const floor = scene.solids.getChildren()[0].body.top;
    const alignment = {
      floor,
      playerBottom: scene.player.body.bottom,
      playerVisualBottom: scene.player.visual.getBounds().bottom,
      playerBodyHeight: scene.player.body.height,
      peacockBottom: boss.body.bottom,
      peacockSpriteBottom: boss.getBounds().bottom,
      peacockBodyOffsetY: boss.body.offset.y,
    };
    scene.player.setPosition(210, 468);
    scene.player.body.reset(210, 468);
    const shot = scene.playerProjectiles.get(boss.x - 150, boss.body.center.y, 'player-star');
    shot.enableBody(true, boss.x - 150, boss.body.center.y, true, true);
    shot.body.setAllowGravity(false);
    shot.setVelocity(590, 0);
    shot.spawnedAt = scene.time.now;
    boss._updateMum(16);
    const background = scene.children.list.find((item) => item.texture?.key === 'intro-church');
    return {
      background: background?.texture.key,
      enemyType: boss.enemyType,
      boss: boss.isBoss,
      health: boss.health,
      attackCooldown: boss.config.cooldown,
      frames: boss._textureKeys.length,
      facing: boss.facing,
      velocityX: boss.body.velocity.x,
      velocityY: boss.body.velocity.y,
      ...alignment,
    };
  });
  expect(encounter).toMatchObject({ background: 'intro-church', enemyType: 'peacockboss', boss: true, health: 20, frames: 4, facing: -1, attackCooldown: 2800 });
  expect(encounter.velocityX).toBeLessThan(0);
  expect(encounter.velocityY).toBeLessThan(0);
  expect(encounter.playerBottom).toBe(encounter.floor);
  expect(encounter.playerVisualBottom).toBeCloseTo(encounter.floor + 64, 0);
  expect(encounter.playerBodyHeight).toBe(42);
  expect(encounter.peacockBottom).toBe(encounter.floor);
  expect(encounter.peacockSpriteBottom).toBeCloseTo(encounter.floor + 64, 0);
  expect(encounter.peacockBodyOffsetY).toBe(-48);
});

test('feathers hurt Claudia and can be intercepted by her shots', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('PeacockScene');
    const boss = scene.boss;
    boss.speed = 0;
    boss._attackTime = 1e9;
    scene.player.invulnerableUntil = 0;
    scene.player.body.reset(boss.x, 468);
  });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => game.scene.getScene('PeacockScene').health)).toBe(5);
  await page.evaluate(() => {
    const scene = game.scene.getScene('PeacockScene');
    scene.player.body.reset(120, 468);
    scene.player.invulnerableUntil = Infinity;
    scene.boss._attackTime = 0;
  });
  await page.waitForFunction(() => game.scene.getScene('PeacockScene').enemyProjectiles.getChildren().some((p) => p.active && p.isFeather && p.texture.key === 'claudia-ajalvir-enemy-feather'));
  const projectile = await page.evaluate(() => {
    const scene = game.scene.getScene('PeacockScene');
    const feather = scene.enemyProjectiles.getChildren().find((p) => p.active && p.isFeather);
    scene.player.invulnerableUntil = 0;
    feather.body.reset(scene.player.x, scene.player.body.center.y);
    feather.setVelocity(0, 0);
    return feather.texture.key;
  });
  expect(projectile).toBe('claudia-ajalvir-enemy-feather');
  await expect.poll(() => page.evaluate(() => game.scene.getScene('PeacockScene').health)).toBe(4);

  await page.evaluate(() => {
    const scene = game.scene.getScene('PeacockScene');
    scene.player.invulnerableUntil = Infinity;
    const x = 400, y = 350;
    const star = scene.playerProjectiles.get(x, y, 'player-star');
    const feather = scene.enemyProjectiles.get(x, y, 'claudia-ajalvir-enemy-feather');
    for (const shot of [star, feather]) {
      shot.enableBody(true, x, y, true, true);
      shot.body.setAllowGravity(false);
      shot.setVelocity(0, 0);
      shot.spawnedAt = scene.time.now;
    }
    feather.isFeather = true;
    window.peacockShots = { star, feather };
  });
  await expect.poll(() => page.evaluate(() => [window.peacockShots.star.active, window.peacockShots.feather.active])).toEqual([false, false]);
});

test('twenty hits defeat the peacock and complete the level', async ({ page }) => {
  await start(page);
  await expect.poll(() => page.evaluate(() => {
    const scene = game.scene.getScene('PeacockScene');
    return { unlocked: scene.goalUnlocked, visible: scene.goalImage.visible, active: scene.goal.body.enable };
  })).toEqual({ unlocked: false, visible: false, active: false });
  await page.evaluate(() => {
    const scene = game.scene.getScene('PeacockScene');
    scene.boss.speed = 0;
    scene.boss._attackTime = 1e9;
    scene.player.invulnerableUntil = Infinity;
    scene.player.respawn(850, 468);
  });
  for (let index = 0; index < 20; index += 1) {
    await page.evaluate(() => {
      const scene = game.scene.getScene('PeacockScene');
      const boss = scene.boss;
      const shot = scene.playerProjectiles.get(boss.x, boss.body.center.y, 'player-star');
      shot.enableBody(true, boss.x, boss.body.center.y, true, true);
      shot.body.setAllowGravity(false);
      shot.setVelocity(0, 0);
      shot.spawnedAt = scene.time.now;
    });
    await expect.poll(() => page.evaluate(() => game.scene.getScene('PeacockScene').boss.health)).toBe(19 - index);
  }
  await expect.poll(() => page.evaluate(() => {
    const scene = game.scene.getScene('PeacockScene');
    return { unlocked: scene.goalUnlocked, visible: scene.goalImage.visible, active: scene.goal.body.enable };
  })).toEqual({ unlocked: true, visible: true, active: true });
  await page.waitForFunction(() => game.scene.isActive('LevelCompleteScene'));
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('claudia-ajalvir-save-v1')).completed)).toContain('peacock');
});
