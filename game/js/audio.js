// audio.js — every sound is synthesized with WebAudio: whistle, kick thump,
// post clang, tackle crunch and a crowd that swells when a goal goes in.
// No audio files, so the game plays offline from its own folder.

let ctx = null;
let crowdGain = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  startCrowdBed();
}

function startCrowdBed() {
  // Looping filtered noise = a stadium murmuring under the match.
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 520;
  filter.Q.value = 0.45;
  crowdGain = ctx.createGain();
  crowdGain.gain.value = 0.05;
  src.connect(filter).connect(crowdGain).connect(ctx.destination);
  src.start();
}

export function crowdSwell(big) {
  if (!ctx || !crowdGain) return;
  const t = ctx.currentTime;
  crowdGain.gain.cancelScheduledValues(t);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
  crowdGain.gain.linearRampToValueAtTime(big ? 0.34 : 0.16, t + 0.18);
  crowdGain.gain.exponentialRampToValueAtTime(0.05, t + (big ? 3.2 : 1.4));
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, filterFreq) {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export const sfx = {
  kick(power) { noiseBurst(0.09, 0.12 + power * 0.2, 900); tone(120, 0.1, 'sine', 0.16, 55); },
  pass() { noiseBurst(0.06, 0.08, 1100); },
  tackle() { noiseBurst(0.14, 0.18, 500); },
  post() { tone(1420, 0.5, 'triangle', 0.12, 1380); tone(2130, 0.34, 'sine', 0.06); },
  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      setTimeout(() => tone(2350, 0.22, 'square', 0.045, 2280), i * 300);
    }
  },
  goal() {
    crowdSwell(true);
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.11), i * 110));
  },
  concede() {
    crowdSwell(false);
    [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.09), i * 140));
  },
  ui() { tone(880, 0.07, 'sine', 0.06, 990); },
};
