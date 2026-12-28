import { BOSS_ID, bossStories } from './bosses.js';
import { EASY_TYPES, MONSTER_TYPES, comfortablePitch, fallTogether, liveMonster, monsterAt, movedBy, newStory, placeAt } from './monsters.js';
import { seededRandom } from './seededRandom.js';
import { RARE_LOOKS, dressUp } from './species.js';

export const ROUND_MS = 80_000;
export const BOSS_AT_MS = 40_000;
const GOLDEN_AT_MS = 23_000;
const GOLDEN_STAYS_MS = 8000;
export const BOOST_MS = 8000;
const MIX_AT_MS = 15_000;
const NEXT_AFTER_MS = 900;
const GOLDEN_ID = 9500;
const DEGREE = Math.PI / 180;
const MIXED_TYPES = ['fat', 'fast', 'scared', 'fat', 'small'];
const TWINS_REVIVE_MS = 3500;

/**
 * All the monsters at a moment. It depends only on the hits, `{ target, at, damage, freezesMs }`, that all phones share,
 * so every phone shows the same battle and nobody has to send it.
 * `boss` is the type of the one that comes in this mission.
 * A few monsters have a rare look or are giant or shiny, and a golden one passes by. Whoever catches it doubles the damage of everybody for `boostMs`.
 */
export function battleAt({ seed, boss: bossType, playerCount, hits, elapsedMs }) {
  const golden = goldenStory({ seed, playerCount, hits });
  const boostedFrom = golden.defeatedAt ?? Infinity;
  const isBoosted = (at) => at > boostedFrom && at <= boostedFrom + BOOST_MS;
  const hitsOf = {};
  for (const { target, at, damage = 1, freezesMs = 0, color } of hits) {
    (hitsOf[target] ??= []).push({ at, damage: isBoosted(at) ? damage * 2 : damage, freezesMs, color });
  }
  const hitsOn = (id) => (hitsOf[id] ?? []).sort(byTime);
  const live = ({ isPlain, look: wanted, changes, ...monster }) => {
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
  const forces = stories.filter(({ traits }) => traits.pull);
  const seenAt = (story, at) => {
    const others = forces.filter(({ id }) => id !== story.id);
    return story.id >= BOSS_ID ? monsterAt(story, at) : movedBy(others, monsterAt(story, at), at);
  };
  return {
    boostMs: isBoosted(elapsedMs) ? boostedFrom + BOOST_MS - elapsedMs : 0,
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
    const family = monster.twins ?? [monster, ...(monster.defeatedAt ? childrenOf(monster, { seed, live }) : [])];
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
const SURPRISES = Object.keys(RARE_LOOKS).filter((look) => !['gift', 'popcorn', 'twins', 'avocado'].includes(look));

/** Who jumps out of a monster when it is defeated. */
const CHILDREN = {
  fat: () => [-20, 20].map((side) => ({ side, isPlain: true })),
  popcorn: () => [-36, -12, 12, 36].map((side) => ({ side, look: 'popcorn', changes: { life: 1, radius: 4.5, sway: 10, speed: 1.6, path: 'hop' } })),
  avocado: () => [{ side: 30, look: 'avocado', changes: { part: 'stone', color: '#a5643a', life: 2, radius: 5, sway: 24, speed: 1.6, path: 'hop' } }],
  gift: (random) => [{ side: 0, look: SURPRISES[Math.floor(random() * SURPRISES.length)] }],
};

function childrenOf(parent, { seed, live }) {
  const children = CHILDREN[parent.look in CHILDREN ? parent.look : parent.type]?.(seededRandom(seed + parent.id + 5)) ?? [];
  const from = placeAt(parent, parent.defeatedAt);
  return children.map(({ side, ...child }, index) => live({
    id: parent.id + index + 1, type: 'small', ...child, arrivesAt: parent.defeatedAt, from, place: { ...from, yaw: from.yaw + side * DEGREE },
  }));
}

/** Both must fall more or less at the same time. */
const twinStories = ({ look, edition, ...twin }, hitsOn) => fallTogether(
  [0, 1].map((sibling) => ({
    ...newStory({ ...twin, id: twin.id + sibling, place: { ...twin.place, yaw: twin.place.yaw + (sibling - 0.5) * 24 * DEGREE } }), look, edition, sibling,
  })),
  { hitsOn, reviveMs: TWINS_REVIVE_MS },
);
