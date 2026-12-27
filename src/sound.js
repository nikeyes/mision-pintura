import { loadOnce } from './loadOnce.js';

// The recordings of a sound share its name, like `shot-1.mp3` and `shot-2.mp3`. MP3 plays on every phone.
// The files already have the right volume, low enough to sound several at once.
const FILES = import.meta.glob('./sounds/*.mp3', { eager: true, query: '?url', import: 'default' });
const PITCH_CHANGE = 0.06;

let audio;
const pickers = {};

/** Mobile browsers only allow sound that is unlocked from a tap. Returns the AudioContext. */
export function unlockSound() {
  if (!audio) {
    audio = new AudioContext();
    document.addEventListener('visibilitychange', () => (document.hidden ? audio.suspend() : audio.resume()));
  }
  audio.resume();
  loadSounds().catch(console.error);
  return audio;
}

export const playShot = () => play('shot', changedPitch());
export const playHit = () => play('hit', changedPitch());
export const playSlimed = () => play('slimed', changedPitch());
export const playSwell = () => play('swell', changedPitch());
export const playSpit = () => play('spit', changedPitch());
export const playEscape = () => play('escape', changedPitch());
export const playBoss = () => play('boss', changedPitch());
export const playBurst = () => play('burst', changedPitch());
export const playGiggle = () => play('giggle', changedPitch());
export const playQuack = () => play('quack', changedPitch());
export const playLanding = () => play('landing', changedPitch());
export const playTick = () => play('tick');
export const playTap = () => play('tap');
export const playAppear = () => play('appear');
export const playPrize = () => play('prize');
export const playVictory = () => play('victory');

const loadSounds = loadOnce(async () => {
  const recordings = await Promise.all(Object.entries(FILES).map(async ([path, url]) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return { name: path.match(/([a-z]+)(-\d+)?\.mp3$/)[1], buffer: await audio.decodeAudioData(await response.arrayBuffer()) };
  }));
  for (const { name } of recordings) {
    pickers[name] = createPicker(recordings.filter((recording) => recording.name === name).map(({ buffer }) => buffer));
  }
});

function play(name, playbackRate = 1) {
  // Sounds started while the phone has the audio paused would all come out together later.
  if (!pickers[name] || audio.state !== 'running') return;
  const source = new AudioBufferSourceNode(audio, { buffer: pickers[name](), playbackRate });
  source.connect(audio.destination);
  source.start();
}

/** A bit higher or lower each time, so that a sound heard many times tires less. */
const changedPitch = () => 1 + (Math.random() * 2 - 1) * PITCH_CHANGE;

/** Picks at random, but never the same option twice in a row if there are more. */
export function createPicker(options) {
  let last;
  return () => {
    const others = options.length > 1 ? options.filter((option) => option !== last) : options;
    last = others[Math.floor(Math.random() * others.length)];
    return last;
  };
}
