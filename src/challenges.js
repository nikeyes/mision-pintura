import { BOOST_MS, BOSS_AT_MS } from './battle.js';
import { MONSTER_TYPES, isBoss } from './monsters.js';

const SHOWN_AT_ONCE = 3;
const QUICK_BOSS_MS = 10_000;
const isRare = ({ look }) => Boolean(look);
const isGolden = ({ type }) => type === 'golden';
const neverSpat = ({ type, spits }) => MONSTER_TYPES[type].attackEveryMs && spits === 0;

/** What the team can achieve in one mission. `isMet` gets the monsters that it defeated. From easy to hard. */
export const CHALLENGES = [
  { id: 'ten', text: 'Venced a 10 monstruos', reward: 10, isMet: (defeated) => defeated.length >= 10 },
  { id: 'golden', text: 'Atrapad al monstruo dorado', reward: 10, isMet: (defeated) => defeated.some(isGolden) },
  { id: 'boss', text: 'Venced al jefe', reward: 10, isMet: (defeated) => defeated.some(isBoss) },
  { id: 'scared', text: 'Venced a 2 miedicas', reward: 15, isMet: (defeated) => defeated.filter(({ type }) => type === 'scared').length >= 2 },
  { id: 'boost', text: 'Venced a 3 con el doble daño', reward: 15, isMet: (defeated) => defeatedWithBoost(defeated) >= 3 },
  { id: 'clean-boss', text: 'Venced al jefe sin que escupa', reward: 25, isMet: (defeated) => defeated.filter(neverSpat).some(isBoss) },
  { id: 'rare', text: 'Venced a 3 monstruos raros', reward: 20, isMet: (defeated) => defeated.filter(isRare).length >= 3 },
  { id: 'eighteen', text: 'Venced a 18 monstruos', reward: 25, isMet: (defeated) => defeated.length >= 18 },
  { id: 'quick-boss', text: 'Venced al jefe en 10 segundos', reward: 30, isMet: (defeated) => defeated.some((monster) => isBoss(monster) && monster.at <= BOSS_AT_MS + QUICK_BOSS_MS) },
  { id: 'many-rare', text: 'Venced a 8 raros en una partida', reward: 40, isMet: (defeated) => defeated.filter(isRare).length >= 8 },
];

export const activeChallenges = (done) => CHALLENGES.filter(({ id }) => !done.includes(id)).slice(0, SHOWN_AT_ONCE);

function defeatedWithBoost(defeated) {
  const { at: boostedFrom } = defeated.find(isGolden) ?? {};
  return defeated.filter(({ at }) => at > boostedFrom && at <= boostedFrom + BOOST_MS).length;
}
