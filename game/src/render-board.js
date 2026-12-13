'use strict';
/* Board rendering: terrain, overlays (move / attack / threat / path), unit sprites. */
LF.tileCenter = function (x, y) {
  const B = LF.BOARD;
  return { x: B.x + (x + 0.5) * B.tile, y: B.y + (y + 0.5) * B.tile };
};
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
LF.rr = rr;
function hash2(x, y) { let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635; n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) >>> 0) / 4294967295; }

LF.drawTerrainTile = function (ctx, G, x, y) {
  const B = LF.BOARD, px = B.x + x * B.tile, py = B.y + y * B.tile, t = B.tile;
  const ch = LF.tileChar(G, x, y), h = hash2(x, y), checker = (x + y) % 2 === 0;
  let base = checker ? '#7fae56' : '#74a34f';
  if (ch === 'F') base = checker ? '#4e7d46' : '#47743f';
  if (ch === 'H') base = checker ? '#b8a888' : '#ac9c7c';
  if (ch === 'W') base = checker ? '#2e6f8e' : '#2a6582';
  if (ch === 'B') base = '#9a7a52';
  if (ch === 'R') base = checker ? '#8d8a96' : '#807d8a';
  if (ch === 'S') base = checker ? '#c9b478' : '#bfa96e';
  ctx.fillStyle = base; ctx.fillRect(px, py, t, t);
  /* soft top-light + speckles for a hand-painted feel */
  const grad = ctx.createLinearGradient(px, py, px, py + t);
  grad.addColorStop(0, 'rgba(255,255,240,0.13)'); grad.addColorStop(1, 'rgba(0,0,0,0.10)');
  ctx.fillStyle = grad; ctx.fillRect(px, py, t, t);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 3; i++) ctx.fillRect(px + 6 + hash2(x * 3 + i, y) * (t - 12), py + 6 + hash2(x, y * 3 + i) * (t - 12), 3, 2);
  const cx = px + t / 2, cy = py + t / 2;
  if (ch === 'W') {
    ctx.strokeStyle = 'rgba(190,235,255,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 17 + Math.sin(G.time * 1.6 + x + i) * 2;
      ctx.beginPath(); ctx.moveTo(px + 8 + h * 10, wy);
      ctx.quadraticCurveTo(cx, wy - 5, px + t - 10 - h * 8, wy); ctx.stroke();
    }
  } else if (ch === 'B') {
    ctx.fillStyle = 'rgba(70,45,25,0.55)';
    for (let i = 0; i < 5; i++) ctx.fillRect(px + 3, py + 5 + i * 12, t - 6, 3);
    ctx.fillStyle = '#6e5233'; ctx.fillRect(px, py + 2, t, 5); ctx.fillRect(px, py + t - 7, t, 5);
  } else if (ch === 'F') {
    for (const [ox, oy, s] of [[-14, 6, 1], [13, 2, 0.85], [0, -12, 1.1]]) {
      ctx.fillStyle = '#5a4230'; ctx.fillRect(cx + ox - 2.5, cy + oy + 8 * s, 5, 11 * s);
      ctx.fillStyle = '#2f5d33';
      ctx.beginPath(); ctx.arc(cx + ox, cy + oy, 15 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#3c7340';
      ctx.beginPath(); ctx.arc(cx + ox - 4 * s, cy + oy - 5 * s, 10 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(cx + ox + 6 * s, cy + oy + 4 * s, 2.6, 0, 7); ctx.fill(); /* lantern fruit */
    }
  } else if (ch === 'H') {
    ctx.fillStyle = '#97876a';
    ctx.beginPath(); ctx.moveTo(px + 7, py + t - 9); ctx.lineTo(cx - 6, py + 13); ctx.lineTo(cx + 9, py + t - 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c4b493';
    ctx.beginPath(); ctx.moveTo(cx + 2, py + t - 9); ctx.lineTo(cx + 15, py + 22); ctx.lineTo(px + t - 7, py + t - 9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 11, py + 18); ctx.lineTo(cx - 6, py + 12); ctx.lineTo(cx - 1, py + 18); ctx.stroke();
  } else if (ch === 'R') {
    ctx.fillStyle = '#6f6c7c';
    ctx.fillRect(px + 8, py + 10, 15, t - 16); ctx.fillRect(px + t - 23, py + 16, 15, t - 22);
    ctx.fillRect(px + 8, py + 8, t - 16, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(px + 8, py + 8, t - 16, 3);
    ctx.strokeStyle = 'rgba(40,38,52,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(px + 15, py + 20); ctx.lineTo(px + 19, py + 34); ctx.lineTo(px + 14, py + 46); ctx.stroke();
  } else if (ch === 'S') {
    ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy + 4, 19 + Math.sin(G.time * 2.4) * 1.6, 0, 7); ctx.stroke();
    ctx.fillStyle = '#5a4230'; ctx.fillRect(cx - 2, cy - 4, 4, 22);
    const glow = ctx.createRadialGradient(cx, cy - 12, 2, cx, cy - 12, 24);
    glow.addColorStop(0, 'rgba(255,230,160,0.95)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy - 12, 24, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; rr(ctx, cx - 6, cy - 19, 12, 15, 3); ctx.fill();
    ctx.strokeStyle = '#7a5a2e'; ctx.lineWidth = 1.6; rr(ctx, cx - 6, cy - 19, 12, 15, 3); ctx.stroke();
  } else if (h > 0.72) {
    ctx.strokeStyle = 'rgba(46,90,40,0.65)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const gx = px + 12 + hash2(x + i, y * 7) * (t - 24), gy = py + t - 10 - hash2(x * 7, y + i) * 12;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 2, gy - 8, gx + 5, gy - 11); ctx.stroke();
    }
    if (h > 0.9) { ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(px + 16 + h * 28, py + 14 + h * 20, 2.6, 0, 7); ctx.fill(); }
  }
  ctx.strokeStyle = 'rgba(28,42,30,0.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, t - 1, t - 1);
};

LF.drawOverlays = function (ctx, G) {
  const B = LF.BOARD, u = LF.active(G);
  if (G.mode !== 'battle' || !u) return;
  const tileRect = (x, y, fill, stroke) => {
    ctx.fillStyle = fill; ctx.fillRect(B.x + x * B.tile + 2, B.y + y * B.tile + 2, B.tile - 4, B.tile - 4);
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.strokeRect(B.x + x * B.tile + 2.5, B.y + y * B.tile + 2.5, B.tile - 5, B.tile - 5); }
  };
  if (u.side === 'hero' && G.phase === 'move' && !G.targeting) {
    for (const rec of G.reachable.values()) {
      if (rec.x === u.x && rec.y === u.y) continue;
      tileRect(rec.x, rec.y, 'rgba(46,160,255,0.45)', 'rgba(160,225,255,0.95)');
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(B.x + (rec.x + 0.5) * B.tile, B.y + (rec.y + 0.5) * B.tile, 3, 0, 7); ctx.fill();
    }
    /* attack range ring from current tile */
    for (const t of LF.attackTiles(G, u)) {
      const foe = LF.unitAt(G, t.x, t.y);
      tileRect(t.x, t.y, foe && foe.side === 'enemy' ? 'rgba(255,60,80,0.55)' : 'rgba(255,90,90,0.30)',
        foe && foe.side === 'enemy' ? '#ff2e4d' : 'rgba(255,120,120,0.55)');
    }
  }
  if (G.targeting) {
    for (const t of G.targeting.tiles) {
      const occ = LF.unitAt(G, t.x, t.y);
      tileRect(t.x, t.y, occ ? 'rgba(255,190,60,0.55)' : 'rgba(255,209,102,0.34)', '#ffb703');
    }
    if (G.hover && G.targeting.tiles.some(t => t.x === G.hover.x && t.y === G.hover.y)) {
      const splash = (u.cls === 'mage' || u.cls === 'archer' || u.cls === 'spitter');
      if (splash) for (const [dx, dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])
        if (LF.inBoard(G.hover.x + dx, G.hover.y + dy))
          tileRect(G.hover.x + dx, G.hover.y + dy, 'rgba(255,140,66,0.45)', '#ff9f43');
    }
  }
  /* path preview */
  if (G.pathPreview && G.pathPreview.length > 1) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.setLineDash([1, 9]);
    ctx.beginPath();
    G.pathPreview.forEach((p, i) => {
      const c = LF.tileCenter(p.x, p.y);
      if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke(); ctx.setLineDash([]);
    const end = G.pathPreview[G.pathPreview.length - 1], ec = LF.tileCenter(end.x, end.y);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ec.x, ec.y, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#1b6f9e'; ctx.beginPath(); ctx.arc(ec.x, ec.y, 3.4, 0, 7); ctx.fill();
  }
  /* enemy intent arrow */
  if (u.side === 'enemy' && G.aiPlan && G.aiPlan.moveTo) {
    const a = LF.tileCenter(u.x, u.y), b = LF.tileCenter(G.aiPlan.moveTo.x, G.aiPlan.moveTo.y);
    ctx.strokeStyle = 'rgba(255,93,115,0.9)'; ctx.lineWidth = 3.5; ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
    tileRect(G.aiPlan.moveTo.x, G.aiPlan.moveTo.y, 'rgba(255,93,115,0.30)', '#ff5d73');
  }
  /* cursor */
  const cur = G.hover || G.cursor;
  if (cur && u.side === 'hero') {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    const px = B.x + cur.x * B.tile, py = B.y + cur.y * B.tile, L = 14;
    ctx.beginPath();
    ctx.moveTo(px + 3, py + 3 + L); ctx.lineTo(px + 3, py + 3); ctx.lineTo(px + 3 + L, py + 3);
    ctx.moveTo(px + B.tile - 3 - L, py + 3); ctx.lineTo(px + B.tile - 3, py + 3); ctx.lineTo(px + B.tile - 3, py + 3 + L);
    ctx.moveTo(px + B.tile - 3, py + B.tile - 3 - L); ctx.lineTo(px + B.tile - 3, py + B.tile - 3); ctx.lineTo(px + B.tile - 3 - L, py + B.tile - 3);
    ctx.moveTo(px + 3 + L, py + B.tile - 3); ctx.lineTo(px + 3, py + B.tile - 3); ctx.lineTo(px + 3, py + B.tile - 3 - L);
    ctx.stroke();
  }
};

/* Distinct vector sprite per class — silhouette first, colour second. */
LF.drawUnitSprite = function (ctx, G, u, cx, cy, scale) {
  const c = LF.CLASSES[u.cls], s = scale || 1;
  const bob = Math.sin(G.time * 2.6 + u.bobSeed) * 1.6 * s;
  const big = u.cls === 'brute' ? 1.28 : u.cls === 'bellkeeper' ? 1.42 : 1;
  const k = s * big;
  ctx.save(); ctx.translate(cx, cy + bob);
  ctx.fillStyle = 'rgba(20,26,24,0.32)';
  ctx.beginPath(); ctx.ellipse(0, 21 * k - bob, 17 * k, 5.5 * k, 0, 0, 7); ctx.fill();
  const body = (w, h, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-w * k, 20 * k); ctx.quadraticCurveTo(-w * k, -h * k, 0, -h * k);
    ctx.quadraticCurveTo(w * k, -h * k, w * k, 20 * k); ctx.closePath(); ctx.fill();
  };
  const head = (skin, r) => { ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -17 * k, (r || 8.5) * k, 0, 7); ctx.fill(); };
  const eyes = (col) => {
    ctx.fillStyle = col || '#26221f';
    ctx.beginPath(); ctx.arc(-3 * k, -17 * k, 1.35 * k, 0, 7); ctx.arc(3 * k, -17 * k, 1.35 * k, 0, 7); ctx.fill();
  };
  ctx.lineCap = 'round';
  switch (u.cls) {
    case 'warden': {
      body(14, 8, c.color); head('#f2c79b');
      ctx.fillStyle = '#c7d2e0'; ctx.beginPath(); ctx.arc(0, -19 * k, 9.5 * k, Math.PI, 0); ctx.fill();
      ctx.fillStyle = c.accent; ctx.fillRect(-2 * k, -31 * k, 4 * k, 8 * k);
      ctx.strokeStyle = '#e8eef6'; ctx.lineWidth = 3.4 * k;
      ctx.beginPath(); ctx.moveTo(13 * k, 2 * k); ctx.lineTo(21 * k, -15 * k); ctx.stroke();
      ctx.fillStyle = '#3f6ea6'; rr(ctx, -21 * k, -8 * k, 13 * k, 24 * k, 5 * k); ctx.fill();
      ctx.strokeStyle = c.accent; ctx.lineWidth = 2 * k; rr(ctx, -21 * k, -8 * k, 13 * k, 24 * k, 5 * k); ctx.stroke();
      ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(-14.5 * k, 3 * k, 3 * k, 0, 7); ctx.fill();
      eyes(); break;
    }
    case 'lancer': {
      body(11, 8, c.color); head('#c98a5e');
      ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.arc(0, -20 * k, 8.5 * k, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.strokeStyle = '#3a2a20'; ctx.lineWidth = 4 * k;
      ctx.beginPath(); ctx.moveTo(-7 * k, -22 * k); ctx.quadraticCurveTo(-15 * k, -8 * k, -12 * k, 6 * k); ctx.stroke();
      ctx.strokeStyle = '#8a6844'; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.moveTo(9 * k, 16 * k); ctx.lineTo(19 * k, -24 * k); ctx.stroke();
      ctx.fillStyle = '#e8eef6';
      ctx.beginPath(); ctx.moveTo(19 * k, -31 * k); ctx.lineTo(15.5 * k, -21 * k); ctx.lineTo(22.5 * k, -21 * k); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c.accent; ctx.fillRect(-11 * k, -4 * k, 22 * k, 4 * k);
      eyes(); break;
    }
    case 'archer': {
      body(11, 8, c.color); head('#f2c79b');
      ctx.fillStyle = '#3d6b2f';
      ctx.beginPath(); ctx.moveTo(-10 * k, -12 * k); ctx.quadraticCurveTo(0, -32 * k, 10 * k, -12 * k);
      ctx.quadraticCurveTo(0, -19 * k, -10 * k, -12 * k); ctx.fill();
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.arc(14 * k, -4 * k, 15 * k, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.3 * k;
      const bx = 14 * k + Math.cos(1.25) * 15 * k;
      ctx.beginPath(); ctx.moveTo(bx, -4 * k - Math.sin(1.25) * 15 * k); ctx.lineTo(bx, -4 * k + Math.sin(1.25) * 15 * k); ctx.stroke();
      ctx.strokeStyle = '#e8eef6'; ctx.lineWidth = 2 * k;
      ctx.beginPath(); ctx.moveTo(2 * k, -4 * k); ctx.lineTo(24 * k, -4 * k); ctx.stroke();
      eyes(); break;
    }
    case 'mage': {
      body(12, 8, c.color); head('#8a5a3b');
      ctx.fillStyle = '#5e3790';
      ctx.beginPath(); ctx.moveTo(-13 * k, -21 * k); ctx.lineTo(3 * k, -40 * k); ctx.lineTo(13 * k, -21 * k); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c.accent; ctx.fillRect(-13 * k, -23 * k, 26 * k, 4 * k);
      ctx.strokeStyle = '#6e4a2f'; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.moveTo(14 * k, 18 * k); ctx.lineTo(17 * k, -16 * k); ctx.stroke();
      const glow = ctx.createRadialGradient(17 * k, -20 * k, 1, 17 * k, -20 * k, 13 * k);
      glow.addColorStop(0, 'rgba(255,220,150,0.95)'); glow.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(17 * k, -20 * k, 13 * k, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(17 * k, -20 * k, 4.6 * k, 0, 7); ctx.fill();
      eyes('#fff'); break;
    }
    case 'mender': {
      body(12, 8, c.color); head('#f2c79b');
      ctx.fillStyle = '#e8b04b'; ctx.beginPath(); ctx.arc(0, -20 * k, 8.8 * k, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#e8b04b'; ctx.lineWidth = 3.6 * k;
      ctx.beginPath(); ctx.moveTo(-8 * k, -20 * k); ctx.lineTo(-9 * k, -4 * k);
      ctx.moveTo(8 * k, -20 * k); ctx.lineTo(9 * k, -4 * k); ctx.stroke();
      ctx.fillStyle = '#ffcf5c'; ctx.fillRect(-11 * k, -2 * k, 22 * k, 4.5 * k);
      ctx.strokeStyle = '#7a5a2e'; ctx.lineWidth = 2.4 * k;
      ctx.beginPath(); ctx.moveTo(12 * k, -6 * k); ctx.lineTo(18 * k, 0); ctx.stroke();
      const glow = ctx.createRadialGradient(19 * k, 7 * k, 1, 19 * k, 7 * k, 15 * k);
      glow.addColorStop(0, 'rgba(255,236,170,0.95)'); glow.addColorStop(1, 'rgba(255,207,92,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(19 * k, 7 * k, 15 * k, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff3c4'; rr(ctx, 13.5 * k, 0, 11 * k, 14 * k, 3 * k); ctx.fill();
      ctx.strokeStyle = '#7a5a2e'; ctx.lineWidth = 1.8 * k; rr(ctx, 13.5 * k, 0, 11 * k, 14 * k, 3 * k); ctx.stroke();
      eyes(); break;
    }
    case 'husk': {
      body(12, 6, c.color); head('#cfc8b8');
      ctx.fillStyle = '#4a3d52'; ctx.beginPath(); ctx.arc(0, -20 * k, 8.8 * k, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
      ctx.strokeStyle = c.color; ctx.lineWidth = 5 * k;
      ctx.beginPath(); ctx.moveTo(-10 * k, -2 * k); ctx.lineTo(-18 * k, 12 * k);
      ctx.moveTo(10 * k, -2 * k); ctx.lineTo(18 * k, 10 * k); ctx.stroke();
      eyes('#ff5d73');
      ctx.strokeStyle = '#4a3d52'; ctx.lineWidth = 1.8 * k;
      ctx.beginPath(); ctx.moveTo(-3.5 * k, -11.5 * k); ctx.lineTo(3.5 * k, -11.5 * k); ctx.stroke();
      break;
    }
    case 'spitter': {
      body(13, 4, c.color); head('#a8bf6a', 9.5);
      ctx.fillStyle = '#c4d97e'; ctx.beginPath(); ctx.arc(0, -8 * k, 8 * k, 0, 7); ctx.fill();
      ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(0, -8 * k, 4.4 * k, 0, 7); ctx.fill();
      ctx.fillStyle = '#5d7a24';
      for (const ox of [-7, 0, 7]) { ctx.beginPath(); ctx.arc(ox * k, -25 * k, 3.4 * k, 0, 7); ctx.fill(); }
      eyes('#2c3a12'); break;
    }
    case 'brute': {
      body(17, 10, c.color); head('#c98a5e', 9);
      ctx.fillStyle = '#5a3428'; ctx.fillRect(-9 * k, -27 * k, 18 * k, 6 * k);
      ctx.strokeStyle = c.color; ctx.lineWidth = 8 * k;
      ctx.beginPath(); ctx.moveTo(-15 * k, -2 * k); ctx.lineTo(-22 * k, 14 * k);
      ctx.moveTo(15 * k, -2 * k); ctx.lineTo(22 * k, 12 * k); ctx.stroke();
      ctx.fillStyle = c.accent; ctx.fillRect(-17 * k, 4 * k, 34 * k, 6 * k);
      ctx.strokeStyle = '#4a2c20'; ctx.lineWidth = 2.4 * k;
      ctx.beginPath(); ctx.moveTo(-6 * k, -21 * k); ctx.lineTo(-1 * k, -19 * k);
      ctx.moveTo(6 * k, -21 * k); ctx.lineTo(1 * k, -19 * k); ctx.stroke();
      eyes('#3a1f16'); break;
    }
    case 'wraith': {
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.moveTo(-12 * k, 18 * k);
      for (let i = 0; i <= 4; i++) ctx.lineTo((-12 + i * 6) * k, (18 - (i % 2) * 7) * k);
      ctx.quadraticCurveTo(13 * k, -14 * k, 0, -16 * k);
      ctx.quadraticCurveTo(-13 * k, -14 * k, -12 * k, 18 * k);
      ctx.fill(); ctx.globalAlpha = 1;
      head('#dfe9f5', 8);
      ctx.fillStyle = '#2c3a5e'; ctx.beginPath(); ctx.arc(0, -20 * k, 9 * k, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      eyes('#7fd4ff');
      ctx.strokeStyle = 'rgba(191,227,255,0.8)'; ctx.lineWidth = 3.4 * k;
      ctx.beginPath(); ctx.moveTo(-10 * k, 0); ctx.quadraticCurveTo(-19 * k, 4 * k, -17 * k, 13 * k);
      ctx.moveTo(10 * k, 0); ctx.quadraticCurveTo(19 * k, 4 * k, 17 * k, 13 * k); ctx.stroke();
      break;
    }
    case 'bellkeeper': {
      body(16, 9, c.color);
      /* the bell itself is its head */
      ctx.fillStyle = '#c9973f';
      ctx.beginPath();
      ctx.moveTo(-11 * k, -8 * k); ctx.quadraticCurveTo(-10 * k, -28 * k, 0, -30 * k);
      ctx.quadraticCurveTo(10 * k, -28 * k, 11 * k, -8 * k); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8bc62'; ctx.fillRect(-13 * k, -10 * k, 26 * k, 5 * k);
      ctx.fillStyle = '#8a6420'; ctx.beginPath(); ctx.arc(0, -3 * k, 3.6 * k, 0, 7); ctx.fill();
      ctx.fillStyle = '#2c1e3a';
      ctx.beginPath(); ctx.arc(-4.5 * k, -18 * k, 2 * k, 0, 7); ctx.arc(4.5 * k, -18 * k, 2 * k, 0, 7); ctx.fill();
      ctx.strokeStyle = c.color; ctx.lineWidth = 6.5 * k;
      ctx.beginPath(); ctx.moveTo(-14 * k, 0); ctx.lineTo(-22 * k, 15 * k);
      ctx.moveTo(14 * k, 0); ctx.lineTo(21 * k, -12 * k); ctx.stroke();
      ctx.strokeStyle = '#8a6844'; ctx.lineWidth = 3.4 * k;
      ctx.beginPath(); ctx.moveTo(21 * k, -12 * k); ctx.lineTo(25 * k, -24 * k); ctx.stroke();
      ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(25 * k, -26 * k, 4.4 * k, 0, 7); ctx.fill();
      ctx.fillStyle = c.accent; ctx.fillRect(-16 * k, 6 * k, 32 * k, 5 * k);
      break;
    }
  }
  if (u.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, u.flash * 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -6 * k, 19 * k, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
};

LF.drawUnits = function (ctx, G) {
  const B = LF.BOARD, active = LF.active(G);
  const sorted = G.units.filter(u => u.alive).slice().sort((a, b) => a.py - b.py);
  for (const u of sorted) {
    const cx = B.x + (u.px + u.lungeX + 0.5) * B.tile;
    const cy = B.y + (u.py + u.lungeY + 0.5) * B.tile + 4;
    /* team ring */
    ctx.strokeStyle = u.side === 'hero' ? '#37e0c8' : '#ff5d73';
    ctx.lineWidth = u === active ? 4 : 2.6;
    ctx.beginPath(); ctx.ellipse(cx, cy + 21, 21, 8, 0, 0, 7); ctx.stroke();
    if (u === active && G.mode === 'battle') {
      const bounce = Math.abs(Math.sin(G.time * 4)) * 6;
      ctx.fillStyle = u.side === 'hero' ? '#ffd166' : '#ff5d73';
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy - 52 - bounce); ctx.lineTo(cx + 9, cy - 52 - bounce); ctx.lineTo(cx, cy - 40 - bounce);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, cy + 21, 26 + Math.sin(G.time * 4) * 3, 10, 0, 0, 7); ctx.stroke();
    }
    LF.drawUnitSprite(ctx, G, u, cx, cy, 1);
    /* name + HP bar */
    ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(18,16,34,0.72)';
    const label = u.name, w = ctx.measureText(label).width + 10;
    rr(ctx, cx - w / 2, cy - 40, w, 14, 4); ctx.fill();
    ctx.fillStyle = u.side === 'hero' ? '#d9fff5' : '#ffd9de';
    ctx.fillText(label, cx, cy - 29.5);
    const bw = 44, pct = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = 'rgba(18,16,34,0.78)'; rr(ctx, cx - bw / 2 - 1.5, cy + 25, bw + 3, 8, 3); ctx.fill();
    ctx.fillStyle = pct > 0.5 ? '#5ee06e' : pct > 0.25 ? '#ffc94d' : '#ff5d5d';
    if (pct > 0) { rr(ctx, cx - bw / 2, cy + 26.5, bw * pct, 5, 2); ctx.fill(); }
    ctx.font = 'bold 9.5px Georgia, serif'; ctx.fillStyle = '#fff';
    ctx.fillText(u.hp + '/' + u.maxHp, cx, cy + 42);
    /* status pips */
    let pipX = cx - 18;
    const pip = (txt, col) => {
      ctx.fillStyle = col; rr(ctx, pipX, cy + 44, 17, 11, 3); ctx.fill();
      ctx.fillStyle = '#1c1830'; ctx.font = 'bold 8.5px Georgia, serif'; ctx.fillText(txt, pipX + 8.5, cy + 52.5);
      pipX += 19;
    };
    if (u.burn > 0) pip('BRN', '#ffb347');
    if (u.stun > 0) pip('STN', '#ffe066');
    if (u.shield > 0) pip('+' + u.shield, '#bfe3ff');
  }
};

LF.drawEffects = function (ctx, G) {
  for (const p of G.projectiles) {
    const t = p.t / p.life;
    const x = LF.BOARD.x + (p.x0 + (p.x1 - p.x0) * t + 0.5) * LF.BOARD.tile;
    const y = LF.BOARD.y + (p.y0 + (p.y1 - p.y0) * t + 0.5) * LF.BOARD.tile - Math.sin(t * Math.PI) * 34;
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (p.x1 - p.x0) * 9, y - (p.y1 - p.y0) * 9 + 5); ctx.stroke();
  }
  for (const p of G.particles) {
    const c = LF.tileCenter(p.x, p.y);
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(c.x + p.vx * p.t, c.y + p.vy * p.t + 130 * p.t * p.t, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of G.floats) {
    const c = LF.tileCenter(f.x, f.y);
    const rise = f.t * 34, alpha = f.t > f.life - 0.35 ? Math.max(0, (f.life - f.t) / 0.35) : 1;
    ctx.globalAlpha = alpha;
    ctx.font = 'bold ' + (f.big ? 21 : 16) + 'px Georgia, serif';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(18,16,34,0.85)';
    ctx.strokeText(f.text, c.x, c.y - rise);
    ctx.fillStyle = f.color; ctx.fillText(f.text, c.x, c.y - rise);
  }
  ctx.globalAlpha = 1;
};
