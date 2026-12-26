import { winnerOf } from './duel.js';
import { createLocalRoom } from './localRoom.js';
import { loadOnce } from './loadOnce.js';
import { startMotionSensor } from './motionSensor.js';
import { PAINT_COLORS, colorOf, nextColor, paintOf } from './paintColors.js';
import { saveRecord } from './record.js';
import { isRoundActive } from './round.js';
import { element, showGame, showScreen } from './screens.js';
import { playPop, playVictory } from './sound.js';
import { buildTower } from './tower.js';
import { canStartWorkshopGame, finishMission, nextChallenge, ownWeapon, renderWorkshop } from './workshop.js';
import { WEAPONS } from './weapons.js';

const firebaseConfig = import.meta.env.VITE_FIREBASE_CONFIG;
const emulatorHost = import.meta.env.VITE_FIREBASE_EMULATOR;
export const roomsAvailable = Boolean(firebaseConfig);

let play;
let playDuel;
let room;
let state;
// Kept while reconnecting, because the database forgets players who lose their connection.
let ownPlayer;
// The latest round: { mode, startsAt, playerCount, hits, controls }. The hits are `{ shooter, target, at }`, by player.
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
  element('room-label').hidden = !room.code;
  if (room.code) rememberCode(room.code);
  element('duel').hidden = !room.code;
  element('workshop-game').hidden = !canStartWorkshopGame;
  element('change-game').hidden = !room.code;
  element('start-mission').textContent = room.code ? 'Contra monstruos' : '¡Empezar!';
  showScreen('lobby');
  room.subscribe(onRoomChange);
}

/** Leaves the code ready to join again after leaving or reloading. */
function rememberCode(code) {
  element('room-label').textContent = `Sala ${code}`;
  element('code-input').value = code;
  history.replaceState(null, '', addressOf(code));
}

/** Keeps the rest of the address, so that friends get the same games. */
function addressOf(code) {
  const address = new URL(location.href);
  address.searchParams.set('sala', code);
  return address.href;
}

const chooseColor = (color) => room.update({ color });

export const startMission = () => room.startRound('monsters');

export const startDuel = () => room.startRound('duel');

export const startWorkshopGame = () => room.startRound('workshop');

export const changeGame = () => showScreen('lobby');

export function visitWorkshop() {
  renderWorkshop();
  showScreen('workshop');
}

export const leaveWorkshop = changeGame;

/** Friends may have come or gone since the last duel, and the lobby tells who is there. */
export const playAgain = () =>
  (currentRound.mode === 'duel' && state.players.length !== 2 ? changeGame() : room.startRound(currentRound.mode));

/** The model is big, so it is loaded only once there is somebody to play a duel with. */
const prepareDuel = loadOnce(async () => {
  playDuel = await import('./playDuel.js');
  await playDuel.loadPersonFinder();
});

function getReadyForDuel() {
  const thisRoom = room;
  prepareDuel().then(
    () => { if (room === thisRoom && !ownPlayer.ready) room.update({ ready: true }); },
    (error) => {
      console.error(error);
      if (room === thisRoom) element('duel-hint').textContent = 'Este móvil no puede jugar a la batalla de pintura.';
    },
  );
}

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
  const url = addressOf(room.code);
  if (navigator.share) await navigator.share({ title: document.title, url }).catch(() => {});
  else {
    await navigator.clipboard.writeText(url);
    element('share').textContent = 'Enlace copiado';
  }
}

function onRoomChange(newState) {
  if (!room) return;
  state = newState;
  ownPlayer = state.players.find(({ uid }) => uid === room.uid) ?? ownPlayer;
  renderPlayers();
  renderDuelButton();
  const { round } = state;
  if (isRoundActive(round, room.now()) && round.startsAt > (currentRound?.startsAt ?? 0) && !isDuelOfOthers(round)) countDown(round);
  if (!currentRound) return;
  currentRound.controls?.setColor?.(paintOf(ownPlayer));
  rememberHits();
}

function renderPlayers() {
  element('lobby-players').replaceChildren(...state.players.map((player) => {
    const dot = document.createElement('li');
    dot.style.setProperty('--paint', paintOf(player));
    dot.textContent = player.uid === room.uid ? 'Tú' : 'Amigo';
    return dot;
  }));
  for (const button of element('colors').children) {
    button.setAttribute('aria-pressed', button.dataset.color === colorOf(ownPlayer));
  }
}

function renderDuelButton() {
  if (!room.code) return;
  const { players } = state;
  const isPair = players.length === 2;
  const haveDifferentColors = new Set(players.map(colorOf)).size === players.length;
  const isReady = players.every(({ ready }) => ready);
  element('start-duel').disabled = !(isPair && haveDifferentColors && isReady);
  if (isPair && !ownPlayer.ready) getReadyForDuel();
  if (!isPair) element('duel-hint').textContent = 'La batalla de pintura es para 2 jugadores.';
  else if (!haveDifferentColors) element('duel-hint').textContent = 'Elegid colores distintos para la batalla.';
  else if (!isReady) element('duel-hint').textContent = 'Preparando la batalla en los dos móviles…';
  else element('duel-hint').textContent = 'Cuenta cualquier persona que pase por delante: que nadie más se ponga en medio.';
}

const numberOf = ({ slot }) => Number(slot.slice(1));

const isDuelOfOthers = ({ mode, startsAt, playerCount }) =>
  mode === 'duel' && state.players.filter(({ uid, round }) => uid !== room.uid && round === startsAt).length >= playerCount;

// Players who disconnect are remembered, so nobody gets their life back.
function rememberHits() {
  for (const player of state.players) {
    if (player.round !== currentRound.startsAt) continue;
    currentRound.hits.set(player.uid, player.hits.map((hit) => ({
      ...hit, shooter: numberOf(player), damage: WEAPONS[player.weapon ?? 'classic'].damage,
    })));
  }
}

const sharedHits = () => [...currentRound.hits.values()].flat();

function countDown({ mode, startsAt, playerCount }) {
  currentRound?.controls?.stop();
  const weapon = mode === 'workshop' ? ownWeapon() : 'classic';
  const thisRound = { mode, startsAt, playerCount, weapon, hits: new Map() };
  currentRound = thisRound;
  room.enterRound({ mode, startsAt, playerCount, weapon });
  showGame(mode);
  element('next-challenge').textContent = nextChallenge() ? `Reto: ${nextChallenge()}` : '';
  showScreen('countdown');
  let shown;
  (function tick() {
    if (currentRound !== thisRound) return;
    const secondsLeft = Math.ceil((startsAt - room.now()) / 1000);
    if (secondsLeft <= 0) {
      (mode === 'duel' ? fightDuel : playMission)();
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
  const { mode, startsAt, playerCount, weapon } = currentRound;
  const hasCoins = mode === 'workshop';
  const elapsedMs = () => room.now() - startsAt;
  showScreen('playing');
  currentRound.controls = play.playRound({
    seed: startsAt,
    playerCount,
    color: paintOf(ownPlayer),
    weapon,
    hasSurprises: hasCoins,
    elapsedMs,
    teamHits: sharedHits,
    onHit: (hit) => room.addHit(hit),
    onTankTouched() {
      playPop();
      chooseColor(nextColor(colorOf(ownPlayer)));
    },
    onOver(defeated) {
      const previousRecord = saveRecord(defeated.length, hasCoins ? 'workshop-record' : 'record');
      const isRecord = defeated.length > previousRecord;
      if (hasCoins) finishMission({ defeated, isRecord });
      element('result').textContent = isRecord ? '¡Nuevo récord!' : 'Monstruos vencidos';
      buildTower(element('tower'), { colors: defeated.map(({ color }) => color), previousRecord });
      showScreen('results');
    },
  });
}

function fightDuel() {
  const { startsAt } = currentRound;
  const rival = state.players.find(({ uid }) => uid !== room.uid);
  if (!rival) {
    showScreen('lobby');
    return;
  }
  const [me, them] = [ownPlayer, rival].map((player) => ({ number: numberOf(player), color: paintOf(player) }));
  showScreen('playing');
  currentRound.controls = playDuel.playDuel({
    me,
    rival: them,
    elapsedMs: () => room.now() - startsAt,
    hits: sharedHits,
    onHit: (hit) => room.addHit(hit),
    onOver({ mine, theirs }) {
      const winner = winnerOf(mine, theirs);
      if (winner === mine) playVictory();
      element('result').textContent = resultTitle(winner, mine);
      element('ranking').replaceChildren(...[{ ...me, name: 'Tú', result: mine }, { ...them, name: 'Tu rival', result: theirs }]
        .sort((a) => (a.result === winner ? -1 : 0))
        .map(rankingRow));
      showScreen('results');
    },
  });
}

function resultTitle(winner, mine) {
  if (!winner) return '¡Empate!';
  return winner === mine ? '¡Has ganado!' : '¡Casi! Gana tu rival';
}

function rankingRow({ name, color, result: { eliminations, impacts } }) {
  const row = document.createElement('li');
  row.style.setProperty('--paint', color);
  const title = document.createElement('strong');
  title.textContent = `${name}: ${eliminations} ${eliminations === 1 ? 'eliminación' : 'eliminaciones'}`;
  row.append(title, `${impacts} ${impacts === 1 ? 'impacto' : 'impactos'}`);
  return row;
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
