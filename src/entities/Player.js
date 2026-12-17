import { DEPTH, PLAYER_PHYSICS as P } from '../core/constants.js';
import { canUseBufferedJump, horizontalVelocity } from '../core/math.js';

/** Claudia's movement, combat presentation and collision-body state machine. */
export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'claudia-body');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1).setDepth(DEPTH.player).setVisible(false);
    this.setCollideWorldBounds(true);
    this.body.setMaxVelocity(P.runSpeed, P.maxFallSpeed);
    this.controls = scene.controls;
    this.facing = 1;
    this.crouched = false;
    this.wantsCrouch = false;
    this.grounded = false;
    this.lastGroundedAt = -10000;
    this.bufferedJumpAt = -10000;
    this.shootReadyAt = 0;
    this.dogReadyAt = 0;
    this.invulnerableUntil = 0;
    this.hurtUntil = 0;
    this.dead = false;
    this.runFrame = 0;
    this.nextRunFrameAt = 0;
    this.bodyInsetY = Math.max(0, Math.min(P.standingHeight - 18, scene.levelData.playerBodyInsetY || 0));
    this.standingBodyHeight = P.standingHeight - this.bodyInsetY;
    this.crouchBodyHeight = Math.max(18, P.crouchHeight - this.bodyInsetY);
    this.visual = scene.add.image(x, y, 'claudia-idle').setOrigin(0.5, 1).setDepth(DEPTH.player);
    this.setPose('idle');
    this.body.setAllowGravity(true);
    this.body.setSize(P.standingWidth, this.standingBodyHeight, false).setOffset(0, this.bodyInsetY);
    this.body.reset(x, y);
    // Offset the initial Arcade rectangle while keeping its feet at the spawn.
    this.body.position.y += this.bodyInsetY;
    this.body.prev.y += this.bodyInsetY;
    this.body.prevFrame.y += this.bodyInsetY;
    this.body.updateCenter();
    // Arcade synchronizes the anchor in POST_UPDATE; update artwork afterwards.
    const visualOffsetY = Number.isFinite(scene.levelData.playerVisualOffsetY)
      ? scene.levelData.playerVisualOffsetY
      : 0;
    this.syncVisual = () => {
      this.visual?.setPosition(this.x, this.y + visualOffsetY);
    };
    scene.events.on('postupdate', this.syncVisual);
    scene.events.once('shutdown', () => scene.events.off('postupdate', this.syncVisual));
  }

  /** Pose changes only affect the artwork, never the physics anchor. */
  setPose(name) {
    const key = `claudia-${name}`;
    if (this.visual.texture.key !== key) this.visual.setTexture(key);
    const displayHeight = name === 'crouch' ? 79 : name.startsWith('run') ? 119 : 124;
    this.visual.setScale(displayHeight / this.visual.height);
  }

  /** Resize around the feet without treating the resize as physical movement. */
  applyBodySize(height) {
    const body = this.body;
    const shift = body.height - height;
    body.setSize(P.standingWidth, height, false);
    body.setOffset(0, this.bodyInsetY + this.standingBodyHeight - height);
    body.position.y += shift;
    body.prev.y += shift;
    body.prevFrame.y += shift;
    body.updateCenter();
  }

  update(time, delta) {
    if (!this.active || this.dead) return;
    const dt = Math.min(delta, 50) / 1000;
    this.grounded = this.body.blocked.down || this.body.touching.down;
    if (this.grounded) this.lastGroundedAt = time;
    this.controls.update();
    if (this.controls.consumeJump()) this.bufferedJumpAt = time;
    if (this.controls.consumeJumpRelease() && this.body.velocity.y < -P.jumpCutVelocity) {
      this.setVelocityY(-P.jumpCutVelocity);
    }

    if (this.controls.consumeCrouchPresses() % 2 && (this.grounded || this.wantsCrouch)) this.wantsCrouch = !this.wantsCrouch;
    if (this.wantsCrouch && this.grounded && !this.crouched) this.setCrouched(true);
    if (!this.wantsCrouch && this.crouched && this.canStand()) this.setCrouched(false);

    const direction = Number(this.controls.right) - Number(this.controls.left);
    const acceleration = this.grounded ? P.groundAcceleration : P.airAcceleration;
    const drag = this.grounded ? P.groundDrag : P.airDrag;
    const speed = this.crouched ? P.runSpeed * 0.55 : P.runSpeed;
    this.setVelocityX(horizontalVelocity(this.body.velocity.x, direction, acceleration, drag, speed, dt));
    if (direction && time >= this.hurtUntil) this.facing = direction;

    if (canUseBufferedJump(this.bufferedJumpAt, this.lastGroundedAt, time, P.jumpBufferMs, P.coyoteMs)) {
      const jumpVelocity = this.crouched ? P.crouchJumpVelocity : P.jumpVelocity;
      this.wantsCrouch = false;
      // Jump even if a low ceiling prevents standing: keep the crouched hitbox
      // until there's enough clearance to expand it safely.
      if (!this.crouched || this.canStand()) this.setCrouched(false);
      this.setVelocityY(-jumpVelocity);
      this.grounded = false;
      this.lastGroundedAt = -10000;
      this.bufferedJumpAt = -10000;
      this.scene.audio?.play('jump');
      this.scene.effects?.dust(this.x, this.body.bottom);
    }

    if (this.controls.shoot && time >= this.shootReadyAt && time >= this.hurtUntil) this.shoot(time);
    if (this.controls.consumeDogAttack() && time >= this.dogReadyAt && time >= this.hurtUntil) this.launchDog(time);
    this.updateAnimation(time);
    // Idle is front-facing, so keep its original orientation. The airborne
    // poses face left; running and crouching face right.
    const airbornePose = this.visual.texture.key === 'claudia-jump' || this.visual.texture.key === 'claudia-fall';
    const idlePose = this.visual.texture.key === 'claudia-idle';
    this.visual.setFlipX(!idlePose && (airbornePose ? this.facing > 0 : this.facing < 0));
    this.visual.setAlpha(time < this.invulnerableUntil && Math.floor(time / 80) % 2 ? 0.35 : 1);
    this.visual.clearTint();
    if (time < this.hurtUntil) this.visual.setTintFill(0xffa0a0);
  }

  setCrouched(value) {
    if (this.crouched === value) return;
    this.crouched = value;
    this.applyBodySize(value ? this.crouchBodyHeight : this.standingBodyHeight);
    this.setPose(value ? 'crouch' : 'idle');
  }

  respawn(x, feet) {
    this.setVelocity(0, 0);
    this.wantsCrouch = false;
    this.setCrouched(false);
    this.setPose('idle');
    // Recreate the body's transform at the feet-origin spawn point.
    this.body.reset(x, feet);
    this.body.position.y += this.bodyInsetY;
    this.body.prev.y += this.bodyInsetY;
    this.body.prevFrame.y += this.bodyInsetY;
    this.body.updateCenter();
    this.lastGroundedAt = -10000;
    this.bufferedJumpAt = -10000;
    this.hurtUntil = 0;
    this.invulnerableUntil = this.scene.time.now + P.respawnInvulnerabilityMs;
  }

  /** Test the standing rectangle without mutating the live Arcade body. */
  canStand() {
    if (!this.body) return false;
    // Only the space newly occupied above the crouching body needs clearance.
    // Checking the entire standing rectangle can include the floor it touches.
    const left = this.body.x;
    const right = left + P.standingWidth;
    const top = this.body.bottom - this.standingBodyHeight;
    const bottom = this.body.top;
    const candidates = this.scene.physics.overlapRect(
      left,
      top,
      P.standingWidth,
      bottom - top,
      true,
      true,
    );
    return !candidates.some((body) => body !== this.body && body.enable && body.gameObject?.isSolid === true &&
      body.right > left && body.left < right && body.bottom > top && body.top < bottom);
  }

  updateAnimation(time) {
    let pose;
    if (!this.grounded) pose = this.body.velocity.y < 35 ? 'jump' : 'fall';
    else if (this.crouched) pose = 'crouch';
    else if (Math.abs(this.body.velocity.x) > 30) {
      if (time >= this.nextRunFrameAt) {
        this.runFrame = (this.runFrame + 1) % 8;
        this.nextRunFrameAt = time + 90;
      }
      pose = `run${this.runFrame + 1}`;
    } else pose = 'idle';
    if (`claudia-${pose}` !== this.visual.texture.key) this.setPose(pose);
  }

  shoot(time) {
    this.shootReadyAt = time + P.shootCooldownMs;
    const direction = this.facing;
    const x = this.x + direction * 48;
    const y = this.body.y + Math.min(this.crouched ? 26 : 51, this.body.height / 2);
    const star = this.scene.playerProjectiles.get(x, y, 'player-star');
    if (!star) return;
    // Projectiles share a pool; explicitly restore the star after a dog was
    // most recently assigned to this pooled Arcade sprite.
    star.setTexture('player-star').setFrame(0).setScale(1).setOrigin(0.5, 0.5);
    star.setActive(true).setVisible(true).setDepth(DEPTH.projectile).setPosition(x, y);
    star.body.enable = true;
    star.body.reset(x, y);
    star.body.setSize(24, 24);
    star.setVelocity(direction * 590, 0);
    star.body.setAllowGravity(false);
    star.lifespan = 1250;
    star.spawnedAt = time;
    star.setFlipX(direction < 0);
    this.scene.effects?.muzzle(x, y, direction);
    this.scene.audio?.play('shoot');
    this.scene.cameras.main.shake(35, 0.0007);
  }

  launchDog(time) {
    const direction = this.facing;
    const x = this.x + direction * 54;
    const dogScale = 0.72;
    // Spawn from the feet-anchored physics position, not the artwork anchor.
    // In Plaza/Pavo Real the character art is drawn 64px lower than the body;
    // using visual.y would place the dog inside the invisible floor collider.
    const y = this.body.bottom - 86 * dogScale / 2;
    const dog = this.scene.playerProjectiles.get(x, y, 'dog-running-sheet', 0);
    if (!dog) return;
    this.dogReadyAt = time + 3000;
    this.dogLaunchedAt = time;
    dog.setTexture('dog-running-sheet', 0);
    dog.setActive(true).setVisible(true).setDepth(DEPTH.projectile).setOrigin(0.5, 0.5)
      .setScale(dogScale).setPosition(x, y).setFlipX(direction < 0).setRotation(0);
    dog.isDogAttack = true;
    dog.body.enable = true;
    dog.body.reset(x, y);
    dog.body.setSize(86, 48);
    dog.body.setAllowGravity(false);
    dog.body.setVelocityY(0);
    dog.setVelocity(direction * 470, 0);
    dog.lifespan = 1800;
    dog.spawnedAt = time;
    this.scene.audio?.play('shoot');
    this.scene.cameras.main.shake(45, 0.001);
  }

  takeDamage(amount = 1, sourceX = this.x) {
    const time = this.scene.time.now;
    if (time < this.invulnerableUntil || this.dead) return false;
    this.scene.health = Math.max(0, this.scene.health - amount);
    this.invulnerableUntil = time + P.invulnerabilityMs;
    this.hurtUntil = time + 220;
    this.setVelocity(this.x < sourceX ? -180 : 180, -280);
    this.scene.audio?.play('hurt');
    this.scene.effects?.burst(this.x, this.body.center.y, 0xff8b8b, 7);
    this.scene.cameras.main.shake(130, 0.004);
    this.scene.events.emit('hud-update');
    if (this.scene.health <= 0) this.die();
    return true;
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    this.setVelocity(0, -350);
    this.body.setAllowGravity(false);
    this.body.checkCollision.none = true;
    this.scene.tweens.add({ targets: this.visual, angle: this.facing * -18, alpha: 0, duration: 600 });
    this.scene.time.delayedCall(650, () => this.scene.events.emit('player-defeated'));
  }

  destroy(fromScene) {
    this.scene?.events.off('postupdate', this.syncVisual);
    this.visual?.destroy();
    super.destroy(fromScene);
  }
}
