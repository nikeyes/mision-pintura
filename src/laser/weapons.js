/**
 * Three ways of fighting that need about the same time to win. Times in milliseconds.
 * Their order is part of what travels in every hit, so new ones go at the end.
 */
export const WEAPONS = {
  pulse: { name: 'Pulso', hint: 'Equilibrado. Premia la puntería.', damage: 20, critical: 35, restMs: 280, shots: 10, reloadMs: 1300 },
  rapid: { name: 'Ráfaga', hint: 'Mantén pulsado y sigue al rival.', damage: 9, critical: 14, restMs: 110, shots: 28, reloadMs: 1900, isAutomatic: true },
  sniper: { name: 'Rayo', hint: 'Lento y letal. Apunta a la cabeza.', damage: 60, critical: 110, restMs: 1200, shots: 4, reloadMs: 2200 },
};

const NAMES = Object.keys(WEAPONS);

/** The room keeps a number for each hit: the target, the weapon and whether it was critical. */
export const packHit = ({ target, weapon, isCritical }) => target + 10 * NAMES.indexOf(weapon) + 100 * Number(isCritical);

export function unpackHit(number) {
  const weapon = NAMES[Math.floor(number / 10) % 10];
  const isCritical = number >= 100;
  return { target: number % 10, weapon, isCritical, damage: WEAPONS[weapon]?.[isCritical ? 'critical' : 'damage'] ?? 0 };
}

/** The energy of a weapon: it shoots, rests, and reloads when empty or when asked. */
export function createMagazine({ restMs, shots, reloadMs }) {
  let left = shots;
  let firedAt = -Infinity;
  let reloadsAt = Infinity;

  function refresh(now) {
    if (now < reloadsAt) return;
    left = shots;
    reloadsAt = Infinity;
  }
  function reload(now) {
    refresh(now);
    if (left === shots || reloadsAt !== Infinity) return false;
    reloadsAt = now + reloadMs;
    return true;
  }
  return {
    reload,
    fire(now) {
      refresh(now);
      if (reloadsAt !== Infinity || now - firedAt < restMs) return false;
      firedAt = now;
      left -= 1;
      if (left === 0) reload(now);
      return true;
    },
    /** `reloading` goes from 0 to 1, and is undefined the rest of the time. */
    at(now) {
      refresh(now);
      return { left, reloading: reloadsAt === Infinity ? undefined : 1 - (reloadsAt - now) / reloadMs };
    },
  };
}
