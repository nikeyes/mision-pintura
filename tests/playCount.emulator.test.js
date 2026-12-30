import { beforeEach, expect, it } from 'vitest';
import { countRequest } from '../src/playCount.js';

const emulator = `http://${process.env.FIREBASE_DATABASE_EMULATOR_HOST}`;
const NAMESPACE = `ns=${process.env.GCLOUD_PROJECT}-default-rtdb`;
const asOwner = { headers: { Authorization: 'Bearer owner' } };
const DAY_MS = 86_400_000;
const today = new Date();
const dayOf = (date) => date.toISOString().slice(0, 10);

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
  expect(await read('counts', asOwner)).toEqual({
    [dayOf(today)]: { opened: 1, solo: 2, friends: 1, duel: 1 },
  });
});

it('adds up what is played until the end', async () => {
  for (const kind of ['solo-finished', 'friends-finished', 'duel-finished']) expect((await count(kind)).ok).toBe(true);
  expect(await read('counts', asOwner)).toEqual({
    [dayOf(today)]: { 'solo-finished': 1, 'friends-finished': 1, 'duel-finished': 1 },
  });
});

it('adds up the laser duels apart', async () => {
  for (const kind of ['laser-opened', 'laser-practice', 'laser', 'laser-finished']) expect((await count(kind)).ok).toBe(true);
  expect(await read('counts', asOwner)).toEqual({
    [dayOf(today)]: { 'laser-opened': 1, 'laser-practice': 1, laser: 1, 'laser-finished': 1 },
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
    write(`${dayOf(today)}/solo`, 100),
    write(`${dayOf(today)}/solo`, 0),
    write(`${dayOf(today)}/solo`, null, 'DELETE'),
    write(`${dayOf(today)}/duel`, 2),
    write(`${dayOf(today)}/other`, 1),
    write(`${dayOf(today)}/opened-finished`, 1),
    write('someday/solo', 1),
    write(dayOf(today), { solo: 2 }),
  ]);
  expect(attempts.map(({ ok }) => ok)).toEqual(attempts.map(() => false));
  expect(await read('counts', asOwner)).toEqual({ [dayOf(today)]: { solo: 1 } });
});

it.each([['yesterday', -1], ['tomorrow', 1], ['next year', 365]])('does not add to %s', async (_, days) => {
  expect((await count('solo', new Date(today.getTime() + days * DAY_MS))).ok).toBe(false);
  expect(await read('counts', asOwner)).toBeNull();
});
