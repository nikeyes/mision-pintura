import { beforeEach, expect, it } from 'vitest';
import { countRequest } from '../src/playCount.js';

const emulator = `http://${process.env.FIREBASE_DATABASE_EMULATOR_HOST}`;
const NAMESPACE = `ns=${process.env.GCLOUD_PROJECT}-default-rtdb`;
const asOwner = { headers: { Authorization: 'Bearer owner' } };
const today = new Date('2026-12-27T18:00:00Z');

const count = (kind, date = today) => {
  const { url, options } = countRequest({ databaseURL: emulator, kind, date });
  return fetch(`${url}&${NAMESPACE}`, options);
};
const write = (path, value, method = 'PUT') =>
  fetch(`${emulator}/counts/${path}.json?${NAMESPACE}`, { method, body: JSON.stringify(value) });
const read = async (path, options) => (await fetch(`${emulator}/${path}.json?${NAMESPACE}`, options)).json();

beforeEach(() => fetch(`${emulator}/counts.json?${NAMESPACE}`, { method: 'DELETE', ...asOwner }));

it('adds up what is played each day', async () => {
  for (const kind of ['opened', 'solo', 'solo', 'friends', 'duel']) expect((await count(kind)).ok).toBe(true);
  await count('solo', new Date('2026-12-28T09:00:00Z'));
  expect(await read('counts', asOwner)).toEqual({
    '2026-12-27': { opened: 1, solo: 2, friends: 1, duel: 1 },
    '2026-12-28': { solo: 1 },
  });
});

it('adds up what is played until the end', async () => {
  for (const kind of ['solo-finished', 'friends-finished', 'duel-finished']) expect((await count(kind)).ok).toBe(true);
  expect(await read('counts', asOwner)).toEqual({
    '2026-12-27': { 'solo-finished': 1, 'friends-finished': 1, 'duel-finished': 1 },
  });
});

it('adds up the laser duels apart', async () => {
  for (const kind of ['laser-opened', 'laser-practice', 'laser', 'laser-finished']) expect((await count(kind)).ok).toBe(true);
  expect(await read('counts', asOwner)).toEqual({
    '2026-12-27': { 'laser-opened': 1, 'laser-practice': 1, laser: 1, 'laser-finished': 1 },
  });
});

it('does not tell the players the counts', async () => {
  const response = await count('solo');
  expect(await response.text()).toBe('');
  expect(await read('counts')).toEqual({ error: 'Permission denied' });
});

it('only lets anybody add one', async () => {
  await count('solo');
  const attempts = await Promise.all([
    write('2026-12-27/solo', 100),
    write('2026-12-27/solo', 0),
    write('2026-12-27/solo', null, 'DELETE'),
    write('2026-12-27/duel', 2),
    write('2026-12-27/other', 1),
    write('2026-12-27/opened-finished', 1),
    write('someday/solo', 1),
    write('2026-12-27', { solo: 2 }),
  ]);
  expect(attempts.map(({ ok }) => ok)).toEqual(attempts.map(() => false));
  expect(await read('counts', asOwner)).toEqual({ '2026-12-27': { solo: 1 } });
});
