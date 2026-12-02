// audio.js — light procedural WebAudio beeps: bounce, break, boon, descent warning, game over.
// No external files; the context only starts after the first user interaction.
let ctx = null;
let unlocked = false;

export function unlockAudio() {
  unlocked = true;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { /* audio is optional */ }
}

function beep(freq, dur, type = 'square', vol = 0.05, slide = 0) {
  if (!unlocked || !ctx) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* ignore */ }
}

export function sfx(name) {
  if (name === 'wall') beep(220, 0.05, 'square', 0.03);
  else if (name === 'paddle') beep(330, 0.06, 'square', 0.045);
  else if (name === 'hit') beep(520, 0.05, 'triangle', 0.05);
  else if (name === 'break') beep(740, 0.09, 'triangle', 0.06, 260);
  else if (name === 'core') { beep(880, 0.16, 'sawtooth', 0.06, 520); beep(1320, 0.2, 'triangle', 0.05, 300); }
  else if (name === 'boon') { beep(660, 0.08, 'square', 0.05); setTimeout(() => beep(990, 0.1, 'square', 0.05), 60); }
  else if (name === 'warn') beep(180, 0.14, 'sawtooth', 0.06);
  else if (name === 'life') beep(300, 0.25, 'sawtooth', 0.06, -180);
  else if (name === 'over') { beep(392, 0.2, 'triangle', 0.06); setTimeout(() => beep(262, 0.2, 'triangle', 0.06), 160); setTimeout(() => beep(156, 0.42, 'triangle', 0.07), 330); }
  else if (name === 'round') { beep(587, 0.09, 'square', 0.05); setTimeout(() => beep(880, 0.12, 'square', 0.05), 80); }
}
