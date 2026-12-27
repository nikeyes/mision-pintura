import { describe, expect, it } from 'vitest';
import { BOSS_AT_MS, ROUND_MS, battleAt } from '../src/battle.js';
import { BALD_MS, BITE_EVERY_MS, BOSS_ID, CANDLE_MS, COLOR_MS, DIZZY_MS, OUT_MS, REVIVE_MS, SHOW_MS, TOGETHER_MS, WORM_PARTS, nextBoss } from '../src/bosses.js';
import { MONSTER_TYPES, isBoss } from '../src/monsters.js';
import { PAINT_COLORS } from '../src/paintColors.js';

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

describe('the matryoshka', () => {
  const dollAt = (at, hits) => battle('matryoshka', at, { hits }).monsters.find(isBoss);

  it('has a smaller one inside, with the life that was left', () => {
    const hits = shoot(BOSS_ID, 5, LANDED);
    const [before, after] = [dollAt(LANDED, []), dollAt(LANDED + 1000, hits)];
    expect(after.radius).toBeLessThan(before.radius);
    expect(after).toMatchObject({ stage: 1, canBeHit: true });
    expect(after.life).toBeCloseTo(10 / 15);
  });

  it('is there all the time, also when a hit is a bit ahead of the clock of the phone', () => {
    const hits = shoot(BOSS_ID, 5, LANDED);
    expect(dollAt(hits.at(-1).at - 1, hits)).toMatchObject({ stage: 0 });
    expect(dollAt(hits.at(-1).at, hits)).toMatchObject({ stage: 1 });
  });

  it('is defeated only when the smallest one is', () => {
    const hits = [5, 4, 3, 3].flatMap((life, stage) => shoot(BOSS_ID, life, LANDED + stage * 1000));
    expect(battle('matryoshka', LANDED + 5000, { hits: hits.slice(0, -1) }).defeated.some(isBoss)).toBe(false);
    expect(battle('matryoshka', LANDED + 5000, { hits }).defeated.filter(isBoss)).toHaveLength(1);
  });
});

describe('the egg', () => {
  const eggAt = (at, options) => battle('egg', at, options).monsters.find(isBoss);

  it('hatches after enough paint, and what comes out depends on the mission', () => {
    const hits = shoot(BOSS_ID, 8, LANDED);
    expect(eggAt(LANDED + 1000).baby).toBeUndefined();
    const babies = Array.from({ length: 30 }, (_, index) => eggAt(LANDED + 1000, { hits, seed: SEED + index }).baby);
    expect(new Set(babies)).toEqual(new Set(['dragon', 'dinosaur', 'chick']));
  });
});

describe('the sheep', () => {
  const sheepAt = (at, hits) => battle('sheep', at, { hits }).monsters.find(isBoss);
  const shearing = shoot(BOSS_ID, 5, LANDED);

  it('loses only wool until she has none', () => {
    const now = sheepAt(LANDED + 40, shearing.slice(1));
    expect(now.life).toBe(1);
    expect(now.wool).toBeLessThan(0.5);
    expect(sheepAt(LANDED + 200, [...shearing, ...shoot(BOSS_ID, 2, LANDED + 100)])).toMatchObject({ wool: 0 });
    expect(sheepAt(LANDED + 200, [...shearing, ...shoot(BOSS_ID, 2, LANDED + 100)]).life).toBeLessThan(1);
  });

  it('grows her wool again, little by little or after being bald', () => {
    expect(sheepAt(LANDED + 20_000, shearing.slice(1)).wool).toBe(1);
    expect(sheepAt(LANDED + 40 + BALD_MS, shearing).wool).toBeCloseTo(1);
  });
});

describe('the worm', () => {
  const partsOf = ({ monsters }) => monsters.filter(({ type }) => type === 'wormPart');
  const tailOf = (now) => partsOf(now).find(({ canBeHit }) => canBeHit);
  /** Always paints the last part. */
  const popParts = (count) => {
    const hits = [];
    for (let at = LANDED; hits.length < count; at += 300) hits.push({ target: tailOf(battle('worm', at, { hits })).id, at });
    return hits;
  };

  it('goes around the player, and only its last part can be hurt', () => {
    const now = battle('worm', LANDED);
    expect(partsOf(now)).toHaveLength(WORM_PARTS);
    expect(partsOf(now).filter(({ canBeHit }) => canBeHit)).toHaveLength(1);
    expect(now.monsters.find(isBoss).canBeHit).toBe(false);
    const behind = partsOf(now).filter(({ yaw }) => Math.cos(yaw) < 0);
    expect(behind.length).toBeGreaterThan(2);
  });

  it('loses its parts one after another, and then its head can be hurt', () => {
    const hits = popParts(WORM_PARTS);
    const at = hits.at(-1).at + 100;
    const now = battle('worm', at, { hits });
    expect(partsOf(now)).toEqual([]);
    expect(now.monsters.find(isBoss).canBeHit).toBe(true);
    const end = battle('worm', at + 1000, { hits: [...hits, ...shoot(BOSS_ID, 5, at)] });
    expect(end.defeated.filter(({ id }) => id >= BOSS_ID).map(({ type }) => type)).toEqual(['worm']);
  });
});

describe('the king of the ball', () => {
  const ballOf = ({ monsters }) => monsters.find(({ type }) => type === 'slimeBall');
  const kingOf = ({ monsters }) => monsters.find(isBoss);
  const flying = LANDED + 2000;

  it('throws a ball that grows, and spits when nobody stops it', () => {
    const [soon, later] = [flying, flying + 1000].map((at) => ballOf(battle('ballKing', at)));
    expect(later.radius).toBeGreaterThan(soon.radius);
    expect(later.distance).toBeLessThan(soon.distance);
    expect(kingOf(battle('ballKing', LANDED + 5000)).spits).toBe(1);
  });

  it('is hurt only by its own ball', () => {
    const { id } = ballOf(battle('ballKing', flying));
    expect(kingOf(battle('ballKing', flying + 1000, { hits: shoot(BOSS_ID, 9, flying) })).life).toBe(1);
    const returned = kingOf(battle('ballKing', flying + 1000, { hits: shoot(id, 2, flying) }));
    expect(returned.life).toBeCloseTo(0.75);
    expect(returned.spits).toBe(0);
  });

  it('is defeated after enough returns', () => {
    const hits = [];
    for (let at = LANDED; at < ROUND_MS; at += 200) {
      const ball = ballOf(battle('ballKing', at, { hits }));
      if (ball?.canBeHit) hits.push({ target: ball.id, at });
    }
    expect(battle('ballKing', ROUND_MS, { hits }).defeated.filter(({ id }) => id >= BOSS_ID).map(({ type }) => type)).toEqual(['ballKing']);
  });
});

describe('the invisible one', () => {
  const ladyAt = (hits) => battle('invisible', LANDED + 100, { hits }).monsters.find(isBoss);

  it('is seen more with each hit, and keeps the colours', () => {
    expect(ladyAt([])).toMatchObject({ visibility: 0, stains: [], canBeHit: true });
    const painted = ladyAt(shoot(BOSS_ID, 3, LANDED).map((hit) => ({ ...hit, color: 'green' })));
    expect(painted.visibility).toBeGreaterThan(0);
    expect(new Set(painted.stains)).toEqual(new Set([PAINT_COLORS.green.hex]));
    expect(painted.stains).toHaveLength(3);
  });
});

describe('the two faces', () => {
  const playerCount = 2;
  const faces = (at, hits = []) => battle('twoFaces', at, { hits, playerCount });

  it('are one in front and the other behind', () => {
    const [front, back] = faces(LANDED).monsters.filter(isBoss);
    expect(Math.cos(front.yaw)).toBeGreaterThan(0.8);
    expect(Math.cos(back.yaw)).toBeLessThan(-0.8);
  });

  it('are hurt only when both are painted more or less at once', () => {
    const lifeAfter = (gap) => faces(LANDED + 5000, [{ target: BOSS_ID, at: LANDED }, { target: BOSS_ID + 1, at: LANDED + gap }]).monsters.find(isBoss).life;
    expect(lifeAfter(TOGETHER_MS + 1)).toBe(1);
    expect(lifeAfter(TOGETHER_MS)).toBeLessThan(1);
  });

  it('are defeated together', () => {
    const hits = Array.from({ length: 2 * MONSTER_TYPES.twoFaces.lifePerPlayer + 1 }, (_, shot) => ({ target: BOSS_ID + (shot % 2), at: LANDED + shot * 100 }));
    expect(faces(LANDED + 3000, hits).defeated.filter(isBoss)).toHaveLength(2);
  });
});

describe('the one with the hats', () => {
  const at = LANDED + SHOW_MS + 5000;
  const hatsOf = ({ monsters }) => monsters.filter(({ type }) => type === 'hat');
  const bossOf = ({ monsters }) => monsters.find(isBoss);
  const open = (id) => battle('hatter', at + 100, { hits: [{ target: id, at }] });

  it('shows where it hides, and then nobody can see it', () => {
    expect(bossOf(battle('hatter', LANDED + 100)).isInside).toBe(false);
    expect(bossOf(battle('hatter', at))).toMatchObject({ isInside: true, canBeHit: false });
  });

  it('comes out of only one of the hats, and the others are empty', () => {
    const found = hatsOf(battle('hatter', at)).filter(({ id }) => bossOf(open(id)).isOut);
    expect(found).toHaveLength(1);
    const [{ id: right }] = found;
    const { id: wrong } = hatsOf(battle('hatter', at)).find(({ id }) => id !== right);
    expect(hatsOf(open(wrong)).map(({ id }) => id)).not.toContain(wrong);
    const hits = [{ target: right, at }, ...shoot(BOSS_ID, 4, at + 100)];
    expect(bossOf(battle('hatter', at + 1000, { hits })).life).toBeLessThan(1);
    expect(bossOf(battle('hatter', at + OUT_MS + 100, { hits })).isOut).toBe(false);
  });

  it('is under the hat where it was seen, whatever way that hat went', () => {
    const shown = bossOf(battle('hatter', LANDED + 100));
    const { id } = hatsOf(battle('hatter', LANDED + 100)).find((hat) => Math.abs(hat.yaw - shown.yaw) < 0.01);
    expect(bossOf(open(id)).isOut).toBe(true);
  });

  it('opens only one hat with a shot that paints all of them', () => {
    const hits = hatsOf(battle('hatter', at)).map(({ id }, index) => ({ target: id, at: at + index }));
    const now = battle('hatter', at + 100, { hits });
    expect(bossOf(now).isOut || hatsOf(now).length === 2).toBe(true);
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
    expect(possible({ album: all })).not.toContain('twoFaces');
  });

  it('is not the same twice in a row', () => {
    expect(possible({ album: all, playerCount: 2, lastBoss: 'queen' })).toEqual(new Set(Object.keys(MONSTER_TYPES).filter((type) => isBoss({ type }) && type !== 'queen')));
    expect(possible({ album: second, lastBoss: 'cake' })).toEqual(new Set(Object.keys(second)));
  });
});
