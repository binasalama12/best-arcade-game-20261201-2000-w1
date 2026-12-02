// render.js — all canvas drawing: starry void, hex hive, orbs, keel, capsules, bolts,
// floaters, the full HUD, and the title / game-over screens. Vector sprites only.
import { W, H, HUD_H, DANGER_Y, PADDLE_Y, HEX_R, PALETTE, BOON_DEFS } from './config.js';
import { multiplier } from './gamecore.js';
import { mulberry32 } from './random.js';

const stars = (() => {
  const rng = mulberry32(4242);
  const out = [];
  for (let i = 0; i < 130; i++) out.push({ x: rng() * W, y: rng() * H, r: rng() * 1.7 + 0.4, a: 0.25 + rng() * 0.6 });
  return out;
})();

function hexPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function hpColor(cell) {
  if (cell.core) return PALETTE.core;
  return cell.hp >= 3 ? PALETTE.hp3 : cell.hp === 2 ? PALETTE.hp2 : PALETTE.hp1;
}

function pad(n) { return String(Math.max(0, Math.floor(n))).padStart(6, '0'); }

export function render(ctx, G) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, PALETTE.bgTop); grad.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PALETTE.star;
  for (const s of stars) { ctx.globalAlpha = s.a; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill(); }
  ctx.globalAlpha = 1;

  drawField(ctx, G);
  drawDanger(ctx, G);
  for (const cap of G.capsules) drawCapsule(ctx, cap);
  for (const bolt of G.bolts) {
    ctx.fillStyle = PALETTE.amber; ctx.shadowColor = PALETTE.amber; ctx.shadowBlur = 10;
    ctx.fillRect(bolt.x - 3, bolt.y - 16, 6, 20); ctx.shadowBlur = 0;
  }
  drawPaddle(ctx, G);
  for (const b of G.balls) drawBall(ctx, b);
  drawFloaters(ctx, G);
  drawHUD(ctx, G);
  if (G.screen === 'title') drawTitle(ctx, G);
  if (G.screen === 'over') drawOver(ctx, G);
  if (G.paused && G.screen === 'play') {
    ctx.fillStyle = 'rgba(5,2,14,0.6)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 54px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', W / 2, H / 2);
  }
}

function drawField(ctx, G) {
  for (const cell of G.cells) {
    if (!cell.alive) continue;
    const col = hpColor(cell);
    ctx.save();
    if (cell.core) { ctx.shadowColor = PALETTE.coreGlow; ctx.shadowBlur = 22; }
    hexPath(ctx, cell.x, cell.y, HEX_R - 2);
    ctx.fillStyle = col; ctx.globalAlpha = cell.core ? 1 : 0.92; ctx.fill();
    ctx.globalAlpha = 1; ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(10,4,24,0.55)'; ctx.stroke();
    ctx.restore();
    // Inner facet + HP pips + prismatic core spark.
    hexPath(ctx, cell.x, cell.y, HEX_R * 0.55);
    ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fill();
    if (cell.core) {
      ctx.fillStyle = '#fff7d6'; ctx.beginPath(); ctx.arc(cell.x, cell.y, 7, 0, 6.29); ctx.fill();
      ctx.strokeStyle = PALETTE.coreGlow; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cell.x, cell.y, 11 + Math.sin(G.time * 5 + cell.wobble) * 2, 0, 6.29); ctx.stroke();
    } else if (cell.maxHp > 1) {
      ctx.fillStyle = 'rgba(10,4,24,0.7)';
      for (let i = 0; i < cell.hp; i++) { ctx.beginPath(); ctx.arc(cell.x - (cell.hp - 1) * 6 + i * 12, cell.y, 3, 0, 6.29); ctx.fill(); }
    }
  }
}

function drawDanger(ctx, G) {
  ctx.save();
  ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 2; ctx.setLineDash([14, 10]);
  ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.moveTo(18, DANGER_Y); ctx.lineTo(W - 18, DANGER_Y); ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.danger; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('DANGER — THE HIVE MUST NOT LAND', 22, DANGER_Y - 8);
  ctx.restore();
}

function drawCapsule(ctx, cap) {
  ctx.save();
  ctx.shadowColor = cap.color; ctx.shadowBlur = 12;
  ctx.fillStyle = cap.color;
  ctx.beginPath(); ctx.arc(cap.x, cap.y, cap.r, 0, 6.29); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = '#160a30';
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(cap.letter, cap.x, cap.y + 1);
  ctx.restore(); ctx.textBaseline = 'alphabetic';
}

function drawPaddle(ctx, G) {
  const p = G.paddle, w = p.w;
  ctx.save();
  ctx.shadowColor = PALETTE.paddleEdge; ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.paddle;
  ctx.beginPath(); ctx.roundRect(p.x - w / 2, PADDLE_Y, w, 16, 8); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = PALETTE.paddleEdge;
  ctx.beginPath(); ctx.roundRect(p.x - w / 2, PADDLE_Y + 11, w, 5, 3); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, PADDLE_Y + 8, 4, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawBall(ctx, b) {
  ctx.save();
  for (let i = 0; i < b.trail.length; i++) {
    const t = b.trail[i];
    ctx.globalAlpha = 0.16 * (1 - i / b.trail.length);
    ctx.fillStyle = '#e9d5ff'; ctx.beginPath(); ctx.arc(t.x, t.y, 7, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.shadowColor = '#fff'; ctx.shadowBlur = 16;
  ctx.fillStyle = PALETTE.ball; ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawFloaters(ctx, G) {
  ctx.save(); ctx.textAlign = 'center';
  for (const f of G.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.font = f.big ? 'bold 44px system-ui, sans-serif' : 'bold 21px system-ui, sans-serif';
    if (f.big) { ctx.shadowColor = PALETTE.coreGlow; ctx.shadowBlur = 18; }
    ctx.fillText(f.text, f.x, f.y);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function drawHUD(ctx, G) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,3,20,0.82)'; ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = 'rgba(167,139,250,0.5)'; ctx.fillRect(0, HUD_H - 2, W, 2);
  ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 27px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('SCORE ' + pad(G.score), 22, 42);
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText('ROUND ' + G.round, W / 2, 44);
  ctx.textAlign = 'right'; ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText('HI-SCORE ' + pad(Math.max(G.hi, G.score)), W - 22, 42);

  // Combo, big under the top bar on the right.
  const mult = multiplier(G);
  if (mult >= 2 && G.screen === 'play') {
    ctx.textAlign = 'right'; ctx.fillStyle = PALETTE.amber;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.shadowColor = PALETTE.amber; ctx.shadowBlur = 12;
    ctx.fillText('×' + mult + ' COMBO', W - 22, 112);
    ctx.shadowBlur = 0; ctx.font = 'bold 19px system-ui, sans-serif'; ctx.fillStyle = '#fde68a';
    ctx.fillText(G.chain + ' chained', W - 22, 138);
  }

  // Bottom bar: lives left, boon timers centre, descent countdown right.
  ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('LIVES', 22, H - 16);
  for (let i = 0; i < G.lives; i++) {
    hexPath(ctx, 108 + i * 30, H - 23, 11);
    ctx.fillStyle = PALETTE.teal; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.textAlign = 'center'; ctx.font = 'bold 18px system-ui, sans-serif';
  const active = Object.keys(BOON_DEFS).filter((k) => G.boons[k] > 0);
  active.forEach((k, i) => {
    ctx.fillStyle = BOON_DEFS[k].color;
    ctx.fillText(k + ' ' + Math.ceil(G.boons[k]) + 's', W / 2 + (i - (active.length - 1) / 2) * 150, H - 16);
  });
  const urgent = G.descentIn <= 3 && G.screen === 'play';
  ctx.textAlign = 'right';
  ctx.fillStyle = urgent ? (Math.floor(G.time * 4) % 2 ? '#ff2038' : '#ffb3ba') : PALETTE.hudText;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('NEXT DESCENT ' + Math.max(0, Math.ceil(G.descentIn)) + 's', W - 22, H - 16);
  ctx.restore();
}

function drawTitle(ctx, G) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,3,18,0.55)'; ctx.fillRect(0, HUD_H, W, H - HUD_H);
  ctx.textAlign = 'center';
  ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('PRISMFALL HIVE', W / 2, 356);
  ctx.shadowBlur = 0; ctx.fillStyle = PALETTE.teal; ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText('BOUNCE THE ORB · CHAIN THE SUN-CORES · STOP THE DESCENT', W / 2, 404);
  ctx.fillStyle = PALETTE.amber; ctx.font = 'bold 30px system-ui, sans-serif';
  if (Math.floor(G.time * 2) % 2 === 0) ctx.fillText('CLICK OR PRESS ENTER', W / 2, 486);
  ctx.fillStyle = '#cdc2ee'; ctx.font = '21px system-ui, sans-serif';
  ctx.fillText('Mouse or arrow keys / A D move the keel — P pauses', W / 2, 532);
  ctx.restore();
}

function drawOver(ctx, G) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,2,14,0.78)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fb2c4d'; ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.shadowColor = '#fb2c4d'; ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', W / 2, 218);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.amber; ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(G.overReason || 'THE HIVE LANDED', W / 2, 264);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', W / 2, 336);
  ctx.font = 'bold 92px system-ui, sans-serif'; ctx.fillStyle = PALETTE.teal;
  ctx.fillText(pad(G.score), W / 2, 430);
  ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('ROUND REACHED ' + G.round + '   ·   HI-SCORE ' + pad(Math.max(G.hi, G.score)), W / 2, 486);
  ctx.fillStyle = PALETTE.amber; ctx.font = 'bold 27px system-ui, sans-serif';
  if (Math.floor(G.time * 2) % 2 === 0) ctx.fillText('PRESS ENTER OR R TO PLAY AGAIN', W / 2, 560);
  ctx.restore();
}
