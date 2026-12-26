import { expect, test } from 'vitest';
import { BOSS_AT_MS } from '../src/battle.js';
import { CHALLENGES, activeChallenges } from '../src/challenges.js';

const monster = (type, at = 1000, more = {}) => ({ type, at, spits: 0, ...more });
const isMet = (id, defeated) => CHALLENGES.find((challenge) => challenge.id === id).isMet(defeated);

test('shows three challenges, and a new one when one is completed', () => {
  const [first, second, third, fourth] = CHALLENGES;
  expect(activeChallenges([])).toEqual([first, second, third]);
  expect(activeChallenges([second.id])).toEqual([first, third, fourth]);
  expect(activeChallenges(CHALLENGES.map(({ id }) => id))).toEqual([]);
});

test('defeating the boss before it spits is not the same as just defeating it', () => {
  expect(isMet('boss', [monster('boss', 50_000, { spits: 1 })])).toBe(true);
  expect(isMet('clean-boss', [monster('boss', 50_000, { spits: 1 })])).toBe(false);
  expect(isMet('clean-boss', [monster('boss', 50_000)])).toBe(true);
  expect(isMet('clean-boss', [])).toBe(false);
});

test('only the monsters defeated with double damage count for its challenge', () => {
  const golden = monster('golden', 25_000);
  const after = (...times) => times.map((ms) => monster('small', golden.at + ms));
  expect(isMet('boost', [golden, ...after(1000, 2000, 7900)])).toBe(true);
  expect(isMet('boost', [golden, ...after(1000, 2000, 8100)])).toBe(false);
  expect(isMet('boost', after(1000, 2000, 3000))).toBe(false);
});

test('a quick boss is defeated soon after it arrives', () => {
  expect(isMet('quick-boss', [monster('boss', BOSS_AT_MS + 9900)])).toBe(true);
  expect(isMet('quick-boss', [monster('boss', BOSS_AT_MS + 10_100)])).toBe(false);
});
