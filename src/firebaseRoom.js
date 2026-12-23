import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, deleteUser, inMemoryPersistence, initializeAuth, signInAnonymously } from 'firebase/auth';
import {
  connectDatabaseEmulator, get, getDatabase, onDisconnect, onValue, ref, remove, runTransaction, set,
} from 'firebase/database';
import { COUNTDOWN_MS, NEW_STATS, isRoundActive } from './round.js';

const SLOTS = ['p1', 'p2', 'p3', 'p4'];
// Without letters that are easy to confuse when read aloud or typed.
const CODE_LETTERS = 'ACDEFGHJKLMNPRTUXYZ';

/** Its message can be shown to the player as is. */
export class RoomError extends Error {
  isForPlayers = true;
}

export async function connectToFirebase(config, { emulatorHost, name } = {}) {
  const app = initializeApp(config, name);
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  const database = getDatabase(app);
  if (emulatorHost) {
    connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
    connectDatabaseEmulator(database, emulatorHost, 9000);
  }
  return { app, auth, database };
}

export async function createRoom(connection, name, mode) {
  await signInAnonymously(connection.auth);
  const code = randomCode();
  if (await exists(connection, code)) return createRoom(connection, name, mode);
  return enterRoom(connection, code, name, mode);
}

export async function joinRoom(connection, code, name) {
  await signInAnonymously(connection.auth);
  const { players } = (await get(ref(connection.database, `rooms/${code}`))).val() ?? {};
  if (!players) throw new RoomError('No existe ninguna sala con ese código.');
  return enterRoom(connection, code, name, Object.values(players)[0].mode);
}

const randomCode = () =>
  Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('');

const exists = async ({ database }, code) => (await get(ref(database, `rooms/${code}`))).exists();

// Every player carries the round, so it survives when the one who started it leaves.
const latestRound = (players) =>
  players.map(({ round, playerCount }) => ({ startsAt: round, playerCount })).sort((a, b) => b.startsAt - a.startsAt)[0];

/** The room is only its players, so nothing stays in the database when the last one leaves or disconnects. */
async function enterRoom({ auth, database }, code, name, mode) {
  const user = auth.currentUser;
  const { uid } = user;
  const at = (path) => ref(database, `rooms/${code}/${path}`);
  const stops = [];
  let player = { uid, name, mode, ready: false, round: 0, playerCount: 1, ...NEW_STATS };
  let slot;
  let clockOffset = 0;
  const now = () => Date.now() + clockOffset;

  async function takeSlot() {
    const players = (await get(at('players'))).val() ?? {};
    const isAvailable = (candidate) => !players[candidate] || players[candidate].uid === uid;
    const mineFirst = (a, b) => Number(players[b]?.uid === uid) - Number(players[a]?.uid === uid);
    for (const candidate of SLOTS.filter(isAvailable).sort(mineFirst)) {
      if (await claim(candidate)) {
        slot = candidate;
        await onDisconnect(at(`players/${slot}`)).remove();
        return;
      }
    }
    throw new RoomError('La sala está completa.');
  }

  async function claim(candidate) {
    try {
      const { committed } = await runTransaction(at(`players/${candidate}`), (current) =>
        !current || current.uid === uid ? player : undefined);
      return committed;
    } catch (error) {
      // Somebody else took the slot first and the database rules protect it.
      if (/permission/i.test(error.message)) return false;
      throw error;
    }
  }

  function update(changes) {
    player = { ...player, ...changes };
    set(at(`players/${slot}`), player).catch(console.error);
  }

  stops.push(onValue(ref(database, '.info/serverTimeOffset'), (offset) => { clockOffset = offset.val(); }));
  await takeSlot();

  // The database forgets players who lose their connection, so come back with the points kept here.
  let wasDisconnected = false;
  stops.push(onValue(ref(database, '.info/connected'), (connected) => {
    if (connected.val() && wasDisconnected) takeSlot().catch(console.error);
    wasDisconnected = !connected.val();
  }));

  return {
    uid,
    code,
    now,
    subscribe(listener) {
      stops.push(onValue(at(''), (snapshot) => {
        const players = Object.entries(snapshot.val()?.players ?? {}).map(([key, value]) => ({ ...value, slot: key }));
        if (players.length > 0) listener({ players, round: latestRound(players), mode });
      }));
    },
    update,
    async startRound() {
      const players = Object.values((await get(at('players'))).val());
      if (isRoundActive(latestRound(players), mode, now())) return;
      update({ ...NEW_STATS, round: Math.round(now() + COUNTDOWN_MS), playerCount: players.length });
    },
    async leave() {
      stops.forEach((stop) => stop());
      await remove(at(`players/${slot}`));
      await onDisconnect(at(`players/${slot}`)).cancel();
      await deleteUser(user).catch(console.error);
    },
  };
}
