import { test, expect } from '@playwright/test';
import { continueIntro } from './intro-helpers.js';

async function start(page) {
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('school'));
  await continueIntro(page);
  await page.waitForFunction(() => game.scene.isActive('SchoolScene') && game.scene.getScene('SchoolScene').boss?.body.blocked.down);
}

test('school uses the supplied art and the teacher follows and dodges', async ({ page }) => {
  await start(page);
  const result = await page.evaluate(() => {
    const scene = game.scene.getScene('SchoolScene');
    const teacher = scene.boss;
    const background = scene.children.list.find((item) => item.texture?.key === 'school-background');
    const sheet = scene.textures.get('teacher-running-sheet').getSourceImage();
    teacher._attackTime = 1e9;
    teacher._dodgeTime = 0;
    scene.player.setPosition(220, 480);
    scene.player.body.reset(220, 480);
    const shot = scene.playerProjectiles.get(teacher.x - 150, teacher.body.center.y, 'player-star');
    shot.enableBody(true, teacher.x - 150, teacher.body.center.y, true, true);
    shot.body.setAllowGravity(false);
    shot.setVelocity(590, 0);
    shot.spawnedAt = scene.time.now;
    teacher._updateMum(16);
    return {
      background: [Math.round(background.displayWidth), Math.round(background.displayHeight)],
      sheet: [sheet.width, sheet.height], frames: teacher._textureKeys.length,
      type: teacher.enemyType, health: teacher.health,
      attackCooldown: teacher.config.cooldown,
      velocityX: teacher.body.velocity.x, velocityY: teacher.body.velocity.y,
    };
  });
  expect(result).toMatchObject({ background: [960, 540], sheet: [400, 138], frames: 4, type: 'teacher', health: 20, attackCooldown: 2400 });
  expect(result.velocityX).toBeLessThan(0);
  expect(result.velocityY).toBeLessThan(0);
});

test('books damage Claudia, while contact with the teacher does not', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('SchoolScene');
    scene.boss._attackTime = 1e9;
    scene.player.invulnerableUntil = 0;
    scene.player.body.reset(scene.boss.x - 35, 480);
  });
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => game.scene.getScene('SchoolScene').health)).toBe(5);
  await page.evaluate(() => {
    const scene = game.scene.getScene('SchoolScene');
    scene.player.body.reset(120, 480);
    scene.boss.body.reset(710, 480);
    scene.boss.speed = 0;
    scene.boss._attackTime = 0;
  });
  await page.waitForFunction(() => game.scene.getScene('SchoolScene').enemyProjectiles.getChildren().some((p) => p.active && p.isBook && p.texture.key === 'claudia-ajalvir-enemy-book'));
  await expect.poll(() => page.evaluate(() => game.scene.getScene('SchoolScene').health), { timeout: 10000 }).toBeLessThan(5);
});

test('shots intercept books and twenty hits defeat the teacher', async ({ page }) => {
  await start(page);
  await expect.poll(() => page.evaluate(() => {
    const scene = game.scene.getScene('SchoolScene');
    return { unlocked: scene.goalUnlocked, visible: scene.goalImage.visible, active: scene.goal.body.enable };
  })).toEqual({ unlocked: false, visible: false, active: false });
  await page.evaluate(() => {
    const scene = game.scene.getScene('SchoolScene');
    scene.boss.speed = 0;
    scene.boss._attackTime = 1e9;
    scene.boss._dodgeTime = 1e9;
    scene.player.invulnerableUntil = Infinity;
    const x = 400, y = 350;
    const star = scene.playerProjectiles.get(x, y, 'player-star');
    const book = scene.enemyProjectiles.get(x, y, 'claudia-ajalvir-enemy-book');
    for (const shot of [star, book]) {
      shot.enableBody(true, x, y, true, true);
      shot.body.setAllowGravity(false);
      shot.setVelocity(0, 0);
      shot.spawnedAt = scene.time.now;
    }
    book.isBook = true;
    window.schoolShots = { star, book };
  });
  await expect.poll(() => page.evaluate(() => [window.schoolShots.star.active, window.schoolShots.book.active])).toEqual([false, false]);
  await page.evaluate(() => game.scene.getScene('SchoolScene').player.respawn(850, 480));
  expect(await page.evaluate(() => game.scene.isActive('LevelCompleteScene'))).toBe(false);
  for (let i = 0; i < 20; i += 1) {
    await page.evaluate(() => {
      const scene = game.scene.getScene('SchoolScene');
      const boss = scene.boss;
      const shot = scene.playerProjectiles.get(boss.x, boss.body.center.y, 'player-star');
      shot.enableBody(true, boss.x, boss.body.center.y, true, true);
      shot.body.setAllowGravity(false);
      shot.setVelocity(0, 0);
      shot.spawnedAt = scene.time.now;
    });
    await expect.poll(() => page.evaluate(() => game.scene.getScene('SchoolScene').boss.health)).toBe(19 - i);
  }
  await expect.poll(() => page.evaluate(() => {
    const scene = game.scene.getScene('SchoolScene');
    return { unlocked: scene.goalUnlocked, visible: scene.goalImage.visible, active: scene.goal.body.enable };
  })).toEqual({ unlocked: true, visible: true, active: true });
  await page.waitForFunction(() => game.scene.isActive('LevelCompleteScene'));
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('claudia-ajalvir-save-v1')).completed)).toContain('school');
});
