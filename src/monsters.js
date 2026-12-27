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
 * `sway` is how far it moves around its place, in degrees, `speed` how fast, and `path` in which way. `flees` is how many times it
 * flies away, and `lifeToStop` how much life it must lose while it puffs, so that it does not spit. A rare look may change any of these.
 * Each mission has one of the bosses: those of a `tier` wait until the player knows the ones before, and some need `minPlayers`.
 */
export const MONSTER_TYPES = {
  small: { life: 3, radius: 6, color: '#ff6bd9', sway: 5, speed: 1.3 },
  fast: { life: 2, radius: 6, color: '#4fd8ff', sway: 20, speed: 1.6, flees: 1 },
  scared: { life: 6, radius: 8, color: '#ffc93a', sway: 4, speed: 1.6, flees: 2 },
  fat: { life: 6, radius: 12, color: '#7dff3a', sway: 3, speed: 0.8, attackEveryMs: 5000, lifeToStop: 1 },
  boss: { isBoss: true, tier: 0, lifePerPlayer: 14, radius: 18, color: '#b58cff', sway: 30, speed: 0.5, attackEveryMs: 4500, lifeToStop: 3 },
  octopus: { isBoss: true, tier: 0, lifePerPlayer: 14, radius: 18, color: '#ff7a59', sway: 18, speed: 0.6, attackEveryMs: 3200, lifeToStop: 2 },
  giantUnicorn: { isBoss: true, tier: 0, lifePerPlayer: 8, radius: 18, color: '#ffd0f0', sway: 24, speed: 0.7, attackEveryMs: 5000, lifeToStop: 3, flees: 1 },
  queen: { isBoss: true, tier: 1, lifePerPlayer: 10, radius: 14, color: '#c44dff', sway: 5, speed: 0.5 },
  glutton: { isBoss: true, tier: 1, lifePerPlayer: 17, radius: 13, color: '#7fd43c', sway: 6, speed: 0.6 },
  triplets: { isBoss: true, tier: 2, minPlayers: 2, lifePerPlayer: 5, radius: 13, color: '#ff4d6d', siblingColors: ['#ff4d6d', '#2fe07a', '#ffa62e'], sway: 16, speed: 0.6 },
  cake: { isBoss: true, tier: 2, life: 3, radius: 15, color: '#ff9fcb', sway: 3, speed: 0.6 },
  sleeper: { isBoss: true, tier: 3, lifePerPlayer: 14, radius: 16, color: '#8f9bff', sway: 0, speed: 0.6 },
  mirror: { isBoss: true, tier: 3, lifePerPlayer: 12, radius: 16, color: '#dfe6ff', sway: 14, speed: 0.6 },
  candle: { life: 1, radius: 6, color: '#7fe9ff', sway: 2, speed: 1 },
  golden: { life: 3, radius: 8, color: '#ffe45c', sway: 35, speed: 1.1 },
};

export const EASY_TYPES = ['small', 'scared', 'fast'];

export const isBoss = ({ type }) => Boolean(MONSTER_TYPES[type].isBoss);

/** What everybody who starts a story needs. `traits` are those of its type, unless its look changes them. */
export const newStory = ({ id, type, traits = MONSTER_TYPES[type], playerCount, fullLife = traits.life ?? traits.lifePerPlayer * playerCount, arrivesAt, place, from }) => ({
  id, type, traits, fullLife, place, from, leavesAt: arrivesAt, landsAt: arrivesAt + ENTER_MS,
  isFleeing: false, lost: 0, spitsBefore: 0, freezes: [], hits: [],
});

/**
 * What its hits, `{ at, damage, freezesMs }`, did to a monster. It depends only on data that all phones share.
 * Places are angles from where everybody aimed at the start: `yaw` to the left and `pitch` upwards.
 * With `from`, it enters flying from there. A negative damage heals it.
 */
export function liveMonster({ seed, hits, ...monster }) {
  const story = newStory(monster);
  const { id, traits: { flees = 0, revivesAfterMs }, fullLife } = story;
  for (const { at, damage, freezesMs } of hits) {
    if (at < story.landsAt || isDown(story, at) || isClosed(story, at)) continue;
    const lostBefore = story.lost;
    const passes = (part) => Math.floor(lostBefore / part) < Math.floor(story.lost / part);
    story.hits.push({ at, damage });
    story.lost = Math.max(0, story.lost + damage);
    if (passes(fullLife / 2)) story.halfLifeAt ??= at;
    if (story.lost >= fullLife) {
      if (revivesAfterMs && !story.hasRevived) {
        story.hasRevived = true;
        knockDown(story, at, revivesAfterMs);
        continue;
      }
      story.defeatedAt = at;
      break;
    }
    freeze(story, at, freezesMs);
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

/**
 * Each one falls alone, but it comes back with half its life after `reviveMs`, unless all of them are down at the same time.
 * That is when they are defeated.
 */
export function fallTogether(siblings, { hitsOn, reviveMs }) {
  const shots = siblings.flatMap((one) => hitsOn(one.id).map((hit) => ({ one, ...hit }))).sort((a, b) => a.at - b.at || a.one.id - b.one.id);
  for (const { one, at, damage, freezesMs } of shots) {
    if (at < one.landsAt || isDown(one, at)) continue;
    one.lost += damage;
    if (one.lost < one.fullLife) {
      freeze(one, at, freezesMs);
      continue;
    }
    knockDown(one, at, reviveMs);
    if (siblings.every((other) => isDown(other, at))) {
      for (const other of siblings) other.defeatedAt = at;
      break;
    }
  }
  return siblings;
}

function freeze({ freezes }, at, freezesMs) {
  const isWarm = at >= (freezes.at(-1)?.until ?? -Infinity) + WARM_MS;
  if (freezesMs && isWarm) freezes.push({ from: at, until: at + freezesMs });
}

function knockDown(story, at, reviveMs) {
  const latest = story.freezes.at(-1);
  if (latest?.until > at) latest.until = at;
  story.freezes.push({ from: at, until: at + reviveMs, isDown: true });
  story.lost = story.fullLife / 2;
}

const stillAt = ({ freezes }, at) => freezes.find(({ from, until }) => at >= from && at < until);
const isDown = (story, at) => Boolean(stillAt(story, at)?.isDown);
const isFrozen = (story, at) => Boolean(stillAt(story, at)) && !isDown(story, at);

/** The last part of every `everyMs` that it spends there. */
const isInTurn = (turn, { landsAt }, at) => Boolean(turn) && at >= landsAt && (at - landsAt) % turn.everyMs >= turn.everyMs - turn.ms;
/** Inside its shell or its cape nothing hurts it. */
const isClosed = (story, at) => isInTurn(story.traits.closes, story, at);

/** For how long it has been able to move and to attack since it landed. */
function awakeMs({ landsAt, freezes }, at) {
  const frozenMs = freezes.reduce((sum, { from, until }) => sum + Math.max(0, Math.min(at, until) - Math.max(landsAt, from)), 0);
  return Math.max(0, at - landsAt - frozenMs);
}

/** How the monster looks at a moment. `puff` grows from 0 to 1 before it spits. `state` is what only its boss knows about it. */
export function monsterAt(story, elapsedMs) {
  const { id, type, look, edition, traits, sibling, fullLife, lost, leavesAt, landsAt, isFleeing, state = {} } = story;
  const isMoving = elapsedMs < landsAt;
  const down = isDown(story, elapsedMs);
  const lostPart = Math.min(1, lost / fullLife);
  return {
    id,
    type,
    look,
    edition,
    sibling,
    color: traits.siblingColors?.[sibling] ?? traits.color,
    spitColor: traits.spitColor ?? traits.color,
    radius: traits.radius * DEGREE * sizeAt(story, elapsedMs) * (traits.swells ? 1 + lostPart * traits.swells : 1),
    life: down ? 0 : 1 - lostPart,
    canBeHit: !isMoving && !down && !isClosed(story, elapsedMs) && !state.isShielded,
    isFleeing: isFleeing && isMoving,
    isFrozen: isFrozen(story, elapsedMs),
    isClosed: isClosed(story, elapsedMs),
    isHidden: isInTurn(traits.hides, story, elapsedMs),
    isDown: down,
    downMs: down ? stillAt(story, elapsedMs).until - elapsedMs : 0,
    ...attackAt(story, elapsedMs),
    ...placeAt(story, elapsedMs),
    ...state,
  };
}

/** It grows when it appears out of nothing, and a wizard goes away and comes back in the same way. */
function sizeAt({ from, leavesAt, landsAt, traits, isFleeing }, elapsedMs) {
  if (elapsedMs >= landsAt) return 1;
  const progress = Math.max(0, elapsedMs - leavesAt) / (landsAt - leavesAt);
  if (isFleeing && traits.vanishes) return Math.max(0, Math.abs(1 - 2 * progress) * 2 - 1);
  return from ? 1 : progress;
}

function attackAt(story, elapsedMs) {
  const { traits: { attackEveryMs, lifeToStop }, hits, landsAt, spitsBefore } = story;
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

const triangle = (angle) => (2 / Math.PI) * Math.asin(Math.sin(angle));

/** How far from its place it is, in degrees. */
const PATHS = {
  swing: (time, sway) => ({ yaw: Math.sin(time) * sway, pitch: Math.sin(time * 1.7) * Math.min(sway, 6) }),
  zigzag: (time, sway) => ({ yaw: triangle(time) * sway, pitch: triangle(time * 2.7) * 7 }),
  hop: (time, sway) => ({ yaw: Math.sin(time) * sway, pitch: Math.abs(Math.sin(time * 3)) * 12 - 4 }),
};

export function placeAt(story, elapsedMs) {
  const { place, from, leavesAt, landsAt, isFleeing, traits: { sway, speed, path = 'swing', vanishes }, pulled } = story;
  if (elapsedMs < landsAt && from) {
    const progress = Math.max(0, elapsedMs - leavesAt) / (landsAt - leavesAt);
    if (isFleeing && vanishes) return progress < 0.5 ? from : place;
    const eased = progress * progress * (3 - 2 * progress);
    const { yaw, pitch } = between(from, place, eased);
    return { yaw, pitch: pitch + Math.sin(progress * Math.PI) * 8 * DEGREE };
  }
  const { yaw, pitch } = PATHS[path]((awakeMs(story, elapsedMs) / 1000) * speed, sway);
  const here = { yaw: place.yaw + yaw * DEGREE, pitch: place.pitch + pitch * DEGREE };
  if (!pulled || elapsedMs < pulled.from) return here;
  return between(here, pulled.to, Math.min(1, (elapsedMs - pulled.from) / (pulled.until - pulled.from)) ** 2);
}

const between = (a, b, part) => ({ yaw: a.yaw + (b.yaw - a.yaw) * part, pitch: a.pitch + (b.pitch - a.pitch) * part });

function farFrom({ yaw }, seed) {
  const random = seededRandom(seed);
  const turn = (90 + random() * 90) * DEGREE;
  return { yaw: yaw + (random() < 0.5 ? turn : -turn), pitch: comfortablePitch(random) };
}

export const comfortablePitch = (random) => (-5 + random() * 25) * DEGREE;

export const isAimedAt = (eye, monster, reach = AIM_HELP) => angleBetween(eye, monster) < monster.radius + reach;

export const angleBetween = (a, b) =>
  Math.acos(Math.min(1, Math.sin(a.pitch) * Math.sin(b.pitch) + Math.cos(a.pitch) * Math.cos(b.pitch) * Math.cos(a.yaw - b.yaw)));
