// Verdant Gambit — tiny WebAudio chimes, no audio files.
let ctx = null;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.08) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + at);
  osc.stop(ctx.currentTime + at + dur + 0.02);
}

export function playSound(kind) {
  if (!ensureAudio()) return;
  if (kind === 'card') { tone(520, 0, 0.12, 'triangle'); tone(780, 0.05, 0.14, 'triangle'); }
  else if (kind === 'hit') { tone(180, 0, 0.18, 'square', 0.05); tone(120, 0.04, 0.2, 'square', 0.04); }
  else if (kind === 'shield') tone(340, 0, 0.2, 'sine');
  else if (kind === 'win') [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle'));
  else if (kind === 'lose') [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.35, 'sine'));
  else tone(440, 0, 0.1, 'triangle');
}
