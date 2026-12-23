import { createLocalRoom } from './localRoom.js';
import { loadOnce } from './loadOnce.js';
import { TEAM_MODES, teamGoal } from './modes.js';
import { NEW_STATS, isRoundActive } from './round.js';
import { element, showPlaying, showScreen } from './screens.js';
import { playPop } from './sound.js';
import { awardMedals, teamScore } from './teamResults.js';

const COLORS = { p1: '#ff2bd6', p2: '#39ff88', p3: '#35e6ff', p4: '#ffb02e' };

const firebaseConfig = import.meta.env.VITE_FIREBASE_CONFIG;
const emulatorHost = import.meta.env.VITE_FIREBASE_EMULATOR;
export const roomsAvailable = Boolean(firebaseConfig);

let play;
let room;
let state;
// The latest round: { startsAt, goal, teammates, isOver, stop }.
let currentRound;

export const playAlone = (name, mode) => enter(null, () => createLocalRoom(name, mode));

export const createTeamRoom = (name, mode) =>
  enter(connect(), ({ rooms, connection }) => rooms.createRoom(connection, name, mode));

export const joinTeamRoom = (code, name) =>
  enter(connect(), ({ rooms, connection }) => rooms.joinRoom(connection, code, name));

const connect = loadOnce(async () => {
  const rooms = await import('./firebaseRoom.js');
  const connection = await rooms.connectToFirebase(JSON.parse(firebaseConfig), { emulatorHost });
  return { rooms, connection };
});

async function loadPlay() {
  play = await import('./play.js');
  await play.preparePlay();
}

/** Enters the room only once the camera works, so friends never wait for a player who cannot play. */
async function enter(connecting, openRoom) {
  const [connected] = await Promise.all([connecting, loadPlay()]);
  room = await openRoom(connected);
  currentRound = undefined;
  const alone = !room.code;
  element('room-code').hidden = alone;
  element('share').hidden = alone;
  element('room-code').textContent = room.code ?? '';
  element('lobby-title').textContent = alone ? 'Tu misión' : 'Código de la sala';
  showScreen('lobby');
  room.subscribe(onRoomChange);
  room.update({ ready: true });
}

export const startMission = () => room.startRound();

export async function leaveTeam() {
  currentRound?.stop?.();
  currentRound = undefined;
  const leaving = room;
  room = undefined;
  showScreen('menu');
  await leaving?.leave();
}

export async function shareRoom() {
  const url = `${location.origin}/?sala=${room.code}`;
  if (navigator.share) await navigator.share({ title: TEAM_MODES[state.mode].title, url }).catch(() => {});
  else {
    await navigator.clipboard.writeText(url);
    element('share').textContent = 'Enlace copiado';
  }
}

function onRoomChange(newState) {
  if (!room) return;
  state = newState;
  renderLobby();
  const { round, mode } = state;
  if (isRoundActive(round, mode, room.now()) && round.startsAt !== currentRound?.startsAt) countDown(round);
  if (!currentRound) return;
  rememberTeammates();
  if (currentRound.isOver) renderResults();
}

function renderLobby() {
  const { players, mode } = state;
  const { title, roundMs } = TEAM_MODES[mode];
  renderPlayers(element('lobby-players'), players.map((player) => ({
    player, detail: player.ready ? 'Listo' : 'Preparando…',
  })));
  element('start-mission').disabled = players.length === 0 || players.some(({ ready }) => !ready);
  element('lobby-goal').textContent =
    `${title}: ${teamGoal(mode, players.length)} puntos en ${roundMs / 1000} segundos.`;
}

// Players who disconnect are remembered, so the team never loses their points.
function rememberTeammates() {
  for (const player of state.players) {
    if (player.round === currentRound.startsAt) currentRound.teammates.set(player.uid, player);
  }
}

const teamPoints = () => teamScore([...currentRound.teammates.values()]);

function countDown({ startsAt, playerCount }) {
  const thisRound = { startsAt, goal: teamGoal(state.mode, playerCount), teammates: new Map(), isOver: false };
  currentRound = thisRound;
  room.update({ ...NEW_STATS, round: startsAt });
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
  const { startsAt, goal } = currentRound;
  const { createGame, roundMs } = TEAM_MODES[state.mode];
  const color = COLORS[state.players.find(({ uid }) => uid === room.uid).slot];
  const goalProgress = () => Math.min(1, teamPoints() / goal);
  let playedMs = 0;
  element('goal-progress').style.background = color;
  showPlaying({ scoreLabel: 'Equipo', hasGoal: true });
  const { stop } = play.playRound({
    game: createGame(roundMs),
    theme: play.THEMES.paint(color),
    // Everyone follows the shared clock so the round ends at the same moment on every phone.
    elapsedMs() {
      const elapsed = Math.max(0, room.now() - startsAt - playedMs);
      playedMs += elapsed;
      return elapsed;
    },
    inkLevel: goalProgress,
    onFrame() {
      element('score').textContent = `${teamPoints()} / ${goal}`;
      element('goal-progress').style.width = `${goalProgress() * 100}%`;
    },
    onShot: ({ score, hits, shots, bestStreak }) => room.update({ score, hits, shots, bestStreak }),
    onOver() {
      currentRound.isOver = true;
      renderResults();
      showScreen('team-results');
    },
  });
  currentRound.stop = stop;
}

function renderResults() {
  const players = [...currentRound.teammates.values()];
  const { countHits } = TEAM_MODES[state.mode];
  element('team-title').textContent = teamPoints() >= currentRound.goal ? '¡Misión cumplida!' : '¡Casi, casi!';
  element('team-total').textContent = `${teamPoints()} puntos`;
  renderPlayers(element('medals'), awardMedals(players).map(({ medal, player }) => ({
    player, detail: `${medal} · ${countHits(player.hits)}`,
  })));
}

function renderPlayers(list, rows) {
  list.replaceChildren(...rows.map(({ player, detail }) => {
    const item = document.createElement('li');
    const name = document.createElement('strong');
    const description = document.createElement('span');
    item.style.setProperty('--paint', COLORS[player.slot]);
    name.textContent = player.name;
    description.textContent = detail;
    item.append(name, description);
    return item;
  }));
}
