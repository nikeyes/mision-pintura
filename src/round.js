import { ROUND_MS } from './battle.js';
import { DUEL_MS } from './duel.js';

// Enough for everybody to aim at the same place.
export const COUNTDOWN_MS = 7000;

const DURATION_MS = { monsters: ROUND_MS, workshop: ROUND_MS, duel: DUEL_MS };

export const isRoundActive = (round, now) => Boolean(round) && now < round.startsAt + DURATION_MS[round.mode];
