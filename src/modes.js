import { Game } from './game.js';
import { TreasureGame } from './treasure.js';

export const TEAM_MODES = {
  paint: {
    title: 'Pinta a tus amigos',
    roundMs: 60_000,
    goalPerPlayer: 3000,
    Game,
    countHits: (hits) => `${hits} ${hits === 1 ? 'mancha' : 'manchas'}`,
  },
  treasure: {
    title: 'Busca y pinta cosas',
    roundMs: 90_000,
    goalPerPlayer: 1000,
    Game: TreasureGame,
    countHits: (hits) => `${hits} ${hits === 1 ? 'tesoro' : 'tesoros'}`,
  },
};

export const teamGoal = (mode, playerCount) => TEAM_MODES[mode].goalPerPlayer * playerCount;
