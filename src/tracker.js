// The detector often misses something for a few frames, so keep showing it for a moment.
const VISIBLE_MS = 500;
const REMEMBERED_MS = 1500;
const SMOOTHING_MS = 60;
// How far something may move between two detections, compared with its size.
const MAX_MOVE = 0.75;

/** Gives every detected thing an id that stays the same while it moves around the image. */
export class TargetTracker {
  #tracks = [];
  #nextId = 1;
  #movedAt = 0;

  update(detections, now) {
    this.#tracks = this.#tracks.filter(({ seenAt }) => now - seenAt <= REMEMBERED_MS);
    const pairs = this.#tracks
      .flatMap((track) => detections.map((detection) => ({ track, detection, move: moveBetween(track.latest, detection) })))
      .filter(({ track, detection, move }) => track.latest.label === detection.label && move <= MAX_MOVE)
      .sort((a, b) => a.move - b.move);

    const pending = new Set(detections);
    const unmatched = new Set(this.#tracks);
    for (const { track, detection } of pairs) {
      if (!unmatched.has(track) || !pending.has(detection)) continue;
      if (now - track.seenAt > VISIBLE_MS) track.shown = detection;
      track.latest = detection;
      track.seenAt = now;
      unmatched.delete(track);
      pending.delete(detection);
    }
    for (const detection of pending) {
      this.#tracks.push({ id: this.#nextId, latest: detection, shown: detection, seenAt: now });
      this.#nextId += 1;
    }
  }

  visibleAt(now) {
    const step = 1 - Math.exp(-(now - this.#movedAt) / SMOOTHING_MS);
    this.#movedAt = now;
    for (const track of this.#tracks) track.shown = moveTowards(track.shown, track.latest, step);
    return this.#tracks
      .filter(({ seenAt }) => now - seenAt <= VISIBLE_MS)
      .map(({ id, shown }) => ({ ...shown, id }));
  }
}

function moveBetween(a, b) {
  const distance = Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2);
  return distance / Math.max(a.width, a.height, b.width, b.height);
}

function moveTowards(from, to, step) {
  const between = (key) => from[key] + (to[key] - from[key]) * step;
  return { label: to.label, x: between('x'), y: between('y'), width: between('width'), height: between('height') };
}
