import { winnerOf } from './duel.js';
import { createLocalRoom } from './localRoom.js';
import { loadOnce } from './loadOnce.js';
import { fillJar } from './jar.js';
import { isMusicOn, setMusicPlaying } from './music.js';
import { startMotionSensor } from './motionSensor.js';
import { createNavigation } from './navigation.js';
import { PAINT_COLORS, colorOf, nextColor, paintOf } from './paintColors.js';
import { createPetGestures } from './petGestures.js';
import { countPlay } from './playCount.js';
import { PlayerError } from './playerError.js';
import { isBoss } from './monsters.js';
import { missionTitle, saveRecord } from './record.js';
import { isRoundActive } from './round.js';
import { clearError, element, showGame, showScreen } from './screens.js';
import { playTap, playTick, playVictory } from './sound.js';
import {
  chooseBoss, finishMission, nextChallenge, ownWeapon, renderAlbum, renderBelongings, renderPets, renderPreparation, renderShop,
} from './rewards.js';
import { WEAPONS } from './weapons.js';

const firebaseConfig = import.meta.env.VITE_FIREBASE_CONFIG;
const emulatorHost = import.meta.env.VITE_FIREBASE_EMULATOR;
export const roomsAvailable = Boolean(firebaseConfig);

const WARNING_MS = 3000;

let play;
let playDuel;
let room;
let state;
// Kept while reconnecting, because the database forgets players who lose their connection.
let ownPlayer;
// The latest round: { mode, startsAt, playerCount, hits, controls }. The hits are `{ shooter, target, at }`, by player.
let currentRound;
// The latest round this phone started: { startsAt, kind }.
let ownRound;

export const navigation = createNavigation({
  history,
  show(screen, path) {
    if (room && !path.includes('lobby')) leaveRoom();
    if (currentRound && screen === 'lobby') leaveRound();
    clearError();
    element('back-warning').hidden = true;
    renderBelongings();
    RENDERERS[screen]?.();
    showScreen(screen);
    // Friends play in the same place, and the music of several phones together would be noise.
    setMusicPlaying(isMusicOn() && !path.includes('lobby'));
  },
  warn(onEnd) {
    element('back-warning').hidden = false;
    setTimeout(() => {
      element('back-warning').hidden = true;
      onEnd();
    }, WARNING_MS);
  },
});

const RENDERERS = {
  lobby: renderPreparation,
  shop: renderShop,
  pets: renderPets,
  album: () => renderAlbum(() => navigation.open('monster')),
};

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
  element('return-to-room').hidden = !room.code;
  element('start-mission').textContent = room.code ? 'Contra monstruos' : '¡Empezar!';
  navigation.open('lobby');
  room.subscribe(onRoomChange);
}

/** Leaves the code ready to join again after leaving or reloading. */
function rememberCode(code) {
  element('room-label').textContent = `Sala ${code}`;
  element('code-input').value = code;
  history.replaceState(history.state, '', addressOf(code));
}

const addressOf = (code) => `${location.origin}/?sala=${code}`;

const chooseColor = (color) => room.update({ color });

export const startMission = () => startRound('monsters');

export const startDuel = () => startRound('duel');

function startRound(mode) {
  // Entering again would delete the hits of this player, which the friends still count.
  if (room.code && currentRound?.isLeft && isRoundActive(state.round, room.now())) {
    throw new PlayerError('Tus amigos siguen jugando. Espera a que terminen.');
  }
  return beginRound(mode);
}

/** Only the phone that starts the round counts it, here and in `showResults`, so a game with friends is one. */
async function beginRound(mode) {
  const kind = kindOfRound(mode); // The player may leave the room while it starts.
  const startsAt = await room.startRound(mode, mode === 'monsters' ? chooseBoss(state.players.length) : undefined);
  if (!startsAt) return;
  ownRound = { startsAt, kind };
  countPlay(kind);
}

function showResults() {
  navigation.changeRound('results');
  if (currentRound.startsAt === ownRound?.startsAt) countPlay(`${ownRound.kind}-finished`);
}

function kindOfRound(mode) {
  if (!room.code) return 'solo';
  return mode === 'duel' ? 'duel' : 'friends';
}

/** Friends may have come or gone since the last duel, and the lobby tells who is there. */
export const playAgain = () =>
  (currentRound.mode === 'duel' && state.players.length !== 2 ? navigation.backTo('lobby') : beginRound(currentRound.mode));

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

function leaveRound() {
  currentRound.controls?.stop();
  currentRound = { ...currentRound, controls: undefined, isLeft: true };
}

function leaveRoom() {
  if (currentRound) leaveRound();
  currentRound = undefined;
  play.closeCamera();
  room.leave().catch(console.error);
  room = undefined;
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
    const weapon = WEAPONS[player.weapon ?? 'classic'];
    currentRound.hits.set(player.uid, player.hits.map((hit) => ({
      ...hit, shooter: numberOf(player), damage: weapon.damage, freezesMs: weapon.freezesMs, color: weapon.isRainbow ? 'all' : hit.color,
    })));
  }
}

const sharedHits = () => [...currentRound.hits.values()].flat();

function countDown({ mode, startsAt, playerCount, boss }) {
  currentRound?.controls?.stop();
  const weapon = mode === 'duel' ? 'classic' : ownWeapon();
  const thisRound = { mode, startsAt, playerCount, boss, weapon, hits: new Map() };
  currentRound = thisRound;
  room.enterRound({ mode, startsAt, playerCount, boss, weapon });
  showGame(mode);
  element('next-challenge').textContent = nextChallenge() ? `Reto: ${nextChallenge()}` : '';
  navigation.openRound('countdown');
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
      playTick();
    }
    setTimeout(tick, 50);
  })();
}

function playMission() {
  const { startsAt, playerCount, boss, weapon } = currentRound;
  const elapsedMs = () => room.now() - startsAt;
  navigation.changeRound('playing');
  currentRound.controls = play.playRound({
    seed: startsAt,
    boss,
    playerCount,
    color: paintOf(ownPlayer),
    weapon,
    elapsedMs,
    teamHits: sharedHits,
    onHit: (hit) => room.addHit({ ...hit, color: colorOf(ownPlayer) }),
    onTankTouched() {
      playTap();
      chooseColor(nextColor(colorOf(ownPlayer)));
    },
    onOver(defeated) {
      const previousRecord = saveRecord(defeated.length);
      const isRecord = defeated.length > previousRecord;
      finishMission({ defeated, isRecord, boss });
      element('result').textContent = missionTitle(defeated.length, previousRecord);
      fillJar(element('jar'), { defeated, previousRecord });
      createPetGestures(element('results-pet')).show({ name: isRecord || defeated.some(isBoss) ? 'dance' : 'cheer' });
      showResults();
    },
  });
}

function fightDuel() {
  const { startsAt } = currentRound;
  const rival = state.players.find(({ uid }) => uid !== room.uid);
  if (!rival) {
    navigation.backTo('lobby');
    return;
  }
  const [me, them] = [ownPlayer, rival].map((player) => ({ number: numberOf(player), color: paintOf(player) }));
  navigation.changeRound('playing');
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
      showResults();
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
