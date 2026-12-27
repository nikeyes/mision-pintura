import { expect, test } from 'vitest';
import { COLLECTIONS, SPECIES } from '../src/species.js';

test('every species is in one collection, and only in one', () => {
  const collected = Object.values(COLLECTIONS).flatMap(({ species }) => species);
  expect([...collected].sort()).toEqual(Object.keys(SPECIES).sort());
});
