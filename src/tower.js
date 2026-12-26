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
        ${monsterDrawing(color, isRecord && index === defeated - 1)}
      </div>`),
    previousRecord ? `<div class="record-line">Récord: ${previousRecord}</div>` : '',
    `<div class="total">${defeated}</div>`,
  ].join('');
  for (const brick of container.querySelectorAll('.brick')) brick.addEventListener('animationend', playPop);
  if (isRecord) container.querySelector('.total').addEventListener('animationstart', playVictory);
}

const CROWN = '<path d="M-.62-.82L-.78-1.7L-.34-1.3L0-1.88L.34-1.3L.78-1.7L.62-.82Q0-1.02-.62-.82Z" fill="#ffd84a" stroke="#0a0620" stroke-width=".06" stroke-linejoin="round"/><circle cy="-1.18" r=".11" fill="#ff2bd6"/>';

const monsterDrawing = (color, hasCrown) => `
  <svg viewBox="-1.25 -1.1 2.5 2.5">
    <g fill="${color}"><ellipse rx="1.1" ry="1"/><ellipse cx="-.65" cy=".8" rx=".22" ry=".34"/><ellipse cx="-.12" cy="1" rx=".27" ry=".38"/><ellipse cx=".4" cy=".9" rx=".22" ry=".34"/><ellipse cx=".8" cy=".62" rx=".17" ry=".26"/></g>
    <g fill="#fff"><circle cx="-.4" cy="-.25" r=".34"/><circle cx=".4" cy="-.25" r=".34"/></g>
    <g fill="#0a0620"><circle cx="-.33" cy="-.2" r=".16"/><circle cx=".34" cy="-.32" r=".16"/><path d="M-.42 .25Q0 .3 .42 .25Q.35 .75 0 .75Q-.35 .75-.42 .25Z"/></g>
    ${hasCrown ? CROWN : ''}
  </svg>`;
