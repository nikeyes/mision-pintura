/** Steps are eighths. */
export const BAR_STEPS = 8;
export const STEP_SECONDS = 30 / 58;
/** C major pentatonic, where no note clashes with the chords. Notes are MIDI numbers. */
export const SCALE = [67, 69, 72, 74, 76, 79, 81, 84];
// One for each bar.
const CHORDS = [[53, 57, 60, 64, 67], [48, 55, 59, 64, 67], [50, 57, 60, 65, 69], [55, 59, 62, 64, 69]];
const TUNE_RHYTHMS = [[2, 4], [3, 6], [4]];
const TUNE_MOVES = [-2, -1, 1, 1, 2];
const BARS_PER_TUNE = 8;
// The notes of a chord come this far apart, like fingers on a keyboard.
const STRUM_SECONDS = 0.014;
const OCTAVE = 12;

/**
 * Slow chords and a few piano notes. Returns `(step) => notes`, to call with each step in order.
 * A short tune comes back a bit changed, so that it sounds like a song and not like loose notes.
 */
export function createComposer(random = Math.random) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  let tune;

  function newTune() {
    let position = 2 + Math.floor(random() * 3);
    return pick(TUNE_RHYTHMS).map((step) => {
      position += pick(TUNE_MOVES);
      return { step, position };
    });
  }

  return (step) => {
    const inBar = step % BAR_STEPS;
    const bar = Math.floor(step / BAR_STEPS);
    if (step % (BAR_STEPS * BARS_PER_TUNE) === 0) tune = newTune();
    return [...(inBar === 0 ? chordNotes(CHORDS[bar % CHORDS.length]) : []), ...melodyNotes(tune, bar % BARS_PER_TUNE, inBar)];
  };
}

const chordNotes = (chord) => [
  ...chord.slice(1).map((midi) => ({ instrument: 'pad', midi, level: 0.019, seconds: BAR_STEPS * STEP_SECONDS * 1.7, delay: 0 })),
  ...chord.map((midi, finger) => ({ instrument: 'piano', midi, level: 0.038, seconds: 6, delay: finger * STRUM_SECONDS })),
  { instrument: 'bass', midi: chord[0] - OCTAVE, level: 0.088, seconds: 1.8, delay: 0 },
];

/** The tune, a rest, the tune a bit lower and a long note to close. Then the same, but a bit higher. */
function melodyNotes(tune, bar, inBar) {
  const isAnswer = bar >= 4;
  const part = bar % 4;
  if (part === 3) return inBar === 0 ? [melodyNote(isAnswer ? 2 : 3, 3)] : [];
  if (part === 1) return [];
  const shift = part === 0 ? 0 : (isAnswer ? 1 : -1);
  return tune.filter(({ step }) => step === inBar).map(({ position }) => melodyNote(position + shift, 2));
}

const melodyNote = (position, seconds) =>
  ({ instrument: 'piano', midi: SCALE[Math.max(0, Math.min(SCALE.length - 1, position))], level: 0.063, seconds, delay: 0 });
