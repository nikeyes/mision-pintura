import { MeshBasicMaterial, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { MonsterModel } from './monsterModel.js';
import { element } from './screens.js';
import { playGiggle } from './sound.js';
import { EDITIONS, SPECIES, bodyOf } from './species.js';
import { lightUp } from './studioLight.js';

const IDLE_TURN = 0.0006;
const DRAG_TURN = 0.012;
// A finger that moves less than this only wanted to touch the monster.
const TAP_PIXELS = 8;

const canvas = element('monster-canvas');
const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
const scene = new Scene();
const camera = new PerspectiveCamera(30, 1, 0.1, 30);
const shadow = new MeshBasicMaterial({ color: '#4a3f86' });
lightUp(renderer, [scene]);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
camera.position.z = 8.5;

let model;
let isDragging = false;
let dragged = 0;
let hiccupAt = -Infinity;

/** Shows a monster that turns with the finger, until another screen comes. Only its shape, while it `isUnknown`. */
export function viewMonster(species, { edition, isUnknown }) {
  scene.overrideMaterial = isUnknown ? shadow : null;
  const isRunning = Boolean(model);
  const turn = model?.node.rotation.y ?? 0;
  model?.node.removeFromParent();
  model = new MonsterModel({ ...bodyOf(species), edition, color: SPECIES[species].color });
  model.node.rotation.y = turn;
  model.node.position.y = -0.25;
  model.node.scale.setScalar(EDITIONS[edition]?.growth ?? 1);
  scene.add(model.node);
  if (!isRunning) drawFrames();
}

function drawFrames() {
  let before = performance.now();
  (function frame() {
    if (document.body.dataset.screen !== 'monster') {
      model.node.removeFromParent();
      model = undefined;
      return;
    }
    const now = performance.now();
    if (!isDragging) model.node.rotation.y += (now - before) * IDLE_TURN;
    before = now;
    model.move(now, { puff: 0, isFleeing: now - hiccupAt < 700 });
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  })();
}

canvas.addEventListener('pointerdown', ({ pointerId }) => {
  canvas.setPointerCapture(pointerId);
  isDragging = true;
  dragged = 0;
});
canvas.addEventListener('pointermove', ({ movementX, movementY }) => {
  if (!isDragging || !model) return;
  dragged += Math.abs(movementX) + Math.abs(movementY);
  model.node.rotation.y += movementX * DRAG_TURN;
  model.node.rotation.x = Math.max(-0.7, Math.min(0.7, model.node.rotation.x + movementY * DRAG_TURN));
});
for (const end of ['pointerup', 'pointercancel']) {
  canvas.addEventListener(end, () => {
    if (isDragging && dragged < TAP_PIXELS && model) {
      hiccupAt = performance.now();
      model.hurt(hiccupAt);
      playGiggle();
    }
    isDragging = false;
  });
}
