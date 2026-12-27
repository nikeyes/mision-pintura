import { COUNTDOWN_MS } from './round.js';

/** A room for a single player: same interface as a Firebase room, without any connection. */
export function createLocalRoom() {
  const uid = 'local';
  let player = { uid, slot: 'p1', round: 0, hits: [] };
  let round = null;
  let notify = () => {};
  const publish = () => notify({ players: [player], round });

  return {
    uid,
    now: () => Date.now(),
    subscribe(listener) {
      notify = listener;
      publish();
    },
    update(changes) {
      player = { ...player, ...changes };
      publish();
    },
    enterRound({ startsAt, weapon }) {
      player = { ...player, round: startsAt, weapon, hits: [] };
      publish();
    },
    addHit(hit) {
      player = { ...player, hits: [...player.hits, hit] };
      publish();
    },
    async startRound(mode, boss) {
      round = { mode, boss, startsAt: Date.now() + COUNTDOWN_MS, playerCount: 1 };
      publish();
      return round.startsAt;
    },
    async leave() {
      notify = () => {};
    },
  };
}
