// field.js — builds the hexagonal hive formation per round, tracks HP and sun-cores,
// drops the whole hive one row on descent, and tests cells against the danger line.
import { FIELD_X, FIELD_Y, HEX_DX, HEX_DY, HEX_R, DANGER_Y, DESCENT_STEP } from './config.js';
import { randInt } from './random.js';

// Hexagon geometry: offset rows — odd rows shift half a step right, so every cell
// nests into the pockets of the row above. Columns shrink on alternating rows.
export function buildField(G) {
  const round = G.round;
  const rows = Math.min(4 + Math.floor((round - 1) / 2), 7);
  const cells = [];
  let id = 0;
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 12 : 11;
    for (let c = 0; c < cols; c++) {
      const roll = G.rng();
      let hp = 1;
      const hp3Chance = Math.min(0.08 + round * 0.035, 0.34);
      const hp2Chance = Math.min(0.24 + round * 0.03, 0.5);
      if (roll < hp3Chance) hp = 3;
      else if (roll < hp3Chance + hp2Chance) hp = 2;
      cells.push({
        id: id++, row: r, col: c,
        x: FIELD_X + c * HEX_DX + (r % 2 === 1 ? HEX_DX / 2 : 0),
        y: FIELD_Y + r * HEX_DY,
        hp, maxHp: hp, core: false, alive: true, wobble: G.rng() * 6.28,
      });
    }
  }
  // Scatter a few prismatic sun-cores through the hive (never on the bottom row's edge).
  const coreCount = Math.min(3 + Math.floor(round / 2), 6);
  for (let i = 0; i < coreCount && cells.length > 8; i++) {
    const cell = cells[randInt(G.rng, 4, cells.length - 5)];
    if (cell) { cell.core = true; cell.hp = Math.max(cell.hp, 2); cell.maxHp = cell.hp; }
  }
  G.cells = cells;
  G.descentIn = 20;
  return cells;
}

// Direct hex neighbours: cells whose centres sit within one hex step.
export function neighboursOf(G, cell) {
  const out = [];
  for (const other of G.cells) {
    if (!other.alive || other === cell) continue;
    const dx = other.x - cell.x, dy = other.y - cell.y;
    if (dx * dx + dy * dy < 92 * 92) out.push(other);
  }
  return out;
}

export function descend(G) {
  for (const cell of G.cells) if (cell.alive) cell.y += DESCENT_STEP;
  G.descentIn = 20;
}

export function lowestRowCells(G) {
  let maxY = -Infinity;
  for (const cell of G.cells) if (cell.alive && cell.y > maxY) maxY = cell.y;
  return G.cells.filter((c) => c.alive && c.y === maxY);
}

export function touchesDanger(cell) {
  return cell.y + HEX_R >= DANGER_Y;
}

export function anyAtDanger(G) {
  return G.cells.some((c) => c.alive && touchesDanger(c));
}

export function aliveCount(G) {
  return G.cells.reduce((n, c) => n + (c.alive ? 1 : 0), 0);
}
