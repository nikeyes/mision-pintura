import { monsterDrawing } from './monsterDrawing.js';
import { playPop, playVictory } from './sound.js';

const FALL_MS = 350;
const SLOWEST_PACE_MS = 450;
const LONGEST_PILE_MS = 3000;
const SUSPENSE_MS = 900;
const SMALLEST_TOWER = 4;

/** When each monster lands. The one that beats the record keeps everybody waiting. */
export function landingTimes({ defeated, previousRecord }) {
  const pace = Math.min(SLOWEST_PACE_MS, LONGEST_PILE_MS / defeated);
  return Array.from({ length: defeated }, (_, index) =>
    FALL_MS + (index + 1) * pace + (previousRecord > 0 && index >= previousRecord ? SUSPENSE_MS : 0));
}

/** Piles up the defeated monsters next to the line of the record. Leaving the screen stops it all, also the sounds. */
export function buildTower(container, { colors, previousRecord }) {
  const defeated = colors.length;
  const isRecord = defeated > previousRecord;
  const landings = landingTimes({ defeated, previousRecord });
  const screen = container.closest('section');
  screen.classList.toggle('is-record', isRecord);
  screen.style.setProperty('--slots', Math.max(SMALLEST_TOWER, defeated, previousRecord));
  screen.style.setProperty('--previous', previousRecord);
  screen.style.setProperty('--beaten', `${landings[previousRecord]}ms`);
  screen.style.setProperty('--finale', `${landings.at(-1) ?? 0}ms`);
  container.innerHTML = [
    ...colors.map((color, index) => `
      <div class="brick" style="--index:${index};animation-delay:${landings[index] - FALL_MS}ms">
        ${monsterDrawing(color, isRecord && index === defeated - 1 ? 'crown' : undefined)}
      </div>`),
    previousRecord ? `<div class="record-line">Récord: ${previousRecord}</div>` : '',
    `<div class="total">${defeated}</div>`,
  ].join('');
  for (const brick of container.querySelectorAll('.brick')) brick.addEventListener('animationend', playPop);
  if (isRecord) container.querySelector('.total').addEventListener('animationstart', playVictory);
}
