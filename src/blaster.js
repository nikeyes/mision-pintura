import {
  BoxGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/** Where the paint tank is, so it can be touched. */
export const TANK = { center: new Vector3(0, 0.52, 0.12), radius: 0.24 };

/** Toy paint blaster whose barrel points to -z. Everything made of `paint` glows in the player's colour. */
export function createBlaster(paint) {
  const plastic = (color, options) =>
    new MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0.5, clearcoat: 1, ...options });
  const shell = plastic(0x2a2350);
  const accent = plastic(0x140e30);
  const dark = plastic(0x0c0820);
  const glass = plastic(0x9fe8ff, { transparent: true, opacity: 0.2, depthWrite: false });
  const light = new MeshBasicMaterial({ color: 0x5ffbff });

  const blaster = new Group();
  const add = (geometry, material, position = [0, 0, 0], rotation = [0, 0, 0]) => {
    const part = new Mesh(geometry, material);
    part.position.set(...position);
    part.rotation.set(...rotation);
    blaster.add(part);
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
  add(barrel, dark);
  add(new TorusGeometry(0.148, 0.022, 12, 40), light, [0, 0, -0.5]);
  add(new TorusGeometry(0.13, 0.024, 12, 40), paint, [0, 0, -0.92]);
  for (const z of [-0.62, -0.68, -0.74]) add(new TorusGeometry(0.098, 0.014, 10, 32), paint, [0, 0, z]);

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
  return blaster;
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
