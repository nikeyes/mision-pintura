import { activeChallenges } from './challenges.js';
import { speciesOf } from './species.js';
import { WEAPONS } from './weapons.js';

const KEY = 'workshop';
const BOSS_COINS = 5;
const RECORD_COINS = 5;

/** The whole team gets the same, whoever gave the last hit. */
export const coinsFor = ({ defeated, isRecord }) =>
  defeated.length + (defeated.some(({ type }) => type === 'boss') ? BOSS_COINS : 0) + (isRecord ? RECORD_COINS : 0);

/** The coins, blasters, album and challenges of this phone. The album counts how many of each species its teams defeated. */
export function openWallet(openStorage = () => localStorage) {
  const wallet = { coins: 0, owned: ['classic'], weapon: 'classic', album: {}, challengesDone: [], ...load() };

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
      wallet.challengesDone = [...wallet.challengesDone, ...completed.map(({ id }) => id)];
      wallet.earn(coins);
      return { coins, discovered, completed };
    },
    earn(coins) {
      wallet.coins += coins;
      save();
    },
    buy(weapon) {
      const { price } = WEAPONS[weapon];
      if (wallet.owned.includes(weapon) || wallet.coins < price) return false;
      wallet.coins -= price;
      wallet.owned = [...wallet.owned, weapon];
      wallet.choose(weapon);
      return true;
    },
    choose(weapon) {
      if (!wallet.owned.includes(weapon)) return;
      wallet.weapon = weapon;
      save();
    },
  });
}
