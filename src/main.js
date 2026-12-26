import '@fontsource/audiowide';
import './style.css';
import { paintBackdrop } from './inkBackdrop.js';
import { clearError, element, showScreen, whileBusy } from './screens.js';
import { unlockSound } from './sound.js';
import {
  backToMenu, changeGame, createColorPicker, createTeamRoom, joinTeamRoom, leaveWorkshop, playAgain, playAlone, roomsAvailable, shareRoom,
  startDuel, startMission, startWorkshopGame, visitWorkshop,
} from './team.js';

const codeInput = element('code-input');

function onClick(id, action) {
  const button = element(id);
  button.addEventListener('click', () => {
    unlockSound();
    whileBusy(button, action);
  });
}

onClick('play-alone', playAlone);
onClick('create-room', createTeamRoom);
onClick('start-mission', startMission);
onClick('start-duel', startDuel);
onClick('start-workshop-game', startWorkshopGame);
onClick('leave-workshop', leaveWorkshop);
onClick('mission-again', playAgain);
onClick('change-game', changeGame);
element('join-form').addEventListener('submit', (event) => {
  event.preventDefault();
  unlockSound();
  whileBusy(element('join-room'), () => joinTeamRoom(codeInput.value.trim().toUpperCase()));
});
element('share').addEventListener('click', shareRoom);
for (const button of document.querySelectorAll('[data-back]')) {
  button.addEventListener('click', () => {
    clearError();
    backToMenu();
  });
}

for (const button of document.querySelectorAll('[data-workshop]')) button.addEventListener('click', visitWorkshop);
element('rooms').hidden = !roomsAvailable;
codeInput.value = new URLSearchParams(location.search).get('sala') ?? '';
paintBackdrop(element('ink'));
createColorPicker();
showScreen('menu');
