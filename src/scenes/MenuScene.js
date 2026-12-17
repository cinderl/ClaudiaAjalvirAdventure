import { GAME_HEIGHT, GAME_WIDTH } from '../core/constants.js';
import { LEVELS, getLevelIndex } from '../levels/registry.js';
import { runState } from '../core/services.js';
import { addAudioButton, addFullscreenButton, addTitle, button, panel, requestFullscreen, text } from '../ui/widgets.js';
import { prepareEnemyThumbnailTextures } from '../entities/enemies.js';

/** Arcade title screen, level selector and controls guide. */
export class MenuScene extends Phaser.Scene {
  constructor() { super('MenuScene'); }

  create() {
    this.starting = false;
    this.audio = this.registry.get('audio');
    const save = this.registry.get('store').snapshot();
    // Layer the transparent trees and square over the church.
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'intro-church').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setDepth(-100);
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'intro-trees-overlay').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setDepth(-99);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x17223b, 0.28).setDepth(-98);
    addTitle(this, "CLAUDIA'S", 'AJALVIR ADVENTURE');
    text(this, GAME_WIDTH / 2, 160, 'A little spark. A big adventure.', 17, { color: '#fff5d6' });
    this.tweens.add({ targets: this.children.list.filter((child) => child.type === 'Text' && child.y === 67), y: 61, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    const heroine = this.add.image(790, 474, 'claudia-wave').setOrigin(0.5, 1);
    heroine.setScale(250 / heroine.height).setDepth(4);
    this.tweens.add({ targets: heroine, y: 468, angle: { from: -1.2, to: 1.2 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    const enemyArt = prepareEnemyThumbnailTextures(this);
    const factoryBackdrop = this.add.graphics();
    factoryBackdrop.fillGradientStyle(0x234355, 0x234355, 0x172b3a, 0x172b3a, 1);
    factoryBackdrop.fillRect(0, 0, 320, 120);
    for (const [x, width, height] of [[0, 70, 62], [58, 74, 83], [129, 65, 55], [190, 75, 93], [262, 58, 70]]) {
      factoryBackdrop.fillStyle(0x405563).fillRect(x, 120 - height, width, height);
      factoryBackdrop.fillStyle(0xf3b844, 0.8);
      for (let wx = x + 12; wx < x + width - 8; wx += 20) {
        for (let wy = 120 - height + 12; wy < 112; wy += 19) factoryBackdrop.fillRect(wx, wy, 6, 7);
      }
    }
    factoryBackdrop.fillStyle(0x386d70).fillRect(0, 108, 320, 12);
    factoryBackdrop.generateTexture('menu-factory-backdrop', 320, 120);
    factoryBackdrop.destroy();

    const artByLevel = {
      square: [{ key: 'intro-church' }, { key: 'intro-trees-overlay' }],
      peacock: [{ key: 'intro-church' }, { key: 'intro-trees-overlay' }, { key: enemyArt.peacock, sprite: true }],
      school: [{ key: 'school-background' }, { key: enemyArt.teacher, sprite: true }],
      bullring: [{ key: 'bullring-background' }, { key: enemyArt.bull, sprite: true }],
      home: [{ key: 'home-background' }, { key: enemyArt.mum, sprite: true }],
      countryside: [{ key: 'countryside-background' }],
      patio: [{ key: 'patio-background' }, { key: enemyArt.dad, sprite: true }],
      factory: [{ key: 'menu-factory-backdrop' }, { key: enemyArt.robot, sprite: true }],
    };
    const levelButtonWidth = 260;
    const levelButtonLeft = 30;
    const levelColumnGap = 40;
    const positions = LEVELS.map((_, index) => [
      levelButtonLeft + levelButtonWidth / 2 + (index % 2) * (levelButtonWidth + levelColumnGap),
      215 + Math.floor(index / 2) * 70,
    ]);
    LEVELS.forEach((level, index) => {
      const [x, y] = positions[index];
      const card = button(this, x, y, level.shortName, () => this.startLevel(level.id), {
        width: levelButtonWidth, height: 62, fontSize: 14, color: index % 2 === 0 ? 0x4385be : 0x536b7c,
      });
      const imageWidth = 64;
      const imageHeight = 48;
      const art = artByLevel[level.id] || [];
      art.forEach(({ key, sprite }) => {
        const image = this.add.image(-94, 0, key);
        if (sprite) {
          const source = this.textures.get(key).getSourceImage();
          const scale = Math.min(48 / source.width, 50 / source.height);
          image.setDisplaySize(source.width * scale, source.height * scale);
          image.setPosition(-94, 0);
        } else {
          const source = this.textures.get(key).getSourceImage();
          const cropWidth = Math.min(source.width, source.height * imageWidth / imageHeight);
          const cropHeight = Math.min(source.height, source.width * imageHeight / imageWidth);
          image.setCrop((source.width - cropWidth) / 2, (source.height - cropHeight) / 2, cropWidth, cropHeight);
          image.setDisplaySize(imageWidth, imageHeight);
        }
        card.addAt(image, card.list.indexOf(card.label));
      });
      card.label.setPosition(-48, 0).setOrigin(0, 0.5).setAlign('left').setWordWrapWidth(178, true);
    });

    button(this, levelButtonLeft + levelButtonWidth / 2, 486, '★  CRÉDITOS', () => {
      this.audio.unlock();
      this.scene.start('CreditsScene');
    }, { width: levelButtonWidth, height: 42, fontSize: 16, color: 0x536b7c });

    text(this, 26, 516, 'From Dad to Claudia · 2026', 11, { originX: 0, strokeThickness: 2, color: '#fff5d6' });
    text(this, 260, 516, '← → MOVE  ·  ↑ / SPACE JUMP  ·  ↓ CROUCH  ·  Z STAR  ·  X DOG  ·  ESC PAUSE  ·  Touch controls on mobile', 11, { originX: 0, strokeThickness: 2, color: '#fff5d6' });
    text(this, 934, 530, `BEST  ${String(Math.max(0, ...Object.values(save.bestScores))).padStart(6, '0')}`, 11, { originX: 1, strokeThickness: 2 });
    addAudioButton(this);
    addFullscreenButton(this);
    this.audio.startMusic('countryside');
    this.events.once('shutdown', () => {
      this.audio.stopMusic();
    });
  }

  startLevel(id) {
    if (this.starting) return;
    this.starting = true;
    requestFullscreen();
    this.audio.unlock();
    const store = this.registry.get('store');
    const saved = store.snapshot();
    store.patch({ lastLevel: id, checkpoints: { ...saved.checkpoints, [id]: 0 } });
    const index = getLevelIndex(id);
    runState.reset();
    this.cameras.main.fadeOut(240, 20, 30, 50);
    this.time.delayedCall(250, () => this.scene.start(LEVELS[index].scene, { levelId: id, restart: true }));
  }
}
