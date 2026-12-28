import { BOSS_AT_MS, GOLDEN_ID, battleAt } from './battle.js';
import { BOSS_ID } from './bosses.js';
import { MONSTER_TYPES, angleBetween, isAimedAt, isBoss } from './monsters.js';
import { RARE_LOOKS, dressUp, speciesOf } from './species.js';

const DEGREE = Math.PI / 180;
const SHOT_MS = 550;
const BOSS_SHOT_MS = 300;
// How fast the view turns, and how long it takes to notice that the monster moves.
const TURN_PER_MS = (130 * DEGREE) / 1000;
const FOLLOW_MS = 220;
const FRIEND_WAITS_SHOTS = 2;
const LAST_LOOK_MS = 1800;

/** Those whose trick is done to others need one near, that is there before them. */
const WITH_NEIGHBOUR = ['magnet', 'sock', 'detective', 'remote'];
// It is on the right and higher, where the blaster does not cover it.
const NEIGHBOUR = { id: 1000, higher: 5 * DEGREE, near: 24 * DEGREE, far: 38 * DEGREE };

/** When the paint starts, for those that need a while to show what they do. */
const PAINTED_FROM = {
  magnet: 5500, sock: 5500, detective: 5500, remote: 8000, alarmClock: 9500, gallop: 5000, boomerang: 6900, toaster: 3500, fetch: 4400, slide: 3700, leap: 4000,
  stretch: 3800, mimic: 5000, crawl: 3500, glutton: 6300, scribble: 3500, roll: 3500, hop: 2500, zigzag: 2500, cactus: 8000, sloth: 4000, hero: 4000, boss: 4800, octopus: 3500, giantUnicorn: 5300,
};
/** What is too long to wait for. */
const SKIPPED = { alarmClock: 5000 };

/**
 * A short battle against one species, with the same rules as a mission, where somebody else aims and shoots.
 * `at(ms)` must be called with growing times. It returns `{ monsters, defeated, eye, shot, isOver }`.
 */
export function createTrickDemo(species) {
  const { mission, startsAt, isShown, isFamily } = castingOf(species);
  const isDemoOfBoss = Boolean(MONSTER_TYPES[species]?.isBoss);
  const paintedFrom = paintingStart(species);
  const hits = [];
  let eye;
  let before = 0;
  let shotAt = -Infinity;
  let endedAt;
  let shotsThatHit = 0;

  function shoot(target, monsters, elapsedMs) {
    const hit = monsters.find((monster) => monster.canBeHit && isAimedAt(eye, monster));
    const isHelped = MONSTER_TYPES[species]?.minPlayers > 1;
    if (hit) shotsThatHit += 1;
    // The friends of this player paint the others, but each one starts a bit later.
    const others = hit && isHelped ? monsters.filter((monster) => monster.id !== hit.id && monster.canBeHit && shotsThatHit > monster.sibling * FRIEND_WAITS_SHOTS) : [];
    const painted = hit ? [hit, ...others] : [];
    painted.forEach(({ id }, index) => hits.push({ target: id, at: Math.round(elapsedMs) + index, damage: 1, color: target.paint ?? 'magenta' }));
    return { isHit: Boolean(hit), color: target.paint ?? 'magenta' };
  }

  return {
    /** A boss, or somebody with a neighbour, needs more room. */
    isWide: isDemoOfBoss || WITH_NEIGHBOUR.includes(species),
    at(ms) {
      const elapsedMs = startsAt + ms;
      const battle = battleAt({ ...mission, hits, elapsedMs });
      const [monsters, defeated] = [battle.monsters, battle.defeated].map((all) => all.filter(isShown));
      const family = monsters.filter(isFamily);
      const isWon = isDemoOfBoss ? defeated.some(isBoss) : family.length === 0;
      if (isWon) endedAt ??= ms;
      const isPainted = ms >= paintedFrom;
      const target = isWon ? undefined : (!isPainted && family.find(isBoss)) || chooseTarget(family, eye ?? family[0]);
      const neighbour = monsters.find((monster) => !isFamily(monster));
      const goal = neighbour && (isWon || ms < paintedFrom - 800) ? between(target ?? neighbour, neighbour) : target;
      const isWaitingForIt = species === 'boomerang' && eye && ms < paintedFrom;
      if (goal && !isWaitingForIt) eye = eye ? follow(eye, goal, ms - before) : { yaw: goal.yaw, pitch: goal.pitch };
      before = ms;
      const isShooting = target && isPainted && ms - shotAt >= (isDemoOfBoss ? BOSS_SHOT_MS : SHOT_MS) && isAimedAt(eye, target);
      if (isShooting) shotAt = ms;
      return { monsters, defeated, eye, shot: isShooting ? shoot(target, monsters, elapsedMs) : undefined, isOver: ms - endedAt > LAST_LOOK_MS };
    },
  };
}

function paintingStart(species) {
  const { closes, hides, tray, attackEveryMs, path } = (MONSTER_TYPES[species]?.isBoss ? {} : MONSTER_TYPES[species] ?? RARE_LOOKS[species].traits) ?? {};
  // One hit before it closes, and others in vain until it opens.
  if (closes) return closes.everyMs - closes.ms;
  if (hides) return hides.everyMs + 900;
  if (tray) return tray.everyMs - tray.ms + 900;
  if (attackEveryMs) return attackEveryMs + 900;
  return PAINTED_FROM[species] ?? PAINTED_FROM[path] ?? 1500;
}

/** The first mission where the species comes when it should, looking as usual, and which of its monsters are shown. */
function castingOf(species) {
  if (MONSTER_TYPES[species]?.isBoss) {
    const isShown = ({ id }) => id >= BOSS_ID && id !== GOLDEN_ID;
    return { mission: { seed: 1, boss: species, playerCount: 1 }, startsAt: BOSS_AT_MS + 1, isShown, isFamily: isShown };
  }
  const hasNeighbour = WITH_NEIGHBOUR.includes(species);
  const { id, arrivesAt } = hasNeighbour ? { id: 2000, arrivesAt: 1200 } : { golden: { id: GOLDEN_ID }, fast: { id: 2000, arrivesAt: 5000 }, scared: { id: 2000, arrivesAt: 5000 }, fat: { id: 3000, arrivesAt: 15_000 } }[species] ?? { id: 1000, arrivesAt: 0 };
  const isFamily = (monster) => monster.id >= id && monster.id < id + 10;
  const isShown = (monster) => isFamily(monster) || (hasNeighbour && monster.id === NEIGHBOUR.id);
  for (let seed = 1; ; seed += 1) {
    const mission = { seed, boss: 'boss', playerCount: hasNeighbour ? 4 : 1 };
    if (id === GOLDEN_ID) return { mission, startsAt: goldenArrival(mission), isShown, isFamily };
    const { look, edition } = dressUp({ seed: seed - id, type: 'small' });
    if (edition || look !== (RARE_LOOKS[species] && species)) continue;
    const monstersAt = (elapsedMs) => battleAt({ ...mission, hits: [], elapsedMs }).monsters;
    const monster = monstersAt(arrivesAt + 1).find((one) => one.id === id);
    if (speciesOf(monster) !== species) continue;
    if (hasNeighbour && !isGoodNeighbour(monster, monstersAt(arrivesAt + 1).find((one) => one.id === NEIGHBOUR.id))) continue;
    return { mission, startsAt: arrivesAt + 1 + (SKIPPED[species] ?? 0), isShown, isFamily };
  }
}

function isGoodNeighbour(monster, neighbour) {
  const distance = angleBetween(monster, neighbour);
  const isClear = turnTo(monster.yaw, neighbour.yaw) < 0 && neighbour.pitch - monster.pitch > NEIGHBOUR.higher;
  return isClear && speciesOf(neighbour) === 'small' && !neighbour.edition && distance > NEIGHBOUR.near && distance < NEIGHBOUR.far;
}

function goldenArrival(mission) {
  let elapsedMs = 23_000;
  while (!battleAt({ ...mission, hits: [], elapsedMs }).monsters.some(({ id }) => id === GOLDEN_ID)) elapsedMs += 50;
  return elapsedMs;
}

function chooseTarget(monsters, eye) {
  const byDistance = [...monsters].sort((a, b) => angleBetween(eye, a) - angleBetween(eye, b));
  const useful = byDistance.filter(({ canBeHit }) => canBeHit);
  return useful.find(({ isUrgent }) => isUrgent) ?? useful.find(isBoss) ?? useful[0]
    ?? byDistance.find(isBoss) ?? byDistance[0];
}

const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

const between = (a, b) => ({ yaw: a.yaw + turnTo(a.yaw, b.yaw) / 2, pitch: (a.pitch + b.pitch) / 2 });

/** The view goes after the monster a bit late, so that its moves are seen. */
function follow(eye, goal, ms) {
  const part = 1 - Math.exp(-ms / FOLLOW_MS);
  const step = (turn) => Math.max(-TURN_PER_MS * ms, Math.min(TURN_PER_MS * ms, turn * part));
  return { yaw: eye.yaw + step(turnTo(eye.yaw, goal.yaw)), pitch: eye.pitch + step(goal.pitch - eye.pitch) };
}
