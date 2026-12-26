import { createLocalRoom } from './localRoom.js';
import { loadOnce } from './loadOnce.js';
import { monsterAt, monsterLook } from './monsters.js';
import { startMotionSensor } from './motionSensor.js';
import { PAINT_COLORS, colorOf, nextColor, paintOf } from './paintColors.js';
import { saveRecord } from './record.js';
import { isRoundActive } from './round.js';
import { element, showScreen } from './screens.js';
import { playPop } from './sound.js';
import { buildTower } from './tower.js';

const firebaseConfig = import.meta.env.VITE_FIREBASE_CONFIG;
const emulatorHost = import.meta.env.VITE_FIREBASE_EMULATOR;
export const roomsAvailable = Boolean(firebaseConfig);

let play;
let room;
let state;
// The latest round: { startsAt, playerCount, hits, controls }.
let currentRound;

export const playAlone = () => enter(null, createLocalRoom);

export const createTeamRoom = () => enter(connect(), ({ rooms, connection }) => rooms.createRoom(connection));

export const joinTeamRoom = (code) => enter(connect(), ({ rooms, connection }) => rooms.joinRoom(connection, code));

const connect = loadOnce(async () => {
  const rooms = await import('./firebaseRoom.js');
  const connection = await rooms.connectToFirebase(JSON.parse(firebaseConfig), { emulatorHost });
  return { rooms, connection };
});

async function loadPlay() {
  play = await import('./play.js');
  await play.openCamera();
}

/** Enters the room only once the camera and the sensor work, so friends never wait for a player who cannot play. */
async function enter(connecting, openRoom) {
  const [connected] = await Promise.all([connecting, startMotionSensor(), loadPlay()]);
  room = await openRoom(connected);
  currentRound = undefined;
  element('invitation').hidden = !room.code;
  element('room-code').textContent = room.code ?? '';
  showScreen('lobby');
  room.subscribe(onRoomChange);
}

const chooseColor = (color) => room.update({ color });

export const startMission = () => room.startRound();

export async function backToMenu() {
  currentRound?.controls?.stop();
  play?.closeCamera();
  currentRound = undefined;
  const leaving = room;
  room = undefined;
  showScreen('menu');
  await leaving?.leave();
}

export async function shareRoom() {
  const url = `${location.origin}/?sala=${room.code}`;
  if (navigator.share) await navigator.share({ title: document.title, url }).catch(() => {});
  else {
    await navigator.clipboard.writeText(url);
    element('share').textContent = 'Enlace copiado';
  }
}

function onRoomChange(newState) {
  if (!room) return;
  state = newState;
  renderPlayers();
  const { round } = state;
  if (isRoundActive(round, room.now()) && round.startsAt > (currentRound?.startsAt ?? 0)) countDown(round);
  if (!currentRound) return;
  if (ownPlayer()) currentRound.controls?.setColor(paintOf(ownPlayer()));
  rememberHits();
}

const ownPlayer = () => state.players.find(({ uid }) => uid === room.uid);

function renderPlayers() {
  element('lobby-players').replaceChildren(...state.players.map((player) => {
    const dot = document.createElement('li');
    dot.style.setProperty('--paint', paintOf(player));
    dot.textContent = player.uid === room.uid ? 'Tú' : 'Amigo';
    return dot;
  }));
  const player = ownPlayer();
  if (!player) return; // Reconnecting: the database has not brought this player back yet.
  for (const button of element('colors').children) {
    button.setAttribute('aria-pressed', button.dataset.color === colorOf(player));
  }
}

// Players who disconnect are remembered, so the monster never gets its life back.
function rememberHits() {
  for (const { uid, round, hits } of state.players) {
    if (round === currentRound.startsAt) currentRound.hits.set(uid, hits);
  }
}

const teamHits = () => [...currentRound.hits.values()].reduce((total, hits) => total + hits, 0);

function countDown({ startsAt, playerCount }) {
  const thisRound = { startsAt, playerCount, hits: new Map() };
  currentRound = thisRound;
  room.update({ hits: 0, round: startsAt, playerCount });
  showScreen('countdown');
  let shown;
  (function tick() {
    if (currentRound !== thisRound) return;
    const secondsLeft = Math.ceil((startsAt - room.now()) / 1000);
    if (secondsLeft <= 0) {
      playMission();
      return;
    }
    if (secondsLeft !== shown) {
      shown = secondsLeft;
      element('countdown-number').textContent = secondsLeft;
      playPop();
    }
    setTimeout(tick, 50);
  })();
}

function playMission() {
  const { startsAt, playerCount } = currentRound;
  const elapsedMs = () => room.now() - startsAt;
  showScreen('playing');
  currentRound.controls = play.playRound({
    seed: startsAt,
    playerCount,
    color: paintOf(ownPlayer()),
    elapsedMs,
    teamHits,
    onHit: () => room.update({ hits: (currentRound.hits.get(room.uid) ?? 0) + 1 }),
    onTankTouched() {
      playPop();
      chooseColor(nextColor(colorOf(ownPlayer())));
    },
    onOver() {
      const { defeated } = monsterAt({ seed: startsAt, playerCount, teamHits: teamHits(), elapsedMs: elapsedMs() });
      const previousRecord = saveRecord(defeated);
      element('result').textContent = defeated > previousRecord ? '¡Nuevo récord!' : 'Monstruos vencidos';
      const colors = Array.from({ length: defeated }, (_, number) => monsterLook(startsAt, number).color);
      buildTower(element('tower'), { colors, previousRecord });
      showScreen('results');
    },
  });
}

export function createColorPicker() {
  element('colors').replaceChildren(...Object.entries(PAINT_COLORS).map(([color, { name, hex }]) => {
    const button = document.createElement('button');
    button.dataset.color = color;
    button.ariaLabel = name;
    button.style.setProperty('--paint', hex);
    button.addEventListener('click', () => chooseColor(color));
    return button;
  }));
}
