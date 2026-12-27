import { ROUND_MS, battleAt } from './battle.js';
import { angleBetween, isAimedAt, isBoss } from './monsters.js';
import { element } from './screens.js';
import { playAppear, playBoss, playBurst, playEscape, playPrize, playSlimed, playSpit, playSwell, playVictory } from './sound.js';
import { EDITIONS, SPECIES, speciesOf } from './species.js';
import { WEAPONS } from './weapons.js';
import { blasterCharge, crosshair, enterStage, firePaint, leaveStage, overlay, paintAgain, scene, slime, turnEye } from './stage.js';

export { closeCamera, openCamera } from './stage.js';

const ARROW_AFTER_MS = 1500;
// The last hits of the friends need a moment to arrive, so that everybody gets the same result.
const LAST_HITS_MS = 800;
// A monster spits at whoever has it more or less in front.
const IN_FRONT = Math.PI / 6;

/**
 * Starts with the phone aiming at the place that everybody chose.
 * `weapon` is the blaster of this player.
 * `elapsedMs()` and `teamHits()` are shared, so every phone shows the same battle.
 */
export function playRound({ seed, playerCount, color, weapon, elapsedMs, teamHits, onHit, onTankTouched, onOver }) {
  const battleNow = () => battleAt({ seed, playerCount, hits: teamHits(), elapsedMs: Math.min(elapsedMs(), ROUND_MS) });
  const round = { pullTrigger, onTankTouched };
  const { reach, returnsMs } = WEAPONS[weapon];
  let returnsAt = Infinity;
  let targets = [];
  let shown = battleNow();
  let sawMonsterAt = performance.now();
  let isTimeUp = false;

  function announceChanges({ monsters, defeated }, eye, now) {
    const isKnown = ({ id }) => shown.defeated.some((monster) => monster.id === id);
    for (const monster of defeated.filter((one) => !isKnown(one))) {
      scene.burstMonster(monster, now);
      overlay.showMessage(isBoss(monster) ? '¡Jefe vencido!' : '+1', now);
      playBurst();
      cheerPet();
      if (isBoss(monster)) playVictory();
      if (monster.type === 'golden') playPrize();
    }
    for (const monster of monsters) {
      const before = shown.monsters.find(({ id }) => id === monster.id);
      const isInFront = angleBetween(eye, monster) < IN_FRONT;
      if (!before) {
        const { name } = SPECIES[speciesOf(monster)];
        if (isBoss(monster)) {
          overlay.showMessage(`¡${name}!`, now);
          playBoss();
        }
        if (monster.look || monster.edition) {
          overlay.showMessage(monster.edition ? `¡${name} ${EDITIONS[monster.edition].name.toLowerCase()}!` : `¡${name}!`, now);
          playAppear();
        }
        if (monster.type === 'golden') {
          overlay.showMessage('¡Dorado! ¡A por él!', now);
          playAppear();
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
        playSwell();
      }
      if (monster.spits > before.spits && isInFront) receiveSpit(monster, now);
      else if (before.puff && !monster.puff && monster.spits === before.spits) overlay.showMessage('¡Ataque parado!', now);
    }
  }

  function receiveSpit(monster, now) {
    playSpit();
    scene.spit(monster, now, () => {
      slime.splat(monster.color);
      playSlimed();
      navigator.vibrate?.(200);
    });
  }

  function pullTrigger() {
    if (!firePaint({ isHit: targets.length > 0 })) return;
    hitTargets();
    if (returnsMs) returnsAt = elapsedMs() + returnsMs;
  }

  function hitTargets() {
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
    const goal = monsters.find(({ type }) => type === 'golden') ?? monsters.find(isBoss);
    const isGoalAway = goal && angleBetween(eye, goal) > IN_FRONT;
    const guide = isGoalAway ? goal : (now - sawMonsterAt > ARROW_AFTER_MS ? nearest : undefined);
    if (elapsedMs() >= returnsAt) {
      returnsAt = Infinity;
      if (target) paintAgain();
      hitTargets();
    }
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
    showLife(target ?? monsters.find(isBoss));
  }
  enterStage(round, { color, weapon, playFrame });
  return {
    stop: () => leaveStage(round),
    setColor: (newColor) => scene.setColor(newColor),
  };
}

const cheerPet = () => element('pet').animate(
  [{ transform: 'none' }, { transform: 'translateY(-40px) rotate(14deg)' }, { transform: 'none' }, { transform: 'translateY(-20px) rotate(-14deg)' }, { transform: 'none' }],
  { duration: 700 },
);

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
