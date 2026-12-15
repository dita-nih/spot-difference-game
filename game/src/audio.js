// audio.js — procedural WebAudio sound effects. No audio files: every sound
// is synthesized from oscillators so the game stays fully offline.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, start, dur, type = 'sine', gain = 0.16) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

// Found chime: pitch climbs with the streak so combos feel rewarding.
export function playFind(streak = 0) {
  const base = 523 * Math.pow(2, Math.min(streak, 8) / 12);
  tone(base, 0, 0.16, 'sine', 0.18);
  tone(base * 1.5, 0.06, 0.2, 'sine', 0.14);
}

export function playWrong() {
  tone(150, 0, 0.22, 'sawtooth', 0.1);
  tone(110, 0.05, 0.24, 'sawtooth', 0.08);
}

export function playHint() {
  tone(880, 0, 0.12, 'triangle', 0.12);
  tone(1175, 0.09, 0.16, 'triangle', 0.1);
}

export function playTick() { tone(1050, 0, 0.05, 'square', 0.05); }

export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.16));
  tone(1319, 0.48, 0.5, 'sine', 0.14);
}

export function playLose() {
  [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.3, 'triangle', 0.13));
}

export function playClick() { tone(660, 0, 0.06, 'triangle', 0.08); }
