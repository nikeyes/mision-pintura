import {
  BoxGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, OctahedronGeometry, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RAINBOW } from './species.js';
import { WEAPONS } from './weapons.js';

/** Where the paint tank is, so it can be touched. */
export const TANK = { center: new Vector3(0, 0.52, 0.12), radius: 0.24 };

/** Toy paint blaster whose barrel points to -z. Everything made of `paint` glows in the player's colour. `carry` changes its front. */
export function createBlaster(paint) {
  const plastic = (color, options) =>
    new MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0.5, clearcoat: 1, ...options });
  const shell = plastic(0x2a2350);
  const accent = plastic(0x140e30);
  const dark = plastic(0x0c0820);
  const glass = plastic(0x9fe8ff, { transparent: true, opacity: 0.2, depthWrite: false });
  const light = new MeshBasicMaterial({ color: 0x5ffbff });

  const blaster = new Group();
  const fronts = Object.fromEntries(Object.keys(WEAPONS).map((weapon) => [weapon, new Group()]));
  blaster.add(...Object.values(fronts));
  const add = (geometry, material, position = [0, 0, 0], rotation = [0, 0, 0], parent = blaster) => {
    const part = new Mesh(geometry, material);
    part.position.set(...position);
    part.rotation.set(...rotation);
    parent.add(part);
  };
  const quarterTurn = Math.PI / 2;

  // Body, side panel and grip
  add(sideProfile([[-0.5, -0.08], [-0.46, 0.13], [-0.1, 0.19], [0.34, 0.15], [0.52, 0.02], [0.44, -0.12], [0, -0.13]], 0.12, 0.07), shell);
  add(sideProfile([[-0.42, -0.03], [-0.3, 0.06], [0.2, 0.06], [0.36, -0.01], [0.2, -0.06], [-0.3, -0.07]], 0.25, 0.02), accent);
  add(sideProfile([[-0.38, -0.08], [-0.2, -0.1], [-0.27, -0.32], [-0.34, -0.52], [-0.5, -0.5], [-0.46, -0.28]], 0.08, 0.05), accent);
  add(new TorusGeometry(0.1, 0.018, 10, 32), dark, [0, -0.18, 0.1], [0, quarterTurn, 0]);
  add(new BoxGeometry(0.04, 0.11, 0.035), light, [0, -0.17, 0.12], [-0.3, 0, 0]);

  // Barrel
  const barrel = lathe([[0, 0.4], [0.13, 0.4], [0.15, 0.46], [0.15, 0.54], [0.1, 0.58], [0.085, 0.78], [0.12, 0.84], [0.14, 0.92], [0.12, 0.97], [0.075, 0.97], [0.065, 0.8], [0, 0.8]]);
  barrel.rotateX(-quarterTurn);
  add(barrel, dark, undefined, undefined, fronts.classic);
  add(new TorusGeometry(0.148, 0.022, 12, 40), light, [0, 0, -0.5]);
  add(new TorusGeometry(0.13, 0.024, 12, 40), paint, [0, 0, -0.92], undefined, fronts.classic);
  for (const z of [-0.62, -0.68, -0.74]) add(new TorusGeometry(0.098, 0.014, 10, 32), paint, [0, 0, z], undefined, fronts.classic);

  // A cup that holds a big balloon
  add(new CylinderGeometry(0.17, 0.11, 0.22, 32), dark, [0, 0, -0.62], [-quarterTurn, 0, 0], fronts.balloon);
  add(new SphereGeometry(0.32, 32, 24), paint, [0, 0, -0.9], undefined, fronts.balloon);

  // Three thin barrels
  for (const angle of [quarterTurn, quarterTurn + (Math.PI * 2) / 3, quarterTurn + (Math.PI * 4) / 3]) {
    const [x, y] = [Math.cos(angle) * 0.17, Math.sin(angle) * 0.17];
    add(new CylinderGeometry(0.07, 0.07, 0.5, 20), dark, [x, y, -0.7], [quarterTurn, 0, 0], fronts.burst);
    add(new TorusGeometry(0.075, 0.028, 10, 28), paint, [x, y, -0.95], undefined, fronts.burst);
  }

  // The head of a watering can
  add(new CylinderGeometry(0.07, 0.07, 0.24, 24), dark, [0, 0, -0.6], [quarterTurn, 0, 0], fronts.shower);
  add(new CylinderGeometry(0.27, 0.07, 0.22, 32), dark, [0, 0, -0.8], [-quarterTurn, 0, 0], fronts.shower);
  add(new TorusGeometry(0.26, 0.03, 12, 40), paint, [0, 0, -0.91], undefined, fronts.shower);

  // Ice crystals
  const ice = plastic(0xc8f4ff, { emissive: 0x3a9fd0, metalness: 0.1, roughness: 0.1, flatShading: true });
  add(new CylinderGeometry(0.16, 0.1, 0.2, 24), dark, [0, 0, -0.62], [-quarterTurn, 0, 0], fronts.freezer);
  for (const [x, y, size] of [[0, 0, 1.5], [0.15, 0.08, 0.9], [-0.15, 0.08, 0.9], [0, -0.16, 0.9]]) {
    const crystal = new OctahedronGeometry(0.12 * size);
    crystal.scale(0.8, 0.8, 2);
    add(crystal, ice, [x, y, -0.82], undefined, fronts.freezer);
  }
  add(new TorusGeometry(0.17, 0.025, 12, 40), paint, [0, 0, -0.68], undefined, fronts.freezer);

  // A boomerang ready to go
  add(new CylinderGeometry(0.06, 0.09, 0.3, 24), dark, [0, 0, -0.65], [-quarterTurn, 0, 0], fronts.boomerang);
  add(new TorusGeometry(0.3, 0.075, 12, 32, Math.PI), paint, [0, -0.08, -0.85], undefined, fronts.boomerang);
  for (const side of [-1, 1]) add(new SphereGeometry(0.075, 16, 12), light, [side * 0.3, -0.08, -0.85], undefined, fronts.boomerang);

  // A trumpet with a ring for each colour
  RAINBOW.forEach((color, index) => {
    add(new TorusGeometry(0.1 + index * 0.028, 0.032, 12, 40), new MeshBasicMaterial({ color }), [0, 0, -0.58 - index * 0.065], undefined, fronts.rainbow);
  });

  // Paint tank
  add(new CylinderGeometry(0.09, 0.11, 0.08, 32), dark, [0, 0.25, 0.12]);
  add(new TorusGeometry(0.17, 0.022, 12, 40), light, [0, 0.33, 0.12], [quarterTurn, 0, 0]);
  add(lathe([[0, 0], [0.13, 0.01], [0.185, 0.09], [0.195, 0.18], [0.19, 0.22], [0, 0.23]]), paint, [0, 0.31, 0.12]);
  add(lathe([[0, 0], [0.14, 0], [0.205, 0.09], [0.215, 0.2], [0.19, 0.33], [0.12, 0.4], [0, 0.42]]), glass, [0, 0.3, 0.12]);
  add(new CylinderGeometry(0.075, 0.09, 0.07, 32), accent, [0, 0.73, 0.12]);
  add(new SphereGeometry(0.04, 20, 14), light, [0, 0.78, 0.12]);

  // Hoses and dials, one per side
  for (const side of [-1, 1]) {
    const route = [[0.1, 0.3, 0.16], [0.24, 0.26, 0.1], [0.25, 0.1, -0.1], [0.2, 0.04, -0.36], [0.11, 0.02, -0.5]];
    const hose = new CatmullRomCurve3(route.map(([x, y, z]) => new Vector3(x * side, y, z)));
    add(new TubeGeometry(hose, 40, 0.026, 12), paint);
    add(new CylinderGeometry(0.07, 0.07, 0.03, 32), light, [side * 0.155, 0.02, 0.22], [0, 0, quarterTurn]);
    add(new CylinderGeometry(0.045, 0.045, 0.04, 32), paint, [side * 0.16, 0.02, 0.22], [0, 0, quarterTurn]);
  }
  return {
    node: blaster,
    carry(weapon) {
      for (const [name, front] of Object.entries(fronts)) front.visible = name === weapon;
    },
  };
}

const lathe = (points) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 40);

function sideProfile([start, ...rest], depth, bevel) {
  const shape = new Shape();
  shape.moveTo(...start);
  shape.splineThru([...rest, start].map(([x, y]) => new Vector2(x, y)));
  const geometry = new ExtrudeGeometry(shape, {
    depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 20,
  });
  geometry.translate(0, 0, -depth / 2);
  geometry.rotateY(Math.PI / 2);
  return smoothSurface(geometry);
}

function smoothSurface(geometry) {
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  const smooth = mergeVertices(geometry, 1e-3);
  smooth.computeVertexNormals();
  return smooth;
}
