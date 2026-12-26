import { Box3 } from 'three';
import { expect, test } from 'vitest';
import { MonsterModel } from '../src/monsterModel.js';
import { MONSTER_TYPES } from '../src/monsters.js';

test.each(Object.keys(MONSTER_TYPES))('the %s monster has a body as big as the place where it can be hit', (type) => {
  const model = new MonsterModel(type);
  model.move(0, { puff: 0, isFleeing: false });
  const { min, max } = new Box3().setFromObject(model.node);
  expect(max.x - min.x).toBeGreaterThan(1.8);
  expect(max.x - min.x).toBeLessThan(2.6);
});
