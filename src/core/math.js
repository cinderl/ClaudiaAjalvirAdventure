/** Pure movement helpers are intentionally separate from Phaser for unit tests. */
export function approach(value, target, amount) {
  if (value < target) return Math.min(value + amount, target);
  if (value > target) return Math.max(value - amount, target);
  return target;
}

export function horizontalVelocity(current, direction, acceleration, drag, speed, deltaSeconds) {
  if (direction) return approach(current, direction * speed, acceleration * deltaSeconds);
  return approach(current, 0, drag * deltaSeconds);
}

export function canUseBufferedJump(bufferedAt, lastGroundedAt, now, bufferMs, coyoteMs) {
  return bufferedAt >= 0 && now - bufferedAt <= bufferMs && now - lastGroundedAt <= coyoteMs;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
