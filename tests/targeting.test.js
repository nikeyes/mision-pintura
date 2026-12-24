import { describe, expect, it } from 'vitest';
import { aimedSquareInVideo, findTargetAt, toScreenBox } from '../src/targeting.js';

describe('aimed square', () => {
  it('takes the middle of a landscape video that covers a portrait screen', () => {
    // The screen shows the central 50 x 100 of the video, and the square is as wide as that.
    expect(aimedSquareInVideo({ width: 200, height: 100 }, { width: 100, height: 200 }))
      .toEqual({ x: 75, y: 25, side: 50 });
  });

  it('places a detection on a portrait screen', () => {
    expect(toScreenBox({ x: 0.5, y: 0, width: 0.25, height: 1 }, { width: 100, height: 200 }))
      .toEqual({ x: 50, y: 50, width: 25, height: 100 });
  });

  it('places a detection on a landscape screen', () => {
    expect(toScreenBox({ x: 0, y: 0.5, width: 1, height: 0.5 }, { width: 200, height: 100 }))
      .toEqual({ x: 50, y: 50, width: 100, height: 50 });
  });
});

describe('findTargetAt', () => {
  const cup = { x: 40, y: 40, width: 20, height: 20 };
  const table = { x: 0, y: 0, width: 100, height: 100 };

  it('finds the target under the crosshair', () => {
    expect(findTargetAt({ x: 50, y: 50 }, [cup])).toBe(cup);
  });

  it('finds nothing when the crosshair is outside every target', () => {
    expect(findTargetAt({ x: 90, y: 90 }, [cup])).toBeUndefined();
  });

  it('aims at the cup and not at the table under it', () => {
    expect(findTargetAt({ x: 50, y: 50 }, [table, cup])).toBe(cup);
  });
});
