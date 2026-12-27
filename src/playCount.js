const { databaseURL, projectId } = JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG || '{}');

/**
 * Adds one to today's count of `kind`: 'opened', or 'solo', 'friends' and 'duel' when they start and,
 * with '-finished', when they reach the results. The laser duel has 'laser-opened', 'laser-practice',
 * 'laser' and 'laser-finished'. Nothing tells who played.
 */
export function countPlay(kind) {
  // Trying the game while developing does not count.
  if (location.hostname !== `${projectId}.web.app`) return;
  const { url, options } = countRequest({ databaseURL, kind, date: new Date() });
  fetch(url, options).catch(console.error);
}

/** Without the Firebase library or a user, because a player alone needs neither. */
export const countRequest = ({ databaseURL, kind, date }) => ({
  url: `${databaseURL}/counts/${date.toISOString().slice(0, 10)}/${kind}.json?print=silent`,
  options: { method: 'PUT', body: JSON.stringify({ '.sv': { increment: 1 } }), keepalive: true },
});
