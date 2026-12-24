import { NeonScene } from './neonScene.js';
import { Overlay } from './overlay.js';
import { seenAgain } from './detections.js';
import { createDetector } from './detector.js';
import { loadOnce } from './loadOnce.js';
import { element } from './screens.js';
import { playPop, playSplat } from './sound.js';
import { aimedSquareInVideo, findTargetAt, toScreenBox } from './targeting.js';

const video = element('camera');
const stage = element('stage');
const overlay = new Overlay(element('overlay'));
const scene = new NeonScene(element('scene'));

let detectTargets;
let current = null;
let detections = [];

const screenSize = () => ({ width: stage.clientWidth, height: stage.clientHeight });
const crosshair = () => ({ x: stage.clientWidth / 2, y: stage.clientHeight / 2 });
const targetsOnScreen = (game) =>
  detections.filter((detection) => game.canHit(detection)).map((detection) => ({
    label: detection.label,
    ...toScreenBox(detection, screenSize()),
  }));

const loadDetector = loadOnce(createDetector);

export async function preparePlay() {
  [detectTargets] = await Promise.all([loadDetector(), openCamera()]);
}

async function openCamera() {
  if (video.srcObject?.active) return;
  video.srcObject = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
  });
  await video.play();
}

export function closeCamera() {
  video.srcObject?.getTracks().forEach((track) => track.stop());
  video.srcObject = null;
}

/** `elapsedMs()` returns the time since it was last called; `stop()` abandons the round. */
export function playRound({ game, color: firstColor, elapsedMs, onFrame, onScore, onTankTouched, onOver }) {
  const round = { game, color: firstColor, onScore, onTankTouched };
  current = round;
  detections = [];
  scene.reset(firstColor);
  resize();

  function playFrame() {
    if (current !== round) return;
    game.advance(elapsedMs());
    const now = performance.now();
    const targets = targetsOnScreen(game);
    const aimedTarget = findTargetAt(crosshair(), targets);
    overlay.draw({
      targets,
      aimedTarget,
      caption: aimedTarget && game.describe(aimedTarget),
      crosshair: crosshair(),
      color: round.color,
      now,
    });
    scene.render(now);
    element('time').textContent = Math.ceil(game.remainingMs / 1000);
    onFrame();

    if (game.isOver) {
      current = null;
      onOver();
    } else requestAnimationFrame(playFrame);
  }
  playFrame();
  keepDetecting(round).catch(console.error);
  return {
    stop() {
      if (current === round) current = null;
    },
    setColor(color) {
      round.color = color;
      scene.setColor(color);
    },
  };
}

/** Detecting is slower than drawing, so it goes at its own pace. */
async function keepDetecting(round) {
  let previous = [];
  while (current === round) {
    const square = aimedSquareInVideo({ width: video.videoWidth, height: video.videoHeight }, screenSize());
    const seen = await detectTargets(video, square);
    if (current !== round) return;
    detections = seenAgain(seen, previous);
    previous = seen;
  }
}

function touchStage({ clientX, clientY }) {
  if (!current) return;
  if (scene.isTankAt({ x: clientX, y: clientY })) current.onTankTouched();
  else pullTrigger();
}

function pullTrigger() {
  const { game, onScore } = current;
  const aim = crosshair();
  const target = findTargetAt(aim, targetsOnScreen(game));
  const points = game.shoot(target);
  if (points === null) return;

  const now = performance.now();
  const isHit = points > 0;
  scene.throwPaint({ isHit, now });
  playPop();
  if (target) overlay.showMessage({ position: aim, text: isHit ? `+${points}` : 'No es eso', now });
  if (isHit) {
    playSplat();
    navigator.vibrate?.(60);
  }
  onScore();
}

function resize() {
  overlay.resize(screenSize());
  scene.resize(screenSize());
}

stage.addEventListener('pointerdown', touchStage);
window.addEventListener('resize', resize);
