import {
  BoxGeometry, ConeGeometry, CylinderGeometry, DataTexture, DoubleSide, Euler, Group, IcosahedronGeometry, LinearFilter, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  OctahedronGeometry, Quaternion, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3,
} from 'three';
import { RAINBOW } from './species.js';

const HURT_MS = 450;
const COMING_BACK_MS = 1200;
const PUDDLE = new Vector3(1.25, 0.45, 1);
const UP = new Vector3(0, 1, 0);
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
  toiletPaper: { emissiveIntensity: 0.05, roughness: 0.8, clearcoat: 0 },
  diamond: { roughness: 0.02, metalness: 0.2, flatShading: true, emissiveIntensity: 0.4 },
  rainbow: { color: 0xffffff, map: stripes, emissive: 0xffffff, emissiveMap: stripes },
};
// These change their colour while they are in the room, so they do not share it.
const CHANGING = ['mirror', 'sleeper', 'matryoshka', 'egg', 'invisible'];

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
/** Pale things need less light, so that the eyes are seen on them. */
const fleece = new MeshPhysicalMaterial({ color: 0xcdb994, roughness: 0.9, emissive: 0x2a2114 });
const eggshell = new MeshPhysicalMaterial({ color: 0xd9b27c, roughness: 0.5, emissive: 0x2a1c0c });
const crumb = new MeshPhysicalMaterial({ color: 0xe0b56a, roughness: 0.8, emissive: 0x33230c });
const corn = new MeshPhysicalMaterial({ color: 0xdfc07a, roughness: 0.7, emissive: 0x33280f });
const green = plain(0x2f9e48);
const paper = new MeshPhysicalMaterial({ color: 0xc9d2e6, roughness: 0.4, emissive: 0x2a3040 });
const fur = new MeshPhysicalMaterial({ color: 0xc9a988, roughness: 0.7, emissive: 0x2e2418 });
const darkFur = plain(0x5d4632, { emissiveIntensity: 0.1 });
const flesh = new MeshPhysicalMaterial({ color: 0xc8dc72, roughness: 0.5, emissive: 0x3a4410 });
const lime = plain(0xb8e88a);
const steel = new MeshPhysicalMaterial({ color: 0x8b94ad, metalness: 0.7, roughness: 0.3, emissive: 0x20242e });
const icy = plain(0x6fa9d0, { emissiveIntensity: 0.15 });
const membrane = plain(0x5a4aa0);
const LAMPS = { on: { red: new MeshBasicMaterial({ color: 0xff3355 }), green: new MeshBasicMaterial({ color: 0x39ff88 }) }, off: { red: plain(0x4a1420, { emissiveIntensity: 0.1 }), green: plain(0x124a28, { emissiveIntensity: 0.1 }) } };
const rain = plain(0x4fa8ff);
const purple = plain(0x4a35c8);
const blue = plain(0x2f6bff);
const waffle = plain(0xe0a050);
const icing = plain(0xff7fc0);
const glass = new MeshPhysicalMaterial({ color: 0xcdeeff, transparent: true, opacity: 0.22, roughness: 0.05, clearcoat: 1, depthWrite: false });
const shieldGlass = new MeshPhysicalMaterial({ color: 0x5ffbff, emissive: 0x2a9fc0, transparent: true, opacity: 0.3, roughness: 0.05, clearcoat: 1, depthWrite: false });
const frost = new MeshPhysicalMaterial({ color: 0x9fe8ff, emissive: 0x3a8fc0, transparent: true, opacity: 0.5, roughness: 0.1, clearcoat: 1, flatShading: true, depthWrite: false });
const smell = new MeshBasicMaterial({ color: 0x9be04a, transparent: true, opacity: 0.6, depthWrite: false });
const sparkle = new MeshBasicMaterial({ color: 0xffffff });
const iceBlock = new IcosahedronGeometry(1.2, 1);
const ring = new TorusGeometry(1, 0.09, 12, 48);
const doughnut = new TorusGeometry(0.72, 0.36, 24, 48);
const barrel = new CylinderGeometry(1, 1, 1, 40);
const prism = new CylinderGeometry(1, 1, 1, 3);
const slice = new CylinderGeometry(1, 1, 1, 40, 1, false, -Math.PI / 2, Math.PI);
const gemTop = new CylinderGeometry(0.62, 1.1, 0.42, 8);
const gemTip = new ConeGeometry(1.1, 1.35, 8);
const box = new BoxGeometry(1, 1, 1);
const magnetArc = new TorusGeometry(0.72, 0.3, 20, 40, Math.PI);
const spiral = new TorusGeometry(0.5, 0.17, 14, 40);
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
  popcorn: { parts: [
    [ball, SLIME, [0, -0.1, 0], [0.8, 0.78, 0.75], 0],
    ...[[-0.62, 0.45, 0.5], [0, 0.72, 0.56], [0.64, 0.42, 0.5], [-0.78, -0.25, 0.42], [0.78, -0.28, 0.42], [-0.3, -0.75, 0.42], [0.38, -0.72, 0.44]].map(([x, y, size]) => [ball, corn, [x, y, -0.05], size, 0]),
  ] },
  gift: { out: 0.02, parts: [
    [box, SLIME, [0, -0.15, 0], [1.75, 1.55, 1.6], 0], [box, SLIME, [0, 0.72, 0], [1.95, 0.34, 1.8], 0], [box, gold, [0, -0.15, 0], [0.3, 1.58, 1.64], 0], [box, gold, [0, 0.72, 0], [0.32, 0.37, 1.84], 0],
    ...pair((side) => [ring, gold, [side * 0.34, 1.12, 0], [0.34, 0.24, 1.5], side * 0.5]), [ball, gold, [0, 1.0, 0], 0.16, 0],
  ] },
  onion: { parts: [[ball, SLIME, [0, -0.08, 0], [1.05, 0.95, 0.92], 0], [horn, SLIME, [0, 0.95, 0], [2.4, 1.1, 2.4], 0]] },
  snail: { up: -0.32, out: 0.12, parts: [
    [ball, SLIME, [0, -0.6, 0.1], [1.05, 0.42, 0.95], 0], [ball, SLIME, [0, -0.2, 0.4], [0.72, 0.6, 0.5], 0],
    [ball, orange, [0, 0.42, -0.45], [0.95, 0.92, 0.5], 0], [spiral, brown, [0, 0.45, -0.02], [1.3, 1.3, 0.9], 0], [spiral, brown, [0, 0.45, 0.02], [0.6, 0.6, 0.9], 0],
  ] },
  boomerang: { up: 0.12, out: -0.3, parts: [
    [ball, SLIME, [0, 0.38, 0], [0.62, 0.6, 0.42], 0], ...pair((side) => [ball, SLIME, [side * 0.55, -0.12, 0], [0.4, 0.92, 0.36], side * 0.72]),
    ...pair((side) => [ball, scarlet, [side * 0.93, -0.55, 0], [0.33, 0.4, 0.33], side * 0.72]), ...pair((side) => [ball, white, [side * 0.74, -0.34, 0], [0.4, 0.09, 0.37], side * 0.72]),
  ] },
  chest: { up: -0.25, out: 0.1, parts: [
    [box, SLIME, [0, -0.45, 0], [1.9, 0.95, 1.4], 0], ...pair((side) => [box, gold, [side * 0.78, -0.45, 0], [0.18, 1.0, 1.46], 0]), [box, black, [0, 0.03, 0], [1.75, 0.04, 1.25], 0],
    ...[-0.55, -0.2, 0.18, 0.55].map((x, index) => [ball, gold, [x, 0.08 + (index % 2) * 0.1, 0.1], [0.26, 0.2, 0.26], 0]),
  ] },
  magnet: { up: -0.05, out: -0.25, parts: [
    [magnetArc, SLIME, [0, 0.1, 0], [1.05, 1.1, 1.2], 0], [ball, SLIME, [0, 0.05, -0.05], [0.72, 0.72, 0.4], 0],
    ...pair((side) => [barrel, SLIME, [side * 0.76, -0.18, 0], [0.32, 0.6, 0.36], 0]), ...pair((side) => [barrel, white, [side * 0.76, -0.66, 0], [0.33, 0.4, 0.37], 0]),
  ] },
  sock: { up: 0.3, parts: [
    [ball, SLIME, [0, 0.3, 0], [0.78, 0.9, 0.7], 0], [ball, SLIME, [0.35, -0.6, 0.12], [0.98, 0.48, 0.66], 0.08], [barrel, crumb, [0, 0.98, 0], [0.8, 0.4, 0.72], 0],
    ...[0.35, -0.12].map((y) => [ring, scarlet, [0, y, 0], [0.77, 0.7, 1.4], 0, FACING]), [ball, scarlet, [1.05, -0.6, 0.15], [0.32, 0.36, 0.5], 0], [ball, scarlet, [-0.4, -0.65, 0.1], [0.33, 0.34, 0.5], 0],
  ] },
  toast: { out: -0.38, up: -0.08, parts: [
    [box, brown, [0, -0.2, 0], [1.75, 1.5, 0.5], 0], ...pair((side) => [ball, brown, [side * 0.48, 0.55, 0], [0.55, 0.45, 0.25], 0]), [box, brown, [0, 0.5, 0], [1.1, 0.8, 0.5], 0],
    [box, crumb, [0, -0.17, 0.05], [1.5, 1.28, 0.45], 0], [ball, crumb, [0, 0.5, 0.05], [0.8, 0.38, 0.225], 0], [box, gold, [0.45, 0.78, 0.24], [0.42, 0.3, 0.14], 0.2],
  ] },
  spaghetti: { up: 0.05, parts: [
    [ball, SLIME, [0, -0.05, 0], [0.85, 0.75, 0.75], 0],
    ...Array.from({ length: 11 }, (_, index) => [ring, index % 3 ? SLIME : gold, [Math.sin(index * 2.1) * 0.2, -0.45 + (index % 5) * 0.2, 0], [0.92 - Math.abs((index % 5) - 2) * 0.1, 0.78, 1.1], Math.sin(index * 1.7) * 0.5, FACING + Math.cos(index * 2.6) * 0.45]),
    ...[-0.6, -0.2, 0.25, 0.65].map((x, index) => [ball, SLIME, [x, -0.95 + (index % 2) * 0.1, 0.2], [0.07, 0.36, 0.07], x * 0.4]),
    [ball, scarlet, [0, 0.72, 0], [0.75, 0.2, 0.7], 0], [ball, brown, [0, 1.02, 0], 0.36, 0],
  ] },
  cactus: { out: -0.12, up: 0.1, parts: [
    [ball, SLIME, [0, 0.05, 0], [0.78, 1.1, 0.74], 0], ...[-0.5, 0, 0.5].map((x) => [ball, green, [x, 0.05, 0.02], [0.05, 1.0 - Math.abs(x) * 0.5, 0.73 - Math.abs(x) * 0.35], 0]),
    ...pair((side) => [ball, SLIME, [side * 0.88, -0.05, 0], [0.38, 0.22, 0.24], 0]), ...pair((side) => [ball, SLIME, [side * 1.05, 0.28, 0], [0.21, 0.45, 0.22], 0]),
    [barrel, orange, [0, -0.98, 0], [0.75, 0.5, 0.7], 0], [ring, orange, [0, -0.75, 0], [0.78, 0.74, 1.8], 0, FACING],
  ] },
  worm: { parts: [[ball, SLIME, [0, 0, 0], [1, 1, 0.95], 0]] },
  wormPart: { isFaceless: true, parts: [[ball, SLIME, [0, 0, 0], [1, 0.95, 0.9], 0], [ring, green, [0, 0, 0], [0.98, 0.95, 1.5], 0, 0], ...pair((side) => [ball, orange, [side * 0.42, -0.9, 0.2], [0.22, 0.2, 0.26], 0])] },
  matryoshka: { up: 0.12, out: -0.1, parts: [
    [ball, SLIME, [0, -0.35, 0], [1.02, 0.85, 0.9], 0], [ball, SLIME, [0, 0.55, 0], [0.8, 0.72, 0.72], 0], [ball, crumb, [0, 0.42, 0.2], [0.66, 0.6, 0.6], 0],
    [ring, gold, [0, -0.08, 0], [0.98, 0.88, 1.2], 0, FACING],
  ] },
  hat: { isFaceless: true, parts: [
    [barrel, SLIME, [0, 0.2, 0], [0.72, 1.35, 0.72], 0], [barrel, SLIME, [0, -0.5, 0], [1.12, 0.12, 1.05], 0], [barrel, scarlet, [0, -0.25, 0], [0.75, 0.32, 0.75], 0], [star, gold, [0, 0.4, 0.75], [0.2, 0.2, 0.08], 0],
  ] },
  slimeBall: { isFaceless: true, parts: [[ball, SLIME, [0, 0, 0], 1, 0], [ring, scarlet, [0, 0, 0], [0.98, 0.98, 1.6], 0, 0.5], [ring, white, [0, 0, 0], [0.98, 0.98, 1.6], 0.4, FACING]] },
  egg: { parts: [] },
  invisible: { parts: [[ball, SLIME, [0, 0, 0], [1, 1, 0.92], 0], ...DRIPS.map(([x, y, size]) => [ball, SLIME, [x, y, 0.1], [size * 0.7, size, size * 0.7], 0])] },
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
  puppy: { parts: [[ball, SLIME, [0, 0, 0], [0.98, 0.95, 0.9], 0], [ball, cream, [0, -0.32, 0.5], [0.5, 0.36, 0.36], 0]] },
  penguin: { up: 0.05, parts: [
    [ball, SLIME, [0, 0, 0], [0.95, 1.1, 0.86], 0], [ball, paper, [0, -0.2, 0.24], [0.76, 0.82, 0.68], 0], ...pair((side) => [ball, paper, [side * 0.36, 0.4, 0.4], [0.42, 0.42, 0.42], 0]),
    ...pair((side) => [ball, orange, [side * 0.38, -1.05, 0.3], [0.32, 0.12, 0.42], 0]),
  ] },
  hedgehog: { parts: [[ball, SLIME, [0, -0.05, 0.1], [0.88, 0.86, 0.86], 0]] },
  parrot: { up: 0.12, parts: [[ball, SLIME, [0, 0, 0], [0.88, 1.08, 0.85], 0], [ball, gold, [0, -0.6, 0.4], [0.5, 0.42, 0.45], 0]] },
  sloth: { parts: [[ball, SLIME, [0, 0, 0], [0.98, 0.92, 0.88], 0], [ball, fur, [0, 0.12, 0.3], [0.82, 0.62, 0.62], 0]] },
  flea: { parts: [[ball, SLIME, [0, 0, 0], [0.8, 0.92, 0.85], 0], ...[-0.35, -0.62].map((y) => [ring, scarlet, [0, y, 0], [Math.sqrt(1 - y * y) * 0.79, Math.sqrt(1 - y * y) * 0.83, 0.8], 0, FACING])] },
  cloud: { up: -0.12, out: 0.02, parts: [
    [ball, SLIME, [0, -0.1, 0], [0.85, 0.7, 0.75], 0],
    ...[[-0.72, -0.2, 0.46], [0.72, -0.2, 0.46], [-0.42, 0.42, 0.52], [0.38, 0.5, 0.56], [0, 0.62, 0.45], [-0.3, -0.5, 0.42], [0.35, -0.5, 0.42]].map(([x, y, size]) => [ball, SLIME, [x, y, -0.05], size, 0]),
  ] },
  croquette: { up: -0.2, parts: [
    [barrel, SLIME, [0, 0, 0], [0.88, 0.9, 0.88], FACING], ...pair((side) => [ball, SLIME, [side * 0.45, 0, 0], [0.72, 0.88, 0.88], 0]),
    ...Array.from({ length: 26 }, (_, index) => {
      const angle = index * 2.4;
      return [ball, index % 2 ? crumb : brown, [-0.95 + index * 0.076, Math.sin(angle) * 0.82, Math.cos(angle) * 0.82], [0.1, 0.07, 0.1], angle];
    }),
  ] },
  avocado: { up: 0.02, out: -0.18, parts: [
    [ball, green, [0, -0.3, -0.12], [1.02, 0.86, 0.72], 0], [ball, green, [0, 0.5, -0.12], [0.72, 0.82, 0.58], 0],
    [ball, flesh, [0, -0.3, 0.05], [0.9, 0.75, 0.66], 0], [ball, flesh, [0, 0.45, 0.05], [0.62, 0.74, 0.55], 0], [ball, brown, [0, -0.72, 0.55], [0.34, 0.32, 0.3], 0],
  ] },
  stone: { parts: [[ball, SLIME, [0, 0, 0], [0.95, 1, 0.9], 0], [ball, waffle, [-0.4, 0.75, 0.3], [0.25, 0.1, 0.15], 0.5]] },
  pencil: { up: -0.1, out: -0.12, parts: [
    [barrel, SLIME, [0, -0.15, 0], [0.72, 1.3, 0.72], 0], [horn, crumb, [0, 0.93, 0], [3.6, 1.15, 3.6], 0], [horn, pink, [0, 1.2, 0], [1.35, 0.48, 1.35], 0],
    [ring, white, [0, -0.82, 0], [0.7, 0.7, 1.8], 0, FACING], [barrel, icing, [0, -1.02, 0], [0.7, 0.32, 0.7], 0],
  ] },
  frog: { up: 0.12, parts: [
    [ball, SLIME, [0, -0.15, 0], [1.05, 0.82, 0.9], 0], ...pair((side) => [ball, SLIME, [side * 0.4, 0.52, 0.45], [0.45, 0.45, 0.42], 0]), [ball, lime, [0, -0.5, 0.42], [0.68, 0.42, 0.52], 0],
    ...pair((side) => [ball, SLIME, [side * 0.85, -0.75, 0.1], [0.34, 0.24, 0.5], side * 0.3]),
  ] },
  kangaroo: { up: 0.15, parts: [[ball, SLIME, [0, 0.2, 0], [0.82, 0.8, 0.8], 0], [ball, SLIME, [0, -0.45, -0.02], [0.95, 0.72, 0.85], 0]] },
  joey: { parts: [[ball, SLIME, [0, 0, 0], [0.95, 0.95, 0.9], 0]] },
  puffer: { parts: [[ball, SLIME, [0, 0, 0], [1, 0.95, 0.92], 0], [ball, paper, [0, -0.32, 0.12], [0.86, 0.68, 0.72], 0]] },
  bat: { parts: [[ball, SLIME, [0, 0, 0], [0.88, 0.88, 0.86], 0]] },
  friedEgg: { out: -0.2, up: -0.08, parts: [
    [ball, paper, [0, 0, -0.15], [1.05, 0.95, 0.22], 0], ...[[-0.75, 0.45, 0.45], [0.7, 0.55, 0.42], [0.8, -0.45, 0.42], [-0.65, -0.6, 0.45], [0.1, 0.85, 0.4]].map(([x, y, size]) => [ball, paper, [x, y, -0.15], [size, size, 0.2], 0]),
    [ball, SLIME, [0, 0, 0], [0.72, 0.7, 0.62], 0],
  ] },
  peas: { up: -0.02, out: -0.12, parts: [
    [ball, green, [0, -0.12, -0.18], [1.2, 0.72, 0.62], 0], ...[-0.82, 0.82].map((x) => [ball, SLIME, [x, 0.05, 0.05], 0.36, 0]), [ball, SLIME, [0, 0.05, 0.05], [0.74, 0.72, 0.68], 0], [horn, green, [1.12, 0.12, -0.2], [0.5, 0.6, 0.5], -0.9],
  ] },
  pea: { parts: [[ball, SLIME, [0, 0, 0], [0.98, 0.96, 0.92], 0]] },
  gum: { parts: [[ball, SLIME, [0, 0, 0], [1, 0.88, 0.82], 0], ...[[-0.6, -0.62, 0.36], [0, -0.75, 0.38], [0.6, -0.6, 0.36], [-0.55, 0.55, 0.4], [0.55, 0.55, 0.4]].map(([x, y, size]) => [ball, SLIME, [x, y, 0], size, 0])] },
  chilli: { up: 0.12, parts: [
    [ball, SLIME, [0, 0.25, 0], [0.85, 0.72, 0.78], 0], [ball, SLIME, [-0.05, -0.3, 0], [0.62, 0.62, 0.58], 0.2], [ball, SLIME, [-0.25, -0.8, 0], [0.36, 0.45, 0.34], -0.5], [horn, SLIME, [-0.6, -1.12, 0], [1.05, 0.7, 1.05], 2.2],
  ] },
  alarmClock: { out: 0.02, up: -0.05, parts: [[barrel, SLIME, [0, 0, 0], [1, 0.9, 1], 0, FACING], [barrel, paper, [0, 0, 0.32], [0.88, 0.32, 0.88], 0, FACING], [ball, paper, [0, 0, 0.4], [0.86, 0.86, 0.35], 0]] },
  trafficLight: { up: -0.35, out: 0.02, parts: [[box, SLIME, [0, 0, 0], [1.6, 2.2, 1.2], 0], [barrel, cloth, [0, -1.25, 0], [0.16, 0.4, 0.16], 0]] },
  toiletPaper: { up: -0.08, parts: [[barrel, SLIME, [0, -0.05, 0], [0.92, 1.6, 0.88], 0], ...[0.76, -0.86].map((y) => [ring, steel, [0, y, 0], [0.9, 0.86, 0.5], 0, FACING]), [barrel, brown, [0, 0.76, 0], [0.32, 0.04, 0.3], 0], [box, paper, [0.86, -0.55, 0.25], [0.05, 1.2, 0.8], 0.12]] },
  bulb: { parts: [[ball, SLIME, [0, 0.12, 0], [0.98, 0.98, 0.9], 0], [barrel, steel, [0, -0.98, 0], [0.42, 0.42, 0.42], 0], ...[-0.88, -1.05].map((y) => [ring, steel, [0, y, 0], [0.43, 0.43, 1], 0, FACING])] },
  remote: { up: -0.02, out: -0.1, parts: [
    [box, SLIME, [0, 0, 0], [1.5, 2.3, 0.95], 0], ...[-0.4, 0, 0.4].map((x) => [ball, white, [x, -0.82, 0.48], [0.12, 0.12, 0.06], 0]), ...[-0.4, 0, 0.4].map((x) => [ball, turquoise, [x, -1.03, 0.48], [0.1, 0.07, 0.06], 0]),
  ] },
  genie: { up: 0.1, parts: [
    [ball, SLIME, [0, 0.15, 0], [0.92, 0.85, 0.82], 0], [ball, SLIME, [0.08, -0.62, 0], [0.5, 0.4, 0.45], 0.3], [ball, SLIME, [-0.05, -0.95, 0], [0.25, 0.28, 0.25], 0], [ball, gold, [0, -1.25, 0], [0.7, 0.24, 0.45], 0], [horn, gold, [0.78, -1.15, 0], [0.7, 0.7, 0.7], -1.1],
  ] },
  yeti: { parts: [
    [ball, SLIME, [0, 0, -0.08], [1.05, 1.05, 0.88], 0], [ball, icy, [0, 0.08, 0.3], [0.8, 0.74, 0.62], 0],
    ...[[-0.9, -0.55], [-0.45, -0.95], [0, -1.05], [0.45, -0.95], [0.9, -0.55], [-1.0, 0.2], [1.0, 0.2]].map(([x, y]) => [horn, SLIME, [x, y, 0], [1.6, 0.7, 1.6], Math.atan2(-x, y)]),
  ] },
  cake: { up: -0.65, out: 0.38, parts: [
    [barrel, waffle, [0, -0.6, 0], [1.12, 1.05, 1.05], 0], [ring, cream, [0, -0.08, 0], [1.08, 1.02, 1.6], 0, FACING],
  ] },
  candle: { up: -0.3, out: -0.12, parts: [[barrel, SLIME, [0, -0.35, 0], [0.62, 1.4, 0.62], 0], [ring, white, [0, -0.85, 0], [0.62, 0.62, 1.4], 0.25, FACING], [ring, white, [0, 0.25, 0], [0.62, 0.62, 1.2], 0.25, FACING]] },
};

/** Spread evenly over a ball, those that point where `isWanted`. */
function quills(count, isWanted) {
  return Array.from({ length: count }, (_, index) => {
    const y = 1 - ((index + 0.5) * 2) / count;
    const around = Math.sqrt(1 - y * y);
    return new Vector3(Math.sin(index * 2.4) * around, y, Math.cos(index * 2.4) * around);
  }).filter(isWanted).map((way) => {
    const { x, z } = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(UP, way), 'XYZ');
    return [spike, darkFur, way.clone().multiplyScalar(0.95).toArray(), [0.75, 0.85, 0.75], z, x];
  });
}

const PUFFER_THORNS = quills(40, ({ y, z }) => !(z > 0.5 && y > -0.5)).map(([geometry, , ...place]) => [geometry, orange, ...place]);

/** From the lowest to the highest: the cake loses the highest one first. */
const CAKE_TIERS = [
  [[ball, scarlet, [-0.75, -0.7, 0.8], 0.1, 0], [ball, scarlet, [0.75, -0.7, 0.8], 0.1, 0]],
  [[barrel, icing, [0, 0.22, 0], [0.82, 0.6, 0.8], 0], [ring, cream, [0, 0.52, 0], [0.8, 0.78, 1.4], 0, FACING]],
  [[barrel, turquoise, [0, 0.78, 0], [0.5, 0.52, 0.5], 0], [ring, cream, [0, 1.04, 0], [0.48, 0.48, 1.2], 0, FACING], [ball, scarlet, [0, 1.22, 0], 0.17, 0]],
];

/** What covers those that close: a shell or a cape. */
const COVERS = {
  bat: [[ball, membrane, [0, 0, 0], [0.98, 0.95, 0.72], 0], ...[-0.5, 0, 0.5].map((x) => [ball, cloth, [x, -0.05, 0.08], [0.03, 0.85 - Math.abs(x) * 0.4, 0.68 - Math.abs(x) * 0.2], x * -0.3])],
  hedgehog: [[ball, darkFur, [0, 0, 0], [0.92, 0.92, 0.92], 0], ...quills(46, () => true)],
  turtle: [[ball, brown, [0, 0, 0], [1.08, 1.05, 0.8], 0]],
  vampire: [[ball, cloth, [0, 0, 0], [1.08, 1.05, 0.8], 0]],
  chest: [
    [box, SLIME, [0, -0.2, 0], [1.9, 1.5, 1.4], 0], [slice, SLIME, [0, 0.5, 0], [0.95, 1.4, 0.4], 0, 0], [box, SLIME, [0, 0.6, 0], [1.9, 0.35, 1.4], 0],
    ...pair((side) => [box, gold, [side * 0.78, -0.05, 0], [0.18, 1.7, 1.46], 0]), [box, gold, [0, -0.35, 0.7], [0.4, 0.45, 0.14], 0], [ball, black, [0, -0.33, 0.78], [0.08, 0.12, 0.04], 0],
  ],
};

/** What each rare look or boss has on its head or body: `[geometry, material, position, scale, tilt]`. */
const COSTUMES = {
  waiter: [
    ...[-0.95, -0.55, 0.55].flatMap((x) => [[ball, SLIME, [x * 0.85, -0.8, 0.25], [0.2, 0.42, 0.2], x * 0.5], [ball, SLIME, [x * 1.08, -1.12, 0.38], [0.2, 0.16, 0.2], 0]]),
    ...pair((side) => [horn, black, [side * 0.2, -0.78, 0.72], [0.8, 0.45, 0.5], side * FACING]),
  ],
  kangaroo: [
    ...pair((side) => [ball, SLIME, [side * 0.42, 1.2, -0.05], [0.2, 0.5, 0.14], side * -0.2]), ...pair((side) => [ball, icing, [side * 0.42, 1.2, 0.05], [0.1, 0.34, 0.1], side * -0.2]), [ball, black, [0, 0.17, 0.92], [0.13, 0.1, 0.09], 0],
    [ball, brown, [0, -0.92, 0.5], [0.6, 0.34, 0.42], 0], [ball, waffle, [0, -0.62, 0.74], [0.25, 0.23, 0.2], 0], ...pair((side) => [ball, waffle, [side * 0.18, -0.4, 0.72], [0.07, 0.17, 0.06], side * -0.2]),
    ...pair((side) => [ball, black, [side * 0.09, -0.58, 0.93], 0.035, 0]), [ball, SLIME, [0.85, -0.85, -0.55], [0.5, 0.17, 0.2], 0.35],
  ],
  joey: [...pair((side) => [ball, SLIME, [side * 0.42, 1.15, -0.05], [0.2, 0.45, 0.14], side * -0.2]), [ball, black, [0, 0.02, 0.98], [0.13, 0.1, 0.08], 0]],
  puffer: [...pair((side) => [ball, orange, [side * 1.05, 0, 0], [0.2, 0.32, 0.12], side * -0.5]), [horn, orange, [0, 1.05, -0.2], [1.4, 0.6, 0.5], 0]],
  bat: [
    ...pair((side) => [horn, SLIME, [side * 0.5, 0.95, 0], [1.4, 1.1, 0.8], side * -0.3]), ...pair((side) => [horn, membrane, [side * 0.92, 0.12, -0.25], [2.0, 1.0, 0.35], side * -1.25]),
    ...pair((side) => [spike, white, [side * 0.18, -0.34, 0.86], [0.45, 0.4, 0.4], Math.PI]),
  ],
  chilli: [[ball, green, [0, 0.88, 0], [0.62, 0.2, 0.58], 0], [barrel, green, [0.08, 1.18, 0], [0.1, 0.5, 0.1], -0.3]],
  alarmClock: [
    ...pair((side) => [ball, gold, [side * 0.55, 0.98, 0], [0.4, 0.3, 0.36], side * -0.6]), [barrel, steel, [0, 1.12, 0], [0.06, 0.35, 0.06], 0], [ball, steel, [0, 1.32, 0], 0.12, 0], ...pair((side) => [barrel, SLIME, [side * 0.6, -1.0, 0], [0.13, 0.4, 0.13], side * 0.5]),
  ],
  genie: [[ball, purple, [0, 0.82, 0], [0.88, 0.34, 0.78], 0], [ball, purple, [0, 1.1, 0], [0.55, 0.28, 0.5], 0], [ball, scarlet, [0, 0.92, 0.76], [0.15, 0.17, 0.08], 0], [horn, gold, [0, 1.42, 0.2], [0.5, 0.7, 0.4], 0], ...pair((side) => [ball, SLIME, [side * 0.95, -0.1, 0.15], [0.2, 0.38, 0.22], side * 0.6])],
  detective: [
    [ball, brown, [0, 0.8, 0], [1.05, 0.13, 0.95], 0], [barrel, brown, [0, 1.05, 0], [0.62, 0.5, 0.58], 0], [barrel, cloth, [0, 0.92, 0], [0.64, 0.16, 0.6], 0],
    [ring, gold, [0.42, 0.42, 1.12], [0.44, 0.44, 0.9], 0], [ball, glass, [0.42, 0.42, 1.12], [0.42, 0.42, 0.08], 0], [barrel, brown, [0.85, -0.15, 1.05], [0.07, 0.6, 0.07], 0.65],
  ],
  yeti: [...pair((side) => [horn, crumb, [side * 0.75, 0.95, 0], [0.8, 0.8, 0.8], side * -0.5]), ...pair((side) => [spike, white, [side * 0.18, -0.36, 0.92], [0.5, 0.45, 0.4], 0]), ...[-0.25, 0, 0.25].map((x) => [spike, white, [x, 1.15, 0.1], [1.2, 0.9, 1.2], -x])],
  toothFairy: [
    ...CROWN, ...pair((side) => [ball, glass, [side * 0.88, 0.4, -0.4], [0.3, 0.6, 0.08], side * -0.6]), ...pair((side) => [ball, glass, [side * 0.85, -0.35, -0.4], [0.22, 0.42, 0.08], side * -2.2]),
    [barrel, white, [1.0, -0.25, 0.4], [0.035, 0.8, 0.035], -0.3], [ball, white, [1.12, 0.25, 0.4], [0.18, 0.17, 0.12], 0], ...pair((side) => [ball, white, [1.12 + side * 0.09, 0.08, 0.4], [0.07, 0.15, 0.08], 0]),
  ],
  puppy: [
    ...pair((side) => [ball, brown, [side * 0.88, 0.35, 0.05], [0.24, 0.55, 0.34], side * 0.25]), [ball, black, [0, -0.02, 0.98], [0.14, 0.1, 0.08], 0], [ball, SLIME, [0.55, -0.35, -0.85], [0.14, 0.45, 0.14], -0.5],
  ],
  penguin: [[horn, orange, [0, 0.1, 0.98], [1.1, 0.6, 0.8], 0, FACING], ...pair((side) => [ball, SLIME, [side * 0.98, -0.15, 0], [0.16, 0.55, 0.34], side * 0.35])],
  hedgehog: [[ball, black, [0, 0.02, 1.0], [0.13, 0.11, 0.1], 0], ...quills(58, ({ y, z }) => z < 0.25 && y > -0.75)],
  parrot: [
    [horn, gold, [0, 0.2, 0.98], [1.3, 0.75, 1.1], 0, FACING + 0.45], ...pair((side) => [ball, green, [side * 0.86, -0.15, -0.05], [0.22, 0.62, 0.42], side * 0.25]), ...pair((side) => [ball, blue, [side * 0.95, -0.55, -0.1], [0.16, 0.34, 0.3], side * 0.25]),
    ...[-0.2, 0, 0.2].map((x) => [spike, gold, [x, 1.2 - Math.abs(x) * 0.5, -0.1], [0.8, 1.1, 0.8], -x * 2]), ...[-0.2, 0.2].map((x) => [ball, blue, [x, -1.05, -0.5], [0.16, 0.45, 0.1], x]),
  ],
  sloth: [
    ...pair((side) => [ball, darkFur, [side * 0.46, 0.33, 0.62], [0.42, 0.26, 0.3], side * -0.5]), [ball, black, [0, 0.06, 0.94], [0.14, 0.09, 0.08], 0],
    ...pair((side) => [ball, SLIME, [side * 0.98, 0.2, 0], [0.22, 0.6, 0.24], side * -0.25]), ...pair((side) => [-0.1, 0, 0.1].map((x) => [spike, cream, [side * 1.1 + x, 0.88, 0], [0.25, 0.5, 0.25], 0])).flat(),
  ],
  flea: [
    ...pair((side) => [ball, SLIME, [side * 0.95, -0.15, -0.1], [0.09, 0.5, 0.09], side * -0.6]), ...pair((side) => [ball, SLIME, [side * 1.1, -0.65, -0.1], [0.08, 0.55, 0.08], side * 0.2]),
    ...pair((side) => [ball, SLIME, [side * 0.75, -0.75, 0.25], [0.07, 0.3, 0.07], side * 0.5]), ...pair((side) => [spike, SLIME, [side * 0.25, 1.1, 0.1], [0.3, 1.0, 0.3], side * -0.35]),
  ],
  avocado: [],
  onion: [
    ...pair((side) => [ring, icing, [side * 0.02, 0.02, 0], [side < 0 ? 0.98 : 0.6, 0.95, 0.7], 0]), ...pair((side) => [spike, green, [side * 0.14, 1.5, 0], [0.7, 1.1, 0.7], side * -0.35]),
    ...pair((side) => [ball, blue, [side * 0.55, 0.0, 0.88], [0.08, 0.14, 0.06], 0]),
  ],
  snail: pair((side) => [spike, SLIME, [side * 0.3, 0.42, 0.55], [0.5, 1.0, 0.5], side * -0.3]),
  chest: [[box, SLIME, [0, 0.62, -0.62], [1.9, 1.1, 0.35], 0, -0.25], ...pair((side) => [box, gold, [side * 0.78, 0.62, -0.6], [0.18, 1.12, 0.4], 0, -0.25])],
  magnet: [[-1.2, -0.95, 0.5], [1.2, -0.95, -0.5], [-1.15, -1.2, 0.9], [1.15, -1.2, -0.9]].map(([x, y, tilt]) => [spike, turquoise, [x, y, 0], [0.4, 0.6, 0.4], tilt]),
  firefly: [
    ...pair((side) => [ball, glass, [side * 0.76, 0.7, -0.35], [0.34, 0.6, 0.1], side * -0.8]), ...pair((side) => [spike, black, [side * 0.25, 1.1, 0], [0.3, 0.9, 0.3], side * -0.3]),
    [ball, cloth, [0, 0.5, -0.2], [0.98, 0.62, 0.85], 0], [ball, sparkle, [0, -0.72, 0.25], [0.55, 0.4, 0.5], 0],
  ],
  duck: [
    [ball, orange, [0, 0.02, 1.0], [0.42, 0.13, 0.36], 0], [ball, orange, [0, -0.1, 0.95], [0.34, 0.09, 0.28], 0], ...pair((side) => [ball, SLIME, [side * 1.0, -0.2, -0.05], [0.2, 0.42, 0.5], side * 0.5]),
    ...[-0.18, 0.05, 0.25].map((x, index) => [spike, SLIME, [x, 1.08, 0], [0.8, 0.8 + index * 0.1, 0.8], -x * 2]),
  ],
  granny: [
    [ball, white, [0, 0.72, -0.12], [0.9, 0.42, 0.8], 0], [ball, white, [0, 1.22, -0.1], [0.4, 0.34, 0.4], 0], ...pair((side) => [ball, white, [side * 0.8, 0.5, 0], [0.28, 0.3, 0.4], 0]),
    ...pair((side) => [ring, gold, [side * 0.38, 0.4, 1.0], [0.36, 0.36, 0.5], 0]), [ball, gold, [0, 0.42, 1.06], [0.1, 0.03, 0.03], 0], ...pair((side) => [ball, icing, [side * 0.62, -0.08, 0.72], [0.18, 0.14, 0.08], 0]),
    ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) => [ball, white, [x, -0.68 - (0.25 - x * x) * 0.5, 0.62], 0.1, 0]),
  ],
  cactus: [
    [ball, pink, [0, 1.2, 0.1], [0.3, 0.2, 0.3], 0], ...pair((side) => [ball, pink, [side * 0.22, 1.18, 0.1], [0.2, 0.15, 0.2], side * 0.4]), [ball, gold, [0, 1.3, 0.2], 0.1, 0],
    ...pair((side) => [box, black, [side * 0.38, 0.92, 0.68], [0.42, 0.08, 0.08], side * -0.35]),
    ...[[-0.7, 0.5], [0.7, 0.55], [-0.62, -0.4], [0.62, -0.35], [1.12, 0.5], [-1.12, 0.5]].map(([x, y]) => [spike, white, [x, y, 0.25], [0.25, 0.45, 0.25], x > 0 ? -1.2 : 1.2]),
  ],
  horse: [
    [ball, cream, [0, -0.32, 0.72], [0.6, 0.42, 0.42], 0], ...pair((side) => [ball, black, [side * 0.2, -0.12, 1.1], [0.06, 0.08, 0.04], 0]),
    ...pair((side) => [horn, SLIME, [side * 0.45, 1.05, 0], [0.8, 0.75, 0.6], side * -0.25]), [horn, brown, [0, 1.0, 0.35], [1.1, 0.7, 0.8], Math.PI + 0.3],
    ...[[0, 1.1], [0.45, 0.92], [0.78, 0.6], [0.95, 0.2], [1.0, -0.2]].map(([x, y]) => [ball, brown, [x, y, -0.3], [0.3, 0.32, 0.32], 0]), ...[-0.55, 0.55].map((x) => [barrel, black, [x, -1.0, 0.15], [0.2, 0.2, 0.2], 0]),
  ],
  sheep: [
    [ball, fleece, [0, 0.95, 0.1], [0.5, 0.3, 0.4], 0], ...pair((side) => [ball, SLIME, [side * 0.92, 0.25, 0.25], [0.28, 0.16, 0.14], side * -0.5]), ...pair((side) => [ball, icing, [side * 0.62, -0.02, 0.8], [0.15, 0.11, 0.06], 0]),
    ...pair((side) => [barrel, cloth, [side * 0.45, -1.05, 0.1], [0.16, 0.3, 0.16], 0]),
  ],
  worm: [
    ...pair((side) => [spike, green, [side * 0.35, 1.1, 0], [0.6, 1.2, 0.6], side * -0.35]), ...pair((side) => [ball, scarlet, [side * 0.46, 1.4, 0], 0.15, 0]),
    ...pair((side) => [ball, orange, [side * 0.7, -0.08, 0.66], [0.16, 0.14, 0.08], 0]),
  ],
  matryoshka: [
    ...pair((side) => [ball, scarlet, [side * 0.55, 0.12, 0.68], [0.12, 0.09, 0.06], 0]), [ball, brown, [0, 0.95, 0.42], [0.42, 0.14, 0.26], 0],
    ...[0, 1, 2, 3, 4].map((petal) => [ball, white, [Math.cos(petal * 1.257) * 0.23, -0.55 + Math.sin(petal * 1.257) * 0.23, 0.86], [0.15, 0.15, 0.06], 0]), [ball, gold, [0, -0.55, 0.9], [0.13, 0.13, 0.08], 0],
  ],
  hatter: [
    [barrel, cloth, [0, 1.15, 0], [0.55, 0.8, 0.55], 0.12], [barrel, cloth, [0.03, 0.78, 0], [0.88, 0.08, 0.8], 0.12], [barrel, scarlet, [0.01, 0.9, 0], [0.57, 0.18, 0.57], 0.12],
    ...pair((side) => [horn, black, [side * 0.28, 0.0, 1.0], [0.5, 0.75, 0.4], side * 1.75]), ...pair((side) => [horn, scarlet, [side * 0.26, -0.78, 0.72], [0.9, 0.6, 0.6], side * FACING]), [ball, gold, [0, -0.78, 0.8], 0.11, 0],
  ],
  ballKing: [
    ...CROWN, [ring, white, [0, 0.62, 0], [0.82, 0.76, 2], 0, FACING], ...pair((side) => [ball, SLIME, [side * 0.95, -0.25, 0.35], [0.28, 0.26, 0.28], 0]), [star, white, [0, -0.6, 0.78], [0.18, 0.18, 0.06], 0],
  ],
  invisible: [
    [ball, purple, [0, 0.95, -0.1], [0.5, 0.4, 0.5], 0], [ball, purple, [0, 1.3, -0.1], 0.24, 0], ...[-0.55, -0.28, 0, 0.28, 0.55].map((x) => [ball, gold, [x, -0.62 - (0.3 - x * x) * 0.5, 0.7], 0.1, 0]),
    ...pair((side) => [star, gold, [side * 1.0, -0.05, 0.2], [0.13, 0.2, 0.1], 0]),
  ],
  twoFaces: [
    [horn, gold, [-0.45, 1.1, 0], [1, 1.1, 1], 0.4], [horn, gold, [0.45, 1.1, 0], [1, 1.1, 1], -0.4], [ring, white, [0, 0, -0.3], [1.06, 1.02, 1.6], 0], [star, gold, [0, 0.95, 0.4], [0.22, 0.22, 0.08], 0],
  ],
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
/** What each egg may have inside. */
const BABY_COSTUMES = { dragon: 'dragon', dinosaur: 'dinosaur', chick: 'duck' };
const SHELL = [
  [ball, eggshell, [0, 0, 0], [0.95, 1.18, 0.92], 0],
  ...[[-0.6, 0.55, pink], [0.62, 0.6, turquoise], [-0.72, -0.4, turquoise], [0.68, -0.5, pink], [0, -0.85, gold], [0.05, 0.95, gold]].map(([x, y, material]) => [ball, material, [x, y, 0.5], [0.17, 0.2, 0.16], 0]),
];
/** It gets one more crack each time that it loses a part of its shell. */
const CRACKS = [[0, 0.78, 0.4], [-0.45, 0.1, -0.5], [0.5, 0.05, 0.6], [-0.1, -0.45, 0.2], [0.4, -0.55, -0.4]].map(([x, y, tilt]) =>
  [-1, 0, 1].map((step) => [box, black, [x + step * 0.13, y + (step % 2 ? 0.05 : -0.05), 0.95 - Math.abs(x) * 0.25 - Math.abs(y) * 0.2], [0.2, 0.05, 0.08], tilt + (step % 2 ? 0.7 : -0.7)]));
const WOOL = [
  [0, 0.75, -0.25, 0.62], [-0.62, 0.62, -0.2, 0.5], [0.62, 0.62, -0.2, 0.5], [-0.82, 0.1, -0.2, 0.42], [0.82, 0.1, -0.2, 0.42], [-0.8, -0.5, 0, 0.42], [0.8, -0.5, 0, 0.42],
  [-0.35, -0.82, 0.2, 0.42], [0.35, -0.82, 0.2, 0.42], [0, -0.55, -0.6, 0.6], [0, 0.98, 0.25, 0.38], [-0.38, 0.95, 0.15, 0.34], [0.38, 0.95, 0.15, 0.34],
].map(([x, y, z, size]) => [ball, fleece, [x, y, z], size, 0]);
/** Where the paint sticks to somebody who is not seen, spread over the front. */
const STAINS = Array.from({ length: 16 }, (_, index) => {
  const [x, y] = [Math.sin(index * 2.4) * Math.sqrt((index + 1) / 18), Math.cos(index * 2.4) * Math.sqrt((index + 1) / 18)];
  return [ball, sparkle, [x * 0.95, y * 0.95, Math.sqrt(Math.max(0, 1 - x * x - y * y)) * 0.92], [0.26, 0.24, 0.1], index];
});
const stainPaints = new Map();
const stainPaint = (color) => {
  if (!stainPaints.has(color)) stainPaints.set(color, plain(color));
  return stainPaints.get(color);
};
const SEEN_FROM = 0.35;
const TRAY = [
  [ball, SLIME, [1.0, 0.0, 0.2], [0.18, 0.5, 0.18], -0.15], [barrel, steel, [1.0, 0.5, 0.25], [0.32, 0.05, 0.42], 0], [barrel, turquoise, [0.9, 0.68, 0.25], [0.09, 0.3, 0.09], 0], [barrel, icing, [1.12, 0.66, 0.3], [0.09, 0.26, 0.09], 0],
];
const LONG_TONGUE = [[ball, pink, [0.25, -0.05, 1.15], [0.16, 0.14, 0.55], 0], [ball, pink, [0.38, 0.05, 1.65], 0.24, 0]];
const RAIN = [-0.6, -0.3, 0, 0.3, 0.6].map((x) => [ball, rain, [x, -1, 0.1], [0.05, 0.13, 0.05], 0]);
/** What the puppy brings back. */
const FOUND_BALL = [[ball, pink, [0, -0.42, 1.08], 0.26, 0], [ring, white, [0, -0.42, 1.08], [0.26, 0.26, 0.4], 0.4, FACING]];
/** The green smell of a sock. */
const SMELL = [-0.5, 0, 0.5].map((x) => [ball, smell, [x, 1.4, 0], [0.09, 0.26, 0.09], 0]);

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
  #cover = [];
  #face = [];
  #isFaceless;
  #shell = [];
  #cracks = [];
  #babies = {};
  #wool = [];
  #stains = [];
  #costume = [];
  #smell = [];
  #rain = [];
  #found = [];
  #tray = [];
  #longTongue = [];
  #lamps = {};
  #thorns = [];
  #egg;
  #flame;
  #fin;
  #bandages = [];
  #tiers = [];
  #sparkles = [];
  #hurtAt = -Infinity;

  constructor({ type, look, part, edition, color, isSinging }) {
    this.#type = type;
    this.#look = look;
    const ordinarySlime = slimeFor({ type, look, color });
    this.#slime = edition === 'shiny' ? shinySlime(ordinarySlime) : ordinarySlime;
    this.node.add(this.#body);
    const { up = 0, out = 0, parts, isFaceless } = BODIES[part ?? look ?? type] ?? {};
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
    this.#isFaceless = isFaceless;
    const costume = this.#dress(COSTUMES[part ?? look ?? type] ?? []);
    this.#costume = costume;
    if (type === 'sheep') this.#wool = this.#dress(WOOL);
    if (type === 'invisible') this.#stains = this.#dress(STAINS);
    if (look === 'sock') this.#smell = this.#dress(SMELL);
    if (look === 'waiter') this.#tray = this.#dress(TRAY);
    if (look === 'frog') this.#longTongue = this.#dress(LONG_TONGUE);
    if (look === 'puffer') this.#thorns = this.#dress(PUFFER_THORNS);
    if (look === 'trafficLight') for (const [lamp, x] of [['red', -0.42], ['green', 0.42]]) this.#lamps[lamp] = this.#add(ball, LAMPS.off[lamp], [x, 0.78, 0.6], [0.26, 0.26, 0.12]);
    if (look === 'cloud') this.#rain = this.#dress(RAIN);
    if (look === 'puppy') this.#found = this.#dress(FOUND_BALL);
    if (type === 'egg') {
      this.#shell = this.#dress(SHELL);
      this.#cracks = CRACKS.map((crack) => this.#dress(crack));
      const body = [[ball, SLIME, [0, 0, 0], [1, 0.95, 0.9], 0]];
      for (const [baby, costumeName] of Object.entries(BABY_COSTUMES)) this.#babies[baby] = this.#dress([...body, ...COSTUMES[costumeName]]);
    }
    if (look === 'shark') [this.#fin] = costume;
    if (look === 'mummy') this.#bandages = this.#dress(BANDAGES);
    if (look === 'phoenix') this.#egg = this.#add(ball, gold, [0, -0.2, 0], [0.62, 0.8, 0.62]);
    if (COVERS[look]) this.#cover = this.#dress(COVERS[look]);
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
    // A cactus is always serious.
    if (look === 'cactus') this.#mouth.rotation.z = 0;
    this.#tongue = this.#add(ball, tongueRed, [0, -0.5 + up, 0.92 + out], [0.17, 0.3, 0.08]);
    this.#face = [...this.#eyes, ...this.#cheeks, this.#mouth, this.#tongue];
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
  #partsLeft({ isHidden, isClosed, isDown, isInside }) {
    if (isInside || (isHidden && this.#look === 'firefly')) return [];
    if (isHidden) return this.#fin ? [this.#fin] : this.#eyes;
    if (isClosed && this.#cover.length) return this.#look === 'chest' ? this.#cover : [...this.#cover, ...this.#eyes];
    return isDown && this.#egg ? [this.#egg] : undefined;
  }

  #showParts({ life = 1, slices = 3, isMouthOpen, wool = 1, baby, visibility = 1, stains = [], stride = 0, ...monster }) {
    const left = this.#partsLeft(monster);
    for (const part of this.#body.children) part.visible = left ? left.includes(part) : !this.#cover.includes(part) && part !== this.#egg;
    if (left) return;
    this.#bandages.forEach((bandage, index) => { bandage.visible = index < Math.ceil(life * this.#bandages.length); });
    this.#tiers.forEach((tier, index) => tier.forEach((part) => { part.visible = index < slices; }));
    for (const part of this.#tray) part.visible = monster.hasTray !== false;
    for (const part of this.#longTongue) part.visible = Boolean(monster.isClosed);
    for (const part of this.#thorns) part.visible = Boolean(monster.isClosed);
    for (const [lamp, part] of Object.entries(this.#lamps)) part.material = LAMPS[(lamp === 'red') === Boolean(monster.isClosed) ? 'on' : 'off'][lamp];
    // It has the ball from the farthest place until it is back.
    for (const part of this.#found) part.visible = stride > 0.5;
    if (this.#maw) this.#maw.visible = Boolean(isMouthOpen);
    if (this.#flame) this.#flame.visible = !monster.isDown;
    this.#mouth.visible = !isMouthOpen;
    this.#tongue.visible = Boolean(monster.isFleeing || (monster.isDown && !this.#flame) || monster.dizzyMs);
    this.#wool.forEach((tuft, index) => { tuft.visible = index < Math.ceil(wool * this.#wool.length); });
    if (this.#type === 'egg') {
      for (const part of this.#shell) part.visible = !baby;
      // It hatches when it has lost more or less half its life.
      this.#cracks.forEach((crack, index) => crack.forEach((part) => { part.visible = !baby && index < (1 - life) * 9; }));
      for (const [name, parts] of Object.entries(this.#babies)) for (const part of parts) part.visible = name === baby;
    }
    if (this.#type === 'invisible') {
      const isSeen = visibility > SEEN_FROM;
      for (const part of [...this.#costume, ...this.#face]) part.visible &&= isSeen;
      this.#slime.transparent = true;
      this.#slime.opacity = visibility ** 1.5;
      this.#slime.depthWrite = isSeen;
      this.#stains.forEach((stain, index) => {
        stain.visible = index < stains.length;
        if (stain.visible) stain.material = stainPaint(stains[index]);
      });
    }
    if (this.#isFaceless) for (const part of this.#face) part.visible = false;
  }

  /**
   * Wobbles like jelly, opens its eyes wide when it is hurt, puffs its cheeks, and sticks out its tongue when it flees.
   * One that is down is a puddle until it trembles and comes back.
   */
  move(now, monster) {
    const { puff, isFleeing, color, life = 1, isFrozen = false, isShielded = false, isDown = false, downMs = 0, dizzyMs = 0, isAsleep = false, stride = 0 } = monster;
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
    if (this.#look === 'boomerang') this.#body.rotation.z += Math.sin(now / 400) * 0.8;
    this.#smell.forEach((puff, index) => {
      const rising = (now / 1400 + index / 3) % 1;
      puff.position.set((index - 1) * 0.45 + Math.sin(now / 250 + index) * 0.08, 1.2 + rising * 0.5, 0);
      puff.scale.set(0.09, 0.26 * Math.sin(rising * Math.PI), 0.09);
    });
    this.#rain.forEach((drop, index) => {
      const falling = (now / 700 + index * 0.37) % 1;
      drop.position.y = -0.75 - falling * 0.6;
      drop.scale.y = 0.13 * Math.sin(falling * Math.PI);
    });
    this.#tray.forEach((part, index) => { part.position.y = TRAY[index][2][1] + (monster.isTrayUp ? 0.35 : 0); });
    // The gum is stretched sideways, and a bat hangs from its feet.
    if (this.#look === 'gum') this.#body.scale.multiply(new Vector3(1 + stride * 0.55, 1 - stride * 0.3, 1 - stride * 0.2));
    if (this.#look === 'bat') this.#body.rotation.z += Math.PI;
    if (monster.ringsInMs < 3000 && monster.ringsInMs > -1000) this.#body.rotation.z += Math.sin(now / 22) * 0.14;
    // A penguin slides on its belly.
    this.#body.rotation.x = this.#look === 'penguin' ? Math.min(1, Math.sin(stride * Math.PI) * 2) * 0.7 : 0;
    if (this.#look === 'croquette') this.#body.rotation.z += stride * 7;
    // A bald sheep shivers.
    if (monster.wool === 0) this.#body.rotation.z += Math.sin(now / 35) * 0.05;
    // A doughnut rolls from side to side.
    if (this.#look === 'donut') this.#body.rotation.z += Math.sin(now / 600) * 1.6;
    this.#eyes.forEach((eye, index) => {
      eye.scale.setScalar(1 + fright * 0.5);
      if (isAsleep) eye.scale.y = 0.12;
      // The pupils go round and round, each one on its own.
      eye.rotation.set(...(dizzyMs || isPuddle ? [Math.sin(now / 130 + index * 2) * 0.6, Math.cos(now / 130 + index * 2) * 0.6, 0] : [0, 0, 0]));
    });
    const yawn = this.#look === 'sloth' ? Math.max(0, Math.sin(now / 1100) * 3 - 2) : 0;
    if (this.#look === 'sloth') for (const eye of this.#eyes) eye.scale.y *= 0.55 - yawn * 0.4;
    for (const cheek of this.#cheeks) cheek.scale.setScalar(0.01 + puff * 0.5);
    this.#mouth.scale.set((1 - fright * 0.4) * (1 - puff * 0.7), 1 + fright * 0.6 + yawn * 1.6, 1);
  }
}
