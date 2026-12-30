import { deleteApp } from 'firebase/app';
import { get, goOffline, ref, set } from 'firebase/database';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectToFirebase, createRoom, joinRoom } from '../src/firebaseRoom.js';
import { MONSTER_TYPES, isBoss } from '../src/monsters.js';
import { WEAPONS } from '../src/weapons.js';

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

const slots = (state) => state.players?.map(({ slot }) => slot);

afterEach(async () => {
  await Promise.all(connections.splice(0).map(({ app }) => deleteApp(app)));
});

describe('rooms', () => {
  it('shows friends who join with the code', async () => {
    const ana = await createRoom(await device());
    const state = latestState(ana);
    await joinRoom(await device(), ana.code);
    await vi.waitFor(() => expect(slots(state)).toEqual(['p1', 'p2']));
  });

  it('rejects a code nobody is using', async () => {
    await expect(joinRoom(await device(), 'ZZZZZZ')).rejects.toThrow('No existe');
  });

  it('gives up when every code it tries is taken', async () => {
    const [ana, leo] = [await device(), await device()];
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      expect((await createRoom(ana)).code).toBe('AAAAAA');
      await expect(createRoom(leo)).rejects.toThrow('No se ha podido crear la sala');
    } finally {
      random.mockRestore();
    }
  });

  it('admits four players and rejects the fifth', async () => {
    const room = await createRoom(await device());
    for (let friends = 0; friends < 3; friends += 1) await joinRoom(await device(), room.code);
    await expect(joinRoom(await device(), room.code)).rejects.toThrow('completa');
  });

  it('shares hits with the team', async () => {
    const ana = await createRoom(await device());
    const leo = await joinRoom(await device(), ana.code);
    const state = latestState(ana);
    const hits = [{ target: 1000, at: 1200, color: 'amber' }, { target: 2, at: 179_300, color: undefined }];
    hits.forEach(leo.addHit);
    await vi.waitFor(() => expect(state.players.find(({ slot }) => slot === 'p2').hits).toEqual(hits));
  });

  it('forgets the hits of the previous round', async () => {
    const ana = await createRoom(await device());
    const state = latestState(ana);
    ana.addHit({ target: 1000, at: 1200 });
    await vi.waitFor(() => expect(state.players[0].hits).toHaveLength(1));
    ana.enterRound({ startsAt: 1, playerCount: 1, mode: 'monsters' });
    await vi.waitFor(() => expect(state.players[0].hits).toEqual([]));
  });

  it('shows friends the colour a player chose', async () => {
    const ana = await createRoom(await device());
    const state = latestState(await joinRoom(await device(), ana.code));
    ana.update({ color: 'amber' });
    await vi.waitFor(() => expect(state.players.find(({ slot }) => slot === 'p1').color).toBe('amber'));
  });

  it('starts one single round when two players press start together', async () => {
    const ana = await createRoom(await device());
    const leo = await joinRoom(await device(), ana.code);
    const [anaState, leoState] = [latestState(ana), latestState(leo)];
    await Promise.all([ana.startRound('duel'), leo.startRound('duel')]);
    await vi.waitFor(() => expect(leoState.round?.startsAt).toBe(anaState.round.startsAt));
    expect(anaState.round).toMatchObject({ playerCount: 2, mode: 'duel' });
  });

  it('tells only the player who starts a round which one it is', async () => {
    const ana = await createRoom(await device());
    const leo = await joinRoom(await device(), ana.code);
    const state = latestState(leo);
    const startsAt = await ana.startRound('monsters');
    await vi.waitFor(() => expect(state.round?.startsAt).toBe(startsAt));
    expect(await leo.startRound('monsters')).toBeUndefined();
  });

  it.each(Object.keys(MONSTER_TYPES).filter((type) => isBoss({ type })))('brings the same boss to everybody: %s', async (boss) => {
    const ana = await createRoom(await device());
    const state = latestState(await joinRoom(await device(), ana.code));
    await ana.startRound('monsters', boss);
    await vi.waitFor(() => expect(state.round).toMatchObject({ mode: 'monsters', boss }));
  });

  it('tells friends who is ready for a duel', async () => {
    const ana = await createRoom(await device());
    const state = latestState(await joinRoom(await device(), ana.code));
    ana.update({ ready: true });
    await vi.waitFor(() => expect(state.players.map(({ ready }) => ready)).toEqual([true, undefined]));
  });

  it.each(Object.keys(WEAPONS))('tells friends that a player carries the %s blaster', async (weapon) => {
    const ana = await createRoom(await device());
    const state = latestState(await joinRoom(await device(), ana.code));
    ana.enterRound({ startsAt: 1, playerCount: 2, mode: 'monsters', weapon });
    await vi.waitFor(() => expect(state.players[0]).toMatchObject({ mode: 'monsters', weapon }));
  });

  it('forgets a player who leaves', async () => {
    const ana = await createRoom(await device());
    const leo = await joinRoom(await device(), ana.code);
    const state = latestState(ana);
    await leo.leave();
    await vi.waitFor(() => expect(slots(state)).toEqual(['p1']));
  });

  it('leaves nothing stored when everybody leaves', async () => {
    const [anaDevice, leoDevice, observer] = [await device(), await device(), await device()];
    const ana = await createRoom(anaDevice);
    const leo = await joinRoom(leoDevice, ana.code);
    await leo.startRound('monsters');
    await Promise.all([ana.leave(), leo.leave()]);
    await createRoom(observer);
    expect((await get(ref(observer.database, `rooms/${ana.code}`))).exists()).toBe(false);
    expect(anaDevice.auth.currentUser).toBeNull();
  });

  it('leaves no room behind when the phone just disconnects', async () => {
    const [anaDevice, observer] = [await device(), await device()];
    const ana = await createRoom(anaDevice);
    await ana.startRound('monsters');
    goOffline(anaDevice.database);
    await createRoom(observer);
    await vi.waitFor(async () =>
      expect((await get(ref(observer.database, `rooms/${ana.code}`))).exists()).toBe(false));
  });

  it('lets a player who left play again', async () => {
    const anaDevice = await device();
    await (await createRoom(anaDevice)).leave();
    const state = latestState(await createRoom(anaDevice));
    await vi.waitFor(() => expect(slots(state)).toEqual(['p1']));
  });

  it.each(['x'.repeat(1000), 7, true])('does not store hits that are not a list', async (hits) => {
    const connection = await device();
    const ana = await createRoom(connection);
    const slot = ref(connection.database, `rooms/${ana.code}/players/p1`);
    await expect(set(slot, { ...(await get(slot)).val(), hits })).rejects.toThrow(/permission/i);
  });

  it('does not open rooms with short codes', async () => {
    const connection = await device();
    const { uid } = await createRoom(connection);
    const slot = ref(connection.database, 'rooms/AAAA/players/p1');
    await expect(set(slot, { uid, round: 0, playerCount: 1 })).rejects.toThrow(/permission/i);
  });

  it('does not let a player change someone else’s hits', async () => {
    const ana = await createRoom(await device());
    const intruder = await device();
    await createRoom(intruder);
    const anaSlot = ref(intruder.database, `rooms/${ana.code}/players/p1`);
    await expect(set(anaSlot, { ...(await get(anaSlot)).val(), hits: { t1200: 1000 } })).rejects.toThrow(/permission/i);
  });
});
