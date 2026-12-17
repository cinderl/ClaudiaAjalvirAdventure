import { test, expect } from '@playwright/test';

test('manifest provides landscape fullscreen launch and valid icons', async ({ page, request }) => {
  const response = await request.get('/manifest.webmanifest');
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest).toMatchObject({ display: 'fullscreen', orientation: 'landscape', start_url: './', scope: './' });
  expect(manifest.icons.some((icon) => icon.src === 'favicon.png' && icon.sizes === '1024x1024')).toBe(true);
  for (const icon of manifest.icons) {
    const image = await request.get(`/${icon.src}`);
    expect(image.ok()).toBe(true);
    expect(image.headers()['content-type']).toContain('image/png');
  }
  const favicon = await request.get('/favicon.png');
  expect(favicon.ok()).toBe(true);
  expect(favicon.headers()['content-type']).toContain('image/png');
  await page.goto('/');
  await page.waitForFunction(() => game.scene.isActive('MenuScene'));
  expect(await page.evaluate(() => game.scene.getScene('MenuScene').children.list.some((child) => child.text === 'From Dad to Claudia · 2026'))).toBe(true);
});

test('installed assets and Phaser work offline after an online visit', async ({ browser }) => {
  test.setTimeout(60000);
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await page.goto('/');
    await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(async () => {
      const keys = await caches.keys();
      const cache = await caches.open(keys.find((key) => key.startsWith('claudia-adventure-')));
      return Boolean(await cache.match('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js'));
    });
    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
    expect(await page.locator('canvas').count()).toBe(1);
  } finally {
    await context.close();
  }
});
