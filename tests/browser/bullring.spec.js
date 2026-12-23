import { test, expect } from '@playwright/test';
import { continueIntro } from './intro-helpers.js';

async function start(page, query = '') {
  await page.goto(`/${query}`);
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('bullring'));
  await continueIntro(page);
  await page.waitForFunction(() => game.scene.isActive('BullringScene') && game.scene.getScene('BullringScene').player.body.blocked.down);
}

test('three occasional storks fly through and drop damaging eggs', async ({ page }) => {
  await start(page);
  const initial = await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    const originalCount = scene.enemies.countActive(true);
    scene.spawnStorkFlyBy();
    scene.storksSeen = new Set();
    scene.events.on('update', () => scene.enemies.getChildren().filter((enemy) => enemy.enemyType === 'stork').forEach((enemy) => scene.storksSeen.add(enemy)));
    const stork = scene.enemies.getChildren().find((enemy) => enemy.enemyType === 'stork');
    return { originalCount, flyBy: stork.flyBy, immune: stork.immuneToShots, direction: stork.facing };
  });
  expect(initial).toEqual({ originalCount: 8, flyBy: true, immune: true, direction: -1 });
  await page.waitForFunction(() => game.scene.getScene('BullringScene').enemyProjectiles.getChildren().some((shot) => shot.active && shot.isStorkDrop));
  const egg = await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    const shot = scene.enemyProjectiles.getChildren().find((item) => item.active && item.isStorkDrop);
    const velocityY = shot.body.velocity.y;
    scene.player.invulnerableUntil = 0;
    shot.body.reset(scene.player.x, scene.player.body.center.y);
    shot.setVelocity(0, 0);
    return { velocityY, texture: shot.texture.key };
  });
  expect(egg.texture).toBe('claudia-ajalvir-enemy-stork-drop');
  expect(egg.velocityY).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => game.scene.getScene('BullringScene').health)).toBe(4);
  await page.evaluate(() => { game.scene.getScene('BullringScene').player.invulnerableUntil = Infinity; });
  await expect.poll(() => page.evaluate(() => game.scene.getScene('BullringScene').storksSeen.size), { timeout: 12000 }).toBe(3);
  await page.evaluate(() => { window.firstStorks = [...game.scene.getScene('BullringScene').storksSeen]; });
  await page.waitForFunction(() => window.firstStorks.every((stork) => stork._attackTime === Infinity), null, { timeout: 12000 });
  await page.waitForFunction(() => window.firstStorks.every((stork) => !stork.active), null, { timeout: 12000 });
});

test('bullring is selectable and shots do not hurt bulls', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await expect.poll(() => page.evaluate(() => game.scene.getScene('MenuScene').children.list.some((object) => object.label?.text.includes('Bullring')))).toBe(true);
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('bullring'));
  await continueIntro(page);
  await page.waitForFunction(() => game.scene.isActive('BullringScene'));
  await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    const bull = scene.enemies.getChildren()[0];
    scene.collectibles.getChildren().forEach((item) => item.disableBody(true, true));
    bull.speed = 0;
    scene.player.respawn(660, 450);
    bull.body.reset(850, 450);
    scene.blockedShots = 0;
    const burst = scene.effects.burst.bind(scene.effects);
    scene.effects.burst = (x, y, color, count) => {
      if (color === 0xfff5d6 && count === 4) scene.blockedShots += 1;
      return burst(x, y, color, count);
    };
  });
  await page.keyboard.down('z');
  await page.waitForFunction(() => game.scene.getScene('BullringScene').blockedShots > 0, null, { timeout: 12000 });
  await page.keyboard.up('z');
  const state = await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    const bull = scene.enemies.getChildren()[0];
    return { health: bull.health, active: bull.active, immune: bull.immuneToShots, defeated: bull.isDefeated, score: scene.registry.get('run').score };
  });
  expect(state).toEqual({ health: 1, active: true, immune: true, defeated: false, score: 0 });
  expect(errors).toEqual([]);
});

test('dog attack stuns a bull for one second and reloads for three seconds', async ({ page }) => {
  await start(page, '?touch=1');
  const dogButton = page.locator('#touch-controls [data-input="dog"]');
  await expect(dogButton).toBeVisible();
  await expect(dogButton).toHaveAttribute('aria-disabled', 'false');
  expect(await dogButton.evaluate((button) => getComputedStyle(button).backgroundImage)).toContain('data:image/png');
  await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    const bull = scene.enemies.getChildren()[0];
    scene.enemies.getChildren().filter((enemy) => enemy !== bull).forEach((enemy) => enemy.setActive(false).setVisible(false));
    scene.player.respawn(300, 450);
    scene.player.facing = 1;
    bull.body.reset(850, 450);
    bull.speed = 100;
    bull.chaseRange = 1000;
    bull.setFacing(-1);
    const pooledStar = scene.playerProjectiles.get(100, 100, 'player-star');
    pooledStar.setRotation(0.7).setActive(false).setVisible(false);
  });
  await page.keyboard.press('x');
  await page.waitForFunction(() => game.scene.getScene('BullringScene').playerProjectiles.getChildren().some((shot) => shot.active && shot.isDogAttack));
  const dogMotion = await page.evaluate(() => {
    const dog = game.scene.getScene('BullringScene').playerProjectiles.getChildren().find((shot) => shot.active && shot.isDogAttack);
    return { rotation: dog.rotation, velocityY: dog.body.velocity.y };
  });
  expect(dogMotion.rotation).toBe(0);
  expect(dogMotion.velocityY).toBe(0);
  expect(await page.evaluate(() => game.scene.getScene('BullringScene').playerProjectiles.getChildren()
    .filter((shot) => shot.active).every((shot) => shot.isDogAttack))).toBe(true);
  await expect(dogButton).toHaveClass(/is-reloading/);
  await expect(dogButton).toHaveAttribute('aria-disabled', 'true');
  await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    scene.playerProjectiles.getChildren().filter((shot) => shot.isDogAttack).forEach((shot) => {
      shot.setActive(false).setVisible(false);
      shot.body.enable = false;
    });
    scene.player.dogReadyAt = 0;
    const bull = scene.enemies.getChildren()[0];
    bull.body.reset(470, 450);
    bull.setVelocityX(0);
  });
  await page.keyboard.press('x');
  await page.waitForFunction(() => {
    const scene = game.scene.getScene('BullringScene');
    const bull = scene.enemies.getChildren()[0];
    return bull.dogStunnedAt > 0;
  });
  const stunned = await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    const bull = scene.enemies.getChildren()[0];
    return {
      stunDuration: bull.stunnedUntil - bull.dogStunnedAt,
      remaining: bull.stunnedUntil - scene.time.now,
      health: bull.health,
      cooldownDuration: scene.player.dogReadyAt - scene.player.dogLaunchedAt,
      dogReadyIn: scene.player.dogReadyAt - scene.time.now,
    };
  });
  expect(stunned.stunDuration).toBeCloseTo(1000, 5);
  expect(stunned.health).toBe(1);
  expect(stunned.cooldownDuration).toBeCloseTo(3000, 5);
  expect(stunned.dogReadyIn).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => game.scene.getScene('BullringScene').enemies.getChildren()[0].body.velocity.x), { timeout: 1800 }).not.toBe(0);
  await page.waitForFunction(() => !game.scene.getScene('BullringScene').playerProjectiles.getChildren().some((shot) => shot.active && shot.isDogAttack));
  await page.evaluate(() => game.scene.getScene('BullringScene').enemies.getChildren().forEach((enemy) => {
    enemy.setActive(false).setVisible(false);
    enemy.body.enable = false;
  }));
  await page.keyboard.down('z');
  await page.waitForFunction(() => game.scene.getScene('BullringScene').playerProjectiles.getChildren().some((shot) => shot.active && !shot.isDogAttack));
  await page.keyboard.up('z');
  const starTexture = await page.evaluate(() => game.scene.getScene('BullringScene').playerProjectiles.getChildren().find((shot) => shot.active && !shot.isDogAttack).texture.key);
  expect(starTexture).toBe('player-star');
  expect(await page.evaluate(() => game.scene.getScene('BullringScene').playerProjectiles.getChildren()
    .filter((shot) => shot.active).every((shot) => !shot.isDogAttack))).toBe(true);
});

test('the supplied eight-frame bull animation preserves its collision body', async ({ page }) => {
  await start(page);
  await page.evaluate(() => game.scene.getScene('BullringScene').player.respawn(300, 450));
  const state = await page.evaluate(() => {
    const bull = game.scene.getScene('BullringScene').enemies.getChildren()[0];
    return { frames: bull._textureKeys.length, width: bull.body.width, height: bull.body.height, visualWidth: bull.width, visualHeight: bull.height, sheet: game.textures.exists('bull-running-sheet') };
  });
  expect(state).toEqual({ frames: 8, width: 78, height: 52, visualWidth: 128, visualHeight: 86, sheet: true });
  const first = await page.evaluate(() => game.scene.getScene('BullringScene').enemies.getChildren()[0].texture.key);
  await page.waitForFunction((key) => game.scene.getScene('BullringScene').enemies.getChildren()[0].texture.key !== key, first);
});

test('the supplied bullring background appears beneath the animated crowd', async ({ page }) => {
  await start(page);
  const state = await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    const panorama = scene.children.list.find((item) => item.type === 'TileSprite' && item.y === 0 && item.depth === -120);
    const crowd = scene.children.list.find((item) => item.type === 'TileSprite' && item.y === 184 && item.depth === -30);
    const ground = scene.solids.getChildren().find((item) => item.y === 450);
    return { source: game.textures.exists('bullring-background'), panorama: !!panorama && game.textures.exists('claudia.env.bullring.panorama'), crowd: !!crowd && game.textures.exists('claudia.env.bullring.stands-0'), groundAlpha: ground.alpha, groundEnabled: ground.body.enable };
  });
  expect(state).toEqual({ source: true, panorama: true, crowd: true, groundAlpha: 0, groundEnabled: true });
});

test('bulls chase from either side and stop at solid barriers', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    const bull = scene.enemies.getChildren()[0];
    scene.enemies.getChildren().slice(1).forEach((enemy) => enemy.disableBody(true, true));
    scene.player.respawn(1000, 450);
    scene.player.invulnerableUntil = Infinity;
    bull.body.reset(800, 450);
  });
  await expect.poll(() => page.evaluate(() => game.scene.getScene('BullringScene').enemies.getChildren()[0].body.velocity.x)).toBeGreaterThan(0);
  await page.evaluate(() => game.scene.getScene('BullringScene').player.respawn(650, 450));
  await expect.poll(() => page.evaluate(() => game.scene.getScene('BullringScene').enemies.getChildren()[0].body.velocity.x)).toBeLessThan(0);
  await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    scene.player.respawn(1400, 450);
    scene.enemies.getChildren()[0].body.reset(1100, 450);
  });
  await page.waitForFunction(() => {
    const scene = game.scene.getScene('BullringScene');
    return scene.enemies.getChildren()[0].body.blocked.right;
  }, null, { timeout: 12000 });
  const initial = await page.evaluate(() => game.scene.getScene('BullringScene').enemies.getChildren()[0].body.right);
  await page.waitForTimeout(1200);
  const right = await page.evaluate(() => game.scene.getScene('BullringScene').enemies.getChildren()[0].body.right);
  expect(initial).toBeLessThanOrEqual(1201);
  expect(right).toBeLessThanOrEqual(1201);
});

test('a normal jump reaches a barrier and the player can safely stay above a bull', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    const bull = scene.enemies.getChildren()[0];
    scene.enemies.getChildren().slice(1).forEach((enemy) => enemy.disableBody(true, true));
    scene.player.respawn(1140, 450);
    scene.player.invulnerableUntil = 0;
    bull.body.reset(1380, 450);
  });
  await page.waitForFunction(() => game.scene.getScene('BullringScene').player.body.blocked.down);
  await page.keyboard.down('Space');
  await page.waitForFunction(() => game.scene.getScene('BullringScene').player.body.bottom < 367, null, { timeout: 12000 });
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => {
    const player = game.scene.getScene('BullringScene').player;
    return player.body.center.x >= 1240;
  }, null, { timeout: 12000 });
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => {
    const player = game.scene.getScene('BullringScene').player;
    return player.body.blocked.down && Math.abs(player.body.bottom - 370) < 1;
  }, null, { timeout: 12000 });
  await page.keyboard.up('Space');
  await page.waitForTimeout(1500);
  const state = await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    return { health: scene.health, bottom: scene.player.body.bottom, bullLeft: scene.enemies.getChildren()[0].body.left };
  });
  expect(state.health).toBe(5);
  expect(state.bottom).toBeCloseTo(370, 0);
  expect(state.bullLeft).toBeGreaterThanOrEqual(1309);
});

for (const touch of [false, true]) {
  test(`normal ${touch ? 'touch' : 'keyboard'} jump clears an oncoming bull`, async ({ page }) => {
    await start(page, touch ? '?touch=1' : '');
    await page.evaluate(() => {
      const scene = game.scene.getScene('BullringScene');
      const bull = scene.enemies.getChildren()[0];
      scene.enemies.getChildren().slice(1).forEach((enemy) => enemy.disableBody(true, true));
      scene.player.respawn(750, 450);
      scene.player.invulnerableUntil = 0;
      bull.body.reset(885, 450);
      bull.setFacing(-1);
      bull.setVelocityX(-bull.speed);
      scene.jumpSamples = [];
      scene.events.on('postupdate', () => {
        scene.jumpSamples.push({ playerX: scene.player.body.center.x, bullX: bull.body.center.x, bottom: scene.player.body.bottom, top: bull.body.top, health: scene.health });
      });
    });
    await page.waitForFunction(() => game.scene.getScene('BullringScene').player.body.blocked.down);
    if (touch) {
      const box = await page.locator('[data-input="stick"]').boundingBox();
      const centerX = box.x + box.width / 2;
      const centerY = box.y + box.height / 2;
      await page.mouse.move(centerX, centerY - box.height * 0.31);
      await page.keyboard.down('ArrowRight');
      await page.mouse.down();
    } else {
      await page.keyboard.down('ArrowRight');
      await page.keyboard.down('Space');
    }
    await page.waitForFunction(() => {
      const scene = game.scene.getScene('BullringScene');
      return scene.player.body.center.x > scene.enemies.getChildren()[0].body.center.x;
    }, null, { timeout: 12000 });
    await page.waitForFunction(() => {
      const scene = game.scene.getScene('BullringScene');
      return scene.player.body.blocked.down && scene.jumpSamples.some((sample) => sample.bottom < 400);
    }, null, { timeout: 12000 });
    if (touch) await page.mouse.up();
    else await page.keyboard.up('Space');
    await page.keyboard.up('ArrowRight');
    const samples = await page.evaluate(() => game.scene.getScene('BullringScene').jumpSamples);
    expect(samples.some((sample) => sample.playerX > sample.bullX), JSON.stringify([samples[0], samples[Math.floor(samples.length / 2)], samples.at(-1)])).toBe(true);
    expect(Math.min(...samples.map((sample) => sample.bottom - sample.top))).toBeLessThan(-20);
    expect(Math.min(...samples.map((sample) => sample.health))).toBe(5);
  });
}

test('checkpoint persists and the arena goal completes without defeating bulls', async ({ page }) => {
  await start(page);
  await page.evaluate(() => game.scene.getScene('BullringScene').player.respawn(1505, 450));
  await expect.poll(() => page.evaluate(() => game.scene.getScene('BullringScene').checkpointIndex)).toBe(1);
  await page.reload();
  await page.waitForFunction(() => game.scene.isActive('MenuScene'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => game.scene.isActive('BullringScene'));
  expect(await page.evaluate(() => game.scene.getScene('BullringScene').player.x)).toBeGreaterThan(1490);
  await page.evaluate(() => {
    const scene = game.scene.getScene('BullringScene');
    scene.player.respawn(scene.levelData.goal.x, 450);
  });
  await page.waitForFunction(() => game.scene.isActive('LevelCompleteScene'));
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('claudia-ajalvir-save-v1')).completed)).toContain('bullring');
});
