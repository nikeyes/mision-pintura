import { RAINBOW, RARE_LOOKS } from './species.js';

const NIGHT = '#0a0620';
const CROWN = `<path d="M-.62-.82L-.78-1.7L-.34-1.3L0-1.88L.34-1.3L.78-1.7L.62-.82Q0-1.02-.62-.82Z" fill="#ffd84a" stroke="${NIGHT}" stroke-width=".06" stroke-linejoin="round"/><circle cy="-1.18" r=".11" fill="#ff2bd6"/>`;
const EARS = '<path d="M-.75-.6L-.7-1.25L-.35-.85ZM.75-.6L.7-1.25L.35-.85Z" fill="#fff"/>';
const HORN = '<path d="M-.2-.9L0-1.9L.2-.9Z" fill="#ffd84a"/>';

/** What each species has behind its body. */
const BEHIND = {
  fast: '<path d="M-.5-.8L-.4-1.45L-.12-.95L0-1.6L.12-.95L.4-1.45L.5-.8Z" fill="currentColor"/>',
  golden: '<path d="M-.6-.75L-.6-1.4L-.3-1L0-1.6L.3-1L.6-1.4L.6-.75Q0-1.1-.6-.75Z" fill="#fff"/>',
  lava: '<path d="M-.75-.65L-.85-1.5L-.35-.85ZM.75-.65L.85-1.5L.35-.85Z" fill="#ffc93a"/>',
  ice: '<path d="M-.55-.75L-.5-1.5L-.2-.95L0-1.65L.2-.95L.5-1.5L.55-.75Z" fill="#fff"/>',
  robot: '<path d="M0-.9V-1.4" stroke="#6d7690" stroke-width=".14"/><circle cy="-1.5" r=".18" fill="#ff3355"/>',
  unicorn: HORN,
  rainbow: EARS + HORN,
  dragon: '<path d="M-.8-.1L-1.5-.9L-1.35-.3L-1.6 0L-1.2 .1ZM.8-.1L1.5-.9L1.35-.3L1.6 0L1.2 .1Z" fill="#ff8a3c"/><path d="M-.6-.7L-.7-1.4L-.25-.9ZM.6-.7L.7-1.4L.25-.9Z" fill="#ffd84a"/>',
  dinosaur: '<path d="M-1-.3L-1.25-.85L-.7-.75L-.7-1.35L-.2-.95L0-1.55L.2-.95L.7-1.35L.7-.75L1.25-.85L1-.3Z" fill="#ff9a3c"/>',
  mermaid: '<path d="M-1 .6Q-1.4-.9 0-1.2Q1.4-.9 1 .6Z" fill="#ff5fa8"/><path d="M0 1L-.6 1.6Q0 1.35 .6 1.6Z" fill="#2fe0c0"/>',
  giantUnicorn: `<path d="M.2-1Q1.5-1 1.2 .7L.8 .2Z" fill="#b06bff"/><path d="M-.2-1Q-1.5-1-1.2 .7L-.8 .2Z" fill="#3ad0ff"/>${EARS}${HORN}`,
  octopus: '<path d="M-.8 .5Q-1.5 .6-1.3 1.2M-.5 .8Q-.9 1.2-.6 1.5M.5 .8Q.9 1.2 .6 1.5M.8 .5Q1.5 .6 1.3 1.2" stroke="currentColor" stroke-width=".3" stroke-linecap="round" fill="none"/>',
};

/** What it wears over its face. */
const IN_FRONT = {
  boss: CROWN,
  galaxy: '<g fill="#fff"><circle cx="-.8" cy=".2" r=".07"/><circle cx=".75" cy=".3" r=".09"/><circle cx="0" cy="-.75" r=".08"/><circle cx="-.6" cy=".6" r=".05"/><circle cx=".55" cy="-.7" r=".05"/></g>',
  pirate: `<path d="M-1.05-.5Q0-.95 1.05-.5Q1.15-1 .55-1.05Q.4-1.6 0-1.6Q-.4-1.6-.55-1.05Q-1.15-1-1.05-.5Z" fill="#3d3478"/><circle cy="-1.12" r=".19" fill="#fff"/><circle cx=".4" cy="-.25" r=".36" fill="${NIGHT}"/>`,
  ninja: '<path d="M-1.02-.42Q0-.95 1.02-.42L.95-.68Q0-1.2-.95-.68Z" fill="#ff3355"/><path d="M.95-.6L1.45-.95L1.3-.55L1.5-.25Z" fill="#ff3355"/>',
  astronaut: '<circle r="1.2" fill="#bfe8ff44" stroke="#fff" stroke-width=".12"/><path d="M-.85-.45Q-.65-.85-.3-.95" stroke="#fff" stroke-width=".12" stroke-linecap="round" fill="none"/>',
  mermaid: '<path d="M.55-.75l.1-.24l.1 .24l.26 .02l-.2 .17l.06 .25l-.22-.14l-.22 .14l.06-.25l-.2-.17Z" fill="#ffd84a"/>',
};

const RAINBOW_FILL = `<linearGradient id="rainbow" gradientUnits="userSpaceOnUse" x1="0" y1="-1" x2="0" y2="1.2">${
  RAINBOW.map((color, index) => `<stop offset="${index / (RAINBOW.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;

const isRainbow = (color) => color === RARE_LOOKS.rainbow.color;

/** `costume` is a species. The one that breaks the record also has a crown. */
export const monsterDrawing = (color, costume, { hasCrown = false } = {}) => `
  <svg viewBox="-1.25 -1.1 2.5 2.5" style="color:${color}">
    ${BEHIND[costume] ?? ''}
    ${isRainbow(color) ? RAINBOW_FILL : ''}
    <g fill="${isRainbow(color) ? 'url(#rainbow)' : color}"><ellipse rx="1.1" ry="1"/><ellipse cx="-.65" cy=".8" rx=".22" ry=".34"/><ellipse cx="-.12" cy="1" rx=".27" ry=".38"/><ellipse cx=".4" cy=".9" rx=".22" ry=".34"/><ellipse cx=".8" cy=".62" rx=".17" ry=".26"/></g>
    <g fill="#fff"><circle cx="-.4" cy="-.25" r=".34"/><circle cx=".4" cy="-.25" r=".34"/></g>
    <g fill="${NIGHT}"><circle cx="-.33" cy="-.2" r=".16"/><circle cx=".34" cy="-.32" r=".16"/><path d="M-.42 .25Q0 .3 .42 .25Q.35 .75 0 .75Q-.35 .75-.42 .25Z"/></g>
    ${IN_FRONT[costume] ?? ''}
    ${hasCrown ? CROWN : ''}
  </svg>`;
