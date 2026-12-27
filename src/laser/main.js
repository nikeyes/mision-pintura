import '@fontsource/michroma/latin-400.css';
import '@fontsource/saira-semi-condensed/latin-500.css';
import '@fontsource/saira-semi-condensed/latin-700.css';
import './style.css';
import { countPlay } from '../playCount.js';
import { element, whileBusy } from '../screens.js';
import { medal } from './icons.js';
import { createDuel, joinDuel, navigation, practise, shareDuel, startRound } from './session.js';
import { unlockSound } from './sound.js';

const codeInput = element('code-input');

for (const [id, action] of Object.entries({ 'create-room': createDuel, practise, start: startRound, again: startRound })) {
  const button = element(id);
  button.addEventListener('click', () => whileBusy(button, action));
}
element('join-form').addEventListener('submit', (event) => {
  event.preventDefault();
  whileBusy(element('join-room'), () => joinDuel(codeInput.value.trim().toUpperCase()));
});
element('share').addEventListener('click', shareDuel);
document.addEventListener('click', unlockSound, { capture: true });
for (const button of document.querySelectorAll('[data-back]')) button.addEventListener('click', () => history.back());
for (const button of document.querySelectorAll('[data-home]')) button.addEventListener('click', () => navigation.backTo('menu'));

import('./backdrop.js').then(({ drawBackdrop }) => drawBackdrop(element('backdrop'))).catch(console.error);
// It is a long download, so it starts before anybody asks to play.
import('./fight.js').then(({ loadPersonFinder }) => loadPersonFinder()).catch(console.error);
codeInput.value = new URLSearchParams(location.search).get('sala') ?? '';
document.querySelectorAll('.medal').forEach((place, index) => { place.innerHTML = medal(index); });
navigation.start();
countPlay('laser-opened');
window.addEventListener('popstate', ({ state }) => navigation.onMove(state));
// The browser keeps its history when the page is loaded again, but the game starts from the menu.
if (history.state?.depth) history.go(-history.state.depth);
