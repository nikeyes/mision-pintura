import { Box3 } from 'three';
import { expect, test } from 'vitest';
import { MonsterModel } from '../src/monsterModel.js';
import { MONSTER_TYPES } from '../src/monsters.js';
import { RARE_LOOKS } from '../src/species.js';

// A candle is tall and thin.
test.each(Object.keys(MONSTER_TYPES).filter((type) => type !== 'candle'))('the %s monster has a body as big as the place where it can be hit', (type) => {
  const model = new MonsterModel({ type, color: '#fff' });
  model.move(0, { puff: 0, isFleeing: false });
  const { min, max } = new Box3().setFromObject(model.node, true);
  expect(max.x - min.x).toBeGreaterThan(1.8);
  expect(max.x - min.x).toBeLessThan(2.6);
});

test.each(Object.keys(RARE_LOOKS))('the %s look does not make a monster wider than where it can be hit', (look) => {
  const model = new MonsterModel({ type: 'small', look, color: '#fff' });
  model.move(0, { puff: 0, isFleeing: false });
  const { min, max } = new Box3().setFromObject(model.node, true);
  expect(max.x - min.x).toBeLessThan(2.6);
});

test.each(['giant', 'shiny'])('a %s monster is as wide as any other, because its place is what grows', (edition) => {
  const model = new MonsterModel({ type: 'small', look: 'dragon', edition, color: '#fff' });
  model.move(0, { puff: 0, isFleeing: false });
  const { min, max } = new Box3().setFromObject(model.node, true);
  expect(max.x - min.x).toBeLessThan(2.6);
});
