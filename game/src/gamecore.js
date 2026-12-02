// gamecore.js — state machine and rules: screens, score, combo chain, lives, rounds,
// orb-cell collisions, SUN-CHAIN core explosions, descent pressure, floaters, game-over causes.
import { BALL_R, HEX_R, SCORE_CELL, SCORE_CORE, START_LIVES, PADDLE_Y } from './config.js';
import { mulberry32 } from './random.js';
import { buildField, descend, neighboursOf, lowestRowCells, touchesDanger, aliveCount } from './field.js';
import { makeBall, stepBall } from './ball.js';
import { makePaddle, stepPaddle } from './paddle.js';
import { maybeDropCapsule, stepPowers } from './powers.js';
import { sfx } from './audio.js';

export function createGame(seed) {
  const G = {
    seed, rng: mulberry32(seed),
    screen: 'title', paused: false, time: 0,
    score: 0, hi: 0, round: 1, lives: START_LIVES,
    cells: [], balls: [], paddle: makePaddle(),
    capsules: [], bolts: [], floaters: [],
    boons: { SPAN: 0, MAGNET: 0, LANCE: 0 }, lanceIn: 0,
    chain: 0, descentIn: 20, warned: false,
    overReason: '', events: [], serveIn: 0,
  };
  buildField(G);
  return G;
}

export function multiplier(G) {
  return Math.min(9, 1 + Math.floor(G.chain / 2));
}

export function serveOrb(G, angle = -Math.PI / 2.6) {
  const speedMul = Math.pow(1.06, G.round - 1);
  const ball = makeBall(G.paddle.x, PADDLE_Y - 26, angle, speedMul);
  G.balls = [ball];
  return ball;
}

export function startPlay(G) {
  G.score = 0; G.round = 1; G.lives = START_LIVES; G.chain = 0;
  G.boons = { SPAN: 0, MAGNET: 0, LANCE: 0 };
  G.capsules = []; G.bolts = []; G.floaters = [];
  G.rng = mulberry32(G.seed);
  buildField(G);
  G.screen = 'play';
  serveOrb(G);
}

export function setRound(G, round) {
  G.round = round;
  buildField(G);
}

// SUN-CHAIN lives here: a destroyed core explodes and damages every direct neighbour,
// and a neighbour core caught in the blast chains again (depth-capped for safety).
export function damageCell(G, cell, amount = 1, depth = 0) {
  if (!cell.alive) return;
  cell.hp -= amount;
  if (cell.hp > 0) { sfx('hit'); return; }
  cell.alive = false;
  const mult = multiplier(G);
  const isCore = cell.core;
  const gained = (isCore ? SCORE_CORE : SCORE_CELL) * mult;
  G.score += gained;
  if (G.score > G.hi) G.hi = G.score;
  G.chain += 1;
  G.floaters.push({
    x: cell.x, y: cell.y - 8, text: '+' + gained,
    color: isCore ? '#ffe9a8' : '#f5f0ff', life: isCore ? 2.6 : 1.5, big: isCore,
  });
  sfx(isCore ? 'core' : 'break');
  maybeDropCapsule(G, cell.x, cell.y);
  if (isCore && depth < 4) {
    for (const n of neighboursOf(G, cell)) damageCell(G, n, 1, depth + 1);
  }
}

function ballCellCollisions(G) {
  for (const ball of G.balls) {
    if (!ball.alive) continue;
    for (const cell of G.cells) {
      if (!cell.alive) continue;
      const dx = ball.x - cell.x, dy = ball.y - cell.y;
      const rr = HEX_R + BALL_R - 4;
      if (dx * dx + dy * dy < rr * rr) {
        // Reflect along the dominant axis of approach.
        if (Math.abs(dx) > Math.abs(dy)) ball.vx = dx > 0 ? Math.abs(ball.vx) : -Math.abs(ball.vx);
        else ball.vy = dy > 0 ? Math.abs(ball.vy) : -Math.abs(ball.vy);
        damageCell(G, cell, 1);
        break;
      }
    }
  }
}

function boltCollisions(G) {
  for (const bolt of G.bolts) {
    if (!bolt.alive) continue;
    for (const cell of G.cells) {
      if (!cell.alive) continue;
      if (Math.abs(bolt.x - cell.x) < HEX_R && bolt.y < cell.y + HEX_R && bolt.y > cell.y - HEX_R) {
        bolt.alive = false; damageCell(G, cell, 1); break;
      }
    }
  }
}

export function loseLife(G, reason) {
  G.lives -= 1;
  G.chain = 0;
  sfx('life');
  if (G.lives <= 0) { gameOver(G, reason); return; }
  serveOrb(G);
}

export function gameOver(G, reason) {
  G.screen = 'over';
  G.overReason = reason;
  if (G.score > G.hi) G.hi = G.score;
  sfx('over');
}

// One descent tick: drop the hive; if the lowest cells cross the danger line the hive
// has landed — lose a life and clear the bottom row so play can continue.
export function doDescent(G) {
  descend(G);
  if (G.cells.some((c) => c.alive && touchesDanger(c))) {
    for (const cell of lowestRowCells(G)) cell.alive = false;
    loseLife(G, 'THE HIVE LANDED');
  }
}

export function stepGame(G, input, dt, auto = false) {
  G.time += dt;
  G.events = [];
  if (G.screen === 'title') {
    if (input.startPressed) { startPlay(G); }
    return;
  }
  if (G.screen === 'over') {
    if (input.startPressed) { startPlay(G); }
    return;
  }
  if (G.paused) return;

  if (!auto) stepPaddle(G, input, dt);
  stepPowers(G, dt);

  for (const ball of [...G.balls]) {
    const events = stepBall(G, ball, dt);
    for (const ev of events) {
      if (ev === 'paddle') { G.chain = 0; sfx('paddle'); }
      else if (ev === 'wall') sfx('wall');
      else if (ev === 'lost') {
        const remaining = G.balls.filter((b) => b.alive);
        if (remaining.length === 0) loseLife(G, 'THE ORB WAS LOST');
      }
    }
  }
  G.balls = G.balls.filter((b) => b.alive);
  ballCellCollisions(G);
  boltCollisions(G);

  // Descent pressure.
  G.descentIn -= dt;
  if (G.descentIn <= 3 && !G.warned) { G.warned = true; sfx('warn'); }
  if (G.descentIn <= 0) { G.warned = false; doDescent(G); if (G.screen !== 'play') return; }

  // Floaters drift up and fade.
  for (const f of G.floaters) { f.y -= 26 * dt; f.life -= dt; }
  G.floaters = G.floaters.filter((f) => f.life > 0);

  // Round cleared: next hive is denser and the orb is faster.
  if (aliveCount(G) === 0 && G.screen === 'play') {
    G.round += 1; G.chain = 0;
    G.boons = { SPAN: 0, MAGNET: 0, LANCE: 0 };
    buildField(G); serveOrb(G); sfx('round');
  }
}
