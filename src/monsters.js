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
 * `pull` moves the others towards it, or away from it when it is negative, and `approaches` makes it come closer.
 * One that `puffsUp` swells and nothing hurts it for a while, and one that `hurries` runs more after each hit. Only the `weakPart` of some can be painted.
 * `tray`, `ringsAfterMs`, `boostsMs`, `warps` and `magnifies` are what others notice of a few of them (`battle.js`).
 * Some wash the paint away `washesEveryMs`, and `part` is what somebody who comes out of another is of it.
 * An `isPart` belongs to a boss: it is not a monster that can be collected.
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
  matryoshka: { isBoss: true, tier: 4, lifePerPlayer: 15, radius: 18, color: '#ff4f7b', sway: 6, speed: 0.6 },
  hatter: { isBoss: true, tier: 4, lifePerPlayer: 9, radius: 13, color: '#58d6a8', sway: 4, speed: 1 },
  sheep: { isBoss: true, tier: 4, lifePerPlayer: 11, radius: 16, color: '#f79a86', sway: 16, speed: 0.7 },
  worm: { isBoss: true, tier: 5, lifePerPlayer: 5, radius: 12, color: '#a6e22e', sway: 0, speed: 1 },
  ballKing: { isBoss: true, tier: 5, life: 4, radius: 15, color: '#ff8f3f', sway: 14, speed: 0.6 },
  egg: { isBoss: true, tier: 5, lifePerPlayer: 14, radius: 16, color: '#ffeccb', sway: 3, speed: 0.8 },
  invisible: { isBoss: true, tier: 6, lifePerPlayer: 12, radius: 15, color: '#d9a8ff', sway: 24, speed: 0.6, flees: 2 },
  twoFaces: { isBoss: true, tier: 6, minPlayers: 2, lifePerPlayer: 14, radius: 17, color: '#ff5d73', siblingColors: ['#ff5d73', '#4aa8ff'], sway: 10, speed: 0.6 },
  hat: { isPart: true, life: 1, radius: 11, color: '#3b2a6b', sway: 0, speed: 1 },
  wormPart: { isPart: true, lifePerPlayer: 1, radius: 11, color: '#c5f06a', sway: 0, speed: 1 },
  slimeBall: { isPart: true, life: 1, radius: 5, color: '#ffd23e', sway: 0, speed: 1 },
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
    if (isInTurn(story.traits.tray, story, at)) story.trayFellAt ??= at;
    if (story.lost >= fullLife) {
      if (revivesAfterMs && !story.hasRevived) {
        story.hasRevived = true;
        knockDown(story, at, revivesAfterMs);
        continue;
      }
      story.defeatedAt = at;
      break;
    }
    const { puffsUp } = story.traits;
    if (puffsUp && passes(puffsUp.every)) story.puffedUp = { from: at, until: at + puffsUp.ms };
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
const isPuffedUp = ({ puffedUp }, at) => Boolean(puffedUp) && at >= puffedUp.from && at < puffedUp.until;
/** Inside its shell or its cape, or while it is swollen, nothing hurts it. */
const isClosed = (story, at) => isInTurn(story.traits.closes, story, at) || isPuffedUp(story, at);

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
  const radius = traits.radius * DEGREE * sizeAt(story, elapsedMs) * (traits.swells ? 1 + lostPart * traits.swells : 1);
  return {
    id,
    type,
    look,
    edition,
    part: traits.part,
    sibling,
    color: traits.siblingColors?.[sibling] ?? traits.color,
    spitColor: traits.spitColor ?? traits.color,
    radius,
    ...(traits.weakPart && { hitRadius: radius * traits.weakPart }),
    ...(traits.tray && { hasTray: !story.trayFellAt, isTrayUp: isInTurn(traits.tray, story, elapsedMs), bonus: story.trayFellAt ? traits.tray.coins : 0 }),
    ...(traits.ringsAfterMs && { ringsInMs: landsAt + traits.ringsAfterMs - elapsedMs }),
    ...(traits.warps && { isFast: warpSpeed(story, elapsedMs) > 1 }),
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

const swellingAt = ({ puffedUp }, at) => (puffedUp ? clamp(Math.min((at - puffedUp.from) / 150, (puffedUp.until - at) / 300)) : 0);

/** It grows when it appears out of nothing, and a wizard goes away and comes back in the same way. */
function sizeAt(story, elapsedMs) {
  const { from, leavesAt, landsAt, traits, isFleeing } = story;
  if (elapsedMs >= landsAt) return 1 + (traits.approaches ? traits.approaches.growth * Math.min(1, awakeMs(story, elapsedMs) / traits.approaches.ms) : 0) + 0.5 * swellingAt(story, elapsedMs);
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

const ease = (part) => part * part * (3 - 2 * part);

/** How many times it has moved, and which `part` of the way it has done now. */
function rests(time, { restS, moveS }) {
  const turn = Math.floor(time / (restS + moveS));
  return { turn, part: Math.max(0, time - turn * (restS + moveS) - restS) / moveS };
}

const MIMICKED = ['hop', 'zigzag', 'toaster', 'swing'];

/** How far from its place it is, in degrees. */
const PATHS = {
  swing: (time, sway) => ({ yaw: Math.sin(time) * sway, pitch: Math.sin(time * 1.7) * Math.min(sway, 6) }),
  zigzag: (time, sway) => ({ yaw: triangle(time) * sway, pitch: triangle(time * 2.7) * 7 }),
  /** It runs a part of the way around the room, and rests. */
  gallop: (time) => {
    const { turn, part } = rests(time, { restS: 2.2, moveS: 2.6 });
    return { yaw: (turn + ease(part)) * 110, pitch: Math.abs(Math.sin(part * Math.PI * 5)) * 7 };
  },
  /** It flies all the way around the room, and comes back from the other side. */
  boomerang: (time) => {
    const { turn, part } = rests(time, { restS: 3.4, moveS: 2.8 });
    return { yaw: (turn + ease(part)) * 360, pitch: Math.sin(part * Math.PI) * 10 };
  },
  toaster: (time, sway) => {
    const { part } = rests(time, { restS: 1.8, moveS: 1.1 });
    return { yaw: Math.sin(time * 0.6) * sway, pitch: Math.sin(part * Math.PI) * 24 - 4 };
  },
  crawl: (time) => ({ yaw: time * 5, pitch: Math.sin(time * 0.5) * 3 }),
  /** It runs for something, once to each side, and brings it back. `stride` is how much of the way it has done. */
  fetch: (time) => {
    const { turn, part } = rests(time, { restS: 1.6, moveS: 2.4 });
    return { yaw: Math.sin(ease(part) * Math.PI) * (turn % 2 ? -60 : 60), pitch: Math.abs(Math.sin(part * Math.PI * 6)) * 5, stride: part };
  },
  slide: (time) => {
    const { turn, part } = rests(time, { restS: 2, moveS: 1.5 });
    return { yaw: (turn + ease(part)) * 65, pitch: -3 * Math.sin(part * Math.PI), stride: part };
  },
  /** From one place to another that is far, in one leap. */
  leap: (time) => {
    const { turn, part } = rests(time, { restS: 1, moveS: 0.9 });
    const [from, to] = [turn, turn + 1].map((leap) => Math.sin(leap * 2.4) * 42);
    return { yaw: from + (to - from) * ease(part), pitch: Math.sin(part * Math.PI) * 24 - 4 };
  },
  /** It goes slowly to one side, and returns at once like a rubber band. */
  stretch: (time) => {
    const { turn, part } = rests(time, { restS: 0.8, moveS: 2.6 });
    const stride = part < 0.8 ? ease(part / 0.8) : 1 - ease((part - 0.8) / 0.2);
    return { yaw: stride * (turn % 2 ? -42 : 42), pitch: 0, stride };
  },
  roll: (time, sway) => ({ yaw: Math.sin(time) * sway, pitch: -3, stride: Math.sin(time) }),
  /** It moves like others do, each time like a different one. */
  mimic: (time, sway) => {
    const { turn, part } = rests(time, { restS: 0.4, moveS: 4 });
    const { yaw, pitch } = PATHS[MIMICKED[turn % MIMICKED.length]](time, sway);
    const strength = ease(clamp(Math.min(part, 1 - part) * 6));
    return { yaw: yaw * strength, pitch: pitch * strength };
  },
  scribble: (time, sway) => ({ yaw: Math.sin(time) * sway + Math.sin(time * 3.3) * sway * 0.35, pitch: Math.cos(time * 2) * 7 + Math.sin(time * 5) * 3 }),
  hop: (time, sway) => ({ yaw: Math.sin(time) * sway, pitch: Math.abs(Math.sin(time * 3)) * 12 - 4 }),
};

/** The time that it has been moving, which counts more after each hit for those that hurry. */
function runningMs(story, elapsedMs) {
  const { hits, traits: { hurries = 0 } } = story;
  const awake = awakeMs(story, elapsedMs);
  if (!hurries) return awake;
  return awake + hits.reduce((sum, { at, damage }) => sum + Math.max(0, awake - awakeMs(story, at)) * damage * hurries, 0);
}

/** `track` is the way of those that a boss moves. */
export function placeAt(story, elapsedMs) {
  const { place, from, leavesAt, landsAt, isFleeing, traits: { sway, speed, path = 'swing', vanishes }, pulled, track } = story;
  if (track) return track(elapsedMs);
  if (elapsedMs < landsAt && from) {
    const progress = Math.max(0, elapsedMs - leavesAt) / (landsAt - leavesAt);
    if (isFleeing && vanishes) return progress < 0.5 ? from : place;
    const { yaw, pitch } = between(from, place, ease(progress));
    return { yaw, pitch: pitch + Math.sin(progress * Math.PI) * 8 * DEGREE };
  }
  const { yaw, pitch, stride } = PATHS[path]((runningMs(story, elapsedMs) / 1000) * speed, sway);
  const here = { yaw: place.yaw + yaw * DEGREE, pitch: place.pitch + pitch * DEGREE, stride };
  if (!pulled || elapsedMs < pulled.from) return here;
  return between(here, pulled.to, Math.min(1, (elapsedMs - pulled.from) / (pulled.until - pulled.from)) ** 2);
}

const PULL_MS = 1500;

/**
 * Where a monster ends when others pull it or push it away. Those that are far feel nothing, and nobody jumps:
 * it starts little by little, and it stops in the same way when the one that pulls is defeated.
 */
export function movedBy(forces, monster, at) {
  let { yaw, pitch } = monster;
  for (const force of forces) {
    const { part } = force.traits.pull;
    const strength = strengthOf(force, at);
    if (!strength) continue;
    const { center, left, reached } = reachOf(force, force.traits.pull, yaw, at);
    yaw -= left * part * reached * strength;
    pitch -= Math.max(0, part) * (pitch - center.pitch) * reached * strength;
  }
  return { ...monster, yaw, pitch };
}

/** It starts and ends little by little, so that nobody jumps. */
const strengthOf = ({ landsAt, defeatedAt = Infinity }, at) => clamp((at - landsAt) / PULL_MS) * clamp(1 - (at - defeatedAt) / PULL_MS);

function reachOf(force, { near, far }, yaw, at) {
  const center = placeAt(force, Math.min(at, force.defeatedAt ?? Infinity));
  const left = Math.atan2(Math.sin(yaw - center.yaw), Math.cos(yaw - center.yaw));
  return { center, left, reached: 1 - ease(clamp((Math.abs(left) / DEGREE - near) / (far - near))) };
}

/** The magnifying glasses make bigger those that are near. */
export const seenThrough = (lenses, monster, at) => ({
  ...monster,
  radius: lenses.reduce((radius, lens) => {
    const { magnifies } = lens.traits;
    return radius * (1 + magnifies.part * strengthOf(lens, at) * reachOf(lens, magnifies, monster.yaw, at).reached);
  }, monster.radius),
});

const WARP_MS = 4000;
const LONGEST_LAG_MS = 1000;
const warpSpeed = ({ landsAt }, at) => 1 - (LONGEST_LAG_MS * Math.PI / WARP_MS) * Math.sin((2 * Math.PI * (at - landsAt)) / WARP_MS);

/** Those with a remote control make the others move in slow motion, and then faster until they are where they should. */
export function warpedBy(remotes, story, at) {
  const lag = remotes.reduce((sum, remote) => sum + strengthOf(remote, at) * (LONGEST_LAG_MS / 2) * (1 - Math.cos((2 * Math.PI * (at - remote.landsAt)) / WARP_MS)), 0);
  return { ...monsterAt(story, at), ...(lag && placeAt(story, at - lag)) };
}

const clamp = (number) => Math.min(1, Math.max(0, number));

const between = (a, b, part) => ({ yaw: a.yaw + (b.yaw - a.yaw) * part, pitch: a.pitch + (b.pitch - a.pitch) * part });

function farFrom({ yaw }, seed) {
  const random = seededRandom(seed);
  const turn = (90 + random() * 90) * DEGREE;
  return { yaw: yaw + (random() < 0.5 ? turn : -turn), pitch: comfortablePitch(random) };
}

export const comfortablePitch = (random) => (-5 + random() * 25) * DEGREE;

export const isAimedAt = (eye, monster, reach = AIM_HELP) => angleBetween(eye, monster) < (monster.hitRadius ?? monster.radius) + reach;

/** It would touch the monster, but not the part that matters. */
export const isNearMiss = (eye, monster) => Boolean(monster.hitRadius) && !isAimedAt(eye, monster) && angleBetween(eye, monster) < monster.radius;

export const angleBetween = (a, b) =>
  Math.acos(Math.min(1, Math.sin(a.pitch) * Math.sin(b.pitch) + Math.cos(a.pitch) * Math.cos(b.pitch) * Math.cos(a.yaw - b.yaw)));
