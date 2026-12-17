import { test, expect } from '@playwright/test';

async function start(page) {
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('countryside'));
  await page.waitForFunction(() => game.scene.isActive('CountrysideScene'));
}

test('countryside loads supplied platform art and the new animated enemy sheets', async ({ page }) => {
  await start(page);
  const art = await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    return {
      background: scene.textures.exists('countryside-background'),
      ground: scene.textures.exists('countryside-ground-art'),
      platform: scene.textures.exists('countryside-platform-art'),
      enemies: ['hunter', 'veal', 'seal', 'peacock'].map((type) => {
        const enemy = scene.enemies.getChildren().find((item) => item.enemyType === type);
        return { type: enemy?.enemyType, frames: enemy?._textureKeys.length, loaded: enemy?._textureKeys.every((key) => scene.textures.exists(key)) };
      }),
    };
  });
  expect(art.background).toBe(true);
  expect(art.ground).toBe(true);
  expect(art.platform).toBe(true);
  expect(art.enemies).toEqual([
    { type: 'hunter', frames: 8, loaded: true },
    { type: 'veal', frames: 8, loaded: true },
    { type: 'seal', frames: 8, loaded: true },
    { type: 'peacock', frames: 4, loaded: true },
  ]);
});

test('peacock tracks Claudia and throws an aimed egg; countryside storks fly by', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    scene.player.invulnerableUntil = Infinity;
    scene.player.respawn(6500, 450);
    const peacock = scene.enemies.getChildren().find((item) => item.enemyType === 'peacock');
    peacock.body.reset(6400, 440);
    peacock._attackTime = 0;
    peacock._updatePeacock(16);
    scene.peacockAttackCheck = {
      facing: peacock.facing,
      flipX: peacock.flipX,
      egg: scene.enemyProjectiles.getChildren().find((item) => item.active && item.isEgg && !item.isStorkDrop)?.texture.key,
    };
  });
  expect(await page.evaluate(() => game.scene.getScene('CountrysideScene').peacockAttackCheck)).toEqual({
    facing: 1,
    flipX: false,
    egg: 'claudia-ajalvir-enemy-egg',
  });

  expect(await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    const peacock = scene.enemies.getChildren().find((item) => item.enemyType === 'peacock');
    scene.player.respawn(peacock.x - 100, 450);
    peacock._updatePeacock(16);
    return { facing: peacock.facing, flipX: peacock.flipX };
  })).toEqual({ facing: -1, flipX: true });

  await page.evaluate(() => game.scene.getScene('CountrysideScene').spawnCountrysideStork());
  await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').enemies.getChildren().some((enemy) => enemy.enemyType === 'stork' && enemy.flyBy))).toBe(true);
});

test('player shots intercept both peacock eggs and stork drops in the countryside', async ({ page }) => {
  await start(page);
  for (const storkDrop of [false, true]) {
    await page.evaluate((isStorkDrop) => {
      const scene = game.scene.getScene('CountrysideScene');
      const x = 320, y = 180;
      const star = scene.playerProjectiles.get(x, y, 'player-star');
      const egg = scene.enemyProjectiles.get(x, y, isStorkDrop ? 'claudia-ajalvir-enemy-stork-drop' : 'claudia-ajalvir-enemy-egg');
      for (const shot of [star, egg]) {
        shot.setActive(true).setVisible(true).setPosition(x, y).setVelocity(0, 0);
        shot.enableBody(true, x, y, true, true);
        shot.body.setAllowGravity(false);
        shot.spawnedAt = scene.time.now;
      }
      egg.isEgg = true;
      egg.isStorkDrop = isStorkDrop;
      egg.isFlipFlop = false;
      egg.isBook = false;
      window.countrysideInterceptedShots = { star, egg };
    }, storkDrop);
    await expect.poll(() => page.evaluate(() => [
      window.countrysideInterceptedShots.star.active,
      window.countrysideInterceptedShots.egg.active,
    ])).toEqual([false, false]);
  }
});
