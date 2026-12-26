import { describe, expect, it } from 'vitest';
import { duelAt, winnerOf } from '../src/duel.js';

const ANA = 1;
const LEO = 2;
const duel = (hits, elapsedMs = 60_000) => {
  const players = duelAt({ players: [ANA, LEO], hits, elapsedMs });
  return { ana: players.get(ANA), leo: players.get(LEO) };
};
const anaHitsLeo = (...times) => times.map((at) => ({ shooter: ANA, target: LEO, at }));
const SIX_HITS = [1000, 2000, 3000, 4000, 5000, 6000];

describe('duelAt', () => {
  it('starts with 150 of life', () => {
    expect(duel([]).leo).toMatchObject({ life: 150, eliminations: 0, impacts: 0, isOut: false });
  });

  it('takes 25 of life with each hit', () => {
    const { ana, leo } = duel(anaHitsLeo(1000, 2000));
    expect(leo.life).toBe(100);
    expect(ana).toMatchObject({ life: 150, impacts: 2 });
  });

  it('gives a second of rest after each hit', () => {
    expect(duel(anaHitsLeo(1000, 1300, 1999, 2000)).leo.life).toBe(100);
    expect(duel(anaHitsLeo(1000), 1500).leo.isProtected).toBe(true);
    expect(duel(anaHitsLeo(1000), 2000).leo.isProtected).toBe(false);
  });

  it('takes a player out for five seconds after six hits', () => {
    const { ana, leo } = duel(anaHitsLeo(...SIX_HITS), 7000);
    expect(ana.eliminations).toBe(1);
    expect(leo).toMatchObject({ life: 0, isOut: true, backInMs: 4000 });
  });

  it('brings the player back with full life and protected for two seconds', () => {
    expect(duel(anaHitsLeo(...SIX_HITS), 11_000).leo).toMatchObject({ life: 150, isOut: false, isProtected: true });
    expect(duel(anaHitsLeo(...SIX_HITS, 8000, 12_999)).leo.life).toBe(150);
    expect(duel(anaHitsLeo(...SIX_HITS, 13_000)).leo.life).toBe(125);
  });

  it('ignores what a player shoots while out', () => {
    const leoShoots = (at) => ({ shooter: LEO, target: ANA, at });
    expect(duel([...anaHitsLeo(...SIX_HITS), leoShoots(7000)]).ana.life).toBe(150);
    expect(duel([...anaHitsLeo(...SIX_HITS), leoShoots(5500), leoShoots(11_000)]).ana.life).toBe(100);
  });

  it('gives the same result whatever the order in which the hits arrive', () => {
    const hits = [...anaHitsLeo(...SIX_HITS), { shooter: LEO, target: ANA, at: 1000 }];
    expect(duel([...hits].reverse())).toEqual(duel(hits));
  });
});

describe('winnerOf', () => {
  const result = (eliminations, impacts) => ({ eliminations, impacts });

  it('is who has more eliminations, and then more impacts', () => {
    const [ana, leo] = [result(2, 12), result(1, 20)];
    expect(winnerOf(ana, leo)).toBe(ana);
    const [tired, sharp] = [result(1, 8), result(1, 9)];
    expect(winnerOf(tired, sharp)).toBe(sharp);
  });

  it('is nobody when everything is the same', () => {
    expect(winnerOf(result(1, 8), result(1, 8))).toBeUndefined();
  });
});
