import { GAME_HEIGHT, GAME_WIDTH } from '../core/constants.js';
import { getLevel, getNextLevel } from '../levels/registry.js';
import { runState } from '../core/services.js';
import { addAudioButton, addFullscreenButton, button, panel, text } from '../ui/widgets.js';

class OverlayScene extends Phaser.Scene {
  constructor(key) { super(key); }
  createOverlay() {
    this.audio = this.registry.get('audio');
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0d1426, 0.76).setOrigin(0);
    this.controls?.clear();
    this.cameras.main.fadeIn(150, 13, 20, 38);
  }
  goMenu() {
    this.stopLevel();
    this.scene.start('MenuScene');
  }
  stopLevel() {
    if (this.levelKey) this.scene.stop(this.levelKey);
  }
  restartLevel() {
    runState.retryLevel();
    this.stopLevel();
    const level = getLevel(this.levelId);
    this.scene.start(level.scene, { levelId: this.levelId, restart: true });
  }
}

export class PauseScene extends OverlayScene {
  constructor() { super('PauseScene'); }
  init(data) { this.levelKey = data.levelKey; this.levelId = data.levelId; }
  create() {
    this.createOverlay();
    panel(this, 270, 98, 420, 352);
    text(this, 480, 150, 'ADVENTURE PAUSED', 31, { color: '#ffd166' });
    text(this, 480, 190, 'The countryside can wait.', 16);
    button(this, 480, 245, '▶  KEEP PLAYING', () => this.resume(), { color: 0x4385be });
    button(this, 480, 315, '↻  RESTART LEVEL', () => this.restartLevel(), { color: 0x536b7c, fontSize: 19 });
    button(this, 480, 383, '⌂  MAIN MENU', () => this.goMenu(), { color: 0x536b7c, fontSize: 19 });
    const onEscape = () => this.resume();
    this.input.keyboard.once('keydown-ESC', onEscape);
    this.events.once('shutdown', () => this.input.keyboard.off('keydown-ESC', onEscape));
  }
  resume() {
    this.scene.get(this.levelKey).controls?.clear();
    this.scene.resume(this.levelKey);
    this.scene.stop();
  }
}

export class LevelCompleteScene extends OverlayScene {
  constructor() { super('LevelCompleteScene'); }
  init(data) {
    this.levelId = data.levelId;
    this.levelKey = getLevel(data.levelId).scene;
    this.score = data.score;
    this.health = data.health;
  }
  create() {
    this.createOverlay();
    const level = getLevel(this.levelId);
    const next = getNextLevel(this.levelId);
    panel(this, 195, 62, 570, 420);
    text(this, 480, 116, next ? 'LEVEL COMPLETE!' : 'AJALVIR IS SAVED!', 35, { color: '#ffd166' });
    text(this, 480, 158, level.name, 21, { color: '#70e1b2' });
    const heroine = this.add.image(292, 308, 'claudia-wave').setOrigin(0.5, 1);
    heroine.setScale(150 / heroine.height);
    text(this, 525, 224, `SCORE  ${String(this.score).padStart(6, '0')}`, 24);
    text(this, 525, 263, `${'♥'.repeat(this.health)}  HEALTH BONUS`, 17, { color: '#ff91a6' });
    if (next) {
      button(this, 500, 326, `NEXT · ${next.shortName.toUpperCase()}`, () => {
        const store = this.registry.get('store');
        const saved = store.snapshot();
        store.patch({ lastLevel: next.id, checkpoints: { ...saved.checkpoints, [next.id]: 0 } });
        this.stopLevel();
        this.scene.start(next.scene, { levelId: next.id, restart: true });
      }, { width: 340, color: 0x4385be, fontSize: 19 });
    } else {
      text(this, 520, 316, 'Thank you for playing!', 20, { color: '#fff5d6' });
    }
    button(this, 396, 398, '↻  REPLAY', () => this.restartLevel(), { width: 170, height: 51, fontSize: 17, color: 0x536b7c });
    button(this, 590, 398, '⌂  MENU', () => this.goMenu(), { width: 170, height: 51, fontSize: 17, color: 0x536b7c });
    text(this, 480, 453, 'Every level stays unlocked. Play your way.', 14, { color: '#ffd166' });
  }
}

export class GameOverScene extends OverlayScene {
  constructor() { super('GameOverScene'); }
  init(data) { this.levelId = data.levelId; this.levelKey = getLevel(data.levelId).scene; }
  create() {
    this.createOverlay();
    panel(this, 235, 94, 490, 356);
    text(this, 480, 150, 'ONE MORE TRY?', 37, { color: '#ffd166' });
    text(this, 480, 198, 'Claudia never gives up.\nYour checkpoint is waiting!', 19, { color: '#fff5d6' });
    button(this, 480, 285, '♥  CONTINUE FROM CHECKPOINT', () => {
      runState.retryCheckpoint();
      this.stopLevel();
      this.scene.start(getLevel(this.levelId).scene, { levelId: this.levelId, fromRetry: true });
    }, { width: 365, fontSize: 18 });
    button(this, 480, 353, '↻  RESTART LEVEL', () => this.restartLevel(), { color: 0x536b7c, fontSize: 18 });
    button(this, 480, 414, '⌂  MAIN MENU', () => this.goMenu(), { width: 220, height: 48, color: 0x536b7c, fontSize: 17 });
  }
}

export class CreditsScene extends Phaser.Scene {
  constructor() { super('CreditsScene'); }

  create() {
    this.audio = this.registry.get('audio');
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'intro-church')
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setDepth(-100);
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'intro-trees-overlay')
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setDepth(-99);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x17223b, 0.36).setDepth(-98);
    panel(this, 95, 38, 770, 462, 0x17223b, 0.78);
    text(this, GAME_WIDTH / 2, 83, 'CRÉDITOS', 34, { color: '#ffd166' });
    text(this, GAME_WIDTH / 2, 127, 'Una aventura hecha con mucho cariño', 17, { color: '#fff5d6' });

    const characters = [
      { x: 250, key: 'mum-wave', height: 155 },
      { x: 480, key: 'claudia-wave', height: 195 },
      { x: 710, key: 'dad-wave', height: 155 },
    ];
    for (const character of characters) {
      const image = this.add.image(character.x, 374, character.key).setOrigin(0.5, 1);
      image.setScale(character.height / image.height);
      this.tweens.add({ targets: image, angle: { from: -1, to: 1 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }

    if (!this.anims.exists('credits-dog-run')) {
      this.anims.create({
        key: 'credits-dog-run',
        frames: this.anims.generateFrameNumbers('dog-running-sheet', { start: 0, end: 7 }),
        frameRate: 8,
        repeat: -1,
      });
    }
    this.add.sprite(410, 379, 'dog-running-sheet', 0)
      .setOrigin(0.5, 1).setScale(0.85).play('credits-dog-run');

    text(this, GAME_WIDTH / 2, 449, 'Hecho por papá en 2026. ¡Feliz Cumpleaños!', 23, { color: '#fff5d6' });
    button(this, GAME_WIDTH / 2, 522, '←  VOLVER', () => this.scene.start('MenuScene'), {
      width: 190, height: 44, fontSize: 17, color: 0x4385be,
    });
    addAudioButton(this);
    addFullscreenButton(this);
    this.audio.startMusic('countryside');
    this.events.once('shutdown', () => this.audio.stopMusic());
  }
}
