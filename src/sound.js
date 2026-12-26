let audio;

// Mobile browsers only allow sound that is unlocked from a tap.
export function unlockSound() {
  audio ??= new AudioContext();
  audio.resume();
}

export const playPop = () => sweep({ type: 'sine', from: 280, to: 720, seconds: 0.09, volume: 0.3 });
export const playSplat = () => sweep({ type: 'triangle', from: 520, to: 90, seconds: 0.22, volume: 0.35 });
export const playEscape = () => {
  sweep({ type: 'sawtooth', from: 500, to: 900, seconds: 0.25, volume: 0.12 });
  setTimeout(sweep, 200, { type: 'sine', from: 1400, to: 300, seconds: 1.2, volume: 0.3 });
};
export const playPuff = () => sweep({ type: 'sine', from: 150, to: 600, seconds: 1.3, volume: 0.3 });
export const playSpit = () => sweep({ type: 'sawtooth', from: 700, to: 120, seconds: 0.3, volume: 0.2 });
export const playRoar = () => sweep({ type: 'sawtooth', from: 160, to: 45, seconds: 1.2, volume: 0.3 });
export const playBurst = () => {
  sweep({ type: 'sine', from: 200, to: 900, seconds: 0.2, volume: 0.3 });
  setTimeout(sweep, 200, { type: 'triangle', from: 400, to: 40, seconds: 0.4, volume: 0.5 });
  setTimeout(sweep, 300, { type: 'square', from: 784, to: 1047, seconds: 0.2, volume: 0.1 });
};
export const playVictory = () =>
  [523, 659, 784, 1047].forEach((note, index) =>
    setTimeout(sweep, index * 90, { type: 'square', from: note, to: note, seconds: 0.2, volume: 0.12 }));

function sweep({ type, from, to, seconds, volume }) {
  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, now);
  oscillator.frequency.exponentialRampToValueAtTime(to, now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + seconds);
}
