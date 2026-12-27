import { loadOnce } from './loadOnce.js';

// Names like `shot-1.mp3`: the recordings of a sound share its name. MP3 plays on every phone.
const FILES = import.meta.glob('./sounds/*.mp3', { eager: true, query: '?url', import: 'default' });
const PITCH_CHANGE = 0.08;

let audio;
let output;
const pickers = {};

/** Mobile browsers only allow sound that is unlocked from a tap. Returns the AudioContext. */
export function unlockSound() {
  if (!audio) {
    audio = new AudioContext();
    output = createLimiter(audio);
    document.addEventListener('visibilitychange', () => (document.hidden ? audio.suspend() : audio.resume()));
  }
  audio.resume();
  loadSounds().catch(console.error);
  return audio;
}

export const playShot = () => play('shot', 0.6);
export const playHit = () => play('hit', 0.6);
export const playSlimed = () => play('slimed', 0.9);
export const playSwell = () => play('swell', 0.8);
export const playSpit = () => play('spit', 0.7);
export const playEscape = () => play('escape', 0.6);
export const playBoss = () => play('boss', 0.9);
export const playBurst = () => play('burst', 0.9);
export const playGiggle = () => play('giggle', 0.6);
export const playLanding = () => play('landing', 0.4);
export const playTick = () => play('tick', 0.5);
export const playTap = () => play('tap', 0.5);
export const playAppear = () => play('appear', 0.7);
export const playPrize = () => play('prize', 0.7);
export const playVictory = () => play('victory', 0.8);

const loadSounds = loadOnce(async () => {
  const recordings = await Promise.all(Object.entries(FILES).map(async ([path, url]) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return { name: path.match(/([a-z]+)(-\d+)?\.mp3$/)[1], buffer: await audio.decodeAudioData(await response.arrayBuffer()) };
  }));
  for (const { name } of recordings) {
    const buffers = recordings.filter((recording) => recording.name === name).map(({ buffer }) => buffer);
    pickers[name] = { pick: createPicker(buffers), isVaried: buffers.length > 1 };
  }
});

function play(name, volume) {
  // Sounds started while the phone has the audio paused would all come out together later.
  if (!pickers[name] || audio.state !== 'running') return;
  const { pick, isVaried } = pickers[name];
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  source.buffer = pick();
  if (isVaried) source.playbackRate.value = 1 + (Math.random() * 2 - 1) * PITCH_CHANGE;
  gain.gain.value = volume;
  source.connect(gain).connect(output);
  source.start();
}

/** Picks at random, but never the same option twice in a row if there are more. */
export function createPicker(options) {
  let last;
  return () => {
    const others = options.length > 1 ? options.filter((option) => option !== last) : options;
    last = others[Math.floor(Math.random() * others.length)];
    return last;
  };
}

/** Keeps many sounds at once from distorting. */
function createLimiter(context) {
  const limiter = new DynamicsCompressorNode(context, { threshold: -10, knee: 6, ratio: 20, attack: 0.002, release: 0.15 });
  limiter.connect(context.destination);
  return limiter;
}
