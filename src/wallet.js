import { activeChallenges } from './challenges.js';
import { isBoss } from './monsters.js';
import { SPECIES, speciesOf } from './species.js';
import { WEAPONS } from './weapons.js';

const KEY = 'workshop';
const BOSS_COINS = 5;
const RECORD_COINS = 5;
/** The blaster for whoever completes the album. */
export const PRIZE = 'rainbow';

/** The whole team gets the same, whoever gave the last hit. */
export const coinsFor = ({ defeated, isRecord }) =>
  defeated.length + (defeated.some(isBoss) ? BOSS_COINS : 0) + (isRecord ? RECORD_COINS : 0);

const beginning = () => (
  { coins: 0, owned: ['classic'], weapon: 'classic', album: {}, editions: {}, challengesDone: [], pet: undefined });

/**
 * The coins, blasters, album, challenges and pet of this phone. The album counts how many of each species its teams defeated,
 * and `editions` has which giant or shiny ones, by species.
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
    finishMission({ defeated, isRecord }) {
      const discovered = [...new Set(defeated.map(speciesOf))].filter((species) => !wallet.album[species]);
      const completed = activeChallenges(wallet.challengesDone).filter(({ isMet }) => isMet(defeated));
      const coins = coinsFor({ defeated, isRecord }) + completed.reduce((sum, { reward }) => sum + reward, 0);
      for (const species of defeated.map(speciesOf)) wallet.album[species] = (wallet.album[species] ?? 0) + 1;
      const newEditions = [];
      for (const { edition, ...monster } of defeated) {
        const species = speciesOf(monster);
        const known = wallet.editions[species] ?? [];
        if (!edition || known.includes(edition)) continue;
        wallet.editions[species] = [...known, edition];
        newEditions.push({ species, edition });
      }
      const hasWonPrize = !wallet.owned.includes(PRIZE) && Object.keys(SPECIES).every((species) => wallet.album[species]);
      if (hasWonPrize) wallet.owned = [...wallet.owned, PRIZE];
      wallet.challengesDone = [...wallet.challengesDone, ...completed.map(({ id }) => id)];
      wallet.earn(coins);
      return { coins, discovered, newEditions, completed, hasWonPrize };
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
    choosePet(species) {
      if (!wallet.album[species]) return;
      wallet.pet = wallet.pet === species ? undefined : species;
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
