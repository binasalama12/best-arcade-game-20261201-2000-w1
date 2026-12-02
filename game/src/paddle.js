// paddle.js — the keel: mouse and arrow/WASD movement, SPAN dynamic width, field clamping.
import { W, PADDLE_W, PADDLE_SPEED } from './config.js';

export function makePaddle() {
  return { x: W / 2, w: PADDLE_W, baseW: PADDLE_W };
}

export function stepPaddle(G, input, dt) {
  const p = G.paddle;
  p.w = G.boons.SPAN > 0 ? p.baseW * 1.65 : p.baseW;
  if (input.mouseX !== null && input.mouseX !== undefined) p.x = input.mouseX;
  if (input.left) p.x -= PADDLE_SPEED * dt;
  if (input.right) p.x += PADDLE_SPEED * dt;
  const half = p.w / 2;
  if (p.x < half) p.x = half;
  if (p.x > W - half) p.x = W - half;
}

// Screenshot autopilot: chase the lowest descending orb.
export function autopilot(G, dt) {
  // Keep the SPAN width live here too: shot mode skips stepPaddle, and a staged
  // SPAN boon must visibly widen the keel in the escalation screenshot.
  G.paddle.w = G.boons.SPAN > 0 ? G.paddle.baseW * 1.65 : G.paddle.baseW;
  let target = G.paddle.x, best = -Infinity;
  for (const b of G.balls) if (b.alive && b.y > best) { best = b.y; target = b.x; }
  const dx = target - G.paddle.x;
  const step = Math.sign(dx) * Math.min(Math.abs(dx), 900 * dt);
  G.paddle.x += step;
  const half = G.paddle.w / 2;
  if (G.paddle.x < half) G.paddle.x = half;
  if (G.paddle.x > W - half) G.paddle.x = W - half;
}
