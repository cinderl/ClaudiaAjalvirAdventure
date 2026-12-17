import { test, expect } from '@playwright/test';
import { continueIntro } from './intro-helpers.js';

for (const [direction, key, expectedFacing] of [['right', 'ArrowRight', 1], ['left', 'ArrowLeft', -1]]) {
  test(`running, jumping and falling face ${direction}`, async ({ page }) => {
    test.setTimeout(45000);
    await page.goto('/');
    await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
    await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('countryside'));
    await continueIntro(page);
    await page.waitForFunction(() => game.scene.isActive('CountrysideScene') && game.scene.getScene('CountrysideScene').player.body.blocked.down);
    await page.evaluate(() => {
      const scene = game.scene.getScene('CountrysideScene');
      scene.player.respawn(320, 486);
      scene.poseSamples = [];
      scene.events.on('postupdate', () => {
        const player = scene.player;
        scene.poseSamples.push({ pose: player.visual.texture.key, flip: player.visual.flipX, facing: player.facing });
      });
    });
    await page.waitForFunction(() => game.scene.getScene('CountrysideScene').player.body.blocked.down);
    await page.keyboard.down(key);
    try {
      await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').poseSamples.some((sample) => sample.pose.startsWith('claudia-run')))).toBe(true);
      await page.keyboard.down('Space');
      await page.waitForTimeout(600);
      await page.keyboard.up('Space');
      await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').poseSamples.some((sample) => sample.pose === 'claudia-fall')), { timeout: 10000 }).toBe(true);
    } finally {
      await page.keyboard.up('Space');
      await page.keyboard.up(key);
    }
    const samples = await page.evaluate(() => game.scene.getScene('CountrysideScene').poseSamples);
    for (const pose of ['run', 'jump', 'fall']) {
      const matching = samples.filter((sample) => sample.facing === expectedFacing && sample.pose.startsWith(`claudia-${pose}`));
      expect(matching.length, `missing ${pose} pose`).toBeGreaterThan(0);
      expect(matching.every((sample) => sample.flip === (pose === 'run' ? expectedFacing < 0 : expectedFacing > 0))).toBe(true);
    }
  });
}

test('front-facing idle artwork keeps its original orientation after moving either way', async ({ page }) => {
  test.setTimeout(45000);
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('countryside'));
  await continueIntro(page);
  await page.waitForFunction(() => game.scene.isActive('CountrysideScene') && game.scene.getScene('CountrysideScene').player.body.blocked.down);
  await page.evaluate(() => game.scene.getScene('CountrysideScene').player.respawn(320, 486));
  for (const [key, facing] of [['ArrowLeft', -1], ['ArrowRight', 1]]) {
    await page.keyboard.down(key);
    await page.waitForFunction((direction) => game.scene.getScene('CountrysideScene').player.facing === direction, facing);
    await page.keyboard.up(key);
    await page.waitForFunction(() => game.scene.getScene('CountrysideScene').player.visual.texture.key === 'claudia-idle');
    expect(await page.evaluate(() => game.scene.getScene('CountrysideScene').player.visual.flipX)).toBe(false);
  }
});
