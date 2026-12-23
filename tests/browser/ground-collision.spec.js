import { test, expect } from '@playwright/test';
import { continueIntro } from './intro-helpers.js';

async function start(page, level = 'CountrysideScene') {
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate((key) => game.scene.getScene('MenuScene').startLevel(key === 'FactoryScene' ? 'factory' : 'countryside'), level);
  await continueIntro(page);
  await page.waitForFunction((key) => game.scene.isActive(key) && game.scene.getScene(key).player.body.blocked.down, level);
}

async function trackPlayer(page, level) {
  await page.evaluate((key) => {
    const scene = game.scene.getScene(key);
    scene.collisionSamples = [];
    scene.events.on('postupdate', () => {
      const player = scene.player;
      scene.collisionSamples.push({ x: player.x, y: player.y, bottom: player.body.bottom, health: scene.health, velocityY: player.body.velocity.y });
    });
  }, level);
}

test('crouch resizing keeps Claudia anchored on a solid elevated platform', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    const platform = scene.solids.getChildren().find((block) => block.x === 560 && block.oneWay);
    scene.player.respawn(650, platform.body.top);
  });
  await page.waitForFunction(() => {
    const player = game.scene.getScene('CountrysideScene').player;
    return player.body.blocked.down || player.body.touching.down;
  });
  await trackPlayer(page, 'CountrysideScene');
  for (let i = 0; i < 4; i++) {
    await page.keyboard.down('ArrowDown');
    await page.waitForTimeout(120);
    await page.keyboard.up('ArrowDown');
    await page.waitForTimeout(120);
  }
  const samples = await page.evaluate(() => game.scene.getScene('CountrysideScene').collisionSamples);
  const platformTop = await page.evaluate(() => game.scene.getScene('CountrysideScene').solids.getChildren().find((block) => block.x === 560 && block.oneWay).body.top);
  expect(Math.max(...samples.map((s) => s.bottom))).toBeLessThanOrEqual(platformTop + 0.5);
  expect(Math.min(...samples.map((s) => s.health))).toBe(5);
});

test('jumping through a platform from below lands on top and stays there', async ({ page }) => {
  test.setTimeout(30000);
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    scene.enemies.getChildren().forEach((enemy) => { enemy.body.enable = false; });
    scene.player.respawn(650, 486);
  });
  await page.waitForFunction(() => {
    const player = game.scene.getScene('CountrysideScene').player;
    return player.body.blocked.down && Math.abs(player.body.bottom - 486) < 1;
  });
  await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    const platform = scene.solids.getChildren().find((block) => block.x === 560 && block.oneWay);
    const player = scene.player;
    scene.platformLandingTest = { minBottom: player.body.bottom, landed: false };
    scene.events.on('postupdate', () => {
      scene.platformLandingTest.minBottom = Math.min(scene.platformLandingTest.minBottom, player.body.bottom);
      if (scene.platformLandingTest.minBottom < platform.body.bottom - 2 && player.body.velocity.y >= 0 && Math.abs(player.body.bottom - platform.body.top) < 1) {
        scene.platformLandingTest.landed = true;
      }
    });
    player.setVelocityY(-620);
  });
  await page.waitForFunction(() => game.scene.getScene('CountrysideScene').platformLandingTest.landed, null, { timeout: 7000 });
  const landing = await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    const platform = scene.solids.getChildren().find((block) => block.x === 560 && block.oneWay);
    return { ...scene.platformLandingTest, bottom: scene.player.body.bottom, platformTop: platform.body.top };
  });
  expect(landing.minBottom).toBeLessThan(landing.platformTop);
  expect(Math.abs(landing.bottom - landing.platformTop)).toBeLessThan(1);
  await page.waitForTimeout(700);
  const settled = await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    const platform = scene.solids.getChildren().find((block) => block.x === 560 && block.oneWay);
    return { bottom: scene.player.body.bottom, platformTop: platform.body.top, blocked: scene.player.body.blocked.down || scene.player.body.touching.down };
  });
  expect(settled.blocked).toBe(true);
  expect(Math.abs(settled.bottom - settled.platformTop)).toBeLessThan(1);
});

for (const [level, x, platformX, platformY] of [
  ['FactoryScene', 500, 450, 330],
]) {
  test(`${level}: crouch-jump through a close overhead platform and land on it`, async ({ page }) => {
    test.setTimeout(45000);
    await start(page, level);
    await page.evaluate((key) => {
      const scene = game.scene.getScene(key);
      scene.enemies.getChildren().forEach((enemy) => { enemy.body.enable = false; });
    }, level);
    await page.keyboard.press('ArrowDown', { delay: 150 });
    await expect.poll(() => page.evaluate((key) => game.scene.getScene(key).player.crouched, level)).toBe(true);
    await page.evaluate(({ key, x }) => {
      const player = game.scene.getScene(key).player;
      player.body.reset(x, level === 'CountrysideScene' ? 486 : 450);
      player.setVelocity(0, 0);
    }, { key: level, x });
    await page.waitForFunction((key) => game.scene.getScene(key).player.body.blocked.down, level);
    await page.keyboard.down('Space');
    try {
      await page.waitForFunction(({ key, top }) => game.scene.getScene(key).player.body.bottom < top - 2, { key: level, top: platformY }, { timeout: 12000 });
    } finally {
      await page.keyboard.up('Space');
    }
    await page.waitForFunction(({ key, x, top }) => {
      const scene = game.scene.getScene(key);
      const platform = scene.solids.getChildren().find((block) => block.x === x && block.y === top);
      const body = scene.player.body;
      return Math.abs(body.bottom - platform.body.top) < 1 && (body.blocked.down || body.touching.down);
    }, { key: level, x: platformX, top: platformY }, { timeout: 12000 });
    const state = await page.evaluate((key) => {
      const player = game.scene.getScene(key).player;
    return { bottom: player.body.bottom, crouched: player.crouched };
    }, level);
  expect(state.bottom).toBeCloseTo(platformY, 0);
    expect(state.crouched).toBe(false);
  });
}

test('a short crouch-jump below a high platform passes back down without side collision', async ({ page }) => {
  test.setTimeout(45000);
  await start(page);
  await page.keyboard.press('ArrowDown', { delay: 150 });
  await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').player.crouched)).toBe(true);
  await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    scene.enemies.getChildren().forEach((enemy) => { enemy.body.enable = false; });
    const player = scene.player;
    player.body.reset(1200, 486);
    player.setVelocity(0, 0);
    scene.shortJumpSamples = [];
    scene.events.on('postupdate', () => {
      const body = player.body;
      scene.shortJumpSamples.push({ bottom: body.bottom, blockedSide: body.blocked.left || body.blocked.right, blockedUp: body.blocked.up });
    });
  });
  await page.waitForFunction(() => game.scene.getScene('CountrysideScene').player.body.blocked.down);
  await page.keyboard.down('Space');
  await page.waitForFunction(() => game.scene.getScene('CountrysideScene').player.body.velocity.y < -700);
  await page.keyboard.up('Space');
  await page.waitForFunction(() => {
    const body = game.scene.getScene('CountrysideScene').player.body;
      return body.blocked.down && Math.abs(body.bottom - 486) < 1;
  }, null, { timeout: 12000 });
  const samples = await page.evaluate(() => game.scene.getScene('CountrysideScene').shortJumpSamples);
  expect(Math.min(...samples.map((sample) => sample.bottom))).toBeLessThan(440);
  expect(Math.min(...samples.map((sample) => sample.bottom))).toBeGreaterThan(290);
  expect(samples.every((sample) => !sample.blockedSide && !sample.blockedUp)).toBe(true);
});

test('a solid tunnel ceiling still blocks a crouch-jump from below', async ({ page }) => {
  test.setTimeout(40000);
  await start(page, 'FactoryScene');
  await page.keyboard.press('ArrowDown', { delay: 150 });
  await expect.poll(() => page.evaluate(() => game.scene.getScene('FactoryScene').player.crouched)).toBe(true);
  await page.evaluate(() => {
    const scene = game.scene.getScene('FactoryScene');
    scene.enemies.getChildren().forEach((enemy) => { enemy.body.enable = false; });
    scene.player.body.reset(2050, 450);
    scene.player.setVelocity(0, 0);
  });
  await page.waitForFunction(() => game.scene.getScene('FactoryScene').player.body.blocked.down);
  await page.keyboard.down('Space');
  try {
    await page.waitForFunction(() => game.scene.getScene('FactoryScene').player.body.blocked.up, null, { timeout: 8000 });
  } finally {
    await page.keyboard.up('Space');
  }
  const state = await page.evaluate(() => {
    const player = game.scene.getScene('FactoryScene').player;
    return { top: player.body.top, crouched: player.crouched };
  });
  expect(state.top).toBeGreaterThanOrEqual(371);
  expect(state.crouched).toBe(true);
});

test('walking while crouched under a tunnel keeps the body below the ceiling and above ground', async ({ page }) => {
  test.setTimeout(50000);
  await start(page, 'FactoryScene');
  await page.evaluate(() => {
    const scene = game.scene.getScene('FactoryScene');
    // Keep unrelated enemy knockback from interrupting this tunnel test.
    scene.enemies.getChildren().forEach((enemy) => { enemy.body.enable = false; });
    scene.player.respawn(1930, 450);
  });
  await page.waitForFunction(() => game.scene.getScene('FactoryScene').player.body.blocked.down);
  await page.keyboard.down('ArrowDown');
  await page.keyboard.down('ArrowRight');
  try {
    await page.waitForFunction(() => game.scene.getScene('FactoryScene').player.x > 2050, null, { timeout: 12000 });
    await page.keyboard.up('ArrowDown');
    await page.keyboard.press('ArrowDown', { delay: 150 });
    await page.waitForTimeout(250);
    const state = await page.evaluate(() => {
      const p = game.scene.getScene('FactoryScene').player;
    return { crouched: p.crouched, bottom: p.body.bottom, height: p.body.height };
    });
    expect(state.crouched).toBe(true);
    expect(state.height).toBe(62);
    expect(state.bottom).toBeLessThanOrEqual(450.5);
    await page.waitForFunction(() => game.scene.getScene('FactoryScene').player.x > 2240, null, { timeout: 15000 });
    await page.keyboard.up('ArrowRight');
  await expect.poll(() => page.evaluate(() => game.scene.getScene('FactoryScene').player.crouched)).toBe(false);
  } finally {
    await page.keyboard.up('ArrowDown');
    await page.keyboard.up('ArrowRight');
  }
});

test('changing pose while standing on a moving platform preserves the landing', async ({ page }) => {
  test.setTimeout(40000);
  await start(page, 'FactoryScene');
  await page.evaluate(() => {
    const s = game.scene.getScene('FactoryScene');
    const platform = s.movingPlatforms[0];
    // Fix the platform briefly to make the landing and resize deterministic.
    platform.moving = { ...platform.moving, distance: 0 };
    platform.body.setVelocity(0, 0);
    s.player.respawn(platform.x + platform.width / 2, platform.y - 4);
  });
  await page.waitForFunction(() => game.scene.getScene('FactoryScene').player.body.touching.down || game.scene.getScene('FactoryScene').player.body.blocked.down);
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(200);
  await page.keyboard.up('ArrowDown');
  await page.waitForTimeout(250);
  const state = await page.evaluate(() => {
    const s = game.scene.getScene('FactoryScene');
    return { bottom: s.player.body.bottom, platformTop: s.movingPlatforms[0].body.top, health: s.health };
  });
  expect(Math.abs(state.bottom - state.platformTop)).toBeLessThan(1);
  expect(state.health).toBe(5);
});

test('moving platform stays within its intended path without extreme velocities', async ({ page }) => {
  await start(page, 'FactoryScene');
  const positions = await page.evaluate(async () => {
    const scene = game.scene.getScene('FactoryScene');
    const platform = scene.movingPlatforms[0];
    const readings = [];
    await new Promise((resolve) => {
      const sample = () => {
        readings.push({ y: platform.y, velocity: platform.body.velocity.y });
        if (readings.length >= 20) {
          scene.events.off('postupdate', sample);
          resolve();
        }
      };
      scene.events.on('postupdate', sample);
    });
    return { readings, startY: platform.startY, distance: platform.moving.distance, period: platform.moving.period };
  });
  const peak = 2 * Math.PI * positions.distance * 1000 / positions.period;
  expect(Math.max(...positions.readings.map((reading) => Math.abs(reading.velocity)))).toBeLessThanOrEqual(peak + 0.1);
  expect(Math.max(...positions.readings.map((reading) => Math.abs(reading.y - positions.startY)))).toBeLessThanOrEqual(positions.distance + 5);
});

test('touch crouch and jump do not push Claudia below solid ground', async ({ browser }) => {
  test.setTimeout(40000);
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto('/?touch=1');
    await page.waitForFunction(() => game.scene.isActive('MenuScene'));
    await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('countryside'));
    await continueIntro(page);
    await page.waitForFunction(() => game.scene.isActive('CountrysideScene') && game.scene.getScene('CountrysideScene').player.body.blocked.down);
    await trackPlayer(page, 'CountrysideScene');
    const cdp = await context.newCDPSession(page);
    const stick = await page.locator('[data-input="stick"]').boundingBox();
    const center = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 };
    for (const direction of ['down', 'up', 'down']) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...center, id: 1 }] });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ ...center, y: center.y + (direction === 'down' ? 1 : -1) * stick.width * 0.31, id: 1 }],
      });
      await page.waitForTimeout(200);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(850);
    }
    const samples = await page.evaluate(() => game.scene.getScene('CountrysideScene').collisionSamples);
    expect(Math.max(...samples.map((s) => s.bottom))).toBeLessThanOrEqual(486.5);
    expect(Math.min(...samples.map((s) => s.health))).toBe(5);
  } finally {
    await context.close();
  }
});

test('touch crouch toggles on each tap and jump clears it', async ({ browser }) => {
  test.setTimeout(45000);
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto('/?touch=1');
    await page.waitForFunction(() => game.scene.isActive('MenuScene'));
    await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('countryside'));
    await continueIntro(page);
    await page.waitForFunction(() => game.scene.isActive('CountrysideScene') && game.scene.getScene('CountrysideScene').player.body.blocked.down);
    const cdp = await context.newCDPSession(page);
    const stick = await page.locator('[data-input="stick"]').boundingBox();
    const center = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 };
    const tapStick = async (direction) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...center, id: 1 }] });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ ...center, y: center.y + (direction === 'down' ? 1 : -1) * stick.width * 0.31, id: 1 }],
      });
      await page.waitForTimeout(200);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const crouched = () => page.evaluate(() => game.scene.getScene('CountrysideScene').player.crouched);
    await tapStick('down');
    await expect.poll(crouched).toBe(true);
    await page.waitForTimeout(300);
    expect(await crouched()).toBe(true);
    await tapStick('down');
    await expect.poll(crouched).toBe(false);
    await tapStick('down');
    await expect.poll(crouched).toBe(true);
    await tapStick('up');
    await expect.poll(crouched).toBe(false);
  } finally {
    await context.close();
  }
});

test('stick down crouches and then up launches a higher crouch jump', async ({ browser }) => {
  test.setTimeout(45000);
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto('/?touch=1');
    await page.waitForFunction(() => game.scene.isActive('MenuScene'));
    await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('countryside'));
    await continueIntro(page);
    await page.waitForFunction(() => game.scene.isActive('CountrysideScene') && game.scene.getScene('CountrysideScene').player.body.blocked.down);
    await page.evaluate(() => {
      const player = game.scene.getScene('CountrysideScene').player;
      const setVelocityY = player.setVelocityY.bind(player);
      player.jumpImpulses = [];
      player.setVelocityY = (velocity) => {
        if (velocity < -500) player.jumpImpulses.push(velocity);
        return setVelocityY(velocity);
      };
    });

    const cdp = await context.newCDPSession(page);
    const stick = await page.locator('[data-input="stick"]').boundingBox();
    const center = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 };
    const moveStick = async (direction) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...center, id: 1 }] });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ ...center, y: center.y + (direction === 'down' ? 1 : -1) * stick.width * 0.31, id: 1 }],
      });
      await page.waitForTimeout(120);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };

    await moveStick('up');
    await page.waitForFunction(() => {
      const player = game.scene.getScene('CountrysideScene').player;
      return player.jumpImpulses.length >= 1 && (player.body.blocked.down || player.body.touching.down);
    }, null, { timeout: 5000 });
    await moveStick('down');
    await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').player.crouched)).toBe(true);
    await moveStick('up');
    await page.waitForFunction(() => game.scene.getScene('CountrysideScene').player.jumpImpulses.length >= 2);
    const impulses = await page.evaluate(() => game.scene.getScene('CountrysideScene').player.jumpImpulses);
    expect(impulses[0]).toBe(-620);
    expect(impulses[1]).toBe(-760);
    await cdp.detach();
  } finally {
    await context.close();
  }
});

for (const level of ['CountrysideScene', 'FactoryScene']) {
  test(`${level}: repeated crouch, jump and run stay above solid ground`, async ({ page }) => {
    test.setTimeout(45000);
    await start(page, level);
    await trackPlayer(page, level);
    for (let i = 0; i < 3; i++) {
      await page.keyboard.down('ArrowDown');
      await page.waitForTimeout(180);
      await page.keyboard.up('ArrowDown');
      await page.waitForTimeout(180);
      await page.keyboard.down('Space');
      await page.waitForTimeout(160);
      await page.keyboard.up('Space');
      await page.waitForFunction((key) => {
        const body = game.scene.getScene(key).player.body;
        return body.blocked.down && Math.abs(body.velocity.y) < 1;
      }, level, { timeout: 8000 });
    }
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(500);
    await page.keyboard.up('ArrowRight');
    await page.waitForTimeout(400);
    const samples = await page.evaluate((key) => game.scene.getScene(key).collisionSamples, level);
    expect(samples.length).toBeGreaterThan(10);
    expect(Math.max(...samples.map((s) => s.bottom))).toBeLessThanOrEqual(level === 'FactoryScene' ? 450.5 : 486.5);
    expect(Math.max(...samples.map((s) => s.y))).toBeLessThanOrEqual(level === 'FactoryScene' ? 450.5 : 486.5);
    expect(Math.min(...samples.map((s) => s.health))).toBe(5);
  });
}
