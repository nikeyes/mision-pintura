import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, inMemoryPersistence, initializeAuth, signInAnonymously } from 'firebase/auth';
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
  const { user } = await signInAnonymously(auth);
  return { app, database, uid: user.uid };
}

export async function createRoom(connection, name, mode) {
  const code = randomCode();
  if (await exists(connection, code)) return createRoom(connection, name, mode);
  const room = await enterRoom(connection, code, name);
  await set(ref(connection.database, `rooms/${code}/mode`), mode);
  return room;
}

export async function joinRoom(connection, code, name) {
  if (!(await exists(connection, `${code}/players`))) throw new RoomError('No existe ninguna sala con ese código.');
  return enterRoom(connection, code, name);
}

const randomCode = () =>
  Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('');

const exists = async ({ database }, path) => (await get(ref(database, `rooms/${path}`))).exists();

async function enterRoom({ database, uid }, code, name) {
  const at = (path) => ref(database, `rooms/${code}/${path}`);
  const stops = [];
  let player = { uid, name, ready: false, round: 0, ...NEW_STATS };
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
        const { players = {}, round = null, mode } = snapshot.val() ?? {};
        if (!mode) return; // The creator is still setting up the room.
        listener({ players: Object.entries(players).map(([key, value]) => ({ ...value, slot: key })), round, mode });
      }));
    },
    update(changes) {
      player = { ...player, ...changes };
      set(at(`players/${slot}`), player).catch(console.error);
    },
    async startRound() {
      const { players, mode } = (await get(at(''))).val();
      const playerCount = Object.keys(players).length;
      await runTransaction(at('round'), (current) =>
        isRoundActive(current, mode, now()) ? undefined : { startsAt: Math.round(now() + COUNTDOWN_MS), playerCount });
    },
    async leave() {
      stops.forEach((stop) => stop());
      await remove(at(`players/${slot}`));
      await onDisconnect(at(`players/${slot}`)).cancel();
    },
  };
}
