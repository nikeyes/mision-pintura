import { beforeEach, expect, test } from 'vitest';
import { saveRecord } from '../src/record.js';

let storage;

const save = (defeated) => saveRecord(defeated, 'record', () => storage);

beforeEach(() => {
  const saved = new Map();
  storage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, String(value)) };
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

test('a phone that blocks storage never announces a record', () => {
  const blocked = () => { throw new Error('blocked'); };
  expect(saveRecord(3, 'record', blocked)).toBe(3);
});

test('each game has its own record', () => {
  save(9);
  expect(saveRecord(4, 'workshop-record', () => storage)).toBe(0);
});
