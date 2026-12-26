import { describe, expect, it } from 'vitest';
import { FLEE_MS, MONSTER_TYPES, angleBetween, isAimedAt, liveMonster, monsterAt } from '../src/monsters.js';

const DEGREE = Math.PI / 180;
const LANDED = 1000;
const shots = (times, damage = 1) => times.map((at) => ({ at, damage }));
const born = (type, times = [], { damage, ...options } = {}) =>
  liveMonster({ id: 10, type, seed: 1_800_000_000_123, playerCount: 1, arrivesAt: 0, place: { yaw: 0, pitch: 0 }, hits: shots(times, damage), ...options });
const every = (step, count, start = LANDED) => Array.from({ length: count }, (_, index) => start + index * step);

describe('monster', () => {
  it('loses life with every hit until it is defeated', () => {
    const { life } = MONSTER_TYPES.small;
    expect(monsterAt(born('small', [LANDED]), 2000).life).toBeCloseTo(1 - 1 / life);
    expect(born('small', every(300, life - 1)).defeatedAt).toBeUndefined();
    expect(born('small', every(300, life)).defeatedAt).toBe(LANDED + 300 * (life - 1));
  });

  it('cannot be hit before it has arrived', () => {
    expect(monsterAt(born('small', [100]), 2000).life).toBe(1);
    expect(monsterAt(born('small'), 100).canBeHit).toBe(false);
  });

  it('loses more life with a stronger hit', () => {
    expect(born('small', [LANDED], { damage: 3 }).defeatedAt).toBe(LANDED);
    expect(monsterAt(born('fat', [LANDED], { damage: 3 }), 2000).life).toBeCloseTo(0.5);
  });

  it('needs more hits from more friends only when it is the boss', () => {
    const hits = every(300, MONSTER_TYPES.boss.lifePerPlayer);
    expect(born('boss', hits).defeatedAt).toBeDefined();
    expect(born('boss', hits, { playerCount: 2 }).defeatedAt).toBeUndefined();
  });
});

describe('scared monster', () => {
  const { life, flees } = MONSTER_TYPES.scared;
  const lifeLeft = 1 - 1 / (flees + 1);
  const hits = every(300, life / (flees + 1));
  const fledAt = hits.at(-1);
  const story = born('scared', hits);

  it('flies away without jumping from one place to another', () => {
    for (let time = fledAt - 200; time < fledAt + FLEE_MS + 200; time += 16) {
      expect(angleBetween(monsterAt(story, time), monsterAt(story, time + 16))).toBeLessThan(6 * DEGREE);
    }
  });

  it('ends far away, alive and with the same life', () => {
    const [before, flying, after] = [fledAt, fledAt + FLEE_MS / 2, fledAt + FLEE_MS].map((time) => monsterAt(story, time));
    expect(angleBetween(before, after)).toBeGreaterThan(60 * DEGREE);
    expect(flying).toMatchObject({ isFleeing: true, canBeHit: false });
    expect(flying.life).toBeCloseTo(lifeLeft);
    expect(after).toMatchObject({ isFleeing: false, canBeHit: true });
    expect(after.life).toBeCloseTo(lifeLeft);
  });

  it('flees also when a strong hit takes more life than needed', () => {
    const strong = born('scared', [LANDED], { damage: 3 });
    expect(monsterAt(strong, LANDED + 100).isFleeing).toBe(true);
  });

  it('flees again to another place when it is found', () => {
    const foundAt = fledAt + FLEE_MS;
    const again = [...hits, ...every(300, hits.length, foundAt)];
    const flying = monsterAt(born('scared', again), again.at(-1) + 100);
    const landed = monsterAt(born('scared', again), again.at(-1) + FLEE_MS);
    expect(flying.isFleeing).toBe(true);
    expect(angleBetween(landed, monsterAt(story, foundAt))).toBeGreaterThan(60 * DEGREE);
  });
});

describe('fast monster', () => {
  it('flees once before it is defeated', () => {
    const story = born('fast', [LANDED]);
    expect(monsterAt(story, LANDED + 100).isFleeing).toBe(true);
    expect(born('fast', [LANDED, LANDED + FLEE_MS]).defeatedAt).toBe(LANDED + FLEE_MS);
  });
});

describe('attack', () => {
  const { attackEveryMs } = MONSTER_TYPES.fat;
  const landsAt = born('fat').landsAt;
  const spitsAt = landsAt + attackEveryMs;

  it('warns by puffing its cheeks before it spits', () => {
    expect(monsterAt(born('fat'), spitsAt - 100)).toMatchObject({ spits: 0 });
    expect(monsterAt(born('fat'), spitsAt - 100).puff).toBeGreaterThan(0.8);
    expect(monsterAt(born('fat'), spitsAt + 100)).toMatchObject({ spits: 1, puff: 0 });
  });

  it('is stopped by a hit while it puffs', () => {
    const story = born('fat', [spitsAt - 500]);
    expect(monsterAt(story, spitsAt - 100).puff).toBe(0);
    expect(monsterAt(story, spitsAt + 100).spits).toBe(0);
  });

  it('is not stopped by an earlier hit', () => {
    expect(monsterAt(born('fat', [landsAt + 100]), spitsAt + 100).spits).toBe(1);
  });

  it('of the boss is stopped by one strong hit', () => {
    const bossSpitsAt = born('boss').landsAt + MONSTER_TYPES.boss.attackEveryMs;
    expect(monsterAt(born('boss', [bossSpitsAt - 1000], { damage: 3 }), bossSpitsAt + 1).spits).toBe(0);
  });

  it('of the boss needs several hits to stop', () => {
    const bossSpitsAt = born('boss').landsAt + MONSTER_TYPES.boss.attackEveryMs;
    expect(monsterAt(born('boss', every(300, 1, bossSpitsAt - 1000)), bossSpitsAt + 1).spits).toBe(1);
    expect(monsterAt(born('boss', every(300, 3, bossSpitsAt - 1000)), bossSpitsAt + 1).spits).toBe(0);
  });
});

describe('freezing', () => {
  const FREEZE_MS = 1000;
  const freeze = (at) => ({ at, damage: 1, freezesMs: FREEZE_MS });
  const frozen = (type, ...times) => born(type, [], { hits: times.map(freeze) });

  it('keeps a monster still for a while, and then it goes on from there', () => {
    const story = frozen('fat', 2000);
    const [before, during, after] = [2000, 2900, 2000 + FREEZE_MS].map((at) => monsterAt(story, at));
    expect(during).toMatchObject({ isFrozen: true, yaw: before.yaw, pitch: before.pitch });
    expect(after).toMatchObject({ isFrozen: false, yaw: before.yaw });
    expect(monsterAt(story, 3500).yaw).not.toBe(before.yaw);
  });

  it('delays the attack', () => {
    const spitsAt = born('fat').landsAt + MONSTER_TYPES.fat.attackEveryMs;
    expect(monsterAt(frozen('fat', 2000), spitsAt + 1).spits).toBe(0);
    expect(monsterAt(frozen('fat', 2000), spitsAt + FREEZE_MS + 1).spits).toBe(1);
  });

  it('does not let it flee', () => {
    expect(monsterAt(born('fast', [LANDED]), LANDED + 100).isFleeing).toBe(true);
    expect(monsterAt(frozen('fast', LANDED), LANDED + 100).isFleeing).toBe(false);
  });

  it('cannot last forever', () => {
    const story = frozen('boss', ...every(300, 10));
    const stillMs = every(100, 60).filter((at) => monsterAt(story, at).isFrozen).length * 100;
    expect(stillMs).toBeLessThan(3000);
  });
});

describe('giant unicorn', () => {
  it('remembers after fleeing that it has spat', () => {
    const { attackEveryMs, lifePerPlayer } = MONSTER_TYPES.giantUnicorn;
    const spatAt = born('giantUnicorn').landsAt + attackEveryMs + 1;
    const hits = every(300, lifePerPlayer / 2, spatAt);
    const story = born('giantUnicorn', hits);
    expect(monsterAt(story, hits.at(-1) + 100)).toMatchObject({ isFleeing: true, spits: 1 });
    expect(monsterAt(story, hits.at(-1) + FLEE_MS + 100).spits).toBe(1);
  });
});

describe('aiming', () => {
  const target = monsterAt(born('small'), 2000);

  it('hits the monster in front of the phone and misses it to the side', () => {
    expect(isAimedAt(target, target)).toBe(true);
    expect(isAimedAt({ yaw: target.yaw + 30 * DEGREE, pitch: target.pitch }, target)).toBe(false);
  });

  it('measures angles across the full turn', () => {
    expect(angleBetween({ yaw: 179 * DEGREE, pitch: 0 }, { yaw: -179 * DEGREE, pitch: 0 })).toBeCloseTo(2 * DEGREE);
  });
});
