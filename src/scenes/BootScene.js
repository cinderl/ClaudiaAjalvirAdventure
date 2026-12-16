import { CLAUDIA_ART } from '../generated/claudia-art.js';
import { createCoreTextures } from '../graphics/effects.js';
import { PLAYER_PHYSICS } from '../core/constants.js';
import church from '../../church.jpg';
import trees from '../../trees.jpg';

/** Loads only embedded data URIs; Phaser itself is the sole network dependency. */
export class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  preload() {
    Object.entries(CLAUDIA_ART).forEach(([pose, data]) => this.load.image(`claudia-${pose}`, data));
    this.load.image('intro-church', church);
    this.load.image('intro-trees', trees);
  }

  create() {
    createCoreTextures(this);
    // Fixed-size, transparent physics anchor. Animation artwork is separate.
    if (!this.textures.exists('claudia-body')) {
      this.textures.createCanvas('claudia-body', PLAYER_PHYSICS.standingWidth, PLAYER_PHYSICS.standingHeight);
    }
    this.scene.start('MenuScene');
  }
}
