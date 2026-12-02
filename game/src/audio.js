// audio.js — every sound is synthesized with WebAudio. No audio files.
// One job: bleeps, splashes and the little garden tune.

let ctx = null;
let musicTimer = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function setMuted(m) {
  muted = m;
  if (m) stopMusic();
}

export function isMuted() {
  return muted;
}

export function sfxPlant() {
  tone(320, 0.12, 'triangle', 0.15);
  tone(480, 0.1, 'triangle', 0.12, 0.06);
}

export function sfxWater() {
  tone(900, 0.18, 'sine', 0.1, 0, 300);
  tone(700, 0.15, 'sine', 0.08, 0.08, 250);
}

export function sfxHarvest() {
  tone(660, 0.1, 'triangle', 0.16);
  tone(880, 0.12, 'triangle', 0.16, 0.07);
  tone(1320, 0.16, 'triangle', 0.12, 0.14);
}

export function sfxCoin() {
  tone(988, 0.09, 'square', 0.07);
  tone(1319, 0.14, 'square', 0.07, 0.07);
}

export function sfxError() {
  tone(160, 0.15, 'sawtooth', 0.08, 0, 110);
}

export function sfxDay() {
  tone(523, 0.12, 'triangle', 0.12);
  tone(659, 0.12, 'triangle', 0.12, 0.1);
  tone(784, 0.2, 'triangle', 0.12, 0.2);
}

export function sfxPest() {
  tone(220, 0.1, 'sawtooth', 0.07, 0, 330);
  tone(180, 0.12, 'sawtooth', 0.07, 0.09, 260);
}

// A slow pentatonic garden tune: one soft note every 420 ms, cycling.
const TUNE = [523, 587, 659, 784, 880, 784, 659, 587, 523, 440, 523, 659];
export function startMusic() {
  if (musicTimer || muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  let i = 0;
  musicTimer = setInterval(() => {
    if (muted) return;
    tone(TUNE[i % TUNE.length], 0.5, 'sine', 0.045);
    if (i % 4 === 0) tone(TUNE[i % TUNE.length] / 2, 0.6, 'sine', 0.03);
    i += 1;
  }, 420);
}

export function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
