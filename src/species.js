import { MONSTER_TYPES } from './monsters.js';

/** Any ordinary monster may come with one of these looks. `chance` is out of 1. */
export const RARE_LOOKS = {
  ghost: { name: 'Fantasma', color: '#eef4ff', chance: 0.01 },
  lava: { name: 'Lava', color: '#ff4a1c', chance: 0.01 },
  ice: { name: 'Hielo', color: '#b5f1ff', chance: 0.01 },
  robot: { name: 'Robot', color: '#a7b0c4', chance: 0.008 },
  unicorn: { name: 'Unicornio', color: '#ffc4ec', chance: 0.008 },
  galaxy: { name: 'Galaxia', color: '#5a2bd8', chance: 0.006 },
};

const NAMES = { small: 'Moquito', fast: 'Rayo', scared: 'Miedica', fat: 'Tragón', boss: 'Jefazo', golden: 'Dorado' };

/** Everything that can be collected, in the order of the album. */
export const SPECIES = {
  ...Object.fromEntries(Object.entries(NAMES).map(([type, name]) => [type, { name, color: MONSTER_TYPES[type].color }])),
  ...RARE_LOOKS,
};

export const speciesOf = ({ type, look }) => look ?? type;

/** The look for a number from 0 to 1, or undefined for most of them. */
export function rareLook(number) {
  let limit = 0;
  return Object.keys(RARE_LOOKS).find((look) => {
    limit += RARE_LOOKS[look].chance;
    return number < limit;
  });
}
