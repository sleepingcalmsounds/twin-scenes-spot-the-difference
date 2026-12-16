// audio.js — tiny WebAudio synth for game feedback. No audio files.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, duration, type = "sine", volume = 0.16) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export function playFind(combo) {
  const base = 620 + Math.min(combo, 8) * 45;
  tone(base, 0, 0.14, "sine", 0.18);
  tone(base * 1.5, 0.07, 0.2, "sine", 0.16);
}

export function playMiss() {
  tone(150, 0, 0.22, "sawtooth", 0.1);
  tone(110, 0.05, 0.24, "sawtooth", 0.09);
}

export function playHint() {
  tone(880, 0, 0.16, "triangle", 0.14);
  tone(1174, 0.1, 0.22, "triangle", 0.12);
}

export function playClick() {
  tone(520, 0, 0.07, "triangle", 0.1);
}

export function playWin() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.32, "triangle", 0.17));
  tone(1318, 0.5, 0.45, "sine", 0.15);
}

export function playLose() {
  [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.3, "triangle", 0.14));
}
