import { EASY_TYPES, MONSTER_TYPES, comfortablePitch, fallTogether, liveMonster, newStory, placeAt } from './monsters.js';
import { PAINT_COLORS } from './paintColors.js';
import { seededRandom } from './seededRandom.js';

export const BOSS_ID = 9000;
export const DIZZY_MS = 6000;
export const REVIVE_MS = 5000;
export const CANDLE_MS = 8000;
export const BITE_EVERY_MS = 6500;
const BITE_AFTER_MS = 2500;
const SUCK_MS = 3500;
export const COLOR_MS = 6000;
const LONGEST_AWAKE_MS = 9000;
const LULLABY_MS = 2000;
const SHORTEST_AWAKE_MS = 2500;
const HEALED_PER_SECOND = 0.15;
const CAKE_SLICES = 3;
const NEXT_ROUND_MS = 700;
const DEGREE = Math.PI / 180;
const FRONT = { yaw: 0, pitch: 8 * DEGREE };
const BOSS_TYPES = Object.keys(MONSTER_TYPES).filter((type) => MONSTER_TYPES[type].isBoss);

/** One that the player has not defeated yet, if there is any, and never the same twice in a row. */
export function nextBoss({ album, lastBoss, playerCount, random = Math.random }) {
  const suitable = BOSS_TYPES.filter((type) => playerCount >= (MONSTER_TYPES[type].minPlayers ?? 1));
  const firstUnknownTier = Math.min(...suitable.filter((type) => !album[type]).map((type) => MONSTER_TYPES[type].tier));
  const possible = suitable.filter((type) => type !== lastBoss && MONSTER_TYPES[type].tier <= firstUnknownTier);
  const unknown = possible.filter((type) => !album[type]);
  const choices = unknown.length > 0 ? unknown : possible;
  return choices[Math.floor(random() * choices.length)];
}

/**
 * The boss and whoever comes with it, from `arrivesAt` until `elapsedMs`. `hitsOn(id)` are the hits on a monster, in order,
 * and `live(monster)` is what they did to an ordinary one. `defeatedAt` is when the boss was defeated, if it was.
 */
export function bossStories(battle) {
  const { stories, defeatedAt } = (TRICKS[battle.type] ?? ordinaryBoss)(battle);
  return { defeatedAt, stories: stories.filter((story) => story.leavesAt <= battle.elapsedMs) };
}

const TRICKS = { queen, glutton, triplets, cake, sleeper, mirror };

const theBoss = ({ type, seed, playerCount, arrivesAt, hitsOn }, options) =>
  liveMonster({ id: BOSS_ID, type, seed, playerCount, arrivesAt, place: FRONT, hits: hitsOn(BOSS_ID), ...options });

/** Around the boss, but not where children would look at the floor or the ceiling. */
function placeAround(index, count, turn = 0) {
  const angle = ((index + turn) / count) * Math.PI * 2;
  return { yaw: Math.cos(angle) * 36 * DEGREE, pitch: (11 + Math.sin(angle) * 25) * DEGREE };
}

const isBefore = (end = Infinity) => ({ leavesAt }) => leavesAt < end;

function ordinaryBoss(battle) {
  const boss = theBoss(battle);
  return { stories: [boss, ...letOutBy(boss, battle)], defeatedAt: boss.defeatedAt };
}

/** From 1 to 5 monsters of any easy type, once the boss has lost half its life. */
function letOutBy(boss, { seed, live }) {
  const arrivesAt = boss.halfLifeAt;
  if (!arrivesAt) return [];
  const from = placeAt(boss, arrivesAt);
  const random = seededRandom(seed + boss.id);
  const count = 1 + Math.floor(random() * 5);
  return Array.from({ length: count }, (_, index) => live({
    id: boss.id + index + 1,
    type: EASY_TYPES[Math.floor(random() * EASY_TYPES.length)],
    isPlain: true,
    arrivesAt,
    from,
    place: { yaw: from.yaw + (index - (count - 1) / 2) * 30 * DEGREE, pitch: comfortablePitch(random) },
  }));
}

/** She calls small guards, who are her shield and burst with one hit. Without them she is dizzy for a while, and then she calls more. */
function queen(battle) {
  const { playerCount, arrivesAt, hitsOn, live, elapsedMs } = battle;
  const guards = [];
  const dizzyTimes = [];
  const count = 3 + playerCount;
  for (let calledAt = arrivesAt; calledAt <= elapsedMs; calledAt = dizzyTimes.at(-1).until) {
    const called = Array.from({ length: count }, (_, index) => ({
      ...live({
        id: BOSS_ID + 10 * (dizzyTimes.length + 1) + index, type: 'small', isPlain: true, fullLife: 1, arrivesAt: calledAt, from: FRONT,
        place: placeAround(index, count, dizzyTimes.length / 2),
      }),
      state: { tiedTo: BOSS_ID, isUrgent: true },
    }));
    guards.push(...called);
    if (called.some(({ defeatedAt }) => defeatedAt === undefined)) break;
    const from = Math.max(...called.map(({ defeatedAt }) => defeatedAt));
    dizzyTimes.push({ from, until: from + DIZZY_MS });
  }
  const dizzyAt = (at) => dizzyTimes.find(({ from, until }) => at >= from && at < until);
  const boss = theBoss(battle, { hits: hitsOn(BOSS_ID).filter(({ at }) => dizzyAt(at)) });
  const dizzy = dizzyAt(boss.defeatedAt ?? elapsedMs);
  boss.state = { isShielded: !dizzy, dizzyMs: dizzy ? dizzy.until - elapsedMs : 0 };
  return { stories: [boss, ...guards.filter(isBefore(boss.defeatedAt))], defeatedAt: boss.defeatedAt };
}

/** Again and again it swallows a small monster that nobody has painted. Each one heals it and makes it bigger. */
function glutton(battle) {
  const { playerCount, arrivesAt, hitsOn, live, elapsedMs } = battle;
  const snacks = [];
  const count = Math.ceil(playerCount / 2);
  for (let turn = 0; arrivesAt + turn * BITE_EVERY_MS <= elapsedMs; turn += 1) {
    const from = arrivesAt + turn * BITE_EVERY_MS;
    for (let index = 0; index < count; index += 1) {
      const side = (turn + index) % 2 ? 1 : -1;
      const id = BOSS_ID + 10 * (turn + 1) + index;
      const pulled = { from: from + BITE_AFTER_MS, until: from + BITE_AFTER_MS + SUCK_MS, to: FRONT };
      const snack = live({ id, type: 'small', isPlain: true, fullLife: 2, arrivesAt: from, place: { yaw: side * 42 * DEGREE, pitch: (index ? 22 : 2) * DEGREE } });
      const isSaved = snack.defeatedAt < pulled.until;
      snacks.push({ ...snack, defeatedAt: isSaved ? snack.defeatedAt : undefined, pulled, isEaten: !isSaved && pulled.until <= elapsedMs, state: { isUrgent: true } });
    }
  }
  const healing = { damage: -4 * Math.min(2, playerCount), freezesMs: 0 };
  const meals = snacks.filter(({ isEaten }) => isEaten).map(({ pulled }) => ({ at: pulled.until, ...healing }));
  const boss = theBoss(battle, { hits: [...hitsOn(BOSS_ID), ...meals].sort((a, b) => a.at - b.at) });
  const end = boss.defeatedAt ?? elapsedMs;
  const eaten = meals.filter(({ at }) => at <= end).length;
  boss.traits = { ...boss.traits, radius: boss.traits.radius + Math.min(5, eaten) * 1.5 };
  boss.state = { meals: eaten, isMouthOpen: snacks.some(({ pulled, defeatedAt = Infinity }) => elapsedMs >= pulled.from && elapsedMs < Math.min(pulled.until, defeatedAt)) };
  return { stories: [boss, ...snacks.filter(({ isEaten }) => !isEaten).filter(isBefore(boss.defeatedAt))], defeatedAt: boss.defeatedAt };
}

/** The three must be down at the same time. */
function triplets({ type, playerCount, arrivesAt, hitsOn }) {
  const siblings = [0, 1, 2].map((sibling) => ({
    ...newStory({ id: BOSS_ID + sibling, type, playerCount, arrivesAt, place: { ...FRONT, yaw: (1 - sibling) * 40 * DEGREE } }), sibling,
  }));
  fallTogether(siblings, { hitsOn, reviveMs: REVIVE_MS });
  return { stories: siblings, defeatedAt: siblings[0].defeatedAt };
}

/** Only its candles matter. It loses a slice each time that all of them are out, before any is lit again. */
function cake(battle) {
  const { playerCount, arrivesAt, hitsOn, elapsedMs } = battle;
  const boss = theBoss(battle, { hits: [] });
  let candles = [];
  for (let litAt = arrivesAt; boss.lost < CAKE_SLICES && litAt <= elapsedMs; litAt += NEXT_ROUND_MS) {
    const count = 2 + playerCount + (boss.lost === CAKE_SLICES - 1 ? 1 : 0);
    candles = fallTogether(Array.from({ length: count }, (_, index) => ({
      ...newStory({ id: BOSS_ID + 10 * (boss.lost + 1) + index, type: 'candle', arrivesAt: litAt, from: FRONT, place: placeAround(index, count, 0.25 + boss.lost / 2) }),
      state: { isUrgent: true },
    })), { hitsOn, reviveMs: CANDLE_MS });
    const [{ defeatedAt }] = candles;
    if (defeatedAt === undefined) break;
    candles = [];
    boss.lost += 1;
    litAt = defeatedAt;
    if (boss.lost === CAKE_SLICES) boss.defeatedAt = defeatedAt;
  }
  boss.state = { isShielded: true, slices: CAKE_SLICES - boss.lost };
  return { stories: [boss, ...candles], defeatedAt: boss.defeatedAt };
}

/** It heals while it sleeps. Enough paint wakes it up, and only then it can be hurt. With each small one that sings, it falls asleep sooner. */
function sleeper(battle) {
  const { playerCount, arrivesAt, hitsOn, live, elapsedMs } = battle;
  const boss = theBoss(battle, { hits: [] });
  const wakesWith = 2 + 2 * playerCount;
  const shots = hitsOn(BOSS_ID).filter(({ at }) => at >= boss.landsAt);
  let singers = [];
  let asleepFrom = boss.landsAt;
  let awakeUntil = 0;
  let painted = 0;
  const heal = (until) => { boss.lost = Math.max(0, boss.lost - ((until - asleepFrom) / 1000) * HEALED_PER_SECOND * playerCount); };
  const sing = (at, turn) => {
    const count = 2 + Math.ceil(playerCount / 2);
    singers = Array.from({ length: count }, (_, index) => ({
      ...live({ id: BOSS_ID + 10 * (turn + 1) + index, type: 'small', isPlain: true, fullLife: 1, arrivesAt: at, place: placeAround(index, count, 0.25 + turn / 2) }),
      state: { isUrgent: true, isSinging: true },
    }));
  };
  let turn = 0;
  let known = [];
  const fallAsleep = (at) => {
    known = [...known, ...singers.filter(({ defeatedAt }) => defeatedAt !== undefined)];
    asleepFrom = at;
    turn += 1;
    sing(at, turn);
  };
  sing(arrivesAt, turn);
  for (const { at, damage } of shots) {
    if (awakeUntil && at >= awakeUntil) {
      fallAsleep(awakeUntil);
      awakeUntil = 0;
    }
    if (awakeUntil) {
      boss.lost += damage;
      if (boss.lost < boss.fullLife) continue;
      boss.defeatedAt = at;
      break;
    }
    painted += damage;
    if (painted < wakesWith) continue;
    painted = 0;
    heal(at);
    const singing = singers.filter(({ defeatedAt = Infinity }) => defeatedAt > at).length;
    awakeUntil = at + Math.max(SHORTEST_AWAKE_MS, LONGEST_AWAKE_MS - singing * LULLABY_MS);
  }
  if (awakeUntil && elapsedMs >= awakeUntil && !boss.defeatedAt) {
    fallAsleep(awakeUntil);
    awakeUntil = 0;
  }
  const isAsleep = !awakeUntil;
  if (isAsleep) heal(Math.max(asleepFrom, elapsedMs));
  boss.traits = { ...boss.traits, ...(isAsleep ? {} : { color: '#ff6b5e' }) };
  boss.state = { isAsleep, openMs: isAsleep ? 0 : awakeUntil - elapsedMs };
  return { stories: [boss, ...known, ...singers.filter(isBefore(boss.defeatedAt))], defeatedAt: boss.defeatedAt };
}

/** Only the paint of its own colour hurts it, and that colour changes. */
function mirror(battle) {
  const { seed, arrivesAt, hitsOn, elapsedMs } = battle;
  const paints = Object.keys(PAINT_COLORS);
  const random = seededRandom(seed + BOSS_ID);
  const turns = [Math.floor(random() * paints.length)];
  const turnAt = (at) => Math.max(0, Math.floor((at - arrivesAt) / COLOR_MS));
  const paintAt = (at) => {
    while (turns.length <= turnAt(at)) turns.push((turns.at(-1) + 1 + Math.floor(random() * (paints.length - 1))) % paints.length);
    return paints[turns[turnAt(at)]];
  };
  const boss = theBoss(battle, { hits: hitsOn(BOSS_ID).filter(({ at, color }) => color === 'all' || color === paintAt(at)) });
  const paint = paintAt(boss.defeatedAt ?? elapsedMs);
  boss.traits = { ...boss.traits, color: PAINT_COLORS[paint].hex };
  boss.state = { paint };
  return { stories: [boss], defeatedAt: boss.defeatedAt };
}
