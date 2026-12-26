import { expect, test } from 'vitest';
import { createLocalRoom } from '../src/localRoom.js';

test('a new round starts without the hits of the previous one', () => {
  const room = createLocalRoom();
  let state;
  room.subscribe((newState) => { state = newState; });
  room.enterRound({ startsAt: 1, playerCount: 1 });
  room.addHit({ monster: 1000, at: 1200 });
  expect(state.players[0]).toMatchObject({ round: 1, hits: [{ monster: 1000, at: 1200 }] });
  room.enterRound({ startsAt: 2, playerCount: 1 });
  room.addHit({ monster: 2000, at: 900 });
  expect(state.players[0]).toMatchObject({ round: 2, hits: [{ monster: 2000, at: 900 }] });
});
