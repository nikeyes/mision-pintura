import { seededRandom } from './seededRandom.js';

export const FLEE_MS = 1600;
const DEGREE = Math.PI / 180;
const ENTER_MS = 600;
const PUFF_MS = 1500;
// Children aim with a moving phone, so hits near the edge also count.
const AIM_HELP = 2 * DEGREE;

/**
 * `sway` is how far it moves around its place, in degrees, and `speed` how fast. `flees` is how many times it flies away,
 * and `lifeToStop` how much life it must lose while it puffs, so that it does not spit.
 */
export const MONSTER_TYPES = {
  small: { life: 3, radius: 6, color: '#ff6bd9', sway: 5, speed: 1.3 },
  fast: { life: 2, radius: 6, color: '#4fd8ff', sway: 20, speed: 1.6, flees: 1 },
  scared: { life: 6, radius: 8, color: '#ffc93a', sway: 4, speed: 1.6, flees: 2 },
  fat: { life: 6, radius: 12, color: '#7dff3a', sway: 3, speed: 0.8, attackEveryMs: 5000, lifeToStop: 1 },
  boss: { lifePerPlayer: 14, radius: 18, color: '#b58cff', sway: 30, speed: 0.5, attackEveryMs: 4500, lifeToStop: 3 },
  golden: { life: 3, radius: 8, color: '#ffe45c', sway: 35, speed: 1.1 },
};

/**
 * What its hits, `{ at, damage }`, did to a monster. It depends only on data that all phones share.
 * Places are angles from where everybody aimed at the start: `yaw` to the left and `pitch` upwards.
 * With `from`, it enters flying from there.
 */
export function liveMonster({ id, type, seed, playerCount, arrivesAt, place, from, hits }) {
  const { life, lifePerPlayer, flees = 0 } = MONSTER_TYPES[type];
  const fullLife = life ?? lifePerPlayer * playerCount;
  const story = { id, type, fullLife, place, from, leavesAt: arrivesAt, landsAt: arrivesAt + ENTER_MS, isFleeing: false, lost: 0, hits: [] };
  for (const { at, damage } of hits) {
    if (at < story.landsAt) continue;
    const lostBefore = story.lost;
    const passes = (part) => Math.floor(lostBefore / part) < Math.floor(story.lost / part);
    story.hits.push({ at, damage });
    story.lost += damage;
    if (passes(fullLife / 2)) story.halfLifeAt ??= at;
    if (story.lost >= fullLife) {
      story.defeatedAt = at;
      break;
    }
    if (flees && passes(fullLife / (flees + 1))) {
      const here = placeAt(story, at);
      Object.assign(story, { from: here, place: farFrom(here, seed + id + story.lost), leavesAt: at, landsAt: at + FLEE_MS, isFleeing: true });
    }
  }
  return story;
}

/** How the monster looks at a moment. `puff` grows from 0 to 1 before it spits. */
export function monsterAt(story, elapsedMs) {
  const { id, type, fullLife, lost, from, leavesAt, landsAt, isFleeing } = story;
  const { color, radius } = MONSTER_TYPES[type];
  const isMoving = elapsedMs < landsAt;
  const size = isMoving && !from ? Math.max(0, elapsedMs - leavesAt) / ENTER_MS : 1;
  return {
    id,
    type,
    color,
    radius: radius * DEGREE * size,
    life: Math.max(0, 1 - lost / fullLife),
    canBeHit: !isMoving,
    isFleeing: isFleeing && isMoving,
    ...attackAt(story, elapsedMs),
    ...placeAt(story, elapsedMs),
  };
}

function attackAt({ type, hits, landsAt }, elapsedMs) {
  const { attackEveryMs, lifeToStop } = MONSTER_TYPES[type];
  if (!attackEveryMs || elapsedMs < landsAt) return { puff: 0, spits: 0 };
  const isStopped = (spitsAt) =>
    hits.reduce((lost, { at, damage }) => lost + (at >= spitsAt - PUFF_MS && at < spitsAt ? damage : 0), 0) >= lifeToStop;
  let spits = 0;
  let spitsAt = landsAt + attackEveryMs;
  for (; spitsAt <= elapsedMs; spitsAt += attackEveryMs) if (!isStopped(spitsAt)) spits += 1;
  const progress = 1 - (spitsAt - elapsedMs) / PUFF_MS;
  return { puff: progress > 0 && !isStopped(spitsAt) ? progress : 0, spits };
}

export function placeAt({ type, place, from, leavesAt, landsAt }, elapsedMs) {
  if (elapsedMs < landsAt && from) {
    const progress = Math.max(0, elapsedMs - leavesAt) / (landsAt - leavesAt);
    const eased = progress * progress * (3 - 2 * progress);
    return {
      yaw: from.yaw + (place.yaw - from.yaw) * eased,
      pitch: from.pitch + (place.pitch - from.pitch) * eased + Math.sin(progress * Math.PI) * 8 * DEGREE,
    };
  }
  const { sway, speed } = MONSTER_TYPES[type];
  const seconds = Math.max(0, elapsedMs - landsAt) / 1000;
  return {
    yaw: place.yaw + Math.sin(seconds * speed) * sway * DEGREE,
    pitch: place.pitch + Math.sin(seconds * speed * 1.7) * Math.min(sway, 6) * DEGREE,
  };
}

function farFrom({ yaw }, seed) {
  const random = seededRandom(seed);
  const turn = (90 + random() * 90) * DEGREE;
  return { yaw: yaw + (random() < 0.5 ? turn : -turn), pitch: comfortablePitch(random) };
}

export const comfortablePitch = (random) => (-5 + random() * 25) * DEGREE;

export const isAimedAt = (eye, monster, reach = AIM_HELP) => angleBetween(eye, monster) < monster.radius + reach;

export const angleBetween = (a, b) =>
  Math.acos(Math.min(1, Math.sin(a.pitch) * Math.sin(b.pitch) + Math.cos(a.pitch) * Math.cos(b.pitch) * Math.cos(a.yaw - b.yaw)));
