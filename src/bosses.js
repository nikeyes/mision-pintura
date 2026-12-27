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
export const BALD_MS = 6500;
const COAT = 5;
const WOOL_GROWS_MS = 2000;
// Whoever paints without stopping does not see it grow.
const WOOL_WAITS_MS = 1500;
export const WORM_PARTS = 10;
export const TOGETHER_MS = 1500;
export const OUT_MS = 6000;
const HATS = 3;
export const SHOW_MS = 1900;
export const CHOOSE_MS = 8000;
const NEXT_HAT_MS = 350;
const BALL_BACK_MS = 500;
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

const TRICKS = { queen, glutton, triplets, cake, sleeper, mirror, matryoshka, hatter, sheep, worm, ballKing, egg, invisible, twoFaces };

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

/** One life after another, each with its own `traits` and `state`. The next one jumps out of the one before. */
function inTurns(battle, stages) {
  const total = stages.reduce((sum, { fullLife }) => sum + fullLife, 0);
  let { arrivesAt } = battle;
  let from;
  let lostBefore = 0;
  for (const [stage, { traits, fullLife, state }] of stages.entries()) {
    const hits = battle.hitsOn(BOSS_ID).filter(({ at }) => at >= arrivesAt);
    const boss = theBoss(battle, { hits, arrivesAt, from, fullLife, traits: { ...MONSTER_TYPES[battle.type], ...traits } });
    const isLast = stage === stages.length - 1;
    if (!isLast && boss.defeatedAt > battle.elapsedMs) delete boss.defeatedAt;
    if (isLast || boss.defeatedAt === undefined) {
      boss.state = { ...state, stage, life: Math.max(0, 1 - (lostBefore + boss.lost) / total) };
      return { stories: [boss], defeatedAt: boss.defeatedAt };
    }
    from = placeAt(boss, boss.defeatedAt);
    arrivesAt = boss.defeatedAt;
    lostBefore += fullLife;
  }
  return undefined;
}

/** Inside each doll there is a smaller and faster one. */
function matryoshka(battle) {
  const { playerCount } = battle;
  return inTurns(battle, [
    { fullLife: 5 * playerCount, traits: {} },
    { fullLife: 4 * playerCount, traits: { radius: 14, sway: 14, speed: 0.9, color: '#ffb02e' } },
    { fullLife: 3 * playerCount, traits: { radius: 10, sway: 22, speed: 1.2, color: '#3fc7ff' } },
    { fullLife: 3 * playerCount, traits: { radius: 6.5, sway: 30, speed: 1.6, color: '#7be35a' } },
  ]);
}

export const BABIES = { dragon: '#18c7a2', dinosaur: '#8bd450', chick: '#ffe14a' };

/** Nobody knows which baby is inside. */
function egg(battle) {
  const { playerCount, seed } = battle;
  const babies = Object.keys(BABIES);
  const baby = babies[Math.floor(seededRandom(seed + BOSS_ID)() * babies.length)];
  return inTurns(battle, [
    { fullLife: 8 * playerCount, traits: {} },
    { fullLife: 6 * playerCount, traits: { radius: 11, sway: 26, speed: 1, path: 'hop', color: BABIES[baby] }, state: { baby } },
  ]);
}

/** Paint takes her wool off, but it grows again when nobody paints her. Only without any wool she can be hurt, for a while. */
function sheep(battle) {
  const { playerCount, hitsOn, elapsedMs } = battle;
  const boss = theBoss(battle, { hits: [] });
  const coat = COAT * playerCount;
  let wool = coat;
  let since = boss.landsAt;
  let baldUntil = 0;
  const growUntil = (at) => {
    if (baldUntil && at >= baldUntil) {
      wool = coat;
      since = baldUntil;
      baldUntil = 0;
    }
    if (!baldUntil) wool = Math.min(coat, wool + (Math.max(0, at - since - WOOL_WAITS_MS) / WOOL_GROWS_MS) * playerCount);
    since = at;
  };
  for (const { at, damage } of hitsOn(BOSS_ID)) {
    if (at < boss.landsAt) continue;
    growUntil(at);
    if (baldUntil) {
      boss.lost += damage;
      if (boss.lost < boss.fullLife) continue;
      boss.defeatedAt = at;
      break;
    }
    wool = Math.max(0, wool - damage);
    if (wool === 0) baldUntil = at + BALD_MS;
  }
  const end = boss.defeatedAt ?? elapsedMs;
  growUntil(end);
  boss.state = { wool: baldUntil ? 0 : wool / coat, openMs: baldUntil ? baldUntil - end : 0 };
  return { stories: [boss], defeatedAt: boss.defeatedAt };
}

/** It goes around the whole room. Only its last part can be hurt, until nothing but the head is left. */
function worm(battle) {
  const { playerCount, arrivesAt, hitsOn } = battle;
  const trackOf = (index) => (at) => {
    const time = Math.max(0, at - arrivesAt) / 1000;
    return { yaw: (time * 9 - index * 22) * DEGREE, pitch: (9 + Math.sin(time * 1.4 - index * 0.7) * 7) * DEGREE };
  };
  const head = { ...theBoss(battle, { hits: [] }), track: trackOf(0) };
  const parts = Array.from({ length: WORM_PARTS }, (_, index) => ({
    ...newStory({ id: BOSS_ID + 10 + index, type: 'wormPart', playerCount, arrivesAt }), track: trackOf(index + 1),
  }));
  let canBeHurtFrom = head.landsAt;
  let tail;
  for (tail = parts.at(-1); tail; tail = parts.at(-1)) {
    loseLife(tail, hitsOn(tail.id), canBeHurtFrom);
    if (tail.defeatedAt === undefined) break;
    canBeHurtFrom = tail.defeatedAt;
    parts.pop();
  }
  if (!tail) loseLife(head, hitsOn(BOSS_ID), canBeHurtFrom);
  for (const part of parts) part.state = part === tail ? { isUrgent: true, isTail: true } : { isShielded: true };
  const total = head.fullLife + WORM_PARTS * playerCount;
  const left = head.fullLife - head.lost + parts.reduce((sum, { fullLife, lost }) => sum + fullLife - lost, 0);
  head.state = { isShielded: Boolean(tail), life: Math.max(0, left / total) };
  return { stories: [head, ...parts], defeatedAt: head.defeatedAt };
}

function loseLife(story, hits, from) {
  for (const { at, damage } of hits) {
    if (at < from) continue;
    story.lost += damage;
    if (story.lost < story.fullLife) continue;
    story.defeatedAt = at;
    return;
  }
}

/** It throws a ball that comes closer. Painted in time, it goes back and hurts the king, and the next one is faster. */
function ballKing(battle) {
  const { seed, playerCount, hitsOn, elapsedMs } = battle;
  const boss = theBoss(battle, { hits: [] });
  const random = seededRandom(seed + BOSS_ID);
  const stories = [boss];
  let spits = 0;
  let thrownAt = boss.landsAt + 1000;
  for (let turn = 1; thrownAt <= elapsedMs && !boss.defeatedAt; turn += 1) {
    const arrivesAt = thrownAt + Math.max(2600, 4000 - boss.lost * 350);
    const from = placeAt(boss, thrownAt);
    const to = { yaw: (random() - 0.5) * 80 * DEGREE, pitch: (random() * 14) * DEGREE };
    const ball = newStory({ id: BOSS_ID + 10 * turn, type: 'slimeBall', playerCount, fullLife: playerCount, arrivesAt: thrownAt });
    loseLife(ball, hitsOn(ball.id).filter(({ at }) => at < arrivesAt), ball.landsAt);
    const { defeatedAt: returnedAt } = ball;
    delete ball.defeatedAt;
    const backAt = returnedAt + BALL_BACK_MS;
    const wayAt = (at) => (returnedAt !== undefined && at >= returnedAt
      ? wayAt(returnedAt - 1) * (1 - Math.min(1, (at - returnedAt) / BALL_BACK_MS))
      : Math.min(1, Math.max(0, at - thrownAt) / (arrivesAt - thrownAt)) ** 1.5);
    const way = wayAt(elapsedMs);
    ball.track = (at) => ({ yaw: from.yaw + (to.yaw - from.yaw) * wayAt(at), pitch: from.pitch + (to.pitch - from.pitch) * wayAt(at) });
    ball.state = { radius: (5 + way * 16) * DEGREE, distance: 3.4 - way * 1.8, isUrgent: true, isGoingBack: returnedAt <= elapsedMs };
    const end = returnedAt === undefined ? arrivesAt : backAt;
    if (end > elapsedMs) {
      if (ball.state.isGoingBack) ball.state.isShielded = true;
      stories.push(ball);
      break;
    }
    if (returnedAt === undefined) spits += 1;
    else boss.lost += 1;
    if (boss.lost === boss.fullLife) boss.defeatedAt = end;
    thrownAt = end + 900;
  }
  boss.state = { isShielded: true, spits };
  return { stories, defeatedAt: boss.defeatedAt };
}

/** It is seen only where the paint sticks to it. */
function invisible(battle) {
  const boss = theBoss(battle);
  const painted = battle.hitsOn(BOSS_ID).filter(({ at }) => at >= boss.landsAt).map(({ color }) => PAINT_COLORS[color]?.hex ?? '#ff2bd6');
  boss.state = { visibility: boss.lost / boss.fullLife, stains: painted.slice(0, 16) };
  return { stories: [boss], defeatedAt: boss.defeatedAt };
}

/** One in front and the other behind. Paint hurts them only when somebody has just painted the other one. */
function twoFaces(battle) {
  const { type, playerCount, arrivesAt, hitsOn, elapsedMs } = battle;
  const faces = [0, 1].map((sibling) => ({
    ...newStory({ id: BOSS_ID + sibling, type, playerCount, arrivesAt, place: { ...FRONT, yaw: sibling * Math.PI } }), sibling,
  }));
  const paintedAt = [-Infinity, -Infinity];
  let lost = 0;
  let defeatedAt;
  const shots = faces.flatMap(({ id, sibling }) => hitsOn(id).map((hit) => ({ sibling, ...hit }))).sort((a, b) => a.at - b.at || a.sibling - b.sibling);
  for (const { sibling, at, damage } of shots) {
    if (at < faces[0].landsAt) continue;
    paintedAt[sibling] = at;
    if (at - paintedAt[1 - sibling] > TOGETHER_MS) continue;
    lost += damage;
    if (lost < faces[0].fullLife) continue;
    defeatedAt = at;
    break;
  }
  for (const face of faces) Object.assign(face, { lost, defeatedAt, state: { isLinked: elapsedMs - paintedAt[1 - face.sibling] <= TOGETHER_MS } });
  return { stories: faces, defeatedAt };
}

/** It hides in one of three hats, and mixes them. Whoever paints the right one makes it come out. */
function hatter(battle) {
  const { seed, hitsOn, elapsedMs } = battle;
  const boss = theBoss(battle, { hits: [] });
  const random = seededRandom(seed + BOSS_ID);
  const slots = [28, 0, -28].map((yaw) => ({ yaw: yaw * DEGREE, pitch: 3 * DEGREE }));
  const show = (hats, state) => ({ stories: [Object.assign(boss, { state }), ...hats], defeatedAt: boss.defeatedAt });
  for (let turn = 0, startsAt = boss.landsAt; ; turn += 1) {
    const chosen = Math.floor(random() * HATS);
    const swapMs = Math.max(480, 850 - turn * 110);
    const swaps = Array.from({ length: Math.min(6, 3 + turn) }, (_, index) => {
      const still = Math.floor(random() * HATS);
      return { at: startsAt + SHOW_MS + index * swapMs, slots: [0, 1, 2].filter((slot) => slot !== still) };
    });
    const mixedAt = startsAt + SHOW_MS + swaps.length * swapMs;
    const trackOf = (hat) => (at) => {
      let slot = hat;
      for (const swap of swaps) {
        if (at < swap.at) break;
        const [a, b] = swap.slots;
        if (slot !== a && slot !== b) continue;
        const next = slot === a ? b : a;
        const part = (at - swap.at) / swapMs;
        if (part < 1) {
          return { yaw: slots[slot].yaw + (slots[next].yaw - slots[slot].yaw) * part, pitch: slots[slot].pitch + Math.sin(part * Math.PI) * (slot === a ? 13 : -13) * DEGREE };
        }
        slot = next;
      }
      return slots[slot];
    };
    const { foundAt, wrong } = openHats({ hitsOn, chosen, turn, from: mixedAt, until: mixedAt + CHOOSE_MS });
    const hats = Array.from({ length: HATS }, (_, hat) => ({
      ...newStory({ id: hatId(turn, hat), type: 'hat', arrivesAt: turn ? startsAt : startsAt - 600 }), track: trackOf(hat),
      state: { isUrgent: elapsedMs >= mixedAt, isShielded: elapsedMs < mixedAt, isMixing: elapsedMs >= startsAt + SHOW_MS && elapsedMs < mixedAt },
    }));
    const shut = hats.filter((_, hat) => !wrong.includes(hat));
    if (foundAt === undefined || elapsedMs < foundAt) {
      if (elapsedMs < mixedAt + CHOOSE_MS) {
        const isShown = elapsedMs < startsAt + SHOW_MS;
        if (isShown) boss.track = () => ({ ...slots[chosen], pitch: slots[chosen].pitch + 15 * DEGREE });
        else boss.track = () => FRONT;
        return show(shut, { isShielded: true, isInside: !isShown, isOut: false });
      }
      startsAt = mixedAt + CHOOSE_MS;
      continue;
    }
    const outUntil = foundAt + OUT_MS;
    const place = trackOf(chosen)(foundAt);
    for (const { at, damage } of hitsOn(BOSS_ID)) {
      if (at < foundAt || at >= outUntil) continue;
      boss.lost += damage;
      if (boss.lost < boss.fullLife) continue;
      boss.defeatedAt = at;
      break;
    }
    if (boss.defeatedAt || elapsedMs < outUntil) {
      boss.track = (at) => ({ yaw: place.yaw + Math.sin((at - foundAt) / 700) * 12 * DEGREE, pitch: place.pitch + 5 * DEGREE });
      return show([], { isInside: false, isOut: true, openMs: outUntil - (boss.defeatedAt ?? elapsedMs) });
    }
    startsAt = outUntil;
  }
}

const hatId = (turn, hat) => BOSS_ID + 10 * (turn + 1) + hat;

/** When somebody painted the `chosen` hat, and which ones were `wrong` before that. A shot that paints several opens only the first. */
function openHats({ hitsOn, chosen, turn, from, until }) {
  const shots = [0, 1, 2].flatMap((hat) => hitsOn(hatId(turn, hat)).map(({ at }) => ({ hat, at }))).filter(({ at }) => at >= from && at < until).sort((a, b) => a.at - b.at);
  const wrong = [];
  let openedAt = -Infinity;
  for (const { hat, at } of shots) {
    if (at - openedAt < NEXT_HAT_MS || wrong.includes(hat)) continue;
    if (hat === chosen) return { foundAt: at, wrong };
    wrong.push(hat);
    openedAt = at;
  }
  return { wrong };
}
