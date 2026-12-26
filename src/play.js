import { ROUND_MS, battleAt } from './battle.js';
import { angleBetween, isAimedAt } from './monsters.js';
import { element } from './screens.js';
import { playBurst, playEscape, playPuff, playRoar, playSpit, playSplat, playVictory } from './sound.js';
import { WEAPONS } from './weapons.js';
import { blasterCharge, crosshair, enterStage, firePaint, leaveStage, overlay, scene, slime, turnEye } from './stage.js';

export { closeCamera, openCamera } from './stage.js';

const ARROW_AFTER_MS = 1500;
// The last hits of the friends need a moment to arrive, so that everybody gets the same result.
const LAST_HITS_MS = 800;
// A monster spits at whoever has it more or less in front.
const IN_FRONT = Math.PI / 6;

/**
 * Starts with the phone aiming at the place that everybody chose.
 * `weapon` is the blaster of this player. With `hasSurprises`, there are rare monsters and a golden one.
 * `elapsedMs()` and `teamHits()` are shared, so every phone shows the same battle.
 */
export function playRound({ seed, playerCount, color, weapon, hasSurprises, elapsedMs, teamHits, onHit, onTankTouched, onOver }) {
  const battleNow = () => battleAt({ seed, playerCount, hasSurprises, hits: teamHits(), elapsedMs: Math.min(elapsedMs(), ROUND_MS) });
  const round = { pullTrigger, onTankTouched };
  const { reach } = WEAPONS[weapon];
  let targets = [];
  let shown = battleNow();
  let sawMonsterAt = performance.now();
  let isTimeUp = false;

  function announceChanges({ monsters, defeated }, eye, now) {
    const isKnown = ({ id }) => shown.defeated.some((monster) => monster.id === id);
    for (const monster of defeated.filter((one) => !isKnown(one))) {
      scene.burstMonster(monster, now);
      overlay.showMessage(monster.type === 'boss' ? '¡Jefe vencido!' : '+1', now);
      playBurst();
      if (['boss', 'golden'].includes(monster.type)) playVictory();
    }
    for (const monster of monsters) {
      const before = shown.monsters.find(({ id }) => id === monster.id);
      const isInFront = angleBetween(eye, monster) < IN_FRONT;
      if (!before) {
        if (monster.type === 'boss') {
          overlay.showMessage('¡Llega el jefe!', now);
          playRoar();
        }
        if (monster.look) {
          overlay.showMessage('¡Un monstruo raro!', now);
          playEscape();
        }
        if (monster.type === 'golden') {
          overlay.showMessage('¡Dorado! ¡A por él!', now);
          playEscape();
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

  function pullTrigger() {
    if (!firePaint({ isHit: targets.length > 0 })) return;
    // The room keeps one hit for each millisecond.
    targets.forEach(({ id }, index) => onHit({ target: id, at: Math.round(elapsedMs()) + index }));
  }

  function playFrame(now) {
    if (elapsedMs() >= ROUND_MS + LAST_HITS_MS) {
      leaveStage(round);
      onOver(battleNow().defeated);
      return;
    }
    const battle = battleNow();
    const { monsters, defeated, boostMs } = battle;
    const eye = turnEye();
    announceChanges(battle, eye, now);
    shown = battle;
    if (elapsedMs() >= ROUND_MS && !isTimeUp) {
      isTimeUp = true;
      overlay.showMessage('¡Tiempo!', now);
    }

    const nearestFirst = [...monsters].sort((a, b) => angleBetween(eye, a) - angleBetween(eye, b));
    const [nearest] = nearestFirst;
    if (!nearest || angleBetween(eye, nearest) < IN_FRONT) sawMonsterAt = now;
    const inCrosshair = isTimeUp ? [] : nearestFirst.filter((monster) => monster.canBeHit && isAimedAt(eye, monster, reach));
    targets = reach ? inCrosshair : inCrosshair.slice(0, 1);
    const [target] = targets;
    const golden = monsters.find(({ type }) => type === 'golden');
    const isGoldenAway = golden && angleBetween(eye, golden) > IN_FRONT;
    const guide = isGoldenAway ? golden : (now - sawMonsterAt > ARROW_AFTER_MS ? nearest : undefined);
    scene.placeMonsters(monsters, now);
    scene.render(now);
    overlay.draw({
      crosshair: crosshair(),
      arrowAngle: guide && angleOnScreen(eye, guide),
      color: target?.color,
      charge: blasterCharge(now),
      banner: boostMs ? `¡Doble daño! ${Math.ceil(boostMs / 1000)}` : undefined,
      now,
    });
    element('defeated').textContent = defeated.length;
    element('time').textContent = Math.max(0, Math.ceil((ROUND_MS - elapsedMs()) / 1000));
    showLife(target ?? monsters.find(({ type }) => type === 'boss'));
  }
  enterStage(round, { color, weapon, playFrame });
  return {
    stop: () => leaveStage(round),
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
