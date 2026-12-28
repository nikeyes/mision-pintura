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
  frog: '<ellipse cy=".15" rx="1.15" ry=".92"/><circle cx="-.42" cy="-.55" r=".46"/><circle cx=".42" cy="-.55" r=".46"/><ellipse cy=".62" rx=".7" ry=".4" fill="#c9f2a0"/>',
  kangaroo: '<path d="M-.85-.2Q-.85-1 0-1Q.85-1 .85-.2Q1.2 .5 .95 1.2H-.95Q-1.2 .5-.85-.2Z"/>',
  puffer: '<circle r="1"/><path d="M-.98 .2Q0 .75 .98 .2Q.85 1 0 1Q-.85 1-.98 .2Z" fill="#fff6dc"/>',
  bat: '<circle r=".98"/>',
  friedEgg: '<path d="M-1.35-.1Q-1.5-.8-.85-.95Q-.4-1.4 .15-1.15Q.9-1.35 1.15-.7Q1.6-.2 1.25 .4Q1.2 1.1 .5 1.05Q0 1.4-.55 1.1Q-1.3 1.05-1.2 .45Q-1.5 .2-1.35-.1Z" fill="#fff"/><circle r=".88"/>',
  peas: '<path d="M-1.6 0Q-1.1-1.05 0-1.05Q1.1-1.05 1.6 0Q1.1 1.05 0 1.05Q-1.1 1.05-1.6 0Z" fill="#3f8f2c"/><circle cx="-1.05" cy=".08" r=".4"/><circle cx="1.05" cy=".08" r=".4"/><circle r=".88"/>',
  gum: '<path d="M-.95-.75Q0-1.05 .95-.75Q1.25-.1 1 .8Q.5 1.15 .3 .85Q0 1.25-.35 .88Q-.7 1.2-1 .8Q-1.25-.1-.95-.75Z"/>',
  chilli: '<path d="M-.8-.75Q0-1.1 .8-.75Q1.05 .1 .55 .8Q.15 1.4-.75 1.55Q-.3 1.15-.45 .85Q-1.05 .1-.8-.75Z"/>',
  alarmClock: '<path d="M-.7 .75L-.95 1.25M.7 .75L.95 1.25" stroke="currentColor" stroke-width=".26" stroke-linecap="round"/><circle r="1.05"/><circle r=".88" fill="#fff6dc"/>',
  trafficLight: '<rect x="-.88" y="-1.55" width="1.76" height="2.8" rx=".34"/>',
  toiletPaper: '<path d="M-.95-.8V.85Q0 1.25 .95 .85V-.8Z"/><ellipse cy="-.8" rx=".95" ry=".34"/><ellipse cy="-.8" rx=".34" ry=".13" fill="#b98a5c"/>',
  bulb: '<path d="M0-1.3Q1.08-1.25 1.08-.2Q1.05 .4 .5 .85H-.5Q-1.05 .4-1.08-.2Q-1.08-1.25 0-1.3Z"/><path d="M-.45 .85H.45V1.3Q0 1.55-.45 1.3Z" fill="#9aa3bd"/><path d="M-.45 1.02H.45M-.45 1.2H.45" stroke="#5c6580" stroke-width=".07"/>',
  remote: `<rect x="-.82" y="-1.2" width="1.64" height="2.65" rx=".3"/>${dots([[-.4, 1.0], [0, 1.0], [.4, 1.0]], '#fff', .11)}${dots([[-.4, 1.24], [0, 1.24]], '#5ffbff', .09)}${dots([[.42, -.92]], '#ff3355', .13)}`,
  genie: '<path d="M-1-.1Q-1-1.05 0-1.05Q1-1.05 1-.1Q1 .65 .45 .9Q.1 1.05 .35 1.35Q-.35 1.35-.35 .95Q-1 .7-1-.1Z"/>',
  yeti: '<path d="M-1.05 .1Q-1.15-1.1 0-1.15Q1.15-1.1 1.05 .1L1.25 .5L1 .55L1.1 1L.75 .95L.6 1.3L.3 1.05L0 1.35L-.3 1.05L-.6 1.3L-.75 .95L-1.1 1L-1 .55L-1.25 .5Z"/><ellipse cy=".08" rx=".84" ry=".74" fill="#8fc3e6"/>',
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
  hedgehog: '<circle r="1.02"/>',
  parrot: '<path d="M-.95-.1Q-.95-1.1 0-1.1Q.95-1.1 .95-.1Q1 1.15 0 1.2Q-1 1.15-.95-.1Z"/><ellipse cy=".75" rx=".5" ry=".38" fill="#ffd84a"/>',
  penguin: '<path d="M-1-.1Q-1-1.1 0-1.1Q1-1.1 1-.1Q1.1 1.15 0 1.15Q-1.1 1.15-1-.1Z"/><path d="M-.82 0Q-.8-.7-.35-.68Q0-.55 .35-.68Q.8-.7 .82 0Q.85 1.02 0 1.02Q-.85 1.02-.82 0Z" fill="#fff"/>',
  flea: '<ellipse cy=".05" rx="1" ry=".95"/><path d="M-.75 .62Q0 .95 .75 .62M-.5 .85Q0 1.08 .5 .85" stroke="#7a2a3c" stroke-width=".07" fill="none"/>',
  cloud: '<circle cx="-.75" cy=".15" r=".6"/><circle cx=".75" cy=".15" r=".6"/><circle cx="-.4" cy="-.45" r=".65"/><circle cx=".4" cy="-.5" r=".68"/><rect x="-1.1" y="0" width="2.2" height=".85" rx=".42"/>',
  croquette: `<rect x="-1.2" y="-.85" width="2.4" height="1.8" rx=".85"/>${dots([[-.95, -.2], [.95, .3], [-.5, -.7], [.1, -.72], [.75, -.55], [-.8, .55], [.6, .75], [0, .88]], '#f7c77a', .08)}${dots([[-1, .2], [1, -.1], [-.15, -.62], [-.45, .8], [.85, .55]], '#a8611c', .06)}`,
  avocado: '<path d="M0-1.4Q.6-1.4 .75-.7Q1.15-.1 1.1 .4Q1 1.25 0 1.25Q-1 1.25-1.1 .4Q-1.15-.1-.75-.7Q-.6-1.4 0-1.4Z" fill="#3f7a2a"/><path d="M0-1.22Q.48-1.22 .6-.6Q.96-.05 .92 .4Q.85 1.08 0 1.08Q-.85 1.08-.92 .4Q-.96-.05-.6-.6Q-.48-1.22 0-1.22Z" fill="#e4f29a"/>',
  pencil: '<path d="M-.75-.55L0-1.75L.75-.55Z" fill="#ffe3bd"/><path d="M-.27-1.32L0-1.75L.27-1.32Z" fill="#ff2bd6"/><rect x="-.75" y="-.6" width="1.5" height="1.45"/><path d="M-.75 .85H.75V1.05H-.75Z" fill="#cfd6e6"/><path d="M-.75 1.05H.75V1.2Q.75 1.4 .55 1.4H-.55Q-.75 1.4-.75 1.2Z" fill="#ff7fc0"/>',
  snowman: '<circle cy=".75" r=".78"/><circle cy="-.2" r=".88"/>',
  bunny: '<ellipse cy=".08" rx="1" ry=".98"/>',
  pumpkin: '<ellipse cx="-.55" cy=".1" rx=".68" ry=".92"/><ellipse cx=".55" cy=".1" rx=".68" ry=".92"/><ellipse cy=".1" rx=".62" ry="1"/><path d="M-.35-.8Q-.75 .1-.35 1M.35-.8Q.75 .1 .35 1" stroke="#c95a10" stroke-width=".07" fill="none"/>',
  diamond: '<path d="M-.7-.95H.7L1.2-.35L0 1.3L-1.2-.35Z"/><path d="M-.7-.95L-.45-.35L0 1.3L.45-.35L.7-.95M-1.2-.35H1.2" stroke="#fff" stroke-width=".05" fill="none"/>',
  cake: '<rect x="-.45" y="-1.5" width=".9" height=".5" rx=".12" fill="#2fe0c0"/><circle cy="-1.6" r=".16" fill="#ff3355"/><rect x="-.8" y="-1.08" width="1.6" height=".5" rx=".12" fill="#ff7fc0"/><rect x="-1.12" y="-.65" width="2.24" height="1.75" rx=".2" fill="#e0a050"/><path d="M-1.12-.45Q-1.12-.65-.9-.65H.9Q1.12-.65 1.12-.45Q.84-.2 .56-.45Q.28-.2 0-.45Q-.28-.2-.56-.45Q-.84-.2-1.12-.45Z" fill="#fff0dc"/>',
};
const BALL = '<ellipse rx="1.1" ry="1"/><ellipse cx="-.65" cy=".8" rx=".22" ry=".34"/><ellipse cx="-.12" cy="1" rx=".27" ry=".38"/><ellipse cx=".4" cy=".9" rx=".22" ry=".34"/><ellipse cx=".8" cy=".62" rx=".17" ry=".26"/>';

/** What each species has behind its body. */
const BEHIND = {
  waiter: '<path d="M-.8 .5Q-1.5 .6-1.3 1.2M-.5 .8Q-.9 1.2-.6 1.5M.5 .8Q.9 1.2 .6 1.5M.8 .3Q1.5 .2 1.3-.75M-.8 .2Q-1.45 .1-1.4-.4" stroke="currentColor" stroke-width=".28" stroke-linecap="round" fill="none"/>',
  frog: bothSides('<path d="M.7 .7Q1.5 .5 1.3 1.1Q1.2 1.3 .75 1.2Z" fill="currentColor"/>'),
  kangaroo: `${bothSides('<path d="M.25-.85Q.3-1.75 .62-1.7Q.85-1.4 .62-.75Z" fill="currentColor"/><path d="M.42-1Q.42-1.5 .58-1.5Q.68-1.3 .56-.95Z" fill="#ffd9c0"/>')}<path d="M.8 .9Q1.6 1.1 1.6 .4" stroke="currentColor" stroke-width=".26" stroke-linecap="round" fill="none"/>`,
  puffer: `<path d="M-.7-.7L-1-1.15L-.45-.9L-.3-1.4L-.05-1L.25-1.4L.4-.9L.95-1.15L.72-.7L1.2-.55L.95-.2L1.35 .1L.98 .3L1.2 .75L.75 .7L.6 1.15L.2 .95L0 1.35L-.2 .95L-.6 1.15L-.75 .7L-1.2 .75L-.98 .3L-1.35 .1L-.95-.2L-1.2-.55Z" fill="#ff9a3c"/>`,
  bat: `<g class="wings">${bothSides('<path d="M.6-.3L1.65-.9Q1.75-.1 1.6 .55L1.3 .25L1.1 .7L.85 .4Z" fill="#5a4aa0"/>')}</g>${bothSides('<path d="M.3-.85L.7-1.5L.92-.55Z" fill="currentColor"/><path d="M.47-.92L.68-1.25L.78-.72Z" fill="#ff9fcb"/>')}`,
  gum: '<g class="bubble"><circle cx="1.1" cy=".55" r=".55" fill="#ffb3e6cc"/><path d="M.85 .35Q.95 .15 1.15 .15" stroke="#fff" stroke-width=".08" stroke-linecap="round" fill="none"/></g>',
  chilli: `<path d="M-.05-.85Q-.1-1.35 .3-1.6" stroke="#2f9e48" stroke-width=".2" stroke-linecap="round" fill="none"/><g class="smoke" fill="#e6e9f5cc">${bothSides('<circle cx="1.15" cy="-.55" r=".2"/><circle cx="1.4" cy="-.85" r=".27"/>')}</g>`,
  alarmClock: `${bothSides('<path d="M.25-1.02A.48 .48 0 0 1 1-.62Z" fill="#ffd84a"/>')}<path d="M0-1V-1.4" stroke="#6d7690" stroke-width=".12"/><circle cy="-1.42" r=".13" fill="#6d7690"/>`,
  bulb: '<g class="glow" stroke="#ffd84a" stroke-width=".13" stroke-linecap="round"><path d="M0-1.55V-1.85M.95-1.2L1.17-1.42M-.95-1.2L-1.17-1.42M1.35-.3H1.65M-1.35-.3H-1.65"/></g>',
  genie: `<path d="M-.65 1.35Q0 1.05 .65 1.35L1.2 1.15Q1.1 1.65 .3 1.7H-.3Q-.95 1.65-.95 1.35Z" fill="#ffd84a"/>${bothSides('<path d="M.8 .3Q1.45 .35 1.3-.15" stroke="currentColor" stroke-width=".25" stroke-linecap="round" fill="none"/>')}`,
  detective: '<path d="M-.7 .55L-1.25 1.35H1.25L.7 .55Z" fill="#9a7440"/>',
  yeti: bothSides('<path d="M.55-.8Q1.1-1 1-1.5Q1.45-1.1 1-.5Z" fill="#ffe3bd"/>'),
  toothFairy: `<g class="wings">${bothSides('<ellipse cx="1.15" cy="-.45" rx=".38" ry=".7" transform="rotate(38 1.15 -.45)" fill="#bfe8ffcc"/><ellipse cx="1.1" cy=".4" rx=".26" ry=".45" transform="rotate(118 1.1 .4)" fill="#d9f3ffcc"/>')}</g>`,
  puppy: '<path class="tail" d="M.7 .65Q1.35 .6 1.4-.05" stroke="currentColor" stroke-width=".28" stroke-linecap="round" fill="none"/>',
  penguin: `<g class="wings">${bothSides('<path d="M.85-.1Q1.5 .3 1.25 .8Q1 .75 .85 .5Z" fill="currentColor"/>')}</g>${bothSides('<ellipse cx=".4" cy="1.15" rx=".36" ry=".16" fill="#ff9a3c"/>')}`,
  hedgehog: '<path d="M-1.02 .55L-1.5 .4L-1.15 .1L-1.55-.25L-1.1-.35L-1.3-.85L-.82-.72L-.8-1.28L-.38-.95L-.15-1.5L.12-1L.55-1.38L.6-.85L1.12-.98L.98-.5L1.5-.42L1.15-.05L1.52 .25L1.08 .4L1.02 .75Z" fill="#6b4630"/>',
  parrot: `<path d="M-.3 .9L-.45 1.6L0 1.35L.45 1.6L.3 .9Z" fill="#2f6bff"/>${bothSides('<path d="M.8-.2Q1.55 .2 1.2 .95Q.85 .8 .8 .4Z" fill="#2fbf5a"/><path d="M1.02 .55Q1.32 .7 1.2 .95Q.95 .85 .9 .6Z" fill="#ffd84a"/>')}<path d="M-.3-.95L-.45-1.5L-.05-1.15L.1-1.65L.3-1L.3-.9Z" fill="#ffd84a"/>`,
  sloth: bothSides('<path d="M.8 .1Q1.45-.2 1.25-1" stroke="currentColor" stroke-width=".34" stroke-linecap="round" fill="none"/><path d="M1.12-1.05L1.05-1.38M1.25-1.08V-1.42M1.38-1.05L1.45-1.36" stroke="#fff0dc" stroke-width=".08" stroke-linecap="round"/>'),
  flea: bothSides('<path d="M.8 .3L1.45-.3L1.35 1.2M.85 .1L1.25 .05M.7 .75L1.05 1.25" stroke="currentColor" stroke-width=".14" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M.25-.85L.5-1.45" stroke="currentColor" stroke-width=".08" stroke-linecap="round"/>'),
  cloud: '<g class="sun"><circle cx=".85" cy="-.95" r=".42" fill="#ffd84a"/><path d="M.85-1.5V-1.68M1.4-.95H1.58M1.24-1.34L1.37-1.47M.46-1.34L.33-1.47" stroke="#ffd84a" stroke-width=".1" stroke-linecap="round"/></g><g class="rain" stroke="#4fa8ff" stroke-width=".12" stroke-linecap="round"><path d="M-.7 1.05L-.78 1.3M-.25 1.05L-.33 1.38M.25 1.05L.17 1.3M.7 1.05L.62 1.38"/></g>',
  bunny: `<g class="ears">${bothSides('<ellipse cx=".42" cy="-1.3" rx=".25" ry=".68" transform="rotate(10 .42 -1.3)" fill="currentColor"/><ellipse cx=".42" cy="-1.25" rx=".12" ry=".46" transform="rotate(10 .42 -1.25)" fill="#ff7fc0"/>')}</g>`,
  pumpkin: '<path d="M-.12-.8Q-.15-1.25-.4-1.4L-.1-1.5Q.2-1.25 .16-.8Z" fill="#2f9e48"/><path d="M.1-.95Q.55-1.45 .9-1.05Q.55-.75 .1-.95Z" fill="#2f9e48"/>',
  snowman: `${bothSides('<path d="M.7 .5L1.4 .05M1.15 .2L1.2-.12M1.2 .17L1.5 .25" stroke="#9a5f2c" stroke-width=".09" stroke-linecap="round" fill="none"/>')}`,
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
  waiter: `<path d="M0 .95L-.35 .75V1.15ZM0 .95L.35 .75V1.15Z" fill="${NIGHT}"/><g class="tray"><ellipse cx="1.25" cy="-.95" rx=".55" ry=".13" fill="#dfe6f5"/><path d="M.95-1.05V-1.4H1.2V-1.05Z" fill="#5ffbff"/><path d="M1.3-1.05L1.35-1.35H1.6L1.55-1.05Z" fill="#ff5fa8"/></g><g class="balls"><circle cx="-.7" cy="-1.25" r=".16" fill="#ff3355"/><circle cy="-1.6" r=".16" fill="#ffd84a"/><circle cx=".7" cy="-1.25" r=".16" fill="#2fe0c0"/></g>`,
  frog: `<path class="tongue" d="M.1 .5Q.8 .5 1.2-.6" stroke="#ff5fa8" stroke-width=".18" stroke-linecap="round" fill="none"/><g class="fly"><circle cx="1.25" cy="-.7" r=".12" fill="${NIGHT}" stroke="#fff" stroke-width=".04"/><ellipse cx="1.15" cy="-.86" rx=".13" ry=".07" fill="#bfe8ff"/><ellipse cx="1.36" cy="-.86" rx=".13" ry=".07" fill="#bfe8ff"/></g>`,
  kangaroo: `<ellipse cy=".12" rx=".15" ry=".11" fill="${NIGHT}"/><g class="joey"><circle cy=".82" r=".28" fill="#e6aa73"/><path d="M-.2 .65L-.28 .32L-.04 .58ZM.2 .65L.28 .32L.04 .58Z" fill="#e6aa73"/><circle cx="-.1" cy=".78" r=".06" fill="${NIGHT}"/><circle cx=".1" cy=".78" r=".06" fill="${NIGHT}"/></g><path d="M-.55 .88Q0 1.1 .55 .88Q.5 1.25 0 1.25Q-.5 1.25-.55 .88Z" fill="#a8652f"/>`,
  bat: bothSides('<path d="M.08 .27L.18 .52L.28 .27Z" fill="#fff"/>'),
  peas: '<path d="M-1.6 0Q-1.1 1.25 0 1.25Q1.1 1.25 1.6 0Q1.1 .85 0 .88Q-1.1 .85-1.6 0Z" fill="#54ad3a"/><path d="M1.5-.05Q1.75-.2 1.75-.45" stroke="#3f8f2c" stroke-width=".12" stroke-linecap="round" fill="none"/>',
  gum: '<path d="M-.75-.6Q-.45-.75-.15-.76" stroke="#fff" stroke-width=".11" stroke-linecap="round" fill="none"/>',
  chilli: '<path d="M-.85-.72Q-.6-1.12 0-1.05Q.6-1.12 .85-.72Q.55-.6 .35-.75Q.1-.55-.1-.75Q-.45-.58-.85-.72Z" fill="#2f9e48"/>',
  alarmClock: `<g stroke="${NIGHT}" stroke-width=".07" stroke-linecap="round"><path d="M0-.78V-.68M.78 0H.68M-.78 0H-.68"/></g>`,
  trafficLight: `<circle cx="-.5" cy="-1.17" r=".2" fill="#5c1622"/><circle cy="-1.17" r=".2" fill="#6b4a10"/><circle cx=".5" cy="-1.17" r=".2" fill="#39ff88" class="green"/><g class="red"><circle cx="-.5" cy="-1.17" r=".24" fill="#ff3355"/><circle cx=".5" cy="-1.17" r=".21" fill="#124a28"/></g>`,
  toiletPaper: '<path class="strip" d="M.95-.4Q1.3-.35 1.25 .3Q1.2 .9 1.5 1.35L1.1 1.45Q.85 .9 .95 .3Z" fill="#fff"/><path d="M-.95 .7Q0 1.08 .95 .7" stroke="#b7c3e0" stroke-width=".06" stroke-dasharray=".14 .1" fill="none"/>',
  bulb: '<path d="M-.75-.7Q-.55-1-.2-1.08" stroke="#fff" stroke-width=".12" stroke-linecap="round" fill="none"/>',
  genie: `<path d="M-.85-.6Q-.8-1.25 0-1.3Q.8-1.25 .85-.6Q0-.95-.85-.6Z" fill="#8a4bff"/><circle cy="-.95" r=".15" fill="#ff3355"/><path d="M0-1.1Q-.15-1.65 .2-1.75Q.3-1.4 .1-1.1Z" fill="#ffd84a"/><path class="wish" d="M1-1.1${STAR}" fill="#ffd84a"/>`,
  detective: `<path d="M-1.2-.55Q0-.95 1.2-.55Q1.15-.72 .75-.8Q.7-1.5 0-1.5Q-.7-1.5-.75-.8Q-1.15-.72-1.2-.55Z" fill="#8a6433"/><path d="M-.76-.82Q0-1.08 .76-.82L.74-1Q0-1.25-.74-1Z" fill="#3a2a1a"/><g class="lens"><path d="M.75 .2L1.2 .85" stroke="#6b4a2a" stroke-width=".18" stroke-linecap="round"/><circle cx=".42" cy="-.25" r=".5" fill="#bfe8ff44" stroke="#ffd84a" stroke-width=".11"/></g>`,
  yeti: `${bothSides('<path d="M.2 .27L.28 .52L.36 .27Z" fill="#fff"/>')}<path d="M-.45-1.05L-.3-1.4L-.1-1.12L.05-1.5L.2-1.12L.42-1.35L.45-1Z" fill="#fff"/>`,
  toothFairy: `<path d="M-.4-.85L-.45-1.3L-.18-1.08L0-1.45L.18-1.08L.45-1.3L.4-.85Z" fill="#ffd84a"/><path d="M.95 .75L1.35 .15" stroke="#fff" stroke-width=".08" stroke-linecap="round"/><path d="M1.1-.05Q1.2-.25 1.35-.15Q1.5-.25 1.6-.05Q1.6 .15 1.5 .35L1.42 .15H1.28L1.2 .35Q1.1 .15 1.1-.05Z" fill="#fff"/><g class="coin"><circle cx="-1.15" cy=".85" r=".3" fill="#ffd84a" stroke="#ff9a3c" stroke-width=".07"/><path d="M-1.22 .72V.98" stroke="#ff9a3c" stroke-width=".07"/></g>`,
  puppy: `${bothSides('<path d="M.55-.95Q1.35-1.1 1.3-.2Q1.2 .25 .95-.05Q.95-.55 .55-.95Z" fill="#9a5f2c"/>')}<ellipse cy=".12" rx=".17" ry=".12" fill="${NIGHT}"/>`,
  penguin: '<path d="M-.26 .1Q0-.04 .26 .1L0 .4Z" fill="#ff9a3c"/>',
  hedgehog: `<ellipse cy=".14" rx=".15" ry=".12" fill="${NIGHT}"/><g class="curled"><path d="M0-1.35L.3-1.05L.75-1.15L.8-.72L1.22-.6L1.05-.2L1.4 .1L1.05 .38L1.15 .82L.72 .85L.5 1.25L.15 1L-.25 1.28L-.45 .95L-.9 1L-.92 .58L-1.32 .4L-1.08 .05L-1.35-.32L-.95-.5L-.98-.95L-.52-.92L-.35-1.32Z" fill="#6b4630"/><path d="M-.4-.4L-.2-.7M.3-.45L.5-.7M-.6 .2L-.35-.05M.1 .15L.3-.1M.6 .35L.8 .1M-.2 .7L0 .45" stroke="#d9a679" stroke-width=".09" stroke-linecap="round"/></g>`,
  parrot: '<path d="M-.3 .05Q0-.22 .3 .05Q.32 .42 0 .62Q.08 .4-.12 .38Q-.32 .3-.3 .05Z" fill="#ffd84a"/>',
  sloth: `${bothSides('<path d="M.1-.42Q.4-.7 .74-.42Q1 0 .72 .14Q.75-.2 .1-.42Z" fill="#5d4632"/>')}<path d="M-.75-.36Q-.4-.7-.05-.36L-.05-.25H-.75ZM.05-.36Q.4-.7 .75-.36V-.25H.05Z" fill="#b99a7c"/><ellipse cy=".12" rx=".15" ry=".1" fill="${NIGHT}"/>`,
  avocado: '<g class="stone"><circle cy=".92" r=".36" fill="#a5643a"/><path d="M-.18 .82Q-.12 .7 .02 .68" stroke="#fff8" stroke-width=".07" stroke-linecap="round" fill="none"/></g>',
  pencil: '<path class="heart" d="M1.35-.75Q.85-1.15 1.1-1.4Q1.3-1.52 1.38-1.28Q1.5-1.52 1.68-1.38Q1.9-1.12 1.35-.75Z" fill="none" stroke="#ff2bd6" stroke-width=".1" stroke-linejoin="round"/>',
  snowman: `<path d="M-.72-.82H.72V-.98H-.72Z" fill="#3d3478"/><path d="M-.45-.95V-1.6H.45V-.95Z" fill="#3d3478"/><path d="M-.45-1.12H.45V-.98H-.45Z" fill="#ff3355"/><path d="M-.05 0L.55 .14L-.05 .22Z" fill="#ff8a3c"/>${dots([[0, .95], [0, 1.25]], '#3d3478', .08)}`,
  bunny: `<path d="M-.13 .06H.13L0 .2Z" fill="#ff5fa8"/><path d="M-.13 .28H-.01V.5H-.13ZM.01 .28H.13V.5H.01Z" fill="#fff"/>${bothSides('<circle cx=".72" cy=".25" r=".16" fill="#ff7fc0"/>')}`,
  pumpkin: '<path d="M-.3 .27L-.2 .42L-.1 .28M.06 .28L.16 .42L.26 .27" fill="#ff8a2a"/>',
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

const PACIFIER = '<ellipse cy=".5" rx=".36" ry=".24" fill="#5ffbff"/><circle cy=".56" r=".17" fill="none" stroke="#ffd84a" stroke-width=".08"/>';

const SHELL_CRACKS = ['<path d="M-1-.1L-.7-.35L-.45-.05L-.2-.3"/>', '<path d="M-.2-.3L.1 0L.4-.3L.65-.02L1-.25"/>'];

/** An egg that nobody knows what is inside, with more cracks after each mission. */
export const eggDrawing = (cracks, accessories = []) => `
  <svg viewBox="-1.25 -1.1 2.5 2.5">
    <path d="M0-1.45Q1.05-.7 1.05 .15A1.05 1.1 0 0 1-1.05 .15Q-1.05-.7 0-1.45Z" fill="#fff0dc"/>
    ${dots([[-.55, .6], [.6, -.6], [.1, .95]], '#ff5fa8', .17)}${dots([[.65, .5], [-.5, -.7]], '#2fe0c0', .17)}${dots([[0, .4], [.1, -1.02]], '#ffd84a', .15)}
    <g fill="none" stroke="${NIGHT}" stroke-width=".08" stroke-linejoin="round">${SHELL_CRACKS.slice(0, cracks).join('')}</g>
    ${accessories.join('')}
  </svg>`;

/** `costume` is a species, or a pet of its own. `accessories` are the drawings of what it wears. The one that breaks the record also has a crown. */
export const monsterDrawing = (color, costume, { hasCrown = false, hasPacifier = false, accessories = [] } = {}) => `
  <svg viewBox="-1.25 -1.1 2.5 2.5" style="color:${color}">
    ${BEHIND[costume] ?? ''}
    ${isRainbow(color) ? RAINBOW_FILL : ''}
    <g fill="${isRainbow(color) ? 'url(#rainbow)' : color}">${BODY[costume] ?? BALL}</g>
    <g class="eyes"><g fill="#fff"><circle cx="-.4" cy="-.25" r=".34"/><circle cx=".4" cy="-.25" r=".34"/></g><g fill="${NIGHT}"><circle cx="-.33" cy="-.2" r=".16"/><circle cx=".34" cy="-.32" r=".16"/></g></g>
    <g class="mouth" fill="${NIGHT}"><path d="M-.42 .25Q0 .3 .42 .25Q.35 .75 0 .75Q-.35 .75-.42 .25Z"/></g>
    ${IN_FRONT[costume] ?? ''}
    ${hasPacifier ? PACIFIER : ''}
    ${accessories.join('')}
    ${hasCrown ? CROWN : ''}
  </svg>`;
