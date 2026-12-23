import { describe, expect, it } from 'vitest';
import { FIRE_COOLDOWN_MS, Game } from '../src/game.js';

const screenHeight = 800;
const nearTarget = { x: 0, y: 0, width: 300, height: 800 };
const farTarget = { x: 0, y: 0, width: 60, height: 160 };

describe('Game', () => {
  it('scores when a shot hits a person', () => {
    const game = new Game();
    const shot = game.shoot(nearTarget, screenHeight);
    expect(shot).toEqual({ points: 100 });
    expect(game.score).toBe(100);
    expect(game.hits).toBe(1);
  });

  it('awards more points for distant people', () => {
    expect(new Game().shoot(farTarget, screenHeight)).toEqual({ points: 260 });
  });

  it('counts a miss without scoring', () => {
    const game = new Game();
    expect(game.shoot(undefined, screenHeight)).toEqual({ points: 0 });
    expect(game.score).toBe(0);
    expect(game.shots).toBe(1);
  });

  it('cannot fire again until the laser cools down', () => {
    const game = new Game();
    game.shoot(nearTarget, screenHeight);
    expect(game.shoot(nearTarget, screenHeight)).toBeNull();
    game.advance(FIRE_COOLDOWN_MS);
    expect(game.shoot(nearTarget, screenHeight)).not.toBeNull();
  });

  it('ends the round when time runs out', () => {
    const game = new Game({ roundMs: 5000 });
    game.advance(5001);
    expect(game.isOver).toBe(true);
    expect(game.remainingMs).toBe(0);
    expect(game.shoot(nearTarget, screenHeight)).toBeNull();
  });
});
