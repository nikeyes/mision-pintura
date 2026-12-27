/** What a pet feels for a moment. One that is less urgent does not cut another. */
export const MOMENTS = {
  /** Each collection of the album has its own way. */
  cheer: { lastsMs: 900, urgency: 1 },
  lean: { lastsMs: 900, urgency: 1 },
  amaze: { lastsMs: 1000, urgency: 2 },
  relief: { lastsMs: 800, urgency: 2 },
  shake: { lastsMs: 1000, urgency: 3 },
  dance: { lastsMs: 1600, urgency: 4 },
};

/** The mood of the pet during a mission. It is only for show: the battle knows nothing about it. */
export function createMood() {
  let moment;
  const isOver = (now) => !moment || now >= moment.startedAt + MOMENTS[moment.name].lastsMs;
  return {
    feel(name, now) {
      if (isOver(now) || MOMENTS[name].urgency >= MOMENTS[moment.name].urgency) moment = { name, startedAt: now };
    },
    /** Its fears last as long as their reason, and wait while it feels something else. */
    at(now, { isThreatened, isBossComing } = {}) {
      if (!isOver(now)) return moment;
      if (isThreatened) return { name: 'duck' };
      return isBossComing ? { name: 'tremble' } : undefined;
    },
  };
}
