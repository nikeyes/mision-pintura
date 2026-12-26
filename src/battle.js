import { comfortablePitch, liveMonster, monsterAt, placeAt } from './monsters.js';
import { seededRandom } from './seededRandom.js';

export const ROUND_MS = 60_000;
export const BOSS_AT_MS = 38_000;
const MIX_AT_MS = 15_000;
const NEXT_AFTER_MS = 900;
export const BOSS_ID = 9000;
const DEGREE = Math.PI / 180;
const EASY_TYPES = ['small', 'scared', 'fast'];
const MIXED_TYPES = ['fat', 'fast', 'scared', 'fat', 'small'];

/**
 * All the monsters at a moment. It depends only on the hits, `{ target, at }`, that all phones share,
 * so every phone shows the same battle and nobody has to send it.
 */
export function battleAt({ seed, playerCount, hits, elapsedMs }) {
  const hitTimes = {};
  for (const { target, at } of hits) (hitTimes[target] ??= []).push(at);
  const live = (monster) =>
    liveMonster({ seed, playerCount, ...monster, hits: (hitTimes[monster.id] ?? []).sort((a, b) => a - b) });
  const boss = live({ id: BOSS_ID, type: 'boss', arrivesAt: BOSS_AT_MS, place: { yaw: 0, pitch: 8 * DEGREE } });
  const stories = laneOpenings(playerCount).flatMap((opensAt, lane, { length }) =>
    laneStories({ lane, opensAt, middle: (lane / length) * 360, seed, live, elapsedMs, bossDefeatedAt: boss.defeatedAt }));
  if (elapsedMs >= BOSS_AT_MS) stories.push(boss, ...letOutBy(boss, seed, live));
  return {
    monsters: stories.filter(({ defeatedAt }) => defeatedAt === undefined).map((story) => monsterAt(story, elapsedMs)),
    defeated: stories
      .filter(({ defeatedAt }) => defeatedAt !== undefined)
      .map((story) => ({ ...monsterAt(story, story.defeatedAt), at: story.defeatedAt }))
      .sort((a, b) => a.at - b.at || a.id - b.id),
  };
}

/** Each lane is a part of the room where one monster follows another: one for each player, and two more later. */
const laneOpenings = (playerCount) =>
  [...Array.from({ length: playerCount }, (_, lane) => lane * 1200), 5000, MIX_AT_MS];

function laneStories({ lane, opensAt, middle, seed, live, elapsedMs, bossDefeatedAt = Infinity }) {
  const stories = [];
  let arrivesAt = opensAt;
  for (let turn = 0; ; turn += 1) {
    if (arrivesAt >= BOSS_AT_MS) arrivesAt = Math.max(arrivesAt, bossDefeatedAt + NEXT_AFTER_MS);
    if (arrivesAt > elapsedMs) return stories;
    const id = (lane + 1) * 1000 + turn * 10;
    const random = seededRandom(seed + id);
    const place = { yaw: (middle + (random() - 0.5) * 50) * DEGREE, pitch: comfortablePitch(random) };
    const monster = live({ id, type: typeOf({ lane, turn, arrivesAt, random }), arrivesAt, place });
    const family = monster.type === 'fat' && monster.defeatedAt ? [monster, ...childrenOf(monster, live)] : [monster];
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

/** From 1 to 5 monsters of any easy type, once the boss has lost half its life. */
function letOutBy(boss, seed, live) {
  const arrivesAt = boss.hits[boss.fullLife / 2 - 1];
  if (!arrivesAt) return [];
  const from = placeAt(boss, arrivesAt);
  const random = seededRandom(seed + boss.id);
  const count = 1 + Math.floor(random() * 5);
  return Array.from({ length: count }, (_, index) => live({
    id: boss.id + index + 1,
    type: EASY_TYPES[Math.floor(random() * EASY_TYPES.length)],
    arrivesAt,
    from,
    place: { yaw: from.yaw + (index - (count - 1) / 2) * 30 * DEGREE, pitch: comfortablePitch(random) },
  }));
}

function childrenOf(fat, live) {
  const from = placeAt(fat, fat.defeatedAt);
  return [-1, 1].map((side, index) => live({
    id: fat.id + index + 1, type: 'small', arrivesAt: fat.defeatedAt, from, place: { ...from, yaw: from.yaw + side * 20 * DEGREE },
  }));
}
