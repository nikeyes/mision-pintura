import { expect, test } from 'vitest';
import { MONSTER_TYPES } from '../src/monsters.js';
import { BOSS_BABIES, EGG, HATCH_MISSIONS, SEASONAL_PETS, SPECIAL_PETS, STAGES, describePet, petsAfterMission, stageOf } from '../src/pets.js';
import { SPECIES } from '../src/species.js';

const ORDINARY_DAY = new Date(2026, 5, 10);
const nobody = { pets: [], pet: undefined, egg: undefined, together: {} };
const small = { type: 'small' };
const sheep = { type: 'sheep' };
const after = (state, defeated = [small], today = ORDINARY_DAY) => petsAfterMission(state, { defeated, today });

test('every boss has a baby, and none of the special pets is a monster of the album', () => {
  const bosses = Object.keys(MONSTER_TYPES).filter((type) => MONSTER_TYPES[type].isBoss);
  expect(Object.values(BOSS_BABIES).map(({ boss }) => boss).sort()).toEqual(bosses.sort());
  for (const pet of [EGG, ...Object.keys(SPECIAL_PETS)]) expect(SPECIES[pet]).toBeUndefined();
});

test('a team that defeats a boss finds its egg, which comes along if there is no other pet', () => {
  expect(after(nobody, [small]).egg).toBeUndefined();
  expect(after(nobody, [small, sheep])).toMatchObject({ egg: { boss: 'sheep', missions: 0 }, pet: EGG, news: [{ kind: 'eggFound' }] });
  expect(after({ ...nobody, pet: 'ghost' }, [sheep]).pet).toBe('ghost');
});

test('there is only one egg at a time, and never one of a baby that is already here', () => {
  const egg = { boss: 'worm', missions: 1 };
  expect(after({ ...nobody, egg }, [sheep]).egg).toEqual(egg);
  expect(after({ ...nobody, pets: ['baby-sheep'] }, [sheep]).egg).toBeUndefined();
});

test('the egg hatches after some missions together, and only counts those where it comes along', () => {
  let state = after(nobody, [sheep]);
  for (let mission = 1; mission < HATCH_MISSIONS; mission += 1) {
    state = after(state);
    expect(state).toMatchObject({ egg: { missions: mission }, pets: [], news: [{ kind: 'eggMoves', left: HATCH_MISSIONS - mission }] });
  }
  expect(after({ ...state, pet: 'ghost' }).egg).toEqual(state.egg);
  expect(after(state)).toMatchObject({ egg: undefined, pet: 'baby-sheep', pets: ['baby-sheep'], news: [{ kind: 'hatched', pet: 'baby-sheep' }] });
});

test('a pet grows with the missions together, and only the one that comes along', () => {
  let state = { ...nobody, pet: 'ghost' };
  const stages = [stageOf(state.together, 'ghost').key];
  for (let mission = 0; mission < STAGES.at(-1).from; mission += 1) {
    state = after(state);
    for (const { kind, stage } of state.news) if (kind === 'grown') stages.push(stage.key);
  }
  expect(stages).toEqual(['baby', 'young', 'grown']);
  expect(stageOf(state.together, 'unicorn').key).toBe('baby');
});

test('those of a season come only in their days, once, and stay', () => {
  const comes = (year, month, day) => after(nobody, [small], new Date(year, month - 1, day)).pets;
  expect(comes(2026, 6, 10)).toEqual([]);
  expect(comes(2026, 12, 1)).toEqual(['snowman']);
  expect(comes(2027, 1, 6)).toEqual(['snowman']);
  expect(comes(2027, 1, 7)).toEqual([]);
  expect(comes(2026, 10, 31)).toEqual(['pumpkin']);
  expect(comes(2026, 4, 5)).toEqual(['bunny']);
  expect(comes(2027, 3, 28)).toEqual(['bunny']);
  expect(comes(2027, 4, 20)).toEqual([]);
  const state = after(nobody, [small], new Date(2026, 11, 28));
  expect(after(state, [small], new Date(2026, 11, 29)).pets).toEqual(['snowman']);
  expect(after(state).pets).toEqual(['snowman']);
});

test('knows how to present any pet', () => {
  expect(describePet('ghost')).toMatchObject({ name: 'Fantasma', costume: 'ghost', collection: 'magic' });
  expect(describePet('baby-sheep')).toMatchObject({ name: 'Ovejita', costume: 'sheep', collection: 'bosses' });
  for (const pet of Object.keys(SEASONAL_PETS)) expect(describePet(pet).name).toBeTruthy();
});
