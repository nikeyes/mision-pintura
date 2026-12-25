import { describe, expect, it } from 'vitest';
import { alignTo, directionOf, eyeFrom, verticalFov } from '../src/eye.js';

const DEGREE = Math.PI / 180;
// A phone held upright, as when taking a photo.
const upright = (alpha, beta = 90) => ({ alpha, beta, gamma: 0 });

describe('where the phone looks', () => {
  it('looks at the horizon when held upright, and up when leaning back', () => {
    expect(directionOf(eyeFrom(upright(0), 0)).pitch).toBeCloseTo(0);
    expect(directionOf(eyeFrom(upright(0, 110), 0)).pitch).toBeCloseTo(20 * DEGREE);
  });

  it('follows the player who turns around', () => {
    expect(directionOf(eyeFrom(upright(40), 0)).yaw).toBeCloseTo(40 * DEGREE);
  });

  it('looks at the same place when the phone is turned on its side', () => {
    const { yaw, pitch } = directionOf(eyeFrom({ alpha: 90, beta: 0, gamma: -90 }, 90));
    expect(yaw).toBeCloseTo(0);
    expect(pitch).toBeCloseTo(0);
  });

  it('agrees between phones that aimed at the same place, whatever their sensors call north', () => {
    const [ana, leo] = [200, 35].map((north) => {
      const align = alignTo(eyeFrom(upright(north), 0));
      return directionOf(align(eyeFrom(upright(north + 90, 100), 0)));
    });
    expect(ana.yaw).toBeCloseTo(90 * DEGREE);
    expect(leo.yaw).toBeCloseTo(ana.yaw);
    expect(leo.pitch).toBeCloseTo(ana.pitch);
  });
});

describe('verticalFov', () => {
  it('sees more upwards when the phone is upright than on its side', () => {
    const video = { width: 1280, height: 720 };
    const portrait = verticalFov({ width: 390, height: 844 }, { width: 720, height: 1280 });
    expect(portrait).toBeCloseTo(65);
    expect(verticalFov({ width: 844, height: 390 }, video)).toBeLessThan(40);
  });
});
