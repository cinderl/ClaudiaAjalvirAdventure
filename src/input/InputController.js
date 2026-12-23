import { clamp } from '../core/math.js';

/**
 * Unified keyboard/touch input. Pointer ids let the stick and action buttons
 * work independently, and releasing one finger never clears another action.
 */
export class InputController {
  constructor(scene) {
    this.scene = scene;
    this.touch = { left: new Set(), right: new Set(), crouch: new Set(), shoot: new Set(), dog: new Set() };
    this.jumpPointers = new Set();
    this.jumpQueued = false;
    this.jumpReleased = false;
    this.crouchPresses = 0;
    this.dogQueued = false;
    this.stickPointer = null;
    this.stickX = 0;
    this.stickY = 0;
    this.stickJumpActive = false;
    this.stickCrouchActive = false;
    this.blockedKeys = new Set();
    this.keys = scene.input.keyboard.addKeys({
      left: 'LEFT', right: 'RIGHT', up: 'UP', down: 'DOWN', space: 'SPACE', z: 'Z', x: 'X',
    });
    this.previousJump = false;
    this.abort = new AbortController();
    this.onBlur = () => this.clear();
    window.addEventListener('blur', this.onBlur, { signal: this.abort.signal });
    document.addEventListener('visibilitychange', this.onBlur, { signal: this.abort.signal });
    scene.events.once('shutdown', () => this.destroy());
  }

  isDown(name) { return this.keys[name].isDown && !this.blockedKeys.has(name); }
  get horizontal() {
    const keyboard = Number(this.isDown('right')) - Number(this.isDown('left'));
    const touch = Number(this.touch.right.size > 0) - Number(this.touch.left.size > 0);
    return clamp(keyboard + touch + this.stickX, -1, 1);
  }
  get left() { return this.horizontal < 0; }
  get right() { return this.horizontal > 0; }
  get shoot() { return this.isDown('z') || this.touch.shoot.size > 0; }
  get jumpHeld() { return this.isDown('up') || this.isDown('space') || this.jumpPointers.size > 0; }

  update() {
    for (const name of this.blockedKeys) if (!this.keys[name].isDown) this.blockedKeys.delete(name);
    const keyboardJump = this.isDown('up') || this.isDown('space');
    const jump = keyboardJump || this.jumpPointers.size > 0;
    if ((this.isDown('up') && Phaser.Input.Keyboard.JustDown(this.keys.up)) || (this.isDown('space') && Phaser.Input.Keyboard.JustDown(this.keys.space))) this.jumpQueued = true;
    if (this.isDown('down') && Phaser.Input.Keyboard.JustDown(this.keys.down)) this.crouchPresses++;
    if (this.isDown('x') && Phaser.Input.Keyboard.JustDown(this.keys.x)) this.dogQueued = true;
    if (this.previousJump && !jump) this.jumpReleased = true;
    this.previousJump = jump;
  }

  consumeJump() {
    const queued = this.jumpQueued;
    this.jumpQueued = false;
    return queued;
  }

  consumeJumpRelease() {
    const released = this.jumpReleased;
    this.jumpReleased = false;
    return released;
  }

  consumeCrouchPresses() {
    const presses = this.crouchPresses;
    this.crouchPresses = 0;
    return presses;
  }

  consumeDogAttack() {
    const queued = this.dogQueued;
    this.dogQueued = false;
    return queued;
  }

  press(action, pointerId = 'keyboard') {
    if (action === 'dog') {
      if (!this.touch.dog.has(pointerId)) this.dogQueued = true;
      this.touch.dog.add(pointerId);
    } else if (action === 'jump') {
      if (!this.jumpPointers.has(pointerId)) this.jumpQueued = true;
      this.jumpPointers.add(pointerId);
    } else {
      if (action === 'crouch' && this.touch.crouch.size === 0 && !this.touch.crouch.has(pointerId)) this.crouchPresses++;
      this.touch[action]?.add(pointerId);
    }
  }

  startStick(pointerId, x, y) {
    if (this.stickPointer !== null) return false;
    this.stickPointer = pointerId;
    this.moveStick(pointerId, x, y);
    return true;
  }

  moveStick(pointerId, x, y) {
    if (this.stickPointer !== pointerId) return;
    this.stickX = Math.abs(x) <= 0.18 ? 0 : Math.sign(x) * ((Math.abs(x) - 0.18) / 0.82);
    this.stickY = y;

    // Direction zones use hysteresis so small thumb movements don't flicker
    // between jumping, crouching and neutral.
    if (!this.stickJumpActive && y <= -0.55) {
      this.stickJumpActive = true;
      this.press('jump', pointerId);
    } else if (this.stickJumpActive && y > -0.35) {
      this.stickJumpActive = false;
      this.release('jump', pointerId);
    }

    if (!this.stickCrouchActive && y >= 0.55) {
      this.stickCrouchActive = true;
      this.press('crouch', pointerId);
    } else if (this.stickCrouchActive && y < 0.35) {
      this.stickCrouchActive = false;
      this.release('crouch', pointerId);
    }
  }

  endStick(pointerId) {
    if (this.stickPointer !== pointerId) return;
    this.stickX = 0;
    this.stickY = 0;
    if (this.stickJumpActive) this.release('jump', pointerId);
    if (this.stickCrouchActive) this.release('crouch', pointerId);
    this.stickJumpActive = false;
    this.stickCrouchActive = false;
    this.stickPointer = null;
  }

  release(action, pointerId = 'keyboard') {
    if (action === 'jump') {
      this.jumpPointers.delete(pointerId);
      if (!this.jumpHeld) this.jumpReleased = true;
    } else {
      this.touch[action]?.delete(pointerId);
    }
  }

  clear() {
    for (const [name, key] of Object.entries(this.keys)) if (key.isDown) this.blockedKeys.add(name);
    Object.values(this.touch).forEach((set) => set.clear());
    this.jumpPointers.clear();
    this.stickPointer = null;
    this.stickX = 0;
    this.stickY = 0;
    this.stickJumpActive = false;
    this.stickCrouchActive = false;
    this.jumpQueued = false;
    this.crouchPresses = 0;
    this.dogQueued = false;
    this.jumpReleased = true;
    this.previousJump = false;
  }

  destroy() {
    this.clear();
    this.abort.abort();
  }
}
