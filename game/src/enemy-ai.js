'use strict';
/* Enemy AI: scores every reachable tile x target, telegraphs its intent, then acts. */
LF.planEnemyTurn = function (G, unit) {
  const reach = LF.reachableTiles(G, unit);
  const heroes = LF.heroesAlive(G);
  if (!heroes.length) return null;
  /* Area abilities first: toll/slam when they catch 2+ heroes. */
  if (unit.cd === 0 && (unit.cls === 'bellkeeper' || unit.cls === 'brute')) {
    const r = unit.cls === 'bellkeeper' ? 2 : 1;
    for (const rec of reach.values()) {
      const caught = heroes.filter(h => Math.abs(h.x - rec.x) + Math.abs(h.y - rec.y) <= r);
      if (caught.length >= 2) {
        return { moveTo: { x: rec.x, y: rec.y }, ability: true, tx: rec.x, ty: rec.y,
          intent: unit.name + ' will ' + LF.CLASSES[unit.cls].ability + ' — ' + caught.length + ' heroes in the blast!' };
      }
    }
  }
  let best = null;
  for (const rec of reach.values()) {
    const ghost = Object.assign({}, unit, { x: rec.x, y: rec.y });
    const terrain = LF.terrainAt(G, rec.x, rec.y);
    for (const h of heroes) {
      const d = Math.abs(h.x - rec.x) + Math.abs(h.y - rec.y);
      const rMax = unit.rMax + ((unit.rMax >= 2 && terrain.high) ? 1 : 0);
      if (d < unit.rMin || d > rMax) continue;
      const f = LF.forecast(G, ghost, h, {});
      let score = f.dmg * (f.hit / 100) * 2 - f.counter * 0.8 + terrain.def * 1.5 + terrain.cover * 0.05;
      if (f.kills) score += 40;
      if (h.cls === 'mender' || h.cls === 'mage') score += 4;   /* hunt the back line */
      if (h.hp <= 10) score += 6;
      score -= rec.cost * 0.15;
      if (!best || score > best.score) best = { score, moveTo: { x: rec.x, y: rec.y }, target: h,
        useAbility: unit.cd === 0 && ['warden','husk','wraith','spitter'].includes(unit.cls) && d <= (unit.cls === 'spitter' ? 3 : 1) };
    }
  }
  if (best) {
    const verb = best.useAbility ? LF.CLASSES[unit.cls].ability + ' on ' : 'attack ';
    return { moveTo: best.moveTo, targetId: best.target.id, ability: best.useAbility,
      tx: best.target.x, ty: best.target.y,
      intent: unit.name + ' intends to ' + verb + best.target.name + ' (' + best.target.hp + ' HP).' };
  }
  /* No shot: advance toward the nearest hero, preferring cover. */
  let bestMove = null;
  for (const rec of reach.values()) {
    const nearest = Math.min.apply(null, heroes.map(h => Math.abs(h.x - rec.x) + Math.abs(h.y - rec.y)));
    const t = LF.terrainAt(G, rec.x, rec.y);
    const score = -nearest * 3 + t.def * 1.2 + t.cover * 0.04 - rec.cost * 0.1;
    if (!bestMove || score > bestMove.score) bestMove = { score, moveTo: { x: rec.x, y: rec.y } };
  }
  return { moveTo: bestMove ? bestMove.moveTo : { x: unit.x, y: unit.y }, targetId: null,
    intent: unit.name + ' advances through the mist…' };
};

LF.executeEnemyTurn = function (G, unit) {
  const plan = G.aiPlan || LF.planEnemyTurn(G, unit);
  G.intent = '';
  if (!plan) { LF.afterAction(G); return; }
  const finish = () => {
    if (G.mode !== 'battle' || !unit.alive) { LF.afterAction(G); return; }
    const target = plan.targetId ? G.units.find(u => u.id === plan.targetId && u.alive) : null;
    if (plan.ability && (unit.cls === 'bellkeeper' || unit.cls === 'brute')) {
      LF.useAbility(G, unit, unit.x, unit.y);
    } else if (target && plan.ability && unit.cd === 0) {
      LF.useAbility(G, unit, target.x, target.y);
    } else if (target && LF.canAttack(G, unit, target)) {
      LF.strike(G, unit, target, {});
    } else if (target) {
      LF.addLog(G, unit.name + ' cannot reach ' + target.name + ' and waits.');
    } else {
      LF.addLog(G, unit.name + ' advances.');
    }
    G.busy = Math.max(G.busy, 0.75);
    LF.schedule(G, () => LF.afterAction(G));
  };
  if (plan.moveTo && (plan.moveTo.x !== unit.x || plan.moveTo.y !== unit.y)) {
    const reach = LF.reachableTiles(G, unit);
    const path = LF.pathTo(reach, plan.moveTo.x, plan.moveTo.y);
    LF.animateMove(G, unit, path.length ? path : [plan.moveTo], finish);
  } else finish();
};

/* Smooth tile-to-tile movement shared by heroes and enemies. */
LF.animateMove = function (G, unit, path, done) {
  if (!path || path.length < 2) {
    if (path && path.length === 1) { unit.x = path[0].x; unit.y = path[0].y; unit.px = unit.x; unit.py = unit.y; }
    if (done) done();
    return;
  }
  G.anim = { unit, path, i: 1, t: 0, dur: 0.16, done };
  G.busy = Math.max(G.busy, 0.16 * (path.length - 1) + 0.05);
  LF.playSound(G, 'step');
};
