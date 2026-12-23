import { describe, expect, it } from 'vitest';
import { Game } from '../src/game.js';
import { TEAM_MODES, teamGoal } from '../src/modes.js';
import { awardMedals, teamScore } from '../src/teamResults.js';

const player = (name, stats) => ({ uid: name, name, score: 0, hits: 0, shots: 0, bestStreak: 0, ...stats });

describe('mission game', () => {
  it('gives the same points at any distance, so nobody needs to walk away', () => {
    const near = TEAM_MODES.paint.createGame().shoot({ height: 800 }, 800);
    const far = TEAM_MODES.paint.createGame().shoot({ height: 100 }, 800);
    expect(near).toEqual({ points: 100 });
    expect(far).toEqual(near);
  });
});

describe('streaks', () => {
  it('remembers the longest run of consecutive hits', () => {
    const game = new Game();
    const target = { height: 400 };
    for (const aimedAt of [target, target, undefined, target]) {
      game.shoot(aimedAt, 800);
      game.advance(1000);
    }
    expect(game.bestStreak).toBe(2);
  });
});

describe('team goal', () => {
  it('grows with the number of players', () => {
    expect(teamGoal('paint', 3)).toBe(teamGoal('paint', 1) * 3);
  });

  it('adds up everyone’s points', () => {
    expect(teamScore([player('Ana', { score: 300 }), player('Leo', { score: 200 })])).toBe(500);
  });
});

describe('awardMedals', () => {
  it('gives every player a different medal', () => {
    const players = ['Ana', 'Leo', 'Eva', 'Teo'].map((name, index) =>
      player(name, { hits: index, shots: 10, bestStreak: index }));
    const medals = awardMedals(players);
    expect(medals.map(({ player }) => player.name).sort()).toEqual(['Ana', 'Eva', 'Leo', 'Teo']);
    expect(new Set(medals.map(({ medal }) => medal)).size).toBe(4);
  });

  it('rewards the most accurate player for accuracy', () => {
    const medals = awardMedals([
      player('Ana', { hits: 20, shots: 60 }),
      player('Leo', { hits: 9, shots: 10 }),
    ]);
    expect(medals.find(({ medal }) => medal === 'Puntería de oro').player.name).toBe('Leo');
  });

  it('still gives a medal to a player who never hit anything', () => {
    expect(awardMedals([player('Ana')])).toHaveLength(1);
  });
});
