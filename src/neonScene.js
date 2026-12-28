import {
  AdditiveBlending, CanvasTexture, CylinderGeometry, DoubleSide, Euler, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  PerspectiveCamera, Scene, Shape, ShapeGeometry, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, Vector3, WebGLRenderer,
} from 'three';
import { TANK, createBlaster } from './blaster.js';
import { alignTo, directionOf, eyeFrom, verticalFov } from './eye.js';
import { MonsterModel } from './monsterModel.js';
import { RAINBOW } from './species.js';
import { splatShape } from './splat.js';
import { lightUp } from './studioLight.js';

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
const SWELL_MS = 280;
const BURST_MS = 1100;
const CHUNKS_PER_MONSTER = 22;
const SPIT_MS = 380;
const TRAIL_EVERY_MS = 35;
const TRAIL_MS = 1100;
const SLIME_MS = 6000;

const splatGeometries = Array.from({ length: 8 }, (_, index) => splatGeometry(index + 1));
const dropGeometry = new SphereGeometry(0.06, 14, 10);
const stringGeometry = new CylinderGeometry(0.012, 0.012, 1, 6);
const stringMaterial = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
const UP = new Vector3(0, 1, 0);
const boomerangGeometry = new TorusGeometry(0.22, 0.06, 10, 24, Math.PI * 0.8);
/** These burst into paint of all colours. */
const CONFETTI_LOOKS = ['dragon', 'rainbow', 'baby', 'donut', 'poo', 'diamond', 'gift', 'parrot', 'genie', 'toothFairy'];
/** What some leave behind them in the air. */
const LINE_COLORS = { snail: undefined, pencil: '#ff2bd6', toiletPaper: '#ffffff' };

/** Transparent 3D layer over the camera image: the monster in the room, and the blaster and its paint in front. */
export class NeonScene {
  #renderer;
  #scene = new Scene();
  #camera = new PerspectiveCamera(50, 1, 0.05, 20);
  // The room around the player, where the camera turns like the phone.
  #room = new Scene();
  #eye = new PerspectiveCamera(65, 1, 0.1, 20);
  #align;
  #monsters = new Map();
  // By the monster at the loose end.
  #strings = new Map();
  #trailedAt = -Infinity;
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
    this.#renderer.autoClear = false;
    lightUp(this.#renderer, [this.#scene, this.#room]);
    this.#blaster.node.scale.setScalar(0.6);
    this.#blaster.node.add(this.#glowSprite(1.3, [0, 0.4, 0.12]), this.#glowSprite(0.8, [0, 0, -0.95]));
    this.#scene.add(this.#blaster.node);
  }

  setColor(color) {
    if (color === this.#color) return;
    this.#color = color;
    this.#paint.color.set(color);
    this.#glow.color.set(color);
  }

  /** The way the phone is turned now becomes the front of the room. */
  reset({ color, weapon }, phoneTurn, screenAngle) {
    this.#align = alignTo(eyeFrom(phoneTurn, screenAngle));
    this.setColor(color);
    this.#blaster.carry(weapon);
    this.#moving.splice(0).forEach(({ node }) => node.removeFromParent());
    for (const id of this.#monsters.keys()) this.#removeMonster(id);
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

  /** Turns the view without a phone, to where `turnEye` would say that it looks. */
  faceTo({ yaw, pitch }) {
    this.#eye.quaternion.setFromEuler(new Euler(pitch, yaw, 0, 'YXZ'));
  }

  placeMonsters(monsters, now) {
    for (const id of this.#monsters.keys()) if (!monsters.some((monster) => monster.id === id)) this.#removeMonster(id);
    const isTrailTime = now - this.#trailedAt > TRAIL_EVERY_MS;
    if (isTrailTime) this.#trailedAt = now;
    for (const monster of monsters) {
      if (!this.#monsters.has(monster.id)) this.#addMonster(monster);
      const model = this.#monsters.get(monster.id);
      placeInRoom(model.node, monster);
      model.move(now, monster);
      if (isTrailTime && (monster.isFleeing || monster.visibility !== undefined || monster.look === 'croquette')) this.#leaveTrail(model.node, monster, now);
      if (isTrailTime && monster.look in LINE_COLORS) this.#leaveLine(model.node, LINE_COLORS[monster.look] ?? monster.color, now);
    }
    for (const { id, tiedTo } of monsters) if (tiedTo) this.#tie(id, tiedTo);
  }

  hurtMonster({ id }, now) {
    this.#monsters.get(id)?.hurt(now);
  }

  /** The monster swells and trembles until it bursts into paint. */
  burstMonster(monster, now) {
    const model = this.#monsters.get(monster.id) ?? this.#addMonster(monster);
    this.#monsters.delete(monster.id);
    this.#untie(monster.id);
    placeInRoom(model.node, monster);
    const [position, scale, quaternion] = [model.node.position, model.node.scale, model.node.quaternion].map((part) => part.clone());
    model.hurt(now);
    this.#animate(model.node, now, SWELL_MS, (node, progress) => {
      model.move(now + progress * SWELL_MS, { puff: progress, isFleeing: false });
      node.scale.copy(scale).multiplyScalar(1 + progress * 0.35);
    }, this.#room);

    const inks = monsterInks(monster.color);
    const isConfetti = CONFETTI_LOOKS.includes(monster.look) || monster.edition === 'shiny';
    const stain = new Mesh(splatGeometries[Math.floor(Math.random() * splatGeometries.length)], inks.flat);
    stain.position.copy(position);
    stain.quaternion.copy(quaternion);
    this.#animate(stain, now + SWELL_MS, BURST_MS, (node, progress) => {
      node.scale.setScalar(scale.x * 1.9 * Math.min(1, progress * 6) * Math.min(1, (1 - progress) * 2.5));
    }, this.#room);
    for (let chunk = 0; chunk < CHUNKS_PER_MONSTER; chunk += 1) {
      const flight = new Vector3(spread(1), spread(1) + 0.6, spread(1)).multiplyScalar(2.4);
      const size = scale.x * (2 + Math.random() * 3);
      const piece = new Mesh(dropGeometry, isConfetti ? monsterInks(RAINBOW[chunk % RAINBOW.length]).shiny : inks.shiny);
      this.#animate(piece, now + SWELL_MS, BURST_MS, (node, progress) => {
        const seconds = (progress * BURST_MS) / 1000;
        node.position.copy(position).addScaledVector(flight, seconds);
        node.position.y -= 4 * seconds ** 2;
        node.scale.setScalar(size * (1 - progress ** 3));
      }, this.#room);
    }
  }

  /** Throws slime from the monster to the screen, and calls `onArrival` when it gets there. */
  spit(monster, now, onArrival) {
    const ball = new Mesh(dropGeometry, monsterInks(monster.spitColor).shiny);
    const from = placeInRoom(ball, monster).position.clone();
    const front = new Vector3(0, 0, -0.4);
    this.#animate(ball, now, SPIT_MS, (node, progress) => {
      node.position.lerpVectors(from, front.clone().applyQuaternion(this.#eye.quaternion), progress);
      node.scale.setScalar(4);
    }, this.#room, onArrival);
  }

  #tie(id, tiedTo) {
    const [from, to] = [id, tiedTo].map((end) => this.#monsters.get(end)?.node.position);
    if (!to) return;
    if (!this.#strings.has(id)) {
      this.#strings.set(id, new Mesh(stringGeometry, stringMaterial));
      this.#room.add(this.#strings.get(id));
    }
    const string = this.#strings.get(id);
    const way = to.clone().sub(from);
    string.position.copy(from).addScaledVector(way, 0.5);
    string.scale.y = way.length();
    string.quaternion.setFromUnitVectors(UP, way.normalize());
  }

  #addMonster(monster) {
    const { id } = monster;
    const model = new MonsterModel(monster);
    this.#room.add(model.node);
    this.#monsters.set(id, model);
    return model;
  }

  #removeMonster(id) {
    this.#monsters.get(id).node.removeFromParent();
    this.#monsters.delete(id);
    this.#untie(id);
  }

  #untie(id) {
    this.#strings.get(id)?.removeFromParent();
    this.#strings.delete(id);
  }

  #leaveTrail({ position, scale }, { color }, now) {
    const drop = new Mesh(dropGeometry, monsterInks(color).shiny);
    const from = position.clone().add(new Vector3(spread(0.2), spread(0.2), 0));
    const size = scale.x * (4 + Math.random() * 3);
    this.#animate(drop, now, TRAIL_MS, (node, progress) => {
      node.position.copy(from);
      node.position.y -= progress ** 2 * 0.8;
      node.scale.setScalar(size * (1 - progress));
    }, this.#room);
  }

  /** The way of a snail or a pencil, that stays in the air for a long time. */
  #leaveLine({ position, scale }, color, now) {
    const drop = new Mesh(dropGeometry, monsterInks(color).shiny);
    const from = position.clone().multiplyScalar(1.05).add(new Vector3(0, -scale.x * 0.95, 0));
    const size = scale.x * (2.5 + Math.random() * 2.5);
    this.#animate(drop, now, SLIME_MS, (node, progress) => {
      node.position.copy(from);
      node.scale.set(size, size * 0.6, size).multiplyScalar(Math.min(1, (1 - progress) * 3));
    }, this.#room);
  }

  isTankAt({ x, y }) {
    const center = this.#blaster.node.localToWorld(TANK.center.clone());
    const top = center.clone().add(new Vector3(0, TANK.radius * this.#blaster.node.scale.y, 0));
    const middle = this.#toScreen(center);
    const radius = Math.max(MIN_TOUCH_RADIUS, middle.y - this.#toScreen(top).y);
    return Math.hypot(x - middle.x, y - middle.y) <= radius;
  }

  throwPaint({ isHit, now, drops, spread: width, returnsMs }) {
    this.#kickedAt = now;
    const from = this.#muzzle();
    if (returnsMs) this.#throwBoomerang(from, now, FLIGHT_MS + returnsMs);
    for (let drop = 0; drop < DROPS_PER_SHOT; drop += 1) {
      const to = this.#aim.clone().add(new Vector3(spread(width), spread(width), 0));
      this.#animate(this.#createDrop(drops * (1.2 - drop * 0.1)), now + drop * 12, FLIGHT_MS, (node, progress) => {
        node.position.lerpVectors(from, to, progress);
        node.position.y += Math.sin(progress * Math.PI) * 0.12;
      });
    }
    if (isHit) this.#splash(now + FLIGHT_MS, Math.max(1, drops * 0.8));
  }

  /** It spins to the crosshair, waits there and comes back. */
  #throwBoomerang(from, now, durationMs) {
    const boomerang = new Mesh(boomerangGeometry, this.#thrownInk().paint);
    this.#animate(boomerang, now, durationMs, (node, progress) => {
      const away = Math.min(1, Math.sin(progress * Math.PI) * 1.6);
      node.position.lerpVectors(from, this.#aim, away);
      node.position.x += Math.sin(progress * Math.PI * 2) * 0.5;
      node.rotation.z = progress * 40;
    });
  }

  /** The paint of a shot that comes back. */
  paintAgain(now) {
    this.#splash(now, 1);
  }

  render(now) {
    const kick = Math.max(0, 1 - (now - this.#kickedAt) / KICK_MS);
    this.#poseBlaster(kick);
    this.#moving = this.#moving.filter((item) => {
      const progress = (now - item.startsAt) / item.durationMs;
      if (progress >= 1) {
        item.node.removeFromParent();
        item.onEnd?.();
        return false;
      }
      item.node.visible = progress >= 0;
      if (progress >= 0) item.move(item.node, progress);
      return true;
    });
    this.#renderer.clear();
    this.#renderer.render(this.#room, this.#eye);
    this.#renderer.clearDepth();
    this.#renderer.render(this.#scene, this.#camera);
  }

  #splash(startsAt, scale) {
    // Push earlier paint back so the newest stain is always on top.
    for (const { node } of this.#moving) if (node.parent === this.#scene) node.position.z -= STAIN_THICKNESS;
    const size = scale * (0.42 + Math.random() * 0.18);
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

  #animate(node, startsAt, durationMs, move, scene = this.#scene, onEnd = undefined) {
    node.visible = false;
    scene.add(node);
    this.#moving.push({ node, startsAt, durationMs, move, onEnd });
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
    const blaster = this.#blaster.node;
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
    return this.#blaster.node.localToWorld(new Vector3(0, 0, -1));
  }

  #visibleHalfSize(depth) {
    const y = Math.tan((this.#camera.fov * Math.PI) / 360) * depth;
    return { x: y * this.#camera.aspect, y };
  }
}

/** What comes to the player has its own `distance`. */
function placeInRoom(node, { yaw, pitch, radius, distance = MONSTER_DISTANCE }) {
  node.position.setFromSphericalCoords(distance, Math.PI / 2 - pitch, yaw + Math.PI);
  node.scale.setScalar(Math.max(0.001, Math.sin(radius) * distance));
  node.lookAt(0, 0, 0);
  return node;
}

const inksOfMonsters = {};

const monsterInks = (color) => (inksOfMonsters[color] ??= {
  flat: new MeshBasicMaterial({ color, side: DoubleSide }),
  shiny: new MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.5, roughness: 0.15, clearcoat: 1 }),
});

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
