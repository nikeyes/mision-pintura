import { describe, expect, it } from 'vitest';
import modelLabels from '../src/modelLabels.json';
import { TREASURE_LABELS, TreasureGame } from '../src/treasure.js';

const seen = (label) => ({ label });

describe('treasure hunt', () => {
  it('awards more points for things that are small in real life', () => {
    const pointsFor = (label) => new TreasureGame(90_000).shoot(seen(label));
    expect(pointsFor('spoon')).toBeGreaterThan(pointsFor('cup'));
    expect(pointsFor('cup')).toBeGreaterThan(pointsFor('chair'));
    expect(pointsFor('chair')).toBeGreaterThan(pointsFor('couch'));
  });

  it('counts each kind of thing only once per round', () => {
    const game = new TreasureGame(90_000);
    expect(game.canHit(seen('cup'))).toBe(true);
    game.shoot(seen('cup'));
    expect(game.canHit(seen('cup'))).toBe(false);
    expect(game.canHit(seen('book'))).toBe(true);
  });

  it('keeps a treasure available when the blaster was still cooling down', () => {
    const game = new TreasureGame(90_000);
    game.shoot(seen('cup'));
    game.shoot(seen('book'));
    expect(game.canHit(seen('book'))).toBe(true);
  });

  it.each(['person', 'knife', 'scissors', 'oven', 'car'])('never sends children after a %s', (label) => {
    expect(new TreasureGame(90_000).canHit(seen(label))).toBe(false);
  });

  it('counts things that look alike as the same treasure', () => {
    const game = new TreasureGame(90_000);
    game.shoot(seen('remote'));
    expect(game.canHit(seen('cell phone'))).toBe(false);
  });

  it('only asks for things that the model knows', () => {
    expect(TREASURE_LABELS.filter((label) => !modelLabels.includes(label))).toEqual([]);
  });
});
