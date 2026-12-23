import { describe, expect, it } from 'vitest';
import { TreasureGame } from '../src/treasure.js';

const seen = (label) => ({ label, x: 0, y: 0, width: 100, height: 100 });

describe('treasure hunt', () => {
  it('awards more points for things that are small in real life', () => {
    const pointsFor = (label) => new TreasureGame().shoot(seen(label), 800).points;
    expect(pointsFor('spoon')).toBeGreaterThan(pointsFor('cup'));
    expect(pointsFor('cup')).toBeGreaterThan(pointsFor('chair'));
    expect(pointsFor('chair')).toBeGreaterThan(pointsFor('couch'));
  });

  it('counts each kind of thing only once per round', () => {
    const game = new TreasureGame();
    expect(game.canHit(seen('cup'))).toBe(true);
    game.shoot(seen('cup'), 800);
    expect(game.canHit(seen('cup'))).toBe(false);
    expect(game.canHit(seen('book'))).toBe(true);
  });

  it('keeps a treasure available when the laser was still cooling down', () => {
    const game = new TreasureGame();
    game.shoot(seen('cup'), 800);
    game.shoot(seen('book'), 800);
    expect(game.canHit(seen('book'))).toBe(true);
  });

  it.each(['person', 'knife', 'scissors', 'oven', 'car'])('never sends children after a %s', (label) => {
    expect(new TreasureGame().canHit(seen(label))).toBe(false);
  });

  it('lasts as long as it is told to', () => {
    const game = new TreasureGame(90_000);
    game.advance(89_999);
    expect(game.isOver).toBe(false);
    game.advance(1);
    expect(game.isOver).toBe(true);
  });

  it('marks every thing of a kind already found, but not other kinds', () => {
    const game = new TreasureGame();
    expect(game.stainKey({ id: 1, label: 'chair' })).toBe(game.stainKey({ id: 2, label: 'chair' }));
    expect(game.stainKey({ id: 1, label: 'chair' })).not.toBe(game.stainKey({ id: 1, label: 'cup' }));
  });

  it('aims at the cup and not at the table under it', () => {
    const table = { x: 0, y: 0, width: 100, height: 100 };
    const cup = { x: 40, y: 40, width: 20, height: 20 };
    expect(new TreasureGame().findTarget({ x: 50, y: 50 }, [table, cup])).toBe(cup);
  });
});
