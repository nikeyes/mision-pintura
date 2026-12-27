import {
  AdditiveBlending, CanvasTexture, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera, Scene,
  SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lightUp } from '../studioLight.js';

const ENERGY = 0x8fdcff;
const DEPTH = 1.75;
const AIM = new Vector3(0, 0, -9);
const LOOKS = {
  pulse: { muzzle: -0.98, beam: 0.02, lastsMs: 110, kick: 1 },
  rapid: { muzzle: -0.8, beam: 0.012, lastsMs: 60, kick: 0.45 },
  sniper: { muzzle: -1.5, beam: 0.05, lastsMs: 380, kick: 2.6 },
};
const KICK_MS = 190;
const SPARK_MS = 420;
const SPARKS = 14;
const quarterTurn = Math.PI / 2;
const sparkGeometry = new SphereGeometry(0.05, 6, 5);

/** Transparent 3D layer over the camera: the weapon in the hand, its beams and the sparks where they hit. */
export class Gun {
  #renderer;
  #scene = new Scene();
  #camera = new PerspectiveCamera(50, 1, 0.05, 20);
  #light = new MeshBasicMaterial({ color: ENERGY });
  #beam = new MeshBasicMaterial({ color: ENERGY, transparent: true, blending: AdditiveBlending, depthWrite: false });
  #core = new MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: AdditiveBlending, depthWrite: false });
  #flash;
  #hand = new Group();
  #weapons;
  #weapon;
  #rest = new Vector3();
  #moving = [];
  #kickedAt = -Infinity;

  constructor(canvas) {
    this.#renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    lightUp(this.#renderer, [this.#scene]);
    this.#weapons = createWeapons(this.#light);
    this.#hand.add(...Object.values(this.#weapons));
    this.#hand.scale.setScalar(0.62);
    this.#scene.add(this.#hand);
    this.#flash = new Sprite(new SpriteMaterial({ map: glowTexture(), color: ENERGY, blending: AdditiveBlending, depthWrite: false, transparent: true }));
    this.#hand.add(this.#flash);
  }

  carry(weapon) {
    this.#weapon = weapon;
    for (const [name, node] of Object.entries(this.#weapons)) node.visible = name === weapon;
    this.#flash.position.set(0, 0.03, LOOKS[weapon].muzzle);
  }

  reset() {
    this.#moving.splice(0).forEach(({ node }) => node.removeFromParent());
    this.#kickedAt = -Infinity;
  }

  resize({ width, height }) {
    this.#renderer.setSize(width, height, false);
    this.#camera.aspect = width / height;
    this.#camera.fov = width < height ? 56 : 44;
    this.#camera.updateProjectionMatrix();
    const y = Math.tan((this.#camera.fov * Math.PI) / 360) * DEPTH;
    this.#rest.set(Math.min(y * this.#camera.aspect * 0.52, 0.75), -y * 0.56, -DEPTH);
  }

  shoot(now, { isHit }) {
    const { muzzle, beam, lastsMs } = LOOKS[this.#weapon];
    this.#kickedAt = now;
    const from = this.#hand.localToWorld(new Vector3(0, 0.03, muzzle));
    for (const [material, width] of [[this.#beam, beam * 2.6], [this.#core, beam]]) {
      const ray = new Mesh(new CylinderGeometry(width * 0.5, width, from.distanceTo(AIM), 10, 1, true), material.clone());
      ray.geometry.rotateX(quarterTurn);
      ray.position.lerpVectors(from, AIM, 0.5);
      ray.lookAt(AIM);
      this.#animate(ray, now, lastsMs, (progress) => {
        ray.material.opacity = 1 - progress;
        ray.scale.set(1 - progress * 0.7, 1 - progress * 0.7, 1);
      });
    }
    if (isHit) this.#spark(now);
  }

  #spark(now) {
    for (let index = 0; index < SPARKS; index += 1) {
      const spark = new Mesh(sparkGeometry, index % 3 ? this.#light : this.#core);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5;
      this.#animate(spark, now, SPARK_MS * (0.5 + Math.random() * 0.5), (progress) => {
        const seconds = (progress * SPARK_MS) / 1000;
        spark.position.set(Math.cos(angle) * speed * seconds, Math.sin(angle) * speed * seconds - 5 * seconds ** 2, AIM.z + 1);
        spark.scale.setScalar(1 - progress);
      });
    }
  }

  #animate(node, startsAt, lastsMs, move) {
    this.#scene.add(node);
    this.#moving.push({ node, startsAt, lastsMs, move });
  }

  /** `reloading` goes from 0 to 1, or is undefined. */
  render(now, { reloading, isDown }) {
    const { kick, lastsMs } = LOOKS[this.#weapon];
    const recoil = Math.max(0, 1 - (now - this.#kickedAt) / KICK_MS) ** 2 * kick;
    const lowered = isDown ? 1.4 : Math.sin((reloading ?? 0) * Math.PI) * 0.5;
    const sway = Math.sin(now / 900) * 0.006;
    this.#hand.visible = !isDown;
    this.#hand.position.copy(this.#rest).add(new Vector3(sway, sway * 0.7 - lowered * 0.5, recoil * 0.12));
    this.#hand.lookAt(this.#hand.position.clone().multiplyScalar(2).sub(AIM));
    this.#hand.rotateX(recoil * 0.07 - lowered * 0.5);
    this.#hand.rotateZ(lowered * 0.5);
    this.#hand.updateMatrixWorld();
    const flash = Math.max(0, 1 - (now - this.#kickedAt) / Math.min(120, lastsMs));
    this.#flash.visible = flash > 0;
    this.#flash.scale.setScalar(0.35 + flash * 0.7 * Math.sqrt(kick));
    this.#light.color.set(ENERGY).multiplyScalar(reloading === undefined ? 1 : 0.25 + 0.75 * reloading);
    this.#moving = this.#moving.filter(({ node, startsAt, lastsMs: length, move }) => {
      const progress = (now - startsAt) / length;
      if (progress >= 1) {
        node.removeFromParent();
        if (node.geometry !== sparkGeometry) {
          node.geometry.dispose();
          node.material.dispose();
        }
        return false;
      }
      move(Math.max(0, progress));
      return true;
    });
    this.#renderer.render(this.#scene, this.#camera);
  }
}

/** Every weapon points to -z, with the grip under the origin. */
function createWeapons(light) {
  const metal = (color, options) => new MeshPhysicalMaterial({ color, roughness: 0.38, metalness: 0.75, clearcoat: 0.6, ...options });
  const [body, dark, trim] = [metal(0x56643a), metal(0x12161b, { roughness: 0.55 }), metal(0x8d99a6, { roughness: 0.25 })];
  const build = (...parts) => {
    const weapon = new Group();
    for (const [geometry, material, position, rotation = [0, 0, 0]] of parts) {
      const part = new Mesh(geometry, material);
      part.position.set(...position);
      part.rotation.set(...rotation);
      weapon.add(part);
    }
    return weapon;
  };
  const box = (width, height, length, radius = 0.02) => new RoundedBoxGeometry(width, height, length, 3, radius);
  const tube = (radius, length, end = radius) => new CylinderGeometry(end, radius, length, 24).rotateX(-quarterTurn);
  const ring = (radius, width) => new TorusGeometry(radius, width, 10, 32);
  const grip = [box(0.12, 0.42, 0.17, 0.05), dark, [0, -0.33, 0.2], [0.32, 0, 0]];
  const guard = [ring(0.1, 0.018), dark, [0, -0.17, 0.02], [0, quarterTurn, 0]];
  const sideLights = (length, y, z) => [-1, 1].map((side) => [box(0.012, 0.03, length, 0.005), light, [side * 0.108, y, z]]);

  return {
    pulse: build(
      [box(0.2, 0.24, 0.8, 0.05), body, [0, 0, 0.02]], [box(0.14, 0.08, 0.62), dark, [0, 0.15, -0.02]],
      [box(0.17, 0.14, 0.3, 0.04), trim, [0, -0.02, -0.5]], [tube(0.065, 0.36), dark, [0, 0.03, -0.78]],
      [ring(0.075, 0.018), light, [0, 0.03, -0.95]], [ring(0.075, 0.012), trim, [0, 0.03, -0.72]],
      [box(0.05, 0.06, 0.09), dark, [0, 0.21, 0.2]], [box(0.02, 0.05, 0.03, 0.005), light, [0, 0.21, -0.25]],
      ...sideLights(0.42, 0.03, 0.05), grip, guard,
    ),
    rapid: build(
      [box(0.2, 0.22, 0.62, 0.04), body, [0, 0, 0.06]], [box(0.22, 0.17, 0.42, 0.03), dark, [0, 0.02, -0.4]],
      ...[-0.28, -0.38, -0.48].flatMap((z) => [-1, 1].map((side) => [box(0.012, 0.1, 0.04, 0.005), light, [side * 0.112, 0.02, z]])),
      ...[-0.05, 0.05].map((x) => [tube(0.036, 0.26), trim, [x, 0.03, -0.68]]),
      [new CylinderGeometry(0.15, 0.15, 0.13, 28).rotateZ(quarterTurn), dark, [0, -0.2, -0.22]],
      [new CylinderGeometry(0.09, 0.09, 0.15, 28).rotateZ(quarterTurn), light, [0, -0.2, -0.22]],
      [box(0.1, 0.05, 0.5), trim, [0, 0.13, 0.02]], [box(0.05, 0.09, 0.05), dark, [0, 0.19, 0.2]], grip, guard,
    ),
    sniper: build(
      [box(0.17, 0.22, 0.95, 0.04), body, [0, 0, 0.05]], [box(0.09, 0.05, 1), trim, [0, 0.12, -0.75]], [box(0.09, 0.05, 0.9), trim, [0, -0.06, -0.7]],
      [tube(0.05, 1.05), dark, [0, 0.03, -0.92]], ...[-0.55, -0.8, -1.05, -1.3].map((z) => [ring(0.07, 0.014), light, [0, 0.03, z]]),
      [tube(0.075, 0.42), dark, [0, 0.27, 0.05]], [tube(0.075, 0.1, 0.1), dark, [0, 0.27, -0.2]], [tube(0.088, 0.02), light, [0, 0.27, -0.255]],
      [box(0.05, 0.1, 0.16), trim, [0, 0.18, 0.05]], ...sideLights(0.5, -0.02, 0.08).map(([geometry, material, [x, y, z]]) => [geometry, material, [x * 0.86, y, z]]),
      grip, guard,
    ),
  };
}

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  [[0, '#fff'], [0.25, '#fff9'], [1, '#fff0']].forEach(([stop, color]) => gradient.addColorStop(stop, color));
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}
