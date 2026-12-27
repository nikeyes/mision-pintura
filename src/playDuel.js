import { DUEL_MS, FULL_LIFE, duelAt } from './duel.js';
import { loadOnce } from './loadOnce.js';
import { IMAGE_SIDE } from './people.js';
import { createPersonFinder } from './personFinder.js';
import { element } from './screens.js';
import { playAppear, playBurst, playPrize, playSlimed } from './sound.js';
import {
  crosshair, enterStage, firePaint, isOnStage, leaveStage, overlay, scene, slime, squareInCrosshair, stageSize, turnEye,
} from './stage.js';

// The last hits of the rival need a moment to arrive, so that both get the same result.
const LAST_HITS_MS = 800;
const LITTLE_LIFE = 50;

export const loadPersonFinder = loadOnce(createPersonFinder);

/**
 * Two players paint each other. Whoever is in the crosshair is the rival, because nobody else plays.
 * `me` and `rival` are `{ number, color }`. `elapsedMs()` and `hits()` are shared, so both phones show the same duel.
 */
export function playDuel({ me, rival, elapsedMs, hits, onHit, onOver }) {
  const duelNow = () => {
    const players = duelAt({ players: [me.number, rival.number], hits: hits(), elapsedMs: Math.min(elapsedMs(), DUEL_MS) });
    return { mine: players.get(me.number), theirs: players.get(rival.number) };
  };
  const round = { pullTrigger };
  let shown = duelNow();
  let person;

  async function lookForRival() {
    const findPerson = await loadPersonFinder();
    while (isOnStage(round)) {
      try {
        person = await findPerson(await squareInCrosshair(IMAGE_SIDE));
      } catch (error) {
        // The camera may have no image for a moment.
        console.error(error);
        person = undefined;
        await new Promise(requestAnimationFrame);
      }
    }
  }

  const isTimeUp = () => elapsedMs() >= DUEL_MS;
  const canPaint = ({ theirs }) => Boolean(person) && !theirs.isOut && !isTimeUp();

  function pullTrigger() {
    const duel = duelNow();
    if (duel.mine.isOut) return;
    const isHit = canPaint(duel);
    if (firePaint({ isHit }) && isHit && !duel.theirs.isProtected) onHit({ target: rival.number, at: Math.round(elapsedMs()) });
  }

  function announceChanges({ mine, theirs }, now) {
    if (theirs.timesHit > shown.theirs.timesHit) {
      const isEliminated = mine.eliminations > shown.mine.eliminations;
      overlay.showMessage(isEliminated ? '¡Eliminado!' : '¡Le has dado!', now);
      if (isEliminated) playPrize();
    }
    if (mine.timesHit > shown.mine.timesHit) {
      navigator.vibrate?.(mine.isOut ? 600 : 200);
      if (mine.isOut) playBurst();
      else {
        overlay.showMessage('¡Te han dado!', now);
        slime.stain(rival.color);
        playSlimed();
      }
    }
    if (shown.mine.isOut && !mine.isOut) {
      slime.clear();
      overlay.showMessage('¡Has vuelto!', now);
      playAppear();
    }
  }

  function playFrame(now) {
    const duel = duelNow();
    const { mine, theirs } = duel;
    if (elapsedMs() >= DUEL_MS + LAST_HITS_MS) {
      leaveStage(round);
      onOver(duel);
      return;
    }
    announceChanges(duel, now);
    shown = duel;

    const isAiming = canPaint(duel) && !mine.isOut;
    turnEye();
    scene.render(now);
    overlay.draw({
      crosshair: crosshair(),
      color: isAiming ? rival.color : undefined,
      frame: isAiming ? { ...onScreen(person), isGlowing: theirs.isProtected } : undefined,
      cover: mine.isOut ? { color: rival.color, text: `Vuelves en ${Math.ceil(mine.backInMs / 1000)}` } : undefined,
      now,
    });
    element('defeated').textContent = mine.eliminations;
    element('time').textContent = Math.max(0, Math.ceil((DUEL_MS - elapsedMs()) / 1000));
    element('own-life').textContent = mine.life;
    element('own-life').classList.toggle('is-little', mine.life <= LITTLE_LIFE);
    element('life-bar').hidden = !isAiming;
    element('life').style.width = `${(theirs.life / FULL_LIFE) * 100}%`;
    element('life').style.background = rival.color;
  }

  enterStage(round, { color: me.color, playFrame });
  lookForRival().catch(console.error);
  return { stop: () => leaveStage(round) };
}

/** From parts of the square around the crosshair to pixels of the screen. */
function onScreen({ x, y, width, height }) {
  const size = stageSize();
  const side = Math.min(size.width, size.height);
  return {
    x: (size.width - side) / 2 + x * side,
    y: (size.height - side) / 2 + y * side,
    width: width * side,
    height: height * side,
  };
}
