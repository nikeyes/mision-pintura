import { COUNTDOWN_MS, NEW_STATS } from './round.js';

/** A room for a single player: same interface as a Firebase room, without any connection. */
export function createLocalRoom(name, mode) {
  const uid = 'local';
  let player = { uid, slot: 'p1', name, ready: false, round: 0, ...NEW_STATS };
  let round = null;
  let notify = () => {};
  const publish = () => notify({ players: [player], round, mode });

  return {
    uid,
    code: null,
    now: () => Date.now(),
    subscribe(listener) {
      notify = listener;
      publish();
    },
    update(changes) {
      player = { ...player, ...changes };
      publish();
    },
    async startRound() {
      round = { startsAt: Date.now() + COUNTDOWN_MS, playerCount: 1 };
      publish();
    },
    async leave() {
      notify = () => {};
    },
  };
}
