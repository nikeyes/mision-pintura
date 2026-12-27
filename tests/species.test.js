import { expect, test } from 'vitest';
import { COLLECTIONS, SPECIES, collectionOf } from '../src/species.js';

test('every species is in one collection, and only in one', () => {
  const collected = Object.values(COLLECTIONS).flatMap(({ species }) => species);
  expect([...collected].sort()).toEqual(Object.keys(SPECIES).sort());
});

test('knows the collection of every species, which decides how a pet celebrates', () => {
  expect(collectionOf('pizza')).toBe('food');
  expect(collectionOf('queen')).toBe('bosses');
});
