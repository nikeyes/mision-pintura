import {
  ConeGeometry, CylinderGeometry, DataTexture, DoubleSide, Group, IcosahedronGeometry, LinearFilter, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  OctahedronGeometry, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3,
} from 'three';
import { RAINBOW } from './species.js';

const HURT_MS = 450;
const COMING_BACK_MS = 1200;
const PUDDLE = new Vector3(1.25, 0.45, 1);
const ball = new SphereGeometry(1, 40, 30);
const smile = new TorusGeometry(0.3, 0.07, 12, 32, Math.PI);
const spike = new ConeGeometry(0.16, 0.5, 20);
const horn = new ConeGeometry(0.2, 0.75, 20);
const white = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, clearcoat: 1, emissive: 0x777777 });
const black = new MeshBasicMaterial({ color: 0x0a0620 });
const tongueRed = new MeshPhysicalMaterial({ color: 0xff3355, roughness: 0.3, emissive: 0x771122 });
const DRIPS = [[-0.6, -0.72, 0.3], [-0.15, -0.95, 0.38], [0.35, -0.85, 0.3], [0.72, -0.55, 0.22]];

/** One stripe for each color, from the feet to the head. */
function rainbowTexture() {
  const pixels = RAINBOW.slice().reverse().flatMap((hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)).concat(255));
  const texture = new DataTexture(new Uint8Array(pixels), 1, RAINBOW.length);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const stripes = rainbowTexture();
const RARE_SURFACES = {
  ghost: { transparent: true, opacity: 0.55 },
  lava: { emissiveIntensity: 0.9 },
  ice: { transparent: true, opacity: 0.8, roughness: 0.02 },
  robot: { metalness: 0.9, roughness: 0.3, emissiveIntensity: 0.15 },
  galaxy: { emissiveIntensity: 0.6 },
  watermelon: { side: DoubleSide },
  ninja: { emissiveIntensity: 0.5 },
  diamond: { roughness: 0.02, metalness: 0.2, flatShading: true, emissiveIntensity: 0.4 },
  rainbow: { color: 0xffffff, map: stripes, emissive: 0xffffff, emissiveMap: stripes },
};
// These change their colour while they are in the room, so they do not share it.
const CHANGING = ['mirror', 'sleeper'];

const slimes = new Map();
function slimeFor({ type, look, color }) {
  const key = `${look ?? ''}${color}`;
  if (!slimes.has(key)) {
    slimes.set(key, new MeshPhysicalMaterial({
      color, emissive: color, emissiveIntensity: look ? 0.35 : 0.45, roughness: 0.15, clearcoat: 1, ...RARE_SURFACES[look],
    }));
  }
  return CHANGING.includes(type) ? slimes.get(key).clone() : slimes.get(key);
}
const gold = new MeshPhysicalMaterial({ color: 0xffd84a, emissive: 0x996600, roughness: 0.2, metalness: 0.4 });
const red = new MeshBasicMaterial({ color: 0xff3355 });

const plain = (color, options) => new MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.3, roughness: 0.3, clearcoat: 1, ...options });
const orange = plain(0xff8a3c);
const pink = plain(0xff5fa8);
const turquoise = plain(0x2fe0c0);
const scarlet = plain(0xff3355);
const cloth = new MeshPhysicalMaterial({ color: 0x1d1836, emissive: 0x0c0a1a, roughness: 0.6 });
const brown = plain(0x9a5f2c);
const cream = plain(0xfff0dc);
const green = plain(0x2f9e48);
const purple = plain(0x4a35c8);
const blue = plain(0x2f6bff);
const waffle = plain(0xe0a050);
const icing = plain(0xff7fc0);
const glass = new MeshPhysicalMaterial({ color: 0xcdeeff, transparent: true, opacity: 0.22, roughness: 0.05, clearcoat: 1, depthWrite: false });
const shieldGlass = new MeshPhysicalMaterial({ color: 0x5ffbff, emissive: 0x2a9fc0, transparent: true, opacity: 0.3, roughness: 0.05, clearcoat: 1, depthWrite: false });
const frost = new MeshPhysicalMaterial({ color: 0x9fe8ff, emissive: 0x3a8fc0, transparent: true, opacity: 0.5, roughness: 0.1, clearcoat: 1, flatShading: true, depthWrite: false });
const sparkle = new MeshBasicMaterial({ color: 0xffffff });
const iceBlock = new IcosahedronGeometry(1.2, 1);
const ring = new TorusGeometry(1, 0.09, 12, 48);
const doughnut = new TorusGeometry(0.72, 0.36, 24, 48);
const barrel = new CylinderGeometry(1, 1, 1, 40);
const prism = new CylinderGeometry(1, 1, 1, 3);
const slice = new CylinderGeometry(1, 1, 1, 40, 1, false, -Math.PI / 2, Math.PI);
const gemTop = new CylinderGeometry(0.62, 1.1, 0.42, 8);
const gemTip = new ConeGeometry(1.1, 1.35, 8);
const FACING = Math.PI / 2;
/** Stands for the slime of each monster. */
const SLIME = 'slime';
const star = new OctahedronGeometry(1);
const pair = (part) => [-1, 1].map(part);
const mane = (materials) => materials.flatMap((material, index) => pair((side) =>
  [ball, material, [side * (0.35 + index * 0.2), 1.0 - index * 0.24 - index ** 2 * 0.03, -0.25], [0.26, 0.32, 0.26], 0]));
const EARS = pair((side) => [spike, white, [side * 0.5, 0.95, 0], 1.2, side * -0.4]);

const CROWN = [
  [ring, gold, [0, 0.92, 0], [0.5, 0.5, 1.6], 0, Math.PI / 2],
  ...[0, 1, 2, 3, 4, 5].map((index) => [spike, gold, [Math.sin(index * Math.PI / 3) * 0.5, 1.2, Math.cos(index * Math.PI / 3) * 0.5], [0.9, 1.1, 0.9], 0]),
];

/**
 * The ones that are not a ball: their `parts`, and how far `up` and `out` their face is from the usual place.
 */
const BODIES = {
  inflatable: { parts: [[ball, SLIME, [0, 0, 0], [1, 1.02, 0.95], 0], [horn, SLIME, [0, -1.08, 0], [0.8, 0.4, 0.8], 0]] },
  bee: { parts: [[ball, SLIME, [0, 0, 0], [1, 0.95, 0.9], 0]] },
  donut: { out: -0.22, parts: [[doughnut, SLIME, [0, 0, 0], 1, 0], [doughnut, icing, [0, 0, 0.1], [1, 1, 0.92], 0], ...Array.from({ length: 12 }, (_, index) => {
    const angle = index * 0.52 + 0.2;
    return [ball, [white, turquoise, gold, scarlet][index % 4], [Math.cos(angle) * 0.82, Math.sin(angle) * 0.82, 0.4], [0.09, 0.035, 0.035], angle * 3];
  })] },
  iceCream: { up: 0.08, parts: [
    [ball, SLIME, [0, 0.1, 0], [1, 0.9, 0.9], 0], ...[-0.7, -0.25, 0.25, 0.7].map((x) => [ball, SLIME, [x, -0.42, 0.25], [0.3, 0.32, 0.45], 0]),
    [horn, waffle, [0, -1.12, 0], [4, 1.7, 3.6], Math.PI], [ball, scarlet, [0, 1.12, 0], 0.22, 0],
  ] },
  pizza: { up: -0.05, out: -0.42, parts: [
    [prism, SLIME, [0, 0.05, 0], [1.25, 0.5, 1.25], 0, FACING], [ball, brown, [0, 0.72, 0], [1.2, 0.22, 0.36], 0],
    ...pair((side) => [ball, scarlet, [side * 0.38, 0.38, 0.22], [0.44, 0.44, 0.1], 0]), [ball, scarlet, [0, -0.72, 0.22], [0.17, 0.17, 0.08], 0],
  ] },
  watermelon: { up: -0.2, out: -0.38, parts: [
    [slice, green, [0, 0.45, 0], [1.2, 0.5, 1.35], 0, FACING], [slice, cream, [0, 0.46, 0], [1.1, 0.54, 1.22], 0, FACING],
    [slice, SLIME, [0, 0.47, 0], [1.02, 0.6, 1.12], 0, FACING], [ball, SLIME, [0, 0.46, 0], [1.02, 0.03, 0.28], 0],
    ...[[-0.8, 0.1], [0.8, 0.1], [-0.55, -0.3], [0.55, -0.3]].map(([x, y]) => [ball, black, [x, y, 0.3], [0.05, 0.09, 0.04], 0]),
  ] },
  poo: { up: -0.12, out: 0.05, parts: [
    [ball, SLIME, [0, -0.62, 0], [1.15, 0.42, 1], 0], [ball, SLIME, [0, -0.08, 0], [0.92, 0.45, 0.85], 0], [ball, SLIME, [0, 0.45, 0], [0.65, 0.4, 0.62], 0],
    [horn, SLIME, [0.08, 0.98, 0], [1.9, 0.9, 1.9], -0.25],
  ] },
  diamond: { up: 0.22, out: 0.02, parts: [[gemTop, SLIME, [0, 0.62, 0], 1, 0], [gemTip, SLIME, [0, -0.26, 0], 1, Math.PI]] },
  cake: { up: -0.65, out: 0.38, parts: [
    [barrel, waffle, [0, -0.6, 0], [1.12, 1.05, 1.05], 0], [ring, cream, [0, -0.08, 0], [1.08, 1.02, 1.6], 0, FACING],
  ] },
  candle: { up: -0.3, out: -0.12, parts: [[barrel, SLIME, [0, -0.35, 0], [0.62, 1.4, 0.62], 0], [ring, white, [0, -0.85, 0], [0.62, 0.62, 1.4], 0.25, FACING], [ring, white, [0, 0.25, 0], [0.62, 0.62, 1.2], 0.25, FACING]] },
};

/** From the lowest to the highest: the cake loses the highest one first. */
const CAKE_TIERS = [
  [[ball, scarlet, [-0.75, -0.7, 0.8], 0.1, 0], [ball, scarlet, [0.75, -0.7, 0.8], 0.1, 0]],
  [[barrel, icing, [0, 0.22, 0], [0.82, 0.6, 0.8], 0], [ring, cream, [0, 0.52, 0], [0.8, 0.78, 1.4], 0, FACING]],
  [[barrel, turquoise, [0, 0.78, 0], [0.5, 0.52, 0.5], 0], [ring, cream, [0, 1.04, 0], [0.48, 0.48, 1.2], 0, FACING], [ball, scarlet, [0, 1.22, 0], 0.17, 0]],
];

/** What covers those that close: a shell or a cape. */
const COVERS = { turtle: brown, vampire: cloth };

/** What each rare look or boss has on its head or body: `[geometry, material, position, scale, tilt]`. */
const COSTUMES = {
  lava: pair((side) => [horn, gold, [side * 0.55, 1.05, 0], 1, side * -0.45]),
  ice: [-0.4, 0, 0.4].map((x) => [spike, white, [x, 1.1 - Math.abs(x) * 0.4, 0], 1.3, -x]),
  robot: [[spike, black, [0, 1.15, 0], [0.4, 1.2, 0.4], 0], [ball, red, [0, 1.5, 0], 0.16, 0]],
  unicorn: [[horn, gold, [0, 1.25, 0.2], [0.9, 1.3, 0.9], 0]],
  rainbow: [[horn, gold, [0, 1.3, 0.2], [1, 1.5, 1], 0], ...EARS],
  galaxy: [[-0.8, 0.35, 0.5], [0.75, 0.55, 0.45], [0, 0.85, 0.4], [-0.6, -0.5, 0.62], [0.65, -0.4, 0.62], [0.1, -0.7, 0.62]]
    .map((position, index) => [ball, white, position, 0.05 + (index % 3) * 0.02, 0]),
  dragon: [
    ...pair((side) => [horn, gold, [side * 0.45, 1.05, 0.1], 0.9, side * -0.35]),
    ...pair((side) => [horn, orange, [side * 0.92, 0.45, -0.35], [2.2, 1.35, 0.35], side * -0.75]),
    ...[0.95, 0.6, 0.15].map((y, index) => [spike, orange, [0, y, -0.45 - index * 0.25], 0.9, 0]),
  ],
  pirate: [
    [ball, cloth, [0, 0.85, 0], [1.05, 0.2, 0.85], 0], [ball, cloth, [0, 1.05, 0], [0.62, 0.45, 0.55], 0],
    [ball, white, [0, 1.12, 0.5], [0.17, 0.17, 0.08], 0], [ball, black, [0.38, 0.42, 1.02], [0.36, 0.36, 0.12], 0],
  ],
  ninja: [
    [ring, scarlet, [0, 0.74, 0], [0.7, 0.7, 1.8], 0, Math.PI / 2],
    ...[0.3, -0.3].map((tilt) => [spike, scarlet, [0.75, 0.72 + tilt * 0.5, -0.5], [0.8, 1.2, 0.3], -Math.PI / 2 + tilt]),
  ],
  astronaut: [[ball, glass, [0, 0.05, 0], 1.2, 0], [ring, white, [0, -0.72, 0], [0.85, 0.85, 1.4], 0, Math.PI / 2], [ball, red, [0.55, 1.15, 0], 0.12, 0]],
  mermaid: [
    ...mane([pink, pink, pink, pink]), [ball, pink, [0, 1.0, -0.1], [0.5, 0.25, 0.5], 0], [star, gold, [0.5, 0.95, 0.35], [0.2, 0.2, 0.08], 0.4],
    ...pair((side) => [horn, turquoise, [side * 0.25, -1.15, -0.1], [1.2, 0.9, 0.4], side * 0.9]),
  ],
  dinosaur: [
    ...[[0, 1.15, 0.1], [0, 1.0, -0.4], [0, 0.6, -0.8], [0, 0.1, -0.98]].map((position) => [spike, orange, position, [1.6, 1.1, 1.6], 0]),
    ...pair((side) => [spike, orange, [side * 0.5, 0.95, -0.1], 1.1, side * -0.5]), [ball, white, [-0.15, -0.36, 0.86], [0.05, 0.1, 0.05], 0], [ball, white, [0.15, -0.36, 0.86], [0.05, 0.1, 0.05], 0],
  ],
  boss: CROWN,
  chameleon: [
    [horn, green, [0, 1.05, -0.1], [2.2, 0.9, 1], 0], [ring, SLIME, [0.95, -0.35, -0.35], [0.28, 0.28, 0.8], 0],
    ...pair((side) => [ball, green, [side * 0.38, 0.42, 0.6], [0.44, 0.44, 0.36], 0]),
  ],
  turtle: [[ball, brown, [0, 0.05, -0.42], [1.2, 1.12, 0.75], 0], ...[[0, 1.02], [0.85, 0.55], [-0.85, 0.55], [1.02, -0.3], [-1.02, -0.3]].map(([x, y]) => [ball, waffle, [x, y, -0.42], [0.24, 0.24, 0.45], 0])],
  baby: [[ring, gold, [0, -0.32, 1.12], 0.15, 0], [ball, icing, [0, -0.18, 0.95], [0.3, 0.2, 0.1], 0], [ring, white, [0.08, 1.12, 0], [0.18, 0.22, 0.8], 0.4]],
  wizard: [
    [ring, purple, [0, 0.72, 0], [0.85, 0.85, 1.2], 0, FACING], [ball, purple, [0, 0.76, 0], [0.88, 0.1, 0.88], 0], [horn, purple, [0.05, 1.42, 0], [3.4, 1.8, 3.4], -0.1],
    [star, gold, [0, 1.25, 0.55], [0.16, 0.16, 0.06], 0], [spike, white, [1.05, -0.2, 0.3], [0.35, 1.7, 0.35], -0.3], [star, gold, [1.15, 0.3, 0.3], [0.2, 0.2, 0.08], 0],
  ],
  twins: [[ball, gold, [0, 1.0, 0.1], 0.13, 0], ...pair((side) => [horn, gold, [side * 0.24, 1.02, 0.1], [0.9, 0.5, 0.5], side * FACING])],
  kitten: [
    ...pair((side) => [horn, SLIME, [side * 0.55, 0.98, 0], [1.6, 0.9, 1], side * -0.3]), ...pair((side) => [horn, icing, [side * 0.55, 0.95, 0.12], [0.9, 0.6, 0.6], side * -0.3]),
    [ball, icing, [0, 0.08, 0.97], [0.1, 0.07, 0.07], 0], ...pair((side) => [spike, white, [side * 0.8, -0.05, 0.7], [0.14, 1.3, 0.14], side * -1.45]),
    ...pair((side) => [spike, white, [side * 0.8, -0.25, 0.7], [0.14, 1.3, 0.14], side * -1.75]), [ring, SLIME, [0.75, -0.5, -0.6], [0.45, 0.45, 1.3], 0],
  ],
  shark: [
    [horn, blue, [0.1, 1.3, -0.15], [2.2, 1.6, 0.6], -0.3], ...pair((side) => [horn, blue, [side * 0.9, -0.3, 0], [1.2, 1.0, 0.5], side * -2]),
    [ball, white, [0, -0.45, 0.33], [0.72, 0.48, 0.5], 0], ...[-0.24, -0.08, 0.08, 0.24].map((x) => [spike, white, [x, -0.24, 0.98], [0.45, 0.4, 0.3], Math.PI]),
  ],
  bee: [
    ...[[0.8, 0.64], [-0.55, 0.82]].map(([y, size]) => [ring, black, [0, y - 0.05, 0], [size, size * 0.9, 1.9], 0, FACING]),
    ...pair((side) => [ball, glass, [side * 0.78, 0.75, -0.35], [0.38, 0.56, 0.1], side * -0.7]), ...pair((side) => [ball, orange, [side * 0.35, 1.32, 0], 0.11, 0]),
    ...pair((side) => [spike, black, [side * 0.28, 1.1, 0], [0.3, 0.9, 0.3], side * -0.25]), [spike, white, [0, -1.08, 0], [0.8, 0.8, 0.8], Math.PI],
  ],
  axolotl: pair((side) => [0.75, 0.3, -0.12].map((y, index) => [horn, icing, [side * 1.0, y, -0.1], [0.7, 0.75, 0.5], side * -(0.9 + index * 0.4)])).flat(),
  vampire: [
    [ball, cloth, [0, 0.62, -0.15], [0.86, 0.5, 0.86], 0], [horn, cloth, [0, 0.72, 0.68], [1.2, 0.5, 0.5], Math.PI],
    ...pair((side) => [horn, scarlet, [side * 0.85, 0.35, -0.45], [2.4, 1.9, 0.4], side * -0.35]), [ball, cloth, [0, -0.35, -0.62], [1.18, 0.85, 0.4], 0],
    ...pair((side) => [spike, white, [side * 0.2, -0.38, 0.95], [0.5, 0.45, 0.4], Math.PI]),
  ],
  hero: [
    [ball, blue, [0, 0.42, 0.04], [1.0, 0.3, 0.93], 0], [horn, blue, [0, -0.25, -0.62], [6.2, 2.1, 1.2], 0], [star, gold, [0, -0.62, 0.78], [0.2, 0.2, 0.08], 0],
  ],
  poo: [[-0.95, 0.5, turquoise], [0.9, 0.75, pink], [1.05, -0.05, gold], [-0.6, 1.0, gold]].map(([x, y, material]) => [star, material, [x, y, 0.3], [0.13, 0.13, 0.06], 0]),
  phoenix: [
    ...[-0.35, 0, 0.35].map((x) => [horn, gold, [x, 1.15 - Math.abs(x) * 0.5, 0], [1, 1.2, 0.8], -x * 1.4]), [horn, gold, [0, -0.02, 1.02], [0.8, 0.45, 0.6], 0, FACING],
    ...pair((side) => [horn, scarlet, [side * 0.8, 0.35, -0.3], [2.1, 1.3, 0.4], side * -0.8]), ...pair((side) => [horn, orange, [side * 0.82, -0.02, -0.25], [1.6, 1.0, 0.4], side * -1.2]),
  ],
  glutton: pair((side) => [horn, orange, [side * 0.5, 1.02, 0], 0.9, side * -0.4]),
  sleeper: [[ball, white, [0, 0.72, 0], [0.8, 0.14, 0.78], 0], [horn, blue, [0.15, 1.2, 0], [3.6, 1.35, 3.6], -0.35], [ball, white, [0.5, 1.62, 0], 0.17, 0]],
  mirror: [[ring, white, [0, 0, 0.1], [1.12, 1.12, 1.4], 0], [ball, white, [-0.55, 0.75, 0.55], [0.2, 0.06, 0.05], 0.7]],
  queen: [...CROWN, [ball, pink, [0, 1.0, 0.55], 0.12, 0], [ring, pink, [0, -0.62, 0], [0.74, 0.74, 1.6], 0, Math.PI / 2]],
  triplets: [-0.3, 0, 0.3].map((x) => [horn, white, [x, 1.12 - Math.abs(x) * 0.4, 0], [0.6, 0.8, 0.6], -x * 1.6]),
  giantUnicorn: [[horn, gold, [0, 1.35, 0.2], [1.1, 1.8, 1.1], 0], ...EARS, ...mane([scarlet, orange, turquoise, plain(0xb06bff)])],
  octopus: [-0.95, -0.55, 0.55, 0.95].flatMap((x) => [
    [ball, SLIME, [x * 0.85, -0.8, 0.25], [0.2, 0.42, 0.2], x * 0.5], [ball, SLIME, [x * 1.08, -1.12, 0.38], [0.2, 0.16, 0.2], 0],
    [ball, pink, [x * 0.85, -0.85, 0.44], 0.07, 0],
  ]),
};

const NOTE = [[ball, white, [0.95, 0.95, 0.3], [0.16, 0.12, 0.08], 0.3], [barrel, white, [1.09, 1.25, 0.3], [0.03, 0.6, 0.03], 0]];
/** From the head to the feet. A mummy loses them with its life. */
const BANDAGES = [0.62, 0.3, 0, -0.32, -0.62].map((y, index) => [ring, cream, [0, y, 0], [Math.sqrt(1 - y * y) * 1.0, Math.sqrt(1 - y * y) * 0.9, 1.1], (index % 2 ? 1 : -1) * 0.12, FACING]);

/** The same slime, but with a metallic glitter that changes its colour. */
const shinySlimes = new Map();
function shinySlime(slime) {
  if (!shinySlimes.has(slime)) {
    const shiny = slime.clone();
    Object.assign(shiny, { metalness: 0.25, roughness: 0.05, iridescence: 1, iridescenceIOR: 2.2, emissiveIntensity: 0.55 });
    shinySlimes.set(slime, shiny);
  }
  return shinySlimes.get(slime);
}

/** A funny ball of slime with a radius of 1 that looks to +z. */
export class MonsterModel {
  node = new Group();
  #body = new Group();
  #type;
  #look;
  #slime;
  #eyes = [];
  #cheeks = [];
  #mouth;
  #tongue;
  #maw;
  #ice;
  #shield;
  #cover;
  #egg;
  #flame;
  #fin;
  #bandages = [];
  #tiers = [];
  #sparkles = [];
  #hurtAt = -Infinity;

  constructor({ type, look, edition, color, isSinging }) {
    this.#type = type;
    this.#look = look;
    const ordinarySlime = slimeFor({ type, look, color });
    this.#slime = edition === 'shiny' ? shinySlime(ordinarySlime) : ordinarySlime;
    this.node.add(this.#body);
    const { up = 0, out = 0, parts } = BODIES[look ?? type] ?? {};
    if (parts) this.#dress(parts);
    else {
      this.#add(ball, SLIME, [0, 0, 0], [1, 0.95, 0.9]);
      for (const [x, y, size] of DRIPS) this.#add(ball, SLIME, [x, y, 0.1], [size * 0.7, size, size * 0.7]);
    }
    const eyeSize = type === 'scared' ? 1.3 : 1;
    for (const side of [-1, 1]) {
      const eye = new Group();
      eye.position.set(side * 0.38 * eyeSize, 0.42 + up, 0.72 + out);
      this.#add(ball, white, [0, 0, 0], 0.34 * eyeSize, eye);
      // Not quite looking the same way, which makes it look silly.
      this.#add(ball, black, [side * -0.05, side * 0.05, 0.24 * eyeSize], 0.15, eye);
      this.#body.add(eye);
      this.#eyes.push(eye);
      this.#cheeks.push(this.#add(ball, SLIME, [side * 0.62, -0.18 + up, 0.55 + out], 0.01));
    }
    const costume = this.#dress(COSTUMES[look ?? type] ?? []);
    if (look === 'shark') [this.#fin] = costume;
    if (look === 'mummy') this.#bandages = this.#dress(BANDAGES);
    if (look === 'phoenix') this.#egg = this.#add(ball, gold, [0, -0.2, 0], [0.62, 0.8, 0.62]);
    if (COVERS[look]) this.#cover = this.#add(ball, COVERS[look], [0, 0, 0], [1.08, 1.05, 0.8]);
    if (type === 'cake') this.#tiers = CAKE_TIERS.map((tier) => this.#dress(tier));
    if (type === 'candle') this.#flame = this.#add(ball, orange, [0, 0.75, 0], [0.26, 0.42, 0.26]);
    if (type === 'queen') this.#shield = this.#add(ball, shieldGlass, [0, 0, 0], 1.28, this.node);
    if (type === 'glutton') this.#maw = this.#add(ball, black, [0, -0.3, 0.6], [0.66, 0.5, 0.42]);
    if (isSinging) this.#dress(NOTE);
    if (edition === 'shiny') this.#sparkles = Array.from({ length: 7 }, () => this.#add(star, sparkle, [0, 0, 0], 0.05, this.node));
    this.#ice = this.#add(iceBlock, frost, [0, 0, 0], 1, this.node);
    if (type === 'golden') {
      for (const x of [-0.4, 0, 0.4]) this.#add(spike, white, [x, 1.1 - Math.abs(x) * 0.3, 0], [1.3, 1.3, 1.3]).rotation.z = -x * 0.6;
    }
    if (type === 'fast') {
      for (const x of [-0.3, 0, 0.3]) this.#add(spike, SLIME, [x, 1.05 - Math.abs(x) * 0.4, 0]).rotation.z = -x * 1.5;
    }
    this.#mouth = this.#add(smile, black, [0, -0.12 + up, 0.86 + out]);
    this.#mouth.rotation.z = Math.PI;
    this.#tongue = this.#add(ball, tongueRed, [0, -0.5 + up, 0.92 + out], [0.17, 0.3, 0.08]);
  }

  #add(geometry, material, position, scale = 1, parent = this.#body) {
    const part = new Mesh(geometry, material === SLIME ? this.#slime : material);
    part.position.set(...position);
    part.scale.set(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
    parent.add(part);
    return part;
  }

  #dress(parts) {
    return parts.map(([geometry, material, position, scale, tilt, lean = 0]) => {
      const part = this.#add(geometry, material, position, scale);
      part.rotation.set(lean, 0, tilt);
      return part;
    });
  }

  hurt(now) {
    this.#hurtAt = now;
  }

  /** The only parts that are seen of somebody who hides, or undefined to see the whole of it. */
  #partsLeft({ isHidden, isClosed, isDown }) {
    if (isHidden) return this.#fin ? [this.#fin] : this.#eyes;
    if (isClosed) return [this.#cover, ...this.#eyes];
    return isDown && this.#egg ? [this.#egg] : undefined;
  }

  #showParts({ life = 1, slices = 3, isMouthOpen, ...monster }) {
    const left = this.#partsLeft(monster);
    for (const part of this.#body.children) part.visible = left ? left.includes(part) : part !== this.#cover && part !== this.#egg;
    if (left) return;
    this.#bandages.forEach((bandage, index) => { bandage.visible = index < Math.ceil(life * this.#bandages.length); });
    this.#tiers.forEach((tier, index) => tier.forEach((part) => { part.visible = index < slices; }));
    if (this.#maw) this.#maw.visible = Boolean(isMouthOpen);
    if (this.#flame) this.#flame.visible = !monster.isDown;
    this.#mouth.visible = !isMouthOpen;
    this.#tongue.visible = Boolean(monster.isFleeing || (monster.isDown && !this.#flame) || monster.dizzyMs);
  }

  /**
   * Wobbles like jelly, opens its eyes wide when it is hurt, puffs its cheeks, and sticks out its tongue when it flees.
   * One that is down is a puddle until it trembles and comes back.
   */
  move(now, monster) {
    const { puff, isFleeing, color, life = 1, isFrozen = false, isShielded = false, isDown = false, downMs = 0, dizzyMs = 0, isAsleep = false } = monster;
    this.#showParts(monster);
    if (CHANGING.includes(this.#type) && color) {
      this.#slime.color.set(color);
      this.#slime.emissive.set(color);
    }
    this.#ice.visible = isFrozen;
    if (this.#shield) this.#shield.visible = isShielded;
    this.#sparkles.forEach((spark, index) => {
      const angle = now / 900 + index * 0.9;
      spark.position.set(Math.cos(angle) * 1.1, Math.sin(angle * 1.7 + index) * 0.9, Math.sin(angle) * 1.1);
      spark.scale.setScalar(0.03 + 0.05 * Math.abs(Math.sin(now / 200 + index * 2)));
    });
    const fright = MathUtils.clamp(1 - (now - this.#hurtAt) / HURT_MS, 0, 1);
    const isComingBack = isDown && downMs < COMING_BACK_MS;
    const trembling = Math.sin(now / 28) * (0.12 * fright + 0.05 * puff + (isComingBack ? 0.15 : 0));
    const wobble = isFrozen ? 0 : Math.sin(now / (isAsleep ? 700 : 260)) * 0.04 + trembling;
    const swelling = 1 + puff * 0.2;
    this.#body.scale.set((1 + wobble) * swelling, (1 - wobble) * swelling, (1 + wobble) * swelling);
    const isPuddle = isDown && !this.#flame && !this.#egg;
    if (isPuddle) this.#body.scale.multiply(PUDDLE);
    // An ice cream melts as it loses its life.
    if (this.#look === 'iceCream') this.#body.scale.y *= 0.55 + 0.45 * life;
    this.#body.position.y = isPuddle ? -0.6 : 0;
    this.#body.rotation.z = (isFleeing ? Math.sin(now / 70) * 0.35 : 0) + (dizzyMs ? Math.sin(now / 180) * 0.3 : 0);
    // A doughnut rolls from side to side.
    if (this.#look === 'donut') this.#body.rotation.z += Math.sin(now / 600) * 1.6;
    this.#eyes.forEach((eye, index) => {
      eye.scale.setScalar(1 + fright * 0.5);
      if (isAsleep) eye.scale.y = 0.12;
      // The pupils go round and round, each one on its own.
      eye.rotation.set(...(dizzyMs || isPuddle ? [Math.sin(now / 130 + index * 2) * 0.6, Math.cos(now / 130 + index * 2) * 0.6, 0] : [0, 0, 0]));
    });
    for (const cheek of this.#cheeks) cheek.scale.setScalar(0.01 + puff * 0.5);
    this.#mouth.scale.set((1 - fright * 0.4) * (1 - puff * 0.7), 1 + fright * 0.6, 1);
  }
}
