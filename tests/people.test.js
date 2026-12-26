import { describe, expect, it } from 'vitest';
import { IMAGE_SIDE, agree, personInCrosshair } from '../src/people.js';

/** The model answers with one column per candidate: centre, size and how sure it is of each kind of thing, people first. */
const answer = (...candidates) => ({
  dims: [1, 6, candidates.length],
  data: Array.from({ length: 6 }, (_, row) => candidates.map((candidate) => candidate[row] ?? 0)).flat(),
});
const MIDDLE = IMAGE_SIDE / 2;

describe('personInCrosshair', () => {
  it('finds who is in the middle, as parts of the image', () => {
    const { x, y, width, height } = personInCrosshair(answer([MIDDLE, MIDDLE, IMAGE_SIDE / 4, IMAGE_SIDE / 2, 0.8]));
    expect({ x, y, width, height }).toEqual({ x: 0.375, y: 0.25, width: 0.25, height: 0.5 });
  });

  it('ignores people at the side', () => {
    expect(personInCrosshair(answer([40, MIDDLE, 50, 200, 0.9]))).toBeUndefined();
  });

  it('forgives aiming a bit outside the body', () => {
    expect(personInCrosshair(answer([MIDDLE + 53, MIDDLE, 100, 200, 0.9]))).toBeDefined();
  });

  it('ignores other things and what it is not sure about', () => {
    expect(personInCrosshair(answer([MIDDLE, MIDDLE, 100, 200, 0.1, 0.9]))).toBeUndefined();
  });

  it('chooses the surest when several are in the middle', () => {
    const person = personInCrosshair(answer([MIDDLE, MIDDLE, 80, 200, 0.5], [MIDDLE, MIDDLE, 160, 200, 0.9]));
    expect(person.width).toBe(0.5);
  });
});

describe('agree', () => {
  const right = answer([100, 100, 50, 80, 0.7], [200, 100, 50, 80, 0.1]);

  it('accepts tiny differences', () => {
    expect(agree(right, answer([100.1, 100, 50, 80.1, 0.701], [200, 100, 50, 80, 0.1]))).toBe(true);
  });

  it('notices a graphics card that calculates badly', () => {
    expect(agree(right, answer([3, 9, 1, 2, 0.0001], [4, 9, 1, 2, 0.0002]))).toBe(false);
    expect(agree(right, answer([NaN, 100, 50, 80, 0.7], [200, 100, 50, 80, 0.1]))).toBe(false);
  });
});
