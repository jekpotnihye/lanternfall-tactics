'use strict';
/* Lanternfall entry point: game loop, update, render dispatch, test hooks. */
(function () {
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed')) || 20261213;
  const G = LF.newGame(seed);
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / LF.W, window.innerHeight / LF.H);
    canvas.style.width = Math.floor(LF.W * scale) + 'px';
    canvas.style.height = Math.floor(LF.H * scale) + 'px';
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();
  LF.attachInput(G, canvas);
  if (params.get('shot')) LF.applyShot(G, params.get('shot'));

  function update(dt) {
    G.time += dt;
    if (G.bannerT > 0) G.bannerT -= dt;
    if (G.busy > 0) G.busy -= dt;
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 16);
    for (const u of G.units) {
      if (u.flash > 0) u.flash -= dt;
      u.lungeX *= Math.pow(0.0018, dt); u.lungeY *= Math.pow(0.0018, dt);
      if (!G.anim || G.anim.unit !== u) { u.px += (u.x - u.px) * Math.min(1, dt * 14); u.py += (u.y - u.py) * Math.min(1, dt * 14); }
    }
    if (G.anim) {
      const a = G.anim;
      a.t += dt / a.dur;
      const from = a.path[a.i - 1], to = a.path[a.i];
      const t = Math.min(1, a.t);
      a.unit.px = from.x + (to.x - from.x) * t;
      a.unit.py = from.y + (to.y - from.y) * t;
      if (a.t >= 1) {
        a.unit.x = to.x; a.unit.y = to.y; a.i++; a.t = 0;
        LF.playSound(G, 'step');
        if (a.i >= a.path.length) {
          a.unit.px = a.unit.x; a.unit.py = a.unit.y;
          const done = a.done; G.anim = null;
          if (done) done();
        }
      }
    }
    if (G.pending) {
      for (const p of G.pending) p.t -= dt;
      const ready = G.pending.filter(p => p.t <= 0);
      G.pending = G.pending.filter(p => p.t > 0);
      for (const p of ready) p.fn();
    }
    const u = LF.active(G);
    if (G.mode === 'battle' && u && u.side === 'enemy' && u.alive && !G.anim && G.busy <= 0) {
      G.aiTimer -= dt;
      if (G.aiTimer <= 0) { G.aiTimer = 999; LF.executeEnemyTurn(G, u); }
    }
    for (const f of G.floats) f.t += dt;
    G.floats = G.floats.filter(f => f.t < f.life);
    for (const p of G.particles) p.t += dt;
    G.particles = G.particles.filter(p => p.t < p.life);
    for (const p of G.projectiles) p.t += dt;
    G.projectiles = G.projectiles.filter(p => p.t < p.life);
    LF.updateMusic(G, dt);
  }

  function render() {
    ctx.save();
    if (G.shake > 0.2) ctx.translate((G.rng() - 0.5) * G.shake, (G.rng() - 0.5) * G.shake);
    if (G.mode === 'title') {
      LF.drawTitle(ctx, G);
    } else {
      LF.drawBackground(ctx, G);
      LF.drawTopBar(ctx, G);
      const B = LF.BOARD;
      ctx.fillStyle = 'rgba(16,24,26,0.55)';
      LF.rr(ctx, B.x - 8, B.y - 8, B.cols * B.tile + 16, B.rows * B.tile + 16, 14); ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,0.4)'; ctx.lineWidth = 2;
      LF.rr(ctx, B.x - 8, B.y - 8, B.cols * B.tile + 16, B.rows * B.tile + 16, 14); ctx.stroke();
      for (let y = 0; y < B.rows; y++) for (let x = 0; x < B.cols; x++) LF.drawTerrainTile(ctx, G, x, y);
      LF.drawOverlays(ctx, G);
      LF.drawUnits(ctx, G);
      LF.drawEffects(ctx, G);
      LF.drawSidePanel(ctx, G);
      LF.drawBottomBar(ctx, G);
      LF.drawBanner(ctx, G);
      if (G.mode === 'victory' || G.mode === 'defeat') LF.drawEnding(ctx, G);
      if (G.help) LF.drawHelp(ctx, G);
    }
    ctx.restore();
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt); render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* Deterministic test hooks (develop-web-game workflow). */
  window.advanceTime = function (ms) {
    const steps = Math.max(1, Math.round(ms / (1000 / 60)));
    for (let i = 0; i < steps; i++) update(1 / 60);
    render();
  };
  window.render_game_to_text = function () {
    const u = LF.active(G);
    return JSON.stringify({
      game: 'Lanternfall', mode: G.mode, mission: G.mission, round: G.round,
      note: 'grid 12x9, origin top-left, x right, y down; units act in turn order',
      active: u ? { name: u.name, cls: u.cls, side: u.side, x: u.x, y: u.y, hp: u.hp, cd: u.cd } : null,
      phase: G.phase, targeting: !!G.targeting, intent: G.intent,
      turnOrder: G.queue.filter(o => o.alive).map(o => o.name),
      heroes: LF.heroesAlive(G).map(o => ({ name: o.name, cls: o.cls, x: o.x, y: o.y, hp: o.hp })),
      foes: LF.foesAlive(G).map(o => ({ name: o.name, cls: o.cls, x: o.x, y: o.y, hp: o.hp })),
      reachable: Array.from(G.reachable.values()).map(r => [r.x, r.y]),
      log: G.log.slice(-3), stats: G.stats, unlocked: G.unlocked,
    });
  };
  window.__LF = { G, LF };
})();
