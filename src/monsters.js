import { seededRandom } from './seededRandom.js';

export const ROUND_MS = 60_000;
export const HITS_PER_PLAYER = 6;

const DEGREE = Math.PI / 180;
const COLORS = ['#7dff3a', '#ff6bd9', '#ffc93a', '#4fd8ff', '#b58cff'];
// Children aim with a moving phone, so hits near the edge also count.
const AIM_HELP = 2 * DEGREE;

/**
 * The monster everybody sees. It depends only on data that all phones share, so nobody has to send it.
 * Directions are angles from the place where everybody aimed at the start: `yaw` to the left and `pitch` upwards.
 */
export function monsterAt({ seed, teamHits, playerCount, elapsedMs }) {
  const fullLife = HITS_PER_PLAYER * playerCount;
  const defeated = Math.floor(teamHits / fullLife);
  const leaps = Math.floor(teamHits / (fullLife / 2));
  const place = placeAfter(leaps, seed);
  const seconds = elapsedMs / 1000;
  return {
    defeated,
    leaps,
    life: 1 - (teamHits % fullLife) / fullLife,
    ...monsterLook(seed, defeated),
    yaw: place.yaw + Math.sin(seconds * 1.3) * 4 * DEGREE,
    pitch: place.pitch + Math.sin(seconds * 2.1) * 3 * DEGREE,
  };
}

/** The first monster of the round is number 0. */
export function monsterLook(seed, number) {
  const random = seededRandom(seed + number);
  return { color: COLORS[Math.floor(random() * COLORS.length)], radius: (7 + random() * 4) * DEGREE };
}

/** Every leap goes far from the previous place, so somebody has to turn around. */
function placeAfter(leaps, seed) {
  const random = seededRandom(seed);
  let yaw = 0;
  let pitch;
  for (let leap = 0; leap <= leaps; leap += 1) {
    const turn = (90 + random() * 90) * DEGREE;
    yaw += random() < 0.5 ? turn : -turn;
    pitch = (-5 + random() * 30) * DEGREE;
  }
  return { yaw, pitch };
}

export const isAimedAt = (eye, monster) => angleBetween(eye, monster) < monster.radius + AIM_HELP;

export const angleBetween = (a, b) =>
  Math.acos(Math.min(1, Math.sin(a.pitch) * Math.sin(b.pitch) + Math.cos(a.pitch) * Math.cos(b.pitch) * Math.cos(a.yaw - b.yaw)));
