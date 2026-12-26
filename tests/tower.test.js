import { describe, expect, it } from 'vitest';
import { landingTimes } from '../src/tower.js';

const gaps = (times) => times.slice(1).map((time, index) => time - times[index]);

describe('tower of defeated monsters', () => {
  it('is empty when no monster was defeated', () => {
    expect(landingTimes({ defeated: 0, previousRecord: 5 })).toEqual([]);
  });

  it('piles up the monsters one by one at the same pace', () => {
    const [first, ...others] = gaps(landingTimes({ defeated: 5, previousRecord: 5 }));
    expect(first).toBeGreaterThan(0);
    for (const gap of others) expect(gap).toBeCloseTo(first);
  });

  it('waits before the monster that beats the record', () => {
    const [first, second, beforeRecord, afterRecord] = gaps(landingTimes({ defeated: 5, previousRecord: 3 }));
    expect(second).toBeCloseTo(first);
    expect(beforeRecord).toBeGreaterThan(first * 2);
    expect(afterRecord).toBeCloseTo(first);
  });

  it('never keeps the children waiting for long', () => {
    expect(landingTimes({ defeated: 40, previousRecord: 39 }).at(-1)).toBeLessThan(5000);
  });
});
