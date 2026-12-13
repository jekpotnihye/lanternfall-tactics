'use strict';
/* Input: mouse + keyboard. Click blue to move, red foe to attack, Q ability, E wait. */
LF.tileFromPixel = function (mx, my) {
  const B = LF.BOARD;
  const x = Math.floor((mx - B.x) / B.tile), y = Math.floor((my - B.y) / B.tile);
  return LF.inBoard(x, y) ? { x, y } : null;
};

LF.heroMoveTo = function (G, x, y) {
  const u = LF.active(G);
  const path = LF.pathTo(G.reachable, x, y);
  if (!path.length) return false;
  G.moved = true; G.phase = 'action'; G.pathPreview = [];
  LF.animateMove(G, u, path, () => { G.reachable = new Map(); });
  LF.addLog(G, u.name + ' moves to ' + LF.terrainAt(G, x, y).name + '.');
  return true;
};

LF.heroAttack = function (G, target) {
  const u = LF.active(G);
  LF.strike(G, u, target, {});
  G.busy = Math.max(G.busy, 0.8);
  LF.schedule(G, () => LF.afterAction(G));
};

LF.finishHeroTurn = function (G, why) {
  const u = LF.active(G);
  if (why) LF.addLog(G, u.name + ' ' + why + '.');
  LF.playSound(G, 'turn');
  LF.afterAction(G);
};

LF.activateTile = function (G, x, y) {
  if (G.mode !== 'battle' || G.busy > 0 || G.anim) return;
  const u = LF.active(G);
  if (!u || u.side !== 'hero') return;
  const occ = LF.unitAt(G, x, y);
  if (occ) G.inspect = occ;
  if (G.targeting) {
    if (G.targeting.tiles.some(t => t.x === x && t.y === y)) {
      const cls = u.cls;
      if (cls === 'lancer' && !G.units.some(o => o.alive && o.side === 'enemy' &&
          ((o.x === x && Math.sign(o.y - u.y) === Math.sign(y - u.y) && x === u.x) ||
           (o.y === y && Math.sign(o.x - u.x) === Math.sign(x - u.x) && y === u.y)))) {
        LF.addLog(G, 'No foe in that line — pick a direction with an enemy.');
        return;
      }
      G.targeting = null;
      LF.useAbility(G, u, x, y);
      G.busy = Math.max(G.busy, 0.9);
      LF.schedule(G, () => LF.afterAction(G));
    } else {
      G.targeting = null;
      LF.addLog(G, 'Ability cancelled.');
    }
    return;
  }
  if (occ && occ.side === 'enemy' && LF.canAttack(G, u, occ)) { LF.heroAttack(G, occ); return; }
  if (G.phase === 'move' && !G.moved && G.reachable.has(LF.key(x, y)) && !(x === u.x && y === u.y)) {
    LF.heroMoveTo(G, x, y); return;
  }
  if (occ && occ.side === 'enemy') LF.addLog(G, occ.name + ' is out of ' + u.name + "'s range — move closer first.");
};

LF.toggleAbility = function (G) {
  const u = LF.active(G);
  if (G.mode !== 'battle' || !u || u.side !== 'hero' || G.busy > 0) return;
  if (G.targeting) { G.targeting = null; return; }
  if (u.cd > 0) { LF.addLog(G, LF.CLASSES[u.cls].ability + ' ready in ' + u.cd + ' turn(s).'); return; }
  const tiles = LF.abilityTargets(G, u);
  if (!tiles.length) { LF.addLog(G, 'No valid target for ' + LF.CLASSES[u.cls].ability + ' from here.'); return; }
  G.targeting = { tiles };
  LF.playSound(G, 'select');
  LF.addLog(G, 'Choose a target for ' + LF.CLASSES[u.cls].ability + ' (gold tiles).');
};

LF.undoMove = function (G) {
  const u = LF.active(G);
  if (!u || u.side !== 'hero' || !G.moved || G.busy > 0 || G.anim) return;
  u.x = G.origin.x; u.y = G.origin.y; u.px = u.x; u.py = u.y;
  G.moved = false; G.phase = 'move'; G.targeting = null;
  LF.refreshReachable(G);
  LF.addLog(G, u.name + ' steps back — choose again.');
};

LF.handleButton = function (G, id) {
  if (id.indexOf('mission') === 0) {
    const i = Number(id.slice(7));
    if (i + 1 <= G.unlocked) { LF.startMission(G, i); LF.playSound(G, 'turn'); }
    return;
  }
  switch (id) {
    case 'ability': LF.toggleAbility(G); break;
    case 'wait': if (LF.active(G) && LF.active(G).side === 'hero') LF.finishHeroTurn(G, 'waits, lantern raised'); break;
    case 'undo': LF.undoMove(G); break;
    case 'restart': case 'retry': LF.startMission(G, G.mission); break;
    case 'next': LF.startMission(G, Math.min(3, G.mission + 1)); break;
    case 'title': G.mode = 'title'; G.buttons = []; break;
  }
};

LF.attachInput = function (G, canvas) {
  const toLocal = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return { x: (ev.clientX - rect.left) * LF.W / rect.width, y: (ev.clientY - rect.top) * LF.H / rect.height };
  };
  canvas.addEventListener('mousemove', (ev) => {
    const p = toLocal(ev);
    G.mouse = p;
    const tile = LF.tileFromPixel(p.x, p.y);
    G.hover = tile;
    if (tile) {
      G.cursor = tile;
      const u = LF.active(G);
      if (G.mode === 'battle' && u && u.side === 'hero' && G.phase === 'move' && !G.moved &&
          G.reachable.has(LF.key(tile.x, tile.y))) {
        G.pathPreview = LF.pathTo(G.reachable, tile.x, tile.y);
      } else G.pathPreview = [];
    }
  });
  canvas.addEventListener('click', (ev) => {
    const p = toLocal(ev);
    if (G.help) { G.help = false; return; }
    for (const b of G.buttons) {
      if (b.on && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        LF.handleButton(G, b.id); return;
      }
    }
    const tile = LF.tileFromPixel(p.x, p.y);
    if (tile) LF.activateTile(G, tile.x, tile.y);
  });
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
    if (k === 'f') {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (canvas.requestFullscreen) canvas.requestFullscreen();
      return;
    }
    if (k === 'm') { LF.toggleMute(G); return; }
    if (k === 'h') { G.help = !G.help; return; }
    if (G.help) { G.help = false; return; }
    if (G.mode === 'title') {
      if (k === 'enter' || k === ' ') LF.startMission(G, 0);
      if (['1', '2', '3', '4'].includes(k)) LF.handleButton(G, 'mission' + (Number(k) - 1));
      return;
    }
    if (G.mode === 'victory' || G.mode === 'defeat') {
      if (k === 'r') LF.startMission(G, G.mission);
      if (k === 'enter' || k === ' ') LF.handleButton(G, G.mode === 'victory' && G.mission < 3 ? 'next' : 'retry');
      if (k === 'escape') { G.mode = 'title'; G.buttons = []; }
      return;
    }
    const moveCursor = (dx, dy) => {
      G.cursor = { x: Math.max(0, Math.min(11, G.cursor.x + dx)), y: Math.max(0, Math.min(8, G.cursor.y + dy)) };
      G.hover = G.cursor;
      const u = LF.active(G);
      if (u && u.side === 'hero' && G.phase === 'move' && G.reachable.has(LF.key(G.cursor.x, G.cursor.y)))
        G.pathPreview = LF.pathTo(G.reachable, G.cursor.x, G.cursor.y);
      else G.pathPreview = [];
      LF.playSound(G, 'select');
    };
    if (k === 'arrowleft' || k === 'a') moveCursor(-1, 0);
    else if (k === 'arrowright' || k === 'd') moveCursor(1, 0);
    else if (k === 'arrowup' || k === 'w') moveCursor(0, -1);
    else if (k === 'arrowdown' || k === 's') moveCursor(0, 1);
    else if (k === 'enter' || k === ' ') LF.activateTile(G, G.cursor.x, G.cursor.y);
    else if (k === 'q') LF.toggleAbility(G);
    else if (k === 'e') { const u = LF.active(G); if (u && u.side === 'hero' && G.busy <= 0) LF.finishHeroTurn(G, 'waits, lantern raised'); }
    else if (k === 'escape') { if (G.targeting) G.targeting = null; else LF.undoMove(G); }
    else if (k === 'r') LF.startMission(G, G.mission);
    else if (k === 'tab') {
      ev.preventDefault();
      const alive = G.units.filter(u => u.alive);
      const idx = alive.indexOf(G.inspect);
      G.inspect = alive[(idx + 1) % alive.length];
      G.cursor = { x: G.inspect.x, y: G.inspect.y }; G.hover = G.cursor;
    }
  });
};
