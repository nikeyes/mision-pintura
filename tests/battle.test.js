import { describe, expect, it } from 'vitest';
import { BOOST_MS, BOSS_AT_MS, ROUND_MS, battleAt } from '../src/battle.js';
import { BOSS_ID } from '../src/bosses.js';
import { MONSTER_TYPES, isBoss } from '../src/monsters.js';
import { RARE_LOOKS } from '../src/species.js';

const DEGREE = Math.PI / 180;
const BOSSES = Object.keys(MONSTER_TYPES).filter((type) => isBoss({ type }));
const SEED = 1_800_000_000_123;
const battle = (elapsedMs, { hits = [], playerCount = 1, seed = SEED, boss = 'boss' } = {}) => battleAt({ seed, boss, playerCount, hits, elapsedMs });

/** Shoots all the time at a monster that `choose` picks, and calls `watch` after every step. */
function play({ playerCount = 1, seed = SEED, boss = 'boss', until = ROUND_MS, choose = (monsters) => monsters[0], watch = () => {} }) {
  const hits = [];
  for (let at = 0; at < until; at += 300) {
    const now = battle(at, { hits, playerCount, seed, boss });
    watch(now, at);
    const target = choose(now.monsters.filter(({ canBeHit }) => canBeHit));
    if (target) hits.push({ target: target.id, at });
  }
  return hits;
}

describe('battle', () => {
  it('is the same on every phone, whatever the order in which the hits arrive', () => {
    const hits = play({ playerCount: 2, until: 30_000 });
    expect(battle(30_000, { hits: [...hits].reverse(), playerCount: 2 })).toEqual(battle(30_000, { hits, playerCount: 2 }));
  });

  it('starts with an easy monster in front and has several at once later', () => {
    const [first] = battle(1000).monsters;
    expect(first.type).toBe('small');
    expect(Math.abs(first.yaw)).toBeLessThan(35 * DEGREE);
    expect(battle(20_000).monsters.length).toBeGreaterThanOrEqual(3);
  });

  it('has more monsters at once when more friends play', () => {
    expect(battle(20_000, { playerCount: 4 }).monsters.length).toBeGreaterThan(battle(20_000).monsters.length);
  });

  it('counts every monster once, also when two friends give the last hit', () => {
    const hits = play({ until: 6000 });
    const doubled = hits.flatMap(({ target, at }) => [{ target, at }, { target, at: at + 1 }]);
    const { defeated } = battle(6000, { hits: doubled });
    expect(defeated.length).toBeGreaterThan(0);
    expect(new Set(defeated.map(({ id }) => id)).size).toBe(defeated.length);
  });

  it('turns a fat monster into two small ones that jump out of it', () => {
    let fat;
    let children;
    play({
      choose: (monsters) => monsters.find(({ type }) => type === 'fat') ?? monsters[0],
      watch({ monsters, defeated }, at) {
        fat ??= defeated.find(({ type }) => type === 'fat');
        if (fat && !children && at > fat.at) children = monsters.filter(({ id }) => id === fat.id + 1 || id === fat.id + 2);
      },
    });
    expect(children.map(({ type }) => type)).toEqual(['small', 'small']);
  });

  it('shows all the types to somebody who plays well', () => {
    const types = new Set();
    play({ playerCount: 2, watch: ({ monsters }) => monsters.forEach(({ type }) => types.add(type)) });
    expect([...types].sort()).toEqual(['boss', 'fast', 'fat', 'golden', 'scared', 'small']);
  });

  it('ends with a boss, and brings nobody else until it is defeated', () => {
    expect(battle(BOSS_AT_MS - 1).monsters.some(isBoss)).toBe(false);
    expect(battle(BOSS_AT_MS + 1).monsters.some(isBoss)).toBe(true);
    const before = play({ until: BOSS_AT_MS });
    const known = battle(BOSS_AT_MS, { hits: before }).monsters.map(({ id }) => id);
    const hits = play({ choose: (monsters) => monsters.find((monster) => !isBoss(monster)) });
    const late = battle(ROUND_MS - 1, { hits }).monsters.filter((monster) => !isBoss(monster) && monster.type !== 'small');
    for (const { id } of late) expect(known).toContain(id);
  });

  it('has a boss that lets out from 1 to 5 monsters when it has lost half its life', () => {
    const counts = new Set();
    for (let seed = SEED; seed < SEED + 60; seed += 1) {
      const shots = Array.from({ length: MONSTER_TYPES.boss.lifePerPlayer / 2 }, (_, shot) => ({ target: BOSS_ID, at: BOSS_AT_MS + 1000 + shot * 300 }));
      const halfAt = shots.at(-1).at;
      const known = new Set(battle(halfAt - 1, { hits: shots.slice(0, -1), seed }).monsters.map(({ id }) => id));
      const letOut = battle(halfAt + 1000, { hits: shots, seed }).monsters.filter(({ id }) => !known.has(id));
      counts.add(letOut.length);
    }
    expect([...counts].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it.each(BOSSES)('has the boss that was chosen: %s', (boss) => {
    expect(battle(BOSS_AT_MS + 1, { boss }).monsters.find(isBoss).type).toBe(boss);
  });

  it('can be won, and then more monsters come', () => {
    const hits = play({ choose: (monsters) => monsters.find(({ type }) => type === 'boss') ?? monsters[0] });
    const { defeated } = battle(ROUND_MS, { hits });
    const boss = defeated.findIndex(({ type }) => type === 'boss');
    expect(boss).toBeGreaterThan(0);
    expect(defeated.length).toBeGreaterThan(boss + 1);
  });

  it('never makes children look at the floor or the ceiling', () => {
    for (const [index, boss] of [...BOSSES, ...BOSSES].entries()) {
      play({ seed: SEED + index, boss, playerCount: 4, watch({ monsters }) {
        for (const { pitch } of monsters) {
          expect(pitch).toBeGreaterThan(-20 * DEGREE);
          expect(pitch).toBeLessThan(45 * DEGREE);
        }
      } });
    }
  });
});

describe('golden monster', () => {
  const isGolden = ({ type }) => type === 'golden';
  const golden = (elapsedMs, options = {}) => battleAt({ seed: SEED, boss: 'boss', playerCount: 1, hits: [], elapsedMs, ...options });
  const times = Array.from({ length: ROUND_MS / 100 }, (_, index) => index * 100).filter((at) => golden(at).monsters.some(isGolden));
  const caughtAt = times[0] + 1000;
  const [{ id }] = golden(caughtAt).monsters.filter(isGolden);
  const catching = { target: id, at: caughtAt, damage: MONSTER_TYPES.golden.life };

  it('leaves before the boss comes if nobody catches it', () => {
    expect(times.at(-1) - times[0]).toBeGreaterThan(4000);
    expect(times.at(-1)).toBeLessThan(BOSS_AT_MS);
  });

  it('doubles the damage of everybody for a while', () => {
    const target = golden(caughtAt).monsters.find((monster) => monster.canBeHit && !isGolden(monster));
    const lifeAfterHit = (hits, at) => golden(at, { hits }).monsters.find((monster) => monster.id === target.id)?.life ?? 0;
    const at = caughtAt + 100;
    const lost = 1 - lifeAfterHit([{ target: target.id, at }], at);
    expect(1 - lifeAfterHit([catching, { target: target.id, at }], at)).toBeCloseTo(2 * lost);
    expect(golden(at, { hits: [catching] }).boostMs).toBe(BOOST_MS - 100);
    expect(golden(caughtAt + BOOST_MS + 1, { hits: [catching] }).boostMs).toBe(0);
  });
});

describe('rare monsters', () => {
  it('are fewer than the ordinary ones, but all of them exist', () => {
    const found = [];
    for (let seed = SEED; seed < SEED + 1500; seed += 1) {
      found.push(...battleAt({ seed, boss: 'boss', playerCount: 4, hits: [], elapsedMs: 20_000 }).monsters.map(({ look }) => look));
    }
    const rare = found.filter(Boolean);
    expect(new Set(rare)).toEqual(new Set(Object.keys(RARE_LOOKS)));
    expect(rare.length / found.length).toBeGreaterThan(0.25);
    expect(rare.length / found.length).toBeLessThan(0.5);
  });

  it('may be giant or shiny, like the ordinary ones, but the boss and the golden one are not', () => {
    const count = { giant: 0, shiny: 0 };
    let total = 0;
    for (let seed = SEED; seed < SEED + 500; seed += 1) {
      for (const { edition, type } of [20_000, BOSS_AT_MS + 1000].flatMap((elapsedMs) => battle(elapsedMs, { seed, playerCount: 4 }).monsters)) {
        total += 1;
        if (edition) count[edition] += 1;
        if (MONSTER_TYPES[type].isBoss || type === 'golden') expect(edition).toBeUndefined();
      }
    }
    for (const found of Object.values(count)) {
      expect(found / total).toBeGreaterThan(0.01);
      expect(found / total).toBeLessThan(0.06);
    }
  });

  it('hide for a moment again and again when they are ninjas', () => {
    const seed = Array.from({ length: 2000 }, (_, index) => SEED + index).find((one) => battle(1000, { seed: one }).monsters[0].look === 'ninja');
    const hidden = Array.from({ length: 100 }, (_, index) => battle(1000 + index * 100, { seed }).monsters[0].isHidden);
    const part = hidden.filter(Boolean).length / hidden.length;
    expect(part).toBeGreaterThan(0.15);
    expect(part).toBeLessThan(0.5);
  });
});

describe('monsters with a trick', () => {
  const START = 1000;
  /** The first monster of a mission where it has that look. */
  const withLook = (look) => {
    const seed = Array.from({ length: 20_000 }, (_, index) => SEED + index).find((one) => battle(START, { seed: one }).monsters[0].look === look);
    const at = (elapsedMs, hits = []) => battle(elapsedMs, { seed, hits });
    return { at, id: at(START).monsters[0].id };
  };
  const shots = (target, count, start = START) => Array.from({ length: count }, (_, shot) => ({ target, at: start + shot * 10 }));
  const find = ({ monsters }, id) => monsters.find((monster) => monster.id === id);

  it('the inflatable one swells with each hit', () => {
    const { at, id } = withLook('inflatable');
    expect(find(at(START + 100, shots(id, 3)), id).radius).toBeGreaterThan(find(at(START + 100), id).radius * 1.4);
  });

  it.each(['turtle', 'vampire'])('nothing hurts the %s while it is closed', (look) => {
    const { at, id } = withLook(look);
    const closedAt = Array.from({ length: 60 }, (_, index) => START + index * 100).find((time) => find(at(time), id).isClosed);
    expect(find(at(closedAt + 200, shots(id, 9, closedAt)), id)).toMatchObject({ life: 1, canBeHit: false });
  });

  it('the wizard disappears and comes back in another place', () => {
    const { at, id } = withLook('wizard');
    const hits = shots(id, 2);
    const [before, during, after] = [START, START + 800, START + 1700].map((time) => find(at(time, hits), id));
    expect(during.radius).toBeLessThan(before.radius / 4);
    expect(Math.abs(after.yaw - before.yaw)).toBeGreaterThan(60 * DEGREE);
  });

  it('the twins must fall together', () => {
    const { at, id } = withLook('twins');
    const alone = shots(id, 3);
    expect(at(START + 5000, alone).defeated).toEqual([]);
    expect(at(START + 200, [...alone, ...shots(id + 1, 3, START + 100)]).defeated.map(({ look }) => look)).toEqual(['twins', 'twins']);
  });

  it.each([['popcorn', 3, 4], ['gift', 2, 1]])('a %s lets others out', (look, life, count) => {
    const { at, id } = withLook(look);
    const inside = at(START + 1000, shots(id, life)).monsters.filter((monster) => monster.id > id && monster.id <= id + count);
    expect(inside).toHaveLength(count);
    expect(inside.every((monster) => monster.look)).toBe(true);
    if (look === 'popcorn') expect(at(START + 3000, [...shots(id, life), ...shots(id + 1, 1, START + 1500)]).defeated).toHaveLength(2);
  });

  it('the magnet brings the others closer, the sock sends them away, and nobody jumps', () => {
    for (const [look, isCloser] of [['magnet', true], ['sock', false]]) {
      const pairs = [];
      for (let seed = SEED; pairs.length < 5; seed += 1) {
        const now = battle(9000, { seed, playerCount: 4 }).monsters;
        const force = now.find((monster) => monster.look === look);
        if (!force || now.filter((monster) => ['magnet', 'sock'].includes(monster.look)).length > 1) continue;
        const gaps = (at) => battle(at, { seed, playerCount: 4 }).monsters.filter(({ id }) => id !== force.id).map((monster) => ({ id: monster.id, yaw: monster.yaw }));
        for (let at = 6000; at < 9000; at += 100) {
          const next = gaps(at + 100);
          for (const { id, yaw } of gaps(at)) {
            const later = next.find((monster) => monster.id === id);
            if (now.find((monster) => monster.id === id)?.look !== 'boomerang') expect(Math.abs(later.yaw - yaw)).toBeLessThan(25 * DEGREE);
          }
        }
        pairs.push(Math.min(...now.filter(({ id }) => id !== force.id).map(({ yaw }) => Math.abs(Math.atan2(Math.sin(yaw - force.yaw), Math.cos(yaw - force.yaw))))));
      }
      const average = pairs.reduce((sum, gap) => sum + gap, 0) / pairs.length;
      if (isCloser) expect(average).toBeLessThan(35 * DEGREE);
      else expect(average).toBeGreaterThan(35 * DEGREE);
    }
  });

  it.each(['boomerang', 'horse'])('the %s goes around the whole room', (look) => {
    const { at, id } = withLook(look);
    const sides = new Set(Array.from({ length: 150 }, (_, index) => Math.floor((((find(at(START + index * 100), id).yaw / DEGREE) % 360) + 360) % 360 / 90)));
    expect(sides.size).toBe(4);
  });

  it('the cactus comes closer', () => {
    const { at, id } = withLook('cactus');
    expect(find(at(START + 8000), id).radius).toBeGreaterThan(find(at(START), id).radius * 1.7);
  });

  it('the phoenix comes back once', () => {
    const { at, id } = withLook('phoenix');
    const falling = shots(id, 3);
    expect(find(at(START + 1000, falling), id).isDown).toBe(true);
    expect(find(at(START + 2100, falling), id)).toMatchObject({ isDown: false, life: 0.5 });
    expect(at(START + 2200, [...falling, ...shots(id, 2, START + 2100)]).defeated).toHaveLength(1);
  });

  it('the avocado opens and its stone runs away', () => {
    const { at, id } = withLook('avocado');
    const [stone, ...others] = at(START + 1000, shots(id, RARE_LOOKS.avocado.traits.life)).monsters.filter((monster) => monster.id > id && monster.id < id + 10);
    expect(stone).toMatchObject({ look: 'avocado', part: 'stone' });
    expect(others).toEqual([]);
  });

  it('the rain of the cloud washes the paint away, but it can be defeated', () => {
    const { at, id } = withLook('cloud');
    const hurt = shots(id, 2);
    expect(find(at(START + 100, hurt), id).life).toBeLessThan(1);
    expect(find(at(START + 6000, hurt), id).life).toBe(1);
    expect(at(START + 100, shots(id, RARE_LOOKS.cloud.traits.life)).defeated).toHaveLength(1);
  });

  it('nothing hurts the hedgehog while it is a ball', () => {
    const { at, id } = withLook('hedgehog');
    const closedAt = Array.from({ length: 60 }, (_, index) => START + index * 100).find((time) => find(at(time), id).isClosed);
    expect(find(at(closedAt + 200, shots(id, 9, closedAt)), id).life).toBe(1);
  });

  it.each(['puppy', 'penguin', 'flea', 'parrot', 'pencil', 'croquette', 'sloth'])('the %s moves without jumping from one place to another', (look) => {
    const { at, id } = withLook(look);
    const places = Array.from({ length: 300 }, (_, index) => find(at(START + index * 50), id));
    const steps = places.slice(1).map(({ yaw, pitch }, index) => Math.hypot(yaw - places[index].yaw, pitch - places[index].pitch) / DEGREE);
    expect(Math.max(...steps)).toBeLessThan(11);
    expect(Math.max(...steps)).toBeGreaterThan(0.05);
  });

  it('the puppy goes away and comes back to its place', () => {
    const { at, id } = withLook('puppy');
    const yaws = Array.from({ length: 100 }, (_, index) => find(at(START + index * 50), id).yaw / DEGREE);
    expect(Math.max(...yaws.map((yaw) => Math.abs(yaw - yaws[0])))).toBeGreaterThan(40);
    expect(Math.abs(find(at(START + 4100), id).yaw / DEGREE - yaws[0])).toBeLessThan(5);
  });
});
