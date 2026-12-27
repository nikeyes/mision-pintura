/** The points that win a match, and how long a round may last. New ones go at the end, because their order travels through the room. */
export const GOALS = [3, 5, 7];
export const ROUND_TIMES = [60_000, 90_000, 180_000, 300_000];
export const DEFAULT_SETTINGS = { goal: 5, roundMs: 90_000 };

// Hits are always smaller, so the settings can travel among them.
const FIRST_NUMBER = 1000;

export const packSettings = ({ goal, roundMs }) => FIRST_NUMBER + 10 * GOALS.indexOf(goal) + ROUND_TIMES.indexOf(roundMs);

/** Undefined when the number is a hit. */
export function unpackSettings(number) {
  if (number < FIRST_NUMBER) return undefined;
  return { goal: GOALS[Math.floor((number - FIRST_NUMBER) / 10)], roundMs: ROUND_TIMES[number % 10] };
}
