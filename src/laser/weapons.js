/**
 * Three ways of fighting that need about the same time to win. Times in milliseconds.
 * Their order is part of what travels in every hit, so new ones go at the end.
 */
export const WEAPONS = {
  pulse: { name: 'Pulso', hint: 'Equilibrado. Premia la puntería.', damage: 20, critical: 35, restMs: 280, shots: 10, reloadMs: 800, quickReloadMs: 500 },
  rapid: { name: 'Ráfaga', hint: 'Mantén pulsado y sigue al rival.', damage: 9, critical: 14, restMs: 110, shots: 28, reloadMs: 1000, quickReloadMs: 700, isAutomatic: true },
  sniper: { name: 'Rayo', hint: 'Lento y letal. Apunta a la cabeza.', damage: 60, critical: 110, restMs: 1200, shots: 4, reloadMs: 1200, quickReloadMs: 800 },
};

const NAMES = Object.keys(WEAPONS);

/** The room keeps a number for each hit: the target, the weapon and whether it was critical. */
export const packHit = ({ target, weapon, isCritical }) => target + 10 * NAMES.indexOf(weapon) + 100 * Number(isCritical);

export function unpackHit(number) {
  const weapon = NAMES[Math.floor(number / 10) % 10];
  const isCritical = number >= 100;
  return { target: number % 10, weapon, isCritical, damage: WEAPONS[weapon]?.[isCritical ? 'critical' : 'damage'] ?? 0 };
}

const LOW_PART = 1 / 4;

/** The energy of a weapon: it shoots, rests, and reloads when empty, or faster when asked before. */
export function createMagazine({ restMs, shots, reloadMs, quickReloadMs }) {
  let left = shots;
  let firedAt = -Infinity;
  let reloadsAt = Infinity;
  let reloadLastsMs;

  function refresh(now) {
    if (now < reloadsAt) return;
    left = shots;
    reloadsAt = Infinity;
  }
  function startReload(now, lastsMs) {
    reloadLastsMs = lastsMs;
    reloadsAt = now + lastsMs;
  }
  return {
    reload(now) {
      refresh(now);
      if (left === shots || reloadsAt !== Infinity) return false;
      startReload(now, quickReloadMs);
      return true;
    },
    fire(now) {
      refresh(now);
      if (reloadsAt !== Infinity || now - firedAt < restMs) return false;
      firedAt = now;
      left -= 1;
      if (left === 0) startReload(now, reloadMs);
      return true;
    },
    /** `reloading` goes from 0 to 1, and is undefined the rest of the time. `isLow` is when the last shots are left. */
    at(now) {
      refresh(now);
      if (reloadsAt !== Infinity) return { left, isLow: false, reloading: 1 - (reloadsAt - now) / reloadLastsMs };
      return { left, isLow: left <= Math.ceil(shots * LOW_PART), reloading: undefined };
    },
  };
}
