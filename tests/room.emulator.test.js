import { deleteApp } from 'firebase/app';
import { get, ref, set } from 'firebase/database';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectToFirebase, createRoom, joinRoom } from '../src/firebaseRoom.js';

const config = { apiKey: 'demo', projectId: 'demo-laser', databaseURL: 'https://demo-laser-default-rtdb.firebaseio.com' };
const connections = [];

async function device() {
  const connection = await connectToFirebase(config, { emulatorHost: '127.0.0.1', name: `device-${Math.random()}` });
  connections.push(connection);
  return connection;
}

function latestState(room) {
  const seen = {};
  room.subscribe((state) => Object.assign(seen, state));
  return seen;
}

const names = (state) => state.players?.map(({ name }) => name);

afterEach(async () => {
  await Promise.all(connections.splice(0).map(({ app }) => deleteApp(app)));
});

describe('rooms', () => {
  it('shows friends who join with the code', async () => {
    const ana = await createRoom(await device(), 'Ana', 'paint');
    const state = latestState(ana);
    await joinRoom(await device(), ana.code, 'Leo');
    await vi.waitFor(() => expect(names(state)).toEqual(['Ana', 'Leo']));
  });

  it('rejects a code nobody is using', async () => {
    await expect(joinRoom(await device(), 'ZZZZ', 'Leo')).rejects.toThrow('No existe');
  });

  it('admits four players and rejects the fifth', async () => {
    const room = await createRoom(await device(), 'P1', 'paint');
    for (const name of ['P2', 'P3', 'P4']) await joinRoom(await device(), room.code, name);
    await expect(joinRoom(await device(), room.code, 'P5')).rejects.toThrow('completa');
  });

  it('shares scores with the team', async () => {
    const ana = await createRoom(await device(), 'Ana', 'paint');
    const leo = await joinRoom(await device(), ana.code, 'Leo');
    const state = latestState(ana);
    leo.update({ score: 300 });
    await vi.waitFor(() => expect(state.players.find(({ name }) => name === 'Leo').score).toBe(300));
  });

  it('tells friends which game was chosen', async () => {
    const ana = await createRoom(await device(), 'Ana', 'treasure');
    const state = latestState(await joinRoom(await device(), ana.code, 'Leo'));
    await vi.waitFor(() => expect(state.mode).toBe('treasure'));
  });

  it('shows friends the colour a player chose', async () => {
    const ana = await createRoom(await device(), 'Ana', 'paint');
    const state = latestState(await joinRoom(await device(), ana.code, 'Leo'));
    ana.update({ color: 'amber' });
    await vi.waitFor(() => expect(state.players.find(({ name }) => name === 'Ana').color).toBe('amber'));
  });

  it('starts one single round when two players press start together', async () => {
    const ana = await createRoom(await device(), 'Ana', 'paint');
    const leo = await joinRoom(await device(), ana.code, 'Leo');
    const [anaState, leoState] = [latestState(ana), latestState(leo)];
    await Promise.all([ana.startRound(), leo.startRound()]);
    await vi.waitFor(() => expect(leoState.round?.startsAt).toBe(anaState.round.startsAt));
    expect(anaState.round.playerCount).toBe(2);
  });

  it('forgets a player who leaves', async () => {
    const ana = await createRoom(await device(), 'Ana', 'paint');
    const leo = await joinRoom(await device(), ana.code, 'Leo');
    const state = latestState(ana);
    await leo.leave();
    await vi.waitFor(() => expect(names(state)).toEqual(['Ana']));
  });

  it('does not let a player change someone else’s points', async () => {
    const ana = await createRoom(await device(), 'Ana', 'paint');
    const intruder = await device();
    const anaSlot = ref(intruder.database, `rooms/${ana.code}/players/p1`);
    await expect(set(anaSlot, { ...(await get(anaSlot)).val(), score: 9999 })).rejects.toThrow(/permission/i);
  });
});
