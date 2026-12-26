import { describe, expect, it } from 'vitest';
import { HITS_PER_PLAYER, angleBetween, isAimedAt, monsterAt, monsterLook } from '../src/monsters.js';

const SEED = 1_800_000_000_123;
const DEGREE = Math.PI / 180;
const monster = (teamHits, options) => monsterAt({ seed: SEED, teamHits, playerCount: 1, elapsedMs: 0, ...options });

describe('shared monster', () => {
  it('is the same on every phone that knows the same hits', () => {
    expect(monster(4, { elapsedMs: 5000 })).toEqual(monster(4, { elapsedMs: 5000 }));
  });

  it('is somewhere else in another round', () => {
    expect(monster(0).yaw).not.toBeCloseTo(monster(0, { seed: SEED + 70_000 }).yaw);
  });

  it('loses life with the hits of anybody', () => {
    expect(monster(0).life).toBe(1);
    expect(monster(HITS_PER_PLAYER / 2).life).toBe(0.5);
  });

  it('is defeated and followed by a new one', () => {
    expect(monster(HITS_PER_PLAYER - 1).defeated).toBe(0);
    expect(monster(HITS_PER_PLAYER)).toMatchObject({ defeated: 1, life: 1 });
  });

  it('is remembered with its own look', () => {
    for (const number of [0, 1, 2, 3]) {
      expect(monster(HITS_PER_PLAYER * number)).toMatchObject(monsterLook(SEED, number));
    }
  });

  it('needs more hits when more friends play', () => {
    expect(monster(HITS_PER_PLAYER, { playerCount: 3 })).toMatchObject({ defeated: 0 });
    expect(monster(HITS_PER_PLAYER * 3, { playerCount: 3 })).toMatchObject({ defeated: 1 });
  });

  it('stays the same monster but far away after losing half its life', () => {
    const [before, after] = [monster(HITS_PER_PLAYER / 2 - 1), monster(HITS_PER_PLAYER / 2)];
    expect(after.leaps).toBe(before.leaps + 1);
    expect([after.color, after.radius]).toEqual([before.color, before.radius]);
    expect(angleBetween(before, after)).toBeGreaterThan(60 * DEGREE);
  });

  it('never makes children look at the floor or the ceiling', () => {
    for (let teamHits = 0; teamHits < 300; teamHits += 3) {
      const { pitch } = monster(teamHits, { elapsedMs: teamHits * 171 });
      expect(pitch).toBeGreaterThan(-15 * DEGREE);
      expect(pitch).toBeLessThan(35 * DEGREE);
    }
  });
});

describe('aiming', () => {
  it('hits the monster in front of the phone and misses it to the side', () => {
    const target = monster(0);
    expect(isAimedAt(target, target)).toBe(true);
    expect(isAimedAt({ yaw: target.yaw + 30 * DEGREE, pitch: target.pitch }, target)).toBe(false);
  });

  it('measures angles across the full turn', () => {
    expect(angleBetween({ yaw: 179 * DEGREE, pitch: 0 }, { yaw: -179 * DEGREE, pitch: 0 })).toBeCloseTo(2 * DEGREE);
  });
});
