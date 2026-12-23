import { TEAM_MODES } from './modes.js';

export const COUNTDOWN_MS = 4000;
export const NEW_STATS = { score: 0, hits: 0, shots: 0, bestStreak: 0 };

export const isRoundActive = (round, mode, now) =>
  Boolean(round) && now < round.startsAt + TEAM_MODES[mode].roundMs;
