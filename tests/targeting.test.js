import { describe, expect, it } from 'vitest';
import { findNearestTargetAt, toScreenBox } from '../src/targeting.js';

describe('toScreenBox', () => {
  it('scales a detection when video and screen have the same shape', () => {
    const box = { x: 10, y: 20, width: 30, height: 40 };
    expect(toScreenBox(box, { width: 100, height: 100 }, { width: 200, height: 200 }))
      .toEqual({ x: 20, y: 40, width: 60, height: 80 });
  });

  it('accounts for the sides cropped when a landscape video covers a portrait screen', () => {
    const box = { x: 50, y: 0, width: 100, height: 100 };
    expect(toScreenBox(box, { width: 200, height: 100 }, { width: 100, height: 100 }))
      .toEqual({ x: 0, y: 0, width: 100, height: 100 });
  });
});

describe('findNearestTargetAt', () => {
  const far = { x: 40, y: 40, width: 20, height: 20 };
  const near = { x: 0, y: 0, width: 100, height: 100 };

  it('finds the target under the crosshair', () => {
    expect(findNearestTargetAt({ x: 50, y: 50 }, [far])).toBe(far);
  });

  it('finds nothing when the crosshair is outside every target', () => {
    expect(findNearestTargetAt({ x: 90, y: 90 }, [far])).toBeUndefined();
  });

  it('picks the nearest (largest) person when targets overlap', () => {
    expect(findNearestTargetAt({ x: 50, y: 50 }, [far, near])).toBe(near);
  });
});
