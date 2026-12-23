import { expect, it } from 'vitest';
import { loadOnce } from '../src/loadOnce.js';

it('loads only once', async () => {
  let loads = 0;
  const load = loadOnce(async () => ++loads);
  expect([await load(), await load()]).toEqual([1, 1]);
});

it('tries again after a failure', async () => {
  const results = [Promise.reject(new Error('offline')), Promise.resolve('ready')];
  const load = loadOnce(() => results.shift());
  await expect(load()).rejects.toThrow('offline');
  await expect(load()).resolves.toBe('ready');
});
