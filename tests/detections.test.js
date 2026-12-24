import { describe, expect, it } from 'vitest';
import { readDetections, seenAgain } from '../src/detections.js';

const NAMES = ['person', 'cup'];

/** The model answers with one column per candidate: centre, size and a score for each name. */
const modelOutput = (...candidates) => ({
  dims: [1, 4 + NAMES.length, candidates.length],
  data: Array.from({ length: 4 + NAMES.length }, (_, row) => candidates.map((candidate) => candidate[row])).flat(),
});

describe('readDetections', () => {
  it('gives the most likely name and where it is, as parts of the image', () => {
    const [detection] = readDetections(modelOutput([208, 208, 104, 208, 0.1, 0.8]), NAMES);
    expect(detection).toMatchObject({ label: 'cup', x: 0.375, y: 0.25, width: 0.25, height: 0.5 });
  });

  it('ignores what the model is not sure about', () => {
    expect(readDetections(modelOutput([208, 208, 104, 104, 0.1, 0.2]), NAMES)).toEqual([]);
  });

  it('keeps only the surest of several answers for the same thing', () => {
    const detections = readDetections(modelOutput([208, 208, 100, 100, 0, 0.5], [210, 208, 100, 100, 0, 0.9]), NAMES);
    expect(detections.map(({ score }) => score)).toEqual([0.9]);
  });

  it('keeps two cups that are apart', () => {
    expect(readDetections(modelOutput([60, 60, 80, 80, 0, 0.5], [300, 300, 80, 80, 0, 0.9]), NAMES)).toHaveLength(2);
  });
});

describe('seenAgain', () => {
  it('ignores a name that appears in a single image, because it is often a mistake', () => {
    const cup = { label: 'cup' };
    expect(seenAgain([cup, { label: 'banana' }], [{ label: 'cup' }])).toEqual([cup]);
  });
});
