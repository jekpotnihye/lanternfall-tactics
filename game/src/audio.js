'use strict';
/* Original WebAudio synth: soft plucks, swings, a drowned bell. No audio files. */
let audioCtx = null, masterGain = null, musicTimer = 0, musicStep = 0;
function ensureAudio(G) {
  if (audioCtx || typeof window === 'undefined' || !window.AudioContext) return;
  try {
    audioCtx = new window.AudioContext();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = G && G.muted ? 0 : 0.5;
    masterGain.connect(audioCtx.destination);
  } catch (e) { audioCtx = null; }
}
function tone(freq, dur, type, vol, slideTo, delay) {
  if (!audioCtx || !masterGain) return;
  const t0 = audioCtx.currentTime + (delay || 0);
  const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
  osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(vol || 0.15, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(masterGain);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noiseBurst(dur, vol, freq) {
  if (!audioCtx) return;
  const n = Math.floor(audioCtx.sampleRate * dur);
  const buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = audioCtx.createBufferSource(); src.buffer = buf;
  const filter = audioCtx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq || 900;
  const g = audioCtx.createGain(); g.gain.value = vol || 0.12;
  src.connect(filter); filter.connect(g); g.connect(masterGain); src.start();
}
LF.playSound = function (G, name) {
  if (!G || G.muted || G.shotMode) return;
  ensureAudio(G);
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  switch (name) {
    case 'select': tone(660, 0.08, 'triangle', 0.08); break;
    case 'step': tone(180, 0.06, 'sine', 0.05, 120); break;
    case 'swing': noiseBurst(0.12, 0.10, 1400); break;
    case 'shoot': tone(920, 0.14, 'triangle', 0.09, 420); break;
    case 'hit': noiseBurst(0.14, 0.16, 500); tone(140, 0.16, 'sine', 0.16, 70); break;
    case 'slam': tone(90, 0.35, 'sine', 0.28, 45); noiseBurst(0.25, 0.18, 300); break;
    case 'boom': tone(120, 0.4, 'sawtooth', 0.12, 50); noiseBurst(0.35, 0.16, 700); break;
    case 'heal': tone(523, 0.22, 'sine', 0.10); tone(784, 0.3, 'sine', 0.10, null, 0.12); break;
    case 'drain': tone(700, 0.35, 'sine', 0.10, 220); break;
    case 'bell': tone(196, 1.4, 'sine', 0.22); tone(294, 1.1, 'sine', 0.10, null, 0.02); tone(392, 0.8, 'sine', 0.06, null, 0.04); break;
    case 'fall': tone(330, 0.4, 'triangle', 0.12, 110); break;
    case 'victory': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, null, i * 0.14)); break;
    case 'defeat': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.11, null, i * 0.2)); break;
    case 'turn': tone(880, 0.09, 'triangle', 0.06); break;
  }
};
/* Gentle pentatonic lantern-pluck loop under the battle. */
LF.updateMusic = function (G, dt) {
  if (!audioCtx || G.muted || G.shotMode || G.mode !== 'battle') return;
  musicTimer -= dt;
  if (musicTimer <= 0) {
    musicTimer = 0.62;
    const scale = [262, 294, 330, 392, 440, 523, 587, 659];
    const pattern = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, 1];
    tone(scale[pattern[musicStep % pattern.length]], 0.5, 'triangle', 0.035);
    if (musicStep % 8 === 0) tone(131, 1.6, 'sine', 0.045);
    musicStep++;
  }
};
LF.toggleMute = function (G) {
  G.muted = !G.muted;
  if (masterGain) masterGain.gain.value = G.muted ? 0 : 0.5;
};
