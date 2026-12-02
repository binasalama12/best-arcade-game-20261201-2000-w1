// main.js — fixed-step 60 Hz loop, sharp canvas resizing, and ?shot= mode entry.
import { createGame, stepGame, startPlay } from './gamecore.js';
import { render } from './render.js';
import { makeInput } from './input.js';
import { autopilot } from './paddle.js';
import { stageShot } from './shots.js';
import { unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 11) || 11;
const shot = params.get('shot');

const G = createGame(seed);
const input = makeInput(canvas);

if (shot) {
  stageShot(G, shot);
  if (shot === 'over') G.screen = 'over';
} else {
  G.screen = 'title';
}

window.addEventListener('pointerdown', unlockAudio, { once: false });
window.addEventListener('keydown', unlockAudio, { once: false });

const STEP = 1 / 60;
let acc = 0, last = performance.now();
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    if (input.pausePressed) { if (G.screen === 'play') G.paused = !G.paused; input.pausePressed = false; }
    if (shot) autopilot(G, STEP);
    stepGame(G, input, STEP, !!shot);
    input.startPressed = false;
    acc -= STEP;
  }
  render(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
