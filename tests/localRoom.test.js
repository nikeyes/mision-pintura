import { expect, test } from 'vitest';
import { createLocalRoom } from '../src/localRoom.js';

test('a new round starts without the hits of the previous one', () => {
  const room = createLocalRoom();
  let state;
  room.subscribe((newState) => { state = newState; });
  room.enterRound({ startsAt: 1, playerCount: 1 });
  room.addHit({ target: 1000, at: 1200 });
  expect(state.players[0]).toMatchObject({ round: 1, hits: [{ target: 1000, at: 1200 }] });
  room.enterRound({ startsAt: 2, playerCount: 1 });
  room.addHit({ target: 2000, at: 900 });
  expect(state.players[0]).toMatchObject({ round: 2, hits: [{ target: 2000, at: 900 }] });
});

test('tells who starts a round which one it is', async () => {
  const room = createLocalRoom();
  let state;
  room.subscribe((newState) => { state = newState; });
  const startsAt = await room.startRound('monsters');
  expect(startsAt).toBe(state.round.startsAt);
});
