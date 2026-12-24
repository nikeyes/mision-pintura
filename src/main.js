import '@fontsource/audiowide';
import './style.css';
import { paintBackdrop } from './inkBackdrop.js';
import { clearError, element, showScreen, whileBusy } from './screens.js';
import { unlockSound } from './sound.js';
import { TEAM_MODES } from './modes.js';
import {
  backToMenu, createColorPicker, createTeamRoom, joinTeamRoom, listenToSkipClue, playAlone, roomsAvailable, shareRoom, startMission,
} from './team.js';

const nameInput = element('player-name');
const codeInput = element('code-input');
let chosenMode = 'paint';

function onClick(id, action) {
  const button = element(id);
  button.addEventListener('click', () => {
    unlockSound();
    whileBusy(button, action);
  });
}

function goTo(screen) {
  clearError();
  showScreen(screen);
}

function chooseMode(mode) {
  chosenMode = mode;
  element('mode-title').textContent = TEAM_MODES[mode].title;
  goTo('team');
}

function createModeButton([mode, { title, description }]) {
  const column = document.createElement('div');
  const button = document.createElement('button');
  const explanation = document.createElement('small');
  column.className = 'column';
  button.dataset.mode = mode;
  button.textContent = title;
  button.addEventListener('click', () => chooseMode(mode));
  explanation.textContent = description;
  column.append(button, explanation);
  return column;
}

const playerName = () => nameInput.value.trim() || 'Pintor';

onClick('play-alone', () => playAlone(playerName(), chosenMode));
onClick('create-room', () => createTeamRoom(playerName(), chosenMode));
onClick('start-mission', startMission);
onClick('mission-again', startMission);
element('join-form').addEventListener('submit', (event) => {
  event.preventDefault();
  unlockSound();
  whileBusy(element('join-room'), () => joinTeamRoom(codeInput.value.trim().toUpperCase(), playerName()));
});
listenToSkipClue();
element('share').addEventListener('click', shareRoom);
for (const button of document.querySelectorAll('[data-back]')) {
  button.addEventListener('click', () => {
    clearError();
    backToMenu();
  });
}

element('rooms').hidden = !roomsAvailable;
element('rooms-unavailable').hidden = roomsAvailable;

paintBackdrop(element('ink'));
createColorPicker();
element('modes').replaceChildren(...Object.entries(TEAM_MODES).map(createModeButton));

const invitedTo = new URLSearchParams(location.search).get('sala');
if (invitedTo) {
  codeInput.value = invitedTo;
  element('mode-title').textContent = '¡Únete!';
}
goTo(invitedTo ? 'team' : 'menu');
