// ball.js — orb physics: motion, wall and paddle bounces (angle from impact point),
// magnet curving toward the keel, anti-stall minimum angles, and a fading trail.
import { W, HUD_H, BALL_R, BALL_SPEED, PADDLE_Y } from './config.js';

export function makeBall(x, y, angle, speedMul = 1) {
  const speed = BALL_SPEED * speedMul;
  return {
    x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    speed, trail: [], alive: true, stuck: 0,
  };
}

function enforceMinAngle(ball) {
  const sp = Math.hypot(ball.vx, ball.vy) || ball.speed;
  const minVy = sp * 0.34, minVx = sp * 0.2;
  if (Math.abs(ball.vy) < minVy) { ball.vy = (ball.vy < 0 ? -minVy : minVy); }
  if (Math.abs(ball.vx) < minVx) { ball.vx = (ball.vx < 0 ? -minVx : minVx); }
  const n = Math.hypot(ball.vx, ball.vy);
  ball.vx = (ball.vx / n) * sp; ball.vy = (ball.vy / n) * sp;
}

// Returns events: 'wall' | 'paddle' | 'lost' for the core to score/sound.
export function stepBall(G, ball, dt) {
  const events = [];
  // MAGNET boon: curve the orb gently toward the paddle centre while it descends.
  if (G.boons.MAGNET > 0 && ball.vy > 0) {
    const dx = G.paddle.x - ball.x;
    ball.vx += Math.sign(dx) * Math.min(Math.abs(dx), 260) * dt * 2.4;
    const n = Math.hypot(ball.vx, ball.vy); ball.vx = (ball.vx / n) * ball.speed; ball.vy = (ball.vy / n) * ball.speed;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.trail.unshift({ x: ball.x, y: ball.y });
  if (ball.trail.length > 9) ball.trail.pop();

  if (ball.x < BALL_R) { ball.x = BALL_R; ball.vx = Math.abs(ball.vx); events.push('wall'); }
  if (ball.x > W - BALL_R) { ball.x = W - BALL_R; ball.vx = -Math.abs(ball.vx); events.push('wall'); }
  if (ball.y < HUD_H + BALL_R) { ball.y = HUD_H + BALL_R; ball.vy = Math.abs(ball.vy); events.push('wall'); }

  const p = G.paddle;
  if (ball.vy > 0 && ball.y + BALL_R >= PADDLE_Y && ball.y < PADDLE_Y + 22 &&
      Math.abs(ball.x - p.x) <= p.w / 2 + BALL_R) {
    const t = Math.max(-1, Math.min(1, (ball.x - p.x) / (p.w / 2)));
    const ang = -Math.PI / 2 + t * 1.05; // impact point steers the rebound
    ball.vx = Math.cos(ang) * ball.speed; ball.vy = Math.sin(ang) * ball.speed;
    ball.y = PADDLE_Y - BALL_R;
    events.push('paddle');
  }
  enforceMinAngle(ball);
  if (ball.y - BALL_R > 720) { ball.alive = false; events.push('lost'); }
  return events;
}
