import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const DAY_MS = 86_400_000;
const { rules } = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8'));

// The rules cannot format a date, so they work it out from `now` with sums. They are also valid JavaScript,
// except that their `replace` changes every match.
const evaluate = new Function('$day', 'now', `return ${rules.counts.$day['.validate']}`);
const isToday = (day, now) => evaluate({ replace: (from, to) => day.replaceAll(from, to) }, now);
const dayOf = (time) => new Date(time).toISOString().slice(0, 10);

it('knows which day it is until the end of the century', () => {
  const wrong = [];
  for (let start = Date.UTC(2026, 0, 1); start < Date.UTC(2100, 0, 1); start += DAY_MS) {
    const isRight = [start, start + DAY_MS - 1].every((now) =>
      isToday(dayOf(start), now) && !isToday(dayOf(start - DAY_MS), now) && !isToday(dayOf(start + DAY_MS), now));
    if (!isRight) wrong.push(dayOf(start));
  }
  expect(wrong).toEqual([]);
});
