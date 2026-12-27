import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { createPicker, playShot } from '../src/sound.js';

it('stays silent while the sounds are not loaded', () => {
  expect(playShot).not.toThrow();
});

it('never picks the same recording twice in a row', () => {
  const pick = createPicker(['a', 'b', 'c']);
  const picked = Array.from({ length: 200 }, pick);
  expect(picked.filter((one, index) => one === picked[index - 1])).toEqual([]);
  expect(new Set(picked)).toEqual(new Set(['a', 'b', 'c']));
});

it('repeats a recording that has no alternatives', () => {
  const pick = createPicker(['only']);
  expect([pick(), pick()]).toEqual(['only', 'only']);
});

it('credits every recording', () => {
  const credits = readFileSync('src/sounds/CREDITS.md', 'utf8');
  const recordings = readdirSync('src/sounds').filter((file) => file.endsWith('.mp3'));
  expect(recordings.filter((file) => !credits.includes(`\`${file}\``))).toEqual([]);
});
