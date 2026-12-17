import { GAME_HEIGHT, GAME_WIDTH } from '../core/constants.js';
import { getLevel } from '../levels/registry.js';
import { addAudioButton, addFullscreenButton, button, panel, text } from '../ui/widgets.js';

/** A story beat before gameplay starts, shared by every level. */
export class LevelIntroScene extends Phaser.Scene {
  constructor() { super('LevelIntroScene'); }

  init(data) {
    this.level = getLevel(data.levelId);
    this.levelParams = { ...data };
    this.continuing = false;
  }

  create() {
    this.audio = this.registry.get('audio');
    const backgrounds = {
      square: 'intro-church', peacock: 'intro-church', countryside: 'countryside-background',
      school: 'school-background', bullring: 'bullring-background', home: 'home-background',
      patio: 'patio-background', factory: 'intro-church',
    };
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, backgrounds[this.level.id])
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    if (['square', 'peacock'].includes(this.level.id)) {
      this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'intro-trees-overlay')
        .setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    }
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x17223b, 0.65).setOrigin(0);
    panel(this, 315, 93, 570, 350, 0x17223b, 0.92);
    text(this, 600, 141, this.level.name, 30, { color: '#ffd166' });
    text(this, 600, 192, 'CLAUDIA', 17, { color: '#70e1b2' });
    text(this, 600, 267, this.level.introduction, 25, {
      wordWrap: { width: 490, useAdvancedWrap: true },
    });
    button(this, 600, 380, 'CONTINUAR  ▶', () => this.continueToLevel(), { color: 0x4385be });
    text(this, 600, 418, 'INTRO / ESPACIO', 13, { color: '#fff5d6' });
    const claudia = this.add.image(185, 475, 'claudia-wave').setOrigin(0.5, 1);
    claudia.setScale(360 / claudia.height);
    addAudioButton(this);
    addFullscreenButton(this);

    const onContinue = (event) => {
      if (event.repeat) return;
      event.preventDefault();
      this.continueToLevel();
    };
    this.input.keyboard.on('keydown-ENTER', onContinue);
    this.input.keyboard.on('keydown-SPACE', onContinue);
    this.events.once('shutdown', () => {
      this.input.keyboard.off('keydown-ENTER', onContinue);
      this.input.keyboard.off('keydown-SPACE', onContinue);
    });
  }

  continueToLevel() {
    if (this.continuing) return;
    this.continuing = true;
    this.scene.start(this.level.scene, this.levelParams);
  }
}
