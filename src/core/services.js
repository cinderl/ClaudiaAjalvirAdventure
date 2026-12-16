/** Per-run state lives here rather than in level scenes, which are disposable. */
export class RunState {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.collectibles = 0;
    this.levelScore = 0;
    this.levelCollectibles = 0;
    this.checkpointScore = 0;
    this.checkpointCollectibles = 0;
    this.checkpointCollectedIds = [];
  }

  beginLevel() {
    this.levelScore = this.score;
    this.levelCollectibles = this.collectibles;
    this.saveCheckpoint([]);
  }

  retryLevel() {
    this.score = this.levelScore;
    this.collectibles = this.levelCollectibles;
    this.saveCheckpoint([]);
  }

  saveCheckpoint(collectedIds = this.checkpointCollectedIds) {
    this.checkpointScore = this.score;
    this.checkpointCollectibles = this.collectibles;
    this.checkpointCollectedIds = [...collectedIds];
  }

  retryCheckpoint() {
    this.score = this.checkpointScore;
    this.collectibles = this.checkpointCollectibles;
  }

  addScore(points) {
    this.score += points;
  }
}

export const runState = new RunState();
