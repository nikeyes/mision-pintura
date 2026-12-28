import { beforeEach, expect, test } from 'vitest';
import { MONSTER_TYPES } from '../src/monsters.js';
import { COLLECTIONS, SPECIES } from '../src/species.js';
import { ACCESSORIES } from '../src/accessories.js';
import { WEAPONS } from '../src/weapons.js';
import { CHALLENGES } from '../src/challenges.js';
import { COLLECTION_COINS, coinsFor, openWallet } from '../src/wallet.js';

let storage;
const open = () => openWallet(() => storage);
const { price } = WEAPONS.balloon;

beforeEach(() => {
  const saved = new Map();
  storage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, String(value)) };
});

test('starts with the classic blaster and no coins', () => {
  expect(open()).toMatchObject({ coins: 0, owned: ['classic'], weapon: 'classic' });
});

test('keeps the coins and the blasters for another day', () => {
  open().earn(price + 5);
  expect(open().buy('balloon')).toBe(true);
  expect(open()).toMatchObject({ coins: 5, owned: ['classic', 'balloon'], weapon: 'balloon' });
});

test('sells nothing without enough coins, and nothing twice', () => {
  const wallet = open();
  wallet.earn(price - 1);
  expect(wallet.buy('balloon')).toBe(false);
  wallet.earn(price + 1);
  wallet.buy('balloon');
  expect(wallet.buy('balloon')).toBe(false);
  expect(wallet.coins).toBe(price);
});

test('lets the player carry only a blaster of their own', () => {
  const wallet = open();
  wallet.choose('shower');
  expect(wallet.weapon).toBe('classic');
});

test('collects each species that the team defeats, and tells which ones are new', () => {
  const small = { type: 'small', at: 1000, spits: 0 };
  const ghost = { ...small, look: 'ghost' };
  const wallet = open();
  expect(wallet.finishMission({ defeated: [small, small], isRecord: false }).discovered).toEqual(['small']);
  expect(wallet.finishMission({ defeated: [small, ghost], isRecord: false }).discovered).toEqual(['ghost']);
  expect(open().album).toEqual({ small: 3, ghost: 1 });
});

test('remembers which giant and shiny ones it has, and tells which are new', () => {
  const ghost = { type: 'small', look: 'ghost', at: 1000, spits: 0 };
  const mission = { defeated: [ghost, { ...ghost, edition: 'giant' }], isRecord: false };
  expect(open().finishMission(mission).newEditions).toEqual([{ species: 'ghost', edition: 'giant' }]);
  expect(open().finishMission(mission).newEditions).toEqual([]);
  expect(open().editions).toEqual({ ghost: ['giant'] });
});

test('gives the rainbow blaster, which is not for sale, to whoever completes the album', () => {
  const wallet = open();
  wallet.earn(10_000);
  expect(wallet.buy('rainbow')).toBe(false);
  const last = { type: 'small', at: 1000, spits: 0 };
  storage.setItem('workshop', JSON.stringify({ album: Object.fromEntries(Object.keys(SPECIES).filter((key) => key !== 'small').map((key) => [key, 1])) }));
  expect(open().finishMission({ defeated: [last], isRecord: false }).hasWonPrize).toBe(true);
  expect(open().owned).toContain('rainbow');
  expect(open().finishMission({ defeated: [last], isRecord: false }).hasWonPrize).toBe(false);
});

test('only a monster of the album can be the pet, and choosing it again sends it home', () => {
  storage.setItem('workshop', JSON.stringify({ album: { ghost: 1 } }));
  open().choosePet('unicorn');
  expect(open().pet).toBeUndefined();
  open().choosePet('ghost');
  expect(open().pet).toBe('ghost');
  open().choosePet('ghost');
  expect(open().pet).toBeUndefined();
});

test('pays a completed challenge once', () => {
  const boss = { type: 'boss', at: 59_000, spits: 2 };
  const mission = { defeated: [boss], isRecord: false };
  const { reward } = CHALLENGES.find(({ id }) => id === 'boss');
  const first = open().finishMission(mission);
  expect(first.completed.map(({ id }) => id)).toEqual(['boss']);
  expect(first.coins).toBe(coinsFor(mission) + reward);
  const second = open().finishMission(mission);
  expect(second).toMatchObject({ completed: [], coins: coinsFor(mission) });
  expect(open().coins).toBe(first.coins + second.coins);
});

test('opens what was saved before there were an album and challenges', () => {
  storage.setItem('workshop', JSON.stringify({ coins: 7, owned: ['classic'], weapon: 'classic' }));
  expect(open()).toMatchObject({ coins: 7, album: {}, challengesDone: [] });
});

test('works for one session when the phone blocks storage', () => {
  const wallet = openWallet(() => { throw new Error('blocked'); });
  wallet.earn(3);
  expect(wallet.coins).toBe(3);
});

test('every monster is a coin, and the boss and the record give more', () => {
  const small = { type: 'small' };
  expect(coinsFor({ defeated: [], isRecord: false })).toBe(0);
  expect(coinsFor({ defeated: [small, small], isRecord: false })).toBe(2);
  expect(coinsFor({ defeated: [small, { type: 'boss' }], isRecord: true })).toBe(12);
});

test('starts from zero again, also another day', () => {
  const wallet = open();
  const beginning = JSON.stringify(wallet);
  wallet.finishMission({ defeated: [{ type: 'small', at: 1000, spits: 0, edition: 'shiny' }], isRecord: true });
  wallet.earn(price);
  wallet.buy('balloon');
  wallet.choosePet('small');
  wallet.reset();
  expect(JSON.stringify(wallet)).toBe(beginning);
  expect(JSON.stringify(open())).toBe(beginning);
});

test('the prize does not need the bosses that only come to a team', () => {
  const alone = Object.keys(SPECIES).filter((species) => !MONSTER_TYPES[species]?.minPlayers);
  const wallet = open();
  const defeated = alone.map((species) => (MONSTER_TYPES[species] ? { type: species } : { type: 'small', look: species }));
  expect(wallet.finishMission({ defeated, isRecord: false }).hasWonPrize).toBe(true);
});

test('pays each collection once, and also those that were complete before there were prizes', () => {
  const [first, ...others] = COLLECTIONS.food.species;
  storage.setItem('workshop', JSON.stringify({ album: Object.fromEntries(others.map((key) => [key, 1])) }));
  const mission = { defeated: [{ type: 'small', look: first, at: 1000, spits: 0 }], isRecord: false };
  const { collected, coins } = open().finishMission(mission);
  expect(collected).toEqual(['food']);
  expect(coins).toBe(coinsFor(mission) + COLLECTION_COINS);
  expect(open().finishMission(mission).collected).toEqual([]);
  storage.setItem('workshop', JSON.stringify({ album: Object.fromEntries(COLLECTIONS.magic.species.map((key) => [key, 1])) }));
  expect(open().finishMission(mission).collected).toEqual(['magic']);
});

test('a chest has coins inside', () => {
  expect(coinsFor({ defeated: [{ type: 'small', look: 'chest' }], isRecord: false })).toBe(6);
});

test('sells accessories, and the pet wears one in each place', () => {
  const wallet = open();
  const [hat, otherHat] = Object.keys(ACCESSORIES).filter((key) => ACCESSORIES[key].place === 'head');
  const glasses = Object.keys(ACCESSORIES).find((key) => ACCESSORIES[key].place === 'eyes');
  expect(wallet.buyAccessory(hat)).toBe(false);
  wallet.earn(1000);
  for (const accessory of [hat, otherHat, glasses]) expect(wallet.buyAccessory(accessory)).toBe(true);
  expect(wallet.buyAccessory(hat)).toBe(false);
  expect(open().worn).toEqual({ head: otherHat, eyes: glasses });
  expect(open().coins).toBe(1000 - [hat, otherHat, glasses].reduce((sum, key) => sum + ACCESSORIES[key].price, 0));
  wallet.wear(hat);
  wallet.wear(glasses);
  expect(open().worn).toEqual({ head: hat });
});

test('keeps the egg and the special pets, and lets the player choose them', () => {
  const today = new Date(2026, 5, 10);
  const mission = { defeated: [{ type: 'sheep', at: 50_000, spits: 0 }], isRecord: false, today };
  expect(open().finishMission(mission).petNews).toEqual([{ kind: 'eggFound' }]);
  expect(open()).toMatchObject({ pet: 'surpriseEgg', egg: { boss: 'sheep', missions: 0 } });
  open().choosePet('baby-sheep');
  expect(open().pet).toBe('surpriseEgg');
  for (let count = 0; count < 3; count += 1) open().finishMission(mission);
  expect(open()).toMatchObject({ pet: 'baby-sheep', pets: ['baby-sheep'] });
  open().choosePet('sheep');
  open().choosePet('baby-sheep');
  expect(open().pet).toBe('baby-sheep');
});

test('the tray of the waiter and the tooth fairy give more coins', () => {
  expect(coinsFor({ defeated: [{ type: 'small', look: 'waiter', bonus: 5 }], isRecord: false })).toBe(6);
  expect(coinsFor({ defeated: [{ type: 'small', look: 'toothFairy', bonus: 0 }], isRecord: false })).toBe(4);
});
