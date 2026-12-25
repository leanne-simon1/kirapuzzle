import { state } from './store.js';

let audio = null;
// Phones only allow sound after a touch.
addEventListener('pointerdown', () => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!audio && Audio) audio = new Audio();
  if (audio?.state === 'suspended') audio.resume();
}, { capture: true });

function tone(freq, start = 0, length = 0.16, volume = 0.09, type = 'sine') {
  if (!audio || !state.sound) return;
  const t = audio.currentTime + start;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

// A pentatonic scale: any order of tiles sounds like a tune.
const SCALE = [0, 2, 4, 7, 9];
const note = (i) => 262 * 2 ** ((SCALE[i % 5] + 12 * Math.floor(i / 5)) / 12);

export const sound = {
  note: (i) => tone(note(i), 0, 0.34, 0.1, 'triangle'),
  tap: () => tone(520, 0, 0.05, 0.03),
  good: () => [6, 8].forEach((n, i) => tone(note(n), i * 0.08, 0.2)),
  miss: () => [3, 1].forEach((n, i) => tone(note(n) / 1.5, i * 0.12, 0.22, 0.07)),
  win: () => [5, 7, 8, 10].forEach((n, i) => tone(note(n), i * 0.11, 0.32, 0.09, 'triangle')),
  speckle: (i) => tone(note(4 + (i % 9)), 0, 0.12, 0.06, 'triangle'),
  crack: () => tone(170, 0, 0.09, 0.14, 'square'),
  hatch: () => [5, 7, 9, 10, 12, 14].forEach((n, i) => tone(note(n), i * 0.09, 0.4, 0.09, 'triangle')),
};
