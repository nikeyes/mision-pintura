import { expect, test } from 'vitest';
import { MOMENTS, createMood } from '../src/petMood.js';

const nameAt = (mood, now, around) => mood.at(now, around)?.name;

test('a moment ends by itself', () => {
  const mood = createMood();
  mood.feel('cheer', 1000);
  expect(nameAt(mood, 1000 + MOMENTS.cheer.lastsMs - 1)).toBe('cheer');
  expect(nameAt(mood, 1000 + MOMENTS.cheer.lastsMs)).toBeUndefined();
});

test('a cheer does not cut the dance for the boss, but the dance cuts a cheer', () => {
  const mood = createMood();
  mood.feel('cheer', 1000);
  mood.feel('dance', 1100);
  mood.feel('cheer', 1200);
  expect(nameAt(mood, 1200)).toBe('dance');
});

test('another cheer starts again, so that every monster has its own', () => {
  const mood = createMood();
  mood.feel('cheer', 1000);
  const first = mood.at(1000);
  mood.feel('cheer', 1300);
  expect(mood.at(1300)).not.toEqual(first);
  expect(nameAt(mood, 1300 + MOMENTS.cheer.lastsMs - 1)).toBe('cheer');
});

test('it trembles until the boss comes, and goes on after a cheer', () => {
  const mood = createMood();
  expect(nameAt(mood, 1000, { isBossComing: true })).toBe('tremble');
  mood.feel('cheer', 1100);
  expect(nameAt(mood, 1100, { isBossComing: true })).toBe('cheer');
  expect(nameAt(mood, 3000, { isBossComing: true })).toBe('tremble');
  expect(nameAt(mood, 3100, { isBossComing: false })).toBeUndefined();
});

test('it ducks only while somebody is about to spit, even if the boss is coming', () => {
  const mood = createMood();
  expect(nameAt(mood, 1000, { isThreatened: true, isBossComing: true })).toBe('duck');
  expect(nameAt(mood, 1100, { isBossComing: true })).toBe('tremble');
});
