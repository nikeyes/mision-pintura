import { beforeEach, expect, test } from 'vitest';
import { isMusicOn, saveMusicOn } from '../src/music.js';
import { BAR_STEPS, SCALE, createComposer } from '../src/musicComposer.js';
import { seededRandom } from '../src/seededRandom.js';

const BARS = 32;

function compose() {
  const notesAt = createComposer(seededRandom(7));
  return Array.from({ length: BARS * BAR_STEPS }, (_, step) => notesAt(step));
}

test('every bar starts with a chord over its bass', () => {
  const barStarts = compose().filter((_, step) => step % BAR_STEPS === 0);
  for (const notes of barStarts) {
    const instruments = new Set(notes.map(({ instrument }) => instrument));
    expect(instruments).toEqual(new Set(['pad', 'piano', 'bass']));
  }
});

test('between chords there is only a slow melody that never leaves its scale', () => {
  const melody = compose().filter((_, step) => step % BAR_STEPS !== 0).flat();
  expect(melody.length).toBeGreaterThan(BARS / 4);
  expect(melody.length).toBeLessThan(BARS * 2);
  expect(melody.filter(({ midi }) => !SCALE.includes(midi))).toEqual([]);
});

let storage;

beforeEach(() => {
  const saved = new Map();
  storage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, String(value)) };
});

test('the music is on until the player turns it off', () => {
  const openStorage = () => storage;
  expect(isMusicOn(openStorage)).toBe(true);
  saveMusicOn(false, openStorage);
  expect(isMusicOn(openStorage)).toBe(false);
  saveMusicOn(true, openStorage);
  expect(isMusicOn(openStorage)).toBe(true);
});

test('a phone that blocks storage can turn the music off for now', () => {
  const blocked = () => { throw new Error('blocked'); };
  expect(isMusicOn(blocked)).toBe(true);
  saveMusicOn(false, blocked);
  expect(isMusicOn(blocked)).toBe(false);
});
