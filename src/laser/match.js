export const FULL_HEALTH = 100;
export const FULL_SHIELD = 50;
/** To move apart, hide and change the weapon between rounds. */
export const PAUSE_MS = 8000;
const SHIELD_WAIT_MS = 5000;
const SHIELD_PER_MS = 25 / 1000;

/**
 * How a match is at a moment. `hits` are `{ shooter, target, at, damage, isCritical }`, and `players` their two numbers.
 * Whoever takes the rival down wins the round and one point, and `goal` points win the match.
 * After `roundMs` the point is for whoever did more damage in the round or, if both did the same, for the next hit.
 * Every phone works out the same from the shared hits, whatever the order in which they arrive.
 */
export function matchAt({ players: numbers, hits, elapsedMs, goal, roundMs }) {
  const players = new Map(numbers.map((number) => [number, { points: 0, damage: 0, criticals: 0, timesHit: 0 }]));
  let round = 0;
  let roundStartsAt;
  let lastPoint;
  let endedAt;

  function startRound(at) {
    round += 1;
    roundStartsAt = at;
    for (const player of players.values()) Object.assign(player, { health: FULL_HEALTH, shield: FULL_SHIELD, hurtAt: -Infinity, roundDamage: 0 });
  }

  function givePoint(winner, at, isByTime) {
    players.get(winner).points += 1;
    lastPoint = { winner, isByTime };
    if (players.get(winner).points === goal) endedAt = at;
    else startRound(at + PAUSE_MS);
  }

  function endRoundByTime(now) {
    const [a, b] = numbers;
    const advantage = players.get(a).roundDamage - players.get(b).roundDamage;
    const endsAt = roundStartsAt + roundMs;
    if (endedAt === undefined && now >= endsAt && advantage !== 0) givePoint(advantage > 0 ? a : b, endsAt, true);
  }

  const shieldAt = (player, at) => Math.min(FULL_SHIELD, player.shield + Math.max(0, at - player.hurtAt - SHIELD_WAIT_MS) * SHIELD_PER_MS);

  startRound(0);
  for (const { shooter, target, at, damage, isCritical } of [...hits].sort((a, b) => a.at - b.at || a.shooter - b.shooter)) {
    if (at > elapsedMs) break;
    endRoundByTime(at);
    if (endedAt !== undefined) break;
    const [attacker, victim] = [players.get(shooter), players.get(target)];
    if (!attacker || !victim || at < roundStartsAt) continue;
    const shield = shieldAt(victim, at);
    const taken = Math.min(damage, shield + victim.health);
    victim.shield = Math.max(0, shield - damage);
    victim.health -= Math.max(0, taken - shield);
    victim.hurtAt = at;
    victim.timesHit += 1;
    attacker.damage += taken;
    attacker.roundDamage += taken;
    if (isCritical) attacker.criticals += 1;
    if (victim.health === 0 || at >= roundStartsAt + roundMs) givePoint(shooter, at, false);
  }
  endRoundByTime(elapsedMs);

  for (const player of players.values()) player.shield = shieldAt(player, elapsedMs);
  const isPause = elapsedMs < roundStartsAt;
  const roundLeftMs = Math.max(0, roundStartsAt + roundMs - elapsedMs);
  return {
    players,
    round,
    phase: endedAt !== undefined ? 'over' : (isPause ? 'pause' : 'fight'),
    /** What is left of the pause or of the round. */
    leftMs: isPause ? roundStartsAt - elapsedMs : roundLeftMs,
    isNextHitFinal: endedAt === undefined && roundLeftMs === 0,
    isMatchPoint: [...players.values()].some(({ points }) => points === goal - 1),
    lastPoint,
    endedAt,
    winner: endedAt === undefined ? undefined : lastPoint.winner,
  };
}
