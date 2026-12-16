import { GAME_HEIGHT, GAME_WIDTH } from '../core/constants.js';
import { LEVELS, getLevelIndex } from '../levels/registry.js';
import { runState } from '../core/services.js';
import { addAudioButton, addTitle, button, panel, text } from '../ui/widgets.js';

/** Arcade title screen, level selector and controls guide. */
export class MenuScene extends Phaser.Scene {
  constructor() { super('MenuScene'); }

  create() {
    this.starting = false;
    this.audio = this.registry.get('audio');
    const save = this.registry.get('store').snapshot();
    // Both supplied illustrations are embedded at build time and alternate behind the menu.
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'intro-church').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setDepth(-100);
    const trees = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'intro-trees').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setDepth(-99).setAlpha(0);
    this.tweens.add({ targets: trees, alpha: 1, duration: 1800, hold: 5500, yoyo: true, repeat: -1, repeatDelay: 5500, delay: 5500 });
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x17223b, 0.28).setDepth(-98);
    addTitle(this, "CLAUDIA'S", 'AJALVIR ADVENTURE');
    text(this, GAME_WIDTH / 2, 166, 'A little spark. A big adventure.', 19, { color: '#fff5d6' });
    this.tweens.add({ targets: this.children.list.filter((child) => child.type === 'Text' && child.y === 67), y: 61, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    const heroine = this.add.image(788, 457, 'claudia-wave').setOrigin(0.5, 1);
    heroine.setScale(250 / heroine.height).setDepth(4);
    this.tweens.add({ targets: heroine, y: 451, angle: { from: -1.2, to: 1.2 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.add.ellipse(786, 457, 150, 22, 0x17223b, 0.2).setDepth(3);

    panel(this, 66, 204, 582, 122, 0x17223b, 0.72);
    text(this, 355, 219, 'CHOOSE YOUR ADVENTURE · ALL LEVELS UNLOCKED', 14, { color: '#70e1b2', strokeThickness: 2 });
    let page = 0;
    let cards = [];
    const renderCards = () => {
      cards.forEach((card) => card.destroy());
      cards = [];
      LEVELS.slice(page * 2, page * 2 + 2).forEach((level, index) => {
        const x = 221 + index * 271;
        cards.push(button(this, x, 274, `${level.number}  ${level.shortName}`, () => this.startLevel(level.id), {
          width: 252, height: 76, fontSize: 19, color: index === 0 ? 0x4385be : 0x536b7c,
        }));
        const completed = save.completed.includes(level.id);
        cards.push(text(this, x, 298, `${level.difficulty}${completed ? '  ·  ✓ completed' : ''}`, 11, { color: completed ? '#70e1b2' : '#fff5d6', strokeThickness: 2 }));
      });
    };
    renderCards();
    if (LEVELS.length > 2) {
      button(this, 88, 274, '‹', () => { page = (page - 1 + Math.ceil(LEVELS.length / 2)) % Math.ceil(LEVELS.length / 2); renderCards(); }, { width: 38, height: 48, fontSize: 23, color: 0x354766 });
      button(this, 623, 274, '›', () => { page = (page + 1) % Math.ceil(LEVELS.length / 2); renderCards(); }, { width: 38, height: 48, fontSize: 23, color: 0x354766 });
    }

    const lastIndex = getLevelIndex(save.lastLevel);
    const checkpoint = save.checkpoints[save.lastLevel] || 0;
    const playLabel = checkpoint > 0 ? `▶  CONTINUE · CHECKPOINT ${checkpoint + 1}` : lastIndex > 0 ? '▶  CONTINUE ADVENTURE' : '▶  PLAY';
    button(this, 480, 382, playLabel, () => this.startLevel(save.lastLevel), { width: 360, height: 65, fontSize: 22 });

    panel(this, 126, 432, 568, 73, 0x17223b, 0.78);
    text(this, 410, 452, '← →  MOVE     ↑ / SPACE  JUMP     ↓  CROUCH', 15, { strokeThickness: 2 });
    text(this, 410, 480, 'Z / X  SHOOT     ESC  PAUSE     ·     Touch controls on mobile', 14, { color: '#ffd166', strokeThickness: 2 });
    text(this, 26, 520, 'Original procedural world · Unlimited retries', 12, { originX: 0, strokeThickness: 2, color: '#fff5d6' });
    text(this, 934, 520, `BEST  ${String(Math.max(0, ...Object.values(save.bestScores))).padStart(6, '0')}`, 12, { originX: 1, strokeThickness: 2 });
    addAudioButton(this);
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
    this.audio.unlock();
    this.registry.get('store').selectLevel(id);
    const index = getLevelIndex(id);
    runState.reset();
    this.cameras.main.fadeOut(240, 20, 30, 50);
    this.time.delayedCall(250, () => this.scene.start(LEVELS[index].scene, { levelId: id }));
  }
}
