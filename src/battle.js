import { bossStories } from './bosses.js';
import { EASY_TYPES, MONSTER_TYPES, comfortablePitch, fallTogether, liveMonster, monsterAt, newStory, placeAt } from './monsters.js';
import { seededRandom } from './seededRandom.js';
import { dressUp } from './species.js';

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
  const live = ({ isPlain, ...monster }) => {
    const { look, edition, ...body } = dressUp({ seed: seed - monster.id, type: monster.type, isPlain });
    const born = { seed, playerCount, ...monster, ...body };
    if (look === 'twins') return { twins: twinStories({ ...born, look, edition }, hitsOn) };
    return { ...liveMonster({ ...born, hits: hitsOn(monster.id) }), look, edition };
  };
  const boss = bossStories({ type: bossType, seed, playerCount, arrivesAt: BOSS_AT_MS, hitsOn, live, elapsedMs });
  const stories = laneOpenings(playerCount).flatMap((opensAt, lane, { length }) =>
    laneStories({ lane, opensAt, middle: (lane / length) * 360, seed, live, elapsedMs, reopensAt: lane === 0 && MONSTER_TYPES[bossType].tier > 0 ? BOSS_AT_MS : boss.defeatedAt }));
  stories.push(...boss.stories);
  if (elapsedMs >= golden.leavesAt && (golden.defeatedAt || elapsedMs < golden.leavesAt + GOLDEN_STAYS_MS)) stories.push(golden);
  return {
    boostMs: isBoosted(elapsedMs) ? boostedFrom + BOOST_MS - elapsedMs : 0,
    monsters: stories.filter(({ defeatedAt }) => defeatedAt === undefined).map((story) => monsterAt(story, elapsedMs)),
    defeated: stories
      .filter(({ defeatedAt }) => defeatedAt !== undefined)
      .map((story) => ({ ...monsterAt(story, story.defeatedAt), at: story.defeatedAt }))
      .sort((a, b) => a.at - b.at || a.id - b.id),
  };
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
    const family = monster.twins ?? (monster.type === 'fat' && monster.defeatedAt ? [monster, ...childrenOf(monster, live)] : [monster]);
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

function childrenOf(fat, live) {
  const from = placeAt(fat, fat.defeatedAt);
  return [-1, 1].map((side, index) => live({
    id: fat.id + index + 1, type: 'small', isPlain: true, arrivesAt: fat.defeatedAt, from, place: { ...from, yaw: from.yaw + side * 20 * DEGREE },
  }));
}

/** Both must fall more or less at the same time. */
const twinStories = ({ look, edition, ...twin }, hitsOn) => fallTogether(
  [0, 1].map((sibling) => ({
    ...newStory({ ...twin, id: twin.id + sibling, place: { ...twin.place, yaw: twin.place.yaw + (sibling - 0.5) * 24 * DEGREE } }), look, edition, sibling,
  })),
  { hitsOn, reviveMs: TWINS_REVIVE_MS },
);
