import { createLocalRoom } from '../localRoom.js';
import { loadOnce } from '../loadOnce.js';
import { createNavigation } from '../navigation.js';
import { countPlay } from '../playCount.js';
import { PlayerError } from '../playerError.js';
import { COUNTDOWN_MS } from '../round.js';
import { clearError, element, showScreen } from '../screens.js';
import { FULL_HEALTH, FULL_SHIELD } from './match.js';
import { renderScoreboard } from './scoreboard.js';
import { DEFAULT_SETTINGS, GOALS, ROUND_TIMES, packSettings, unpackSettings } from './settings.js';
import { playKill, playTick } from './sound.js';
import { WEAPONS, packHit, unpackHit } from './weapons.js';

// The kind of round that the rooms already know for two players.
const MODE = 'duel';
const WARNING_MS = 3000;
const PRACTICE_RIVAL = 2;
// The rooms accept a limited time for each hit, so counting it in steps allows matches of more than two hours.
const HIT_STEP_MS = 10;
// Whoever loses the connection may come back.
const RIVAL_WAIT_MS = 10_000;
const firebaseConfig = import.meta.env.VITE_FIREBASE_CONFIG;
const emulatorHost = import.meta.env.VITE_FIREBASE_EMULATOR;

let fighting;
let room;
let players = [];
// Kept while reconnecting, because the database forgets players who lose their connection.
let ownPlayer;
let weapon = 'pulse';
let settings = DEFAULT_SETTINGS;
let canFindPeople = true;
// The latest match: { startsAt, hits, controls, rivalUid, rivalGoneAt }. The hits are kept by player, so nobody gets life back by disconnecting.
let currentRound;
// When the latest duel started by this phone starts.
let ownStartsAt;

export const navigation = createNavigation({
  history,
  show(screen, path) {
    if (room && !path.includes('lobby')) leaveRoom();
    if (currentRound && screen === 'lobby') giveUpRound();
    clearError();
    element('back-warning').hidden = true;
    showScreen(screen);
  },
  warn(onEnd) {
    element('back-warning').hidden = false;
    setTimeout(() => {
      element('back-warning').hidden = true;
      onEnd();
    }, WARNING_MS);
  },
});

const connect = loadOnce(async () => {
  const rooms = await import('../firebaseRoom.js');
  return { rooms, connection: await rooms.connectToFirebase(JSON.parse(firebaseConfig), { emulatorHost }) };
});

export const practise = () => enter(undefined, createLocalRoom);
export const createDuel = () => enter(connect(), ({ rooms, connection }) => rooms.createRoom(connection));
export const joinDuel = (code) => enter(connect(), ({ rooms, connection }) => rooms.joinRoom(connection, code));

/** Enters the room only once the camera works, so the rival never waits for somebody who cannot play. */
async function enter(connecting, openRoom) {
  const openCamera = async () => {
    fighting = await import('./fight.js');
    await fighting.openCamera();
  };
  const [connected] = await Promise.all([connecting, openCamera()]);
  room = await openRoom(connected);
  renderWeapons();
  currentRound = undefined;
  element('invitation').hidden = !room.code;
  element('room-code').textContent = room.code ?? '';
  if (room.code) {
    element('code-input').value = room.code;
    history.replaceState(history.state, '', `?laser&sala=${room.code}`);
  }
  navigation.open('lobby');
  room.subscribe(onRoomChange);
  getReady(room);
}

/** The model that finds people is big, so it loads while the player chooses a weapon. */
async function getReady(thisRoom) {
  canFindPeople = true;
  try {
    await fighting.loadPersonFinder();
    if (room === thisRoom) room.update({ ready: true });
  } catch (error) {
    console.error(error);
    if (room !== thisRoom) return;
    canFindPeople = false;
    showStatus();
  }
}

function leaveRound() {
  currentRound.controls?.stop();
  currentRound = { ...currentRound, controls: undefined };
}

/** Tells the rival, who wins if the match had not ended. */
function giveUpRound() {
  leaveRound();
  room.enterRound({ startsAt: 0, playerCount: players.length, mode: MODE });
}

function leaveRoom() {
  if (currentRound) leaveRound();
  currentRound = undefined;
  fighting.closeCamera();
  room.leave().catch(console.error);
  room = undefined;
}

export async function shareDuel() {
  const url = `${location.origin}/?laser&sala=${room.code}`;
  if (navigator.share) await navigator.share({ title: document.title, url }).catch(() => {});
  else {
    await navigator.clipboard.writeText(url);
    element('share').textContent = 'Copiado';
  }
}

/** Only the phone that starts the duel counts it, here and in `showResults`, so it is one for both. */
export function startRound() {
  if (!room.code) {
    countPlay('laser-practice');
    return room.startRound(MODE);
  }
  if (players.length !== 2) throw new PlayerError('Tu rival se ha ido.');
  // Not with `startRound`, because it waits for the fixed time of the other game.
  ownStartsAt = Math.round(room.now() + COUNTDOWN_MS);
  room.enterRound({ startsAt: ownStartsAt, playerCount: players.length, mode: MODE });
  countPlay('laser');
}

function onRoomChange(state) {
  if (!room) return;
  players = state.players;
  ownPlayer = players.find(({ uid }) => uid === room.uid) ?? ownPlayer;
  shareSettings();
  showStatus();
  if (state.round?.startsAt > Math.max(room.now(), currentRound?.startsAt ?? 0)) countDown(state.round);
  if (!currentRound) return;
  watchRival();
  for (const player of players) {
    if (player.round !== currentRound.startsAt) continue;
    const hits = player.hits.filter(({ target }) => !unpackSettings(target));
    currentRound.hits.set(player.uid, hits.map(({ target, at }) => ({ ...unpackHit(target), at: at * HIT_STEP_MS, shooter: numberOf(player) })));
  }
}

/** Whoever has the first place of the room chooses for both. */
const host = () => [...players].sort((a, b) => a.slot.localeCompare(b.slot))[0];
const settingsOf = ({ hits }) => hits.map(({ target }) => unpackSettings(target)).filter(Boolean).at(-1);

function shareSettings() {
  const shared = settingsOf(host());
  if (shared) settings = shared;
  else if (host().uid === room.uid) publishSettings();
  renderSettings();
}

// They travel as a hit at the very start, when nobody can shoot yet.
const publishSettings = () => room.addHit({ target: packSettings(settings), at: 0 });

function watchRival() {
  const rival = players.find(({ uid }) => uid === currentRound.rivalUid);
  if (!rival) currentRound.rivalGoneAt ??= room.now() + RIVAL_WAIT_MS;
  else currentRound.rivalGoneAt = rival.round === currentRound.startsAt ? undefined : 0;
}

const numberOf = ({ slot }) => Number(slot.slice(1));

function showStatus() {
  const everybodyIsReady = players.every(({ ready }) => ready);
  const isComplete = !room.code || players.length === 2;
  element('start').disabled = !(isComplete && everybodyIsReady);
  if (!canFindPeople) element('status').textContent = 'Este móvil no puede jugar: no consigue encontrar personas.';
  else if (!isComplete) element('status').textContent = players.length > 2 ? 'El duelo es para 2. Sobra alguien en la sala.' : 'Esperando a tu rival…';
  else if (!ownPlayer.ready) element('status').textContent = 'Preparando la mira… La primera vez puede tardar un minuto.';
  else if (!everybodyIsReady) element('status').textContent = 'Tu rival está preparando la mira…';
  else element('status').textContent = room.code ? 'Los dos estáis listos. Que nadie más se ponga en medio.' : 'Apunta a cualquier persona. No te devolverá los disparos.';
}

function countDown(round) {
  currentRound?.controls?.stop();
  const thisRound = { startsAt: round.startsAt, hits: new Map() };
  currentRound = thisRound;
  room.enterRound({ startsAt: round.startsAt, playerCount: round.playerCount, mode: MODE });
  navigation.openRound('countdown');
  let shown;
  (function tick() {
    if (currentRound !== thisRound) return;
    const secondsLeft = Math.ceil((round.startsAt - room.now()) / 1000);
    if (secondsLeft <= 0) {
      fight();
      return;
    }
    if (secondsLeft !== shown) {
      shown = secondsLeft;
      element('countdown-number').textContent = secondsLeft;
      playTick();
    }
    setTimeout(tick, 50);
  })();
}

function fight() {
  const rival = players.find(({ uid }) => uid !== room.uid);
  if (room.code && !rival) {
    navigation.backTo('lobby');
    return;
  }
  const round = currentRound;
  const { startsAt, hits } = round;
  if (rival) {
    round.rivalUid = rival.uid;
    watchRival();
  }
  const rivalNumber = rival ? numberOf(rival) : PRACTICE_RIVAL;
  navigation.changeRound('playing');
  currentRound.controls = fighting.startFight({
    me: numberOf(ownPlayer),
    rival: rivalNumber,
    settings,
    ownWeapon: () => weapon,
    elapsedMs: () => room.now() - startsAt,
    hits: () => [...hits.values()].flat(),
    isRivalGone: () => rival !== undefined && round.rivalGoneAt <= room.now(),
    onHit: ({ at, ...hit }) => room.addHit({ target: packHit({ ...hit, target: rivalNumber }), at: Math.ceil(at / HIT_STEP_MS) }),
    onOver: showResults,
  });
}

function showResults({ mine, theirs, goal, isVictory, hasRivalGone, accuracy }) {
  element('result').textContent = isVictory ? 'Victoria' : 'Derrota';
  element('result').dataset.outcome = isVictory ? 'victory' : 'defeat';
  element('result-medal').hidden = !isVictory;
  renderScoreboard(element('final-score'), { mine, theirs, goal });
  element('rival-gone').hidden = !hasRivalGone;
  if (isVictory) playKill();
  const rows = [
    ['', 'Tú', 'Rival'], ['Daño', Math.round(mine.damage), Math.round(theirs.damage)],
    ['A la cabeza', mine.criticals, theirs.criticals],
    ['Puntería', `${Math.round(accuracy * 100)} %`, ''],
  ];
  element('stats').replaceChildren(...rows.map((cells, index) => {
    const row = document.createElement('tr');
    row.append(...cells.map((text, column) => {
      const cell = document.createElement(index === 0 || column === 0 ? 'th' : 'td');
      cell.textContent = text;
      return cell;
    }));
    return row;
  }));
  navigation.changeRound('results');
  if (currentRound.startsAt === ownStartsAt && !hasRivalGone) countPlay('laser-finished');
}

const minutes = (ms) => (ms % 60_000 ? `${Math.floor(ms / 60_000)}:${(ms % 60_000) / 1000}` : `${ms / 60_000}`);

function renderSettings() {
  const isHost = host().uid === room.uid;
  const choices = { goals: ['goal', GOALS, String], times: ['roundMs', ROUND_TIMES, minutes] };
  for (const [id, [setting, values, describe]] of Object.entries(choices)) {
    element(id).replaceChildren(...values.map((value) => {
      const button = document.createElement('button');
      button.textContent = describe(value);
      button.disabled = !isHost;
      button.setAttribute('aria-pressed', value === settings[setting]);
      button.addEventListener('click', () => {
        settings = { ...settings, [setting]: value };
        publishSettings();
      });
      return button;
    }));
  }
  element('settings-owner').hidden = isHost;
}

/** One list in the lobby and another between rounds. */
function renderWeapons() {
  for (const list of document.querySelectorAll('.weapons')) {
    list.replaceChildren(...Object.entries(WEAPONS).map(([key, { name, hint, damage, shots }]) => {
      const button = document.createElement('button');
      button.className = 'weapon';
      button.setAttribute('aria-pressed', key === weapon);
      button.innerHTML = `<img src="${fighting.weaponPictures[key]}" alt=""><b>${name}</b><span>${hint}</span><small>${Math.ceil((FULL_HEALTH + FULL_SHIELD) / damage)} disparos para abatir · carga de ${shots}</small>`;
      button.addEventListener('click', () => {
        weapon = key;
        renderWeapons();
      });
      return button;
    }));
  }
}
