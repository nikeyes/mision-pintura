// The keys are stored in the room, so the database rules list them too.
export const PAINT_COLORS = {
  magenta: { name: 'Rosa', hex: '#ff2bd6' },
  green: { name: 'Verde', hex: '#39ff88' },
  cyan: { name: 'Azul', hex: '#35e6ff' },
  amber: { name: 'Naranja', hex: '#ffb02e' },
};

const FIRST_COLOR = { p1: 'magenta', p2: 'green', p3: 'cyan', p4: 'amber' };

export const colorOf = ({ slot, color }) => color ?? FIRST_COLOR[slot];

export const paintOf = (player) => PAINT_COLORS[colorOf(player)].hex;

export function nextColor(color) {
  const colors = Object.keys(PAINT_COLORS);
  return colors[(colors.indexOf(color) + 1) % colors.length];
}
