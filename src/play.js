import { NeonScene } from './neonScene.js';
import { Overlay } from './overlay.js';
import { createDetector } from './detector.js';
import { loadOnce } from './loadOnce.js';
import { element } from './screens.js';
import { playHit, playLaser, playPop, playSplat } from './sound.js';
import { toScreenBox } from './targeting.js';

const DETECTION_INTERVAL_MS = 80;

const video = element('camera');
const stage = element('stage');
const overlay = new Overlay(element('overlay'));
const scene = new NeonScene(element('scene'));

export const THEMES = {
  laser: {
    color: '#ff2bd6',
    hasSparks: true,
    fire({ aim, now }) {
      overlay.showBeam(scene.muzzlePosition(), aim, now);
      playLaser();
    },
    playHit,
  },
  paint: (color) => ({
    color,
    hasSparks: false,
    fire({ isHit, now }) {
      scene.throwPaint({ leavesStain: isHit, now });
      playPop();
    },
    playHit: playSplat,
  }),
};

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

/** `elapsedMs()` returns the time since it was last called; `stop()` abandons the round. */
export function playRound({ game, theme, elapsedMs, inkLevel = () => 0, onFrame, onShot = () => {}, onOver }) {
  const round = { game, theme, onShot };
  current = round;
  detections = [];
  scene.reset(theme.color);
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
    const aimedTarget = game.findTarget(crosshair(), targets);
    overlay.draw({
      targets,
      aimedTarget,
      caption: aimedTarget && game.describe(aimedTarget),
      crosshair: crosshair(),
      color: theme.color,
      now,
    });
    scene.render({ inkLevel: inkLevel(), now });
    element('time').textContent = Math.ceil(game.remainingMs / 1000);
    onFrame(game);

    if (game.isOver) {
      current = null;
      onOver(game);
    } else requestAnimationFrame(playFrame);
  }
  playFrame();
  return { stop: () => { if (current === round) current = null; } };
}

function pullTrigger() {
  if (!current) return;
  const { game, theme, onShot } = current;
  const aim = crosshair();
  const shot = game.shoot(game.findTarget(aim, targetsOnScreen(game)), stage.clientHeight);
  if (!shot) return;

  const now = performance.now();
  const isHit = shot.points > 0;
  scene.kick(now);
  theme.fire({ aim, isHit, now });
  if (isHit) {
    overlay.showHit({ position: aim, points: shot.points, hasSparks: theme.hasSparks, now });
    theme.playHit();
    navigator.vibrate?.(60);
  }
  onShot(game);
}

function resize() {
  overlay.resize(screenSize());
  scene.resize(screenSize());
}

stage.addEventListener('pointerdown', pullTrigger);
window.addEventListener('resize', resize);
