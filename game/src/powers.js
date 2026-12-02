// powers.js — falling lettered boon capsules, catching, boon timers (max 3 active),
// LANCE bolts fired straight up, and TWIN ORB splitting.
import { BOON_DEFS, PADDLE_Y, MAX_BOONS } from './config.js';
import { makeBall } from './ball.js';

const TYPES = ['SPAN', 'MAGNET', 'LANCE', 'TWIN'];

export function maybeDropCapsule(G, x, y) {
  if (G.rng() > 0.17) return;
  const type = TYPES[Math.floor(G.rng() * TYPES.length)];
  spawnCapsule(G, type, x, y);
}

export function spawnCapsule(G, type, x, y) {
  G.capsules.push({ type, x, y, vy: 165, r: 15, letter: BOON_DEFS[type].letter, color: BOON_DEFS[type].color });
}

export function activeBoonCount(G) {
  return ['SPAN', 'MAGNET', 'LANCE'].reduce((n, k) => n + (G.boons[k] > 0 ? 1 : 0), 0);
}

export function activateBoon(G, type) {
  if (type === 'TWIN') {
    if (G.balls.length < 2) {
      const b = G.balls[0];
      if (b) G.balls.push(makeBall(b.x, b.y, -Math.PI / 3, (b.speed / 430)));
    }
    return;
  }
  if (G.boons[type] <= 0 && activeBoonCount(G) >= MAX_BOONS) return; // cap: 3 active at once
  G.boons[type] = BOON_DEFS[type].seconds;
}

export function stepPowers(G, dt) {
  for (const k of ['SPAN', 'MAGNET', 'LANCE']) if (G.boons[k] > 0) G.boons[k] = Math.max(0, G.boons[k] - dt);
  // Capsules fall; caught on the keel, lost below the floor.
  for (const cap of G.capsules) {
    cap.y += cap.vy * dt;
    if (cap.y + cap.r >= PADDLE_Y && cap.y < PADDLE_Y + 26 && Math.abs(cap.x - G.paddle.x) <= G.paddle.w / 2 + cap.r) {
      cap.caught = true; activateBoon(G, cap.type); G.events.push('boon');
      G.floaters.push({ x: cap.x, y: PADDLE_Y - 26, text: cap.type + '!', color: cap.color, life: 1.1, big: false });
    }
    if (cap.y > 736) cap.caught = true;
  }
  G.capsules = G.capsules.filter((c) => !c.caught);
  // LANCE: straight bolts upward while the timer lasts.
  if (G.boons.LANCE > 0) {
    G.lanceIn -= dt;
    if (G.lanceIn <= 0) { G.lanceIn = 0.3; G.bolts.push({ x: G.paddle.x, y: PADDLE_Y - 14, vy: -760, alive: true }); }
  }
  for (const bolt of G.bolts) bolt.y += bolt.vy * dt;
  G.bolts = G.bolts.filter((b) => b.alive && b.y > 60);
}
