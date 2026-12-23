/**
 * Shape of an ink splat centred on 0,0 with a radius of about 1: the curves of its outline and the
 * loose drops around it. The same seed always gives the same splat.
 */
export function splatShape(seed) {
  const random = seededRandom(seed);
  const fingers = 9 + Math.floor(random() * 3);
  const angles = Array.from({ length: fingers }, (_, finger) => ((finger + random() * 0.3) / fingers) * Math.PI * 2);
  const outline = [];
  const drops = [];
  angles.forEach((angle, finger) => {
    const previousAngle = finger ? angles[finger - 1] : angles.at(-1) - Math.PI * 2;
    const reach = finger % 2 ? 0.62 + random() * 0.1 : 0.85 + random() * 0.4;
    const width = 0.08 + random() * 0.04;
    outline.push(
      polar((angle + previousAngle) / 2, 0.5),
      polar(angle - width, reach * 0.72),
      polar(angle - width * 1.5, reach),
      polar(angle + width * 1.5, reach),
      polar(angle + width, reach * 0.72),
    );
    if (random() < 0.5) drops.push({ center: polar(angle, reach + 0.25), radius: 0.06 + random() * 0.07 });
  });
  const curves = outline.map((control, index) => ({
    control,
    end: middle(control, outline[(index + 1) % outline.length]),
  }));
  return { start: middle(outline.at(-1), outline[0]), curves, drops };
}

export function splatPath(seed) {
  const { start, curves, drops } = splatShape(seed);
  const text = ({ x, y }) => `${x.toFixed(3)} ${y.toFixed(3)}`;
  const outline = curves.map(({ control, end }) => `Q${text(control)} ${text(end)}`).join('');
  return `M${text(start)}${outline}Z${drops.map(circlePath).join('')}`;
}

const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

const polar = (angle, radius) => ({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });

const circlePath = ({ center: { x, y }, radius: r }) =>
  `M${(x - r).toFixed(3)} ${y.toFixed(3)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

function seededRandom(seed) {
  let state = seed * 2654435761;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
