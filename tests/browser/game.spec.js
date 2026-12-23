import { test, expect } from '@playwright/test';
import { GAME_WIDTH, GAME_HEIGHT } from '../../src/core/constants.js';
import { LEVELS } from '../../src/levels/registry.js';
import { continueIntro } from './intro-helpers.js';

const MENU_SCENE = 'MenuScene';
const COUNTRYSIDE_SCENE = 'CountrysideScene';
const FIRST_LEVEL_POINT = Object.freeze({ x: 170, y: 215 });

// window.game is inspected read-only. All state transitions are driven through
// the canvas, keyboard, or real Chromium touch input; tests never call scene
// transition, player, physics, storage, or projectile mutation methods.

async function waitForScene(page, sceneKey) {
  await page.waitForFunction((key) => {
    const manager = window.game?.scene;
    return Boolean(manager?.isActive(key));
  }, sceneKey, { timeout: 10_000 });
}

async function isSceneActive(page, sceneKey) {
  return page.evaluate((key) => Boolean(window.game?.scene?.isActive(key)), sceneKey);
}

async function visibleLabels(page, sceneKey) {
  return page.evaluate((key) => {
    const scene = window.game?.scene?.getScene(key);
    if (!scene) return [];

    const isVisible = (object) => {
      let current = object;
      while (current) {
        if (current.visible === false || current.alpha === 0) return false;
        current = current.parentContainer;
      }
      return true;
    };

    const labels = [];
    const visited = new Set();
    const visit = (object) => {
      if (!object || visited.has(object)) return;
      visited.add(object);

      if (isVisible(object) && typeof object.text === 'string' && object.text.trim()) {
        const bounds = typeof object.getBounds === 'function'
          ? object.getBounds()
          : { x: object.x || 0, y: object.y || 0, width: object.width || 0, height: object.height || 0 };
        labels.push({
          text: object.text,
          x: bounds.x,
          y: bounds.y,
          width: bounds.width,
          height: bounds.height,
        });
      }

      // Phaser Containers keep their children in list; visiting both levels
      // also supports menus assembled from nested containers.
      if (Array.isArray(object.list)) object.list.forEach(visit);
    };

    scene.children?.list?.forEach(visit);
    return labels;
  }, sceneKey);
}

function normalized(text) {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

function labelForLevel(labels, level) {
  const names = [level.name, level.shortName].map(normalized);
  return labels.find((label) => {
    const text = normalized(label.text);
    return names.some((name) => text.includes(name));
  });
}

async function openMenu(page, path = '/') {
  await page.goto(path);
  await expect(page).toHaveTitle(/Claudia/i);
  await expect(page.locator('canvas').first()).toBeVisible();
  await waitForScene(page, MENU_SCENE);
  await expect.poll(async () => labelForLevel(await visibleLabels(page, MENU_SCENE), LEVELS[0])).toBeTruthy();
}

async function clickCanvasPoint(page, point) {
  const canvas = page.locator('canvas').first();
  const box = await canvas.boundingBox();
  if (!box || box.width <= 0 || box.height <= 0) {
    throw new Error('Cannot click the game canvas because it has no visible bounding box.');
  }

  await page.mouse.click(
    box.x + (point.x / GAME_WIDTH) * box.width,
    box.y + (point.y / GAME_HEIGHT) * box.height,
  );
}

async function clickLevelChoice(page, level) {
  await expect.poll(async () => {
    const labels = await visibleLabels(page, MENU_SCENE);
    return Boolean(labelForLevel(labels, level));
  }).toBe(true);

  const labels = await visibleLabels(page, MENU_SCENE);
  const label = labelForLevel(labels, level);
  await clickCanvasPoint(page, {
    x: label.x + label.width / 2,
    y: label.y + label.height / 2,
  });
}

async function waitForPlayer(page, sceneKey = COUNTRYSIDE_SCENE) {
  await page.waitForFunction((key) => {
    const scene = window.game?.scene?.getScene(key);
    return Boolean(scene?.player?.body && Number.isFinite(scene.player.x));
  }, sceneKey);
}

async function playerSnapshot(page, sceneKey = COUNTRYSIDE_SCENE) {
  return page.evaluate((key) => {
    const player = window.game?.scene?.getScene(key)?.player;
    return {
      x: player?.x,
      height: player?.body?.height,
    };
  }, sceneKey);
}

async function waitForPlayerX(page, minimumX) {
  await page.waitForFunction(({ key, x }) => {
    const player = window.game?.scene?.getScene(key)?.player;
    return Number.isFinite(player?.x) && player.x > x;
  }, { key: COUNTRYSIDE_SCENE, x: minimumX }, { timeout: 5_000 });
}

async function startCountryside(page) {
  await clickLevelChoice(page, LEVELS.find((level) => level.id === 'countryside'));
  await continueIntro(page);
  await waitForScene(page, COUNTRYSIDE_SCENE);
  await waitForPlayer(page);
}

async function activeProjectileCount(page) {
  return page.evaluate((key) => {
    const scene = window.game?.scene?.getScene(key);
    const pool = scene?.projectiles || scene?.playerProjectiles;
    if (!pool) return null;
    if (typeof pool.countActive === 'function') return pool.countActive(true);
    if (typeof pool.getChildren === 'function') {
      return pool.getChildren().filter((projectile) => projectile.active).length;
    }
    if (Array.isArray(pool)) return pool.filter((projectile) => projectile.active).length;
    return null;
  }, COUNTRYSIDE_SCENE);
}

async function pauseSnapshot(page) {
  return page.evaluate((key) => {
    const manager = window.game?.scene;
    const gameplay = manager?.getScene(key);
    if (!manager || !gameplay) return { paused: false, overlay: false };

    const activeScenes = manager.getScenes(true);
    const pauseSceneActive = activeScenes.some((scene) => /pause/i.test(scene.scene.key));

    const visiblePauseText = (rootScene) => {
      const visited = new Set();
      const visit = (object) => {
        if (!object || visited.has(object)) return false;
        visited.add(object);
        let current = object;
        let visible = true;
        while (current) {
          if (current.visible === false || current.alpha === 0) {
            visible = false;
            break;
          }
          current = current.parentContainer;
        }
        if (visible && typeof object.text === 'string' && /\bPAUSE(?:D)?\b/i.test(object.text)) {
          return true;
        }
        return Array.isArray(object.list) && object.list.some(visit);
      };
      return rootScene.children?.list?.some(visit) || false;
    };

    // Include the paused gameplay scene too: Phaser excludes it from
    // getScenes(true), but an in-scene overlay can still be visible there.
    const overlay = pauseSceneActive || [gameplay, ...activeScenes].some(visiblePauseText);
    const paused = manager.isPaused(key)
      || gameplay.physics?.world?.isPaused === true
      || gameplay.paused === true
      || overlay;

    return { paused, overlay };
  }, COUNTRYSIDE_SCENE);
}

test('smoke: canvas boots into the menu without page errors', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await openMenu(page);

  await expect(page.locator('canvas').first()).toBeVisible();
  expect(await isSceneActive(page, MENU_SCENE)).toBe(true);
  expect(pageErrors).toEqual([]);
});

test('intro layers the trees over the embedded church without alternating', async ({ page }) => {
  await openMenu(page);
  const intro = await page.evaluate(() => {
    const scene = window.game.scene.getScene('MenuScene');
    const images = ['intro-church', 'intro-trees-overlay'].map((key) => {
      const image = scene.children.list.find((child) => child.texture?.key === key);
      return {
        loaded: scene.textures.exists(key),
        depth: image?.depth,
        alpha: image?.alpha,
        animated: image ? scene.tweens.getTweensOf(image).length > 0 : false,
      };
    });
    const overlay = scene.textures.get('intro-trees-overlay').getSourceImage();
    const context = overlay.getContext('2d');
    return {
      images,
      embedded: ['intro-church', 'intro-trees'].every((key) => scene.textures.get(key).getSourceImage().src.startsWith('data:image/')),
      skyAlpha: context.getImageData(Math.floor(overlay.width / 2), 50, 1, 1).data[3],
      foliageAlpha: context.getImageData(50, 50, 1, 1).data[3],
    };
  });
  expect(intro.embedded).toBe(true);
  expect(intro.images[0]).toMatchObject({ loaded: true, depth: -100, alpha: 1, animated: false });
  expect(intro.images[1]).toMatchObject({ loaded: true, depth: -99, alpha: 1, animated: false });
  expect(intro.skyAlpha).toBeLessThan(30);
  expect(intro.foliageAlpha).toBe(255);
});

test('Claudia artwork uses linear filtering while the intro remains static', async ({ page }) => {
  await openMenu(page);
  const result = await page.evaluate(() => {
    const manager = window.game.scene;
    const texture = manager.getScene('BootScene').textures.get('claudia-idle');
    const filter = texture.source[0].scaleMode;
    const modes = window.Phaser.Textures.FilterMode;
    const menu = manager.getScene('MenuScene');
    const backgrounds = ['intro-church', 'intro-trees-overlay'].map((key) => {
      const image = menu.children.list.find((child) => child.texture?.key === key);
      return { key, linear: menu.textures.get(key).source[0].scaleMode === modes.LINEAR, animated: menu.tweens.getTweensOf(image).length > 0 };
    });
    return { claudiaLinear: filter === modes.LINEAR, backgrounds };
  });
  expect(result.claudiaLinear).toBe(true);
  expect(result.backgrounds).toEqual([
    { key: 'intro-church', linear: false, animated: false },
    { key: 'intro-trees-overlay', linear: false, animated: false },
  ]);
});

test('running animation uses the eight frames from img/ClaudiaRunning.jpg', async ({ page }) => {
  await openMenu(page);
  await startCountryside(page);
  const frameKeys = await page.evaluate(() => Object.keys(window.game.scene.getScene('BootScene').textures.list)
    .filter((key) => /^claudia-run[1-8]$/.test(key)).sort());
  expect(frameKeys).toEqual(Array.from({ length: 8 }, (_, index) => `claudia-run${index + 1}`));

  await page.keyboard.down('ArrowRight');
  try {
    await expect.poll(() => page.evaluate(() => window.game.scene.getScene('CountrysideScene').player.visual.texture.key))
      .toMatch(/^claudia-run[1-8]$/);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
});

test('fullscreen and sound buttons stay fixed while a level camera scrolls', async ({ page }) => {
  await openMenu(page);
  await startCountryside(page);

  await page.keyboard.down('ArrowRight');
  try {
    await page.waitForFunction(() => window.game.scene.getScene('CountrysideScene').cameras.main.scrollX > 0, null, { timeout: 10_000 });
  } finally {
    await page.keyboard.up('ArrowRight');
  }

  const controls = await page.evaluate(() => {
    const scene = window.game.scene.getScene('CountrysideScene');
    return {
      cameraScrollX: scene.cameras.main.scrollX,
      buttons: [scene.fullscreenButton, scene.audioButton].map((button) => ({
        x: button.x,
        y: button.y,
        scrollFactorX: button.scrollFactorX,
        scrollFactorY: button.scrollFactorY,
      })),
    };
  });

  expect(controls.cameraScrollX).toBeGreaterThan(0);
  expect(controls.buttons).toEqual([
    { x: 798, y: 41, scrollFactorX: 0, scrollFactorY: 0 },
    { x: 851, y: 41, scrollFactorX: 0, scrollFactorY: 0 },
  ]);
});

test('F toggles fullscreen on and off', async ({ page }) => {
  await openMenu(page);
  await page.keyboard.press('f');
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === document.documentElement)).toBe(true);
  await page.keyboard.press('f');
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
});

test('selecting a level requests fullscreen', async ({ page }) => {
  await openMenu(page);
  await clickCanvasPoint(page, FIRST_LEVEL_POINT);
  await waitForScene(page, 'LevelIntroScene');
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === document.documentElement)).toBe(true);
});

test('main menu shows all registered level choices without a separate Play control', async ({ page }) => {
  await openMenu(page);

  const labels = await visibleLabels(page, MENU_SCENE);
  for (const level of LEVELS) {
    expect(labelForLevel(labels, level), `Missing menu choice for ${level.name}`).toBeTruthy();
  }
  expect(labels.some((label) => /\b(?:PLAY|CONTINUE)\b/i.test(label.text))).toBe(false);
  const buttonLayout = await page.evaluate(() => {
    const scene = game.scene.getScene('MenuScene');
    return scene.children.list.filter((child) => child.type === 'Container' && child.label)
      .map((child) => ({
        text: child.label.text,
        x: child.x,
        y: child.y,
        width: child.width,
        height: child.height,
      }));
  });
  const levels = buttonLayout.filter((item) => LEVELS.some((level) => level.shortName === item.text));
  expect(levels).toHaveLength(LEVELS.length);
  expect(levels.map(({ text }) => text)).toEqual([
    'Patio', 'La Plaza', 'Pavo Real', 'Romería', 'Examen de Mates', 'Capea', 'Mamá', 'Nivel Secreto',
  ]);
  expect(new Set(levels.map(({ width }) => width)).size).toBe(1);
  expect(new Set(levels.map(({ height }) => height)).size).toBe(1);
  expect(levels.map(({ x, y }) => [x, y])).toEqual([
    [160, 215], [460, 215], [160, 285], [460, 285],
    [160, 355], [460, 355], [160, 425], [460, 425],
  ]);
  const credits = buttonLayout.find((item) => item.text.includes('CRÉDITOS'));
  expect(credits).toMatchObject({ x: 160, width: levels[0].width });
  const portraits = await page.evaluate(() => window.game.scene.getScene('MenuScene').children.list
    .flatMap((card) => card.type === 'Container' ? card.list : [])
    .filter((child) => child.type === 'Image' && child.texture.key !== 'claudia-ajalvir-enemy-menu-bull')
    .length);
  expect(portraits).toBeGreaterThanOrEqual(9);
  const heroine = await page.evaluate(() => {
    const image = window.game.scene.getScene('MenuScene').children.list.find((child) => child.texture?.key === 'claudia-wave');
    return image ? { x: image.x, visible: image.visible, width: image.displayWidth } : null;
  });
  expect(heroine).toMatchObject({ x: 790, visible: true });
  expect(heroine.width).toBeGreaterThan(180);
  expect(labels.some((label) => /\bLOCKED\b|🔒/i.test(label.text))).toBe(false);
});

test('credits page shows the family dedication and returns to the main menu', async ({ page }) => {
  await openMenu(page);
  const creditsButton = await page.evaluate(() => {
    const button = game.scene.getScene('MenuScene').children.list
      .find((child) => child.label?.text.includes('CRÉDITOS'));
    return button && { x: button.x, y: button.y };
  });
  expect(creditsButton).toEqual({ x: 160, y: 486 });
  await clickCanvasPoint(page, creditsButton);
  await waitForScene(page, 'CreditsScene');

  const credits = await page.evaluate(() => {
    const scene = game.scene.getScene('CreditsScene');
    return {
      dedication: scene.children.list.find((child) => child.text?.includes('Hecho por papá'))?.text,
      characters: scene.children.list.filter((child) => [
        'claudia-wave', 'mum-wave', 'dad-wave', 'dog-running-sheet',
      ]
        .includes(child.texture?.key)).map((child) => child.texture.key),
      backButton: scene.children.list.find((child) => child.label?.text.includes('VOLVER'))?.label.text,
    };
  });
  expect(credits.dedication).toBe('Hecho por papá en 2026. ¡Feliz Cumpleaños!');
  expect(credits.characters).toEqual(expect.arrayContaining([
    'claudia-wave', 'mum-wave', 'dad-wave', 'dog-running-sheet',
  ]));
  expect(credits.backButton).toContain('VOLVER');

  const returnButton = await page.evaluate(() => {
    const button = game.scene.getScene('CreditsScene').children.list
      .find((child) => child.label?.text.includes('VOLVER'));
    return button && { x: button.x, y: button.y };
  });
  expect(returnButton).toBeTruthy();
  await clickCanvasPoint(page, returnButton);
  await waitForScene(page, MENU_SCENE);
});

for (const level of LEVELS) {
  test(`level select starts ${level.name} with a fresh save`, async ({ page }) => {
    await openMenu(page);
    await clickLevelChoice(page, level);
    await continueIntro(page);
    await waitForScene(page, level.scene);
  });
}

test('selecting Square starts it and ArrowRight moves the player', async ({ page }) => {
  await openMenu(page);
  await clickLevelChoice(page, LEVELS.find((level) => level.id === 'square'));
  await continueIntro(page);
  await waitForScene(page, 'SquareScene');
  await waitForPlayer(page, 'SquareScene');

  const { x: initialX } = await playerSnapshot(page, 'SquareScene');
  await page.keyboard.down('ArrowRight');
  try {
    await page.waitForFunction((x) => window.game.scene.getScene('SquareScene').player.x > x + 20, initialX);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
});

test('Z fires a player projectile through keyboard input', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openMenu(page);
  await startCountryside(page);

  const initialCount = await activeProjectileCount(page);
  expect(initialCount, 'CountrysideScene must expose a readable projectiles group').not.toBeNull();

  await page.keyboard.down('z');
  try {
    await expect.poll(activeProjectileCount.bind(null, page)).toBeGreaterThan(initialCount);
    await page.waitForTimeout(800);
  } finally {
    await page.keyboard.up('z');
  }
  expect(errors).toEqual([]);
});

test('Escape opens the pause overlay and Escape resumes gameplay', async ({ page }) => {
  await openMenu(page);
  await startCountryside(page);

  await page.keyboard.press('Escape');
  await expect.poll(() => pauseSnapshot(page)).toEqual({ paused: true, overlay: true });

  await page.keyboard.press('Escape');
  await expect.poll(() => pauseSnapshot(page)).toEqual({ paused: false, overlay: false });
  await waitForScene(page, COUNTRYSIDE_SCENE);
});

test('DOWN toggles crouch without repeating while held', async ({ page }) => {
  await openMenu(page);
  await startCountryside(page);

  const { height: standingHeight } = await playerSnapshot(page);
  expect(standingHeight).toBeGreaterThan(0);

  await page.keyboard.down('ArrowDown');
  try {
    await expect.poll(async () => (await playerSnapshot(page)).height)
      .toBeLessThan(standingHeight - 1);
    await page.waitForTimeout(500);
    expect((await playerSnapshot(page)).height).toBeLessThan(standingHeight - 1);
  } finally {
    await page.keyboard.up('ArrowDown');
  }

  await page.waitForTimeout(300);
  expect((await playerSnapshot(page)).height).toBeLessThan(standingHeight - 1);
  await page.keyboard.press('ArrowDown', { delay: 150 });
  await expect.poll(async () => (await playerSnapshot(page)).height)
    .toBeGreaterThanOrEqual(standingHeight - 1);
});

test('jump works when pressed while crouched', async ({ page }) => {
  await openMenu(page);
  await startCountryside(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    scene.enemies.getChildren().forEach((enemy) => { enemy.body.enable = false; });
    // Open ground lets the player expand after launching from the crouched pose.
    scene.player.respawn(300, 450);
  });
  await page.waitForFunction(() => {
    const player = game.scene.getScene('CountrysideScene').player;
    return player.body.blocked.down || player.body.touching.down;
  });
  await page.keyboard.down('ArrowDown');
  await expect.poll(async () => (await playerSnapshot(page)).height).toBe(62);
  await page.keyboard.up('ArrowDown');
  await page.keyboard.down('Space');
  try {
    await page.waitForFunction(() => {
      const player = game.scene.getScene('CountrysideScene').player;
      return player.body.velocity.y < -700;
    });
    await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').player.body.height)).toBe(106);
    await page.waitForFunction(() => game.scene.getScene('CountrysideScene').player.body.bottom < 300);
  } finally {
    await page.keyboard.up('Space');
    await page.keyboard.up('ArrowDown');
  }
});

test('touch movement stick replaces directional buttons and keeps action buttons', async ({ page }) => {
  await openMenu(page, '/?touch=1');
  await startCountryside(page);
  const stick = page.locator('[data-input="stick"]');
  const box = await stick.boundingBox();
  expect(box).toBeTruthy();
  expect(box.width).toBeGreaterThan(100);
  await expect(stick).toHaveAttribute('aria-label', /move left or right, up to jump, down to crouch/);
  for (const input of ['shoot', 'dog']) await expect(page.locator(`[data-input="${input}"]`)).toBeVisible();
  for (const input of ['left', 'right', 'jump', 'crouch']) {
    await expect(page.locator(`[data-input="${input}"]`)).toHaveCount(0);
  }
});

test.describe('touch controls', () => {
  test.use({ hasTouch: true });

  test('?touch=1 exposes the stick and action controls; stick RIGHT moves the player', async ({ page }) => {
    await openMenu(page, '/?touch=1');
    await startCountryside(page);

    const stick = page.locator('[data-input="stick"]');
    const stickBox = await stick.boundingBox();
    if (!stickBox) throw new Error('The movement stick has no bounding box.');
    for (const input of ['shoot', 'dog']) await expect(page.locator(`[data-input="${input}"]`)).toBeVisible();

    const { x: initialX } = await playerSnapshot(page);
    const cdp = await page.context().newCDPSession(page);
    const centerX = stickBox.x + stickBox.width / 2;
    const centerY = stickBox.y + stickBox.height / 2;
    const touchPoint = {
      x: centerX,
      y: centerY,
      id: 1,
    };
    const rightPoint = { ...touchPoint, x: centerX + stickBox.width * 0.3 };

    try {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [touchPoint],
      });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [rightPoint],
      });
      await waitForPlayerX(page, initialX + 20);
      const shootBox = await page.locator('[data-input="shoot"]').boundingBox();
      const shootPoint = {
        x: shootBox.x + shootBox.width / 2,
        y: shootBox.y + shootBox.height / 2,
        id: 2,
      };
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [rightPoint, shootPoint],
      });
      await page.waitForFunction(() => game.scene.getScene('CountrysideScene').playerProjectiles.countActive(true) > 0);
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    }
  });
});
