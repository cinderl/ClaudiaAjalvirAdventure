import { test, expect } from '@playwright/test';

test.describe('mobile browser menus', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });

  test('long-press and selection gestures are suppressed across the game surface', async ({ page }) => {
    await page.goto('/?touch=1');
    await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));

    const state = await page.evaluate(() => {
      const targets = [
        document.documentElement,
        document.body,
        document.querySelector('#game-shell'),
        document.querySelector('#game-container'),
        document.querySelector('canvas'),
        document.querySelector('#touch-controls'),
      ];
      const events = targets.map((target) => {
        const prevented = {};
        for (const type of ['contextmenu', 'selectstart', 'dragstart']) {
          const event = new Event(type, { bubbles: true, cancelable: true });
          target.dispatchEvent(event);
          prevented[type] = event.defaultPrevented;
        }
        return prevented;
      });
      const styles = targets.map((target) => {
        const style = getComputedStyle(target);
        return { touchAction: style.touchAction, userSelect: style.userSelect };
      });
      return { events, styles };
    });

    expect(state.events.every((events) => events.contextmenu && events.selectstart && events.dragstart)).toBe(true);
    expect(state.styles.every((style) => style.touchAction === 'none' && style.userSelect === 'none')).toBe(true);

    await page.evaluate(() => {
      window.menuEvents = [];
      window.addEventListener('contextmenu', (event) => window.menuEvents.push(event.defaultPrevented));
    });
    const box = await page.locator('canvas').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.75, { button: 'right' });
    await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.75, { button: 'right' });
    expect(await page.evaluate(() => window.menuEvents)).toEqual([true, true]);
    expect(await page.evaluate(() => window.getSelection()?.toString() || '')).toBe('');
  });
});
