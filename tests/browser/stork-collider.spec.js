import { test, expect } from '@playwright/test';
import { continueIntro } from './intro-helpers.js';

test('the stork level uses a lowered collider without changing other levels', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('square'));
  await continueIntro(page);
  const measurements = await page.evaluate(async () => {
    await new Promise((resolve) => {
      const poll = () => game.scene.isActive('SquareScene') ? resolve() : requestAnimationFrame(poll);
      poll();
    });
    const squarePlayer = game.scene.getScene('SquareScene').player;
    await new Promise((resolve) => {
      const poll = () => squarePlayer.body.blocked.down ? resolve() : requestAnimationFrame(poll);
      poll();
    });
    const square = { top: squarePlayer.body.top, bottom: squarePlayer.body.bottom, height: squarePlayer.body.height };

    game.scene.stop('SquareScene');
    game.scene.start('CountrysideScene', { levelId: 'countryside' });
    await new Promise((resolve) => {
      const poll = () => game.scene.isActive('CountrysideScene') ? resolve() : requestAnimationFrame(poll);
      poll();
    });
    const countrysidePlayer = game.scene.getScene('CountrysideScene').player;
    return { square, countrysideHeight: countrysidePlayer.body.height };
  });

  expect(measurements.square).toEqual({ top: 428, bottom: 470, height: 42 });
  expect(measurements.countrysideHeight).toBe(106);
});
