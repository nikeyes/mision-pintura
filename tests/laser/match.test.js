import { describe, expect, it } from 'vitest';
import { PAUSE_MS, matchAt } from '../../src/laser/match.js';

const [ANA, LEO] = [1, 2];
const ROUND_MS = 60_000;
const hit = (at, damage = 30, { shooter = ANA, isCritical = false } = {}) => (
  { shooter, target: shooter === ANA ? LEO : ANA, at, damage, isCritical });
// 150 of damage: the whole shield and the whole health.
const kill = (at, shooter = ANA) => hit(at, 150, { shooter });
function match(hits, elapsedMs, goal = 3) {
  const { players, ...rest } = matchAt({ players: [ANA, LEO], hits, elapsedMs, goal, roundMs: ROUND_MS });
  return { ana: players.get(ANA), leo: players.get(LEO), ...rest };
}

describe('a round', () => {
  it('starts with all the shield and health', () => {
    expect(match([], 0)).toMatchObject({ phase: 'fight', round: 1, leftMs: ROUND_MS, leo: { shield: 50, health: 100, points: 0 } });
  });

  it('takes the shield first, and then the health', () => {
    expect(match([hit(1000)], 1000).leo).toMatchObject({ shield: 20, health: 100 });
    expect(match([hit(1000), hit(1300)], 1300).leo).toMatchObject({ shield: 0, health: 90 });
  });

  it('gives the shield back, but not the health, to whoever hides for five seconds', () => {
    const hits = [hit(1000), hit(1300)];
    expect(match(hits, 6300).leo.shield).toBe(0);
    expect(match(hits, 7300).leo).toMatchObject({ shield: 25, health: 90 });
    expect(match(hits, 20_000).leo).toMatchObject({ shield: 50, health: 90 });
  });

  it('uses the shield that had come back when the next hit arrives', () => {
    expect(match([hit(1000, 50), hit(7000, 30)], 7000).leo).toMatchObject({ shield: 0, health: 95 });
  });

  it('counts only the damage that was needed, and the criticals', () => {
    expect(match([hit(1000, 110), hit(2000, 110, { isCritical: true })], 2000).ana).toMatchObject({ damage: 150, criticals: 1 });
  });

  it('gives a point to whoever takes the rival down', () => {
    expect(match([kill(1000)], 1000)).toMatchObject({ phase: 'pause', leftMs: PAUSE_MS, ana: { points: 1 }, leo: { points: 0 }, lastPoint: { winner: ANA, isByTime: false } });
  });

  it('ignores the shots of the pause, and then starts again with both complete', () => {
    const hits = [hit(500, 60, { shooter: LEO }), kill(1000), hit(3000, 30, { shooter: LEO })];
    expect(match(hits, 1000 + PAUSE_MS)).toMatchObject({
      phase: 'fight', round: 2, leftMs: ROUND_MS, ana: { shield: 50, health: 100 }, leo: { shield: 50, health: 100 },
    });
  });
});

describe('when the time of a round ends', () => {
  it('the point is for whoever did more damage in that round', () => {
    const secondRound = 1000 + PAUSE_MS;
    const hits = [kill(1000), hit(secondRound + 500, 20, { shooter: LEO })];
    expect(match(hits, secondRound + ROUND_MS - 1)).toMatchObject({ phase: 'fight', leo: { points: 0 } });
    expect(match(hits, secondRound + ROUND_MS)).toMatchObject({ phase: 'pause', ana: { points: 1 }, leo: { points: 1 }, lastPoint: { winner: LEO, isByTime: true } });
  });

  it('the next hit decides if both did the same', () => {
    expect(match([], ROUND_MS + 5000)).toMatchObject({ phase: 'fight', isNextHitFinal: true, leftMs: 0 });
    expect(match([hit(ROUND_MS + 6000, 9)], ROUND_MS + 6000)).toMatchObject({ phase: 'pause', ana: { points: 1 } });
  });

  it('a hit of the next round does not count for the one that ended', () => {
    const nextRound = ROUND_MS + PAUSE_MS;
    const result = match([hit(1000, 20), hit(nextRound + 100, 30, { shooter: LEO })], nextRound + 100);
    expect(result).toMatchObject({ round: 2, ana: { points: 1, shield: 20 }, leo: { points: 0 } });
  });
});

describe('the match', () => {
  const next = 1000 + PAUSE_MS;

  it('warns when one point is enough to win it', () => {
    expect(match([kill(1000)], 1000).isMatchPoint).toBe(false);
    expect(match([kill(1000), kill(1000 + next)], 1000 + next).isMatchPoint).toBe(true);
  });

  it('is for the first who reaches the goal, and nothing counts after that', () => {
    const hits = [kill(1000), kill(1000 + next, LEO), kill(1000 + 2 * next), kill(1000 + 3 * next), kill(1000 + 4 * next, LEO)];
    expect(match(hits, 500_000)).toMatchObject({ phase: 'over', winner: ANA, endedAt: 1000 + 3 * next, ana: { points: 3 }, leo: { points: 1 } });
  });

  it('gives the same result whatever the order in which the hits arrive', () => {
    const hits = [hit(1000, 20, { shooter: LEO }), kill(1000), kill(1000 + next, LEO)];
    expect(match([...hits].reverse(), 90_000)).toEqual(match(hits, 90_000));
  });
});
