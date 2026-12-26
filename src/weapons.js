const DEGREE = Math.PI / 180;
// Shorter waits need no explanation on the screen.
const LONG_WAIT_MS = 700;

/**
 * Different ways of playing, none of them the best for everything. The keys are stored in the room and in the phone.
 * `reach` is how far from the crosshair it paints everybody, and `shots` how many it has before it needs to reload.
 * `returnsMs` is when the shot comes back and paints again. One without `price` is not for sale.
 */
export const WEAPONS = {
  classic: { name: 'Clásica', price: 0, hint: 'Fiable. Perdona los fallos.', damage: 1, restMs: 300, drops: 1, spread: 0.15 },
  balloon: { name: 'Globo', price: 60, hint: 'Lenta, pero quita 3 de golpe.', damage: 3, restMs: 1300, drops: 2.4, spread: 0.1 },
  burst: {
    name: 'Ráfaga', price: 120, hint: 'Deja el dedo puesto: 8 seguidos y recarga.',
    damage: 1, restMs: 200, shots: 8, reloadMs: 1000, isAutomatic: true, drops: 0.8, spread: 0.12,
  },
  shower: { name: 'Regadera', price: 150, hint: 'Pinta a todos los que tengas delante.', damage: 1, restMs: 500, reach: 18 * DEGREE, drops: 1, spread: 0.7 },
  freezer: { name: 'Congelador', price: 200, hint: 'Deja quieto al monstruo y no se escapa.', damage: 1, freezesMs: 1500, restMs: 400, drops: 1, spread: 0.2 },
  boomerang: { name: 'Bumerán', price: 250, hint: 'Va y vuelve: sigue apuntando y da dos veces.', damage: 1, restMs: 700, returnsMs: 500, drops: 1, spread: 0.1 },
  rainbow: { name: 'Arcoíris', hint: 'Cada disparo, de un color. Es el premio del álbum.', damage: 1, restMs: 300, isRainbow: true, drops: 1.3, spread: 0.25 },
};

export function createTrigger({ restMs, shots = Infinity, reloadMs = 0 }) {
  let firedAt = -Infinity;
  let left = shots;
  const waitMs = () => (left === 0 ? restMs + reloadMs : restMs);

  return {
    fire(now) {
      if (now - firedAt < waitMs()) return false;
      if (now - firedAt >= restMs + reloadMs) left = shots;
      left -= 1;
      firedAt = now;
      return true;
    },
    /** From 0 to 1, how ready it is after a shot that needs a long wait. */
    charge: (now) => (waitMs() < LONG_WAIT_MS ? 1 : Math.min(1, (now - firedAt) / waitMs())),
  };
}
