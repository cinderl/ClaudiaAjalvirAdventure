import { CLAUDIA_ART } from '../generated/claudia-art.js';
import { createCoreTextures } from '../graphics/effects.js';
import { PLAYER_PHYSICS } from '../core/constants.js';
import church from '../../img/church.jpg';
import trees from '../../img/trees.jpg';
import bullRunning from '../generated/bull-running.png';
import storkFlying from '../generated/stork-flying.png';
import bullringBackground from '../../img/bullring-background.jpg';
import homeBackground from '../../img/Home.jpg';
import mumRunning from '../generated/mum-running.png';
import mumJump from '../generated/mum-jump.png';
import mumWave from '../generated/mum-wave.png';
import flipFlop from '../generated/flipflop.png';
import schoolBackground from '../../img/School.jpg';
import teacherRunning from '../generated/teacher-running.png';
import teacherWave from '../generated/teacher-wave.png';
import dogRunning from '../generated/dog-running.png';
import countrysideBackground from '../generated/countryside-background.jpg';
import countrysideGround from '../generated/countryside-ground.png';
import countrysidePlatforms from '../generated/countryside-platform-0.png';
import countrysidePlatform1 from '../generated/countryside-platform-1.png';
import countrysidePlatform2 from '../generated/countryside-platform-2.png';
import countrysidePlatform3 from '../generated/countryside-platform-3.png';
import hunterRunning from '../generated/hunter-running.png';
import vealRunning from '../generated/veal-running.png';
import sealRunning from '../generated/seal-running.png';
import peacockRunning from '../generated/peacock-running.png';
import dadRunning from '../generated/dad-running.png';
import dadWave from '../generated/dad-wave.png';
import patioBackground from '../generated/patio-background.jpg';
import patioPanorama from '../generated/patio-panorama.jpg';
import patioGround from '../generated/patio-ground.png';
import patioPlatform0 from '../generated/patio-platform-0.png';
import patioPlatform1 from '../generated/patio-platform-1.png';
import patioPlatform2 from '../generated/patio-platform-2.png';

/** Loads only embedded data URIs; Phaser itself is the sole network dependency. */
export class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  preload() {
    Object.entries(CLAUDIA_ART).forEach(([pose, data]) => this.load.image(`claudia-${pose}`, data));
    this.load.image('intro-church', church);
    this.load.image('intro-trees', trees);
    this.load.spritesheet('bull-running-sheet', bullRunning, { frameWidth: 128, frameHeight: 86 });
    this.load.spritesheet('stork-flying-sheet', storkFlying, { frameWidth: 160, frameHeight: 110 });
    this.load.image('bullring-background', bullringBackground);
    this.load.image('home-background', homeBackground);
    this.load.spritesheet('mum-running-sheet', mumRunning, { frameWidth: 100, frameHeight: 138 });
    this.load.image('mum-jump', mumJump);
    this.load.image('mum-wave', mumWave);
    this.load.spritesheet('mum-flip-flop-sheet', flipFlop, { frameWidth: 128, frameHeight: 128 });
    this.load.image('school-background', schoolBackground);
    this.load.spritesheet('teacher-running-sheet', teacherRunning, { frameWidth: 100, frameHeight: 138 });
    this.load.image('teacher-wave', teacherWave);
    this.load.spritesheet('dog-running-sheet', dogRunning, { frameWidth: 128, frameHeight: 86 });
    this.load.image('countryside-background', countrysideBackground);
    this.load.image('countryside-ground-art', countrysideGround);
    [countrysidePlatforms, countrysidePlatform1, countrysidePlatform2, countrysidePlatform3]
      .forEach((image, index) => this.load.image(`countryside-platform-art-${index}`, image));
    this.load.spritesheet('hunter-running-sheet', hunterRunning, { frameWidth: 112, frameHeight: 116 });
    this.load.spritesheet('veal-running-sheet', vealRunning, { frameWidth: 100, frameHeight: 84 });
    this.load.spritesheet('seal-running-sheet', sealRunning, { frameWidth: 100, frameHeight: 88 });
    this.load.spritesheet('peacock-running-sheet', peacockRunning, { frameWidth: 112, frameHeight: 116 });
    this.load.spritesheet('dad-running-sheet', dadRunning, { frameWidth: 100, frameHeight: 138 });
    this.load.image('dad-wave', dadWave);
    this.load.image('patio-background', patioBackground);
    this.load.image('patio-panorama', patioPanorama);
    this.load.image('patio-ground-art', patioGround);
    [patioPlatform0, patioPlatform1, patioPlatform2]
      .forEach((image, index) => this.load.image(`patio-platform-art-${index}`, image));
  }

  create() {
    createCoreTextures(this);
    // Smooth Claudia's enlarged artwork without changing the game's pixel-art
    // filter settings or the look of the background and generated textures.
    const linear = Phaser.Textures.FilterMode.LINEAR;
    for (const key of Object.keys(CLAUDIA_ART)) {
      this.textures.get(`claudia-${key}`).setFilter(linear);
    }
    // The supplied trees image has a white sky; make it transparent so the
    // church remains visible behind the foliage and square.
    if (!this.textures.exists('intro-trees-overlay')) {
      const source = this.textures.get('intro-trees').getSourceImage();
      const overlay = this.textures.createCanvas('intro-trees-overlay', source.width, source.height);
      const context = overlay.getContext();
      context.drawImage(source, 0, 0);
      const image = context.getImageData(0, 0, source.width, source.height);
      for (let i = 0; i < image.data.length; i += 4) {
        const r = image.data[i];
        const g = image.data[i + 1];
        const b = image.data[i + 2];
        const lightest = Math.max(r, g, b);
        const darkest = Math.min(r, g, b);
        if (lightest - darkest < 20 && darkest > 225) {
          image.data[i + 3] = Math.min(255, Math.round((255 - darkest) * 255 / 30));
        }
      }
      context.putImageData(image, 0, 0);
      overlay.refresh();
    }
    // Fixed-size, transparent physics anchor. Animation artwork is separate.
    if (!this.textures.exists('claudia-body')) {
      this.textures.createCanvas('claudia-body', PLAYER_PHYSICS.standingWidth, PLAYER_PHYSICS.standingHeight);
    }
    this.scene.start('MenuScene');
  }
}
