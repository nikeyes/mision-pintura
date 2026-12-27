import { loadOnce } from '../loadOnce.js';
import { IMAGE_SIDE } from '../people.js';
import { createPersonFinder } from '../personFinder.js';
import { element } from '../screens.js';
import { isOnHead } from './aim.js';
import { AimLayer } from './aimLayer.js';
import { squareInCrosshair } from './camera.js';
import { Gun, drawWeaponPictures } from './gun.js';
import { createDrift } from './handMotion.js';
import { FULL_HEALTH, FULL_SHIELD, matchAt } from './match.js';
import { blocks, renderScoreboard } from './scoreboard.js';
import {
  playCritical, playDown, playEmpty, playHit, playHurt, playKill, playLowShot, playReady, playReload, playRunOut, playShieldBreak,
  playShot, playStart, playTick,
} from './sound.js';
import { WEAPONS, createMagazine } from './weapons.js';

export { closeCamera, openCamera } from './camera.js';

// The last hits of the rival need a moment to arrive, so that both get the same result.
const LAST_HITS_MS = 1500;
const LITTLE_HEALTH = 35;
// How far the light of the visor floats, in pixels.
const VISOR_DRIFT = 7;
const HEALTH_BLOCKS = 10;

const stage = element('stage');
export const weaponPictures = drawWeaponPictures();
const gun = new Gun(element('scene'));
const aimLayer = new AimLayer(element('aim'));
export const loadPersonFinder = loadOnce(createPersonFinder);

// The fight on the screen: { press, reload }.
let current;
let isPressed = false;

/**
 * Whoever is in the crosshair is the rival, because nobody else plays. `me` and `rival` are the numbers of the players.
 * `elapsedMs()` and `hits()` are shared, so both phones show the same match. `ownWeapon()` may change between rounds.
 * Whoever stays wins when the rival is gone.
 */
export function startFight({ me, rival, settings, ownWeapon, elapsedMs, hits, isRivalGone, onHit, onOver }) {
  const matchNow = () => {
    const match = matchAt({ players: [me, rival], hits: hits(), elapsedMs: elapsedMs(), ...settings });
    return { ...match, mine: match.players.get(me), theirs: match.players.get(rival) };
  };
  const fight = { press, reload };
  const shots = { fired: 0, landed: 0 };
  const driftAfter = createDrift();
  let lastFrameAt = performance.now();
  let wasReloading = false;
  let shown = matchNow();
  let shownPauseSeconds;
  let person;
  let weapon;
  let magazine;

  function startRound({ isMatchPoint }) {
    weapon = ownWeapon();
    magazine = createMagazine(WEAPONS[weapon]);
    isPressed = false;
    gun.carry(weapon);
    element('weapon-name').innerHTML = `<img src="${weaponPictures[weapon]}" alt=""><span>${WEAPONS[weapon].name}</span>`;
    announce(isMatchPoint ? 'Punto de partida' : '¡A por el punto!', 'good');
    playStart();
  }

  async function lookForRival() {
    const findPerson = await loadPersonFinder();
    while (current === fight) {
      try {
        person = await findPerson(await squareInCrosshair(IMAGE_SIDE, stageSize()));
      } catch (error) {
        // The camera may have no image for a moment.
        console.error(error);
        person = undefined;
        await new Promise(requestAnimationFrame);
      }
    }
  }

  function press() {
    if (magazine.at(performance.now()).reloading !== undefined && shown.phase === 'fight') playEmpty();
    shoot();
  }

  function shoot() {
    const now = performance.now();
    if (matchNow().phase !== 'fight' || !magazine.fire(now)) return;
    const isHit = Boolean(person);
    shots.fired += 1;
    gun.shoot(now, { isHit });
    aimLayer.shake(now);
    playShot(weapon);
    if (isHit) land(now);
    const { left, isLow } = magazine.at(now);
    if (isLow) playLowShot(left);
    if (left > 0) return;
    playRunOut();
    playReload();
    // After the one of the hit, because a new vibration replaces the last one.
    navigator.vibrate?.([45, 35, 45]);
  }

  function land(now) {
    const isCritical = isOnHead(person);
    shots.landed += 1;
    aimLayer.markHit({ damage: WEAPONS[weapon][isCritical ? 'critical' : 'damage'], isCritical }, now);
    (isCritical ? playCritical : playHit)();
    if (isCritical) showMedal();
    navigator.vibrate?.(isCritical ? 50 : 20);
    onHit({ weapon, isCritical, at: elapsedMs() });
  }

  function reload() {
    if (shown.phase === 'fight' && magazine.reload(performance.now())) playReload();
  }

  function announceChanges({ mine, theirs, ...match }) {
    if (match.phase === 'fight' && match.round !== shown.startedRound) startRound(match);
    const isNewPoint = mine.points + theirs.points > shown.mine.points + shown.theirs.points;
    if (isNewPoint) {
      const isMine = match.lastPoint.winner === me;
      (isMine ? playKill : playDown)();
      if (!isMine) navigator.vibrate?.(500);
      if (match.phase === 'over') announce(isMine ? 'Duelo ganado' : 'Duelo perdido', isMine ? 'good' : 'bad');
      return;
    }
    if (match.isNextHitFinal && !shown.isNextHitFinal) {
      announce('El siguiente impacto gana', 'bad');
      playStart();
    }
    if (theirs.shield === 0 && shown.theirs.shield > 0) {
      aimLayer.breakShield(performance.now());
      playShieldBreak();
    }
    if (mine.timesHit > shown.mine.timesHit) {
      element('danger').animate([{ opacity: 1 }, { opacity: 0 }], 450);
      navigator.vibrate?.(120);
      playHurt();
      if (mine.shield === 0 && shown.mine.shield > 0) {
        announce('Sin escudo: ¡cúbrete!', 'bad');
        playShieldBreak();
      }
    }
  }

  function showPause({ phase, leftMs, round, isMatchPoint, lastPoint, mine, theirs }) {
    const isPause = phase === 'pause';
    element('pause').hidden = !isPause;
    element('hud').hidden = isPause;
    if (!isPause) return;
    const isMine = lastPoint.winner === me;
    const seconds = Math.ceil(leftMs / 1000);
    element('pause').dataset.tone = isMine ? 'good' : 'bad';
    element('point').textContent = isMine ? 'Punto para ti' : 'Punto para tu rival';
    element('point-reason').hidden = !lastPoint.isByTime;
    element('next-round').textContent = isMatchPoint ? 'Punto de partida' : `Ronda ${round}`;
    element('next-in').textContent = seconds;
    if (seconds === shownPauseSeconds) return;
    shownPauseSeconds = seconds;
    renderScoreboard(element('pause-score'), { mine, theirs, goal: settings.goal });
    if (seconds <= 3) playTick();
  }

  function finish({ mine, theirs }, { isVictory, isRivalGone: hasRivalGone = false }) {
    stop();
    onOver({ mine, theirs, goal: settings.goal, isVictory, hasRivalGone, accuracy: shots.fired ? shots.landed / shots.fired : 0 });
  }

  function playFrame(now) {
    const match = matchNow();
    const { mine, phase } = match;
    if (phase === 'over' && elapsedMs() >= match.endedAt + LAST_HITS_MS) {
      finish(match, { isVictory: match.winner === me });
      return;
    }
    if (phase !== 'over' && isRivalGone()) {
      finish(match, { isVictory: true, isRivalGone: true });
      return;
    }
    announceChanges(match);
    shown = { ...match, startedRound: phase === 'fight' ? match.round : shown.startedRound };
    if (isPressed && phase === 'fight' && WEAPONS[weapon].isAutomatic) shoot();
    const { left, isLow, reloading } = magazine.at(now);
    const { shots: capacity } = WEAPONS[weapon];
    const isFighting = phase === 'fight';
    const drift = driftAfter((now - lastFrameAt) / 1000);
    lastFrameAt = now;
    if (wasReloading && reloading === undefined && isFighting) playReady();
    wasReloading = reloading !== undefined;
    gun.render(now, { reloading, isDown: !isFighting, drift });
    element('hud').style.translate = `${drift.x * VISOR_DRIFT}px ${-drift.y * VISOR_DRIFT}px`;
    aimLayer.draw({ person: isFighting ? person : undefined, weapon, isOnHead: person && isOnHead(person), left, capacity, isLow, reloading, now });
    showNumbers(match, { left, isLow, reloading, shots: capacity, roundMs: settings.roundMs });
    showPause(match);
  }

  function stop() {
    if (current === fight) current = undefined;
  }

  current = fight;
  gun.reset();
  aimLayer.reset();
  startRound(shown);
  shown.startedRound = shown.round;
  resize();
  lookForRival().catch(console.error);
  (function frame() {
    if (current !== fight) return;
    playFrame(performance.now());
    requestAnimationFrame(frame);
  })();
  return { stop };
}

function showNumbers({ mine, theirs, phase, leftMs, isNextHitFinal }, { left, isLow, reloading, shots, roundMs }) {
  const secondsLeft = Math.ceil(leftMs / 1000);
  element('own-points').textContent = mine.points;
  element('rival-points').textContent = theirs.points;
  element('time').textContent = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;
  element('time-ring').style.strokeDasharray = `${phase === 'fight' ? (100 * leftMs) / roundMs : 100} 100`;
  element('dial').classList.toggle('is-final', isNextHitFinal);
  element('own-shield').style.strokeDasharray = `${(100 * mine.shield) / FULL_SHIELD} 100`;
  element('shield-number').textContent = Math.round(mine.shield);
  element('health-number').textContent = mine.health;
  showBlocks('own-health', HEALTH_BLOCKS, Math.ceil((mine.health / FULL_HEALTH) * HEALTH_BLOCKS));
  element('shots').textContent = reloading === undefined ? left : '··';
  showBlocks('ammunition', shots, reloading === undefined ? left : Math.floor(reloading * shots));
  element('reload').classList.toggle('is-low', isLow);
  element('reload-hint').textContent = reloading === undefined ? 'Recargar' : 'Recargando';
  stage.classList.toggle('in-danger', phase === 'fight' && mine.health <= LITTLE_HEALTH);
  stage.classList.toggle('no-shield', phase === 'fight' && mine.shield === 0);
}

/** Only when they change, because this runs in every frame. */
function showBlocks(id, count, full) {
  const container = element(id);
  if (container.children.length !== count) container.innerHTML = blocks(count, full);
  if (container.dataset.full === String(full)) return;
  container.dataset.full = full;
  [...container.children].forEach((block, index) => block.classList.toggle('full', index < full));
}

function showMedal() {
  element('head-medal').animate([
    { opacity: 0, transform: 'scale(1.8)' }, { opacity: 1, transform: 'none', offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 },
  ], { duration: 1400, fill: 'both' });
}

function announce(text, tone) {
  const announcement = element('announcement');
  announcement.textContent = text;
  announcement.dataset.tone = tone;
  announcement.animate([
    { opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none', offset: 0.12 }, { opacity: 1, offset: 0.75 }, { opacity: 0 },
  ], { duration: 1500, fill: 'both' });
}

const stageSize = () => ({ width: stage.clientWidth, height: stage.clientHeight });

function resize() {
  gun.resize(stageSize());
  aimLayer.resize(stageSize());
}

stage.addEventListener('pointerdown', ({ target }) => {
  if (!current || target.closest('button')) return;
  isPressed = true;
  current.press();
});
for (const end of ['pointerup', 'pointercancel']) window.addEventListener(end, () => { isPressed = false; });
element('reload').addEventListener('pointerdown', () => current?.reload());
window.addEventListener('resize', resize);
