import { activeChallenges } from './challenges.js';
import { monsterDrawing } from './monsterDrawing.js';
import { element } from './screens.js';
import { playPop, playVictory } from './sound.js';
import { SPECIES } from './species.js';
import { openWallet } from './wallet.js';
import { weaponDrawing } from './weaponDrawing.js';
import { WEAPONS } from './weapons.js';

const wallet = openWallet();

/** This game is still being tried out, so only those with a special link can start it. */
export const canStartWorkshopGame = new URLSearchParams(location.search).has('taller');

export const ownWeapon = () => wallet.weapon;

export const nextChallenge = () => activeChallenges(wallet.challengesDone)[0]?.text;

export function finishMission(mission) {
  const { coins, discovered, completed } = wallet.finishMission(mission);
  const news = [
    ...completed.map(({ text, reward }) => `¡Reto! ${text}: +${reward}`),
    discovered.length > 0 && `Nuevo en tu álbum: ${discovered.length > 3 ? `${discovered.length} monstruos` : discovered.map((species) => SPECIES[species].name).join(', ')}`,
  ];
  element('news').replaceChildren(...news.filter(Boolean).map(listItem));
  element('earned').textContent = `+${coins} monedas`;
  element('savings').textContent = `Tienes ${wallet.coins}`;
}

function listItem(text) {
  const item = document.createElement('li');
  item.textContent = text;
  return item;
}

export function renderWorkshop() {
  renderChallenges();
  renderAlbum();
  element('coins').textContent = `${wallet.coins} monedas`;
  element('weapons').replaceChildren(...Object.entries(WEAPONS).map(([weapon, { name, hint, price }]) => {
    const isOwned = wallet.owned.includes(weapon);
    const isCarried = wallet.weapon === weapon;
    const missing = price - wallet.coins;
    const button = document.createElement('button');
    button.className = 'weapon';
    button.setAttribute('aria-pressed', isCarried);
    button.disabled = !isOwned && missing > 0;
    button.innerHTML = `${weaponDrawing(weapon)}<strong>${name}</strong><span>${hint}</span><small>${label({ isOwned, isCarried, missing, price })}</small>`;
    button.addEventListener('click', () => {
      if (isOwned) wallet.choose(weapon);
      else wallet.buy(weapon);
      (isOwned ? playPop : playVictory)();
      renderWorkshop();
    });
    return button;
  }));
}

function renderChallenges() {
  const active = activeChallenges(wallet.challengesDone).map(({ text, reward }) => `${text}: ${reward} monedas`);
  element('challenges').replaceChildren(...(active.length > 0 ? active : ['¡Todos los retos superados!']).map(listItem));
}

function renderAlbum() {
  const species = Object.entries(SPECIES);
  element('album-count').textContent = `${species.filter(([key]) => wallet.album[key]).length} de ${species.length}`;
  element('album').replaceChildren(...species.map(([key, { name, color }]) => {
    const count = wallet.album[key];
    const card = document.createElement('li');
    card.className = count ? 'card' : 'card is-missing';
    card.innerHTML = `${monsterDrawing(count ? color : '#4a3f86', key)}<strong>${count ? name : '¿?'}</strong><small>${count ? `Vencidos: ${count}` : 'Sin descubrir'}</small>`;
    return card;
  }));
}

function label({ isOwned, isCarried, missing, price }) {
  if (isCarried) return 'La llevas';
  if (isOwned) return 'Llevar';
  return missing > 0 ? `${price} monedas, te faltan ${missing}` : `Comprar por ${price} monedas`;
}
