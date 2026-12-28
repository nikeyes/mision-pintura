import { MONSTER_TYPES, isBoss } from './monsters.js';
import { SPECIES, collectionOf } from './species.js';

/** The pet of whoever carries an egg. */
export const EGG = 'surpriseEgg';
export const HATCH_MISSIONS = 3;

/** A pet grows with the missions that it goes to. */
export const STAGES = [
  { key: 'baby', name: 'Bebé', from: 0 },
  { key: 'young', name: 'Joven', from: 3 },
  { key: 'grown', name: 'Mayor', from: 8 },
];

const BABY_NAMES = {
  boss: 'Reyecito Moco', octopus: 'Pulpito', giantUnicorn: 'Unicornito', queen: 'Princesa Globo', glutton: 'Glotoncín', triplets: 'Trillicín', cake: 'Magdalena',
  sleeper: 'Dormiloncete', mirror: 'Espejito', matryoshka: 'Matrioskita', hatter: 'Chisterín', sheep: 'Ovejita', worm: 'Gusanín', ballKing: 'Principito Pelota',
  egg: 'Huevito', invisible: 'Invisiblita', twoFaces: 'Dos Caritas',
};

const babyOf = (boss) => `baby-${boss}`;

/** They hatch from the eggs that the bosses leave. */
export const BOSS_BABIES = Object.fromEntries(Object.entries(BABY_NAMES).map(([boss, name]) => [babyOf(boss), { name, boss, color: MONSTER_TYPES[boss].color }]));

const dayOf = (date) => (date.getMonth() + 1) * 100 + date.getDate();

/** They come to whoever plays in their days, and stay for ever. */
export const SEASONAL_PETS = {
  snowman: { name: 'Muñeco de nieve', color: '#dff3ff', when: 'En Navidad', isSeason: (date) => dayOf(date) >= 1201 || dayOf(date) <= 106 },
  bunny: { name: 'Conejo de Pascua', color: '#ffc9e6', when: 'En Pascua', isSeason: (date) => isNearEaster(date) },
  pumpkin: { name: 'Calabaza', color: '#ff8a2a', when: 'En Halloween', isSeason: (date) => dayOf(date) >= 1015 && dayOf(date) <= 1102 },
};

/** The pets that are not monsters of the album. */
export const SPECIAL_PETS = { ...SEASONAL_PETS, ...BOSS_BABIES };

/** From two weeks before Easter to one week after. */
function isNearEaster(date) {
  const days = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - easterOf(date.getFullYear())) / 86_400_000);
  return days >= -14 && days <= 7;
}

/** The anonymous Gregorian algorithm. */
function easterOf(year) {
  const century = Math.floor(year / 100);
  const golden = year % 19;
  const moon = (19 * golden + century - Math.floor(century / 4) - Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3) + 15) % 30;
  const weekday = (32 + 2 * (century % 4) + 2 * Math.floor((year % 100) / 4) - moon - (year % 4)) % 7;
  const late = Math.floor((golden + 11 * moon + 22 * weekday) / 451);
  const day = moon + weekday - 7 * late + 114;
  return new Date(year, Math.floor(day / 31) - 1, (day % 31) + 1);
}

/** `costume` is what to draw, and `collection` how it celebrates. */
export function describePet(pet) {
  if (pet === EGG) return { name: 'Huevo sorpresa', color: '#fff0dc', costume: EGG, collection: 'things' };
  if (SEASONAL_PETS[pet]) return { ...SEASONAL_PETS[pet], costume: pet, collection: 'magic' };
  if (BOSS_BABIES[pet]) return { ...BOSS_BABIES[pet], costume: BOSS_BABIES[pet].boss, collection: 'bosses' };
  return { ...SPECIES[pet], costume: pet, collection: collectionOf(pet) };
}

const stageAfter = (missions) => STAGES.findLast(({ from }) => missions >= from);

/** `together` has how many missions each pet has gone to. */
export const stageOf = (together, pet) => stageAfter(together[pet] ?? 0);

/** What a mission changes in the pets of a phone, and the `news` to tell. */
export function petsAfterMission({ pets, pet, egg, together }, { defeated, today }) {
  const next = { pets, pet, egg, together, news: [] };
  if (egg && pet === EGG) incubate(next);
  else if (pet) growUp(next);

  const boss = defeated.find(isBoss)?.type;
  if (boss && !egg && !next.pets.includes(babyOf(boss))) {
    next.egg = { boss, missions: 0 };
    next.pet ??= EGG;
    next.news.push({ kind: 'eggFound' });
  }
  for (const seasonal of Object.keys(SEASONAL_PETS)) {
    if (!SEASONAL_PETS[seasonal].isSeason(today) || next.pets.includes(seasonal)) continue;
    next.pets = [...next.pets, seasonal];
    next.news.push({ kind: 'arrived', pet: seasonal });
  }
  return next;
}

function incubate(next) {
  const missions = next.egg.missions + 1;
  if (missions < HATCH_MISSIONS) {
    next.egg = { ...next.egg, missions };
    next.news.push({ kind: 'eggMoves', left: HATCH_MISSIONS - missions });
    return;
  }
  const baby = babyOf(next.egg.boss);
  Object.assign(next, { egg: undefined, pet: baby, pets: [...next.pets, baby] });
  next.news.push({ kind: 'hatched', pet: baby });
}

function growUp(next) {
  const missions = (next.together[next.pet] ?? 0) + 1;
  next.together = { ...next.together, [next.pet]: missions };
  const stage = stageAfter(missions);
  if (stage !== stageAfter(missions - 1)) next.news.push({ kind: 'grown', pet: next.pet, stage });
}
