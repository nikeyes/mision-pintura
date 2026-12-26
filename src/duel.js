export const DUEL_MS = 180_000;
export const FULL_LIFE = 150;
const DAMAGE = 25;
const REST_MS = 1000;
const OUT_MS = 5000;
const PROTECTED_BACK_MS = 2000;

/**
 * How each player is at a moment of the duel, by player number. `hits` are `{ shooter, target, at }`.
 * Every phone works out the same from the shared hits, whatever the order in which they arrive.
 */
export function duelAt({ players: numbers, hits, elapsedMs }) {
  const players = new Map(numbers.map((number) => [
    number, { life: FULL_LIFE, eliminations: 0, impacts: 0, timesHit: 0, lastShooter: undefined, outUntil: 0, protectedUntil: 0 },
  ]));
  for (const { shooter, target, at } of [...hits].sort((a, b) => a.at - b.at || a.shooter - b.shooter)) {
    const [attacker, victim] = [players.get(shooter), players.get(target)];
    if (!attacker || !victim || at < attacker.outUntil || at < victim.protectedUntil) continue;
    if (victim.life === 0) victim.life = FULL_LIFE;
    victim.life -= DAMAGE;
    victim.timesHit += 1;
    victim.lastShooter = shooter;
    victim.protectedUntil = at + REST_MS;
    attacker.impacts += 1;
    if (victim.life > 0) continue;
    attacker.eliminations += 1;
    victim.outUntil = at + OUT_MS;
    victim.protectedUntil = victim.outUntil + PROTECTED_BACK_MS;
  }
  for (const player of players.values()) {
    player.isOut = elapsedMs < player.outUntil;
    player.backInMs = Math.max(0, player.outUntil - elapsedMs);
    player.isProtected = elapsedMs < player.protectedUntil;
    if (player.life === 0 && !player.isOut) player.life = FULL_LIFE;
  }
  return players;
}

/** Undefined when it is a draw. */
export function winnerOf(a, b) {
  const advantage = a.eliminations - b.eliminations || a.impacts - b.impacts;
  if (advantage === 0) return undefined;
  return advantage > 0 ? a : b;
}
