export const FIRE_COOLDOWN_MS = 300;

/** One player's round of painting people. */
export class Game {
  score = 0;
  shots = 0;
  hits = 0;
  bestStreak = 0;
  remainingMs;
  #streak = 0;
  #cooldownMs = 0;

  constructor(roundMs) {
    this.remainingMs = roundMs;
  }

  get isOver() {
    return this.remainingMs === 0;
  }

  /** What the rest of the team needs to know. */
  get stats() {
    const { score, hits, shots, bestStreak } = this;
    return { score, hits, shots, bestStreak };
  }

  canHit({ label }) {
    return label === 'person';
  }

  // The same points at any distance, so nobody needs to walk away.
  pointsFor() {
    return 100;
  }

  /** Text shown next to the aimed target. */
  describe() {
    return '';
  }

  advance(elapsedMs) {
    this.remainingMs = Math.max(0, this.remainingMs - elapsedMs);
    this.#cooldownMs = Math.max(0, this.#cooldownMs - elapsedMs);
  }

  /** Returns the points earned (0 for a miss), or null when the blaster cannot fire yet. */
  shoot(target) {
    if (this.isOver || this.#cooldownMs > 0) return null;
    this.#cooldownMs = FIRE_COOLDOWN_MS;
    this.shots += 1;
    if (!target) {
      this.#streak = 0;
      return 0;
    }

    const points = this.pointsFor(target);
    this.score += points;
    this.hits += 1;
    this.#streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.#streak);
    return points;
  }
}
