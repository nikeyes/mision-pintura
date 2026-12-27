import {
  CatmullRomCurve3, CylinderGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { smoothstep } = MathUtils;
const quarterTurn = Math.PI / 2;

/**
 * Every weapon is `{ node, move }`, points to -z and has the grip under the origin.
 * `move({ reload, flex, now })` places its loose parts: `reload` goes from 0 to 1, and `flex` is how much a shot shakes them.
 */
export function createWeapons(light) {
  const material = (color, options) => new MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0.8, clearcoat: 0.7, ...options });
  // One side of the war uses heavy steel, and the other smooth shells that change colour with the light.
  const [steel, dark, edge] = [material(0x4a5560), material(0x14191f, { roughness: 0.6 }), material(0x93a1ad, { roughness: 0.25 })];
  const shell = material(0x4b2fae, { roughness: 0.18, metalness: 0.65, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.7 });
  const violet = material(0x1f1450, { roughness: 0.3 });
  const screen = new MeshBasicMaterial({ color: 0x6fd0ff });
  const build = (...parts) => {
    const weapon = new Group();
    for (const [geometry, look, position, rotation = [0, 0, 0], scale = [1, 1, 1]] of parts) {
      const part = new Mesh(geometry, look);
      part.position.set(...position);
      part.rotation.set(...rotation);
      part.scale.set(...scale);
      weapon.add(part);
    }
    return weapon;
  };
  const assemble = (move, ...groups) => ({ node: new Group().add(...groups), move });
  const box = (width, height, length, radius = 0.02) => new RoundedBoxGeometry(width, height, length, 3, radius);
  const tube = (radius, length, end = radius) => new CylinderGeometry(end, radius, length, 24).rotateX(-quarterTurn);
  const ring = (radius, width) => new TorusGeometry(radius, width, 10, 32);
  const ball = new SphereGeometry(1, 32, 24);
  /** A smooth horn through these points, given as [x, y, z], that gets thinner. */
  const horn = (points, radius) => {
    const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
    const geometry = new TubeGeometry(curve, 40, radius, 16);
    const position = geometry.attributes.position;
    for (let index = 0; index < position.count; index += 1) {
      const progress = Math.floor(index / 17) / 40;
      const middle = curve.getPointAt(progress);
      const thickness = 1 - 0.85 * progress ** 1.6;
      position.setXYZ(index, middle.x + (position.getX(index) - middle.x) * thickness, middle.y + (position.getY(index) - middle.y) * thickness, middle.z + (position.getZ(index) - middle.z) * thickness);
    }
    geometry.computeVertexNormals();
    return geometry;
  };
  const bothSides = (part) => [-1, 1].map((side) => part(side));

  return {
    // Two open claws around a ball of plasma. To reload they open, and the ball grows again.
    pulse: (() => {
      const body = build(
        [box(0.2, 0.15, 0.5, 0.07), violet, [0, -0.01, 0.16]],
        [box(0.13, 0.05, 0.34, 0.02), shell, [0, 0.085, 0.2]], ...[0.1, 0.18, 0.26].map((z) => [box(0.075, 0.012, 0.045, 0.004), light, [0, 0.114, z]]),
        [box(0.11, 0.42, 0.15, 0.05), violet, [0, -0.28, 0.27], [0.35, 0, 0]],
      );
      const claws = bothSides((side) => build(
        [horn([[side * 0.09, 0.03, 0], [side * 0.27, 0.06, -0.28], [side * 0.31, 0.05, -0.6], [side * 0.1, 0.02, -1.06]], 0.075), shell, [0, 0, 0], [0, 0, 0], [1, 1.15, 1]],
        [horn([[side * 0.15, 0.115, -0.1], [side * 0.27, 0.14, -0.3], [side * 0.3, 0.12, -0.58]], 0.014), light, [0, 0, 0]],
      ));
      for (const claw of claws) claw.position.z = 0.4;
      const plasma = build([ball, light, [0, 0, 0], [0, 0, 0], [0.1, 0.1, 0.13]]);
      const hoop = build([ring(0.15, 0.016), edge, [0, 0, 0]]);
      return assemble(({ reload, flex, now }) => {
        const open = reload === undefined ? 0 : smoothstep(reload, 0, 0.25) * (1 - smoothstep(reload, 0.72, 0.92));
        claws.forEach((claw, index) => { claw.rotation.y = (index ? -1 : 1) * (open * 0.42 + flex * 0.16); });
        const size = reload === undefined ? 1 : Math.max(0.05, 1 - smoothstep(reload, 0, 0.2) + smoothstep(reload, 0.3, 0.85));
        plasma.scale.setScalar(size * (1 + Math.sin(now / 130) * 0.05 + flex * 0.35));
        plasma.position.set(0, 0.03, -0.24 + flex * 0.08);
        hoop.position.set(0, 0.03, -0.12 + open * 0.16);
        hoop.rotation.z = now / 700;
      }, body, ...claws, plasma, hoop);
    })(),
    // A heavy rifle: the magazine is behind the grip, and a screen looks at the shooter.
    rapid: (() => {
      const magazine = build([box(0.13, 0.36, 0.2, 0.03), steel, [0, -0.28, 0.46], [0.16, 0, 0]], [box(0.135, 0.03, 0.17, 0.01), screen, [0, -0.38, 0.46], [0.16, 0, 0]]);
      const barrel = build([tube(0.048, 0.42), dark, [0, 0.03, -0.9]], [tube(0.07, 0.16), edge, [0, 0.03, -1.07]],
        ...[-1.03, -1.1].map((z) => [box(0.15, 0.02, 0.025, 0.004), dark, [0, 0.03, z]]));
      const body = build(
      [box(0.2, 0.25, 0.95, 0.03), dark, [0, -0.02, 0.18]], [box(0.23, 0.15, 1.12, 0.04), steel, [0, 0.13, -0.12], [0.03, 0, 0]],
      [box(0.17, 0.17, 0.52, 0.03), steel, [0, -0.04, -0.5], [-0.1, 0, 0]], [box(0.19, 0.05, 0.3), dark, [0, -0.14, -0.46], [-0.1, 0, 0]],
      ...[-0.3, -0.4, -0.5].flatMap((z) => bothSides((side) => [box(0.012, 0.055, 0.05, 0.004), dark, [side * 0.113, 0.14, z]])),
      ...bothSides((side) => [box(0.012, 0.02, 0.5, 0.004), edge, [side * 0.114, 0.085, 0.12]]),
      [box(0.17, 0.12, 0.17, 0.02), dark, [0, 0.25, 0.28], [-0.35, 0, 0]], [box(0.12, 0.07, 0.01, 0.004), screen, [0, 0.265, 0.372], [-0.35, 0, 0]],
      [box(0.06, 0.05, 0.42), dark, [0, 0.225, -0.2]],
      [box(0.12, 0.34, 0.15, 0.04), dark, [0, -0.28, 0.06], [0.3, 0, 0]],
      [ring(0.09, 0.016), dark, [0, -0.17, -0.1], [0, quarterTurn, 0]], [box(0.19, 0.27, 0.05, 0.02), dark, [0, 0, 0.67]],
      );
      return assemble(({ reload, flex }) => {
        barrel.position.z = flex * 0.13;
        // The empty one falls, and another comes from below.
        const isOld = reload !== undefined && reload < 0.36;
        const away = reload === undefined ? 0 : (isOld ? smoothstep(reload, 0.08, 0.36) : 1 - smoothstep(reload, 0.4, 0.74));
        magazine.position.set(0, -0.95 * away, (isOld ? 0.12 : 0.3) * away);
        magazine.rotation.x = (isOld ? 0.5 : -0.35) * away;
        magazine.visible = away < 0.99;
      }, body, barrel, magazine);
    })(),
    // Long and thin, with the energy in the open between its two rails. To reload it opens, and the energy runs to the end again.
    sniper: (() => {
      const body = build(
        [box(0.19, 0.2, 0.6, 0.08), violet, [0, 0, 0.2]],
        [box(0.09, 0.09, 0.42, 0.035), violet, [0, 0.27, 0.05]], [ball, light, [0, 0.27, -0.17], [0, 0, 0], [0.035, 0.035, 0.03]], [box(0.05, 0.05, 0.01, 0.004), light, [0, 0.27, 0.262]],
        [box(0.03, 0.12, 0.12, 0.01), edge, [0, 0.17, 0.05]],
        [horn([[0, 0.02, 0.45], [0, -0.06, 0.72], [0, -0.26, 0.95]], 0.1), shell, [0, 0, 0]],
        [box(0.1, 0.4, 0.14, 0.05), violet, [0, -0.27, 0.22], [0.32, 0, 0]],
      );
      const rails = bothSides((side) => build(
        [horn([[side * 0.07, 0.02, 0], [side * 0.18, 0.03, -0.4], [side * 0.12, 0.03, -1.15], [side * 0.03, 0.03, -2.1]], 0.06), shell, [0, 0, 0], [0, 0, 0], [1, 1.3, 1]],
        [horn([[side * 0.13, 0.12, -0.07], [side * 0.19, 0.13, -0.4], [side * 0.16, 0.11, -0.8]], 0.013), light, [0, 0, 0]],
      ));
      for (const rail of rails) rail.position.z = 0.45;
      const energy = build([tube(0.022, 1.3), light, [0, 0, -0.65]]);
      const rungs = [-0.35, -0.7, -1.05].map((z) => build([box(0.2 + z * 0.08, 0.03, 0.03, 0.008), edge, [0, 0.03, z]]));
      return assemble(({ reload, flex, now }) => {
        const open = reload === undefined ? 0 : smoothstep(reload, 0, 0.22) * (1 - smoothstep(reload, 0.78, 0.95));
        rails.forEach((rail, index) => { rail.rotation.y = (index ? -1 : 1) * (open * 0.13 + flex * 0.05); });
        const charge = reload === undefined ? 1 : Math.max(0.01, 1 - smoothstep(reload, 0, 0.18) + smoothstep(reload, 0.25, 0.82));
        const thickness = 1 + Math.sin(now / 90) * 0.12 + flex * 1.5;
        energy.position.set(0, 0.03, -0.07);
        energy.scale.set(thickness, thickness, charge);
        rungs.forEach((rung, index) => { rung.position.z = flex * 0.12 * (index + 1) + open * 0.1 * (index + 1); });
      }, body, ...rails, energy, ...rungs);
    })(),
  };
}
