import { test, expect } from '@playwright/test';

const introductions = [
  ['square', 'SquareScene', 'La Plaza', '¡Estas cigüeñas se han vuelto locas! ¡Para avanzar tengo que evitar sus lanzamientos!'],
  ['peacock', 'PeacockScene', 'Pavo Real', '¡Un pavo real se ha escapado, debo detenerle!'],
  ['countryside', 'CountrysideScene', 'Romería', 'Nos vamos de romería, pero el camino no será fácil.'],
  ['school', 'SchoolScene', 'Examen de Mates', '¡Uy! ¡Hoy hay examen, espero haber estudiado todo!'],
  ['bullring', 'BullringScene', 'Capea', 'Nos vamos de capea por San Blas, ¡ojo no te pille el toro!'],
  ['home', 'HomeScene', 'Mamá', 'Se me olvidó hacer los deberes. Ojo con mamá y su chancla.'],
  ['patio', 'PatioScene', 'Patio', '¡Si quiero salir a la plaza tengo que superar a Coco, a mamá y a papá!'],
  ['factory', 'FactoryScene', 'Nivel Secreto', '¿Y esto?'],
];

async function openIntro(page, id) {
  await page.goto('/');
  await page.waitForFunction(() => game.scene.isActive('MenuScene'));
  await page.evaluate((levelId) => game.scene.getScene('MenuScene').startLevel(levelId), id);
  await page.waitForFunction(() => game.scene.isActive('LevelIntroScene'));
}

async function canvasPoint(page, x, y, touch = false) {
  const box = await page.locator('canvas').boundingBox();
  const px = box.x + box.width * x / 960;
  const py = box.y + box.height * y / 540;
  if (touch) await page.touchscreen.tap(px, py);
  else await page.mouse.click(px, py);
}

for (const [id, sceneKey, name, message] of introductions) {
  test(`${name} introduction appears before gameplay`, async ({ page }) => {
    await openIntro(page, id);
    const intro = await page.evaluate((key) => {
      const scene = game.scene.getScene('LevelIntroScene');
      const dialogue = scene.children.list.filter((item) => typeof item.text === 'string');
      const portrait = scene.children.list.find((item) => item.texture?.key === 'claudia-wave');
      const bounds = dialogue.find((item) => item.text === scene.level.introduction)?.getBounds();
      return {
        labels: dialogue.map((item) => item.text),
        dialogueBounds: bounds && { y: bounds.y, height: bounds.height },
        portraitHeight: portrait?.displayHeight,
        levelActive: game.scene.isActive(key),
      };
    }, sceneKey);
    expect(intro.labels).toContain(name);
    expect(intro.labels).toContain(message);
    expect(intro.portraitHeight).toBeGreaterThan(300);
    expect(intro.dialogueBounds.y + intro.dialogueBounds.height).toBeLessThan(350);
    expect(intro.levelActive).toBe(false);
    await page.keyboard.press('Enter');
    await page.waitForFunction((key) => game.scene.isActive(key), sceneKey);
    expect(await page.evaluate(() => game.scene.isActive('LevelIntroScene'))).toBe(false);
  });
}

test('restart, replay and next level show an intro, checkpoint retry does not', async ({ page }) => {
  await openIntro(page, 'square');
  await canvasPoint(page, 600, 380);
  await page.waitForFunction(() => game.scene.isActive('SquareScene'));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => game.scene.isActive('PauseScene'));
  await canvasPoint(page, 480, 315);
  await page.waitForFunction(() => game.scene.isActive('LevelIntroScene'));
  expect(await page.evaluate(() => game.scene.getScene('LevelIntroScene').level.id)).toBe('square');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => game.scene.isActive('SquareScene'));
  await page.evaluate(() => game.scene.getScene('SquareScene').gameOver());
  await page.waitForFunction(() => game.scene.isActive('GameOverScene'));
  await canvasPoint(page, 480, 285);
  await page.waitForFunction(() => game.scene.isActive('SquareScene'));
  expect(await page.evaluate(() => game.scene.isActive('LevelIntroScene'))).toBe(false);
  await page.evaluate(() => game.scene.getScene('SquareScene').completeLevel());
  await page.waitForFunction(() => game.scene.isActive('LevelCompleteScene'));
  await canvasPoint(page, 500, 326);
  await page.waitForFunction(() => game.scene.isActive('LevelIntroScene'));
  expect(await page.evaluate(() => game.scene.getScene('LevelIntroScene').level.id)).toBe('peacock');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => game.scene.isActive('PeacockScene'));
  await page.evaluate(() => game.scene.getScene('PeacockScene').completeLevel());
  await page.waitForFunction(() => game.scene.isActive('LevelCompleteScene'));
  await canvasPoint(page, 396, 398);
  await page.waitForFunction(() => game.scene.isActive('LevelIntroScene'));
  expect(await page.evaluate(() => game.scene.getScene('LevelIntroScene').level.id)).toBe('peacock');
});

for (const [id, sceneKey, nextId] of [
  ['patio', 'PatioScene', 'square'],
  ['home', 'HomeScene', 'factory'],
]) {
  test(`${id} advances to ${nextId}`, async ({ page }) => {
    await openIntro(page, id);
    await page.keyboard.press('Enter');
    await page.waitForFunction((key) => game.scene.isActive(key), sceneKey);
    await page.evaluate((key) => game.scene.getScene(key).completeLevel(), sceneKey);
    await page.waitForFunction(() => game.scene.isActive('LevelCompleteScene'));
    await canvasPoint(page, 500, 326);
    await page.waitForFunction(() => game.scene.isActive('LevelIntroScene'));
    expect(await page.evaluate(() => game.scene.getScene('LevelIntroScene').level.id)).toBe(nextId);
  });
}

test('touch controls stay hidden until the intro is continued', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  try {
    await openIntro(page, 'square');
    await expect(page.locator('#touch-controls')).not.toBeVisible();
    await canvasPoint(page, 600, 380, true);
    await page.waitForFunction(() => game.scene.isActive('SquareScene'));
    await expect(page.locator('#touch-controls')).toBeVisible();
  } finally {
    await context.close();
  }
});
