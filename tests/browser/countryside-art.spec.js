import { test, expect } from '@playwright/test';
import { continueIntro } from './intro-helpers.js';

async function start(page) {
  await page.goto('/');
  await page.waitForFunction(() => window.game?.scene.isActive('MenuScene'));
  await page.evaluate(() => game.scene.getScene('MenuScene').startLevel('countryside'));
  await continueIntro(page);
  await page.waitForFunction(() => game.scene.isActive('CountrysideScene'));
}

test('countryside loads supplied platform art and the new animated enemy sheets', async ({ page }) => {
  await start(page);
  const art = await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    return {
      background: scene.textures.exists('countryside-background'),
      groundTexture: scene.textures.exists('countryside-ground-art'),
      platforms: [0, 1, 2, 3].map((index) => scene.textures.exists(`countryside-platform-art-${index}`)),
       platformArtwork: [...scene.solids.getChildren(), ...scene.movers.getChildren()]
        .filter((block) => block.platformArtwork)
        .map((block) => ({ width: block.platformArtwork.displayWidth, collisionWidth: block.width, texture: block.platformArtwork.texture.key,
          artworkGrassY: block.platformArtwork.y + block.platformArtwork.displayHeight * [34 / 105, 36 / 125, 31 / 93, 33 / 131][Number(block.platformArtwork.texture.key.slice(-1))],
           collisionY: block.body.top, offsetY: block.platformSurfaceOffsetY })),
        groundArtwork: scene.solids.getChildren().filter((block) => block.groundSurfaceOffsetY)
         .map((block) => ({ authoredY: block.y, surfaceY: block.body.top, surfaceOffsetY: block.groundSurfaceOffsetY, bodyHeight: block.body.height })),
        legacyObstacles: scene.solids.getChildren().filter((block) => block.isSolid && block.y < 440 && !block.oneWay).length,
      enemies: ['hunter', 'veal', 'seal', 'peacock'].map((type) => {
        const enemy = scene.enemies.getChildren().find((item) => item.enemyType === type);
        const peacockHeadPixels = type === 'peacock' ? enemy?._textureKeys.map((key) => {
          const source = scene.textures.get(key).getSourceImage();
          const canvas = document.createElement('canvas');
          canvas.width = source.width;
          canvas.height = source.height;
          const context = canvas.getContext('2d');
          context.drawImage(source, 0, 0);
          const pixels = context.getImageData(0, 0, source.width, Math.floor(source.height * 0.45)).data;
          let count = 0;
          for (let alpha = 3; alpha < pixels.length; alpha += 4) if (pixels[alpha] > 0) count += 1;
          return count;
        }) : undefined;
        return { type: enemy?.enemyType, frames: enemy?._textureKeys.length, loaded: enemy?._textureKeys.every((key) => scene.textures.exists(key)), peacockHeadPixels };
      }),
    };
  });
  expect(art.background).toBe(true);
  expect(art.groundTexture).toBe(true);
  expect(art.platforms).toEqual([true, true, true, true]);
  expect(art.platformArtwork).toHaveLength(8);
  expect(new Set(art.platformArtwork.map(({ width }) => width)).size).toBeGreaterThan(1);
  expect(new Set(art.platformArtwork.map(({ texture }) => texture)).size).toBe(4);
  expect(art.platformArtwork.every(({ artworkGrassY, collisionY, offsetY }) => offsetY > 0 && Math.abs(artworkGrassY - collisionY) < 4)).toBe(true);
  expect(art.groundArtwork).toHaveLength(4);
  expect(art.groundArtwork.every(({ authoredY, surfaceY, surfaceOffsetY }) => surfaceOffsetY === 36 && Math.abs(surfaceY - authoredY - surfaceOffsetY) < 1)).toBe(true);
  expect(art.legacyObstacles).toBe(0);
  expect(art.enemies).toEqual([
    { type: 'hunter', frames: 8, loaded: true, peacockHeadPixels: undefined },
    { type: 'veal', frames: 8, loaded: true, peacockHeadPixels: undefined },
    { type: 'seal', frames: 8, loaded: true, peacockHeadPixels: undefined },
    { type: 'peacock', frames: 4, loaded: true, peacockHeadPixels: expect.arrayContaining([expect.any(Number)]) },
  ]);
  expect(art.enemies[3].peacockHeadPixels.every((count) => count > 15)).toBe(true);
});

test('Hunter frames are transparent around the full sprite', async ({ page }) => {
  await start(page);
  const result = await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    const hunter = scene.enemies.getChildren().find((enemy) => enemy.enemyType === 'hunter');
    return hunter._textureKeys.map((key) => {
      const source = scene.textures.get(key).getSourceImage();
      const canvas = document.createElement('canvas');
      canvas.width = source.width;
      canvas.height = source.height;
      const context = canvas.getContext('2d');
      context.drawImage(source, 0, 0);
      const pixels = context.getImageData(0, 0, source.width, source.height).data;
      let opaque = 0;
      let green = 0;
      for (let index = 0; index < pixels.length; index += 4) {
        if (pixels[index + 3] > 0) {
          opaque += 1;
          if (pixels[index + 1] > 240 && pixels[index] < 20 && pixels[index + 2] < 20) green += 1;
        }
      }
      return { opaque, green };
    });
  });
  expect(result.every(({ opaque, green }) => opaque > 100 && green === 0)).toBe(true);
});

test('Claudia fires stars directly without a separate throwing-arm overlay', async ({ page }) => {
  await start(page);
  const result = await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    const player = scene.player;
    player.setPose('idle');
    const poseBefore = player.visual.texture.key;
    player.shoot(scene.time.now);
    const star = scene.playerProjectiles.getChildren().find((shot) => shot.active && !shot.isDogAttack);
    return {
      poseBefore,
      poseAfter: player.visual.texture.key,
      hasThrowingOverlay: !!player.weapon,
      starActive: !!star,
      starSpeed: star?.body.velocity.x,
    };
  });
  expect(result.poseAfter).toBe(result.poseBefore);
  expect(result.hasThrowingOverlay).toBe(false);
  expect(result.starActive).toBe(true);
  expect(Math.abs(result.starSpeed)).toBeGreaterThan(0);
});

test('peacock tracks Claudia and throws an aimed egg; countryside storks fly by', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    scene.player.invulnerableUntil = Infinity;
    scene.player.respawn(6500, 486);
    const peacock = scene.enemies.getChildren().find((item) => item.enemyType === 'peacock');
    peacock.body.reset(6400, 440);
    peacock._attackTime = 0;
    peacock._updatePeacock(16);
    scene.peacockAttackCheck = {
      facing: peacock.facing,
      flipX: peacock.flipX,
      egg: scene.enemyProjectiles.getChildren().find((item) => item.active && item.isEgg && !item.isStorkDrop)?.texture.key,
    };
  });
  expect(await page.evaluate(() => game.scene.getScene('CountrysideScene').peacockAttackCheck)).toEqual({
    facing: 1,
    flipX: false,
    egg: 'claudia-ajalvir-enemy-egg',
  });

  expect(await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    const peacock = scene.enemies.getChildren().find((item) => item.enemyType === 'peacock');
    scene.player.respawn(peacock.x - 100, 486);
    peacock._updatePeacock(16);
    return { facing: peacock.facing, flipX: peacock.flipX };
  })).toEqual({ facing: -1, flipX: true });

  await page.evaluate(() => game.scene.getScene('CountrysideScene').spawnCountrysideStork());
  await expect.poll(() => page.evaluate(() => game.scene.getScene('CountrysideScene').enemies.getChildren().some((enemy) => enemy.enemyType === 'stork' && enemy.flyBy))).toBe(true);
});

test('player shots intercept both peacock eggs and stork drops in the countryside', async ({ page }) => {
  await start(page);
  for (const storkDrop of [false, true]) {
    await page.evaluate((isStorkDrop) => {
      const scene = game.scene.getScene('CountrysideScene');
      const x = 320, y = 180;
      const star = scene.playerProjectiles.get(x, y, 'player-star');
      const egg = scene.enemyProjectiles.get(x, y, isStorkDrop ? 'claudia-ajalvir-enemy-stork-drop' : 'claudia-ajalvir-enemy-egg');
      for (const shot of [star, egg]) {
        shot.setActive(true).setVisible(true).setPosition(x, y).setVelocity(0, 0);
        shot.enableBody(true, x, y, true, true);
        shot.body.setAllowGravity(false);
        shot.spawnedAt = scene.time.now;
      }
      egg.isEgg = true;
      egg.isStorkDrop = isStorkDrop;
      egg.isFlipFlop = false;
      egg.isBook = false;
      window.countrysideInterceptedShots = { star, egg };
    }, storkDrop);
    await expect.poll(() => page.evaluate(() => [
      window.countrysideInterceptedShots.star.active,
      window.countrysideInterceptedShots.egg.active,
    ])).toEqual([false, false]);
  }
});

test('peacock eggs pass through countryside platforms while stork drops still hit them', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const scene = game.scene.getScene('CountrysideScene');
    const platform = scene.solids.getChildren().find((block) => block.oneWay);
    const launch = (isStorkDrop) => {
      const x = platform.x + platform.width / 2;
      const y = platform.y - 18;
      const key = isStorkDrop ? 'claudia-ajalvir-enemy-stork-drop' : 'claudia-ajalvir-enemy-egg';
      const egg = scene.enemyProjectiles.get(x, y, key);
      egg.setTexture(key).setActive(true).setVisible(true).setPosition(x, y);
      egg.enableBody(true, x, y, true, true);
      egg.body.setAllowGravity(false).setSize(14, 19).setOffset(2, 2).reset(x, y);
      egg.setVelocity(0, 220);
      egg.isEgg = true;
      egg.isStorkDrop = isStorkDrop;
      egg.isFlipFlop = false;
      egg.isBook = false;
      return egg;
    };
    window.platformTest = {
      peacockEgg: launch(false),
      storkDrop: launch(true),
      platformY: platform.y,
    };
  });
  await expect.poll(() => page.evaluate(() => window.platformTest.peacockEgg.y), { timeout: 5000 })
    .toBeGreaterThan(await page.evaluate(() => window.platformTest.platformY + 25));
  const outcome = await page.evaluate(() => ({
    peacockActive: window.platformTest.peacockEgg.active,
    storkActive: window.platformTest.storkDrop.active,
  }));
  expect(outcome.peacockActive).toBe(true);
  expect(outcome.storkActive).toBe(false);
});
