let audio;

// Mobile browsers only allow sound that is unlocked from a tap.
export function unlockSound() {
  audio ??= new AudioContext();
  audio.resume();
}

export const playLaser = () => sweep({ type: 'sawtooth', from: 1400, to: 120, seconds: 0.18, volume: 0.15 });
export const playHit = () => sweep({ type: 'square', from: 300, to: 1200, seconds: 0.15, volume: 0.12 });
export const playPop = () => sweep({ type: 'sine', from: 280, to: 720, seconds: 0.09, volume: 0.3 });
export const playSplat = () => sweep({ type: 'triangle', from: 520, to: 90, seconds: 0.22, volume: 0.35 });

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
