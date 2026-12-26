import { activeChallenges } from './challenges.js';
import { monsterDrawing } from './monsterDrawing.js';
import { element, showScreen } from './screens.js';
import { playPop, playVictory } from './sound.js';
import { EDITIONS, SPECIES, hasEditions } from './species.js';
import { openWallet } from './wallet.js';
import { weaponDrawing } from './weaponDrawing.js';
import { WEAPONS } from './weapons.js';

const wallet = openWallet();

export const ownWeapon = () => wallet.weapon;

export const nextChallenge = () => activeChallenges(wallet.challengesDone)[0]?.text;

export function finishMission(mission) {
  const { coins, discovered, newEditions, completed, hasWonPrize } = wallet.finishMission(mission);
  const newNames = [
    ...discovered.map((species) => SPECIES[species].name),
    ...newEditions.map(({ species, edition }) => `${SPECIES[species].name} ${EDITIONS[edition].name.toLowerCase()}`),
  ];
  const news = [
    hasWonPrize && '¡Álbum completo! Has ganado la pistola Arcoíris',
    ...completed.map(({ text, reward }) => `¡Reto! ${text}: +${reward}`),
    newNames.length > 0 && `Nuevo en tu álbum: ${newNames.length > 3 ? `${newNames.length} monstruos` : newNames.join(', ')}`,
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
  element('coins').textContent = `${wallet.coins} monedas`;
  element('weapons').replaceChildren(...Object.entries(WEAPONS).map(([weapon, { name, hint, price }]) => {
    const isOwned = wallet.owned.includes(weapon);
    const isCarried = wallet.weapon === weapon;
    const missing = price - wallet.coins;
    const button = document.createElement('button');
    button.className = 'weapon';
    button.setAttribute('aria-pressed', isCarried);
    button.disabled = !isOwned && !(missing <= 0);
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

export function renderAlbum() {
  const species = Object.entries(SPECIES);
  element('album-count').textContent = `${species.filter(([key]) => wallet.album[key]).length}/${species.length}`;
  element('album').replaceChildren(...species.map(([key, { name, color }]) => {
    const count = wallet.album[key];
    const card = document.createElement('button');
    card.className = 'card';
    card.disabled = !count;
    const stars = '★'.repeat(wallet.editions[key]?.length ?? 0);
    card.innerHTML = `${monsterDrawing(count ? color : '#4a3f86', key)}<strong>${count ? name : '¿?'}</strong><small>${count ? `x${count} <b>${stars}</b>` : ''}</small>`;
    card.addEventListener('click', () => {
      playPop();
      showMonster(key);
    });
    return card;
  }));
}

/** The monster of a card, in 3D. It needs `edition` only for a giant or shiny one. */
async function showMonster(species, edition) {
  showScreen('monster');
  element('monster-name').textContent = SPECIES[species].name;
  const choices = hasEditions(species) ? [undefined, ...Object.keys(EDITIONS)] : [];
  element('editions').replaceChildren(...choices.map((choice) => {
    const isFound = !choice || wallet.editions[species]?.includes(choice);
    const button = document.createElement('button');
    button.className = 'secondary';
    button.textContent = isFound ? EDITIONS[choice]?.name ?? 'Normal' : '¿?';
    button.disabled = !isFound;
    button.setAttribute('aria-pressed', choice === edition);
    button.addEventListener('click', () => showMonster(species, choice));
    return button;
  }));
  const petButton = element('choose-pet');
  petButton.textContent = wallet.pet === species ? 'Ya es tu mascota' : 'Que me acompañe';
  petButton.setAttribute('aria-pressed', wallet.pet === species);
  petButton.onclick = () => {
    wallet.choosePet(species);
    playVictory();
    showMonster(species, edition);
  };
  const { viewMonster } = await import('./monsterViewer.js');
  viewMonster(species, edition);
}

/** The pet watches the mission from a corner. */
export function renderPet() {
  const { pet } = wallet;
  element('pet').innerHTML = pet ? monsterDrawing(SPECIES[pet].color, pet) : '';
}

function label({ isOwned, isCarried, missing, price }) {
  if (isCarried) return 'La llevas';
  if (isOwned) return 'Llevar';
  if (!price) return 'Completa el álbum para ganarla';
  return missing > 0 ? `${price} monedas, te faltan ${missing}` : `Comprar por ${price} monedas`;
}
