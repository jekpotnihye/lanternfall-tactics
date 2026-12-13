'use strict';
/* Battle state: units, initiative queue, rounds, log, effects. */
LF.makeRng = function (seed) {
  let s = (seed >>> 0) || 123456789;
  return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
};

let unitSeq = 0;
LF.makeUnit = function (cls, name, x, y) {
  const c = LF.CLASSES[cls];
  return {
    id: ++unitSeq, cls, name, side: c.side, x, y, px: x, py: y,
    hp: c.hp, maxHp: c.hp, move: c.move, rMin: c.rMin, rMax: c.rMax,
    atk: c.atk, def: c.def, spd: c.spd, cd: 0, shield: 0,
    burn: 0, stun: 0, alive: true, flash: 0, lungeX: 0, lungeY: 0, bobSeed: unitSeq * 1.37,
  };
};

LF.newGame = function (seed) {
  return {
    mode: 'title', mission: 0, unlocked: 1, seed: seed || 20261213,
    rng: LF.makeRng(seed || 20261213), time: 0, muted: false, help: false,
    units: [], queue: [], qIndex: 0, round: 1, phase: 'move',
    cursor: { x: 1, y: 4 }, hover: null, inspect: null,
    reachable: new Map(), pathPreview: [], targeting: null,
    origin: null, moved: false, busy: 0, aiTimer: 0, aiPlan: null, intent: '',
    log: [], floats: [], particles: [], projectiles: [], shake: 0,
    banner: '', bannerT: 0, buttons: [], stats: { dealt: 0, taken: 0, kills: 0 },
    endStats: null, shotMode: false,
  };
};

LF.startMission = function (G, index) {
  const m = LF.MISSIONS[index];
  G.mission = index; G.mode = 'battle'; G.round = 1; G.qIndex = 0;
  G.units = []; G.log = []; G.floats = []; G.particles = []; G.projectiles = [];
  G.stats = { dealt: 0, taken: 0, kills: 0 }; G.endStats = null; G.targeting = null;
  LF.HERO_ROSTER.forEach((h, i) => G.units.push(LF.makeUnit(h[0], h[1], m.heroes[i][0], m.heroes[i][1])));
  m.foes.forEach(f => G.units.push(LF.makeUnit(f[0], f[1], f[2], f[3])));
  LF.buildQueue(G);
  LF.addLog(G, m.intro);
  LF.beginTurn(G, true);
};

LF.buildQueue = function (G) {
  G.queue = G.units.filter(u => u.alive).slice().sort((a, b) =>
    (b.spd - a.spd) || (a.side === b.side ? a.id - b.id : (a.side === 'hero' ? -1 : 1)));
};

LF.active = function (G) { return G.queue[G.qIndex] || null; };
LF.unitAt = function (G, x, y) { return G.units.find(u => u.alive && u.x === x && u.y === y) || null; };
LF.terrainAt = function (G, x, y) {
  const m = LF.MISSIONS[G.mission];
  if (x < 0 || y < 0 || x >= LF.BOARD.cols || y >= LF.BOARD.rows) return LF.TERRAIN.R;
  return LF.TERRAIN[m.map[y][x]] || LF.TERRAIN['.'];
};
LF.tileChar = function (G, x, y) { return LF.MISSIONS[G.mission].map[y][x]; };
LF.heroesAlive = function (G) { return G.units.filter(u => u.alive && u.side === 'hero'); };
LF.foesAlive = function (G) { return G.units.filter(u => u.alive && u.side === 'enemy'); };
LF.dist = function (a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); };

LF.addLog = function (G, text) { G.log.push(text); if (G.log.length > 5) G.log.shift(); };
LF.addFloat = function (G, x, y, text, color, big) {
  G.floats.push({ x, y, text, color: color || '#fff', t: 0, life: big ? 1.5 : 1.15, big: !!big });
};
LF.burst = function (G, x, y, color, n, speed) {
  for (let i = 0; i < (n || 14); i++) {
    const a = G.rng() * Math.PI * 2, v = (speed || 90) * (0.35 + G.rng() * 0.85);
    G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0,
      life: 0.45 + G.rng() * 0.5, color, r: 2 + G.rng() * 3.4 });
  }
};
LF.showBanner = function (G, text) { G.banner = text; G.bannerT = 1.6; };

LF.beginTurn = function (G, first) {
  let guard = 0;
  while (guard++ < 40) {
    const u = LF.active(G);
    if (!u) { LF.nextRound(G); continue; }
    if (!u.alive) { G.qIndex++; if (G.qIndex >= G.queue.length) LF.nextRound(G); continue; }
    break;
  }
  const u = LF.active(G);
  if (!u || G.mode !== 'battle') return;
  G.phase = 'move'; G.moved = false; G.origin = { x: u.x, y: u.y };
  G.targeting = null; G.inspect = u; G.cursor = { x: u.x, y: u.y };
  if (u.cd > 0) u.cd--;
  const t = LF.terrainAt(G, u.x, u.y);
  if (t.shrine && u.hp < u.maxHp) {
    u.hp = Math.min(u.maxHp, u.hp + 4);
    LF.addFloat(G, u.x, u.y - 0.6, '+4 shrine', '#8dffb0');
    LF.addLog(G, u.name + ' rests in lantern light (+4 HP).');
  }
  if (u.burn > 0) {
    u.burn--; LF.dealDamage(G, u, 3, null, 'burn');
    LF.addLog(G, u.name + ' burns for 3.');
    if (!u.alive) { LF.afterAction(G); return; }
  }
  if (u.stun > 0) {
    u.stun--; LF.addFloat(G, u.x, u.y - 0.7, 'STUNNED', '#ffe066', true);
    LF.addLog(G, u.name + ' is stunned and loses the turn!');
    G.busy = Math.max(G.busy, 0.85);
    setTimeoutSafe(G, () => LF.afterAction(G));
    LF.refreshReachable(G);
    return;
  }
  LF.refreshReachable(G);
  if (u.side === 'enemy') {
    G.aiPlan = LF.planEnemyTurn(G, u);
    G.intent = G.aiPlan ? G.aiPlan.intent : (u.name + ' waits.');
    G.aiTimer = first ? 0.4 : 0.85;
    LF.showBanner(G, 'ENEMY TURN — ' + u.name);
  } else if (!first) {
    LF.showBanner(G, u.name + ' · ' + LF.CLASSES[u.cls].label);
  }
};

/* Deterministic-ish delayed callback driven by update(), not wall clock. */
function setTimeoutSafe(G, fn) { (G.pending = G.pending || []).push({ t: 0.85, fn }); }
LF.schedule = setTimeoutSafe;

LF.nextRound = function (G) {
  G.round++; LF.buildQueue(G); G.qIndex = 0;
  LF.showBanner(G, 'ROUND ' + G.round);
  LF.addLog(G, '— Round ' + G.round + ' —');
  const m = LF.MISSIONS[G.mission];
  if (m.boss && G.round === 4 && !G.reinforced) {
    G.reinforced = true;
    const a = LF.makeUnit('wraith', 'Wraith', 11, 4), b = LF.makeUnit('husk', 'Husk', 11, 0);
    if (!LF.unitAt(G, 11, 4)) G.units.push(a);
    if (!LF.unitAt(G, 11, 0)) G.units.push(b);
    LF.buildQueue(G);
    LF.addLog(G, 'The toll calls two more drowned things!');
    LF.showBanner(G, 'REINFORCEMENTS!');
  }
};

LF.afterAction = function (G) {
  if (LF.checkEnd(G)) return;
  G.qIndex++;
  if (G.qIndex >= G.queue.length) LF.nextRound(G);
  LF.beginTurn(G, false);
};

LF.checkEnd = function (G) {
  if (G.mode !== 'battle') return true;
  const m = LF.MISSIONS[G.mission];
  const boss = G.units.find(u => u.cls === 'bellkeeper');
  const won = m.boss ? (boss && !boss.alive) : LF.foesAlive(G).length === 0;
  if (won) {
    G.mode = 'victory';
    G.unlocked = Math.max(G.unlocked, Math.min(4, G.mission + 2));
    G.endStats = { rounds: G.round, dealt: G.stats.dealt, kills: G.stats.kills,
      heroesLeft: LF.heroesAlive(G).length };
    LF.playSound(G, 'victory');
    return true;
  }
  if (LF.heroesAlive(G).length === 0) {
    G.mode = 'defeat';
    G.endStats = { rounds: G.round, dealt: G.stats.dealt, kills: G.stats.kills, heroesLeft: 0 };
    LF.playSound(G, 'defeat');
    return true;
  }
  return false;
};

LF.refreshReachable = function (G) {
  const u = LF.active(G);
  G.reachable = (u && u.side === 'hero' && G.phase === 'move' && !G.moved)
    ? LF.reachableTiles(G, u) : new Map();
  G.pathPreview = [];
};
