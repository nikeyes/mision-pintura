import {
  ConeGeometry, DataTexture, Group, IcosahedronGeometry, LinearFilter, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  OctahedronGeometry, SphereGeometry, SRGBColorSpace, TorusGeometry,
} from 'three';
import { MONSTER_TYPES } from './monsters.js';
import { RAINBOW, RARE_LOOKS } from './species.js';

const HURT_MS = 450;
const ball = new SphereGeometry(1, 40, 30);
const smile = new TorusGeometry(0.3, 0.07, 12, 32, Math.PI);
const spike = new ConeGeometry(0.16, 0.5, 20);
const horn = new ConeGeometry(0.2, 0.75, 20);
const white = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, clearcoat: 1, emissive: 0x777777 });
const black = new MeshBasicMaterial({ color: 0x0a0620 });
const tongueRed = new MeshPhysicalMaterial({ color: 0xff3355, roughness: 0.3, emissive: 0x771122 });
const DRIPS = [[-0.6, -0.72, 0.3], [-0.15, -0.95, 0.38], [0.35, -0.85, 0.3], [0.72, -0.55, 0.22]];

const slimes = Object.fromEntries(Object.entries(MONSTER_TYPES).map(([type, { color }]) =>
  [type, new MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 0.15, clearcoat: 1 })]));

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
  unicorn: {},
  galaxy: { emissiveIntensity: 0.6 },
  dragon: {},
  pirate: {},
  ninja: { emissiveIntensity: 0.5 },
  astronaut: {},
  mermaid: {},
  dinosaur: {},
  rainbow: { color: 0xffffff, map: stripes, emissive: 0xffffff, emissiveMap: stripes },
};
const rareSlimes = Object.fromEntries(Object.entries(RARE_SURFACES).map(([look, surface]) => {
  const { color } = RARE_LOOKS[look];
  return [look, new MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.15, clearcoat: 1, ...surface })];
}));
const gold = new MeshPhysicalMaterial({ color: 0xffd84a, emissive: 0x996600, roughness: 0.2, metalness: 0.4 });
const red = new MeshBasicMaterial({ color: 0xff3355 });

const plain = (color, options) => new MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.3, roughness: 0.3, clearcoat: 1, ...options });
const orange = plain(0xff8a3c);
const pink = plain(0xff5fa8);
const turquoise = plain(0x2fe0c0);
const scarlet = plain(0xff3355);
const cloth = new MeshPhysicalMaterial({ color: 0x1d1836, emissive: 0x0c0a1a, roughness: 0.6 });
const glass = new MeshPhysicalMaterial({ color: 0xcdeeff, transparent: true, opacity: 0.22, roughness: 0.05, clearcoat: 1, depthWrite: false });
const frost = new MeshPhysicalMaterial({ color: 0x9fe8ff, emissive: 0x3a8fc0, transparent: true, opacity: 0.5, roughness: 0.1, clearcoat: 1, flatShading: true, depthWrite: false });
const sparkle = new MeshBasicMaterial({ color: 0xffffff });
const iceBlock = new IcosahedronGeometry(1.2, 1);
const ring = new TorusGeometry(1, 0.09, 12, 48);
const star = new OctahedronGeometry(1);
const pair = (part) => [-1, 1].map(part);
const mane = (materials) => materials.flatMap((material, index) => pair((side) =>
  [ball, material, [side * (0.35 + index * 0.2), 1.0 - index * 0.24 - index ** 2 * 0.03, -0.25], [0.26, 0.32, 0.26], 0]));
const EARS = pair((side) => [spike, white, [side * 0.5, 0.95, 0], 1.2, side * -0.4]);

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
  boss: [
    [ring, gold, [0, 0.92, 0], [0.5, 0.5, 1.6], 0, Math.PI / 2],
    ...[0, 1, 2, 3, 4, 5].map((index) => [spike, gold, [Math.sin(index * Math.PI / 3) * 0.5, 1.2, Math.cos(index * Math.PI / 3) * 0.5], [0.9, 1.1, 0.9], 0]),
  ],
  giantUnicorn: [[horn, slimes.golden, [0, 1.35, 0.2], [1.1, 1.8, 1.1], 0], ...EARS, ...mane([scarlet, orange, turquoise, plain(0xb06bff)])],
  octopus: [-0.95, -0.55, 0.55, 0.95].flatMap((x) => [
    [ball, slimes.octopus, [x * 0.85, -0.8, 0.25], [0.2, 0.42, 0.2], x * 0.5], [ball, slimes.octopus, [x * 1.08, -1.12, 0.38], [0.2, 0.16, 0.2], 0],
    [ball, pink, [x * 0.85, -0.85, 0.44], 0.07, 0],
  ]),
};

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
  #eyes = [];
  #cheeks = [];
  #mouth;
  #tongue;
  #ice;
  #sparkles = [];
  #hurtAt = -Infinity;

  constructor(type, look, edition) {
    const ordinarySlime = look ? rareSlimes[look] : slimes[type];
    const slime = edition === 'shiny' ? shinySlime(ordinarySlime) : ordinarySlime;
    this.node.add(this.#body);
    const add = (parent, geometry, material, position, scale = 1) => {
      const part = new Mesh(geometry, material);
      part.position.set(...position);
      part.scale.set(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
      parent.add(part);
      return part;
    };
    add(this.#body, ball, slime, [0, 0, 0], [1, 0.95, 0.9]);
    for (const [x, y, size] of DRIPS) add(this.#body, ball, slime, [x, y, 0.1], [size * 0.7, size, size * 0.7]);
    const eyeSize = type === 'scared' ? 1.3 : 1;
    for (const side of [-1, 1]) {
      const eye = new Group();
      eye.position.set(side * 0.38 * eyeSize, 0.42, 0.72);
      add(eye, ball, white, [0, 0, 0], 0.34 * eyeSize);
      // Not quite looking the same way, which makes it look silly.
      add(eye, ball, black, [side * -0.05, side * 0.05, 0.24 * eyeSize], 0.15);
      this.#body.add(eye);
      this.#eyes.push(eye);
      this.#cheeks.push(add(this.#body, ball, slime, [side * 0.62, -0.18, 0.55], 0.01));
    }
    for (const [geometry, material, position, scale, tilt, lean = 0] of COSTUMES[look ?? type] ?? []) {
      add(this.#body, geometry, material, position, scale).rotation.set(lean, 0, tilt);
    }
    if (edition === 'shiny') this.#sparkles = Array.from({ length: 7 }, () => add(this.node, star, sparkle, [0, 0, 0], 0.05));
    this.#ice = add(this.node, iceBlock, frost, [0, 0, 0]);
    if (type === 'golden') {
      for (const x of [-0.4, 0, 0.4]) add(this.#body, spike, white, [x, 1.1 - Math.abs(x) * 0.3, 0], [1.3, 1.3, 1.3]).rotation.z = -x * 0.6;
    }
    if (type === 'fast') {
      for (const x of [-0.3, 0, 0.3]) add(this.#body, spike, slime, [x, 1.05 - Math.abs(x) * 0.4, 0]).rotation.z = -x * 1.5;
    }
    this.#mouth = add(this.#body, smile, black, [0, -0.12, 0.86]);
    this.#mouth.rotation.z = Math.PI;
    this.#tongue = add(this.#body, ball, tongueRed, [0, -0.5, 0.92], [0.17, 0.3, 0.08]);
  }

  hurt(now) {
    this.#hurtAt = now;
  }

  /** A hidden ninja leaves only its eyes. Wobbles like jelly, opens its eyes wide when it is hurt, puffs its cheeks, and sticks out its tongue when it flees. */
  move(now, { puff, isFleeing, isFrozen = false, isHidden = false }) {
    for (const part of this.#body.children) part.visible = !isHidden || this.#eyes.includes(part);
    this.#ice.visible = isFrozen;
    this.#sparkles.forEach((spark, index) => {
      const angle = now / 900 + index * 0.9;
      spark.position.set(Math.cos(angle) * 1.1, Math.sin(angle * 1.7 + index) * 0.9, Math.sin(angle) * 1.1);
      spark.scale.setScalar(0.03 + 0.05 * Math.abs(Math.sin(now / 200 + index * 2)));
    });
    const fright = MathUtils.clamp(1 - (now - this.#hurtAt) / HURT_MS, 0, 1);
    const trembling = Math.sin(now / 28) * (0.12 * fright + 0.05 * puff);
    const wobble = isFrozen ? 0 : Math.sin(now / 260) * 0.04 + trembling;
    const swelling = 1 + puff * 0.2;
    this.#body.scale.set((1 + wobble) * swelling, (1 - wobble) * swelling, (1 + wobble) * swelling);
    this.#body.rotation.z = isFleeing ? Math.sin(now / 70) * 0.35 : 0;
    for (const eye of this.#eyes) eye.scale.setScalar(1 + fright * 0.5);
    for (const cheek of this.#cheeks) cheek.scale.setScalar(0.01 + puff * 0.5);
    this.#mouth.scale.set((1 - fright * 0.4) * (1 - puff * 0.7), 1 + fright * 0.6, 1);
    this.#tongue.visible = isFleeing && !isHidden;
  }
}
