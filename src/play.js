import { BOSS_AT_MS, ROUND_MS, battleAt } from './battle.js';
import { angleBetween, isAimedAt, isBoss } from './monsters.js';
import { element } from './screens.js';
import { playAppear, playBoss, playBurst, playEscape, playPrize, playSlimed, playSpit, playSwell, playVictory } from './sound.js';
import { PAINT_COLORS } from './paintColors.js';
import { EDITIONS, SPECIES, speciesOf } from './species.js';
import { WEAPONS } from './weapons.js';
import { blasterCharge, crosshair, enterStage, firePaint, leaveStage, overlay, paintAgain, scene, slime, turnEye } from './stage.js';

export { closeCamera, openCamera } from './stage.js';

const WARNING_MS = 3000;
/** What to do when the paint does nothing. */
const HINTS = { queen: '¡Rebota! Pinta a los pequeños', cake: '¡Apaga las velas!' };
const ARROW_AFTER_MS = 1500;
// The last hits of the friends need a moment to arrive, so that everybody gets the same result.
const LAST_HITS_MS = 800;
// A monster spits at whoever has it more or less in front.
const IN_FRONT = Math.PI / 6;

/**
 * Starts with the phone aiming at the place that everybody chose.
 * `weapon` is the blaster of this player, and `boss` the type of the one that comes.
 * `elapsedMs()` and `teamHits()` are shared, so every phone shows the same battle.
 */
export function playRound({ seed, boss, playerCount, color, weapon, elapsedMs, teamHits, onHit, onTankTouched, onOver }) {
  const battleNow = () => battleAt({ seed, boss, playerCount, hits: teamHits(), elapsedMs: Math.min(elapsedMs(), ROUND_MS) });
  const round = { pullTrigger, onTankTouched };
  const { reach, returnsMs, isRainbow } = WEAPONS[weapon];
  let returnsAt = Infinity;
  let targets = [];
  let protectedOne;
  let paint = color;
  let shown = battleNow();
  let sawMonsterAt = performance.now();
  let isTimeUp = false;
  let isWarned = false;

  function announceChanges({ monsters, defeated }, eye, now) {
    const isKnown = ({ id }) => shown.defeated.some((monster) => monster.id === id);
    for (const monster of defeated.filter((one) => !isKnown(one))) {
      scene.burstMonster(monster, now);
      overlay.showMessage('+1', now);
      playBurst();
      cheerPet();
      if (monster.type === 'golden') playPrize();
    }
    if (defeated.some(isBoss) && !shown.defeated.some(isBoss)) {
      overlay.showMessage('¡Jefe vencido!', now);
      playVictory();
    }
    if (monsters.some(isBoss) && !shown.monsters.some(isBoss)) {
      overlay.showMessage(`¡${SPECIES[boss].name}!`, now);
      playBoss();
    }
    for (const monster of monsters) {
      const before = shown.monsters.find(({ id }) => id === monster.id);
      const isInFront = angleBetween(eye, monster) < IN_FRONT;
      if (!before) {
        if (monster.look || monster.edition) {
          const { name } = SPECIES[speciesOf(monster)];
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
      announceTrick(monster, before, now);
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

  /** What happens only to the bosses that come later. */
  function announceTrick(monster, before, now) {
    const isCandle = monster.type === 'candle';
    if (monster.isDown && !before.isDown) {
      overlay.showMessage(isCandle ? '¡Una menos!' : '¡Al suelo!', now);
      playBurst();
    }
    if (!monster.isDown && before.isDown) {
      overlay.showMessage(isCandle ? '¡Se ha encendido otra vez!' : '¡Ha revivido!', now);
      playAppear();
    }
    if (monster.slices < before.slices) {
      overlay.showMessage('¡Un trozo menos!', now);
      playPrize();
    }
    if (monster.isMouthOpen && !before.isMouthOpen) {
      overlay.showMessage('¡Se lo va a comer!', now);
      playSwell();
    }
    if (monster.meals > before.meals) {
      overlay.showMessage('¡Ñam!', now);
      playSlimed();
    }
    if (monster.isAsleep === false && before.isAsleep) {
      overlay.showMessage('¡Se ha despertado! ¡Ahora!', now);
      playBoss();
    }
    if (monster.isAsleep && before.isAsleep === false) overlay.showMessage('Zzz… Que no canten', now);
    if (monster.paint !== before.paint) {
      overlay.showMessage(`¡Ahora ${PAINT_COLORS[monster.paint].name.toLowerCase()}!`, now);
      playAppear();
    }
    if (monster.dizzyMs && !before.dizzyMs) {
      overlay.showMessage('¡Se ha mareado! ¡Ahora!', now);
      playPrize();
    }
    if (!monster.dizzyMs && before.dizzyMs) {
      overlay.showMessage('¡Llama a más!', now);
      playBoss();
    }
  }

  function receiveSpit(monster, now) {
    playSpit();
    scene.spit(monster, now, () => {
      slime.splat(monster.spitColor);
      playSlimed();
      navigator.vibrate?.(200);
    });
  }

  function pullTrigger() {
    if (!firePaint({ isHit: targets.length > 0 })) return;
    showHint(performance.now());
    hitTargets();
    if (returnsMs) returnsAt = elapsedMs() + returnsMs;
  }

  /** Tells a player who paints in vain what to do. */
  function showHint(now) {
    const [target] = targets;
    if (!target && protectedOne) overlay.showMessage(HINTS[protectedOne.type] ?? '¡Está escondido!', now);
    if (target?.paint && !isRainbow && PAINT_COLORS[target.paint].hex !== paint) overlay.showMessage('Toca el bote: cambia de color', now);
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

    if (elapsedMs() >= BOSS_AT_MS - WARNING_MS && !isWarned) {
      isWarned = true;
      overlay.showMessage('¡Que viene el jefe!', now);
      playSwell();
    }

    const nearestFirst = [...monsters].sort((a, b) => angleBetween(eye, a) - angleBetween(eye, b));
    const [nearest] = nearestFirst;
    if (!nearest || angleBetween(eye, nearest) < IN_FRONT) sawMonsterAt = now;
    const inCrosshair = isTimeUp ? [] : nearestFirst.filter((monster) => monster.canBeHit && isAimedAt(eye, monster, reach));
    targets = reach ? inCrosshair : inCrosshair.slice(0, 1);
    const [target] = targets;
    protectedOne = nearestFirst.find((monster) => (monster.isShielded || monster.isClosed) && isAimedAt(eye, monster));
    const goal = monsters.find(({ type }) => type === 'golden') ?? nearestFirst.find((monster) => monster.isUrgent && !monster.isDown)
      ?? nearestFirst.find((monster) => isBoss(monster) && !monster.isDown);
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
      banner: bannerFor(battle),
      now,
    });
    element('defeated').textContent = defeated.length;
    element('time').textContent = Math.max(0, Math.ceil((ROUND_MS - elapsedMs()) / 1000));
    showLife(target ?? nearestFirst.find(isBoss));
  }
  enterStage(round, { color, weapon, playFrame });
  return {
    stop: () => leaveStage(round),
    setColor(newColor) {
      paint = newColor;
      scene.setColor(newColor);
    },
  };
}

/** The most urgent countdown. */
function bannerFor({ monsters, boostMs }) {
  const seconds = (ms) => Math.ceil(ms / 1000);
  const { dizzyMs, openMs, paint } = monsters.find(isBoss) ?? {};
  const [firstBack] = monsters.filter(({ isDown }) => isDown).sort((a, b) => a.downMs - b.downMs);
  if (dizzyMs || openMs) return `¡Ahora! ${seconds(dizzyMs || openMs)}`;
  if (firstBack) return `${firstBack.type === 'candle' ? 'Se enciende' : 'Revive'} en ${seconds(firstBack.downMs)}`;
  if (paint) return `¡Píntalo de ${PAINT_COLORS[paint].name.toLowerCase()}!`;
  return boostMs ? `¡Doble daño! ${seconds(boostMs)}` : undefined;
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
