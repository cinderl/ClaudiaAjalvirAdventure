import test from 'node:test';
import assert from 'node:assert/strict';
import { approach, canUseBufferedJump, horizontalVelocity, clamp } from '../../src/core/math.js';
import { sanitize, SaveStore } from '../../src/core/storage.js';
import { LEVELS, getLevel, getNextLevel } from '../../src/levels/registry.js';
import { RunState } from '../../src/core/services.js';

test('approach never overshoots its target', () => {
  assert.equal(approach(0, 10, 3), 3);
  assert.equal(approach(9, 10, 3), 10);
  assert.equal(approach(-9, -10, 3), -10);
});

test('horizontal movement accelerates and brakes using seconds', () => {
  assert.equal(horizontalVelocity(0, 1, 1000, 2000, 200, 0.1), 100);
  assert.equal(horizontalVelocity(100, 0, 1000, 2000, 200, 0.1), 0);
  assert.equal(horizontalVelocity(-50, 1, 1000, 2000, 200, 0.1), 50);
});

test('coyote time and jump buffer are both bounded', () => {
  assert.equal(canUseBufferedJump(1050, 990, 1100, 100, 130), true);
  assert.equal(canUseBufferedJump(900, 990, 1100, 100, 130), false);
  assert.equal(canUseBufferedJump(1050, 900, 1100, 100, 130), false);
  assert.equal(canUseBufferedJump(-1, 990, 1100, 100, 130), false);
});

test('clamp handles either boundary', () => {
  assert.equal(clamp(-1, 0, 10), 0);
  assert.equal(clamp(11, 0, 10), 10);
  assert.equal(clamp(5, 0, 10), 5);
});

test('save sanitization rejects malformed ids, checkpoints and scores', () => {
  const save = sanitize({ version: 1, lastLevel: 'bad', completed: ['factory', 'bad', 'factory'], checkpoints: { countryside: 2, factory: -4 }, bestScores: { factory: 99.8, bad: 50 }, muted: true });
  assert.equal(save.lastLevel, 'patio');
  assert.deepEqual(save.completed, ['factory']);
  assert.deepEqual(save.checkpoints, { countryside: 2 });
  assert.deepEqual(save.bestScores, { factory: 99 });
  assert.equal(save.muted, true);
});

test('old save versions safely reset', () => {
  assert.deepEqual(sanitize({ version: 0, lastLevel: 'factory' }).completed, []);
});

test('denied storage falls back to memory and play can continue', () => {
  const storage = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const store = new SaveStore(storage);
  assert.equal(store.load().lastLevel, 'patio');
  store.selectLevel('factory');
  assert.equal(store.snapshot().lastLevel, 'factory');
  assert.equal(store.available, false);
});

test('all levels are registered and directly selectable', () => {
  assert.ok(LEVELS.length >= 2);
  assert.equal(getLevel('factory').id, 'factory');
  assert.equal(getNextLevel('countryside').id, 'school');
  assert.equal(getNextLevel('patio').id, 'square');
  assert.equal(getNextLevel('square').id, 'peacock');
  assert.equal(getNextLevel('peacock').id, 'countryside');
  assert.equal(getNextLevel('school').id, 'bullring');
  assert.equal(getNextLevel('bullring').id, 'home');
  assert.equal(getNextLevel('home').id, 'factory');
  assert.equal(getNextLevel('factory'), null);
  assert.deepEqual(LEVELS.map(({ id, number }) => [id, number]), [['patio', 1], ['square', 2], ['peacock', 3], ['countryside', 4], ['school', 5], ['bullring', 6], ['home', 7], ['factory', 8]]);
});

test('reordering levels preserves existing save data by level ID', () => {
  const save = sanitize({ version: 1, lastLevel: 'factory', completed: ['patio', 'square', 'factory'], checkpoints: { patio: 2, countryside: 1, factory: 3 }, bestScores: { square: 500, factory: 5000 } });
  assert.equal(save.lastLevel, 'factory');
  assert.deepEqual(save.completed, ['patio', 'square', 'factory']);
  assert.deepEqual(save.checkpoints, { patio: 2, countryside: 1, factory: 3 });
  assert.deepEqual(save.bestScores, { square: 500, factory: 5000 });
});

test('checkpoint retry and level restart restore their respective scores', () => {
  const run = new RunState();
  run.addScore(100);
  run.beginLevel();
  run.addScore(200);
  run.saveCheckpoint();
  run.addScore(400);
  run.retryCheckpoint();
  assert.equal(run.score, 300);
  run.retryLevel();
  assert.equal(run.score, 100);
});
