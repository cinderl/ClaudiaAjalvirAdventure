/** Dismiss the story screen through the same keyboard input used by players. */
export async function continueIntro(page) {
  await page.waitForFunction(() => game.scene.isActive('LevelIntroScene'));
  await page.keyboard.press('Enter');
}
