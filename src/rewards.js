import { ACCESSORIES } from './accessories.js';
import { nextBoss } from './bosses.js';
import { activeChallenges } from './challenges.js';
import { eggDrawing, monsterDrawing } from './monsterDrawing.js';
import { MONSTER_TYPES } from './monsters.js';
import { createPetGestures } from './petGestures.js';
import { BOSS_BABIES, EGG, HATCH_MISSIONS, SEASONAL_PETS, SPECIAL_PETS, STAGES, describePet, stageOf } from './pets.js';
import { forgetRecord } from './record.js';
import { element } from './screens.js';
import { playGiggle, playPrize, playTap } from './sound.js';
import { COLLECTIONS, EDITIONS, SPECIES, hasEditions } from './species.js';
import { TRICKS } from './tricks.js';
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
  const { coins, discovered, newEditions, completed, collected, hasWonPrize, petNews } = wallet.finishMission(mission);
  const newNames = [
    ...discovered.map((species) => SPECIES[species].name),
    ...newEditions.map(({ species, edition }) => `${SPECIES[species].name} ${EDITIONS[edition].name.toLowerCase()}`),
  ];
  const news = [
    ...petNews.map(tellPetNews),
    hasWonPrize && '¡Álbum completo! Has ganado la pistola Arcoíris',
    ...collected.map((key) => `¡Colección ${COLLECTIONS[key].name} completa!: +${COLLECTION_COINS}`),
    ...completed.map(({ text, reward }) => `¡Reto! ${text}: +${reward}`),
    newNames.length > 0 && `Nuevo en tu álbum: ${newNames.length > 3 ? `${newNames.length} monstruos` : newNames.join(', ')}`,
  ];
  element('news').replaceChildren(...news.filter(Boolean).map(listItem));
  element('earned').textContent = `+${coins} monedas`;
  element('savings').textContent = `Tienes ${wallet.coins}`;
}

function tellPetNews({ kind, pet, left, stage }) {
  const name = pet && describePet(pet).name;
  switch (kind) {
    case 'eggFound': return wallet.pet === EGG ? '¡El jefe ha dejado un huevo! Te acompaña hasta que nazca' : '¡El jefe ha dejado un huevo! Llévalo de mascota para que nazca';
    case 'eggMoves': return left > 1 ? `¡El huevo se mueve! Faltan ${left} misiones` : '¡El huevo se está rompiendo! Falta una misión';
    case 'hatched': return `¡Ha nacido ${name}!`;
    case 'grown': return `¡${name} ha crecido! Ahora es ${stage.name.toLowerCase()}`;
    case 'arrived': return `¡${name} ha venido a verte! Está en Mascotas`;
  }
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
    place.innerHTML = pet ? petDrawing(pet) : '';
    place.dataset.pet = pet ?? '';
    place.dataset.collection = pet && describePet(pet).collection;
    place.dataset.stage = pet && pet !== EGG ? stageOf(wallet.together, pet).key : '';
    place.style.setProperty('--shaking', wallet.egg?.missions ?? 0);
  }
  const known = Object.keys(SPECIES).filter((species) => wallet.album[species]).length;
  for (const place of document.querySelectorAll('[data-coins]')) place.textContent = `${wallet.coins} monedas`;
  for (const place of document.querySelectorAll('[data-pet-count]')) place.textContent = `${wallet.pets.length}/${Object.keys(SPECIAL_PETS).length}`;
  for (const place of document.querySelectorAll('[data-album-count]')) place.textContent = `${known}/${Object.keys(SPECIES).length}`;
}

/** The pet as it is now, with what it wears. */
function petDrawing(pet) {
  const accessories = Object.values(wallet.worn).filter(Boolean).map((accessory) => ACCESSORIES[accessory].drawing);
  if (pet === EGG) return eggDrawing(wallet.egg.missions, accessories);
  const { color, costume } = describePet(pet);
  const hasPacifier = Boolean(BOSS_BABIES[pet]) && stageOf(wallet.together, pet).key === 'baby';
  return monsterDrawing(color, costume, { hasPacifier, accessories });
}

const petGestures = createPetGestures(element('big-pet'));
element('big-pet').addEventListener('click', () => {
  if (!wallet.pet) return;
  petGestures.show({ name: 'cheer', startedAt: performance.now() });
  playGiggle();
  // It repeats whatever it hears.
  if (wallet.pet === 'parrot') setTimeout(playGiggle, 700);
});

/** The pet, those that are not in the album, and what they can wear. */
export function renderPets() {
  renderBelongings();
  const { pet, egg, pets } = wallet;
  element('pet-name').textContent = pet ? describePet(pet).name : 'Aún no tienes mascota';
  element('pet-growth').textContent = describeGrowth();
  element('special-pets').replaceChildren(
    ...(egg ? [createPetCard(EGG, { drawing: eggDrawing(egg.missions), name: 'Huevo' })] : []),
    ...Object.keys(SPECIAL_PETS).map((key) => {
      const { name, color, costume } = describePet(key);
      const isHere = pets.includes(key);
      const hint = SEASONAL_PETS[key]?.when ?? (wallet.album[BOSS_BABIES[key].boss] ? `De ${SPECIES[BOSS_BABIES[key].boss].name}` : 'De un jefe');
      return createPetCard(key, { drawing: monsterDrawing(isHere ? color : '#4a3f86', costume), name: isHere ? name : '¿?', hint: isHere ? '' : hint, isLocked: !isHere });
    }),
  );
  element('accessories').replaceChildren(...Object.entries(ACCESSORIES).map(([key, { name, place, price, drawing }]) => {
    const isOwned = wallet.wardrobe.includes(key);
    const isWorn = wallet.worn[place] === key;
    const missing = price - wallet.coins;
    const label = isOwned ? (isWorn ? 'Puesto' : 'Poner') : `${price} monedas`;
    const card = createCard({ drawing: `<svg viewBox="${ACCESSORY_VIEWS[place]}">${drawing}</svg>`, name, hint: label, isLocked: !isOwned && missing > 0, isChosen: isWorn });
    card.addEventListener('click', () => {
      if (isOwned) wallet.wear(key);
      else wallet.buyAccessory(key);
      (isOwned ? playTap : playPrize)();
      renderPets();
    });
    return card;
  }));
}

/** The part of the drawing of a monster where each accessory goes. */
const ACCESSORY_VIEWS = { head: '-1.05 -2.15 2.1 1.75', eyes: '-1 -1.05 2 1.6', neck: '-1.05 .2 2.1 1.6' };

function createPetCard(pet, options) {
  const card = createCard({ ...options, isChosen: wallet.pet === pet });
  card.addEventListener('click', () => {
    wallet.choosePet(pet);
    playGiggle();
    renderPets();
  });
  return card;
}

function describeGrowth() {
  const { pet, egg, together } = wallet;
  const missionsLeft = (count) => (count === 1 ? 'Falta 1 misión juntos' : `Faltan ${count} misiones juntos`);
  if (!pet) return 'Vence a un jefe para encontrar un huevo, o elige un monstruo del álbum.';
  if (pet === EGG) return `${missionsLeft(HATCH_MISSIONS - egg.missions)} para que nazca.`;
  const stage = stageOf(together, pet);
  const next = STAGES[STAGES.indexOf(stage) + 1];
  return next ? `${stage.name}. ${missionsLeft(next.from - (together[pet] ?? 0))} para que crezca.` : `${stage.name}. ¡Ya ha crecido del todo!`;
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
    return [title, ...species.map((one) => createMonsterCard(one, openMonster))];
  }));
}

function createMonsterCard(key, openMonster) {
  const { name, color } = SPECIES[key];
  const count = wallet.album[key];
  const stars = '★'.repeat(wallet.editions[key]?.length ?? 0);
  const card = createCard({
    drawing: monsterDrawing(count ? color : '#4a3f86', key),
    name: count ? name : '¿?',
    hint: count ? `x${count} <b>${stars}</b>` : MONSTER_TYPES[key]?.minPlayers ? 'Con amigos' : '',
  });
  card.classList.toggle('is-unknown', !count);
  card.addEventListener('click', () => {
    playTap();
    openMonster();
    showMonster(key);
  });
  return card;
}

function createCard({ drawing, name, hint = '', isLocked = false, isChosen }) {
  const card = document.createElement('button');
  card.className = 'card';
  card.disabled = isLocked;
  if (isChosen !== undefined) card.setAttribute('aria-pressed', isChosen);
  card.innerHTML = `${drawing}<strong>${name}</strong><small>${hint}</small>`;
  return card;
}

/** The monster of a card, in 3D, and its trick. Only its shape and a rumour, if nobody has defeated it. It needs `edition` only for a giant or shiny one. */
async function showMonster(species, edition) {
  const isUnknown = !wallet.album[species];
  const { rule, rumour, isPlain } = TRICKS[species];
  element('monster-name').textContent = isUnknown ? '¿?' : SPECIES[species].name;
  element('monster-rule').textContent = isUnknown ? rumour : rule;
  const choices = !isUnknown && hasEditions(species) ? [undefined, ...Object.keys(EDITIONS)] : [];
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
  const trickButton = element('show-trick');
  petButton.hidden = isUnknown;
  trickButton.hidden = isUnknown;
  const rest = () => { trickButton.textContent = isPlain ? '¡A pintarlo!' : '¡Haz tu truco!'; };
  rest();
  trickButton.onclick = undefined;
  petButton.textContent = wallet.pet === species ? 'Ya es tu mascota' : 'Que me acompañe';
  petButton.setAttribute('aria-pressed', wallet.pet === species);
  petButton.onclick = () => {
    wallet.choosePet(species);
    renderBelongings();
    playGiggle();
    showMonster(species, edition);
  };
  const [{ viewMonster }, { playTrick, stopTrick }] = await Promise.all([import('./monsterViewer.js'), import('./trickStage.js')]);
  viewMonster(species, { edition, isUnknown });
  stopTrick();
  trickButton.onclick = () => {
    if (stopTrick()) return;
    trickButton.textContent = 'Parar';
    playTrick(species, rest);
  };
}

function label({ isOwned, isCarried, missing, price }) {
  if (isCarried) return 'La llevas';
  if (isOwned) return 'Llevar';
  if (!price) return 'Completa el álbum para ganarla';
  return missing > 0 ? `${price} monedas, te faltan ${missing}` : `Comprar por ${price} monedas`;
}
