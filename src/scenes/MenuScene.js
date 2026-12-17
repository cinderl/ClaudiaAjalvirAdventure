import { GAME_HEIGHT, GAME_WIDTH } from '../core/constants.js';
import { LEVELS, getLevelIndex } from '../levels/registry.js';
import { runState } from '../core/services.js';
import { addAudioButton, addFullscreenButton, addTitle, button, panel, requestFullscreen, text } from '../ui/widgets.js';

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
    text(this, GAME_WIDTH / 2, 166, 'A little spark. A big adventure.', 19, { color: '#fff5d6' });
    this.tweens.add({ targets: this.children.list.filter((child) => child.type === 'Text' && child.y === 67), y: 61, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    const heroine = this.add.image(788, 457, 'claudia-wave').setOrigin(0.5, 1);
    heroine.setScale(250 / heroine.height).setDepth(4);
    this.tweens.add({ targets: heroine, y: 451, angle: { from: -1.2, to: 1.2 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    panel(this, 105, 225, 500, 76, 0x17223b, 0.72);
    const levelIcons = { countryside: '✦', square: '■', peacock: '❖', school: '★', bullring: '▲', home: '♥', factory: '⚙' };
    const levelsPerPage = 4;
    let page = 0;
    let cards = [];
    const renderCards = () => {
      cards.forEach((card) => card.destroy());
      cards = [];
      LEVELS.slice(page * levelsPerPage, (page + 1) * levelsPerPage).forEach((level, index) => {
        const x = 195 + index * 107;
        const card = button(this, x, 263, level.shortName, () => this.startLevel(level.id), {
          width: 100, height: 60, fontSize: 12, color: index % 2 === 0 ? 0x4385be : 0x536b7c,
        });
        card.label.setY(13);
        card.add(text(this, 0, -12, levelIcons[level.id] || '◆', 18, { color: '#ffd166' }));
        cards.push(card);
      });
    };
    renderCards();
    if (LEVELS.length > levelsPerPage) {
      const pageCount = Math.ceil(LEVELS.length / levelsPerPage);
      button(this, 126, 263, '‹', () => { page = (page - 1 + pageCount) % pageCount; renderCards(); }, { width: 34, height: 44, fontSize: 23, color: 0x354766 });
      button(this, 584, 263, '›', () => { page = (page + 1) % pageCount; renderCards(); }, { width: 34, height: 44, fontSize: 23, color: 0x354766 });
    }

    const lastIndex = getLevelIndex(save.lastLevel);
    const checkpoint = save.checkpoints[save.lastLevel] || 0;
    const playLabel = checkpoint > 0 ? `▶  CONTINUE · CHECKPOINT ${checkpoint + 1}` : lastIndex > 0 ? '▶  CONTINUE ADVENTURE' : '▶  PLAY';
    button(this, 480, 382, playLabel, () => this.startLevel(save.lastLevel), { width: 360, height: 65, fontSize: 22 });

    panel(this, 126, 432, 568, 73, 0x17223b, 0.78);
    text(this, 410, 452, '← →  MOVE     ↑ / SPACE  JUMP     ↓  CROUCH', 15, { strokeThickness: 2 });
    text(this, 410, 480, 'Z / X  SHOOT     ESC  PAUSE     ·     Touch controls on mobile', 14, { color: '#ffd166', strokeThickness: 2 });
    text(this, 26, 520, 'From Dad to Claudia · 2026', 12, { originX: 0, strokeThickness: 2, color: '#fff5d6' });
    text(this, 934, 520, `BEST  ${String(Math.max(0, ...Object.values(save.bestScores))).padStart(6, '0')}`, 12, { originX: 1, strokeThickness: 2 });
    addAudioButton(this);
    addFullscreenButton(this);
    this.audio.startMusic('countryside');
    const onStartKey = () => this.startLevel(save.lastLevel);
    this.input.keyboard.once('keydown-ENTER', onStartKey);
    this.input.keyboard.once('keydown-SPACE', onStartKey);
    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown-ENTER', onStartKey);
      this.input.keyboard.off('keydown-SPACE', onStartKey);
      this.audio.stopMusic();
    });
  }

  startLevel(id) {
    if (this.starting) return;
    this.starting = true;
    requestFullscreen();
    this.audio.unlock();
    this.registry.get('store').selectLevel(id);
    const index = getLevelIndex(id);
    runState.reset();
    this.cameras.main.fadeOut(240, 20, 30, 50);
    this.time.delayedCall(250, () => this.scene.start(LEVELS[index].scene, { levelId: id }));
  }
}
