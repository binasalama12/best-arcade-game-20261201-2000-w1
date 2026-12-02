// shots.js — deterministic screenshot staging. Every scene is prepared through the game's
// own rule functions (setRound, damageCell, serveOrb, doDescent, spawnCapsule, activateBoon),
// never by painting a fake frame; the autopilot then plays the staged state live.
import { damageCell, serveOrb, setRound, doDescent, loseLife } from './gamecore.js';
import { spawnCapsule, activateBoon } from './powers.js';
import { makeBall } from './ball.js';

function destroyCell(G, cell) {
  if (cell && cell.alive) damageCell(G, cell, 99);
}

function sortedCells(G) {
  return G.cells.filter((c) => c.alive);
}

// Damage a spread of cells: every nth living cell, so the hive looks battle-worn, not striped.
function wearFormation(G, fraction, keepCores = true) {
  const cells = sortedCells(G);
  const step = Math.max(2, Math.round(1 / fraction));
  let destroyed = 0;
  for (let i = 0; i < cells.length; i += step) {
    const cell = cells[i];
    if (keepCores && cell.core) continue;
    destroyCell(G, cell); destroyed++;
  }
  return destroyed;
}

export function stageShot(G, name) {
  G.screen = 'play';
  G.hi = 0;
  if (name === 'play') {
    setRound(G, 2);
    wearFormation(G, 0.35);
    // Finish on a live chain so the combo readout is showing.
    const rest = sortedCells(G).filter((c) => !c.core);
    for (let i = 0; i < 5 && i < rest.length; i++) destroyCell(G, rest[rest.length - 1 - i]);
    G.balls = [makeBall(560, 330, -2.2, 1.06)];
    G.paddle.x = 520;
    spawnCapsule(G, 'SPAN', 700, 300);
    G.descentIn = 13;
  } else if (name === 'risk') {
    setRound(G, 3);
    wearFormation(G, 0.22);
    // Build a 12+ chain, ending on a sun-core so SUN-CHAIN blasts its neighbours
    // and the giant core floater is on screen.
    const plain = sortedCells(G).filter((c) => !c.core);
    for (let i = 0; i < 12 && i < plain.length; i++) destroyCell(G, plain[i]);
    const core = sortedCells(G).find((c) => c.core);
    if (core) destroyCell(G, core);
    activateBoon(G, 'MAGNET');
    // TWIN ORB: both orbs staged in the UPPER zone, flying into the hive.
    G.balls = [makeBall(430, 210, -1.9, 1.12), makeBall(860, 180, -1.25, 1.12)];
    G.paddle.x = 640;
    G.descentIn = 9;
  } else if (name === 'late') {
    setRound(G, 7);
    wearFormation(G, 0.1); // >=85% of the dense hive still intact
    for (let i = 0; i < 5; i++) doDescent(G); // hive presses close to the danger line
    G.descentIn = 2;
    G.lives = 1;
    activateBoon(G, 'SPAN'); activateBoon(G, 'MAGNET'); activateBoon(G, 'LANCE');
    G.balls = [makeBall(640, 420, -2.4, 1.36)];
    G.paddle.x = 640;
  } else if (name === 'over') {
    // Farm a real five-figure score through damageCell, refilling the hive as needed,
    // then let the hive land three times — a genuine game over by the descent rule.
    setRound(G, 4);
    let guard = 0;
    while (G.score < 11000 && guard++ < 12) {
      const cells = sortedCells(G);
      if (cells.length < 6) { setRound(G, 4 + guard); continue; }
      for (const cell of cells) { destroyCell(G, cell); if (G.score >= 11000) break; }
    }
    if (sortedCells(G).length < 10) setRound(G, 5);
    guard = 0;
    while (G.screen === 'play' && guard++ < 60) doDescent(G);
    if (G.screen === 'play') { loseLife(G, 'THE HIVE LANDED'); loseLife(G, 'THE HIVE LANDED'); loseLife(G, 'THE HIVE LANDED'); }
  }
}
