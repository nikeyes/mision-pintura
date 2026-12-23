import {
  AdditiveBlending, AmbientLight, CanvasTexture, DirectionalLight, Group, Mesh, MeshBasicMaterial, PMREMGenerator,
  PerspectiveCamera, Scene, Shape, ShapeGeometry, SphereGeometry, Sprite, SpriteMaterial, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TANK, createBlaster } from './blaster.js';
import { splatShape } from './splat.js';

const KICK_MS = 220;
const FLIGHT_MS = 160;
const STAIN_THICKNESS = 0.025;
const MAX_STAINS_PER_TARGET = 6;
// In pixels, and as a part of the screen width: visible on a spoon without hiding a sofa.
const MIN_STAIN_RADIUS = 16;
const MAX_STAIN_RADIUS = 0.13;
const SPRAY_MS = 700;
const DROPS_PER_SHOT = 8;
// Distance from the camera to the plane where paint lands.
const MIN_TOUCH_RADIUS = 26;
const PAINT_DEPTH = 4;
const BLASTER_DEPTH = 1.75;

const splatGeometries = Array.from({ length: 8 }, (_, index) => splatGeometry(index + 1));
const dropGeometry = new SphereGeometry(0.06, 14, 10);

/** Transparent 3D layer over the camera image: the blaster and its glowing paint. */
export class NeonScene {
  #renderer;
  #scene = new Scene();
  #camera = new PerspectiveCamera(50, 1, 0.05, 20);
  #paint = new MeshBasicMaterial();
  #paintCore = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
  #glow = new SpriteMaterial({ map: glowTexture(), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.4 });
  #color;
  // Paint already thrown keeps its colour when the blaster changes to another one.
  #thrownInks = new Map();
  #blaster = createBlaster(this.#paint);
  #restPosition = new Vector3();
  #aim = new Vector3(0, 0, -PAINT_DEPTH);
  // For each target key, the paint stuck to it. Positions and sizes are relative to the target's box.
  #stains = new Map();
  #stainNodes = [];
  #size = { width: 1, height: 1 };
  #moving = [];
  #kickedAt = -Infinity;
  // The image only changes while something moves, so most frames need no drawing.
  #needsDrawing = true;

  constructor(canvas) {
    this.#renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const environment = new PMREMGenerator(this.#renderer).fromScene(new RoomEnvironment(), 0.04);
    this.#scene.environment = environment.texture;
    this.#scene.environmentIntensity = 0.5;
    const sun = new DirectionalLight(0xffffff, 1.5);
    sun.position.set(-2, 4, 3);
    this.#scene.add(sun, new AmbientLight(0xffffff, 0.25));

    this.#blaster.scale.setScalar(0.6);
    this.#blaster.add(this.#glowSprite(1.3, [0, 0.4, 0.12]), this.#glowSprite(0.8, [0, 0, -0.95]));
    this.#scene.add(this.#blaster);
  }

  setColor(color) {
    if (color === this.#color) return;
    this.#color = color;
    this.#paint.color.set(color);
    this.#glow.color.set(color);
    this.#needsDrawing = true;
  }

  reset(color) {
    this.setColor(color);
    this.#moving.splice(0).forEach(({ node }) => this.#scene.remove(node));
    this.#stains.clear();
    this.#kickedAt = -Infinity;
    this.#needsDrawing = true;
  }

  resize({ width, height }) {
    this.#size = { width, height };
    this.#needsDrawing = true;
    this.#renderer.setSize(width, height, false);
    this.#camera.aspect = width / height;
    this.#camera.fov = width < height ? 56 : 44;
    this.#camera.updateProjectionMatrix();
    const visible = this.#visibleHalfSize(BLASTER_DEPTH);
    this.#restPosition.set(Math.min(visible.x * 0.6, 0.8), -visible.y * 0.6, -BLASTER_DEPTH);
    this.#poseBlaster(0);
  }

  kick(now) {
    this.#kickedAt = now;
    this.#needsDrawing = true;
  }

  muzzlePosition() {
    return this.#toScreen(this.#muzzle());
  }

  isTankAt({ x, y }) {
    const center = this.#blaster.localToWorld(TANK.center.clone());
    const top = center.clone().add(new Vector3(0, TANK.radius * this.#blaster.scale.y, 0));
    const middle = this.#toScreen(center);
    const radius = Math.max(MIN_TOUCH_RADIUS, middle.y - this.#toScreen(top).y);
    return Math.hypot(x - middle.x, y - middle.y) <= radius;
  }

  /** `stain` tells where the paint sticks: { key, x, y }, with x and y from 0 to 1 inside the target's box. */
  throwPaint({ stain, now }) {
    const from = this.#muzzle();
    for (let drop = 0; drop < DROPS_PER_SHOT; drop += 1) {
      const to = this.#aim.clone().add(new Vector3(spread(0.15), spread(0.15), 0));
      this.#animate(this.#createDrop(1.2 - drop * 0.1), now + drop * 12, FLIGHT_MS, (node, progress) => {
        node.position.lerpVectors(from, to, progress);
        node.position.y += Math.sin(progress * Math.PI) * 0.12;
      });
    }
    if (stain) {
      this.#stick(stain, now + FLIGHT_MS);
      this.#splash(now + FLIGHT_MS);
    }
  }

  /** `targets` are the boxes visible on the screen, each with the key of the paint it carries. */
  render({ targets, now }) {
    const hasStains = this.#placeStains(targets, now);
    if (!this.#needsDrawing && !hasStains) return;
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
    this.#renderer.render(this.#scene, this.#camera);
    // Stains that have just disappeared need one more drawing to be erased.
    this.#needsDrawing = kick > 0 || this.#moving.length > 0 || hasStains;
  }

  #stick({ key, x, y }, startsAt) {
    const stain = {
      x,
      y,
      startsAt,
      size: 0.26 + Math.random() * 0.08,
      largest: MAX_STAIN_RADIUS * (0.75 + Math.random() * 0.25),
      rotation: Math.random() * Math.PI * 2,
      geometry: splatGeometries[Math.floor(Math.random() * splatGeometries.length)],
      ink: this.#thrownInk(),
    };
    this.#stains.set(key, [...(this.#stains.get(key) ?? []), stain].slice(-MAX_STAINS_PER_TARGET));
  }

  /** Moves the stains to where their targets are now. Returns whether any is visible. */
  #placeStains(targets, now) {
    const placements = targets
      .flatMap((target) => (this.#stains.get(target.key) ?? []).map((stain) => ({ target, stain })))
      .filter(({ stain }) => now >= stain.startsAt)
      .sort((a, b) => a.stain.startsAt - b.stain.startsAt);

    while (this.#stainNodes.length < placements.length) this.#stainNodes.push(this.#createStainNode());
    this.#stainNodes.forEach((node, index) => {
      node.group.visible = index < placements.length;
      if (node.group.visible) this.#placeStain(node, placements[index], index, now);
    });
    return placements.length > 0;
  }

  #placeStain({ group, body, core, glow }, { target, stain }, order, now) {
    const depth = PAINT_DEPTH - order * STAIN_THICKNESS;
    const visible = this.#visibleHalfSize(depth);
    const { width, height } = this.#size;
    group.position.set(
      (((target.x + stain.x * target.width) / width) * 2 - 1) * visible.x,
      (1 - ((target.y + stain.y * target.height) / height) * 2) * visible.y,
      -depth,
    );
    group.rotation.z = stain.rotation;
    const age = now - stain.startsAt;
    const wobble = 1 + Math.sin(Math.min(1, age / 350) * 9) * 0.12 * Math.max(0, 1 - age / 350);
    const radius = Math.max(
      MIN_STAIN_RADIUS,
      Math.min(stain.size * Math.min(target.width, target.height), stain.largest * Math.min(width, height)),
    );
    group.scale.setScalar(((radius / height) * 2 * visible.y) * Math.min(1, age / 100) * wobble);
    body.geometry = stain.geometry;
    core.geometry = stain.geometry;
    body.material = stain.ink.paint;
    glow.material = stain.ink.glow;
  }

  #createStainNode() {
    const group = new Group();
    const body = new Mesh(splatGeometries[0], this.#paint);
    const core = new Mesh(splatGeometries[0], this.#paintCore);
    core.scale.setScalar(0.5);
    core.position.z = 0.04;
    const glow = this.#glowSprite(3.4, [0, 0, -0.02]);
    group.add(glow, body, core);
    this.#scene.add(group);
    return { group, body, core, glow };
  }

  #splash(startsAt) {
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

  #createDrop(size) {
    const drop = new Mesh(dropGeometry, this.#thrownInk().paint);
    drop.scale.setScalar(size);
    return drop;
  }

  #glowSprite(size, position) {
    const sprite = new Sprite(this.#glow);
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
