import {
  AdditiveBlending, AmbientLight, CanvasTexture, DirectionalLight, Group, Mesh, MeshBasicMaterial, PMREMGenerator,
  PerspectiveCamera, Scene, Shape, ShapeGeometry, SphereGeometry, Sprite, SpriteMaterial, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TANK, createBlaster } from './blaster.js';
import { alignTo, directionOf, eyeFrom, verticalFov } from './eye.js';
import { MonsterModel } from './monsterModel.js';
import { splatShape } from './splat.js';

const KICK_MS = 220;
const FLIGHT_MS = 160;
const STAIN_MS = 900;
const STAIN_THICKNESS = 0.025;
const SPRAY_MS = 700;
const DROPS_PER_SHOT = 8;
const MIN_TOUCH_RADIUS = 26;
// Distance from the camera to the plane where paint lands.
const PAINT_DEPTH = 4;
const BLASTER_DEPTH = 1.75;
const MONSTER_DISTANCE = 5;

const splatGeometries = Array.from({ length: 8 }, (_, index) => splatGeometry(index + 1));
const dropGeometry = new SphereGeometry(0.06, 14, 10);

/** Transparent 3D layer over the camera image: the monster in the room, and the blaster and its paint in front. */
export class NeonScene {
  #renderer;
  #scene = new Scene();
  #camera = new PerspectiveCamera(50, 1, 0.05, 20);
  // The room around the player, where the camera turns like the phone.
  #room = new Scene();
  #eye = new PerspectiveCamera(65, 1, 0.1, 20);
  #align;
  #monster = new MonsterModel();
  #paint = new MeshBasicMaterial();
  #paintCore = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
  #glow = new SpriteMaterial({ map: glowTexture(), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.4 });
  #color;
  // Paint already thrown keeps its colour when the blaster changes to another one.
  #thrownInks = new Map();
  #blaster = createBlaster(this.#paint);
  #restPosition = new Vector3();
  #aim = new Vector3(0, 0, -PAINT_DEPTH);
  #moving = [];
  #kickedAt = -Infinity;

  constructor(canvas) {
    this.#renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const environment = new PMREMGenerator(this.#renderer).fromScene(new RoomEnvironment(), 0.04);
    this.#renderer.autoClear = false;
    for (const scene of [this.#scene, this.#room]) {
      scene.environment = environment.texture;
      scene.environmentIntensity = 0.5;
      const sun = new DirectionalLight(0xffffff, 1.5);
      sun.position.set(-2, 4, 3);
      scene.add(sun, new AmbientLight(0xffffff, 0.25));
    }
    this.#room.add(this.#monster.node);

    this.#blaster.scale.setScalar(0.6);
    this.#blaster.add(this.#glowSprite(1.3, [0, 0.4, 0.12]), this.#glowSprite(0.8, [0, 0, -0.95]));
    this.#scene.add(this.#blaster);
  }

  setColor(color) {
    if (color === this.#color) return;
    this.#color = color;
    this.#paint.color.set(color);
    this.#glow.color.set(color);
  }

  /** The way the phone is turned now becomes the front of the room. */
  reset(color, phoneTurn, screenAngle) {
    this.#align = alignTo(eyeFrom(phoneTurn, screenAngle));
    this.setColor(color);
    this.#moving.splice(0).forEach(({ node }) => this.#scene.remove(node));
    this.#kickedAt = -Infinity;
  }

  resize({ width, height }, video) {
    this.#renderer.setSize(width, height, false);
    this.#camera.aspect = width / height;
    this.#camera.fov = width < height ? 56 : 44;
    this.#camera.updateProjectionMatrix();
    this.#eye.aspect = width / height;
    this.#eye.fov = verticalFov({ width, height }, video);
    this.#eye.updateProjectionMatrix();
    const visible = this.#visibleHalfSize(BLASTER_DEPTH);
    this.#restPosition.set(Math.min(visible.x * 0.6, 0.8), -visible.y * 0.6, -BLASTER_DEPTH);
    this.#poseBlaster(0);
  }

  /** Turns the view like the phone and returns where it looks. */
  turnEye(phoneTurn, screenAngle) {
    this.#eye.quaternion.copy(this.#align(eyeFrom(phoneTurn, screenAngle)));
    return directionOf(this.#eye.quaternion);
  }

  placeMonster({ yaw, pitch, radius, color }) {
    const { node } = this.#monster;
    node.position.setFromSphericalCoords(MONSTER_DISTANCE, Math.PI / 2 - pitch, yaw + Math.PI);
    node.scale.setScalar(Math.sin(radius) * MONSTER_DISTANCE);
    node.lookAt(0, 0, 0);
    this.#monster.setColor(color);
  }

  hurtMonster(now) {
    this.#monster.hurt(now);
  }

  isTankAt({ x, y }) {
    const center = this.#blaster.localToWorld(TANK.center.clone());
    const top = center.clone().add(new Vector3(0, TANK.radius * this.#blaster.scale.y, 0));
    const middle = this.#toScreen(center);
    const radius = Math.max(MIN_TOUCH_RADIUS, middle.y - this.#toScreen(top).y);
    return Math.hypot(x - middle.x, y - middle.y) <= radius;
  }

  throwPaint({ isHit, now }) {
    this.#kickedAt = now;
    const from = this.#muzzle();
    for (let drop = 0; drop < DROPS_PER_SHOT; drop += 1) {
      const to = this.#aim.clone().add(new Vector3(spread(0.15), spread(0.15), 0));
      this.#animate(this.#createDrop(1.2 - drop * 0.1), now + drop * 12, FLIGHT_MS, (node, progress) => {
        node.position.lerpVectors(from, to, progress);
        node.position.y += Math.sin(progress * Math.PI) * 0.12;
      });
    }
    if (isHit) this.#splash(now + FLIGHT_MS);
  }

  render(now) {
    const kick = Math.max(0, 1 - (now - this.#kickedAt) / KICK_MS);
    this.#poseBlaster(kick);
    this.#moving = this.#moving.filter((item) => {
      const progress = (now - item.startsAt) / item.durationMs;
      if (progress >= 1) {
        this.#scene.remove(item.node);
        return false;
      }
      item.node.visible = progress >= 0;
      if (progress >= 0) item.move(item.node, progress);
      return true;
    });
    this.#monster.move(now);
    this.#renderer.clear();
    this.#renderer.render(this.#room, this.#eye);
    this.#renderer.clearDepth();
    this.#renderer.render(this.#scene, this.#camera);
  }

  #splash(startsAt) {
    // Push earlier paint back so the newest stain is always on top.
    for (const { node } of this.#moving) node.position.z -= STAIN_THICKNESS;
    const size = 0.42 + Math.random() * 0.18;
    const stain = this.#createStain();
    stain.position.copy(this.#aim).add(new Vector3(spread(0.12), spread(0.12), 0));
    stain.rotation.z = Math.random() * Math.PI * 2;
    this.#animate(stain, startsAt, STAIN_MS, (node, progress) => {
      const age = progress * STAIN_MS;
      const wobble = 1 + Math.sin(Math.min(1, age / 350) * 9) * 0.12 * Math.max(0, 1 - age / 350);
      node.scale.setScalar(size * Math.min(1, age / 100) * wobble * Math.min(1, (1 - progress) * 6));
    });

    for (let drop = 0; drop < DROPS_PER_SHOT; drop += 1) {
      const angle = Math.random() * Math.PI * 2;
      const size = 0.5 + Math.random() * 0.5;
      this.#animate(this.#createDrop(1), startsAt, SPRAY_MS, (node, progress) => {
        const seconds = (progress * SPRAY_MS) / 1000;
        node.position.set(
          this.#aim.x + Math.cos(angle) * 2 * seconds,
          this.#aim.y + (Math.sin(angle) * 2 + 1.4) * seconds - 4.5 * seconds ** 2,
          this.#aim.z + seconds,
        );
        node.scale.setScalar(size * (1 - progress));
      });
    }
  }

  #animate(node, startsAt, durationMs, move) {
    node.visible = false;
    this.#scene.add(node);
    this.#moving.push({ node, startsAt, durationMs, move });
  }

  #createStain() {
    const geometry = splatGeometries[Math.floor(Math.random() * splatGeometries.length)];
    const { paint, glow } = this.#thrownInk();
    const core = new Mesh(geometry, this.#paintCore);
    core.scale.setScalar(0.5);
    core.position.z = 0.04;
    const stain = new Group();
    stain.add(this.#glowSprite(3.4, [0, 0, -0.02], glow), new Mesh(geometry, paint), core);
    return stain;
  }

  #createDrop(size) {
    const drop = new Mesh(dropGeometry, this.#thrownInk().paint);
    drop.scale.setScalar(size);
    return drop;
  }

  #glowSprite(size, position, glow = this.#glow) {
    const sprite = new Sprite(glow);
    sprite.scale.setScalar(size);
    sprite.position.set(...position);
    return sprite;
  }

  #poseBlaster(kick) {
    const blaster = this.#blaster;
    blaster.position.copy(this.#restPosition).add(new Vector3(kick * 0.03, -kick * 0.03, kick * 0.16));
    // Objects look along +z, but the barrel points to -z, so look at the opposite side of the aim.
    blaster.lookAt(blaster.position.clone().multiplyScalar(2).sub(this.#aim));
    blaster.rotateX(kick * 0.14);
    blaster.updateMatrixWorld();
  }

  #toScreen(position) {
    const { width, height } = this.#renderer.domElement.getBoundingClientRect();
    const { x, y } = position.clone().project(this.#camera);
    return { x: ((x + 1) / 2) * width, y: ((1 - y) / 2) * height };
  }

  #thrownInk() {
    if (!this.#thrownInks.has(this.#color)) {
      this.#thrownInks.set(this.#color, { paint: this.#paint.clone(), glow: this.#glow.clone() });
    }
    return this.#thrownInks.get(this.#color);
  }

  #muzzle() {
    return this.#blaster.localToWorld(new Vector3(0, 0, -1));
  }

  #visibleHalfSize(depth) {
    const y = Math.tan((this.#camera.fov * Math.PI) / 360) * depth;
    return { x: y * this.#camera.aspect, y };
  }
}

const spread = (amount) => (Math.random() - 0.5) * 2 * amount;

function splatGeometry(seed) {
  const { start, curves, drops } = splatShape(seed);
  const body = new Shape();
  body.moveTo(start.x, start.y);
  for (const { control, end } of curves) body.quadraticCurveTo(control.x, control.y, end.x, end.y);
  const dropShapes = drops.map(({ center, radius }) => new Shape().absarc(center.x, center.y, radius, 0, Math.PI * 2));
  return new ShapeGeometry([body, ...dropShapes], 8);
}

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(0.3, '#fff8');
  gradient.addColorStop(1, '#fff0');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}
