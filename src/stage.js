import { phoneTurn } from './motionSensor.js';
import { NeonScene } from './neonScene.js';
import { Overlay } from './overlay.js';
import { PlayerError } from './playerError.js';
import { element } from './screens.js';
import { Slime } from './slime.js';
import { playPop, playSplat } from './sound.js';
import { RAINBOW } from './species.js';
import { WEAPONS, createTrigger } from './weapons.js';

const CAMERA_CHECK_MS = 1000;
const FIRST_IMAGE_MS = 5000;

const video = element('camera');
const stage = element('stage');
export const overlay = new Overlay(element('overlay'));
export const scene = new NeonScene(element('scene'));
export const slime = new Slime(element('slime'));

// The round being played: { pullTrigger, onTankTouched }.
let current;
let blaster;
let trigger;
let finger;
let isPressed = false;
let rainbowShots = 0;

export const stageSize = () => ({ width: stage.clientWidth, height: stage.clientHeight });
export const crosshair = () => ({ x: stage.clientWidth / 2, y: stage.clientHeight / 2 });
export const turnEye = () => scene.turnEye(phoneTurn(), screenAngle());
const screenAngle = () => screen.orientation?.angle ?? 0;

export async function openCamera() {
  if (video.srcObject) return;
  try {
    await startCamera();
  } catch (error) {
    closeCamera(); // So that the next try starts again.
    throw error;
  }
  watchCamera();
}

async function startCamera() {
  const previous = video.srcObject;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
  });
  if (video.srcObject !== previous) { // The player left while the camera was opening.
    stop(stream);
    return;
  }
  video.srcObject = stream;
  await Promise.race([video.play(), noImage()]);
}

/** Without images, for example because another tab has the camera, `play` would wait forever. */
const noImage = () => new Promise((_, reject) => {
  setTimeout(reject, FIRST_IMAGE_MS, new PlayerError('La cámara no da imagen. Cierra otras pestañas o aplicaciones que la usen y prueba otra vez.'));
});

const stop = (stream) => stream?.getTracks().forEach((track) => track.stop());

/** Phones may cut the camera, for example when they lock or another app uses it, so open it again when the image stops. */
async function watchCamera() {
  let imagesBefore;
  while (video.srcObject) {
    await new Promise((resolve) => { setTimeout(resolve, CAMERA_CHECK_MS); });
    const images = video.getVideoPlaybackQuality().totalVideoFrames;
    const hasStopped = images === imagesBefore;
    imagesBefore = images;
    if (!hasStopped || !video.srcObject || document.hidden) continue;
    stop(video.srcObject);
    await startCamera().catch(console.error);
  }
}

export function closeCamera() {
  stop(video.srcObject);
  video.srcObject = null;
}

/** Starts a round with the phone aiming at its front, and calls `playFrame` until the round is left. */
export function enterStage(round, { color, weapon = 'classic', playFrame }) {
  current = round;
  blaster = WEAPONS[weapon];
  trigger = createTrigger(blaster);
  isPressed = false;
  slime.clear();
  scene.reset({ color, weapon }, phoneTurn(), screenAngle());
  resize();
  (function frame() {
    if (current !== round) return;
    if (isPressed && blaster.isAutomatic) round.pullTrigger();
    playFrame(performance.now());
    requestAnimationFrame(frame);
  })();
}

export function leaveStage(round) {
  if (current === round) current = undefined;
}

export const isOnStage = (round) => current === round;

/** Throws paint and returns whether it could, because the blaster needs a moment between shots. */
export function firePaint({ isHit }) {
  const now = performance.now();
  if (!trigger.fire(now)) return false;
  if (blaster.isRainbow) scene.setColor(RAINBOW[rainbowShots++ % RAINBOW.length]);
  scene.throwPaint({ isHit, now, ...blaster });
  playPop();
  if (isHit) feelHit();
  return true;
}

/** The hit of a shot that comes back. */
export function paintAgain() {
  scene.paintAgain(performance.now());
  feelHit();
}

function feelHit() {
  playSplat();
  navigator.vibrate?.(60);
}

/** From 0 to 1, how ready the blaster is to shoot again. */
export const blasterCharge = (now) => trigger.charge(now);

/** Copies the square of the camera image around the crosshair, as wide as the screen. */
export function squareInCrosshair(side) {
  const { videoWidth, videoHeight } = video;
  const { width, height } = stageSize();
  const scale = Math.max(width / videoWidth, height / videoHeight);
  const square = Math.min(width, height) / scale;
  const [x, y] = [(videoWidth - square) / 2, (videoHeight - square) / 2];
  return createImageBitmap(video, x, y, square, square, { resizeWidth: side, resizeHeight: side });
}

function touchStage({ clientX, clientY }) {
  if (!current) return;
  finger = { x: clientX, y: clientY };
  if (current.onTankTouched && scene.isTankAt(finger)) current.onTankTouched();
  else {
    isPressed = true;
    current.pullTrigger();
  }
}

function rubStage({ clientX, clientY, buttons }) {
  if (!buttons || !finger) return;
  const from = finger;
  finger = { x: clientX, y: clientY };
  slime.rub(from, finger);
}

function resize() {
  overlay.resize(stageSize());
  scene.resize(stageSize(), { width: video.videoWidth, height: video.videoHeight });
}

stage.addEventListener('pointerdown', touchStage);
stage.addEventListener('pointermove', rubStage);
for (const end of ['pointerup', 'pointercancel']) stage.addEventListener(end, () => { isPressed = false; });
window.addEventListener('resize', resize);
// The video changes its shape a moment after the screen when the phone is turned.
video.addEventListener('resize', resize);
// Only one tab can use the camera of some phones, so a hidden one lets it go. `watchCamera` opens it again.
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(video.srcObject); });
