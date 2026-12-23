import { describe, expect, it } from 'vitest';
import { splatPath } from '../src/splat.js';

describe('splatPath', () => {
  it('draws the same splat for the same seed and a different one for another', () => {
    expect(splatPath(4)).toBe(splatPath(4));
    expect(splatPath(4)).not.toBe(splatPath(5));
  });
});
