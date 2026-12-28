import { ACCESSORIES } from './accessories.js';
import { activeChallenges } from './challenges.js';
import { MONSTER_TYPES, isBoss } from './monsters.js';
import { EGG, petsAfterMission } from './pets.js';
import { COLLECTIONS, SPECIES, speciesOf } from './species.js';
import { WEAPONS } from './weapons.js';

const KEY = 'workshop';
const BOSS_COINS = 5;
const RECORD_COINS = 5;
export const COLLECTION_COINS = 40;
/** The blaster for whoever completes the album. */
export const PRIZE = 'rainbow';

/** The whole team gets the same, whoever gave the last hit. */
export const coinsFor = ({ defeated, isRecord }) =>
  defeated.reduce((sum, monster) => sum + 1 + (SPECIES[speciesOf(monster)].coins ?? 0) + (monster.bonus ?? 0), 0) + (defeated.some(isBoss) ? BOSS_COINS : 0) + (isRecord ? RECORD_COINS : 0);

/** Those that only come to a team are not necessary, so that a child alone can also win it. */
const isNecessary = (species) => !MONSTER_TYPES[species]?.minPlayers;
const hasAll = (album, species) => species.filter(isNecessary).every((one) => album[one]);

const beginning = () => (
  { coins: 0, owned: ['classic'], weapon: 'classic', album: {}, editions: {}, challengesDone: [], collectionsDone: [], pet: undefined, pets: [], egg: undefined, together: {}, wardrobe: [], worn: {}, lastBoss: undefined });

/**
 * The coins, blasters, album, challenges and pet of this phone. The album counts how many of each species its teams defeated,
 * and `editions` has which giant or shiny ones, by species. `pets` are the special ones, `together` how many missions each pet has gone to,
 * and `worn` the accessory of the `wardrobe` that the pet has in each place.
 */
export function openWallet(openStorage = () => localStorage) {
  const wallet = { ...beginning(), ...load() };

  function load() {
    try {
      return JSON.parse(openStorage().getItem(KEY));
    } catch {
      return undefined; // The browser blocks storage, so they last until the page is closed.
    }
  }

  function save() {
    try {
      openStorage().setItem(KEY, JSON.stringify(wallet));
    } catch { /* The same. */ }
  }

  return Object.assign(wallet, {
    finishMission({ defeated, isRecord, boss, today = new Date() }) {
      wallet.lastBoss = boss;
      const discovered = [...new Set(defeated.map(speciesOf))].filter((species) => !wallet.album[species]);
      const completed = activeChallenges(wallet.challengesDone).filter(({ isMet }) => isMet(defeated));
      for (const species of defeated.map(speciesOf)) wallet.album[species] = (wallet.album[species] ?? 0) + 1;
      const collected = Object.keys(COLLECTIONS).filter((key) => !wallet.collectionsDone.includes(key) && hasAll(wallet.album, COLLECTIONS[key].species));
      wallet.collectionsDone = [...wallet.collectionsDone, ...collected];
      const coins = coinsFor({ defeated, isRecord }) + completed.reduce((sum, { reward }) => sum + reward, 0) + collected.length * COLLECTION_COINS;
      const newEditions = [];
      for (const { edition, ...monster } of defeated) {
        const species = speciesOf(monster);
        const known = wallet.editions[species] ?? [];
        if (!edition || known.includes(edition)) continue;
        wallet.editions[species] = [...known, edition];
        newEditions.push({ species, edition });
      }
      const hasWonPrize = !wallet.owned.includes(PRIZE) && hasAll(wallet.album, Object.keys(SPECIES));
      if (hasWonPrize) wallet.owned = [...wallet.owned, PRIZE];
      wallet.challengesDone = [...wallet.challengesDone, ...completed.map(({ id }) => id)];
      const { news: petNews, ...pets } = petsAfterMission(wallet, { defeated, today });
      Object.assign(wallet, pets);
      wallet.earn(coins);
      return { coins, discovered, newEditions, completed, collected, hasWonPrize, petNews };
    },
    earn(coins) {
      wallet.coins += coins;
      save();
    },
    buy(weapon) {
      const { price } = WEAPONS[weapon];
      if (!price || wallet.owned.includes(weapon) || wallet.coins < price) return false;
      wallet.coins -= price;
      wallet.owned = [...wallet.owned, weapon];
      wallet.choose(weapon);
      return true;
    },
    /** Choosing the same one again leaves the player without a pet. */
    choosePet(pet) {
      if (!wallet.album[pet] && !wallet.pets.includes(pet) && !(pet === EGG && wallet.egg)) return;
      wallet.pet = wallet.pet === pet ? undefined : pet;
      save();
    },
    buyAccessory(accessory) {
      const { price } = ACCESSORIES[accessory];
      if (wallet.wardrobe.includes(accessory) || wallet.coins < price) return false;
      wallet.coins -= price;
      wallet.wardrobe = [...wallet.wardrobe, accessory];
      wallet.wear(accessory);
      return true;
    },
    /** Wearing the same one again takes it off. */
    wear(accessory) {
      if (!wallet.wardrobe.includes(accessory)) return;
      const { place } = ACCESSORIES[accessory];
      wallet.worn = { ...wallet.worn, [place]: wallet.worn[place] === accessory ? undefined : accessory };
      save();
    },
    choose(weapon) {
      if (!wallet.owned.includes(weapon)) return;
      wallet.weapon = weapon;
      save();
    },
    reset() {
      Object.assign(wallet, beginning());
      save();
    },
  });
}
