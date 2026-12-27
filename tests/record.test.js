import { beforeEach, expect, test } from 'vitest';
import { forgetRecord, missionTitle, saveRecord } from '../src/record.js';

let storage;

const save = (defeated) => saveRecord(defeated, () => storage);

beforeEach(() => {
  const saved = new Map();
  storage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, String(value)), removeItem: (key) => saved.delete(key) };
});

test('there is nothing to beat in the first mission', () => {
  expect(save(3)).toBe(0);
});

test('the best mission is the one to beat', () => {
  save(9);
  expect(save(4)).toBe(9);
  expect(save(10)).toBe(9);
  expect(save(2)).toBe(10);
});

test('there is nothing to beat after forgetting the record', () => {
  save(9);
  forgetRecord(() => storage);
  expect(save(4)).toBe(0);
});

test('a phone that blocks storage never announces a record', () => {
  const blocked = () => { throw new Error('blocked'); };
  expect(saveRecord(3, blocked)).toBe(3);
});

test('the title tells how close the record was', () => {
  expect(missionTitle(12, 11)).toBe('¡Nuevo récord!');
  expect(missionTitle(11, 11)).toBe('¡Récord igualado!');
  expect(missionTitle(8, 11)).toBe('¡A 3 del récord!');
  expect(missionTitle(3, 0)).toBe('¡Nuevo récord!');
  expect(missionTitle(0, 0)).toBe('Monstruos vencidos');
});
