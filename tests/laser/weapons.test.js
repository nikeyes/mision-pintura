import { describe, expect, it } from 'vitest';
import { WEAPONS, createMagazine, packHit, unpackHit } from '../../src/laser/weapons.js';

describe('a hit that travels through the room', () => {
  it.each(Object.keys(WEAPONS))('keeps the target, the damage and whether it was critical with %s', (weapon) => {
    for (const isCritical of [true, false]) {
      const hit = unpackHit(packHit({ target: 2, weapon, isCritical }));
      expect(hit).toEqual({ target: 2, weapon, isCritical, damage: WEAPONS[weapon][isCritical ? 'critical' : 'damage'] });
    }
  });

  it('fits in what the database accepts', () => {
    for (const weapon of Object.keys(WEAPONS)) expect(packHit({ target: 4, weapon, isCritical: true })).toBeLessThan(10_000);
  });

  it('hurts nobody when the weapon is unknown', () => {
    expect(unpackHit(72).damage).toBe(0);
  });
});

describe('the energy of a weapon', () => {
  const magazine = () => createMagazine({ restMs: 100, shots: 3, reloadMs: 1000, quickReloadMs: 600 });

  it('needs a rest between shots', () => {
    const weapon = magazine();
    expect([0, 50, 100].map(weapon.fire)).toEqual([true, false, true]);
  });

  it('reloads by itself when it is empty', () => {
    const weapon = magazine();
    [0, 100, 200].forEach(weapon.fire);
    expect(weapon.at(700)).toMatchObject({ left: 0, reloading: 0.5 });
    expect(weapon.fire(1100)).toBe(false);
    expect(weapon.fire(1200)).toBe(true);
    expect(weapon.at(1200)).toMatchObject({ left: 2, reloading: undefined });
  });

  it.each([['pulse', 3], ['rapid', 7], ['sniper', 1]])('warns with %s when only %i shots are left', (name, lastShots) => {
    const { shots, restMs } = WEAPONS[name];
    const weapon = createMagazine(WEAPONS[name]);
    const warnings = Array.from({ length: shots }, (_, index) => {
      const { left, isLow } = weapon.at(index * restMs);
      weapon.fire(index * restMs);
      return isLow && left;
    });
    expect(warnings.filter(Boolean)[0]).toBe(lastShots);
  });

  it('does not warn while it reloads', () => {
    const weapon = magazine();
    [0, 100, 200].forEach(weapon.fire);
    expect(weapon.at(700).isLow).toBe(false);
  });

  it('reloads faster when asked before it is empty', () => {
    const weapon = magazine();
    weapon.fire(0);
    weapon.reload(100);
    expect(weapon.at(400).reloading).toBe(0.5);
    expect(weapon.fire(699)).toBe(false);
    expect(weapon.fire(700)).toBe(true);
  });

  it('does not get faster by asking once it is empty', () => {
    const weapon = magazine();
    [0, 100, 200].forEach(weapon.fire);
    expect(weapon.reload(300)).toBe(false);
    expect(weapon.fire(1199)).toBe(false);
  });

  it('can reload before it is empty, but not when it is full', () => {
    const weapon = magazine();
    expect(weapon.reload(0)).toBe(false);
    weapon.fire(0);
    expect(weapon.reload(50)).toBe(true);
    expect(weapon.fire(500)).toBe(false);
    expect(weapon.at(1050).left).toBe(3);
  });
});
