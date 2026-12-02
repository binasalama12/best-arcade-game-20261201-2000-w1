// config.js — constants for Prismfall Hive: field, paddle, orb, palette, descent tempo, scoring.
export const W = 1280;
export const H = 720;
export const HUD_H = 64;
export const DANGER_Y = 624;          // dashed line above the keel
export const PADDLE_Y = 662;
export const PADDLE_W = 132;
export const PADDLE_H = 16;
export const PADDLE_SPEED = 880;
export const BALL_R = 9;
export const BALL_SPEED = 430;
export const DESCENT_EVERY = 20;      // seconds between formation drops
export const DESCENT_STEP = 27;       // px per drop
export const HEX_R = 33;              // hex cell radius
export const HEX_DX = 74;             // hex column spacing
export const HEX_DY = 56;             // hex row spacing
export const FIELD_X = 196;           // formation left edge (centre of first cell)
export const FIELD_Y = 118;           // formation top edge (centre of first row)
export const START_LIVES = 3;
export const SCORE_CELL = 10;
export const SCORE_CORE = 100;        // x10 a normal cell
export const MAX_BOONS = 3;

// Starry deep-purple theme; cell colour encodes HP, the core burns white.
export const PALETTE = {
  bgTop: '#160a30',
  bgBottom: '#070313',
  star: '#cdbcf5',
  hp1: '#2dd4bf',   // teal
  hp2: '#fbbf24',   // amber
  hp3: '#ff5a1f',   // ember orange
  core: '#ffffff',  // prismatic white core
  coreGlow: '#ffe9a8',
  paddle: '#e9d5ff',
  paddleEdge: '#a855f7',
  ball: '#fdf4ff',
  danger: '#fb2c4d',
  hudText: '#f5f0ff',
  teal: '#2dd4bf',
  amber: '#fbbf24',
  violet: '#a78bfa',
};
export const BOON_DEFS = {
  SPAN:   { letter: 'S', color: '#2dd4bf', seconds: 12 },
  MAGNET: { letter: 'M', color: '#a78bfa', seconds: 10 },
  LANCE:  { letter: 'L', color: '#fbbf24', seconds: 6 },
  TWIN:   { letter: 'T', color: '#ff5a1f', seconds: 0 },
};
