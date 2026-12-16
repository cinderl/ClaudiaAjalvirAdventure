import { LEVELS } from '../levels/registry.js';
import { SAVE_KEY, SAVE_VERSION } from './constants.js';

const defaults = () => ({
  version: SAVE_VERSION,
  lastLevel: LEVELS[0].id,
  completed: [],
  checkpoints: {},
  bestScores: {},
  muted: false,
});

/** Storage is an optional convenience; denied access never prevents play. */
export class SaveStore {
  constructor(storage) {
    this.storageDenied = false;
    if (storage !== undefined) this.storage = storage;
    else {
      try { this.storage = globalThis.localStorage; }
      catch { this.storage = null; this.storageDenied = true; }
    }
    this.memory = defaults();
    this.available = Boolean(this.storage) && !this.storageDenied;
  }

  load() {
    if (!this.storage) return this.snapshot();
    try {
      const raw = this.storage?.getItem(SAVE_KEY);
      this.memory = raw ? sanitize(JSON.parse(raw)) : defaults();
    } catch {
      this.available = false;
      this.memory = defaults();
    }
    return this.snapshot();
  }

  snapshot() {
    return JSON.parse(JSON.stringify(this.memory));
  }

  patch(values) {
    this.memory = sanitize({ ...this.memory, ...values });
    if (!this.storage) { this.available = false; return this.snapshot(); }
    try {
      this.storage?.setItem(SAVE_KEY, JSON.stringify(this.memory));
      this.available = true;
    } catch {
      this.available = false;
    }
    return this.snapshot();
  }

  selectLevel(id) {
    return this.patch({ lastLevel: LEVELS.some((level) => level.id === id) ? id : LEVELS[0].id });
  }

  completeLevel(id, score) {
    const completed = [...new Set([...this.memory.completed, id])];
    const bestScores = { ...this.memory.bestScores, [id]: Math.max(score || 0, this.memory.bestScores[id] || 0) };
    const checkpoints = { ...this.memory.checkpoints };
    delete checkpoints[id];
    return this.patch({ completed, bestScores, checkpoints });
  }
}

export function sanitize(value) {
  const safe = defaults();
  if (!value || typeof value !== 'object' || value.version !== SAVE_VERSION) return safe;
  const validIds = new Set(LEVELS.map((level) => level.id));
  safe.lastLevel = validIds.has(value.lastLevel) ? value.lastLevel : LEVELS[0].id;
  safe.completed = Array.isArray(value.completed) ? [...new Set(value.completed.filter((id) => validIds.has(id)))] : [];
  safe.muted = value.muted === true;
  const checkpoints = value.checkpoints && typeof value.checkpoints === 'object' && !Array.isArray(value.checkpoints) ? value.checkpoints : {};
  const bestScores = value.bestScores && typeof value.bestScores === 'object' && !Array.isArray(value.bestScores) ? value.bestScores : {};
  for (const [id, checkpoint] of Object.entries(checkpoints)) {
    if (validIds.has(id) && Number.isInteger(checkpoint) && checkpoint >= 0 && checkpoint < 100) safe.checkpoints[id] = checkpoint;
  }
  for (const [id, score] of Object.entries(bestScores)) {
    if (validIds.has(id) && Number.isFinite(score) && score >= 0) safe.bestScores[id] = Math.min(Math.floor(score), 999999999);
  }
  return safe;
}

export const saveStore = new SaveStore();
