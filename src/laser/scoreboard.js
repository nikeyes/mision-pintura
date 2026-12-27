/** Both players, with one block for each point that is needed to win. */
export function renderScoreboard(container, { mine, theirs, goal }) {
  container.innerHTML = [['own', 'Tú', mine.points], ['rival', 'Rival', theirs.points]].map(([side, name, points]) => `
    <p class="team ${side}"><span>${name}</span><span class="blocks" aria-hidden="true">${blocks(goal, points)}</span><b>${points}</b></p>`).join('');
}

export const blocks = (count, full) => Array.from({ length: count }, (_, index) => `<i class="${index < full ? 'full' : ''}"></i>`).join('');
