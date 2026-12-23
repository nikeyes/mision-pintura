import { Game } from './game.js';
import { element, showPlaying, showScreen } from './screens.js';

// Time spent with the tab in the background must not use up the round.
const MAX_FRAME_MS = 1000;

export async function startSolo() {
  const { THEMES, playRound, preparePlay } = await import('./play.js');
  await preparePlay();
  showPlaying({ scoreLabel: 'Puntos', hasGoal: false });
  let lastFrameAt = performance.now();
  playRound({
    game: new Game(),
    theme: THEMES.laser,
    elapsedMs() {
      const now = performance.now();
      const elapsed = Math.min(now - lastFrameAt, MAX_FRAME_MS);
      lastFrameAt = now;
      return elapsed;
    },
    onFrame(game) {
      element('score').textContent = game.score;
    },
    onOver: showSoloResults,
  });
}

function showSoloResults({ score, hits, shots }) {
  const accuracy = shots ? Math.round((hits / shots) * 100) : 0;
  element('solo-score').textContent = `${score} puntos`;
  element('solo-details').textContent = `${hits} aciertos de ${shots} disparos (${accuracy} %)`;
  showScreen('solo-results');
}
