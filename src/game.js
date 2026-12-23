import { findNearestTargetAt } from './targeting.js';

const ROUND_MS = 60_000;
export const FIRE_COOLDOWN_MS = 300;

const BASE_POINTS = 100;
const MAX_DISTANCE_BONUS = 200;

export class Game {
  score = 0;
  shots = 0;
  hits = 0;
  remainingMs;
  bestStreak = 0;
  #streak = 0;
  #cooldownMs = 0;
  #pointsFor;

  constructor({ pointsFor = pointsForDistance, roundMs = ROUND_MS } = {}) {
    this.remainingMs = roundMs;
    this.#pointsFor = pointsFor;
  }

  canHit({ label }) {
    return label === 'person';
  }

  findTarget(point, targets) {
    return findNearestTargetAt(point, targets);
  }

  /** Paint stays on every target with the same key as the one that was hit. */
  stainKey({ id }) {
    return id;
  }

  /** Text shown next to the aimed target. */
  describe() {
    return '';
  }

  get isOver() {
    return this.remainingMs === 0;
  }

  advance(elapsedMs) {
    this.remainingMs = Math.max(0, this.remainingMs - elapsedMs);
    this.#cooldownMs = Math.max(0, this.#cooldownMs - elapsedMs);
  }

  /** Returns the shot with its points (0 for a miss), or null when the laser cannot fire. */
  shoot(target, screenHeight) {
    if (this.isOver || this.#cooldownMs > 0) return null;
    this.#cooldownMs = FIRE_COOLDOWN_MS;
    this.shots += 1;
    if (!target) {
      this.#streak = 0;
      return { points: 0 };
    }

    const points = this.#pointsFor(target, screenHeight);
    this.hits += 1;
    this.#streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.#streak);
    this.score += points;
    return { points };
  }
}

// People who look smaller are further away and harder to hit.
function pointsForDistance(target, screenHeight) {
  const apparentSize = Math.min(1, target.height / screenHeight);
  return Math.round(BASE_POINTS + (1 - apparentSize) * MAX_DISTANCE_BONUS);
}
