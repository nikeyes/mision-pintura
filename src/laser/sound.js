let audio;
let noise;

// Mobile browsers only allow sound that is unlocked from a tap.
export function unlockSound() {
  audio ??= new AudioContext();
  audio.resume();
  if (noise) return;
  noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  noise.getChannelData(0).forEach((_, index, samples) => { samples[index] = Math.random() * 2 - 1; });
}

const SHOTS = {
  pulse() {
    sweep({ type: 'sawtooth', from: 1500, to: 180, seconds: 0.16, volume: 0.16 });
    hiss({ from: 5000, to: 600, seconds: 0.12, volume: 0.2 });
  },
  rapid() {
    sweep({ type: 'square', from: 1100, to: 320, seconds: 0.07, volume: 0.1 });
    hiss({ from: 7000, to: 1800, seconds: 0.06, volume: 0.16 });
  },
  sniper() {
    sweep({ type: 'sawtooth', from: 2600, to: 60, seconds: 0.5, volume: 0.22 });
    sweep({ type: 'sine', from: 160, to: 35, seconds: 0.45, volume: 0.5 });
    hiss({ from: 8000, to: 200, seconds: 0.5, volume: 0.3 });
  },
};
export const playShot = (weapon) => SHOTS[weapon]();
/** Over the shot, higher and higher until the last one. */
export const playLowShot = (left) => sweep({ type: 'triangle', from: 2400 - left * 130, to: 2100 - left * 130, seconds: 0.07, volume: 0.2 });
export function playRunOut() {
  sweep({ type: 'square', from: 240, to: 70, seconds: 0.2, volume: 0.2 });
  hiss({ from: 2600, to: 500, seconds: 0.1, volume: 0.35 });
}
export const playEmpty = () => sweep({ type: 'square', from: 180, to: 140, seconds: 0.05, volume: 0.08 });
export function playReload() {
  hiss({ from: 900, to: 3500, seconds: 0.12, volume: 0.16 });
  sweep({ type: 'sine', from: 180, to: 900, seconds: 0.5, volume: 0.1, wait: 0.12 });
}
export const playReady = () => hiss({ from: 4200, to: 1500, seconds: 0.07, volume: 0.3 });
export const playHit = () => sweep({ type: 'triangle', from: 1900, to: 1300, seconds: 0.06, volume: 0.3 });
export function playCritical() {
  playHit();
  sweep({ type: 'triangle', from: 2900, to: 2300, seconds: 0.12, volume: 0.35, wait: 0.05 });
}
export function playHurt() {
  sweep({ type: 'sine', from: 210, to: 60, seconds: 0.22, volume: 0.6 });
  hiss({ from: 1400, to: 200, seconds: 0.18, volume: 0.3 });
}
export const playShieldBreak = () => hiss({ from: 9000, to: 900, seconds: 0.4, volume: 0.35 });
export function playKill() {
  [392, 587, 880].forEach((note, index) => sweep({ type: 'sawtooth', from: note, to: note, seconds: 0.16, volume: 0.1, wait: index * 0.07 }));
}
export const playDown = () => sweep({ type: 'sawtooth', from: 420, to: 45, seconds: 1, volume: 0.25 });
export const playTick = () => sweep({ type: 'square', from: 660, to: 660, seconds: 0.06, volume: 0.08 });
export const playStart = () => sweep({ type: 'sawtooth', from: 330, to: 990, seconds: 0.45, volume: 0.14 });

function sweep({ type, from, to, seconds, volume, wait = 0 }) {
  const oscillator = audio.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, audio.currentTime + wait);
  oscillator.frequency.exponentialRampToValueAtTime(to, audio.currentTime + wait + seconds);
  play(oscillator, oscillator, { seconds, volume, wait });
}

function hiss({ from, to, seconds, volume, wait = 0 }) {
  const source = audio.createBufferSource();
  source.buffer = noise;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(from, audio.currentTime + wait);
  filter.frequency.exponentialRampToValueAtTime(to, audio.currentTime + wait + seconds);
  play(source, source.connect(filter), { seconds, volume, wait });
}

function play(source, output, { seconds, volume, wait }) {
  const startsAt = audio.currentTime + wait;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(volume, startsAt);
  gain.gain.exponentialRampToValueAtTime(0.001, startsAt + seconds);
  output.connect(gain).connect(audio.destination);
  source.start(startsAt);
  source.stop(startsAt + seconds);
}
