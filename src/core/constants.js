/** Logical canvas dimensions. The world uses these same CSS-pixel units. */
export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;
export const SAVE_KEY = 'claudia-ajalvir-save-v1';
export const SAVE_VERSION = 1;

export const COLORS = Object.freeze({
  ink: 0x17223b,
  cream: 0xfff5d6,
  yellow: 0xffd166,
  coral: 0xef476f,
  mint: 0x70e1b2,
  sky: 0x75ccee,
  blue: 0x4385be,
});

/**
 * Arcade movement tuning, in logical pixels and seconds. Arcade Physics uses
 * pixels/second for velocity and pixels/second² for acceleration/gravity.
 * These deliberately forgiving values are documented in docs/physics.md.
 */
export const PLAYER_PHYSICS = Object.freeze({
  runSpeed: 235,
  groundAcceleration: 1800,
  airAcceleration: 1050,
  groundDrag: 2100,
  airDrag: 120,
  gravity: 1650,
  jumpVelocity: 620,
  crouchJumpVelocity: 760,
  jumpCutVelocity: 245,
  coyoteMs: 130,
  jumpBufferMs: 140,
  standingWidth: 42,
  standingHeight: 106,
  crouchHeight: 62,
  bodyOffsetX: 17,
  invulnerabilityMs: 1300,
  shootCooldownMs: 600,
  shootAnimationMs: 150,
  maxFallSpeed: 780,
  respawnInvulnerabilityMs: 1800,
});

export const DEPTH = Object.freeze({
  backdrop: -100,
  scenery: -30,
  decoration: -5,
  platform: 5,
  collectible: 10,
  enemy: 20,
  player: 30,
  projectile: 35,
  effect: 45,
  hud: 100,
});
