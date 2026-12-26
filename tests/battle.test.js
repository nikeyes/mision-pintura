import { describe, expect, it } from 'vitest';
import { BOSS_AT_MS, ROUND_MS, battleAt } from '../src/battle.js';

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
    if (target) hits.push({ monster: target.id, at });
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
    const doubled = hits.flatMap(({ monster, at }) => [{ monster, at }, { monster, at: at + 1 }]);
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
    expect([...types].sort()).toEqual(['boss', 'fast', 'fat', 'scared', 'small']);
  });

  it('ends with a boss, and brings nobody else until it is defeated', () => {
    const isBoss = ({ type }) => type === 'boss';
    expect(battle(BOSS_AT_MS - 1).monsters.some(isBoss)).toBe(false);
    expect(battle(BOSS_AT_MS + 1).monsters.some(isBoss)).toBe(true);
    const before = play({ until: BOSS_AT_MS });
    const known = battle(BOSS_AT_MS, { hits: before }).monsters.map(({ id }) => id);
    const hits = play({ choose: (monsters) => monsters.find((monster) => !isBoss(monster)) });
    const late = battle(ROUND_MS - 1, { hits }).monsters.filter((monster) => !isBoss(monster) && monster.type !== 'small');
    for (const { id } of late) expect(known).toContain(id);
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
