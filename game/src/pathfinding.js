'use strict';
/* Grid movement: Dijkstra over terrain costs, path rebuild, range overlays. */
LF.key = function (x, y) { return x + ',' + y; };
LF.inBoard = function (x, y) { return x >= 0 && y >= 0 && x < LF.BOARD.cols && y < LF.BOARD.rows; };

LF.reachableTiles = function (G, unit) {
  const best = new Map();
  const startK = LF.key(unit.x, unit.y);
  best.set(startK, { x: unit.x, y: unit.y, cost: 0, prev: null });
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    const curRec = best.get(LF.key(cur.x, cur.y));
    if (!curRec || cur.cost > curRec.cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!LF.inBoard(nx, ny)) continue;
      const t = LF.terrainAt(G, nx, ny);
      if (!t.pass) continue;
      const occ = LF.unitAt(G, nx, ny);
      if (occ && occ.id !== unit.id) continue;
      const cost = cur.cost + t.cost;
      if (cost > unit.move) continue;
      const k = LF.key(nx, ny), old = best.get(k);
      if (!old || cost < old.cost) {
        best.set(k, { x: nx, y: ny, cost, prev: LF.key(cur.x, cur.y) });
        frontier.push({ x: nx, y: ny, cost });
      }
    }
  }
  return best;
};

LF.pathTo = function (reachable, x, y) {
  const path = [];
  let k = LF.key(x, y), guard = 0;
  while (k && guard++ < 40) {
    const rec = reachable.get(k);
    if (!rec) return [];
    path.unshift({ x: rec.x, y: rec.y });
    k = rec.prev;
  }
  return path;
};

/* Tiles a unit could attack from its current position (Manhattan ring). */
LF.attackTiles = function (G, unit, fromX, fromY) {
  const fx = fromX === undefined ? unit.x : fromX;
  const fy = fromY === undefined ? unit.y : fromY;
  let rMax = unit.rMax;
  if (unit.rMax >= 2 && LF.terrainAt(G, fx, fy).high) rMax += 1; /* hill extends ranged aim */
  const out = [];
  for (let y = 0; y < LF.BOARD.rows; y++) for (let x = 0; x < LF.BOARD.cols; x++) {
    const d = Math.abs(x - fx) + Math.abs(y - fy);
    if (d >= unit.rMin && d <= rMax) out.push({ x, y });
  }
  return out;
};

LF.effectiveRangeMax = function (G, unit) {
  return unit.rMax + ((unit.rMax >= 2 && LF.terrainAt(G, unit.x, unit.y).high) ? 1 : 0);
};

LF.canAttack = function (G, attacker, target) {
  const d = LF.dist(attacker, target);
  return d >= attacker.rMin && d <= LF.effectiveRangeMax(G, attacker);
};

/* Threat map: every tile any living foe could strike next turn (for the danger tint). */
LF.threatTiles = function (G) {
  const set = new Set();
  for (const foe of LF.foesAlive(G)) {
    const reach = LF.reachableTiles(G, foe);
    for (const rec of reach.values()) {
      for (const t of LF.attackTiles(G, foe, rec.x, rec.y)) set.add(LF.key(t.x, t.y));
    }
  }
  return set;
};
