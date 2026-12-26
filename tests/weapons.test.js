import { describe, expect, it } from 'vitest';
import { WEAPONS, createTrigger } from '../src/weapons.js';

/** The times when a finger that never stops touching manages to shoot. */
function shotsOf(weapon, until) {
  const trigger = createTrigger(WEAPONS[weapon]);
  const shots = [];
  for (let now = 0; now < until; now += 10) if (trigger.fire(now)) shots.push(now);
  return shots;
}

describe('trigger', () => {
  it('needs a moment between shots', () => {
    expect(shotsOf('classic', 1000)).toEqual([0, 300, 600, 900]);
  });

  it('stops to reload after emptying the burst blaster', () => {
    const { shots, restMs, reloadMs } = WEAPONS.burst;
    const times = shotsOf('burst', shots * restMs + reloadMs + 1);
    expect(times).toHaveLength(shots + 1);
    expect(times[shots] - times[shots - 1]).toBe(restMs + reloadMs);
  });

  it('is full again after a pause', () => {
    const { shots, restMs, reloadMs } = WEAPONS.burst;
    const trigger = createTrigger(WEAPONS.burst);
    trigger.fire(0);
    const later = restMs + reloadMs;
    const inARow = Array.from({ length: shots }, (_, index) => trigger.fire(later + index * restMs));
    expect(inARow.every(Boolean)).toBe(true);
  });

  it('tells how much is left only when the wait is long', () => {
    const trigger = createTrigger(WEAPONS.balloon);
    expect(trigger.charge(0)).toBe(1);
    trigger.fire(0);
    expect(trigger.charge(WEAPONS.balloon.restMs / 2)).toBeCloseTo(0.5);
    const quick = createTrigger(WEAPONS.classic);
    quick.fire(0);
    expect(quick.charge(10)).toBe(1);
  });
});
