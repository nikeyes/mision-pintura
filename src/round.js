import { ROUND_MS } from './monsters.js';

// Enough for everybody to aim at the same place.
export const COUNTDOWN_MS = 7000;

export const isRoundActive = (round, now) => Boolean(round) && now < round.startsAt + ROUND_MS;
