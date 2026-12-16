/**
 * Unified keyboard/touch input. Buttons contain pointer ids, so two fingers can
 * move and shoot independently and releasing one never clears another action.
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
    this.blockedKeys = new Set();
    this.keys = scene.input.keyboard.addKeys({
      left: 'LEFT', right: 'RIGHT', up: 'UP', down: 'DOWN', space: 'SPACE', z: 'Z', x: 'X', d: 'D',
    });
    this.previousJump = false;
    this.abort = new AbortController();
    this.onBlur = () => this.clear();
    window.addEventListener('blur', this.onBlur, { signal: this.abort.signal });
    document.addEventListener('visibilitychange', this.onBlur, { signal: this.abort.signal });
    scene.events.once('shutdown', () => this.destroy());
  }

  isDown(name) { return this.keys[name].isDown && !this.blockedKeys.has(name); }
  get left() { return this.isDown('left') || this.touch.left.size > 0; }
  get right() { return this.isDown('right') || this.touch.right.size > 0; }
  get shoot() { return this.isDown('z') || this.isDown('x') || this.touch.shoot.size > 0; }
  get jumpHeld() { return this.isDown('up') || this.isDown('space') || this.jumpPointers.size > 0; }

  update() {
    for (const name of this.blockedKeys) if (!this.keys[name].isDown) this.blockedKeys.delete(name);
    const keyboardJump = this.isDown('up') || this.isDown('space');
    const jump = keyboardJump || this.jumpPointers.size > 0;
    if ((this.isDown('up') && Phaser.Input.Keyboard.JustDown(this.keys.up)) || (this.isDown('space') && Phaser.Input.Keyboard.JustDown(this.keys.space))) this.jumpQueued = true;
    if (this.isDown('down') && Phaser.Input.Keyboard.JustDown(this.keys.down)) this.crouchPresses++;
    if (this.isDown('d') && Phaser.Input.Keyboard.JustDown(this.keys.d)) this.dogQueued = true;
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
