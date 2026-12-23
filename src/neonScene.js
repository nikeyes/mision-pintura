import {
  AdditiveBlending, AmbientLight, CanvasTexture, DirectionalLight, Group, Mesh, MeshBasicMaterial, PMREMGenerator,
  PerspectiveCamera, Scene, Shape, ShapeGeometry, SphereGeometry, Sprite, SpriteMaterial, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createBlaster } from './blaster.js';
import { splatShape } from './splat.js';

const KICK_MS = 220;
const FLIGHT_MS = 160;
const STAIN_MS = 2600;
const SPRAY_MS = 700;
const DROPS_PER_SHOT = 8;
// Distance from the camera to the plane where paint lands.
const PAINT_DEPTH = 4;
const BLASTER_DEPTH = 1.75;

// Paint creeps in from the edges, never over the middle where players aim. From -1 to 1 on each axis.
const EDGE_STAINS = [
  [-1, -0.88], [1, 0.16], [-1, 0.2], [-0.4, -1], [1, -0.24], [-1, -0.36], [0.24, -1], [-1, 0.56], [1, 0.52], [-0.84, -1],
];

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
  #blaster = createBlaster(this.#paint);
  #restPosition = new Vector3();
  #aim = new Vector3(0, 0, -PAINT_DEPTH);
  #edgeStains;
  #moving = [];
  #kickedAt = -Infinity;
  #inkLevel = 0;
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
    this.#edgeStains = EDGE_STAINS.map((_, index) => this.#createStain(index % splatGeometries.length));
    this.#scene.add(this.#blaster, ...this.#edgeStains);
  }

  reset(color) {
    this.#paint.color.set(color);
    this.#glow.color.set(color);
    this.#moving.splice(0).forEach(({ node }) => this.#scene.remove(node));
    this.#kickedAt = -Infinity;
    this.#needsDrawing = true;
  }

  resize({ width, height }) {
    this.#needsDrawing = true;
    this.#renderer.setSize(width, height, false);
    this.#camera.aspect = width / height;
    this.#camera.fov = width < height ? 56 : 44;
    this.#camera.updateProjectionMatrix();
    const visible = this.#visibleHalfSize(BLASTER_DEPTH);
    this.#restPosition.set(Math.min(visible.x * 0.6, 0.8), -visible.y * 0.6, -BLASTER_DEPTH);
    this.#poseBlaster(0);
    const edges = this.#visibleHalfSize(PAINT_DEPTH);
    this.#edgeStains.forEach((stain, index) => {
      const [x, y] = EDGE_STAINS[index];
      stain.position.set(x * edges.x, y * edges.y, -PAINT_DEPTH - 0.3);
    });
  }

  kick(now) {
    this.#kickedAt = now;
    this.#needsDrawing = true;
  }

  muzzlePosition() {
    const { width, height } = this.#renderer.domElement.getBoundingClientRect();
    const { x, y } = this.#muzzle().project(this.#camera);
    return { x: ((x + 1) / 2) * width, y: ((1 - y) / 2) * height };
  }

  throwPaint({ leavesStain, now }) {
    const from = this.#muzzle();
    for (let drop = 0; drop < DROPS_PER_SHOT; drop += 1) {
      const to = this.#aim.clone().add(new Vector3(spread(0.15), spread(0.15), 0));
      this.#animate(this.#createDrop(1.2 - drop * 0.1), now + drop * 12, FLIGHT_MS, (node, progress) => {
        node.position.lerpVectors(from, to, progress);
        node.position.y += Math.sin(progress * Math.PI) * 0.12;
      });
    }
    if (leavesStain) this.#splash(now + FLIGHT_MS);
  }

  render({ inkLevel, now }) {
    if (!this.#needsDrawing && inkLevel === this.#inkLevel) return;
    this.#inkLevel = inkLevel;
    const kick = Math.max(0, 1 - (now - this.#kickedAt) / KICK_MS);
    this.#poseBlaster(kick);
    this.#edgeStains.forEach((stain, index) => {
      const growth = Math.min(1, Math.max(0, (inkLevel - index / EDGE_STAINS.length) * 5));
      stain.visible = growth > 0;
      stain.scale.setScalar(growth * 0.45);
    });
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
    this.#needsDrawing = kick > 0 || this.#moving.length > 0;
  }

  #splash(startsAt) {
    const size = 0.42 + Math.random() * 0.18;
    const stain = this.#createStain(Math.floor(Math.random() * splatGeometries.length));
    stain.position.copy(this.#aim).add(new Vector3(spread(0.12), spread(0.12), Math.random() * 0.05));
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

  #createStain(shape) {
    const stain = new Group();
    const core = new Mesh(splatGeometries[shape], this.#paintCore);
    core.scale.setScalar(0.5);
    core.position.z = 0.04;
    stain.add(this.#glowSprite(3.4, [0, 0, -0.02]), new Mesh(splatGeometries[shape], this.#paint), core);
    return stain;
  }

  #createDrop(size) {
    const drop = new Mesh(dropGeometry, this.#paint);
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
