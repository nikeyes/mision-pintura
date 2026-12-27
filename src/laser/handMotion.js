import { Spring } from './spring.js';

// Degrees per second that move things as far as they go.
const FAST_TURN = 160;
const prefersStillness = matchMedia('(prefers-reduced-motion: reduce)');
const turn = { yaw: 0, pitch: 0 };

// iPhones would ask for permission, which is not worth it: there the weapon only breathes.
window.addEventListener('devicemotion', ({ rotationRate }) => {
  if (!rotationRate || rotationRate.beta === null) return;
  const angle = ((screen.orientation?.angle ?? 0) * Math.PI) / 180;
  const { beta, gamma } = rotationRate;
  turn.yaw = gamma * Math.cos(angle) + beta * Math.sin(angle);
  turn.pitch = beta * Math.cos(angle) - gamma * Math.sin(angle);
});

/** How far things are left behind when the phone turns: from -1 to 1, to the right and up. */
export function createDrift() {
  const [x, y] = [new Spring({ stiffness: 90, damping: 13 }), new Spring({ stiffness: 90, damping: 13 })];
  const limit = (speed) => (prefersStillness.matches ? 0 : Math.max(-1, Math.min(1, speed / FAST_TURN)));
  return (seconds) => ({ x: x.step(limit(turn.yaw), seconds), y: y.step(limit(-turn.pitch), seconds) });
}
