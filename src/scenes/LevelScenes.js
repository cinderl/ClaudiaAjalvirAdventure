import { BaseLevelScene } from './BaseLevelScene.js';
import { createEnemy } from '../entities/enemies.js';
import { COUNTRYSIDE, FACTORY, BULLRING, SQUARE, HOME, SCHOOL } from '../levels/definitions.js';

// Separate concrete scenes satisfy independent lifecycle and level identity.
export class CountrysideScene extends BaseLevelScene {
  constructor() { super('CountrysideScene', COUNTRYSIDE); }
}

export class FactoryScene extends BaseLevelScene {
  constructor() { super('FactoryScene', FACTORY); }
}

export class BullringScene extends BaseLevelScene {
  constructor() { super('BullringScene', BULLRING); }

  create() {
    super.create();
    // A single fly-by every so often, rather than a permanent extra enemy.
    this.time.addEvent({ delay: 22000, startAt: 7000, loop: true, callback: this.spawnStorkFlyBy, callbackScope: this });
  }

  spawnStorkFlyBy() {
    if (this.finished || !this.player?.active || this.player.dead) return;
    const playerX = this.player.x;
    const direction = playerX + 300 < this.levelData.width - 80 ? -1 : 1;
    const x = Phaser.Math.Clamp(playerX - direction * 300, 80, this.levelData.width - 80);
    const stork = createEnemy(this, 'stork', x, 180, { facing: direction, speed: 130, initialShotDelay: 1100, flyBy: true });
    stork.isSolid = false;
    this.enemies.add(stork);
    stork.body.setAllowGravity(false);
    this.time.delayedCall(6500, () => { if (stork.active) stork.destroy(); });
  }
}

export class SquareScene extends BaseLevelScene {
  constructor() { super('SquareScene', SQUARE); }
}

export class HomeScene extends BaseLevelScene {
  constructor() { super('HomeScene', HOME); }
}

export class SchoolScene extends BaseLevelScene {
  constructor() { super('SchoolScene', SCHOOL); }
}
