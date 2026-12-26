import { MONSTER_TYPES } from './monsters.js';

export const RAINBOW = ['#ff3355', '#ff9a2e', '#ffe14a', '#3dff7c', '#3ad0ff', '#b06bff'];

/** Any ordinary monster may come with one of these looks. `chance` is out of 1. */
export const RARE_LOOKS = {
  ghost: { name: 'Fantasma', color: '#eef4ff', chance: 0.01 },
  lava: { name: 'Lava', color: '#ff4a1c', chance: 0.01 },
  ice: { name: 'Hielo', color: '#b5f1ff', chance: 0.01 },
  robot: { name: 'Robot', color: '#a7b0c4', chance: 0.008 },
  unicorn: { name: 'Unicornio', color: '#ffc4ec', chance: 0.008 },
  rainbow: { name: 'Arcoíris', color: '#ff6fd0', chance: 0.012 },
  galaxy: { name: 'Galaxia', color: '#5a2bd8', chance: 0.006 },
  dragon: { name: 'Dragón', color: '#18c7a2', chance: 0.008 },
  pirate: { name: 'Pirata', color: '#c07a45', chance: 0.008 },
  ninja: { name: 'Ninja', color: '#4a5190', chance: 0.008 },
  astronaut: { name: 'Astro', color: '#ff9a3c', chance: 0.008 },
  mermaid: { name: 'Sirena', color: '#49a7ff', chance: 0.008 },
  dinosaur: { name: 'Dino', color: '#5fae4e', chance: 0.008 },
};

const NAMES = { small: 'Moquito', fast: 'Rayo', scared: 'Miedica', fat: 'Tragón', boss: 'Rey Moco', octopus: 'Pulpo', giantUnicorn: 'Unigigante', golden: 'Dorado' };

/** Everything that can be collected, in the order of the album. */
export const SPECIES = {
  ...Object.fromEntries(Object.entries(NAMES).map(([type, name]) => [type, { name, color: MONSTER_TYPES[type].color }])),
  ...RARE_LOOKS,
};

export const speciesOf = ({ type, look }) => look ?? type;

/** The monster to draw for a species. A rare one has the body of a small one. */
export const bodyOf = (species) => (RARE_LOOKS[species] ? { type: 'small', look: species } : { type: species });

/** Any ordinary or rare monster may also be one of these. */
export const EDITIONS = {
  giant: { name: 'Gigante', chance: 0.03, growth: 1.5 },
  shiny: { name: 'Brillante', chance: 0.03, growth: 1 },
};

export const hasEditions = (species) => species !== 'golden' && !MONSTER_TYPES[species]?.isBoss;

/** The key of `options` for a number from 0 to 1, or undefined for most of them. */
export function pickByChance(options, number) {
  let limit = 0;
  return Object.keys(options).find((key) => {
    limit += options[key].chance;
    return number < limit;
  });
}
