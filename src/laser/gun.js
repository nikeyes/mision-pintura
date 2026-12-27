import {
  AdditiveBlending, Box3, CanvasTexture, CylinderGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, OrthographicCamera, PerspectiveCamera, Scene,
  SphereGeometry, Sprite, SpriteMaterial, Vector3, WebGLRenderer,
} from 'three';
import { lightUp } from '../studioLight.js';
import { Spring } from './spring.js';
import { createWeapons } from './weaponModels.js';

const { smoothstep } = MathUtils;
const DEPTH = 1.75;
const AIM = new Vector3(0, 0, -9);
/** `shot` is how it flies, and `reloadPose` how the hand turns the weapon to reload it. */
const LOOKS = {
  pulse: { energy: 0x4dff9d, muzzle: -0.5, kick: 1, shot: 'bolt', reloadPose: { lift: 0.2, pitch: 0.32, roll: 0.3 } },
  rapid: { energy: 0xffb347, muzzle: -1.16, kick: 0.45, shot: 'tracer', reloadPose: { lift: 0.36, pitch: 0.42, roll: -0.75 } },
  sniper: { energy: 0xc77dff, muzzle: -1.62, kick: 2.4, shot: 'ray', reloadPose: { lift: 0.16, pitch: 0.24, roll: 0.42 } },
};
const FLIGHT_MS = { bolt: 120, tracer: 70, ray: 0 };
const RAY_MS = 420;
const FLASH_MS = 110;
const SPARK_MS = 460;
const SPARKS = 14;
// When the hand closes the weapon, near the end of a reload.
const CLOSED_AT = 0.8;
const quarterTurn = Math.PI / 2;
const ballGeometry = new SphereGeometry(1, 14, 10);
const rayGeometry = new CylinderGeometry(0.6, 1, 1, 12, 1, true).rotateX(quarterTurn);

/** Transparent 3D layer over the camera: the weapon in the hand, its shots and the sparks where they hit. */
export class Gun {
  #renderer;
  #scene = new Scene();
  #camera = new PerspectiveCamera(50, 1, 0.05, 20);
  #light = new MeshBasicMaterial();
  #glow = new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false });
  #core = new MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: AdditiveBlending, depthWrite: false });
  #halo = new SpriteMaterial({ map: glowTexture(), blending: AdditiveBlending, depthWrite: false, transparent: true });
  #flash = new Sprite(this.#halo);
  #hand = new Group();
  #weapons = createWeapons(this.#light);
  #weapon;
  #rest = new Vector3();
  #moving = [];
  #firedAt = -Infinity;
  #lastFrameAt;
  #lastReload;
  #back = new Spring();
  #climb = new Spring({ stiffness: 150, damping: 15 });
  #twist = new Spring({ stiffness: 170, damping: 13 });
  #flex = new Spring({ stiffness: 420, damping: 22 });
  #raise = new Spring({ stiffness: 95, damping: 15 });
  #pose = new Spring({ stiffness: 240, damping: 24 });

  constructor(canvas) {
    this.#renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    lightUp(this.#renderer, [this.#scene]);
    this.#hand.add(...Object.values(this.#weapons).map(({ node }) => node), this.#flash);
    this.#hand.scale.setScalar(0.62);
    this.#scene.add(this.#hand);
  }

  /** It comes up from below. */
  carry(weapon) {
    this.#weapon = weapon;
    for (const [name, { node }] of Object.entries(this.#weapons)) node.visible = name === weapon;
    this.#flash.position.set(0, 0.03, LOOKS[weapon].muzzle);
    for (const material of [this.#light, this.#glow, this.#halo]) material.color.set(LOOKS[weapon].energy);
    this.#raise.reset();
  }

  reset() {
    this.#moving.splice(0).forEach(({ node }) => node.removeFromParent());
    this.#firedAt = -Infinity;
    for (const spring of [this.#back, this.#climb, this.#twist, this.#flex, this.#pose]) spring.reset();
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
    const { muzzle, kick, shot } = LOOKS[this.#weapon];
    this.#firedAt = now;
    this.#back.push(3.4 * kick);
    this.#climb.push(1.9 * kick);
    this.#twist.push((Math.random() - 0.5) * 2.4 * kick);
    this.#flex.push(18);
    const from = this.#hand.localToWorld(new Vector3(0, 0.03, muzzle));
    if (shot === 'ray') this.#ray(now, from);
    else this.#fly(now, from, shot);
    if (isHit) this.#burst(now + FLIGHT_MS[shot]);
  }

  /** The energy stays in the air for a moment, and spreads. */
  #ray(now, from) {
    for (const [material, width] of [[this.#glow, 0.13], [this.#core, 0.045]]) {
      const ray = new Mesh(rayGeometry, material.clone());
      ray.position.lerpVectors(from, AIM, 0.5);
      ray.lookAt(AIM);
      this.#animate(ray, now, RAY_MS, (progress) => {
        const thickness = width * (1 + progress * 0.9) * (1 - progress ** 3);
        ray.scale.set(thickness, thickness, from.distanceTo(AIM));
        ray.material.opacity = (1 - progress) ** 2;
      });
    }
  }

  #fly(now, from, shot) {
    const [thickness, length] = shot === 'bolt' ? [0.085, 0.34] : [0.026, 0.9];
    for (const [material, size] of [[this.#glow, 1.9], [this.#core, 1]]) {
      const bolt = new Mesh(ballGeometry, material);
      bolt.lookAt(AIM.clone().sub(from));
      this.#animate(bolt, now, FLIGHT_MS[shot], (progress) => {
        bolt.position.lerpVectors(from, AIM, progress);
        bolt.scale.set(thickness * size, thickness * size, length * (0.4 + progress));
      });
    }
  }

  #burst(startsAt) {
    const flash = new Sprite(this.#halo.clone());
    flash.position.copy(AIM);
    this.#animate(flash, startsAt, 200, (progress) => {
      flash.scale.setScalar(0.8 + 2.4 * Math.sqrt(progress));
      flash.material.opacity = (1 - progress) ** 2;
    });
    for (let index = 0; index < SPARKS; index += 1) {
      const spark = new Mesh(ballGeometry, index % 3 ? this.#light : this.#core);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5;
      this.#animate(spark, startsAt, SPARK_MS * (0.5 + Math.random() * 0.5), (progress) => {
        const seconds = (progress * SPARK_MS) / 1000;
        const slowed = seconds * (1 - progress * 0.35);
        spark.position.set(Math.cos(angle) * speed * slowed, Math.sin(angle) * speed * slowed - 5 * seconds ** 2, AIM.z + 1);
        spark.scale.setScalar(0.05 * (1 - progress ** 2));
      });
    }
  }

  #animate(node, startsAt, lastsMs, move) {
    node.visible = false;
    this.#scene.add(node);
    this.#moving.push({ node, startsAt, lastsMs, move });
  }

  #moveShots(now) {
    this.#moving = this.#moving.filter(({ node, startsAt, lastsMs, move }) => {
      const progress = (now - startsAt) / lastsMs;
      if (progress >= 1) {
        node.removeFromParent();
        if (![this.#light, this.#glow, this.#core].includes(node.material)) node.material.dispose();
        return false;
      }
      node.visible = progress >= 0;
      if (node.visible) move(progress);
      return true;
    });
  }

  /** `reloading` goes from 0 to 1, or is undefined. `drift` is how far the turns of the phone leave the weapon behind. */
  render(now, { reloading, isDown, drift }) {
    const seconds = (now - (this.#lastFrameAt ?? now)) / 1000;
    this.#lastFrameAt = now;
    const { energy, kick, reloadPose } = LOOKS[this.#weapon];
    if (reloading >= CLOSED_AT && this.#lastReload < CLOSED_AT) {
      this.#back.push(-1.1);
      this.#climb.push(1.3);
      this.#flex.push(7);
    }
    this.#lastReload = reloading;
    const isPosing = reloading !== undefined && reloading < CLOSED_AT;
    const [back, climb, twist, flex, raise, pose] = [
      this.#back.step(0, seconds), this.#climb.step(0, seconds), this.#twist.step(0, seconds), this.#flex.step(0, seconds),
      this.#raise.step(isDown ? 0 : 1, seconds), this.#pose.step(isPosing ? 1 : 0, seconds),
    ];
    const hidden = 1 - raise;
    // Slow breathing, with two rhythms that never repeat together.
    const breath = { x: Math.sin(now / 1300) * 0.008, y: Math.sin(now / 870) * 0.007 };
    this.#hand.visible = raise > 0.03;
    this.#hand.position.copy(this.#rest).add(new Vector3(
      breath.x + drift.x * 0.09 - pose * reloadPose.lift * 0.35, breath.y + drift.y * 0.07 + pose * reloadPose.lift - hidden * 0.95, back * 0.5 + hidden * 0.25,
    ));
    this.#hand.lookAt(this.#hand.position.clone().multiplyScalar(2).sub(AIM));
    this.#hand.rotateX(climb * 0.55 + pose * reloadPose.pitch - hidden * 0.9 + drift.y * 0.1);
    this.#hand.rotateY(-drift.x * 0.16 + breath.x);
    this.#hand.rotateZ(twist * 0.35 + pose * reloadPose.roll - drift.x * 0.12 + hidden * 0.35);
    this.#weapons[this.#weapon].move({ reload: reloading, flex: Math.max(-0.4, Math.min(1, flex)), now });
    this.#hand.updateMatrixWorld();
    const flash = Math.max(0, 1 - (now - this.#firedAt) / FLASH_MS);
    this.#flash.visible = flash > 0;
    this.#flash.scale.setScalar((0.4 + (1 - flash) * 0.9) * Math.sqrt(kick));
    this.#halo.opacity = flash ** 1.5;
    this.#light.color.set(energy).multiplyScalar(reloading === undefined ? 1 : 0.35 + 0.65 * smoothstep(reloading, 0.2, 0.9));
    this.#moveShots(now);
    this.#renderer.render(this.#scene, this.#camera);
  }
}

/** The same weapons from their side, as images for the menus. */
export function drawWeaponPictures() {
  const [width, height] = [420, 200];
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(width, height, false);
  const scene = new Scene();
  lightUp(renderer, [scene]);
  const light = new MeshBasicMaterial();
  const pictures = Object.entries(createWeapons(light)).map(([name, { node, move }]) => {
    move({ flex: 0, now: 0 });
    light.color.set(LOOKS[name].energy);
    const model = new Group().add(node);
    model.rotation.set(0.5, -quarterTurn + 0.25, 0);
    scene.add(model);
    const box = new Box3().setFromObject(model);
    const [size, center] = [box.getSize(new Vector3()), box.getCenter(new Vector3())];
    const half = Math.max(size.y / 2, (size.x / 2) * (height / width)) * 1.06;
    const camera = new OrthographicCamera(-half * (width / height), half * (width / height), half, -half, 0.1, 20);
    camera.position.set(center.x, center.y, 8);
    renderer.render(scene, camera);
    model.removeFromParent();
    return [name, renderer.domElement.toDataURL()];
  });
  renderer.dispose();
  renderer.forceContextLoss();
  return Object.fromEntries(pictures);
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
