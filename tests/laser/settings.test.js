import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, GOALS, ROUND_TIMES, packSettings, unpackSettings } from '../../src/laser/settings.js';
import { WEAPONS, packHit } from '../../src/laser/weapons.js';

describe('the settings that travel through the room', () => {
  it('arrive as they were chosen, and fit in what the database accepts', () => {
    for (const goal of GOALS) {
      for (const roundMs of ROUND_TIMES) {
        const packed = packSettings({ goal, roundMs });
        expect(unpackSettings(packed)).toEqual({ goal, roundMs });
        expect(packed).toBeLessThan(10_000);
      }
    }
  });

  it('are never confused with a hit', () => {
    for (const weapon of Object.keys(WEAPONS)) expect(unpackSettings(packHit({ target: 4, weapon, isCritical: true }))).toBeUndefined();
  });

  it('start with one of the choices', () => {
    expect(GOALS).toContain(DEFAULT_SETTINGS.goal);
    expect(ROUND_TIMES).toContain(DEFAULT_SETTINGS.roundMs);
  });
});
