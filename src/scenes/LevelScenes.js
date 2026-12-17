import { BaseLevelScene } from './BaseLevelScene.js';
import { createEnemy } from '../entities/enemies.js';
import { COUNTRYSIDE, FACTORY, BULLRING, SQUARE, PEACOCK, HOME, SCHOOL, PATIO } from '../levels/definitions.js';

// Separate concrete scenes satisfy independent lifecycle and level identity.
export class CountrysideScene extends BaseLevelScene {
  constructor() { super('CountrysideScene', COUNTRYSIDE); }

  create() {
    super.create();
    this.time.addEvent({ delay: 24000, startAt: 11000, loop: true, callback: this.spawnCountrysideStorkWave, callbackScope: this });
  }

  spawnCountrysideStorkWave() {
    this.spawnCountrysideStork();
    this.time.delayedCall(1600, this.spawnCountrysideStork, [], this);
    this.time.delayedCall(3200, this.spawnCountrysideStork, [], this);
  }

  spawnCountrysideStork() {
    if (this.finished || !this.player?.active || this.player.dead) return;
    const direction = this.player.x > this.levelData.width - 420 ? -1 : 1;
    const x = Phaser.Math.Clamp(this.player.x - direction * 340, 90, this.levelData.width - 90);
    const stork = createEnemy(this, 'stork', x, 175, {
      facing: direction, speed: 118, initialShotDelay: 850, flyBy: true,
    });
    stork.isSolid = false;
    this.enemies.add(stork);
    stork.body.setAllowGravity(false);
    this.time.delayedCall(7000, () => { if (stork.active) stork.destroy(); });
  }
}

export class FactoryScene extends BaseLevelScene {
  constructor() { super('FactoryScene', FACTORY); }
}

export class BullringScene extends BaseLevelScene {
  constructor() { super('BullringScene', BULLRING); }

  create() {
    super.create();
    // Three staggered fly-bys every so often, rather than permanent enemies.
    this.time.addEvent({ delay: 22000, startAt: 7000, loop: true, callback: this.spawnStorkFlyBy, callbackScope: this });
  }

  spawnStorkFlyBy() {
    if (this.finished || !this.player?.active || this.player.dead) return;
    this.spawnBullringStork();
    this.time.delayedCall(1600, this.spawnBullringStork, [], this);
    this.time.delayedCall(3200, this.spawnBullringStork, [], this);
  }

  spawnBullringStork() {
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

export class PeacockScene extends BaseLevelScene {
  constructor() { super('PeacockScene', PEACOCK); }
}

export class HomeScene extends BaseLevelScene {
  constructor() { super('HomeScene', HOME); }
}

export class SchoolScene extends BaseLevelScene {
  constructor() { super('SchoolScene', SCHOOL); }
}

export class PatioScene extends BaseLevelScene {
  constructor() { super('PatioScene', PATIO); }
}
