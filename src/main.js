import '@fontsource/audiowide';
import './style.css';
import { paintBackdrop } from './inkBackdrop.js';
import { isMusicOn, saveMusicOn, setMusicPlaying, unlockMusic } from './music.js';
import { countPlay } from './playCount.js';
import { startFromZero } from './rewards.js';
import { element, whileBusy } from './screens.js';
import { unlockSound } from './sound.js';
import {
  createColorPicker, createTeamRoom, joinTeamRoom, navigation, playAgain, playAlone, roomsAvailable, shareRoom, startDuel,
  startMission,
} from './team.js';

const codeInput = element('code-input');

function onClick(id, action) {
  const button = element(id);
  button.addEventListener('click', () => whileBusy(button, action));
}

// Any button may be the first one, and all of them may sound.
document.addEventListener('click', () => unlockMusic(unlockSound()), { capture: true });

onClick('play-alone', playAlone);
onClick('create-room', createTeamRoom);
onClick('start-mission', startMission);
onClick('start-duel', startDuel);
onClick('mission-again', playAgain);
element('join-form').addEventListener('submit', (event) => {
  event.preventDefault();
  whileBusy(element('join-room'), () => joinTeamRoom(codeInput.value.trim().toUpperCase()));
});
element('share').addEventListener('click', shareRoom);
element('start-from-zero').addEventListener('click', () => {
  startFromZero();
  history.back();
});
element('music-switch').addEventListener('click', () => {
  saveMusicOn(!isMusicOn());
  setMusicPlaying(isMusicOn());
  renderMusicSwitch();
});
for (const button of document.querySelectorAll('[data-go]')) {
  button.addEventListener('click', () => navigation.open(button.dataset.go));
}
for (const button of document.querySelectorAll('[data-back]')) button.addEventListener('click', () => history.back());
for (const button of document.querySelectorAll('[data-home]')) button.addEventListener('click', () => navigation.backTo('menu'));

function renderMusicSwitch() {
  element('music-switch').textContent = isMusicOn() ? 'Quitar la música' : 'Poner música';
}

renderMusicSwitch();
element('play-with-friends').hidden = !roomsAvailable;
paintBackdrop(element('ink'));
createColorPicker();
navigation.start();
countPlay('opened');
window.addEventListener('popstate', ({ state }) => navigation.onMove(state));

codeInput.value = new URLSearchParams(location.search).get('sala') ?? '';
const openInvitation = () => { if (codeInput.value && roomsAvailable) navigation.open('friends'); };
// The browser keeps its history when the page is loaded again, but the game starts from the menu.
const stepsBefore = history.state?.depth ?? 0;
if (stepsBefore > 0) {
  window.addEventListener('popstate', openInvitation, { once: true });
  history.go(-stepsBefore);
} else openInvitation();
