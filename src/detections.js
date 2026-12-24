/** Side in pixels of the square image that the model reads. */
export const MODEL_SIZE = 416;

// Low, because `seenAgain` removes most mistakes.
const MIN_SCORE = 0.3;
const SAME_THING_OVERLAP = 0.6;

/** Turns the raw answer of the model into labelled boxes, measured as parts of the image. */
export function readDetections({ dims: [, rows, candidateCount], data }, names) {
  const valueAt = (row, candidate) => data[row * candidateCount + candidate];
  const detections = [];
  for (let candidate = 0; candidate < candidateCount; candidate += 1) {
    let best = 4;
    for (let row = 5; row < rows; row += 1) if (valueAt(row, candidate) > valueAt(best, candidate)) best = row;
    const score = valueAt(best, candidate);
    if (score < MIN_SCORE) continue;
    const [centerX, centerY, width, height] = [0, 1, 2, 3].map((row) => valueAt(row, candidate) / MODEL_SIZE);
    detections.push({ label: names[best - 4], score, x: centerX - width / 2, y: centerY - height / 2, width, height });
  }
  return withoutRepeats(detections);
}

/** Mistakes rarely last, so only trust names that were also in the previous image. */
export const seenAgain = (detections, previous) =>
  detections.filter(({ label }) => previous.some((earlier) => earlier.label === label));

function withoutRepeats(detections) {
  const kept = [];
  for (const detection of detections.sort((a, b) => b.score - a.score)) {
    const isRepeat = kept.some((other) => other.label === detection.label && overlap(other, detection) > SAME_THING_OVERLAP);
    if (!isRepeat) kept.push(detection);
  }
  return kept;
}

function overlap(a, b) {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  if (width <= 0 || height <= 0) return 0;
  const shared = width * height;
  return shared / (a.width * a.height + b.width * b.height - shared);
}
