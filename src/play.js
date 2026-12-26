import { ROUND_MS, battleAt } from './battle.js';
import { angleBetween, isAimedAt } from './monsters.js';
import { phoneTurn } from './motionSensor.js';
import { NeonScene } from './neonScene.js';
import { Overlay } from './overlay.js';
import { element } from './screens.js';
import { Slime } from './slime.js';
import { playBurst, playEscape, playPop, playPuff, playRoar, playSpit, playSplat, playVictory } from './sound.js';

const FIRE_COOLDOWN_MS = 300;
const ARROW_AFTER_MS = 1500;
// The last hits of the friends need a moment to arrive, so that everybody gets the same result.
const LAST_HITS_MS = 800;
// A monster spits at whoever has it more or less in front.
const IN_FRONT = Math.PI / 6;

const video = element('camera');
const stage = element('stage');
const overlay = new Overlay(element('overlay'));
const scene = new NeonScene(element('scene'));
const slime = new Slime(element('slime'));

let current;
let finger;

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
 * `elapsedMs()` and `teamHits()` are shared, so every phone shows the same battle.
 */
export function playRound({ seed, playerCount, color, elapsedMs, teamHits, onHit, onTankTouched, onOver }) {
  const battleNow = () => battleAt({ seed, playerCount, hits: teamHits(), elapsedMs: Math.min(elapsedMs(), ROUND_MS) });
  const round = { onHit, onTankTouched, firedAt: -Infinity, target: undefined, elapsedMs };
  let shown = battleNow();
  let sawMonsterAt = performance.now();
  let isTimeUp = false;
  current = round;
  slime.clear();
  scene.reset(color, phoneTurn(), screenAngle());
  resize();

  function announceChanges({ monsters, defeated }, eye, now) {
    const isKnown = ({ id }) => shown.defeated.some((monster) => monster.id === id);
    for (const monster of defeated.filter((one) => !isKnown(one))) {
      scene.burstMonster(monster, now);
      overlay.showMessage(monster.type === 'boss' ? '¡Jefe vencido!' : '+1', now);
      playBurst();
      if (monster.type === 'boss') playVictory();
    }
    for (const monster of monsters) {
      const before = shown.monsters.find(({ id }) => id === monster.id);
      const isInFront = angleBetween(eye, monster) < IN_FRONT;
      if (!before) {
        if (monster.type === 'boss') {
          overlay.showMessage('¡Llega el jefe!', now);
          playRoar();
        }
        continue;
      }
      if (monster.life < before.life) scene.hurtMonster(monster, now);
      if (monster.isFleeing && !before.isFleeing) {
        overlay.showMessage('¡Se escapa!', now);
        playEscape();
      }
      if (monster.puff && !before.puff && isInFront) {
        overlay.showMessage('¡Va a escupir!', now);
        playPuff();
      }
      if (monster.spits > before.spits && isInFront) receiveSpit(monster, now);
      else if (before.puff && !monster.puff && monster.spits === before.spits) overlay.showMessage('¡Ataque parado!', now);
    }
  }

  function receiveSpit(monster, now) {
    playSpit();
    scene.spit(monster, now, () => {
      slime.splat(monster.color);
      playSplat();
      navigator.vibrate?.(200);
    });
  }

  function playFrame() {
    if (current !== round) return;
    if (elapsedMs() >= ROUND_MS + LAST_HITS_MS) {
      current = undefined;
      onOver(battleNow().defeated);
      return;
    }
    const now = performance.now();
    const battle = battleNow();
    const { monsters, defeated } = battle;
    const eye = scene.turnEye(phoneTurn(), screenAngle());
    announceChanges(battle, eye, now);
    shown = battle;
    if (elapsedMs() >= ROUND_MS && !isTimeUp) {
      isTimeUp = true;
      overlay.showMessage('¡Tiempo!', now);
    }

    const nearestFirst = [...monsters].sort((a, b) => angleBetween(eye, a) - angleBetween(eye, b));
    const [nearest] = nearestFirst;
    if (!nearest || angleBetween(eye, nearest) < IN_FRONT) sawMonsterAt = now;
    round.target = isTimeUp ? undefined : nearestFirst.find((monster) => monster.canBeHit && isAimedAt(eye, monster));
    scene.placeMonsters(monsters, now);
    scene.render(now);
    overlay.draw({
      crosshair: { x: stage.clientWidth / 2, y: stage.clientHeight / 2 },
      arrowAngle: now - sawMonsterAt > ARROW_AFTER_MS ? angleOnScreen(eye, nearest) : undefined,
      color: round.target?.color,
      now,
    });
    element('defeated').textContent = defeated.length;
    element('time').textContent = Math.max(0, Math.ceil((ROUND_MS - elapsedMs()) / 1000));
    showLife(round.target ?? monsters.find(({ type }) => type === 'boss'));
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

function showLife(monster) {
  element('life-bar').hidden = !monster;
  if (!monster) return;
  element('life').style.width = `${monster.life * 100}%`;
  element('life').style.background = monster.color;
}

/** Clockwise from the right, like the canvas. The shortest way to turn, because `yaw` grows to the left. */
function angleOnScreen(eye, { yaw, pitch }) {
  const left = Math.atan2(Math.sin(yaw - eye.yaw), Math.cos(yaw - eye.yaw));
  return Math.atan2(eye.pitch - pitch, -left);
}

function touchStage({ clientX, clientY }) {
  if (!current) return;
  finger = { x: clientX, y: clientY };
  if (scene.isTankAt({ x: clientX, y: clientY })) current.onTankTouched();
  else pullTrigger();
}

function pullTrigger() {
  const now = performance.now();
  if (now - current.firedAt < FIRE_COOLDOWN_MS) return;
  current.firedAt = now;
  const { target } = current;
  scene.throwPaint({ isHit: Boolean(target), now });
  playPop();
  if (!target) return;
  playSplat();
  navigator.vibrate?.(60);
  current.onHit({ monster: target.id, at: Math.round(current.elapsedMs()) });
}

function rubStage({ clientX, clientY, buttons }) {
  if (!buttons || !finger) return;
  const from = finger;
  finger = { x: clientX, y: clientY };
  slime.rub(from, finger);
}

function resize() {
  overlay.resize(screenSize());
  scene.resize(screenSize(), { width: video.videoWidth, height: video.videoHeight });
}

stage.addEventListener('pointerdown', touchStage);
stage.addEventListener('pointermove', rubStage);
window.addEventListener('resize', resize);
// The video changes its shape a moment after the screen when the phone is turned.
video.addEventListener('resize', resize);
