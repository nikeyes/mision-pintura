import { BOSS_AT_MS, ROUND_MS, battleAt } from './battle.js';
import { MONSTER_TYPES, angleBetween, isAimedAt, isBoss, isNearMiss } from './monsters.js';
import { element } from './screens.js';
import { playAppear, playBoss, playBurst, playEscape, playGiggle, playPrize, playQuack, playSlimed, playSpit, playSwell, playVictory } from './sound.js';
import { PAINT_COLORS } from './paintColors.js';
import { createPetGestures } from './petGestures.js';
import { createMood } from './petMood.js';
import { EDITIONS, SPECIES, speciesOf } from './species.js';
import { WEAPONS } from './weapons.js';
import { blasterCharge, crosshair, enterStage, firePaint, leaveStage, overlay, paintAgain, scene, slime, turnEye } from './stage.js';

export { closeCamera, openCamera } from './stage.js';

const WARNING_MS = 3000;
const BOSS_GREETINGS = { invisible: '¡Doña Invisible! Sigue las gotas' };
/** What to do when the paint does nothing. */
const HINTS = {
  queen: '¡Rebota! Pinta a los pequeños', cake: '¡Apaga las velas!', worm: '¡Solo le duele la cola!', wormPart: '¡Solo le duele la cola!',
  ballKing: '¡Dale a la pelota!', slimeBall: '¡Ahí va!', hatter: '¡Síguelo con la vista!', hat: '¡Síguelo con la vista!', chest: '¡Espera a que se abra!', hedgehog: '¡Espera a que asome!',
  frog: '¡Se come la pintura! Espera', puffer: '¡Espera a que se desinfle!', bat: '¡Espera a que abra las alas!', friedEgg: '¡Dale a la yema!', trafficLight: '¡Espera al verde!',
};
const BABY_NAMES = { dragon: 'dragón', dinosaur: 'dino', chick: 'pollito' };
/** What to say when some of those that were inside another come out. */
const CHILDREN_NEWS = { stone: '¡Que se escapa el hueso!', joey: '¡Llevaba un bebé!', pea: '¡Guisantes a la fuga!' };
/** What some leave when they are defeated. */
const LAST_WORDS = { genie: '¡Deseo concedido! Doble daño', bulb: '¡Se ha ido la luz!', toothFairy: '¡Deja 3 monedas más!' };
const THREATS = { granny: '¡Te va a dar un beso!', yeti: '¡Va a lanzar una bola de nieve!' };
const CLOCK_WARNING_MS = 4000;
/** What a cut onion does to the eyes. */
const TEARS = '#9fdcffb0';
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
  const mood = createMood();
  const pet = createPetGestures(element('pet'));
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
      overlay.showMessage((!monster.part && LAST_WORDS[monster.look]) || '+1', now);
      playBurst();
      if (monster.look === 'bulb') turnLightsOff();
      mood.feel('cheer', now);
      if (monster.type === 'golden') playPrize();
    }
    if (defeated.some(isBoss) && !shown.defeated.some(isBoss)) {
      overlay.showMessage('¡Jefe vencido!', now);
      mood.feel('dance', now);
      playVictory();
    }
    if (monsters.some(isBoss) && !shown.monsters.some(isBoss)) {
      overlay.showMessage(BOSS_GREETINGS[boss] ?? `¡${SPECIES[boss].name}!`, now);
      playBoss();
    }
    for (const part of shown.monsters.filter(({ type, isDown }) => MONSTER_TYPES[type].isPart && !isDown)) {
      if (monsters.some(({ id }) => id === part.id)) continue;
      announceLostPart(part, monsters, now);
    }
    for (const monster of monsters) {
      const before = shown.monsters.find(({ id }) => id === monster.id);
      const isInFront = angleBetween(eye, monster) < IN_FRONT;
      if (!before) {
        if (monster.part) {
          overlay.showMessage(CHILDREN_NEWS[monster.part], now);
          playEscape();
        } else if (monster.look || monster.edition) {
          const { name } = SPECIES[speciesOf(monster)];
          overlay.showMessage(monster.edition ? `¡${name} ${EDITIONS[monster.edition].name.toLowerCase()}!` : `¡${name}!`, now);
          mood.feel('amaze', now);
          playAppear();
        }
        if (monster.type === 'slimeBall') {
          overlay.showMessage('¡Devuélvesela!', now);
          playSwell();
        }
        if (monster.type === 'golden') {
          overlay.showMessage('¡Dorado! ¡A por él!', now);
          mood.feel('amaze', now);
          playAppear();
        }
        continue;
      }
      if (monster.life < before.life || monster.wool < before.wool) scene.hurtMonster(monster, now);
      if (monster.life < before.life && monster.look === 'duck') playQuack();
      if (monster.life < before.life && monster.look === 'onion' && isInFront) slime.stain(TEARS);
      announceTrick(monster, before, now);
      if (monster.isFleeing && !before.isFleeing) {
        overlay.showMessage('¡Se escapa!', now);
        mood.feel('lean', now);
        playEscape();
      }
      if (monster.puff && !before.puff && isInFront) {
        overlay.showMessage(THREATS[monster.look] ?? '¡Va a escupir!', now);
        playSwell();
      }
      if (monster.spits > before.spits && isInFront) receiveSpit(monster, now);
      else if (before.puff && !monster.puff && monster.spits === before.spits) {
        overlay.showMessage('¡Ataque parado!', now);
        mood.feel('relief', now);
      }
    }
  }

  /** A part of a boss that is not there any more. The hats also go away when the boss comes out, and a ball when it arrives. */
  function announceLostPart(part, monsters, now) {
    const boss = monsters.find(isBoss);
    if (part.type === 'wormPart') {
      scene.burstMonster(part, now);
      playBurst();
    }
    if (part.type === 'hat' && boss?.isInside) {
      scene.burstMonster(part, now);
      overlay.showMessage('¡Aquí no hay nadie!', now);
      playGiggle();
    }
  }

  /** What happens only to the bosses that come later, and to a few monsters. */
  function announceTrick(monster, before, now) {
    if (before.hasTray && !monster.hasTray) {
      overlay.showMessage(`¡Bandeja al suelo! +${monster.bonus} monedas`, now);
      playPrize();
    }
    if (before.ringsInMs > 0 && monster.ringsInMs <= 0) {
      overlay.showMessage('¡RIIIING! Ha despertado a otro', now);
      playAppear();
    }
    if (monster.look === 'cloud' && monster.life > before.life) overlay.showMessage('¡La lluvia borra tu pintura!', now);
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
    if (monster.stage > before.stage) {
      scene.burstMonster({ ...before, id: `${before.id}-${before.stage}` }, now);
      overlay.showMessage(monster.baby ? `¡Es un bebé ${BABY_NAMES[monster.baby]}!` : '¡Había otra dentro!', now);
      playAppear();
    }
    if (monster.wool === 0 && before.wool > 0) {
      overlay.showMessage('¡Sin lana! ¡Ahora!', now);
      playPrize();
    }
    if (monster.wool > 0 && before.wool === 0) {
      overlay.showMessage('¡Le ha crecido la lana!', now);
      playGiggle();
    }
    if (monster.isInside && !before.isInside) overlay.showMessage('¡No lo pierdas de vista!', now);
    if (monster.isUrgent && !before.isUrgent && monster.type === 'hat') overlay.showMessage('¿En qué sombrero está?', now);
    if (monster.isOut && !before.isOut) {
      overlay.showMessage('¡Ahí estaba! ¡Ahora!', now);
      playPrize();
    }
    if (monster.isGoingBack && !before.isGoingBack) {
      overlay.showMessage('¡Toma pelotazo!', now);
      playEscape();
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
      if (monster.look === 'granny') slime.kiss(monster.spitColor);
      else if (monster.look === 'yeti') slime.frost(monster.spitColor);
      else slime.splat(monster.spitColor);
      playSlimed();
      mood.feel('shake', performance.now());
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
    if (!target && protectedOne) overlay.showMessage(HINTS[protectedOne.look ?? protectedOne.type] ?? '¡Está escondido!', now);
    if (target?.type === 'twoFaces' && !target.isLinked) overlay.showMessage('¡Pintad las dos caras a la vez!', now);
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

    pet.show(mood.at(now, {
      isThreatened: monsters.some((monster) => monster.puff && angleBetween(eye, monster) < IN_FRONT),
      isBossComing: isWarned && elapsedMs() < BOSS_AT_MS,
    }));

    const nearestFirst = [...monsters].sort((a, b) => angleBetween(eye, a) - angleBetween(eye, b));
    const [nearest] = nearestFirst;
    if (!nearest || angleBetween(eye, nearest) < IN_FRONT) sawMonsterAt = now;
    const inCrosshair = isTimeUp ? [] : nearestFirst.filter((monster) => monster.canBeHit && isAimedAt(eye, monster, reach));
    targets = reach ? inCrosshair : inCrosshair.slice(0, 1);
    const [target] = targets;
    protectedOne = nearestFirst.find((monster) => (((monster.isShielded || monster.isClosed) && isAimedAt(eye, monster)) || isNearMiss(eye, monster)) && !monster.isInside);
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
  const clock = monsters.find(({ ringsInMs }) => ringsInMs > 0 && ringsInMs < CLOCK_WARNING_MS);
  if (clock) return `¡Suena en ${seconds(clock.ringsInMs)}!`;
  if (paint) return `¡Píntalo de ${PAINT_COLORS[paint].name.toLowerCase()}!`;
  return boostMs ? `¡Doble daño! ${seconds(boostMs)}` : undefined;
}

function turnLightsOff() {
  const { classList } = element('darkness');
  classList.remove('is-out');
  void element('darkness').offsetWidth; // Restarts the animation.
  classList.add('is-out');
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
