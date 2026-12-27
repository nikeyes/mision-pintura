import { expect, test } from 'vitest';
import { isOnHead } from '../../src/laser/aim.js';

test('a shot is critical only on the head of somebody standing', () => {
  expect(isOnHead({ y: 0.45, width: 0.2, height: 0.5 })).toBe(true);
  expect(isOnHead({ y: 0.3, width: 0.2, height: 0.5 })).toBe(false);
});

test('a head out of the image or a crouching person is never critical', () => {
  expect(isOnHead({ y: 0, width: 0.6, height: 1 })).toBe(false);
  expect(isOnHead({ y: 0.45, width: 0.4, height: 0.4 })).toBe(false);
});
