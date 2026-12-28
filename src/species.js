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
  inflatable: { name: 'Globito', color: '#ff5f8f', chance: 0.0055, traits: { life: 5, swells: 1.1 } },
  chameleon: { name: 'Camaleón', color: '#6fd44e', chance: 0.0055, traits: { hides: { everyMs: 3800, ms: 2200 }, sway: 12, speed: 0.8 } },
  turtle: { name: 'Tortuga', color: '#8fdc7a', chance: 0.015, traits: { life: 4, closes: { everyMs: 3400, ms: 1400 }, radius: 8, speed: 0.5 } },
  baby: { name: 'Bebé moco', color: '#8fe8ff', chance: 0.0055, traits: { life: 1, radius: 4, sway: 14, speed: 2.2 } },
  wizard: { name: 'Mago', color: '#a88bff', chance: 0.0055, traits: { life: 4, radius: 7, flees: 1, vanishes: true } },
  twins: { name: 'Gemelos', color: '#ff6fb0', chance: 0.0055, traits: { siblingColors: ['#ff6fb0', '#4fd8ff'], sway: 4 } },
  donut: { name: 'Donut', color: '#e0a25c', chance: 0.0055, traits: { sway: 22, speed: 0.9, radius: 7 } },
  iceCream: { name: 'Helado', color: '#9ff0cf', chance: 0.0055, traits: { life: 4, radius: 7 } },
  pizza: { name: 'Pizza', color: '#ffd24a', chance: 0.0055, traits: { radius: 7 } },
  watermelon: { name: 'Sandía', color: '#ff4d62', chance: 0.0055, traits: { life: 4, radius: 8, attackEveryMs: 4500, lifeToStop: 1, spitColor: '#2b1a3d' } },
  kitten: { name: 'Gatito', color: '#ffb25e', chance: 0.0055, traits: { path: 'hop', sway: 16, speed: 1 } },
  shark: { name: 'Tiburón', color: '#6aa2e0', chance: 0.0055, traits: { life: 4, radius: 8, hides: { everyMs: 4200, ms: 2200 }, sway: 14, speed: 0.9 } },
  bee: { name: 'Abeja', color: '#ffd23e', chance: 0.0055, traits: { life: 2, path: 'zigzag', sway: 16, speed: 1.7 } },
  axolotl: { name: 'Ajolote', color: '#ffb3d4', chance: 0.0055, traits: { sway: 14, speed: 0.5 } },
  vampire: { name: 'Vampiro', color: '#c3b2f2', chance: 0.015, traits: { life: 4, radius: 7, closes: { everyMs: 3000, ms: 1000 } } },
  mummy: { name: 'Momia', color: '#7fd6b0', chance: 0.0055, traits: { life: 5, radius: 7, speed: 0.6 } },
  hero: { name: 'Superhéroe', color: '#ff7a45', chance: 0.0055, traits: { sway: 34, speed: 1.1 } },
  poo: { name: 'Caca con purpurina', color: '#a0663c', chance: 0.0055, traits: { radius: 7 } },
  popcorn: { name: 'Palomita', color: '#ffe9a8', chance: 0.008, traits: { radius: 7 } },
  gift: { name: 'Regalo', color: '#ff5a5f', chance: 0.0055, traits: { life: 2, radius: 7, sway: 3 } },
  onion: { name: 'Cebolla', color: '#d58be0', chance: 0.0055, traits: { life: 5, radius: 9, swells: -0.45 } },
  snail: { name: 'Caracol', color: '#b7e07a', chance: 0.0055, traits: { life: 4, radius: 7, path: 'crawl', speed: 0.8 } },
  boomerang: { name: 'Bumerán', color: '#ffa63d', chance: 0.0055, traits: { path: 'boomerang', radius: 7, speed: 1 } },
  chest: { name: 'Cofre', color: '#b9743a', chance: 0.015, coins: 5, traits: { radius: 7, closes: { everyMs: 3600, ms: 1900 } } },
  magnet: { name: 'Imán', color: '#ff4b4b', chance: 0.0055, traits: { life: 6, radius: 7, sway: 6, speed: 0.6, pull: { part: 0.72, near: 110, far: 170 } } },
  firefly: { name: 'Luciérnaga', color: '#e9ff5a', chance: 0.0055, traits: { hides: { everyMs: 2700, ms: 1200 }, sway: 12, speed: 0.9 } },
  sock: { name: 'Calcetín perdido', color: '#7fb8ff', chance: 0.0055, traits: { life: 4, radius: 7, pull: { part: -0.8, near: 30, far: 130 } } },
  toast: { name: 'Tostada', color: '#e8b36a', chance: 0.0055, traits: { path: 'toaster', radius: 7, sway: 4, speed: 1 } },
  duck: { name: 'Patito de goma', color: '#ffdc3a', chance: 0.0055, traits: { life: 4, radius: 7, sway: 12, speed: 0.8 } },
  granny: { name: 'Abuela Moco', color: '#c9b6ff', chance: 0.0055, traits: { life: 5, radius: 8, speed: 0.6, attackEveryMs: 4500, lifeToStop: 1, kisses: true, spitColor: '#ff3f7f' } },
  spaghetti: { name: 'Espagueti', color: '#ffe08a', chance: 0.0055, traits: { radius: 7, sway: 24, speed: 1.2 } },
  cactus: { name: 'Cactus', color: '#4fc46a', chance: 0.0055, traits: { life: 4, radius: 6, sway: 2, speed: 0.6, approaches: { ms: 8000, growth: 1 } } },
  horse: { name: 'Caballo', color: '#c98a55', chance: 0.0055, traits: { life: 4, radius: 8, path: 'gallop', speed: 1 } },
  phoenix: { name: 'Fénix', color: '#ff7a1e', chance: 0.006, traits: { radius: 7, revivesAfterMs: 2000 } },
  diamond: { name: 'Moco de diamante', color: '#7fe3ff', chance: 0.003, traits: { life: 6 } },
  puppy: { name: 'Perrito', color: '#e8b98a', chance: 0.0055, traits: { life: 4, radius: 7, path: 'fetch', speed: 1 } },
  penguin: { name: 'Pingüino', color: '#5b78c9', chance: 0.0055, traits: { life: 4, radius: 7, path: 'slide', speed: 1 } },
  hedgehog: { name: 'Erizo', color: '#d9a679', chance: 0.0055, traits: { life: 4, radius: 7, closes: { everyMs: 3200, ms: 1300 }, sway: 8, speed: 0.8 } },
  parrot: { name: 'Loro', color: '#ff4b3e', chance: 0.0055, traits: { life: 4, radius: 7, path: 'mimic', sway: 14, speed: 1.2 } },
  sloth: { name: 'Perezoso', color: '#b99a7c', chance: 0.0055, traits: { life: 6, radius: 8, sway: 10, speed: 0.15 } },
  flea: { name: 'Pulga', color: '#c95b6b', chance: 0.0055, traits: { life: 1, radius: 4.5, path: 'leap', speed: 1 } },
  cloud: { name: 'Nube', color: '#b9d3ee', chance: 0.0055, traits: { life: 5, radius: 9, sway: 12, speed: 0.5, washesEveryMs: 2000 } },
  croquette: { name: 'Croqueta', color: '#d98f3a', chance: 0.0055, traits: { life: 4, radius: 7, path: 'roll', sway: 30, speed: 0.9 } },
  avocado: { name: 'Aguacate', color: '#6fae3a', chance: 0.0055, traits: { life: 4, radius: 8 } },
  pencil: { name: 'Lápiz', color: '#ffc93a', chance: 0.0055, traits: { radius: 7, path: 'scribble', sway: 22, speed: 0.9 } },
  waiter: { name: 'Pulpo camarero', color: '#a77bff', chance: 0.0055, traits: { life: 4, radius: 8, sway: 16, speed: 0.8, tray: { everyMs: 3000, ms: 1500, coins: 5 } } },
  frog: { name: 'Rana', color: '#58c94b', chance: 0.0055, traits: { life: 4, radius: 8, path: 'hop', sway: 14, speed: 0.8, closes: { everyMs: 3000, ms: 1100 } } },
  kangaroo: { name: 'Canguro', color: '#d08a4e', chance: 0.0055, traits: { life: 4, radius: 8, path: 'hop', sway: 26, speed: 0.8 } },
  puffer: { name: 'Pez globo', color: '#ffc84a', chance: 0.0055, traits: { life: 5, radius: 6.5, sway: 12, speed: 0.8, puffsUp: { every: 2, ms: 1800 } } },
  bat: { name: 'Murciélago', color: '#8a78d0', chance: 0.0055, traits: { life: 4, radius: 7, sway: 14, speed: 0.8, closes: { everyMs: 3400, ms: 1300 } } },
  friedEgg: { name: 'Huevo frito', color: '#ffb81f', chance: 0.0055, traits: { life: 4, radius: 10, sway: 20, speed: 0.9, weakPart: 0.55 } },
  peas: { name: 'Guisantes', color: '#7ccf3a', chance: 0.0055, traits: { life: 2, radius: 9, sway: 6 } },
  gum: { name: 'Chicle', color: '#ff7fd0', chance: 0.0055, traits: { life: 5, radius: 7, path: 'stretch', speed: 1 } },
  chilli: { name: 'Guindilla', color: '#ff3b2f', chance: 0.0055, traits: { life: 5, radius: 7, sway: 22, speed: 0.8, hurries: 0.35 } },
  alarmClock: { name: 'Despertador', color: '#ff6f61', chance: 0.0055, traits: { life: 5, radius: 7, sway: 6, ringsAfterMs: 8000 } },
  trafficLight: { name: 'Semáforo', color: '#5f6f94', chance: 0.0055, traits: { life: 4, radius: 8, sway: 5, speed: 0.6, closes: { everyMs: 4400, ms: 2000 } } },
  toiletPaper: { name: 'Papel higiénico', color: '#c3cdea', chance: 0.0055, traits: { life: 6, radius: 9, sway: 16, speed: 0.8, swells: -0.5 } },
  bulb: { name: 'Bombilla', color: '#ffe873', chance: 0.0055, traits: { life: 3, radius: 7, sway: 10, speed: 0.8 } },
  remote: { name: 'Mando de la tele', color: '#6a7bd8', chance: 0.0055, traits: { life: 5, radius: 7, sway: 8, speed: 0.8, warps: true } },
  genie: { name: 'Genio', color: '#49b8ff', chance: 0.0055, traits: { life: 4, radius: 8, sway: 16, speed: 0.9, boostsMs: 5000 } },
  detective: { name: 'Detective', color: '#c9a06a', chance: 0.0055, traits: { life: 5, radius: 7, sway: 10, speed: 0.6, magnifies: { part: 0.6, near: 30, far: 70 } } },
  yeti: { name: 'Yeti', color: '#bfe4f7', chance: 0.0055, traits: { life: 6, radius: 10, sway: 5, speed: 0.6, attackEveryMs: 4500, lifeToStop: 1, spitColor: '#f2fbff' } },
  toothFairy: { name: 'Hada de los dientes', color: '#ffb8ea', chance: 0.0055, coins: 3, traits: { life: 1, radius: 4.5, path: 'zigzag', sway: 22, speed: 1.4 } },
};

const NAMES = { small: 'Moquito', fast: 'Rayo', scared: 'Miedica', fat: 'Tragón', boss: 'Rey Moco', octopus: 'Pulpo', giantUnicorn: 'Unigigante', queen: 'Reina Globo', glutton: 'Glotón', triplets: 'Trillizos', cake: 'Tarta', sleeper: 'Dormilón', mirror: 'Espejo',
  matryoshka: 'Matrioska', hatter: 'Don Chistera', sheep: 'Oveja', worm: 'Gusanón', ballKing: 'Rey Pelota', egg: 'Huevo Misterioso', invisible: 'Doña Invisible', twoFaces: 'Dos Caras',
  golden: 'Dorado' };

/** Everything that can be collected, in the order of the album. */
export const SPECIES = {
  ...Object.fromEntries(Object.entries(NAMES).map(([type, name]) => [type, { name, color: MONSTER_TYPES[type].color }])),
  ...RARE_LOOKS,
};

/** The pages of the album. Each one has its own prize. */
export const COLLECTIONS = {
  slime: { name: 'Mocos', species: ['small', 'fast', 'scared', 'fat', 'golden', 'baby', 'twins', 'poo', 'diamond'] },
  food: { name: 'Comida', species: ['donut', 'iceCream', 'pizza', 'watermelon', 'popcorn', 'onion', 'toast', 'spaghetti', 'croquette', 'avocado', 'friedEgg', 'peas', 'gum', 'chilli'] },
  animals: { name: 'Animales', species: ['kitten', 'shark', 'bee', 'axolotl', 'turtle', 'chameleon', 'dinosaur', 'snail', 'firefly', 'horse', 'puppy', 'penguin', 'hedgehog', 'parrot', 'sloth', 'flea', 'frog', 'kangaroo', 'puffer', 'bat'] },
  magic: { name: 'Magia', species: ['ghost', 'unicorn', 'rainbow', 'dragon', 'mermaid', 'phoenix', 'wizard', 'vampire', 'mummy', 'genie', 'toothFairy'] },
  people: { name: 'Personajes', species: ['robot', 'pirate', 'ninja', 'astronaut', 'hero', 'granny', 'waiter', 'detective', 'yeti'] },
  things: { name: 'Cosas vivas', species: ['inflatable', 'gift', 'boomerang', 'chest', 'magnet', 'sock', 'duck', 'cactus', 'cloud', 'pencil', 'alarmClock', 'trafficLight', 'toiletPaper', 'bulb', 'remote', 'lava', 'ice', 'galaxy'] },
  bosses: { name: 'Jefes', species: Object.keys(MONSTER_TYPES).filter((type) => MONSTER_TYPES[type].isBoss) },
};

export const collectionOf = (species) => Object.keys(COLLECTIONS).find((key) => COLLECTIONS[key].species.includes(species));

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
  for (const key in options) {
    limit += options[key].chance;
    if (number < limit) return key;
  }
  return undefined;
}

/** `look` is only for one that must have it. The type, look, edition and traits of an ordinary monster. The ones that come with others are `plain`: without tricks of their own. */
export function dressUp({ seed, type, isPlain, look: wanted }) {
  const random = seededRandom(seed);
  const picked = pickByChance(RARE_LOOKS, random());
  const edition = pickByChance(EDITIONS, random());
  const look = wanted ?? (isPlain && RARE_LOOKS[picked]?.traits ? undefined : picked);
  const { color, traits } = RARE_LOOKS[look] ?? {};
  const body = traits ? 'small' : type;
  const ordinary = MONSTER_TYPES[body];
  const all = { ...ordinary, color: color ?? ordinary.color, ...traits };
  return { type: body, look, edition, traits: { ...all, radius: all.radius * (EDITIONS[edition]?.growth ?? 1) } };
}
