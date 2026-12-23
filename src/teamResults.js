export const teamScore = (players) => players.reduce((total, { score }) => total + score, 0);

const MEDALS = [
  { medal: 'Puntería de oro', merit: ({ hits, shots }) => (shots ? hits / shots : 0) },
  { medal: 'Lluvia de pintura', merit: ({ hits }) => hits },
  { medal: 'Racha imparable', merit: ({ bestStreak }) => bestStreak },
  { medal: 'Artista incansable', merit: ({ shots }) => shots },
];

/** Every player (up to four) gets a different medal. */
export function awardMedals(players) {
  const waiting = [...players];
  return MEDALS.slice(0, players.length).map(({ medal, merit }) => {
    const winner = waiting.reduce((best, player) => (merit(player) > merit(best) ? player : best));
    waiting.splice(waiting.indexOf(winner), 1);
    return { medal, player: winner };
  });
}
