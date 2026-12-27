import { STEP_SECONDS, createComposer } from './musicComposer.js';

const KEY = 'workshop-music';
const FADE_SECONDS = 0.4;
// Notes are booked a bit before they sound, so that a busy phone does not delay them.
const BOOKING_MS = 100;
const BOOKED_SECONDS = 0.5;
const REVERB_SECONDS = 2.8;

let audio;
let output;
let isWanted = false;
let booking;
let nextStepAt = 0;
let step = 0;
let isOnWithoutStorage = true;
const notesAt = createComposer();

export function isMusicOn(openStorage = () => localStorage) {
  try {
    return openStorage().getItem(KEY) !== 'off';
  } catch {
    return isOnWithoutStorage;
  }
}

export function saveMusicOn(isOn, openStorage = () => localStorage) {
  try {
    openStorage().setItem(KEY, isOn ? 'on' : 'off');
  } catch {
    isOnWithoutStorage = isOn;
  }
}

/** Fades the music in or out. It waits for `unlockMusic`, and goes on from where it was. */
export function setMusicPlaying(isPlaying) {
  isWanted = isPlaying;
  if (!audio) return;
  output.gain.setTargetAtTime(isWanted ? 1 : 0, audio.currentTime, FADE_SECONDS);
  clearInterval(booking);
  if (isWanted) booking = setInterval(bookNotes, BOOKING_MS);
}

/** `context` is an AudioContext that a tap has unlocked. */
export function unlockMusic(context) {
  if (audio) return;
  audio = context;
  output = createOutput();
  setMusicPlaying(isWanted);
}

function bookNotes() {
  if (audio.state !== 'running') return;
  nextStepAt = Math.max(nextStepAt, audio.currentTime + 0.05);
  for (; nextStepAt < audio.currentTime + BOOKED_SECONDS; nextStepAt += STEP_SECONDS) {
    for (const note of notesAt(step)) playNote(note, nextStepAt + note.delay);
    step += 1;
  }
}

function playNote({ instrument, midi, level, seconds }, at) {
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  if (instrument === 'pad') {
    for (const detune of [-5, 5]) playTone({ type: 'triangle', frequency, detune, level, attack: seconds * 0.26, seconds, at });
  } else if (instrument === 'piano') {
    playTone({ frequency, level, seconds, at });
    playTone({ frequency: frequency * 2, level: level * 0.16, seconds: seconds * 0.6, at });
  } else {
    // Phones hardly play low notes, so the bass carries its octave too.
    playTone({ frequency, level, attack: 0.03, seconds, at });
    playTone({ frequency: frequency * 2, level: level * 0.3, attack: 0.03, seconds, at });
  }
}

function playTone({ type = 'sine', frequency, detune = 0, level, attack = 0.012, seconds, at }) {
  const oscillator = new OscillatorNode(audio, { type, frequency, detune });
  const gain = new GainNode(audio, { gain: 0 });
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  oscillator.connect(gain).connect(output);
  oscillator.start(at);
  oscillator.stop(at + seconds);
}

/** A volume that starts silent, followed by a soft filter and some reverb. */
function createOutput() {
  const volume = new GainNode(audio, { gain: 0 });
  const softness = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 2600, Q: 0.5 });
  const reverb = new ConvolverNode(audio, { buffer: createEcho() });
  volume.connect(softness).connect(audio.destination);
  volume.connect(reverb).connect(new GainNode(audio, { gain: 0.4 })).connect(softness);
  return volume;
}

/** Noise that dies away sounds like a room. */
function createEcho() {
  const length = Math.round(REVERB_SECONDS * audio.sampleRate);
  const echo = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: audio.sampleRate });
  for (const channel of [0, 1]) {
    const samples = echo.getChannelData(channel);
    for (let index = 0; index < length; index += 1) samples[index] = (Math.random() * 2 - 1) * (1 - index / length) ** 2.6;
  }
  return echo;
}
