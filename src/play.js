import { NeonScene } from './neonScene.js';
import { Overlay } from './overlay.js';
import { createDetector } from './detector.js';
import { loadOnce } from './loadOnce.js';
import { element } from './screens.js';
import { playPop, playSplat } from './sound.js';
import { findTargetAt, toScreenBox } from './targeting.js';

const DETECTION_INTERVAL_MS = 80;

const video = element('camera');
const stage = element('stage');
const overlay = new Overlay(element('overlay'));
const scene = new NeonScene(element('scene'));

let detectTargets;
let current = null;
let detections = [];
let lastDetectionAt = 0;

const screenSize = () => ({ width: stage.clientWidth, height: stage.clientHeight });
const crosshair = () => ({ x: stage.clientWidth / 2, y: stage.clientHeight / 2 });
const targetsOnScreen = (game) =>
  detections.filter((detection) => game.canHit(detection)).map((detection) => ({
    label: detection.label,
    ...toScreenBox(detection, { width: video.videoWidth, height: video.videoHeight }, screenSize()),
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
export function playRound({ game, color: firstColor, elapsedMs, onFrame, onShot, onTankTouched, onOver }) {
  const round = { game, color: firstColor, onShot, onTankTouched };
  current = round;
  detections = [];
  scene.reset(firstColor);
  resize();

  function playFrame() {
    if (current !== round) return;
    game.advance(elapsedMs());
    const now = performance.now();
    if (now - lastDetectionAt >= DETECTION_INTERVAL_MS) {
      detections = detectTargets(video, now);
      // Detecting blocks the page, so count from its end to leave time for drawing and taps.
      lastDetectionAt = performance.now();
    }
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

function touchStage({ clientX, clientY }) {
  if (!current) return;
  if (scene.isTankAt({ x: clientX, y: clientY })) current.onTankTouched();
  else pullTrigger();
}

function pullTrigger() {
  const { game, onShot } = current;
  const aim = crosshair();
  const points = game.shoot(findTargetAt(aim, targetsOnScreen(game)));
  if (points === null) return;

  const now = performance.now();
  const isHit = points > 0;
  scene.throwPaint({ isHit, now });
  playPop();
  if (isHit) {
    overlay.showHit({ position: aim, points, now });
    playSplat();
    navigator.vibrate?.(60);
  }
  onShot(game);
}

function resize() {
  overlay.resize(screenSize());
  scene.resize(screenSize());
}

stage.addEventListener('pointerdown', touchStage);
window.addEventListener('resize', resize);
