import { describe, expect, it } from 'vitest';
import { JAR, WORLD, createHeap, jarLimit } from '../src/heap.js';
import { seededRandom } from '../src/seededRandom.js';

const LONGEST_SECONDS = 10;

/** Lets everything fall, and tells how many had landed when the jar broke. */
function pileUp({ defeated, limit, sizes = Array(defeated).fill(1) }) {
  const events = { landed: 0, brokeAt: undefined };
  const heap = createHeap({
    sizes,
    limit,
    random: seededRandom(7),
    onLand: () => { events.landed += 1; },
    onBreak: () => { events.brokeAt = events.landed; },
  });
  let seconds = 0;
  while (!heap.isOver() && seconds < 2 * LONGEST_SECONDS) {
    heap.step(1 / 120);
    seconds += 1 / 120;
  }
  return { ...events, balls: heap.balls, seconds };
}

const isInJar = ({ x, y }) => x > JAR.left && x < JAR.right && y < WORLD.height;
const topOf = (balls) => Math.min(...balls.map(({ y, radius }) => y - radius));

describe('the jar of defeated monsters', () => {
  it('breaks with the first monster over the record', () => {
    expect(jarLimit({ defeated: 12, previousRecord: 11 })).toBe(11);
    expect(pileUp({ defeated: 14, limit: 11 }).brokeAt).toBe(12);
  });

  it('stays whole when the record is only equalled', () => {
    const { brokeAt, landed, balls } = pileUp({ defeated: 11, limit: 11 });
    expect([brokeAt, landed]).toEqual([undefined, 11]);
    expect(balls.every(isInJar)).toBe(true);
  });

  it('is small in the first game, so that it always breaks', () => {
    expect(jarLimit({ defeated: 20, previousRecord: 0 })).toBe(5);
    expect(jarLimit({ defeated: 3, previousRecord: 0 })).toBe(2);
    expect(pileUp({ defeated: 1, limit: 0 }).brokeAt).toBe(1);
  });

  it.each([8, 11, 25, 60])('is about full with a record of %i', (record) => {
    const { balls } = pileUp({ defeated: record, limit: record });
    const height = WORLD.height - JAR.rim;
    expect(Math.abs(topOf(balls) - JAR.rim)).toBeLessThan(height * 0.35);
  });

  it('throws the monsters around when it breaks', () => {
    const { balls } = pileUp({ defeated: 26, limit: 25 });
    expect(balls.some(({ x }) => x > JAR.right)).toBe(true);
    for (const { x, y } of balls) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(WORLD.width);
      expect(y).toBeLessThan(WORLD.height);
    }
  });

  it.each([[59, 5], [30, 11], [90, 25]])('keeps %i monsters on the screen after breaking a jar for %i', (defeated, limit) => {
    expect(topOf(pileUp({ defeated, limit }).balls)).toBeGreaterThan(0);
  });

  it('never keeps the children waiting for long', () => {
    expect(pileUp({ defeated: 63, limit: 60 }).seconds).toBeLessThan(LONGEST_SECONDS);
  });

  it('makes giants bigger', () => {
    const [small, giant] = pileUp({ defeated: 2, limit: 11, sizes: [1, 1.5] }).balls;
    expect(giant.radius).toBeCloseTo(small.radius * 1.5);
  });
});
