import { ROUND_MS, battleAt } from '../src/battle.js';
import { angleBetween, isAimedAt, isBoss } from '../src/monsters.js';
import { seededRandom } from '../src/seededRandom.js';

const DEGREE = Math.PI / 180;
const STEP_MS = 50;
/** `trembles` and `turns` are in degrees, `turns` in a second. */
export const SKILLS = {
  good: { shotMs: 300, turns: 110, reactionMs: 200, trembles: 2.5 },
  clumsy: { shotMs: 650, turns: 55, reactionMs: 450, trembles: 8 },
};
const COLOR_CHANGE_MS = 900;

const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const limited = (turn, most) => Math.max(-most, Math.min(most, turn));

/** Players who turn slowly, react late and tremble, and shoot all the time, also when they miss. They start `from` a moment. `prefers` picks among the monsters. */
export function playLikeChildren({ seed, boss = 'boss', playerCount = 1, from = 0, until = ROUND_MS, skill = SKILLS.good, prefers = () => undefined, isOver = () => false, watch = () => {} }) {
  const hits = [];
  const { shotMs, turns, reactionMs, trembles } = skill;
  const most = turns * DEGREE * (STEP_MS / 1000);
  const mistake = () => (random() - 0.5) * 2 * trembles * DEGREE;
  const random = seededRandom(seed + 77);
  const players = Array.from({ length: playerCount }, () => ({ yaw: 0, pitch: 0, shotAt: -Infinity, color: 'magenta', changedAt: 0, seen: undefined, seenAt: -Infinity }));
  for (let at = 0; at < until; at += STEP_MS) {
    const battle = battleAt({ seed, boss, playerCount, hits, elapsedMs: at });
    watch(battle, at);
    if (isOver(battle, at)) return { hits, at, battle };
    if (at < from) continue;
    players.forEach((player, index) => {
      const byDistance = [...battle.monsters].sort((a, b) => angleBetween(player, a) - angleBetween(player, b));
      const useful = byDistance.filter(({ canBeHit }) => canBeHit);
      const target = prefers(byDistance, index) ?? useful.find(({ isUrgent }) => isUrgent) ?? useful.find((monster) => isBoss(monster) && !monster.isShielded) ?? useful[0] ?? byDistance[0];
      if (!target) return;
      if (at - player.seenAt >= reactionMs || player.seen?.id !== target.id) Object.assign(player, { seen: target, seenAt: at, error: { yaw: mistake(), pitch: mistake() } });
      player.yaw += limited(turnTo(player.yaw, player.seen.yaw + player.error.yaw), most);
      player.pitch += limited(player.seen.pitch + player.error.pitch - player.pitch, most);
      if (target.paint && target.paint !== player.color && at - player.changedAt > COLOR_CHANGE_MS) Object.assign(player, { color: target.paint, changedAt: at });
      if (at - player.shotAt < shotMs) return;
      player.shotAt = at;
      const [hit] = useful.filter((monster) => isAimedAt(player, monster));
      if (hit) hits.push({ target: hit.id, at: at + index, damage: 1, color: player.color });
    });
  }
  return { hits, at: until, battle: battleAt({ seed, boss, playerCount, hits, elapsedMs: until }) };
}
