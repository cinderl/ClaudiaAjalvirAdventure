import { test, expect } from '@playwright/test';
import { continueIntro } from './intro-helpers.js';

for (const { levelId, sceneKey, name } of [
  { levelId: 'square', sceneKey: 'SquareScene', name: 'La Plaza' },
  { levelId: 'peacock', sceneKey: 'PeacockScene', name: 'Pavo Real' },
]) {
  test(`dog launches above the floor and stays visible in ${name}`, async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
    await page.evaluate((id) => game.scene.getScene('MenuScene').startLevel(id), levelId);
    await continueIntro(page);
    await page.waitForFunction((key) => {
      const scene = game.scene.getScene(key);
      return scene?.player?.body.blocked.down;
    }, sceneKey);

    await page.keyboard.press('x');
    await page.waitForFunction((key) => game.scene.getScene(key).playerProjectiles.getChildren()
      .some((shot) => shot.active && shot.visible && shot.isDogAttack), sceneKey);
    await page.waitForTimeout(150);

    const dogState = await page.evaluate((key) => {
      const scene = game.scene.getScene(key);
      const dog = scene.playerProjectiles.getChildren().find((shot) => shot.active && shot.isDogAttack);
      return {
        active: dog?.active,
        visible: dog?.visible,
        bodyEnabled: dog?.body.enable,
        dogBottom: dog?.body.bottom,
        floor: scene.solids.getChildren()[0].body.top,
      };
    }, sceneKey);

    expect(dogState).toMatchObject({ active: true, visible: true, bodyEnabled: true });
    expect(dogState.dogBottom).toBeLessThan(dogState.floor);
  });
}
