import { splatPath } from './splat.js';

const SPLATS = [
  { seed: 3, x: 4, y: 6, size: 46, color: 'var(--magenta)' },
  { seed: 8, x: 100, y: 22, size: 34, color: 'var(--cyan)' },
  { seed: 5, x: 98, y: 94, size: 52, color: 'var(--green)' },
  { seed: 12, x: 0, y: 88, size: 30, color: 'var(--amber)' },
];

export function paintBackdrop(container) {
  container.innerHTML = SPLATS.map(({ seed, x, y, size, color }) =>
    `<svg viewBox="-1.5 -1.5 3 3" style="left:${x}%;top:${y}%;width:${size * 2}vmin;color:${color}"><path d="${splatPath(seed)}"/></svg>`).join('');
}
