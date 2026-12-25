import {
  Group, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, SphereGeometry, TorusGeometry,
} from 'three';

const HURT_MS = 450;
const ball = new SphereGeometry(1, 40, 30);
const DRIPS = [[-0.6, -0.72, 0.3], [-0.15, -0.95, 0.38], [0.35, -0.85, 0.3], [0.72, -0.55, 0.22]];

/** A funny ball of slime with a radius of 1 that looks to +z. */
export class MonsterModel {
  node = new Group();
  #slime = new MeshPhysicalMaterial({ roughness: 0.15, clearcoat: 1, emissiveIntensity: 0.45 });
  #body = new Group();
  #eyes = [];
  #mouth;
  #hurtAt = -Infinity;

  constructor() {
    const white = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, clearcoat: 1, emissive: 0x777777 });
    const black = new MeshBasicMaterial({ color: 0x0a0620 });
    const add = (parent, geometry, material, position, scale) => {
      const part = new Mesh(geometry, material);
      part.position.set(...position);
      part.scale.set(...[scale].flat().length === 3 ? scale : [scale, scale, scale]);
      parent.add(part);
      return part;
    };
    add(this.#body, ball, this.#slime, [0, 0, 0], [1, 0.95, 0.9]);
    for (const [x, y, size] of DRIPS) add(this.#body, ball, this.#slime, [x, y, 0.1], [size * 0.7, size, size * 0.7]);
    for (const side of [-1, 1]) {
      const eye = new Group();
      eye.position.set(side * 0.38, 0.42, 0.72);
      add(eye, ball, white, [0, 0, 0], 0.34);
      // Not quite looking the same way, which makes it look silly.
      add(eye, ball, black, [side * -0.05, side * 0.05, 0.24], 0.15);
      this.#body.add(eye);
      this.#eyes.push(eye);
    }
    this.#mouth = add(this.#body, new TorusGeometry(0.3, 0.07, 12, 32, Math.PI), black, [0, -0.12, 0.86], 1);
    this.#mouth.rotation.z = Math.PI;
    this.node.add(this.#body);
  }

  setColor(color) {
    this.#slime.color.set(color);
    this.#slime.emissive.set(color);
  }

  hurt(now) {
    this.#hurtAt = now;
  }

  /** Wobbles like jelly all the time, and opens its eyes wide when it is hurt. */
  move(now) {
    const fright = MathUtils.clamp(1 - (now - this.#hurtAt) / HURT_MS, 0, 1);
    const wobble = Math.sin(now / 260) * 0.04 + Math.sin(now / 28) * 0.12 * fright;
    this.#body.scale.set(1 + wobble, 1 - wobble, 1 + wobble);
    for (const eye of this.#eyes) eye.scale.setScalar(1 + fright * 0.5);
    this.#mouth.scale.set(1 - fright * 0.4, 1 + fright * 0.6, 1);
  }
}
