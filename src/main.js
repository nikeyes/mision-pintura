import '@fontsource/audiowide';
import './style.css';
import { paintBackdrop } from './inkBackdrop.js';
import { clearError, element, showScreen, whileBusy } from './screens.js';
import { startSolo } from './solo.js';
import { unlockSound } from './sound.js';
import { TEAM_MODES } from './modes.js';
import {
  createColorPickers, createTeamRoom, joinTeamRoom, leaveTeam, playAlone, roomsAvailable, shareRoom, startMission,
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

const playerName = () => nameInput.value.trim() || 'Pintor';

onClick('solo', startSolo);
onClick('solo-again', startSolo);
onClick('play-alone', () => playAlone(playerName(), chosenMode));
onClick('create-room', () => createTeamRoom(playerName(), chosenMode));
onClick('start-mission', startMission);
onClick('mission-again', startMission);
element('join-form').addEventListener('submit', (event) => {
  event.preventDefault();
  unlockSound();
  whileBusy(element('join-room'), () => joinTeamRoom(codeInput.value.trim().toUpperCase(), playerName()));
});
element('share').addEventListener('click', shareRoom);
for (const button of document.querySelectorAll('[data-mode]')) button.addEventListener('click', () => chooseMode(button.dataset.mode));
for (const button of document.querySelectorAll('[data-back]')) button.addEventListener('click', () => goTo('menu'));
for (const button of document.querySelectorAll('[data-leave]')) button.addEventListener('click', leaveTeam);

element('rooms').hidden = !roomsAvailable;
element('rooms-unavailable').hidden = roomsAvailable;

paintBackdrop(element('ink'));
createColorPickers();

const invitedTo = new URLSearchParams(location.search).get('sala');
if (invitedTo) {
  codeInput.value = invitedTo;
  element('mode-title').textContent = '¡Únete!';
}
goTo(invitedTo ? 'team' : 'menu');
