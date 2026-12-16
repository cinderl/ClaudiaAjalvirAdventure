import { DEPTH } from '../core/constants.js';

export function createCoreTextures(scene) {
  if (scene.textures.exists('player-star')) return;
  const g = scene.add.graphics();
  const star = (x, y, outer, inner, color) => {
    const points = [];
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 ? inner : outer;
      points.push(new Phaser.Geom.Point(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius));
    }
    g.fillStyle(color).fillPoints(points, true);
  };
  g.fillStyle(0xffffff).fillCircle(15, 15, 13);
  g.fillStyle(0xffcb45).fillCircle(15, 15, 11);
  star(15, 15, 10, 5, 0xfff5bd);
  g.generateTexture('player-star', 30, 30).clear();

  g.fillStyle(0xfff2b5).fillCircle(10, 10, 9);
  g.fillStyle(0xff9e52).fillCircle(10, 10, 6);
  g.fillStyle(0xffffff).fillCircle(8, 7, 3);
  g.generateTexture('enemy-orb', 20, 20).clear();

  g.fillStyle(0x283653).fillRoundedRect(0, 6, 47, 17, 5);
  g.fillStyle(0x61718e).fillRoundedRect(4, 7, 35, 9, 3);
  g.fillStyle(0xffd166).fillTriangle(35, 4, 51, 13, 35, 22);
  g.fillStyle(0xfff4bd).fillCircle(40, 13, 4);
  g.generateTexture('star-popper', 52, 28).clear();

  g.fillStyle(0xffffff).fillCircle(4, 4, 4);
  g.generateTexture('particle', 8, 8).destroy();
}

/** Small, bounded one-shot effects. Every tween owns and destroys its targets. */
export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.live = new Set();
    scene.events.once('shutdown', () => this.destroy());
  }

  particle(x, y, color, options = {}) {
    if (!this.scene.sys.isActive() || this.live.size > 100) return;
    const image = this.scene.add.image(x, y, 'particle')
      .setTint(color).setDepth(DEPTH.effect).setScale(options.scale || 1);
    this.live.add(image);
    this.scene.tweens.add({
      targets: image,
      x: x + (options.vx || 0), y: y + (options.vy || 0),
      alpha: 0, scale: 0.1, duration: options.duration || 280,
      onComplete: () => { this.live.delete(image); image.destroy(); },
    });
  }

  burst(x, y, color = 0xffd166, count = 10) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      const speed = 25 + Math.random() * 45;
      this.particle(x, y, color, {
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        duration: 260 + Math.random() * 240, scale: 0.7 + Math.random(),
      });
    }
  }

  muzzle(x, y, direction) {
    this.burst(x, y, 0xffe08a, 5);
    const flash = this.scene.add.image(x + direction * 7, y, 'player-star')
      .setDepth(DEPTH.effect).setScale(0.8);
    this.scene.tweens.add({ targets: flash, scale: 1.8, alpha: 0, duration: 100, onComplete: () => flash.destroy() });
  }

  dust(x, y) {
    for (let i = 0; i < 5; i += 1) this.particle(x + (i - 2) * 7, y - 3, 0xf7e6c4, { vx: (i - 2) * 8, vy: -10, duration: 300 });
  }

  destroy() {
    this.live.forEach((particle) => particle.destroy());
    this.live.clear();
  }
}
