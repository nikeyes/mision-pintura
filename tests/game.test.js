import { describe, expect, it } from 'vitest';
import { FIRE_COOLDOWN_MS, Game } from '../src/game.js';

const person = { label: 'person' };

describe('Game', () => {
  it('scores when a shot hits a person', () => {
    const game = new Game(60_000);
    expect(game.shoot(person)).toBe(100);
    expect(game.score).toBe(100);
    expect(game.hits).toBe(1);
  });

  it('counts a miss without scoring', () => {
    const game = new Game(60_000);
    expect(game.shoot(undefined)).toBe(0);
    expect(game.score).toBe(0);
    expect(game.shots).toBe(1);
  });

  it('cannot fire again until the blaster cools down', () => {
    const game = new Game(60_000);
    game.shoot(person);
    expect(game.shoot(person)).toBeNull();
    game.advance(FIRE_COOLDOWN_MS);
    expect(game.shoot(person)).toBe(100);
  });

  it('remembers the longest run of consecutive hits', () => {
    const game = new Game(60_000);
    for (const aimedAt of [person, person, undefined, person]) {
      game.shoot(aimedAt);
      game.advance(FIRE_COOLDOWN_MS);
    }
    expect(game.bestStreak).toBe(2);
  });

  it('ends the round when time runs out', () => {
    const game = new Game(5000);
    game.advance(5001);
    expect(game.isOver).toBe(true);
    expect(game.remainingMs).toBe(0);
    expect(game.shoot(person)).toBeNull();
  });
});
