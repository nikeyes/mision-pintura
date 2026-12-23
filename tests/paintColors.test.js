import { describe, expect, it } from 'vitest';
import { PAINT_COLORS, nextColor, paintOf } from '../src/paintColors.js';

describe('paintOf', () => {
  it('gives each player a different colour until they choose', () => {
    const paints = ['p1', 'p2', 'p3', 'p4'].map((slot) => paintOf({ slot }));
    expect(new Set(paints).size).toBe(4);
  });

  it('uses the colour the player chose', () => {
    expect(paintOf({ slot: 'p1', color: 'green' })).toBe(PAINT_COLORS.green.hex);
  });
});

describe('nextColor', () => {
  it('goes through every colour and back to the first', () => {
    const colors = Object.keys(PAINT_COLORS);
    const visited = [colors[0]];
    for (let touch = 0; touch < colors.length; touch += 1) visited.push(nextColor(visited.at(-1)));
    expect(visited).toEqual([...colors, colors[0]]);
  });
});
