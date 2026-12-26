import { describe, expect, it } from 'vitest';
import { BOOST_MS, BOSS_AT_MS, BOSS_ID, ROUND_MS, battleAt } from '../src/battle.js';
import { MONSTER_TYPES, isBoss } from '../src/monsters.js';
import { RARE_LOOKS } from '../src/species.js';

const DEGREE = Math.PI / 180;
const SEED = 1_800_000_000_123;
const battle = (elapsedMs, { hits = [], playerCount = 1, seed = SEED } = {}) => battleAt({ seed, playerCount, hits, elapsedMs });

/** Shoots all the time at a monster that `choose` picks, and calls `watch` after every step. */
function play({ playerCount = 1, seed = SEED, until = ROUND_MS, choose = (monsters) => monsters[0], watch = () => {} }) {
  const hits = [];
  for (let at = 0; at < until; at += 300) {
    const now = battle(at, { hits, playerCount, seed });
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
      const { type } = battle(BOSS_AT_MS + 1, { seed }).monsters.find(isBoss);
      const shots = Array.from({ length: MONSTER_TYPES[type].lifePerPlayer / 2 }, (_, shot) => ({ target: BOSS_ID, at: BOSS_AT_MS + 1000 + shot * 300 }));
      const halfAt = shots.at(-1).at;
      const known = new Set(battle(halfAt - 1, { hits: shots.slice(0, -1), seed }).monsters.map(({ id }) => id));
      const letOut = battle(halfAt + 1000, { hits: shots, seed }).monsters.filter(({ id }) => !known.has(id));
      counts.add(letOut.length);
    }
    expect([...counts].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('has three different bosses', () => {
    const bosses = [0, 1, 2].map((later) => battle(BOSS_AT_MS + 1, { seed: SEED + later }).monsters.find(isBoss).type);
    expect(new Set(bosses).size).toBe(3);
  });

  it('can be won, and then more monsters come', () => {
    const hits = play({ choose: (monsters) => monsters.find(({ type }) => type === 'boss') ?? monsters[0] });
    const { defeated } = battle(ROUND_MS, { hits });
    const boss = defeated.findIndex(({ type }) => type === 'boss');
    expect(boss).toBeGreaterThan(0);
    expect(defeated.length).toBeGreaterThan(boss + 1);
  });

  it('never makes children look at the floor or the ceiling', () => {
    for (let seed = SEED; seed < SEED + 10; seed += 1) {
      play({ seed, playerCount: 4, watch({ monsters }) {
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
  const golden = (elapsedMs, options = {}) => battleAt({ seed: SEED, playerCount: 1, hits: [], elapsedMs, ...options });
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
  it('are few, but all of them exist', () => {
    const found = [];
    for (let seed = SEED; seed < SEED + 1500; seed += 1) {
      found.push(...battleAt({ seed, playerCount: 4, hits: [], elapsedMs: 20_000 }).monsters.map(({ look }) => look));
    }
    const rare = found.filter(Boolean);
    expect(new Set(rare)).toEqual(new Set(Object.keys(RARE_LOOKS)));
    expect(rare.length / found.length).toBeGreaterThan(0.02);
    expect(rare.length / found.length).toBeLessThan(0.14);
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
