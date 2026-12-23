import { NeonScene } from './neonScene.js';
import { Overlay } from './overlay.js';
import { createDetector } from './detector.js';
import { loadOnce } from './loadOnce.js';
import { element } from './screens.js';
import { playHit, playLaser, playPop, playSplat } from './sound.js';
import { toScreenBox } from './targeting.js';
import { TargetTracker } from './tracker.js';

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
    fire({ stain, now }) {
      scene.throwPaint({ stain, now });
      playPop();
    },
    playHit: playSplat,
  }),
};

let detectTargets;
let current = null;
let tracker;
// What the camera sees now, in screen coordinates.
let visibleTargets = [];
let lastDetectionAt = 0;

const screenSize = () => ({ width: stage.clientWidth, height: stage.clientHeight });
const crosshair = () => ({ x: stage.clientWidth / 2, y: stage.clientHeight / 2 });
const toScreen = (target) => ({
  ...target,
  ...toScreenBox(target, { width: video.videoWidth, height: video.videoHeight }, screenSize()),
});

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

/**
 * `elapsedMs()` returns the time since it was last called; `stop()` abandons the round.
 * Touching the paint tank fires too, unless `onTankTouched` is given.
 */
export function playRound({ game, theme, elapsedMs, onFrame, onShot = () => {}, onTankTouched, onOver }) {
  const round = { game, theme, color: theme.color, onShot, onTankTouched };
  current = round;
  tracker = new TargetTracker();
  visibleTargets = [];
  scene.reset(theme.color);
  resize();

  function playFrame() {
    if (current !== round) return;
    game.advance(elapsedMs());
    const now = performance.now();
    if (now - lastDetectionAt >= DETECTION_INTERVAL_MS) {
      tracker.update(detectTargets(video, now), now);
      // Detecting blocks the page, so count from its end to leave time for drawing and taps.
      lastDetectionAt = performance.now();
    }
    visibleTargets = tracker.visibleAt(now).map(toScreen);
    const targets = visibleTargets.filter((target) => game.canHit(target));
    const aimedTarget = game.findTarget(crosshair(), targets);
    overlay.draw({
      targets,
      aimedTarget,
      caption: aimedTarget && game.describe(aimedTarget),
      crosshair: crosshair(),
      color: round.color,
      now,
    });
    scene.render({ targets: visibleTargets.map((target) => ({ ...target, key: game.stainKey(target) })), now });
    element('time').textContent = Math.ceil(game.remainingMs / 1000);
    onFrame(game);

    if (game.isOver) {
      current = null;
      onOver(game);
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
  if (current.onTankTouched && scene.isTankAt({ x: clientX, y: clientY })) current.onTankTouched();
  else pullTrigger();
}

function pullTrigger() {
  const { game, theme, onShot } = current;
  const aim = crosshair();
  const target = game.findTarget(aim, visibleTargets.filter((visible) => game.canHit(visible)));
  const shot = game.shoot(target, stage.clientHeight);
  if (!shot) return;

  const now = performance.now();
  const isHit = shot.points > 0;
  scene.kick(now);
  theme.fire({ aim, stain: isHit ? stainOn(target, aim) : null, now });
  if (isHit) {
    overlay.showHit({ position: aim, points: shot.points, hasSparks: theme.hasSparks, now });
    theme.playHit();
    navigator.vibrate?.(60);
  }
  onShot(game);
}

const stainOn = (target, { x, y }) => ({
  key: current.game.stainKey(target),
  x: (x - target.x) / target.width,
  y: (y - target.y) / target.height,
});

function resize() {
  overlay.resize(screenSize());
  scene.resize(screenSize());
}

stage.addEventListener('pointerdown', touchStage);
window.addEventListener('resize', resize);
