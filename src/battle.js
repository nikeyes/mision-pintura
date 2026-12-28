import { BOSS_ID, bossStories } from './bosses.js';
import { EASY_TYPES, MONSTER_TYPES, comfortablePitch, fallTogether, liveMonster, monsterAt, movedBy, newStory, placeAt, seenThrough, warpedBy } from './monsters.js';
import { seededRandom } from './seededRandom.js';
import { RARE_LOOKS, dressUp } from './species.js';

export const ROUND_MS = 80_000;
export const BOSS_AT_MS = 40_000;
const GOLDEN_AT_MS = 23_000;
const GOLDEN_STAYS_MS = 8000;
export const BOOST_MS = 8000;
const MIX_AT_MS = 15_000;
const NEXT_AFTER_MS = 900;
export const GOLDEN_ID = 9500;
const DEGREE = Math.PI / 180;
const MIXED_TYPES = ['fat', 'fast', 'scared', 'fat', 'small'];
const TWINS_REVIVE_MS = 3500;

/**
 * All the monsters at a moment. It depends only on the hits, `{ target, at, damage, freezesMs }`, that all phones share,
 * so every phone shows the same battle and nobody has to send it.
 * `boss` is the type of the one that comes in this mission.
 * A few monsters have a rare look or are giant or shiny, and a golden one passes by. Whoever catches it doubles the damage of everybody for `boostMs`.
 */
export function battleAt(mission) {
  const golden = goldenStory(mission);
  const boosts = golden.defeatedAt === undefined ? [] : [{ from: golden.defeatedAt, until: golden.defeatedAt + BOOST_MS }];
  const granted = new Set();
  // A genie changes only what comes after it, so those defeated before stay as they were and are not worked out again.
  const finished = new Map();
  for (;;) {
    const stories = storiesOf(mission, golden, boosts, finished);
    const [genie] = stories.filter(({ id, defeatedAt, traits }) => traits.boostsMs && defeatedAt !== undefined && !granted.has(id)).sort((a, b) => a.defeatedAt - b.defeatedAt);
    if (!genie) return viewOf(stories, boosts, mission.elapsedMs);
    granted.add(genie.id);
    for (const [id, { defeatedAt }] of finished) if (!(defeatedAt <= genie.defeatedAt)) finished.delete(id);
    boosts.push({ from: genie.defeatedAt, until: genie.defeatedAt + genie.traits.boostsMs });
  }
}

const isBoostedBy = (at) => ({ from, until }) => at > from && at <= until;

function storiesOf({ seed, boss: bossType, playerCount, hits, elapsedMs }, golden, boosts, finished) {
  const isBoosted = (at) => boosts.some(isBoostedBy(at));
  const hitsOf = {};
  for (const { target, at, damage = 1, freezesMs = 0, color } of hits) {
    (hitsOf[target] ??= []).push({ at, damage: isBoosted(at) ? damage * 2 : damage, freezesMs, color });
  }
  const hitsOn = (id) => (hitsOf[id] ?? []).sort(byTime);
  const live = (monster) => {
    if (finished.has(monster.id)) return finished.get(monster.id);
    const story = tell(monster);
    if (story.defeatedAt !== undefined) finished.set(monster.id, story);
    return story;
  };
  const tell = ({ isPlain, look: wanted, changes, ...monster }) => {
    const { look, edition, ...body } = dressUp({ seed: seed - monster.id, type: monster.type, isPlain, look: wanted });
    const born = { seed, playerCount, ...monster, ...body, traits: { ...body.traits, ...changes } };
    if (look === 'twins') return { twins: twinStories({ ...born, look, edition }, hitsOn) };
    const washes = washesOf(born, elapsedMs);
    return { ...liveMonster({ ...born, hits: [...hitsOn(monster.id), ...washes].sort(byTime) }), look, edition };
  };
  const boss = bossStories({ type: bossType, seed, playerCount, arrivesAt: BOSS_AT_MS, hitsOn, live, elapsedMs });
  const stories = laneOpenings(playerCount).flatMap((opensAt, lane, { length }) =>
    laneStories({ lane, opensAt, middle: (lane / length) * 360, seed, live, elapsedMs, reopensAt: lane === 0 && MONSTER_TYPES[bossType].tier > 0 ? BOSS_AT_MS : boss.defeatedAt }));
  stories.push(...boss.stories);
  if (elapsedMs >= golden.leavesAt && (golden.defeatedAt || elapsedMs < golden.leavesAt + GOLDEN_STAYS_MS)) stories.push(golden);
  return stories;
}

function viewOf(stories, boosts, elapsedMs) {
  const [forces, lenses, remotes] = ['pull', 'magnifies', 'warps'].map((trick) => stories.filter(({ traits }) => traits[trick]));
  const isOrdinary = forces.length + lenses.length + remotes.length === 0;
  const seenAt = (story, at) => {
    if (isOrdinary || story.id >= BOSS_ID) return monsterAt(story, at);
    const [pulling, magnifying, warping] = [forces, lenses, remotes].map((ones) => ones.filter(({ id }) => id !== story.id));
    return seenThrough(magnifying, movedBy(pulling, warpedBy(warping, story, at), at), at);
  };
  return {
    boostMs: Math.max(0, ...boosts.filter(isBoostedBy(elapsedMs)).map(({ until }) => until - elapsedMs)),
    monsters: stories.filter(({ defeatedAt }) => defeatedAt === undefined).map((story) => seenAt(story, elapsedMs)),
    defeated: stories
      .filter(({ defeatedAt }) => defeatedAt !== undefined)
      .map((story) => ({ ...seenAt(story, story.defeatedAt), at: story.defeatedAt }))
      .sort((a, b) => a.at - b.at || a.id - b.id),
  };
}

/** The rain that takes off the paint of a monster, as hits that heal. */
function washesOf({ arrivesAt, traits: { washesEveryMs } }, elapsedMs) {
  if (!washesEveryMs) return [];
  return Array.from({ length: Math.max(0, Math.floor((elapsedMs - arrivesAt) / washesEveryMs)) }, (_, index) => ({ at: arrivesAt + (index + 1) * washesEveryMs, damage: -1, freezesMs: 0 }));
}

const byTime = (a, b) => a.at - b.at || a.damage - b.damage || a.freezesMs - b.freezesMs;

function goldenStory({ seed, playerCount, hits }) {
  const random = seededRandom(seed + GOLDEN_ID);
  const arrivesAt = GOLDEN_AT_MS + Math.round(random() * 4000);
  return liveMonster({
    id: GOLDEN_ID, type: 'golden', seed, playerCount, arrivesAt,
    place: { yaw: (random() - 0.5) * 120 * DEGREE, pitch: comfortablePitch(random) },
    hits: hits
      .filter(({ target, at }) => target === GOLDEN_ID && at < arrivesAt + GOLDEN_STAYS_MS)
      .map(({ at, damage = 1, freezesMs = 0 }) => ({ at, damage, freezesMs }))
      .sort(byTime),
  });
}

/**
 * Each lane is a part of the room where one monster follows another: one for each player, and two more later.
 * It stops while the boss is there, but the first lane goes on with the bosses that come later.
 */
const laneOpenings = (playerCount) =>
  [...Array.from({ length: playerCount }, (_, lane) => lane * 1200), 5000, MIX_AT_MS];

function laneStories({ lane, opensAt, middle, seed, live, elapsedMs, reopensAt = Infinity }) {
  const stories = [];
  let arrivesAt = opensAt;
  for (let turn = 0; ; turn += 1) {
    if (arrivesAt >= BOSS_AT_MS) arrivesAt = Math.max(arrivesAt, reopensAt + NEXT_AFTER_MS);
    if (arrivesAt > elapsedMs) return stories;
    const id = (lane + 1) * 1000 + turn * 10;
    const random = seededRandom(seed + id);
    const place = { yaw: (middle + (random() - 0.5) * 50) * DEGREE, pitch: comfortablePitch(random) };
    const monster = live({ id, type: typeOf({ lane, turn, arrivesAt, random }), arrivesAt, place });
    const family = monster.twins ?? [monster, ...(monster.defeatedAt ? childrenOf(monster, { seed, live }) : []), ...wokenBy(monster, { live, elapsedMs })];
    stories.push(...family);
    if (family.some(({ defeatedAt }) => defeatedAt === undefined)) return stories;
    arrivesAt = Math.max(...family.map(({ defeatedAt }) => defeatedAt)) + NEXT_AFTER_MS;
  }
}

function typeOf({ lane, turn, arrivesAt, random }) {
  if (lane === 0 && turn === 0) return 'small';
  if (arrivesAt === MIX_AT_MS) return 'fat';
  const types = arrivesAt < MIX_AT_MS ? EASY_TYPES : MIXED_TYPES;
  return types[Math.floor(random() * types.length)];
}

/** Those that a gift may have inside: any rare one that comes alone. */
const SURPRISES = Object.keys(RARE_LOOKS).filter((look) => !['gift', 'popcorn', 'twins', 'avocado', 'kangaroo', 'peas', 'alarmClock'].includes(look));

/** Who jumps out of a monster when it is defeated. */
const CHILDREN = {
  fat: () => [-20, 20].map((side) => ({ side, isPlain: true })),
  popcorn: () => [-36, -12, 12, 36].map((side) => ({ side, look: 'popcorn', changes: { life: 1, radius: 4.5, sway: 10, speed: 1.6, path: 'hop' } })),
  avocado: () => [{ side: 30, look: 'avocado', changes: { part: 'stone', color: '#a5643a', life: 1, radius: 5.5, sway: 22, speed: 1.3, path: 'hop' } }],
  kangaroo: () => [{ side: 25, look: 'kangaroo', changes: { part: 'joey', life: 2, radius: 5, sway: 20, speed: 1.2 } }],
  peas: () => [-32, -16, 0, 16, 32].map((side) => ({ side, look: 'peas', changes: { part: 'pea', life: 1, radius: 4.5, sway: 5, path: 'hop' } })),
  gift: (random) => [{ side: 0, look: SURPRISES[Math.floor(random() * SURPRISES.length)] }],
};

function childrenOf(parent, { seed, live }) {
  const children = CHILDREN[parent.look in CHILDREN ? parent.look : parent.type]?.(seededRandom(seed + parent.id + 5)) ?? [];
  const from = placeAt(parent, parent.defeatedAt);
  return children.map(({ side, ...child }, index) => live({
    id: parent.id + index + 1, type: 'small', ...child, arrivesAt: parent.defeatedAt, from, place: { ...from, yaw: from.yaw + side * DEGREE },
  }));
}

/** An alarm clock that rings brings somebody else. */
function wokenBy(clock, { live, elapsedMs }) {
  const ringsAt = clock.landsAt + clock.traits.ringsAfterMs;
  if (!(ringsAt <= elapsedMs) || clock.defeatedAt <= ringsAt) return [];
  return [live({ id: clock.id + 1, type: 'small', isPlain: true, arrivesAt: ringsAt, place: { ...clock.place, yaw: clock.place.yaw + 40 * DEGREE } })];
}

/** Both must fall more or less at the same time. */
const twinStories = ({ look, edition, ...twin }, hitsOn) => fallTogether(
  [0, 1].map((sibling) => ({
    ...newStory({ ...twin, id: twin.id + sibling, place: { ...twin.place, yaw: twin.place.yaw + (sibling - 0.5) * 24 * DEGREE } }), look, edition, sibling,
  })),
  { hitsOn, reviveMs: TWINS_REVIVE_MS },
);
