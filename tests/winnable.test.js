import { expect, test } from 'vitest';
import { BOSS_AT_MS, battleAt } from '../src/battle.js';
import { MONSTER_TYPES, isBoss } from '../src/monsters.js';
import { RARE_LOOKS } from '../src/species.js';
import { SKILLS, playLikeChildren } from './childPlayer.js';

const SEED = 1_800_000_000_123;
const FIRST_AT_MS = 1000;
const BOSSES = Object.keys(MONSTER_TYPES).filter((type) => isBoss({ type }));

/** Nobody appears twice, comes back after being defeated or is in a place that does not exist. */
function createReferee() {
  let defeatedBefore = [];
  return ({ monsters, defeated }) => {
    const ids = [...monsters, ...defeated].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(expect.arrayContaining(defeatedBefore));
    // The golden one stays in the list only for some seconds.
    defeatedBefore = defeated.filter(({ type }) => type !== 'golden').map(({ id }) => id);
    for (const { yaw, pitch, radius, life } of monsters) expect([yaw, pitch, radius, life].every(Number.isFinite)).toBe(true);
  };
}

test.each(Object.keys(RARE_LOOKS))('a clumsy child can defeat the %s and whoever comes out of it', (look) => {
  const firstOf = (seed) => battleAt({ seed, boss: 'boss', playerCount: 1, hits: [], elapsedMs: FIRST_AT_MS }).monsters[0];
  const seed = Array.from({ length: 20_000 }, (_, index) => SEED + index).find((one) => firstOf(one).look === look);
  const { id } = firstOf(seed);
  const isOfFamily = (monster) => monster.id >= id && monster.id < id + 10;
  const { at } = playLikeChildren({
    seed, from: 3000, until: BOSS_AT_MS, skill: SKILLS.clumsy, watch: createReferee(),
    prefers: (monsters) => monsters.filter(isOfFamily).sort((a, b) => b.canBeHit - a.canBeHit)[0],
    isOver: ({ monsters }, now) => now > FIRST_AT_MS && !monsters.some(isOfFamily),
  });
  expect(at).toBeLessThan(BOSS_AT_MS);
});

test.each(BOSSES)('clumsy children can defeat the boss %s in time', (boss) => {
  const playerCount = MONSTER_TYPES[boss].minPlayers ?? 1;
  const siblings = { twoFaces: 2, triplets: 3 }[boss];
  const { battle } = playLikeChildren({
    seed: SEED, boss, playerCount, skill: SKILLS.clumsy, watch: createReferee(),
    // Those who must fall together need a child for each one, or somebody who changes.
    prefers: (monsters, player) => siblings && monsters.find(({ type, canBeHit, sibling }) => type === boss && canBeHit && sibling === player % siblings),
    isOver: ({ defeated }) => defeated.some(isBoss),
  });
  expect(battle.defeated.some(isBoss)).toBe(true);
});
