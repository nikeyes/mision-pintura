import { ClueGame, clueCallout } from './clues.js';
import { Game } from './game.js';
import { TreasureGame } from './treasure.js';

// The keys are stored in the room, so the database rules list them too.
export const TEAM_MODES = {
  paint: {
    title: 'Pinta a tus amigos',
    description: 'Apunta a los jugadores y dispara.',
    roundMs: 60_000,
    goalPerPlayer: 3000,
    Game,
    countHits: (hits) => `${hits} ${hits === 1 ? 'mancha' : 'manchas'}`,
  },
  treasure: {
    title: 'Busca y pinta cosas',
    description: 'Tazas, libros, sillas… Las pequeñas dan más puntos.',
    roundMs: 90_000,
    goalPerPlayer: 1000,
    Game: TreasureGame,
    countHits: (hits) => `${hits} ${hits === 1 ? 'tesoro' : 'tesoros'}`,
  },
  clues: {
    title: 'Pistas para tu equipo',
    description: 'Dile a tu amigo qué tiene que pintar.',
    roundMs: 120_000,
    goalPerPlayer: 400,
    Game: ClueGame,
    callout: clueCallout,
    countHits: (hits) => `${hits} ${hits === 1 ? 'pista' : 'pistas'}`,
  },
};

export const teamGoal = (mode, playerCount) => TEAM_MODES[mode].goalPerPlayer * playerCount;
