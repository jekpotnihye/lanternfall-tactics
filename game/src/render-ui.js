'use strict';
/* UI rendering: frame, turn-order panel, unit card, forecast, buttons, title, endings. */
function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(30,27,54,0.92)';
  LF.rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.35)'; ctx.lineWidth = 1.5;
  LF.rr(ctx, x, y, w, h, 12); ctx.stroke();
}
function text(ctx, str, x, y, size, color, align, bold) {
  ctx.font = (bold === false ? '' : 'bold ') + size + 'px Georgia, serif';
  ctx.fillStyle = color; ctx.textAlign = align || 'left';
  ctx.fillText(str, x, y);
}
LF.uiText = text; LF.uiPanel = panel;

LF.drawBackground = function (ctx, G) {
  const grad = ctx.createLinearGradient(0, 0, 0, LF.H);
  grad.addColorStop(0, '#241f47'); grad.addColorStop(0.55, '#1d2b4a'); grad.addColorStop(1, '#14263a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, LF.W, LF.H);
  /* drifting lantern motes + distant drowned arches */
  for (let i = 0; i < 46; i++) {
    const x = ((i * 173.3 + G.time * (4 + (i % 5))) % (LF.W + 40)) - 20;
    const y = 26 + ((i * 97.7) % 640) + Math.sin(G.time * 0.9 + i) * 7;
    ctx.fillStyle = 'rgba(255,214,140,' + (0.10 + (i % 4) * 0.05) + ')';
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(120,150,210,0.13)'; ctx.lineWidth = 10;
  for (const ax of [90, 420, 760, 1090]) {
    ctx.beginPath(); ctx.arc(ax, 730, 150, Math.PI, 0); ctx.stroke();
  }
};

LF.drawTopBar = function (ctx, G) {
  const m = LF.MISSIONS[G.mission];
  panel(ctx, 16, 10, 1248, 62);
  text(ctx, '🏮 LANTERNFALL', 34, 38, 25, '#ffd166');
  text(ctx, 'Wardens of the Sunken Bell', 36, 60, 13, '#b9c4e8', 'left', false);
  text(ctx, m.name, 430, 36, 19, '#ffffff', 'center');
  text(ctx, '🎯 ' + m.objective, 430, 59, 13.5, '#ffe9a8', 'center', false);
  const foes = LF.foesAlive(G).length, heroes = LF.heroesAlive(G).length;
  text(ctx, 'ROUND ' + G.round, 1010, 36, 19, '#8dffb0', 'center');
  text(ctx, 'Heroes ' + heroes + '/5   ·   Foes left ' + foes, 1010, 59, 13.5, '#ffd9de', 'center', false);
  text(ctx, G.muted ? '🔇 M' : '🔊 M', 1216, 44, 15, '#b9c4e8', 'center');
};

LF.drawTurnOrder = function (ctx, G) {
  const x = LF.PANEL_X, y = 84, w = 446;
  panel(ctx, x, y, w, 196);
  text(ctx, '⏳ TURN ORDER', x + 16, y + 27, 17, '#ffd166');
  text(ctx, 'initiative = SPEED · heroes teal, foes rose', x + w - 14, y + 27, 11.5, '#9aa7cf', 'right', false);
  const order = [];
  for (let i = 0; i < G.queue.length && order.length < 10; i++) {
    const u = G.queue[(G.qIndex + i) % G.queue.length];
    if (u.alive) order.push({ u, now: i === 0 });
  }
  order.forEach((entry, i) => {
    const u = entry.u, col = i % 5, row = Math.floor(i / 5);
    const cx = x + 48 + col * 84, cy = y + 74 + row * 78;
    ctx.fillStyle = entry.now ? 'rgba(255,209,102,0.24)' : 'rgba(255,255,255,0.06)';
    LF.rr(ctx, cx - 39, cy - 34, 78, 72, 10); ctx.fill();
    if (entry.now) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; LF.rr(ctx, cx - 39, cy - 34, 78, 72, 10); ctx.stroke(); }
    ctx.strokeStyle = u.side === 'hero' ? '#37e0c8' : '#ff5d73'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx, cy - 6, 21, 0, 7); ctx.stroke();
    LF.drawUnitSprite(ctx, G, u, cx, cy + 2, 0.62);
    text(ctx, (entry.now ? '▶ ' : (i + 1) + ' ') + u.name, cx, cy + 30, 11.5,
      entry.now ? '#ffd166' : '#e6ebff', 'center');
    text(ctx, 'SPD ' + u.spd, cx + 27, cy - 19, 9, '#c6d2f5', 'center', false);
  });
};

LF.hoverForecast = function (G) {
  const u = LF.active(G);
  if (!u || u.side !== 'hero' || !G.hover || G.mode !== 'battle') return null;
  const t = LF.unitAt(G, G.hover.x, G.hover.y);
  if (!t || t.side !== 'enemy') return null;
  if (G.targeting) return { attacker: u, target: t, ability: true,
    f: LF.forecast(G, u, t, { bonus: u.cls === 'warden' ? 3 : 1, noCounter: true }) };
  if (!LF.canAttack(G, u, t)) return { attacker: u, target: t, outOfRange: true };
  return { attacker: u, target: t, f: LF.forecast(G, u, t, {}) };
};

LF.drawSidePanel = function (ctx, G) {
  const x = LF.PANEL_X, w = 446;
  LF.drawTurnOrder(ctx, G);
  const u = LF.active(G);
  const shown = (G.hover && LF.unitAt(G, G.hover.x, G.hover.y)) || G.inspect || u;
  panel(ctx, x, 290, w, 150);
  if (shown) {
    const c = LF.CLASSES[shown.cls];
    ctx.strokeStyle = shown.side === 'hero' ? '#37e0c8' : '#ff5d73'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x + 52, 348, 36, 0, 7); ctx.stroke();
    LF.drawUnitSprite(ctx, G, shown, x + 52, 356, 1.05);
    text(ctx, shown.name + ' · ' + c.label, x + 104, 320, 20, '#ffffff');
    text(ctx, 'HP ' + shown.hp + '/' + shown.maxHp + (shown.shield ? '  🛡+' + shown.shield : '') +
      (shown.burn ? '  🔥burn' : '') + (shown.stun ? '  💫stun' : ''), x + 104, 343, 14.5, '#8dffb0');
    const pct = shown.hp / shown.maxHp;
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; LF.rr(ctx, x + 104, 350, 300, 9, 4); ctx.fill();
    ctx.fillStyle = pct > 0.5 ? '#5ee06e' : pct > 0.25 ? '#ffc94d' : '#ff5d5d';
    LF.rr(ctx, x + 104, 350, 300 * pct, 9, 4); ctx.fill();
    text(ctx, '👟MOV ' + shown.move + '  🎯RNG ' + shown.rMin + '–' + LF.effectiveRangeMax(G, shown) +
      '  ⚔ATK ' + shown.atk + '  🛡DEF ' + shown.def + '  ⚡SPD ' + shown.spd,
      x + 104, 380, 13.5, '#ffe9a8');
    text(ctx, '✦ ' + c.ability + (shown.cd > 0 ? '  (ready in ' + shown.cd + ')' : '  READY [Q]') +
      ' — ' + c.abilityText, x + 16, 406, 12.5, shown.cd > 0 ? '#9aa7cf' : '#ffd166', 'left', false);
    text(ctx, c.blurb, x + 16, 426, 12, '#9aa7cf', 'left', false);
  }
  /* forecast / intent / hint box */
  panel(ctx, x, 450, w, 92, 'rgba(42,32,66,0.94)');
  const fc = LF.hoverForecast(G);
  if (fc && fc.f) {
    text(ctx, '⚔ FORECAST  ' + fc.attacker.name + ' → ' + fc.target.name, x + 16, 476, 16, '#ffd166');
    text(ctx, 'Damage ' + fc.f.dmg + (fc.f.kills ? '  ☠ LETHAL' : '') + '   ·   Hit ' + fc.f.hit + '%' +
      '   ·   Crit ' + fc.f.crit + '%', x + 16, 500, 15.5, '#ffffff');
    text(ctx, (fc.f.flank ? 'Flanked! +2 dmg.  ' : '') +
      (fc.f.cover ? 'Cover (' + fc.f.terrain + ') −' + fc.f.cover + '% hit.  ' : '') +
      (fc.f.counter ? 'Counterattack −' + fc.f.counter + ' if it survives.' : 'No counterattack.'),
      x + 16, 524, 12.5, '#ffb3c1', 'left', false);
  } else if (fc && fc.outOfRange) {
    text(ctx, '⚔ ' + fc.target.name + ' is out of range', x + 16, 480, 16, '#ffd166');
    text(ctx, 'Move closer (blue tiles) — range ' + u.rMin + '–' + LF.effectiveRangeMax(G, u) +
      '. Red tiles show where ' + u.name + ' can strike.', x + 16, 506, 13, '#e6ebff', 'left', false);
  } else if (u && u.side === 'enemy') {
    text(ctx, '👁 ENEMY INTENT', x + 16, 476, 16, '#ff8fa3');
    wrapText(ctx, G.intent || (u.name + ' is thinking…'), x + 16, 502, w - 32, 15, '#ffffff');
  } else if (u) {
    text(ctx, G.targeting ? '✦ Choose a target for ' + LF.CLASSES[u.cls].ability
      : G.phase === 'move' ? '▶ ' + u.name + ': move (blue), attack (red), ability [Q], or wait [E]'
      : '▶ ' + u.name + ': attack, ability [Q], undo move [Esc], or wait [E]', x + 16, 478, 14.5, '#8dffb0');
    const ht = G.hover ? LF.terrainAt(G, G.hover.x, G.hover.y) : null;
    text(ctx, ht ? 'Tile: ' + ht.name + ' · move cost ' + (ht.pass ? ht.cost : '—') +
      (ht.def ? ' · +' + ht.def + ' DEF' : '') + (ht.cover ? ' · ' + ht.cover + '% cover' : '') +
      (ht.high ? ' · +1 ranged reach, +12% hit' : '') + (ht.shrine ? ' · heals 4/turn' : '')
      : 'Forest = cover · Hill = reach · Shrine = heal · Water/ruin block.',
      x + 16, 504, 12.5, '#b9c4e8', 'left', false);
    text(ctx, 'Flank a foe with an ally opposite for +2 damage and crits.', x + 16, 526, 12.5, '#9aa7cf', 'left', false);
  }
  /* buttons */
  G.buttons = G.buttons.filter(b => b.screen !== 'battle');
  const heroTurn = u && u.side === 'hero' && G.mode === 'battle';
  const btns = [
    { id: 'ability', label: '✦ Ability [Q]' + (u && u.cd > 0 ? ' (' + u.cd + ')' : ''), on: heroTurn && u.cd === 0 },
    { id: 'wait', label: '⏭ Wait [E]', on: heroTurn },
    { id: 'undo', label: '↩ Undo [Esc]', on: heroTurn && G.moved },
    { id: 'restart', label: '⟳ Restart [R]', on: G.mode === 'battle' },
  ];
  btns.forEach((b, i) => {
    const bx = x + i * 112, by = 552, bw = 106, bh = 40;
    ctx.fillStyle = b.on ? (b.id === 'ability' && G.targeting ? '#8a6420' : '#2c4a7a') : 'rgba(255,255,255,0.07)';
    LF.rr(ctx, bx, by, bw, bh, 9); ctx.fill();
    ctx.strokeStyle = b.on ? 'rgba(255,209,102,0.6)' : 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1.5;
    LF.rr(ctx, bx, by, bw, bh, 9); ctx.stroke();
    text(ctx, b.label, bx + bw / 2, by + 25, 13, b.on ? '#ffffff' : '#77809f', 'center');
    G.buttons.push({ id: b.id, x: bx, y: by, w: bw, h: bh, on: b.on, screen: 'battle' });
  });
  /* log */
  panel(ctx, x, 602, w, 76, 'rgba(24,22,44,0.9)');
  G.log.slice(-3).forEach((line, i) =>
    text(ctx, '· ' + line, x + 14, 626 + i * 19, 12.5, i === G.log.slice(-3).length - 1 ? '#e6ebff' : '#9aa7cf', 'left', false));
};

function wrapText(ctx, str, x, y, maxW, size, color) {
  ctx.font = 'bold ' + size + 'px Georgia, serif'; ctx.fillStyle = color; ctx.textAlign = 'left';
  const words = str.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += size + 5; }
    line += word + ' ';
  }
  ctx.fillText(line, x, yy);
}
LF.wrapText = wrapText;

LF.drawBottomBar = function (ctx, G) {
  text(ctx, 'Mouse: click blue tile to move · click red foe to attack · hover = forecast     ' +
    'Keys: WASD/arrows cursor · Enter confirm · Q ability · E wait · Tab inspect · Esc undo · R restart · F fullscreen · M mute · H help',
    640, 706, 12.5, '#9aa7cf', 'center', false);
};

LF.drawBanner = function (ctx, G) {
  if (G.bannerT <= 0 || !G.banner) return;
  const a = Math.min(1, G.bannerT / 0.35);
  ctx.globalAlpha = a;
  ctx.font = 'bold 30px Georgia, serif';
  const w = ctx.measureText(G.banner).width + 56;
  ctx.fillStyle = 'rgba(24,20,48,0.88)';
  LF.rr(ctx, 404 - w / 2, 96, w, 48, 12); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; LF.rr(ctx, 404 - w / 2, 96, w, 48, 12); ctx.stroke();
  text(ctx, G.banner, 404, 129, 30, '#ffd166', 'center');
  ctx.globalAlpha = 1;
};

LF.drawTitle = function (ctx, G) {
  LF.drawBackground(ctx, G);
  /* moon + sunken bell silhouette */
  const moon = ctx.createRadialGradient(1080, 120, 8, 1080, 120, 130);
  moon.addColorStop(0, 'rgba(255,240,200,0.9)'); moon.addColorStop(0.35, 'rgba(255,220,150,0.35)');
  moon.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = moon; ctx.beginPath(); ctx.arc(1080, 120, 130, 0, 7); ctx.fill();
  ctx.fillStyle = '#f7ead0'; ctx.beginPath(); ctx.arc(1080, 120, 44, 0, 7); ctx.fill();
  text(ctx, '🏮', 640, 108, 44, '#ffd166', 'center');
  text(ctx, 'LANTERNFALL', 640, 172, 76, '#ffd166', 'center');
  text(ctx, 'Wardens of the Sunken Bell', 640, 208, 27, '#d9e2ff', 'center', false);
  text(ctx, 'Turn-based grid tactics: five wardens, one drowned bell, four missions that end.',
    640, 240, 16.5, '#9aa7cf', 'center', false);
  /* hero parade */
  LF.HERO_ROSTER.forEach((h, i) => {
    const cx = 400 + i * 120, cy = 316;
    ctx.strokeStyle = '#37e0c8'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(cx, cy + 24, 34, 10, 0, 0, 7); ctx.stroke();
    LF.drawUnitSprite(ctx, G, LF.makeUnit(h[0], h[1], 0, 0), cx, cy, 1.25);
    text(ctx, h[1], cx, cy + 56, 15, '#ffffff', 'center');
    text(ctx, LF.CLASSES[h[0]].label, cx, cy + 74, 12, '#9aa7cf', 'center', false);
  });
  /* mission cards */
  G.buttons = [];
  LF.MISSIONS.forEach((m, i) => {
    const bx = 92 + i * 284, by = 428, bw = 264, bh = 150;
    const locked = i + 1 > G.unlocked;
    panel(ctx, bx, by, bw, bh, locked ? 'rgba(30,27,54,0.75)' : 'rgba(38,44,84,0.95)');
    text(ctx, locked ? '🔒 ' + m.short : m.name, bx + bw / 2, by + 34, 16.5, locked ? '#77809f' : '#ffd166', 'center');
    wrapText(ctx, m.objective, bx + 16, by + 62, bw - 32, 13, locked ? '#77809f' : '#e6ebff');
    text(ctx, locked ? 'Win the previous mission' : '▶  CLICK TO PLAY', bx + bw / 2, by + bh - 18, 14,
      locked ? '#77809f' : '#8dffb0', 'center');
    G.buttons.push({ id: 'mission' + i, x: bx, y: by, w: bw, h: bh, on: !locked, screen: 'title' });
  });
  text(ctx, 'Blue tiles = move · Red tiles = attack range · Turn order panel shows who acts next · Hover a foe for the damage forecast',
    640, 622, 14.5, '#ffe9a8', 'center', false);
  text(ctx, 'Mouse + keyboard (WASD, Enter, Q ability, E wait, Tab inspect, Esc undo, R restart, F fullscreen, M mute, H help)',
    640, 648, 13.5, '#9aa7cf', 'center', false);
  if (G.help) LF.drawHelp(ctx, G);
};

LF.drawHelp = function (ctx, G) {
  ctx.fillStyle = 'rgba(12,10,28,0.82)'; ctx.fillRect(0, 0, LF.W, LF.H);
  panel(ctx, 290, 92, 700, 536, 'rgba(34,31,64,0.98)');
  text(ctx, 'HOW TO PLAY', 640, 140, 32, '#ffd166', 'center');
  const lines = [
    'Units act one at a time in TURN ORDER (highest SPEED first).',
    'On a hero turn: move on blue tiles, then attack a red foe,',
    'use the class ability [Q], or Wait [E]. Attacking first also works.',
    'Hover any foe to see the FORECAST: damage, hit %, crit, counter.',
    'Forest = cover (−20% to be hit, +2 DEF). Hill = +1 ranged reach.',
    'Shrine heals 4 HP a turn. Water and ruins block movement.',
    'Flank: ally on the far side of a foe = +2 damage, more crits.',
    'Watch ENEMY INTENT — the rose arrow shows where it will go.',
    'Abilities cool down over turns. Burn ticks 3, stun skips a turn.',
    'Win each map by defeating the foe force (mission 4: the boss).',
    'If all five wardens fall, the lanterns go out. Press R to retry.',
    '',
    'Keys: WASD/arrows · Enter · Q · E · Tab · Esc · R · F · M · H',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 186 + i * 30, 16.5, '#e6ebff', 'center', false));
  text(ctx, 'Press H or click to close', 640, 596, 14, '#9aa7cf', 'center', false);
};

LF.drawEnding = function (ctx, G) {
  ctx.fillStyle = G.mode === 'victory' ? 'rgba(16,34,30,0.55)' : 'rgba(34,14,24,0.62)';
  ctx.fillRect(0, 0, LF.W, LF.H);
  panel(ctx, 340, 168, 600, 380, 'rgba(30,27,54,0.97)');
  const win = G.mode === 'victory';
  text(ctx, win ? '🏮 VICTORY' : '🌑 THE LANTERNS GO OUT', 640, 248, 44, win ? '#ffd166' : '#ff8fa3', 'center');
  const m = LF.MISSIONS[G.mission];
  text(ctx, win ? m.short + ' is lit again. The bell is silent — for now.'
    : 'The mist takes ' + m.short + '. The wardens will try again.',
    640, 288, 16.5, '#e6ebff', 'center', false);
  const s = G.endStats || { rounds: G.round, dealt: 0, kills: 0, heroesLeft: 0 };
  text(ctx, 'Rounds ' + s.rounds + '   ·   Damage dealt ' + s.dealt + '   ·   Foes defeated ' + s.kills +
    '   ·   Wardens standing ' + s.heroesLeft + '/5', 640, 332, 16, '#ffe9a8', 'center');
  G.buttons = G.buttons.filter(b => b.screen !== 'ending');
  const next = win && G.mission < 3;
  const btns = next
    ? [{ id: 'next', label: '▶ Next mission: ' + LF.MISSIONS[G.mission + 1].short },
       { id: 'retry', label: '⟳ Replay [R]' }, { id: 'title', label: '⌂ Missions' }]
    : [{ id: 'retry', label: win ? '⟳ Play again [R]' : '⟳ Try again [R]' }, { id: 'title', label: '⌂ Missions' }];
  if (win && G.mission === 3)
    text(ctx, '★ CAMPAIGN COMPLETE — the Sunken Bell is raised and rung at dawn. ★', 640, 372, 16, '#8dffb0', 'center');
  btns.forEach((b, i) => {
    const bw = 340, bx = 640 - bw / 2, by = 396 + i * 52;
    ctx.fillStyle = i === 0 ? '#2c6e4a' : '#2c4a7a';
    LF.rr(ctx, bx, by, bw, 42, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 1.5; LF.rr(ctx, bx, by, bw, 42, 10); ctx.stroke();
    text(ctx, b.label, 640, by + 27, 16, '#ffffff', 'center');
    G.buttons.push({ id: b.id, x: bx, y: by, w: bw, h: 42, on: true, screen: 'ending' });
  });
};
