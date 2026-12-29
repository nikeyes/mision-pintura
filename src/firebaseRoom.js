import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, deleteUser, inMemoryPersistence, initializeAuth, signInAnonymously } from 'firebase/auth';
import {
  connectDatabaseEmulator, forceWebSockets, get, getDatabase, onDisconnect, onValue, ref, remove, runTransaction, set,
} from 'firebase/database';
import { PAINT_COLORS } from './paintColors.js';
import { PlayerError } from './playerError.js';
import { COUNTDOWN_MS, isRoundActive } from './round.js';

const SLOTS = ['p1', 'p2', 'p3', 'p4'];
// Without letters that are easy to confuse when read aloud or typed.
const CODE_LETTERS = 'ACDEFGHJKLMNPRTUXYZ';
// Long enough that nobody finds a room by trying codes.
const CODE_LENGTH = 6;
const CREATE_ATTEMPTS = 5;

// Isolated pages block the other way to connect, which Firebase would try after losing the connection.
forceWebSockets();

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

export async function createRoom(connection) {
  await signInAnonymously(connection.auth);
  for (let attempt = 0; attempt < CREATE_ATTEMPTS; attempt += 1) {
    const code = randomCode();
    if (!(await exists(connection, code))) return enterRoom(connection, code);
  }
  throw new PlayerError('No se ha podido crear la sala. Prueba otra vez.');
}

export async function joinRoom(connection, code) {
  await signInAnonymously(connection.auth);
  if (!(await exists(connection, code))) throw new PlayerError('No existe ninguna sala con ese código.');
  return enterRoom(connection, code);
}

const randomCode = () =>
  Array.from({ length: CODE_LENGTH }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('');

const exists = async ({ database }, code) => (await get(ref(database, `rooms/${code}`))).exists();

// Every player carries the round, so it survives when the one who started it leaves.
const latestRound = (players) =>
  players.map(({ round, playerCount, mode = 'monsters', boss = 'boss' }) => ({ startsAt: round, playerCount, mode, boss })).sort((a, b) => b.startsAt - a.startsAt)[0];

// Added to the target, so that a hit is still one number. Without a colour, nothing is added.
const COLOR_STEP = 10_000;
const COLORS = [undefined, ...Object.keys(PAINT_COLORS)];

/** The database keeps every hit as `t<milliseconds>: <target and colour>`, and nothing at all when there are none. */
const listHits = ({ hits = {} }) => Object.entries(hits).map(([key, hit]) => (
  { target: hit % COLOR_STEP, color: COLORS[Math.floor(hit / COLOR_STEP)], at: Number(key.slice(1)) }));

/** The room is only its players, so nothing stays in the database when the last one leaves or disconnects. */
async function enterRoom({ auth, database }, code) {
  const user = auth.currentUser;
  const { uid } = user;
  const at = (path) => ref(database, `rooms/${code}/${path}`);
  const stops = [];
  let player = { uid, round: 0, mode: 'monsters', playerCount: 1, hits: {} };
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
    throw new PlayerError('La sala está completa.');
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

  /** The blaster is shared here, so that it stays the same during the whole round. */
  const enterRound = ({ startsAt, playerCount, mode, boss = 'boss', weapon = 'classic' }) =>
    update({ round: startsAt, playerCount, mode, boss, weapon, hits: {} });

  function addHit({ target, color, at: time }) {
    const key = `t${time}`;
    const hit = target + COLOR_STEP * COLORS.indexOf(color);
    player = { ...player, hits: { ...player.hits, [key]: hit } };
    set(at(`players/${slot}/hits/${key}`), hit).catch(console.error);
  }

  stops.push(onValue(ref(database, '.info/serverTimeOffset'), (offset) => { clockOffset = offset.val(); }));
  await takeSlot();

  // The database forgets players who lose their connection, so come back with the hits kept here.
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
        const players = Object.entries(snapshot.val()?.players ?? {}).map(([key, value]) => ({ ...value, hits: listHits(value), slot: key }));
        if (players.length > 0) listener({ players, round: latestRound(players) });
      }));
    },
    update,
    enterRound,
    addHit,
    /** Gives back when it starts, or nothing when a friend has already started one. */
    async startRound(mode, boss) {
      const players = Object.values((await get(at('players'))).val());
      if (isRoundActive(latestRound(players), now())) return;
      const startsAt = Math.round(now() + COUNTDOWN_MS);
      enterRound({ startsAt, playerCount: players.length, mode, boss });
      return startsAt;
    },
    async leave() {
      stops.forEach((stop) => stop());
      await remove(at(`players/${slot}`));
      await onDisconnect(at(`players/${slot}`)).cancel();
      await deleteUser(user).catch(console.error);
    },
  };
}
