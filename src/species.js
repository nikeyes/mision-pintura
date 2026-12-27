import { MONSTER_TYPES } from './monsters.js';
import { seededRandom } from './seededRandom.js';

export const RAINBOW = ['#ff3355', '#ff9a2e', '#ffe14a', '#3dff7c', '#3ad0ff', '#b06bff'];

/**
 * Any ordinary monster may come with one of these looks. `chance` is out of 1.
 * One with `traits` always has the body of a small one, and behaves in its own way.
 */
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
  ninja: { name: 'Ninja', color: '#4a5190', chance: 0.008, traits: { hides: { everyMs: 2600, ms: 900 } } },
  astronaut: { name: 'Astro', color: '#ff9a3c', chance: 0.008 },
  mermaid: { name: 'Sirena', color: '#49a7ff', chance: 0.008 },
  dinosaur: { name: 'Dino', color: '#5fae4e', chance: 0.008 },
  inflatable: { name: 'Globito', color: '#ff5f8f', chance: 0.014, traits: { life: 5, swells: 1.1 } },
  chameleon: { name: 'Camaleón', color: '#6fd44e', chance: 0.014, traits: { hides: { everyMs: 3800, ms: 2200 }, sway: 12, speed: 0.8 } },
  turtle: { name: 'Tortuga', color: '#8fdc7a', chance: 0.014, traits: { life: 4, closes: { everyMs: 3400, ms: 1400 }, radius: 8, speed: 0.5 } },
  baby: { name: 'Bebé moco', color: '#8fe8ff', chance: 0.014, traits: { life: 1, radius: 4, sway: 14, speed: 2.2 } },
  wizard: { name: 'Mago', color: '#a88bff', chance: 0.014, traits: { life: 4, radius: 7, flees: 1, vanishes: true } },
  twins: { name: 'Gemelos', color: '#ff6fb0', chance: 0.014, traits: { siblingColors: ['#ff6fb0', '#4fd8ff'], sway: 4 } },
  donut: { name: 'Donut', color: '#e0a25c', chance: 0.014, traits: { sway: 22, speed: 0.9, radius: 7 } },
  iceCream: { name: 'Helado', color: '#9ff0cf', chance: 0.014, traits: { life: 4, radius: 7 } },
  pizza: { name: 'Pizza', color: '#ffd24a', chance: 0.014, traits: { radius: 7 } },
  watermelon: { name: 'Sandía', color: '#ff4d62', chance: 0.014, traits: { life: 4, radius: 8, attackEveryMs: 4500, lifeToStop: 1, spitColor: '#2b1a3d' } },
  kitten: { name: 'Gatito', color: '#ffb25e', chance: 0.014, traits: { path: 'hop', sway: 16, speed: 1 } },
  shark: { name: 'Tiburón', color: '#6aa2e0', chance: 0.014, traits: { life: 4, radius: 8, hides: { everyMs: 4200, ms: 2200 }, sway: 14, speed: 0.9 } },
  bee: { name: 'Abeja', color: '#ffd23e', chance: 0.014, traits: { life: 2, path: 'zigzag', sway: 16, speed: 1.7 } },
  axolotl: { name: 'Ajolote', color: '#ffb3d4', chance: 0.014, traits: { sway: 14, speed: 0.5 } },
  vampire: { name: 'Vampiro', color: '#c3b2f2', chance: 0.014, traits: { life: 4, radius: 7, closes: { everyMs: 3000, ms: 1000 } } },
  mummy: { name: 'Momia', color: '#7fd6b0', chance: 0.014, traits: { life: 5, radius: 7, speed: 0.6 } },
  hero: { name: 'Superhéroe', color: '#ff7a45', chance: 0.014, traits: { sway: 34, speed: 1.1 } },
  poo: { name: 'Caca con purpurina', color: '#a0663c', chance: 0.014, traits: { radius: 7 } },
  phoenix: { name: 'Fénix', color: '#ff7a1e', chance: 0.006, traits: { radius: 7, revivesAfterMs: 2000 } },
  diamond: { name: 'Moco de diamante', color: '#7fe3ff', chance: 0.003, traits: { life: 6 } },
};

const NAMES = { small: 'Moquito', fast: 'Rayo', scared: 'Miedica', fat: 'Tragón', boss: 'Rey Moco', octopus: 'Pulpo', giantUnicorn: 'Unigigante', queen: 'Reina Globo', glutton: 'Glotón', triplets: 'Trillizos', cake: 'Tarta', sleeper: 'Dormilón', mirror: 'Espejo', golden: 'Dorado' };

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

/** The type, look, edition and traits of an ordinary monster. The ones that come with others are `plain`: without tricks of their own. */
export function dressUp({ seed, type, isPlain }) {
  const random = seededRandom(seed);
  const picked = pickByChance(RARE_LOOKS, random());
  const edition = pickByChance(EDITIONS, random());
  const look = isPlain && RARE_LOOKS[picked]?.traits ? undefined : picked;
  const { color, traits } = RARE_LOOKS[look] ?? {};
  const body = traits ? 'small' : type;
  const ordinary = MONSTER_TYPES[body];
  const all = { ...ordinary, color: color ?? ordinary.color, ...traits };
  return { type: body, look, edition, traits: { ...all, radius: all.radius * (EDITIONS[edition]?.growth ?? 1) } };
}
