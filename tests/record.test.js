import { beforeEach, expect, test } from 'vitest';
import { saveRecord } from '../src/record.js';

let storage;

beforeEach(() => {
  const saved = new Map();
  storage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, String(value)) };
});

test('the first defeated monsters set the record', () => {
  expect(saveRecord(storage, 3)).toEqual({ best: 3, isNew: true });
});

test('defeating nothing is not a record', () => {
  expect(saveRecord(storage, 0)).toEqual({ best: 0, isNew: false });
});

test('only a better mission beats the record', () => {
  saveRecord(storage, 9);
  expect(saveRecord(storage, 4)).toEqual({ best: 9, isNew: false });
  expect(saveRecord(storage, 9)).toEqual({ best: 9, isNew: false });
  expect(saveRecord(storage, 10)).toEqual({ best: 10, isNew: true });
});
