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
    scene.player.respawn(4100, 450);
    const peacock = scene.enemies.getChildren().find((item) => item.enemyType === 'peacock');
    peacock._attackTime = 0;
  });
  await expect.poll(() => page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    const peacock = scene.enemies.getChildren().find((item) => item.enemyType === 'peacock');
    const egg = scene.enemyProjectiles.getChildren().find((item) => item.active && item.isEgg && !item.isStorkDrop);
    return { facing: peacock.facing, flipX: peacock.flipX, egg: !!egg, speed: egg?.body.velocity.length() };
  })).toMatchObject({ facing: 1, flipX: false, egg: true });

  await page.evaluate(() => game.scene.getScene('CountrysideScene').spawnCountrysideStork());
  await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').enemies.getChildren().some((enemy) => enemy.enemyType === 'stork' && enemy.flyBy))).toBe(true);
});
