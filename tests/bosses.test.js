import { describe, expect, it } from 'vitest';
import { BOSS_AT_MS, ROUND_MS, battleAt } from '../src/battle.js';
import { BITE_EVERY_MS, BOSS_ID, CANDLE_MS, COLOR_MS, DIZZY_MS, REVIVE_MS, nextBoss } from '../src/bosses.js';
import { MONSTER_TYPES, isBoss } from '../src/monsters.js';

const SEED = 1_800_000_000_123;
const LANDED = BOSS_AT_MS + 1000;
const battle = (boss, elapsedMs, { hits = [], playerCount = 1, seed = SEED } = {}) => battleAt({ seed, boss, playerCount, hits, elapsedMs });
const shoot = (target, count, start) => Array.from({ length: count }, (_, shot) => ({ target, at: start + shot * 10 }));

describe('the queen', () => {
  const guardsOf = ({ monsters }) => monsters.filter(({ tiedTo }) => tiedTo === BOSS_ID);
  const queenOf = ({ monsters }) => monsters.find(isBoss);
  const popGuards = (at, hits = []) => guardsOf(battle('queen', at, { hits })).map(({ id }, index) => ({ target: id, at: at + index * 100 }));

  it('cannot be hurt while she has guards', () => {
    const now = battle('queen', LANDED + 500, { hits: shoot(BOSS_ID, 10, LANDED) });
    expect(guardsOf(now).length).toBeGreaterThanOrEqual(4);
    expect(queenOf(now)).toMatchObject({ life: 1, isShielded: true, canBeHit: false });
  });

  it('has more guards against more friends', () => {
    expect(guardsOf(battle('queen', LANDED, { playerCount: 4 })).length).toBeGreaterThan(guardsOf(battle('queen', LANDED)).length);
  });

  it('is dizzy for a while without guards, and then calls more', () => {
    const popping = popGuards(LANDED);
    const dizzyAt = popping.at(-1).at;
    const hits = [...popping, ...shoot(BOSS_ID, 2, dizzyAt + 100)];
    const dizzy = queenOf(battle('queen', dizzyAt + 1000, { hits }));
    expect(dizzy).toMatchObject({ isShielded: false, canBeHit: true });
    expect(dizzy.life).toBeLessThan(1);
    const later = battle('queen', dizzyAt + DIZZY_MS + 1000, { hits });
    expect(queenOf(later)).toMatchObject({ isShielded: true, life: dizzy.life });
    expect(guardsOf(later).length).toBeGreaterThanOrEqual(4);
  });

  it('can be defeated, and her guards go with her', () => {
    const popping = popGuards(LANDED);
    const hits = [...popping, ...shoot(BOSS_ID, MONSTER_TYPES.queen.lifePerPlayer, popping.at(-1).at + 100)];
    const now = battle('queen', popping.at(-1).at + 1000, { hits });
    expect(now.defeated.filter(isBoss)).toHaveLength(1);
    expect(guardsOf(now)).toEqual([]);
  });
});

describe('the triplets', () => {
  const playerCount = 2;
  const life = MONSTER_TYPES.triplets.lifePerPlayer * playerCount;
  const triplets = (elapsedMs, hits = []) => battle('triplets', elapsedMs, { hits, playerCount });
  const [first, second, third] = triplets(LANDED).monsters.filter(isBoss).map(({ id }) => id);
  const find = ({ monsters }, id) => monsters.find((monster) => monster.id === id);

  it('come back with half their life when the others do not fall in time', () => {
    const hits = shoot(first, life, LANDED);
    const fellAt = hits.at(-1).at;
    expect(find(triplets(fellAt + REVIVE_MS - 1, hits), first)).toMatchObject({ isDown: true, canBeHit: false });
    expect(find(triplets(fellAt + REVIVE_MS, hits), first)).toMatchObject({ isDown: false, canBeHit: true, life: 0.5 });
  });

  it('come back again and again', () => {
    const falling = shoot(first, life, LANDED);
    const hits = [...falling, ...shoot(first, life / 2, falling.at(-1).at + REVIVE_MS)];
    const now = triplets(hits.at(-1).at + REVIVE_MS, hits);
    expect(find(now, first).life).toBe(0.5);
    expect(now.defeated.some(isBoss)).toBe(false);
  });

  it('are defeated once the three are down at the same time', () => {
    const hits = [first, second, third].flatMap((id, index) => shoot(id, life, LANDED + index * 1000));
    expect(triplets(hits.at(-1).at - 1, hits.slice(0, -1)).defeated.some(isBoss)).toBe(false);
    expect(triplets(hits.at(-1).at, hits).defeated.filter(isBoss)).toHaveLength(3);
  });

  it('ignore the paint while they are down', () => {
    const hits = shoot(first, life + 5, LANDED);
    expect(find(triplets(hits.at(-1).at + REVIVE_MS, hits), first).life).toBe(0.5);
  });

  it('do not jump when they come back', () => {
    const hits = shoot(first, life, LANDED).map((hit) => ({ ...hit, freezesMs: 1500 }));
    const revivesAt = hits.at(-1).at + REVIVE_MS;
    const [before, after] = [revivesAt - 10, revivesAt + 10].map((at) => find(triplets(at, hits), first));
    expect(Math.abs(before.yaw - after.yaw)).toBeLessThan(0.02);
  });

  it('leave some ordinary monsters coming', () => {
    const known = new Set(triplets(BOSS_AT_MS - 1).monsters.map(({ id }) => id));
    const hits = [];
    let hasNew = false;
    for (let at = 0; at < ROUND_MS; at += 300) {
      const target = triplets(at, hits).monsters.find((monster) => !isBoss(monster) && monster.canBeHit);
      if (at < BOSS_AT_MS) triplets(at, hits).monsters.forEach(({ id }) => known.add(id));
      else hasNew ||= triplets(at, hits).monsters.some((monster) => !isBoss(monster) && !known.has(monster.id));
      if (target) hits.push({ target: target.id, at });
    }
    expect(hasNew).toBe(true);
  });
});

describe('the glutton', () => {
  const eatenAt = BOSS_AT_MS + BITE_EVERY_MS;
  const bossOf = ({ monsters }) => monsters.find(isBoss);

  it('swallows whoever nobody paints, which heals it and makes it bigger', () => {
    const hits = shoot(BOSS_ID, 10, LANDED);
    const before = bossOf(battle('glutton', LANDED + 1000, { hits }));
    const after = bossOf(battle('glutton', eatenAt, { hits }));
    expect(after.life).toBeGreaterThan(before.life);
    expect(after.radius).toBeGreaterThan(before.radius);
  });

  it('gets nothing when they are painted before', () => {
    const hits = shoot(BOSS_ID, 10, LANDED);
    const [{ id }] = battle('glutton', LANDED, {}).monsters.filter(({ isUrgent }) => isUrgent);
    const saved = [...hits, ...shoot(id, 2, LANDED)];
    expect(bossOf(battle('glutton', eatenAt, { hits: saved })).life).toBe(bossOf(battle('glutton', LANDED + 1000, { hits })).life);
  });
});

describe('the cake', () => {
  const candlesOf = ({ monsters }) => monsters.filter(({ type }) => type === 'candle');
  const cakeOf = ({ monsters }) => monsters.find(isBoss);
  const putOut = (at, hits = []) => [...hits, ...candlesOf(battle('cake', at, { hits })).map(({ id }, index) => ({ target: id, at: at + index }))];

  it('does not care about paint, only about its candles', () => {
    expect(cakeOf(battle('cake', LANDED + 500, { hits: shoot(BOSS_ID, 30, LANDED) }))).toMatchObject({ life: 1, canBeHit: false });
  });

  it('lights a candle again when the others are not out in time', () => {
    const [candle] = candlesOf(battle('cake', LANDED));
    const now = (at) => candlesOf(battle('cake', at, { hits: [{ target: candle.id, at: LANDED }] })).find(({ id }) => id === candle.id);
    expect(now(LANDED + CANDLE_MS - 1).isDown).toBe(true);
    expect(now(LANDED + CANDLE_MS).isDown).toBe(false);
  });

  it('is defeated after losing its three slices, and the candles are not monsters', () => {
    let hits = [];
    const slices = [];
    for (const at of [LANDED, LANDED + 3000, LANDED + 6000]) {
      slices.push(cakeOf(battle('cake', at, { hits })).slices);
      hits = putOut(at, hits);
    }
    expect(slices).toEqual([3, 2, 1]);
    expect(battle('cake', LANDED + 7000, { hits }).defeated.filter(({ id }) => id >= BOSS_ID).map(({ type }) => type)).toEqual(['cake']);
  });
});

describe('the sleeper', () => {
  const bossOf = ({ monsters }) => monsters.find(isBoss);
  const singersOf = ({ monsters }) => monsters.filter(({ isSinging }) => isSinging);
  const waking = shoot(BOSS_ID, 4, LANDED);
  const awakeFor = (hits) => {
    let ms = 0;
    while (!bossOf(battle('sleeper', LANDED + 100 + ms, { hits })).isAsleep) ms += 100;
    return ms;
  };

  it('is hurt only when it is awake', () => {
    expect(bossOf(battle('sleeper', LANDED + 100, { hits: waking.slice(1) }))).toMatchObject({ isAsleep: true, life: 1 });
    expect(bossOf(battle('sleeper', LANDED + 200, { hits: [...waking, ...shoot(BOSS_ID, 3, LANDED + 100)] }))).toMatchObject({ isAsleep: false });
    expect(bossOf(battle('sleeper', LANDED + 200, { hits: [...waking, ...shoot(BOSS_ID, 3, LANDED + 100)] })).life).toBeLessThan(1);
  });

  it('is awake for longer when nobody sings', () => {
    const quiet = singersOf(battle('sleeper', LANDED)).map(({ id }) => ({ target: id, at: LANDED }));
    expect(awakeFor([...quiet, ...waking])).toBeGreaterThan(awakeFor(waking) + 3000);
  });

  it('heals while it sleeps', () => {
    const hits = [...waking, ...shoot(BOSS_ID, 6, LANDED + 100)];
    const life = (at) => bossOf(battle('sleeper', at, { hits })).life;
    expect(life(LANDED + 15_000)).toBeGreaterThan(life(LANDED + 1000));
  });
});

describe('the mirror', () => {
  const mirrorAt = (at, hits) => battle('mirror', at, { hits }).monsters.find(isBoss);
  const { paint } = mirrorAt(LANDED);
  const paintIt = (color) => shoot(BOSS_ID, 3, LANDED).map((hit) => ({ ...hit, color }));

  it('is hurt only by its own colour', () => {
    const other = paint === 'green' ? 'amber' : 'green';
    expect(mirrorAt(LANDED + 100, paintIt(other)).life).toBe(1);
    expect(mirrorAt(LANDED + 100, paintIt(paint)).life).toBeLessThan(1);
    expect(mirrorAt(LANDED + 100, paintIt('all')).life).toBeLessThan(1);
  });

  it('never keeps its colour for long', () => {
    const paints = Array.from({ length: 6 }, (_, turn) => mirrorAt(LANDED + turn * COLOR_MS).paint);
    paints.slice(1).forEach((next, index) => expect(next).not.toBe(paints[index]));
  });
});

describe('next boss', () => {
  const first = { boss: 1, octopus: 1, giantUnicorn: 1 };
  const second = { ...first, queen: 1, glutton: 1 };
  const all = Object.fromEntries(Object.keys(MONSTER_TYPES).map((type) => [type, 1]));
  const possible = (options) => new Set(Array.from({ length: 100 }, (_, index) => nextBoss({ playerCount: 1, ...options, random: () => index / 100 })));

  it('is an easy one until the three of them are defeated', () => {
    expect(possible({ album: {} })).toEqual(new Set(['boss', 'octopus', 'giantUnicorn']));
    expect(possible({ album: { boss: 1 }, playerCount: 4 })).toEqual(new Set(['octopus', 'giantUnicorn']));
  });

  it('is one that is not in the album yet', () => {
    expect(possible({ album: first })).toEqual(new Set(['queen', 'glutton']));
    expect(possible({ album: second, playerCount: 2 })).toEqual(new Set(['triplets', 'cake']));
  });

  it('is never the triplets for a single player, who meets the others without them', () => {
    expect(possible({ album: second })).toEqual(new Set(['cake']));
    expect(possible({ album: { ...second, cake: 1 } })).toEqual(new Set(['sleeper', 'mirror']));
    expect(possible({ album: all })).not.toContain('triplets');
  });

  it('is not the same twice in a row', () => {
    expect(possible({ album: all, playerCount: 2, lastBoss: 'queen' }).size).toBe(8);
    expect(possible({ album: second, lastBoss: 'cake' })).toEqual(new Set(Object.keys(second)));
  });
});
