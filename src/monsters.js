import { seededRandom } from './seededRandom.js';

export const FLEE_MS = 1600;
const DEGREE = Math.PI / 180;
const ENTER_MS = 600;
const PUFF_MS = 1500;
// After a freeze, so that a boss cannot be kept still forever.
const WARM_MS = 1500;
// Children aim with a moving phone, so hits near the edge also count.
const AIM_HELP = 2 * DEGREE;

/**
 * `sway` is how far it moves around its place, in degrees, and `speed` how fast. `flees` is how many times it flies away,
 * and `lifeToStop` how much life it must lose while it puffs, so that it does not spit. Each mission has one of the bosses.
 */
export const MONSTER_TYPES = {
  small: { life: 3, radius: 6, color: '#ff6bd9', sway: 5, speed: 1.3 },
  fast: { life: 2, radius: 6, color: '#4fd8ff', sway: 20, speed: 1.6, flees: 1 },
  scared: { life: 6, radius: 8, color: '#ffc93a', sway: 4, speed: 1.6, flees: 2 },
  fat: { life: 6, radius: 12, color: '#7dff3a', sway: 3, speed: 0.8, attackEveryMs: 5000, lifeToStop: 1 },
  boss: { isBoss: true, lifePerPlayer: 14, radius: 18, color: '#b58cff', sway: 30, speed: 0.5, attackEveryMs: 4500, lifeToStop: 3 },
  octopus: { isBoss: true, lifePerPlayer: 14, radius: 18, color: '#ff7a59', sway: 18, speed: 0.6, attackEveryMs: 3200, lifeToStop: 2 },
  giantUnicorn: { isBoss: true, lifePerPlayer: 8, radius: 18, color: '#ffd0f0', sway: 24, speed: 0.7, attackEveryMs: 5000, lifeToStop: 3, flees: 1 },
  golden: { life: 3, radius: 8, color: '#ffe45c', sway: 35, speed: 1.1 },
};

export const isBoss = ({ type }) => Boolean(MONSTER_TYPES[type].isBoss);

/**
 * What its hits, `{ at, damage, freezesMs }`, did to a monster. It depends only on data that all phones share.
 * Places are angles from where everybody aimed at the start: `yaw` to the left and `pitch` upwards.
 * With `from`, it enters flying from there.
 */
export function liveMonster({ id, type, seed, playerCount, arrivesAt, place, from, hits }) {
  const { life, lifePerPlayer, flees = 0 } = MONSTER_TYPES[type];
  const fullLife = life ?? lifePerPlayer * playerCount;
  const story = { id, type, fullLife, place, from, leavesAt: arrivesAt, landsAt: arrivesAt + ENTER_MS, isFleeing: false, lost: 0, spitsBefore: 0, freezes: [], hits: [] };
  for (const { at, damage, freezesMs } of hits) {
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
    const isWarm = at >= (story.freezes.at(-1)?.until ?? -Infinity) + WARM_MS;
    if (freezesMs && isWarm) story.freezes.push({ from: at, until: at + freezesMs });
    if (flees && !isFrozen(story, at) && passes(fullLife / (flees + 1))) {
      const here = placeAt(story, at);
      Object.assign(story, {
        from: here, place: farFrom(here, seed + id + story.lost), leavesAt: at, landsAt: at + FLEE_MS, isFleeing: true,
        spitsBefore: attackAt(story, at).spits,
      });
    }
  }
  return story;
}

const isFrozen = ({ freezes }, at) => freezes.some(({ from, until }) => at >= from && at < until);

/** For how long it has been able to move and to attack since it landed. */
function awakeMs({ landsAt, freezes }, at) {
  const frozenMs = freezes.reduce((sum, { from, until }) => sum + Math.max(0, Math.min(at, until) - Math.max(landsAt, from)), 0);
  return Math.max(0, at - landsAt - frozenMs);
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
    isFrozen: isFrozen(story, elapsedMs),
    ...attackAt(story, elapsedMs),
    ...placeAt(story, elapsedMs),
  };
}

function attackAt(story, elapsedMs) {
  const { type, hits, landsAt, spitsBefore } = story;
  const { attackEveryMs, lifeToStop } = MONSTER_TYPES[type];
  if (!attackEveryMs || elapsedMs < landsAt) return { puff: 0, spits: spitsBefore };
  const awake = awakeMs(story, elapsedMs);
  const lostAt = hits.filter(({ at }) => at >= landsAt).map(({ at, damage }) => ({ at: awakeMs(story, at), damage }));
  const isStopped = (spitsAt) =>
    lostAt.reduce((lost, { at, damage }) => lost + (at >= spitsAt - PUFF_MS && at < spitsAt ? damage : 0), 0) >= lifeToStop;
  let spits = spitsBefore;
  let spitsAt = attackEveryMs;
  for (; spitsAt <= awake; spitsAt += attackEveryMs) if (!isStopped(spitsAt)) spits += 1;
  const progress = 1 - (spitsAt - awake) / PUFF_MS;
  return { puff: progress > 0 && !isStopped(spitsAt) ? progress : 0, spits };
}

export function placeAt(story, elapsedMs) {
  const { type, place, from, leavesAt, landsAt } = story;
  if (elapsedMs < landsAt && from) {
    const progress = Math.max(0, elapsedMs - leavesAt) / (landsAt - leavesAt);
    const eased = progress * progress * (3 - 2 * progress);
    return {
      yaw: from.yaw + (place.yaw - from.yaw) * eased,
      pitch: from.pitch + (place.pitch - from.pitch) * eased + Math.sin(progress * Math.PI) * 8 * DEGREE,
    };
  }
  const { sway, speed } = MONSTER_TYPES[type];
  const seconds = awakeMs(story, elapsedMs) / 1000;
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
