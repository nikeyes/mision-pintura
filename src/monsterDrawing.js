import { RAINBOW, RARE_LOOKS } from './species.js';

const NIGHT = '#0a0620';
const CROWN = `<path d="M-.62-.82L-.78-1.7L-.34-1.3L0-1.88L.34-1.3L.78-1.7L.62-.82Q0-1.02-.62-.82Z" fill="#ffd84a" stroke="${NIGHT}" stroke-width=".06" stroke-linejoin="round"/><circle cy="-1.18" r=".11" fill="#ff2bd6"/>`;
const EARS = '<path d="M-.75-.6L-.7-1.25L-.35-.85ZM.75-.6L.7-1.25L.35-.85Z" fill="#fff"/>';
const HORN = '<path d="M-.2-.9L0-1.9L.2-.9Z" fill="#ffd84a"/>';

const STAR = 'l.1-.24l.1 .24l.26 .02l-.2 .17l.06 .25l-.22-.14l-.22 .14l.06-.25l-.2-.17Z';
const bothSides = (part) => `${part}<g transform="scale(-1 1)">${part}</g>`;
const dots = (places, color, r) => `<g fill="${color}">${places.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;

/** The ones that are not a ball with drips. */
const BODY = {
  popcorn: '<g fill="#fff6dc"><circle cx="-.65" cy="-.45" r=".52"/><circle cy="-.75" r=".58"/><circle cx=".65" cy="-.45" r=".52"/><circle cx="-.8" cy=".25" r=".45"/><circle cx=".8" cy=".25" r=".45"/><circle cx="-.35" cy=".75" r=".45"/><circle cx=".4" cy=".72" r=".45"/></g><circle cy=".05" r=".85"/>',
  gift: '<rect x="-.95" y="-.6" width="1.9" height="1.7" rx=".12"/><rect x="-1.08" y="-.98" width="2.16" height=".42" rx=".1"/><path d="M-.16-.98H.16V1.1H-.16Z" fill="#ffd84a"/><path d="M0-1Q-.85-1.75-.75-1.15Q-.6-.9 0-1Q.85-1.75 .75-1.15Q.6-.9 0-1Z" fill="#ffd84a"/>',
  onion: '<path d="M0-1.5Q.15-1 .75-.75Q1.25-.35 1.1 .3Q.9 1.05 0 1.1Q-.9 1.05-1.1 .3Q-1.25-.35-.75-.75Q-.15-1 0-1.5Z"/><g fill="none" stroke="#fff8" stroke-width=".07"><path d="M-.35-.95Q-1.2 0-.35 1M.35-.95Q1.2 0 .35 1"/></g>',
  snail: '<circle cx=".1" cy="-.45" r="1" fill="#ff8a3c"/><path d="M.1-.45m0-.55a.55 .55 0 1 1-.5 .5a.35 .35 0 1 1 .6 .25" fill="none" stroke="#9a5f2c" stroke-width=".14"/><path d="M-1.2 1.1Q-1.2 .5-.75 .35Q-.75-.55 0-.55Q.75-.55 .75 .35Q1.35 .6 1.4 1.1Z"/>',
  boomerang: '<path d="M-1.15 .95Q-1.35-1 0-1.05Q1.35-1 1.15 .95Q.85 1.2 .62 .9Q.65 .8 0 .78Q-.65 .8-.62 .9Q-.85 1.2-1.15 .95Z"/><path d="M-1.18 .6Q-1.2 1-1.05 1.05Q-.75 1.15-.62 .85L-.62 .7ZM1.18 .6Q1.2 1 1.05 1.05Q.75 1.15 .62 .85L.62 .7Z" fill="#ff3355"/>',
  chest: '<path d="M-1.05-.45Q-1.05-1.25 0-1.25Q1.05-1.25 1.05-.45Z"/><path d="M-1.05-.45H1.05V-.2H-1.05Z" fill="#ffd84a"/><rect x="-1.05" y="-.3" width="2.1" height="1.4" rx=".1"/><path d="M-.95-.3H-.72V1.1H-.95ZM.72-.3H.95V1.1H.72Z" fill="#ffd84a"/>',
  magnet: '<path d="M-1.1 1.1V-.1A1.1 1.1 0 0 1 1.1-.1V1.1H.6V.9H-.6V1.1Z"/><path d="M-1.1 .75H-.55V1.15H-1.1ZM.55 .75H1.1V1.15H.55Z" fill="#fff"/>',
  sock: '<path d="M-.8-1.1H.7V.2Q1.45 .35 1.4 .8Q1.35 1.2 .8 1.2H-.4Q-.9 1.1-.85 .5Z"/><path d="M-.88-1.3H.78V-.88H-.88Z" fill="#fff0dc"/><path d="M.95 .3Q1.45 .4 1.4 .8Q1.35 1.2 .95 1.2ZM-.84 .75Q-.8 1.15-.4 1.2V.75Z" fill="#ff3355"/>',
  toast: '<path d="M-.95 1.1V-.35Q-1.3-.6-1.05-.95Q-.8-1.2 0-1.2Q.8-1.2 1.05-.95Q1.3-.6 .95-.35V1.1Z"/><path d="M-.78 .95V-.4Q-1.05-.65-.85-.85Q-.6-1.03 0-1.03Q.6-1.03 .85-.85Q1.05-.65 .78-.4V.95Z" fill="#fff0dc"/><rect x=".25" y="-.98" width=".42" height=".3" rx=".05" transform="rotate(12 .4 -.8)" fill="#ffd84a"/>',
  spaghetti: '<ellipse cy=".1" rx="1.1" ry=".9"/><g fill="none" stroke="#fff6" stroke-width=".09"><path d="M-1 .1Q0-.9 1 .1M-.95 .4Q0 1.1 .95 .35M-.8-.4Q.1 .1 .8-.4M-.9 .6Q-.2 .1 .7 .75"/></g><path d="M-.6 .8Q-.75 1.2-.55 1.4M-.1 .9Q0 1.2-.1 1.45M.45 .85Q.6 1.1 .5 1.4" fill="none" stroke="currentColor" stroke-width=".13" stroke-linecap="round"/>',
  cactus: '<rect x="-.75" y="-1.2" width="1.5" height="2.1" rx=".72"/><path d="M-.7 .25H-1.15V-.35M.7 .25H1.15V-.35" fill="none" stroke="currentColor" stroke-width=".36" stroke-linecap="round" stroke-linejoin="round"/><path d="M-.75 .8H.75L.6 1.35H-.6Z" fill="#ff8a3c"/><rect x="-.85" y=".72" width="1.7" height=".22" rx=".08" fill="#ff8a3c"/>',
  matryoshka: '<path d="M0-1.35Q.85-1.35 .85-.55Q.85-.3 .8-.2Q1.15 .2 1.1 .65Q1.05 1.2 0 1.2Q-1.05 1.2-1.1 .65Q-1.15 .2-.8-.2Q-.85-.3-.85-.55Q-.85-1.35 0-1.35Z"/><circle cy="-.2" r=".78" fill="#fff0dc"/><path d="M-.6-.7Q0-1.2 .6-.7Q0-.8-.6-.7Z" fill="#9a5f2c"/>',
  worm: '<circle r="1.05"/>',
  egg: `<path d="M0-1.45Q1.05-.7 1.05 .15A1.05 1 0 0 1-1.05 .15Q-1.05-.7 0-1.45Z"/>${dots([[-.6, .55], [.65, -.65]], '#ff5fa8', .15)}${dots([[.7, .5], [-.55, -.75]], '#2fe0c0', .15)}<path d="M-.35-1.2L-.1-.95L.08-1.15L.3-.85" fill="none" stroke="${NIGHT}" stroke-width=".07"/>`,
  inflatable: '<ellipse rx="1.05" ry="1.05"/><path d="M-.2 1.3L0 1L.2 1.3Z"/>',
  bee: '<ellipse rx="1.1" ry="1"/>',
  donut: `<circle r="1.12"/><circle r=".98" fill="#ff7fc0"/>${dots([[-.75, -.45], [.8, .25], [0, .88]], '#fff', .07)}${dots([[-.8, .3], [.72, -.5], [.45, .78]], '#ffe14a', .07)}${dots([[0, -.85], [-.5, .75]], '#3ad0ff', .07)}`,
  iceCream: '<path d="M-.75 .5L0 1.6L.75 .5Z" fill="#e0a050"/><circle cy="-.1" r="1"/><circle cx="-.65" cy=".6" r=".28"/><circle cy=".68" r=".28"/><circle cx=".65" cy=".6" r=".28"/>',
  pizza: `<path d="M-1.2-.8L0 1.4L1.2-.8Z" stroke="currentColor" stroke-width=".2" stroke-linejoin="round"/><path d="M-1.2-.85Q0-1.25 1.2-.85" stroke="#9a5f2c" stroke-width=".34" stroke-linecap="round" fill="none"/>${dots([[0, 1], [-.75, -.55], [.75, -.55]], '#ff3355', .17)}`,
  watermelon: `<path d="M-1.25-.6A1.25 1.7 0 0 0 1.25-.6Z" fill="#2f9e48"/><path d="M-1.1-.6A1.1 1.5 0 0 0 1.1-.6Z" fill="#fff0dc"/><path d="M-1-.6A1 1.36 0 0 0 1-.6Z"/>${dots([[-.75, 0], [.75, 0], [-.55, .4], [.55, .4]], NIGHT, .06)}`,
  poo: '<ellipse cy=".75" rx="1.15" ry=".45"/><ellipse cy=".15" rx=".95" ry=".55"/><ellipse cy="-.45" rx=".7" ry=".5"/><path d="M-.45-.7Q-.1-1.1 .2-1.35Q.35-.9 .45-.6Z"/>',
  diamond: '<path d="M-.7-.95H.7L1.2-.35L0 1.3L-1.2-.35Z"/><path d="M-.7-.95L-.45-.35L0 1.3L.45-.35L.7-.95M-1.2-.35H1.2" stroke="#fff" stroke-width=".05" fill="none"/>',
  cake: '<rect x="-.45" y="-1.5" width=".9" height=".5" rx=".12" fill="#2fe0c0"/><circle cy="-1.6" r=".16" fill="#ff3355"/><rect x="-.8" y="-1.08" width="1.6" height=".5" rx=".12" fill="#ff7fc0"/><rect x="-1.12" y="-.65" width="2.24" height="1.75" rx=".2" fill="#e0a050"/><path d="M-1.12-.45Q-1.12-.65-.9-.65H.9Q1.12-.65 1.12-.45Q.84-.2 .56-.45Q.28-.2 0-.45Q-.28-.2-.56-.45Q-.84-.2-1.12-.45Z" fill="#fff0dc"/>',
};
const BALL = '<ellipse rx="1.1" ry="1"/><ellipse cx="-.65" cy=".8" rx=".22" ry=".34"/><ellipse cx="-.12" cy="1" rx=".27" ry=".38"/><ellipse cx=".4" cy=".9" rx=".22" ry=".34"/><ellipse cx=".8" cy=".62" rx=".17" ry=".26"/>';

/** What each species has behind its body. */
const BEHIND = {
  onion: '<path d="M-.1-1.3L-.35-1.8L0-1.5L.3-1.85L.1-1.3Z" fill="#2f9e48"/>',
  snail: '<path d="M-.35-.3L-.5-.95M.35-.3L.5-.95" stroke="currentColor" stroke-width=".14" stroke-linecap="round"/>',
  magnet: `<g stroke="#5ffbff" stroke-width=".09" stroke-linecap="round">${bothSides('<path d="M-1.35 1.25L-1.5 1.5M-.85 1.35V1.65"/>')}</g>`,
  firefly: `${bothSides('<ellipse cx="-1" cy="-.7" rx=".34" ry=".62" transform="rotate(-45 -1 -.7)" fill="#bfe8ffaa"/>')}<circle cy=".7" r=".95" fill="#f4ff9a55"/><path d="M-.2-.9L-.4-1.45M.2-.9L.4-1.45" stroke="#6d7690" stroke-width=".1" stroke-linecap="round"/>`,
  duck: `<path d="M-.25-.85Q-.3-1.35 0-1.15Q.05-1.5 .3-1.3Q.2-1 .25-.85Z" fill="currentColor"/>${bothSides('<ellipse cx="-1.1" cy=".25" rx=".25" ry=".45" transform="rotate(25 -1.1 .25)" fill="currentColor"/>')}`,
  granny: '<g fill="#fff"><circle cy="-1.2" r=".42"/><ellipse cy="-.55" rx="1.2" ry=".7"/></g>',
  horse: '<g fill="#9a5f2c"><circle cy="-1.05" r=".35"/><circle cx=".55" cy="-.9" r=".36"/><circle cx=".95" cy="-.5" r=".36"/><circle cx="1.15" cy="0" r=".34"/><circle cx="1.15" cy=".45" r=".3"/></g><path d="M-.75-.6L-.65-1.4L-.25-.85ZM.75-.6L.65-1.4L.25-.85Z" fill="currentColor"/>',
  sheep: `<g fill="#fff0dc"><circle cy="-.85" r=".6"/><circle cx="-.7" cy="-.7" r=".5"/><circle cx=".7" cy="-.7" r=".5"/><circle cx="-1.1" cy="-.1" r=".45"/><circle cx="1.1" cy="-.1" r=".45"/><circle cx="-.95" cy=".55" r=".48"/><circle cx=".95" cy=".55" r=".48"/><circle cx="-.4" cy=".95" r=".45"/><circle cx=".4" cy=".95" r=".45"/></g>`,
  worm: '<g fill="#c5f06a" stroke="#2f9e48" stroke-width=".06"><circle cx="1.55" cy=".75" r=".4"/><circle cx="1.2" cy=".55" r=".55"/><circle cx=".75" cy=".4" r=".7"/></g><path d="M-.35-.85L-.5-1.4M.35-.85L.5-1.4" stroke="#2f9e48" stroke-width=".1"/><circle cx="-.5" cy="-1.45" r=".16" fill="#ff3355"/><circle cx=".5" cy="-1.45" r=".16" fill="#ff3355"/>',
  twoFaces: `<g transform="translate(.75 -.1)"><circle r="1" fill="#4aa8ff"/><circle cx=".45" cy="-.2" r=".28" fill="#fff"/><circle cx=".5" cy="-.15" r=".13" fill="${NIGHT}"/></g>${bothSides('<path d="M-.7-.6L-.75-1.4L-.25-.88Z" fill="#ffd84a"/>')}`,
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
  triplets: [['#2fe07a', -1.05], ['#ffa62e', 1.05]].map(([color, x]) => `<g transform="translate(${x} -.35) scale(.62)"><circle r="1" fill="${color}"/><g fill="#fff"><circle cx="-.38" cy="-.25" r=".34"/><circle cx=".38" cy="-.25" r=".34"/></g><g fill="${NIGHT}"><circle cx="-.33" cy="-.2" r=".16"/><circle cx=".33" cy="-.3" r=".16"/></g></g>`).join(''),
  chameleon: '<path d="M.9 .4Q1.7 .5 1.5-.1Q1.3-.45 1.15-.1" stroke="currentColor" stroke-width=".2" stroke-linecap="round" fill="none"/><path d="M-.45-.8Q0-1.9 .45-.8Z" fill="#2f9e48"/>',
  turtle: '<ellipse cy="-.1" rx="1.4" ry="1.2" fill="#9a5f2c"/><g fill="#e0a050"><circle cy="-1.12" r=".17"/><circle cx="-1" cy="-.75" r=".17"/><circle cx="1" cy="-.75" r=".17"/></g>',
  kitten: bothSides('<path d="M-.95-.45L-.9-1.45L-.25-.85Z" fill="currentColor"/><path d="M-.78-.75L-.77-1.2L-.45-.88Z" fill="#ff7fc0"/>'),
  shark: `<path d="M-.4-.8Q-.1-1.4 .35-1.75Q.3-1.2 .55-.8Z" fill="#2f6bff"/>${bothSides('<path d="M-.95 .1L-1.55 .75L-.8 .6Z" fill="#2f6bff"/>')}`,
  bee: bothSides('<ellipse cx="-1" cy="-.75" rx=".35" ry=".6" transform="rotate(-40 -1 -.75)" fill="#bfe8ffaa"/><path d="M-.25-.9L-.45-1.45" stroke="#ffd23e" stroke-width=".08"/><circle cx="-.47" cy="-1.5" r=".12" fill="#ff9a3c"/>'),
  axolotl: bothSides('<path d="M-.9-.6L-1.55-.95M-1-.2L-1.7-.25M-.95 .2L-1.55 .45" stroke="#ff7fc0" stroke-width=".22" stroke-linecap="round"/>'),
  vampire: bothSides('<path d="M-.4 .9L-1.45 .9L-1.35-1L-.6-.5Z" fill="#ff3355"/>'),
  hero: '<path d="M-.8-.2L-1.45 1.35L1.45 1.35L.8-.2Z" fill="#2f6bff"/>',
  phoenix: `${bothSides('<path d="M-.8 .3L-1.6-.7L-1.2-.55L-1.1-.95L-.6-.5Z" fill="#ff3355"/>')}<path d="M-.5-.75L-.6-1.4L-.2-1L0-1.75L.2-1L.6-1.4L.5-.75Z" fill="#ffd84a"/>`,
  glutton: bothSides('<path d="M-.8-.6L-.75-1.35L-.3-.88Z" fill="#ff9a3c"/>'),
  mirror: '<ellipse rx="1.3" ry="1.2" fill="#fff"/>',
  twins: '<g transform="translate(.85 -.45) scale(.7)"><circle r="1" fill="#4fd8ff"/><circle cx=".3" cy="-.25" r=".34" fill="#fff"/><circle cx=".35" cy="-.2" r=".16" fill="#0a0620"/></g>',
  octopus: '<path d="M-.8 .5Q-1.5 .6-1.3 1.2M-.5 .8Q-.9 1.2-.6 1.5M.5 .8Q.9 1.2 .6 1.5M.8 .5Q1.5 .6 1.3 1.2" stroke="currentColor" stroke-width=".3" stroke-linecap="round" fill="none"/>',
};

/** What it wears over its face. */
const IN_FRONT = {
  onion: '<path d="M-.75 .15Q-.9 .45-.75 .5Q-.6 .45-.75 .15ZM.75 .15Q.9 .45 .75 .5Q.6 .45 .75 .15Z" fill="#2f6bff"/>',
  chest: '<g fill="#ffd84a"><circle cx="-.5" cy=".95" r=".16"/><circle cx=".5" cy="1" r=".16"/><circle cy="1.1" r=".18"/></g>',
  sock: '<path d="M-1.15-1.2Q-1.35-1.4-1.15-1.6M-.9-1.4Q-1.1-1.6-.9-1.8" stroke="#9be04a" stroke-width=".1" stroke-linecap="round" fill="none"/>',
  duck: '<ellipse cy=".2" rx=".48" ry=".2" fill="#ff8a3c"/><path d="M-.45 .22Q0 .32 .45 .22" stroke="#9a5f2c" stroke-width=".05" fill="none"/>',
  granny: `<g fill="none" stroke="#ffd84a" stroke-width=".09"><circle cx="-.4" cy="-.25" r=".4"/><circle cx=".4" cy="-.25" r=".4"/></g>${dots([[-.75, .3], [.75, .3]], '#ff7fc0', .15)}${dots([[-.55, .9], [-.28, 1.02], [0, 1.06], [.28, 1.02], [.55, .9]], '#fff', .1)}`,
  spaghetti: '<path d="M-.7-.65Q0-1.15 .7-.65Q.4-.5 0-.6Q-.4-.5-.7-.65Z" fill="#ff3355"/><circle cy="-1.05" r=".36" fill="#9a5f2c"/>',
  cactus: `<path d="M-.75-.72L-.15-.5M.75-.72L.15-.5" stroke="${NIGHT}" stroke-width=".12" stroke-linecap="round"/><path d="M-.45 .2H.45V.8H-.45Z" fill="#4fc46a"/><path d="M-.3 .6Q0 .35 .3 .6" stroke="${NIGHT}" stroke-width=".11" stroke-linecap="round" fill="none"/>${dots([[-.2, -1.25], [.2, -1.25], [0, -1.4]], '#ff5fa8', .18)}<circle cy="-1.25" r=".1" fill="#ffd84a"/>`,
  horse: `<ellipse cy=".45" rx=".7" ry=".45" fill="#fff0dc"/>${dots([[-.25, .3], [.25, .3]], NIGHT, .07)}<path d="M-.35 .55Q0 .8 .35 .55" stroke="${NIGHT}" stroke-width=".09" stroke-linecap="round" fill="none"/><path d="M-.3-1.1Q0-.4 .15-.55Q.3-.8 .3-1.1Z" fill="#9a5f2c"/>`,
  sheep: `<g fill="#fff0dc"><circle cx="-.3" cy="-.8" r=".3"/><circle cx=".3" cy="-.8" r=".3"/><circle cy="-.92" r=".33"/></g>${dots([[-.75, .2], [.75, .2]], '#ff7fc0', .15)}`,
  matryoshka: `${dots([[-.5, .15], [.5, .15]], '#ff3355', .11)}${dots([[-.2, .9], [.2, .9], [0, .75], [0, 1.05]], '#fff', .12)}<circle cy=".9" r=".1" fill="#ffd84a"/>`,
  hatter: `<path d="M-1-.72H1L.95-.55H-.95Z" fill="#3d3478"/><path d="M-.6-.72L-.68-1.7H.68L.6-.72Z" fill="#3d3478"/><path d="M-.62-.95H.62L.6-.72H-.6Z" fill="#ff3355"/><path d="M0 .15Q-.4 0-.65 .25Q-.3 .3 0 .2Q.3 .3 .65 .25Q.4 0 0 .15Z" fill="${NIGHT}"/><path d="M0 .95L-.35 .72V1.18ZM0 .95L.35 .72V1.18Z" fill="#ff3355"/>`,
  ballKing: `${CROWN}<path d="M-.98-.5Q0-.95 .98-.5" stroke="#fff" stroke-width=".18" fill="none"/><circle cx="1.05" cy=".7" r=".42" fill="#ffd23e"/><path d="M.65 .6Q1.05 .85 1.45 .6" stroke="#ff3355" stroke-width=".08" fill="none"/>`,
  invisible: `<circle cy="-1.1" r=".35" fill="#4a35c8"/>${dots([[-.6, .85], [-.3, 1], [0, 1.05], [.3, 1], [.6, .85]], '#ffd84a', .1)}${dots([[-.85, .25], [.1, -.75]], '#39ff88', .16)}${dots([[.85, .15], [-.5, -.7]], '#ff2bd6', .15)}`,
  boss: CROWN,
  queen: `${CROWN}<path d="M-.22 1.35L0 1L.22 1.35Z" fill="#ff5fa8"/>`,
  galaxy: '<g fill="#fff"><circle cx="-.8" cy=".2" r=".07"/><circle cx=".75" cy=".3" r=".09"/><circle cx="0" cy="-.75" r=".08"/><circle cx="-.6" cy=".6" r=".05"/><circle cx=".55" cy="-.7" r=".05"/></g>',
  pirate: `<path d="M-1.05-.5Q0-.95 1.05-.5Q1.15-1 .55-1.05Q.4-1.6 0-1.6Q-.4-1.6-.55-1.05Q-1.15-1-1.05-.5Z" fill="#3d3478"/><circle cy="-1.12" r=".19" fill="#fff"/><circle cx=".4" cy="-.25" r=".36" fill="${NIGHT}"/>`,
  ninja: '<path d="M-1.02-.42Q0-.95 1.02-.42L.95-.68Q0-1.2-.95-.68Z" fill="#ff3355"/><path d="M.95-.6L1.45-.95L1.3-.55L1.5-.25Z" fill="#ff3355"/>',
  astronaut: '<circle r="1.2" fill="#bfe8ff44" stroke="#fff" stroke-width=".12"/><path d="M-.85-.45Q-.65-.85-.3-.95" stroke="#fff" stroke-width=".12" stroke-linecap="round" fill="none"/>',
  mermaid: `<path d="M.55-.75${STAR}" fill="#ffd84a"/>`,
  baby: '<path d="M0-.95Q-.05-1.4 .25-1.3Q.4-1.1 .15-1.1" stroke="currentColor" stroke-width=".1" fill="none"/><ellipse cy=".5" rx=".36" ry=".24" fill="#ff7fc0"/><circle cy=".55" r=".17" fill="none" stroke="#ffd84a" stroke-width=".08"/>',
  wizard: `<path d="M-1.15-.55Q0-.95 1.15-.55L.7-.8L.1-1.95L-.7-.8Z" fill="#4a35c8" stroke="#4a35c8" stroke-width=".1" stroke-linejoin="round"/><path d="M-.12-1.1${STAR}" fill="#ffd84a"/>`,
  twins: '<path d="M0-.95L-.35-1.2V-.7ZM0-.95L.35-1.2V-.7Z" fill="#ffd84a"/>',
  chameleon: '<g fill="none" stroke="#2f9e48" stroke-width=".12"><circle cx="-.4" cy="-.25" r=".38"/><circle cx=".4" cy="-.25" r=".38"/></g>',
  kitten: bothSides('<path d="M-.6 .1L-1.25 0M-.6 .25L-1.25 .35" stroke="#fff" stroke-width=".06" stroke-linecap="round"/><path d="M-.1 .08H0V.2Z" fill="#ff7fc0"/>'),
  shark: '<path d="M-.4 .27L-.28 .45L-.14 .28L0 .46L.14 .28L.28 .45L.4 .27Z" fill="#fff"/>',
  bee: `<g stroke="${NIGHT}" stroke-width=".2" fill="none"><path d="M-.85-.62Q0-.85 .85-.62"/><path d="M-.6 .85Q0 1 .6 .85"/></g>`,
  vampire: `<path d="M-1-.4Q-.75-1.05 0-1.05Q.75-1.05 1-.4Q.6-.75 .3-.72L0-.4L-.3-.72Q-.6-.75-1-.4Z" fill="#3d3478"/>${bothSides('<path d="M-.3 .28L-.2 .55L-.1 .28Z" fill="#fff"/>')}`,
  mummy: '<g stroke="#fff0dc" stroke-width=".2" stroke-linecap="round" fill="none"><path d="M-.65-.8L.6-.68M-1 .12L1 .02M-.9 .5L-.45 .62M.5 .6L.92 .45M-.6 .92L.6 .85"/></g>',
  hero: `<path d="M-1.05-.3Q0-.75 1.05-.3L1.02-.1Q0 .3-1.02-.1Z" fill="#2f6bff" fill-rule="evenodd"/><g fill="#fff"><circle cx="-.4" cy="-.22" r=".25"/><circle cx=".4" cy="-.22" r=".25"/></g><g fill="${NIGHT}"><circle cx="-.35" cy="-.18" r=".13"/><circle cx=".36" cy="-.26" r=".13"/></g>`,
  poo: `<path d="M-.95-.3${STAR}" fill="#2fe0c0"/><path d="M.75-.6${STAR}" fill="#ffd84a"/>`,
  phoenix: '<path d="M-.18 .02L0 .34L.18 .02Z" fill="#ffd84a"/>',
  sleeper: '<path d="M-.95-.55Q-.3-1.95 1.15-1.25Q.75-1.2 .95-.55Z" fill="#2f6bff"/><circle cx="1.2" cy="-1.2" r=".2" fill="#fff"/><path d="M-1-.55Q0-.85 1-.55" stroke="#fff" stroke-width=".24" stroke-linecap="round" fill="none"/>',
  mirror: '<path d="M-.95 .1Q-.9-.55-.4-.8" stroke="#fff" stroke-width=".12" stroke-linecap="round" fill="none"/>',
};

const RAINBOW_FILL = `<linearGradient id="rainbow" gradientUnits="userSpaceOnUse" x1="0" y1="-1" x2="0" y2="1.2">${
  RAINBOW.map((color, index) => `<stop offset="${index / (RAINBOW.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;

const isRainbow = (color) => color === RARE_LOOKS.rainbow.color;

/** `costume` is a species. The one that breaks the record also has a crown. */
export const monsterDrawing = (color, costume, { hasCrown = false } = {}) => `
  <svg viewBox="-1.25 -1.1 2.5 2.5" style="color:${color}">
    ${BEHIND[costume] ?? ''}
    ${isRainbow(color) ? RAINBOW_FILL : ''}
    <g fill="${isRainbow(color) ? 'url(#rainbow)' : color}">${BODY[costume] ?? BALL}</g>
    <g class="eyes"><g fill="#fff"><circle cx="-.4" cy="-.25" r=".34"/><circle cx=".4" cy="-.25" r=".34"/></g><g fill="${NIGHT}"><circle cx="-.33" cy="-.2" r=".16"/><circle cx=".34" cy="-.32" r=".16"/></g></g>
    <g class="mouth" fill="${NIGHT}"><path d="M-.42 .25Q0 .3 .42 .25Q.35 .75 0 .75Q-.35 .75-.42 .25Z"/></g>
    ${IN_FRONT[costume] ?? ''}
    ${hasCrown ? CROWN : ''}
  </svg>`;
