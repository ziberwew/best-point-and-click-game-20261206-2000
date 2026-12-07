// Audio: tiny WebAudio synth, no files. Every sound is a few oscillators, made on first
// user gesture (browsers block audio before that) and silent when the context is absent.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
  const c = ensureAudio();
  if (!c || muted) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.08); },
  pickup() { tone(523, 0.12, 'sine', 0.12); tone(784, 0.18, 'sine', 0.1, 0.08); },
  unlock() { tone(392, 0.1, 'square', 0.06); tone(523, 0.14, 'square', 0.06, 0.1); tone(659, 0.2, 'square', 0.06, 0.2); },
  dial() { tone(440, 0.06, 'square', 0.07); },
  solve() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'sine', 0.12, i * 0.11));
  },
  wave() { tone(220, 0.5, 'sine', 0.05); tone(330, 0.6, 'sine', 0.04, 0.15); },
  error() { tone(180, 0.15, 'sawtooth', 0.05); },
};
