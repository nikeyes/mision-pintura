import { ROUND_MS, isAimedAt, monsterAt } from './monsters.js';
import { phoneTurn } from './motionSensor.js';
import { NeonScene } from './neonScene.js';
import { Overlay } from './overlay.js';
import { element } from './screens.js';
import { playEscape, playPop, playSplat, playVictory } from './sound.js';

const FIRE_COOLDOWN_MS = 300;
// First the friends have to tell each other where it is.
const ARROW_AFTER_MS = 4000;

const video = element('camera');
const stage = element('stage');
const overlay = new Overlay(element('overlay'));
const scene = new NeonScene(element('scene'));

let current;

const screenSize = () => ({ width: stage.clientWidth, height: stage.clientHeight });
const screenAngle = () => screen.orientation?.angle ?? 0;

export async function openCamera() {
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

/**
 * Starts with the phone aiming at the place that everybody chose.
 * `elapsedMs()` and `teamHits()` are shared, so every phone shows the same monster.
 */
export function playRound({ seed, playerCount, color, elapsedMs, teamHits, onHit, onTankTouched, onOver }) {
  const monsterNow = () => monsterAt({ seed, playerCount, teamHits: teamHits(), elapsedMs: elapsedMs() });
  const round = { onHit, onTankTouched, firedAt: -Infinity, isAiming: false };
  let shownHits = 0;
  let shown = monsterNow();
  let arrivedAt = performance.now();
  current = round;
  scene.reset(color, phoneTurn(), screenAngle());
  resize();

  function announceChanges(monster, now) {
    if (teamHits() > shownHits) scene.hurtMonster(now);
    shownHits = teamHits();
    if (monster.leaps === shown.leaps) return;
    arrivedAt = now;
    if (monster.defeated > shown.defeated) {
      overlay.showMessage('¡Vencido!', now);
      playVictory();
    } else {
      overlay.showMessage('¡Se escapa!', now);
      playEscape();
    }
  }

  function playFrame() {
    if (current !== round) return;
    if (elapsedMs() >= ROUND_MS) {
      current = undefined;
      onOver();
      return;
    }
    const now = performance.now();
    const monster = monsterNow();
    const eye = scene.turnEye(phoneTurn(), screenAngle());
    announceChanges(monster, now);
    shown = monster;
    round.isAiming = isAimedAt(eye, monster);
    scene.placeMonster(monster);
    scene.render(now);
    overlay.draw({
      crosshair: { x: stage.clientWidth / 2, y: stage.clientHeight / 2 },
      isAiming: round.isAiming,
      arrowAngle: !round.isAiming && now - arrivedAt > ARROW_AFTER_MS ? angleOnScreen(eye, monster) : undefined,
      color: monster.color,
      now,
    });
    element('defeated').textContent = monster.defeated;
    element('time').textContent = Math.ceil((ROUND_MS - elapsedMs()) / 1000);
    element('life').style.width = `${monster.life * 100}%`;
    element('life').style.background = monster.color;
    requestAnimationFrame(playFrame);
  }
  playFrame();
  return {
    stop() {
      if (current === round) current = undefined;
    },
    setColor: (newColor) => scene.setColor(newColor),
  };
}

/** Clockwise from the right, like the canvas. The shortest way to turn, because `yaw` grows to the left. */
function angleOnScreen(eye, { yaw, pitch }) {
  const left = Math.atan2(Math.sin(yaw - eye.yaw), Math.cos(yaw - eye.yaw));
  return Math.atan2(eye.pitch - pitch, -left);
}

function touchStage({ clientX, clientY }) {
  if (!current) return;
  if (scene.isTankAt({ x: clientX, y: clientY })) current.onTankTouched();
  else pullTrigger();
}

function pullTrigger() {
  const now = performance.now();
  if (now - current.firedAt < FIRE_COOLDOWN_MS) return;
  current.firedAt = now;
  const isHit = current.isAiming;
  scene.throwPaint({ isHit, now });
  playPop();
  if (!isHit) return;
  playSplat();
  navigator.vibrate?.(60);
  current.onHit();
}

function resize() {
  overlay.resize(screenSize());
  scene.resize(screenSize(), { width: video.videoWidth, height: video.videoHeight });
}

stage.addEventListener('pointerdown', touchStage);
window.addEventListener('resize', resize);
// The video changes its shape a moment after the screen when the phone is turned.
video.addEventListener('resize', resize);
