import { Game } from './game.js';
import { TreasureGame } from './treasure.js';

const POINTS_PER_STAIN = 100;

export const TEAM_MODES = {
  paint: {
    title: 'Misión pintura',
    roundMs: 60_000,
    goalPerPlayer: 3000,
    // The same points at any distance, so nobody needs to walk away.
    createGame: (roundMs) => new Game({ roundMs, pointsFor: () => POINTS_PER_STAIN }),
    countHits: (hits) => `${hits} ${hits === 1 ? 'mancha' : 'manchas'}`,
  },
  treasure: {
    title: 'Caza del tesoro',
    roundMs: 90_000,
    goalPerPlayer: 1000,
    createGame: (roundMs) => new TreasureGame(roundMs),
    countHits: (hits) => `${hits} ${hits === 1 ? 'tesoro' : 'tesoros'}`,
  },
};

export const teamGoal = (mode, playerCount) => TEAM_MODES[mode].goalPerPlayer * playerCount;
