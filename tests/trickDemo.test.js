import { describe, expect, test } from 'vitest';
import { MONSTER_TYPES } from '../src/monsters.js';
import { RARE_LOOKS, SPECIES, speciesOf } from '../src/species.js';
import { createTrickDemo } from '../src/trickDemo.js';
import { TRICKS } from '../src/tricks.js';

const FRAME_MS = 50;
const LONGEST_MS = 25_000;

/** All that is seen until the demo ends by itself. */
function watchDemo(species) {
  const demo = createTrickDemo(species);
  const frames = [];
  for (let ms = 0; ms < LONGEST_MS; ms += FRAME_MS) {
    frames.push(demo.at(ms));
    if (frames.at(-1).isOver) break;
  }
  const seen = frames.flatMap(({ monsters }) => monsters);
  return { frames, seen, own: seen.filter((monster) => speciesOf(monster) === species), last: frames.at(-1) };
}

test('tells the trick of every species, and only a rumour of those that are not known yet', () => {
  expect(Object.keys(TRICKS).sort()).toEqual(Object.keys(SPECIES).sort());
  for (const [species, { rule, rumour }] of Object.entries(TRICKS)) {
    expect(rule, species).toMatch(/^[¡¿A-ZÁÉÍÓÚ].*[.!]$/);
    expect(rumour, species).toMatch(/…$/);
    expect(rumour.toLowerCase(), species).not.toContain(SPECIES[species].name.toLowerCase());
  }
});

test.each(Object.keys(SPECIES))('the demo of %s shows it from the start, and ends when it is defeated', (species) => {
  const { frames, own, last } = watchDemo(species);
  expect(frames[0].monsters.some((monster) => speciesOf(monster) === species)).toBe(true);
  expect(own.every(({ edition }) => !edition)).toBe(true);
  expect(last.isOver).toBe(true);
  expect(last.defeated.some((monster) => speciesOf(monster) === species)).toBe(true);
});

describe('each demo shows its trick', () => {
  const having = (trait) => Object.keys(RARE_LOOKS).filter((look) => RARE_LOOKS[look].traits?.[trait]);

  test.each(having('closes'))('%s closes, and paint does nothing meanwhile', (look) => {
    const { frames, own } = watchDemo(look);
    expect(own.some(({ isClosed }) => isClosed)).toBe(true);
    expect(frames.some(({ shot }) => shot && !shot.isHit)).toBe(true);
  });
  test.each(having('hides'))('%s hides', (look) => expect(watchDemo(look).own.some(({ isHidden }) => isHidden)).toBe(true));
  test.each(having('attackEveryMs').concat('fat', 'boss', 'octopus', 'giantUnicorn'))('%s attacks', (species) => expect(watchDemo(species).own.some(({ spits }) => spits > 0)).toBe(true));
  test.each([['kangaroo', 'joey'], ['peas', 'pea'], ['avocado', 'stone']])('%s has something inside', (look, part) => {
    expect(watchDemo(look).own.some((monster) => monster.part === part)).toBe(true);
  });
  test.each(['fast', 'scared', 'wizard', 'giantUnicorn', 'invisible'])('%s runs away', (species) => expect(watchDemo(species).own.some(({ isFleeing }) => isFleeing)).toBe(true));
  test.each(['phoenix', 'twins'])('%s goes down before it is defeated', (look) => expect(watchDemo(look).own.some(({ isDown }) => isDown)).toBe(true));

  test('the puffer swells, the waiter loses its tray and the clock rings', () => {
    expect(watchDemo('puffer').own.some(({ isClosed }) => isClosed)).toBe(true);
    expect(watchDemo('waiter').last.defeated[0].bonus).toBe(5);
    expect(watchDemo('alarmClock').own.some(({ ringsInMs }) => ringsInMs <= 0)).toBe(true);
    expect(watchDemo('cloud').own.some(({ life }, index, all) => life > all[index - 1]?.life)).toBe(true);
  });

  /** The other monster that comes with it, from the first moment that it is still. */
  const neighbour = (species) => watchDemo(species).seen.filter((monster) => speciesOf(monster) === 'small' && monster.canBeHit);
  const distances = (species) => watchDemo(species).frames.map(({ monsters }) => {
    const [one, other] = [monsters.find((monster) => speciesOf(monster) === species), monsters.find((monster) => speciesOf(monster) === 'small' && monster.canBeHit)];
    return one && other && Math.abs(one.yaw - other.yaw);
  }).filter(Boolean);

  test('the detective makes its neighbour bigger', () => {
    const sizes = neighbour('detective').map(({ radius }) => radius);
    expect(Math.max(...sizes)).toBeGreaterThan(sizes[0] * 1.2);
  });
  test('the magnet pulls its neighbour, and the sock pushes it away', () => {
    const [pulled, pushed] = [distances('magnet'), distances('sock')];
    expect(Math.min(...pulled)).toBeLessThan(pulled[0] * 0.6);
    expect(Math.max(...pushed)).toBeGreaterThan(pushed[0] * 1.15);
  });

  test('the bosses do what makes them different', () => {
    const states = { queen: 'dizzyMs', glutton: 'isMouthOpen', triplets: 'isDown', sleeper: 'openMs', hatter: 'isOut', sheep: 'openMs', worm: 'isShielded', twoFaces: 'isLinked' };
    for (const [boss, state] of Object.entries(states)) expect(watchDemo(boss).own.some((monster) => monster[state]), boss).toBe(true);
    expect(watchDemo('ballKing').seen.some(({ isGoingBack }) => isGoingBack)).toBe(true);
    expect(watchDemo('matryoshka').own.some(({ stage }) => stage === 3)).toBe(true);
    expect(watchDemo('egg').own.some(({ baby }) => baby)).toBe(true);
    expect(Object.keys(MONSTER_TYPES).filter((type) => MONSTER_TYPES[type].isBoss).length).toBe(17);
  });
});
