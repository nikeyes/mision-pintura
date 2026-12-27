import { describe, expect, it } from 'vitest';
import { Spring } from '../../src/laser/spring.js';

const after = (seconds, frame, spring = new Spring()) => {
  for (let time = 0; time < seconds - 1e-9; time += frame) spring.step(1, frame);
  return spring.value;
};

describe('a spring', () => {
  it('goes to its target and stays there', () => {
    expect(after(2, 1 / 60)).toBeCloseTo(1, 3);
  });

  it('comes back after a push', () => {
    const spring = new Spring();
    spring.push(4);
    spring.step(0, 1 / 60);
    expect(spring.value).toBeGreaterThan(0);
    for (let frame = 0; frame < 120; frame += 1) spring.step(0, 1 / 60);
    expect(spring.value).toBeCloseTo(0, 3);
  });

  it('moves the same in slow and fast phones', () => {
    expect(after(0.2, 1 / 20)).toBeCloseTo(after(0.2, 1 / 120), 1);
  });

  it('does not go crazy when the phone stops for a while', () => {
    expect(Math.abs(after(5, 5))).toBeLessThan(2);
  });
});
