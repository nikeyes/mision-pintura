/** Side in pixels of the square image that the model reads. */
export const IMAGE_SIDE = 320;
const MIN_SCORE = 0.3;
// How much each side of a person grows, to forgive a hand that trembles.
const FORGIVENESS = 0.05;
const PERSON_ROW = 4;
const LARGEST_DIFFERENCE = 1;

/** The surest person in the middle of the image, measured as parts of its side, from the raw answer of the model. */
export function personInCrosshair({ dims: [, , candidateCount], data }) {
  const valueAt = (row, candidate) => data[row * candidateCount + candidate];
  let best;
  for (let candidate = 0; candidate < candidateCount; candidate += 1) {
    const score = valueAt(PERSON_ROW, candidate);
    if (score < Math.max(MIN_SCORE, best?.score ?? 0)) continue;
    const [centerX, centerY, width, height] = [0, 1, 2, 3].map((row) => valueAt(row, candidate) / IMAGE_SIDE);
    const isInMiddle = Math.abs(centerX - 0.5) <= width * (0.5 + FORGIVENESS) && Math.abs(centerY - 0.5) <= height * (0.5 + FORGIVENESS);
    if (isInMiddle) best = { score, x: centerX - width / 2, y: centerY - height / 2, width, height };
  }
  return best;
}

/** Some graphics cards calculate badly without any error, so their answer is compared with the one of the processor. */
export function agree(one, other) {
  const difference = one.data.reduce((sum, value, index) => sum + Math.abs(value - other.data[index]), 0) / one.data.length;
  return difference * one.dims[1] < LARGEST_DIFFERENCE;
}
