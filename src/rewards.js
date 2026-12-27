import { nextBoss } from './bosses.js';
import { activeChallenges } from './challenges.js';
import { monsterDrawing } from './monsterDrawing.js';
import { MONSTER_TYPES } from './monsters.js';
import { forgetRecord } from './record.js';
import { element } from './screens.js';
import { playGiggle, playPrize, playTap } from './sound.js';
import { COLLECTIONS, EDITIONS, SPECIES, collectionOf, hasEditions } from './species.js';
import { COLLECTION_COINS, openWallet } from './wallet.js';
import { weaponDrawing } from './weaponDrawing.js';
import { WEAPONS } from './weapons.js';

const wallet = openWallet();

export const ownWeapon = () => wallet.weapon;

export const chooseBoss = (playerCount) => nextBoss({ ...wallet, playerCount });

export function startFromZero() {
  wallet.reset();
  forgetRecord();
}

export const nextChallenge = () => activeChallenges(wallet.challengesDone)[0]?.text;

export function finishMission(mission) {
  const { coins, discovered, newEditions, completed, collected, hasWonPrize } = wallet.finishMission(mission);
  const newNames = [
    ...discovered.map((species) => SPECIES[species].name),
    ...newEditions.map(({ species, edition }) => `${SPECIES[species].name} ${EDITIONS[edition].name.toLowerCase()}`),
  ];
  const news = [
    hasWonPrize && '¡Álbum completo! Has ganado la pistola Arcoíris',
    ...collected.map((key) => `¡Colección ${COLLECTIONS[key].name} completa!: +${COLLECTION_COINS}`),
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

/** What this phone has, wherever the page shows it. The pet waits in the menu, watches the mission from a corner and celebrates the results. */
export function renderBelongings() {
  const { pet } = wallet;
  for (const place of document.querySelectorAll('[data-pet]')) {
    place.innerHTML = pet ? monsterDrawing(SPECIES[pet].color, pet) : '';
    place.dataset.collection = collectionOf(pet);
  }
  const known = Object.keys(SPECIES).filter((species) => wallet.album[species]).length;
  for (const place of document.querySelectorAll('[data-coins]')) place.textContent = `${wallet.coins} monedas`;
  for (const place of document.querySelectorAll('[data-album-count]')) place.textContent = `${known}/${Object.keys(SPECIES).length}`;
}

export function renderShop() {
  renderBelongings();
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
      (isOwned ? playTap : playPrize)();
      renderShop();
    });
    return button;
  }));
}

/** What to know before a mission: the blaster and the challenges. */
export function renderPreparation() {
  element('carried').innerHTML = `${weaponDrawing(wallet.weapon)}<strong>${WEAPONS[wallet.weapon].name}</strong><small>Cambiar en la tienda</small>`;

  const active = activeChallenges(wallet.challengesDone).map(({ text, reward }) => `${text}: ${reward} monedas`);
  element('challenges').replaceChildren(...(active.length > 0 ? active : ['¡Todos los retos superados!']).map(listItem));
}

/** `openMonster` shows the screen where the monster of a card is drawn. */
export function renderAlbum(openMonster) {
  element('album').replaceChildren(...Object.entries(COLLECTIONS).flatMap(([key, { name, species }]) => {
    const known = species.filter((one) => wallet.album[one]).length;
    const title = document.createElement('h3');
    title.innerHTML = `${name} <span>${known}/${species.length}</span><small>${wallet.collectionsDone.includes(key) ? '★ Completa' : `Premio: ${COLLECTION_COINS} monedas`}</small>`;
    return [title, ...species.map((one) => createCard(one, openMonster))];
  }));
}

function createCard(key, openMonster) {
  const { name, color } = SPECIES[key];
  const count = wallet.album[key];
  const card = document.createElement('button');
  card.className = 'card';
  card.disabled = !count;
  const stars = '★'.repeat(wallet.editions[key]?.length ?? 0);
  card.innerHTML = `${monsterDrawing(count ? color : '#4a3f86', key)}<strong>${count ? name : '¿?'}</strong><small>${count ? `x${count} <b>${stars}</b>` : MONSTER_TYPES[key]?.minPlayers ? 'Con amigos' : ''}</small>`;
  card.addEventListener('click', () => {
    playTap();
    openMonster();
    showMonster(key);
  });
  return card;
}

/** The monster of a card, in 3D. It needs `edition` only for a giant or shiny one. */
async function showMonster(species, edition) {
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
    renderBelongings();
    playGiggle();
    showMonster(species, edition);
  };
  const { viewMonster } = await import('./monsterViewer.js');
  viewMonster(species, edition);
}

function label({ isOwned, isCarried, missing, price }) {
  if (isCarried) return 'La llevas';
  if (isOwned) return 'Llevar';
  if (!price) return 'Completa el álbum para ganarla';
  return missing > 0 ? `${price} monedas, te faltan ${missing}` : `Comprar por ${price} monedas`;
}
