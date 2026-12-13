'use strict';
/* Combat: damage forecast, attacks, counterattacks, abilities, status effects. */
LF.isFlanked = function (G, attacker, target) {
  /* An ally of the attacker standing on the far side of the target. */
  const dx = Math.sign(target.x - attacker.x), dy = Math.sign(target.y - attacker.y);
  if (Math.abs(target.x - attacker.x) + Math.abs(target.y - attacker.y) !== 1) return false;
  const beyond = LF.unitAt(G, target.x + dx, target.y + dy);
  return !!(beyond && beyond.side === attacker.side && beyond.id !== attacker.id);
};

LF.forecast = function (G, attacker, target, opts) {
  opts = opts || {};
  const t = LF.terrainAt(G, target.x, target.y);
  const flank = LF.isFlanked(G, attacker, target);
  let dmg = attacker.atk + (opts.bonus || 0) - target.def - t.def + (flank ? 2 : 0);
  dmg = Math.max(1, dmg);
  let hit = 92 - t.cover + (LF.terrainAt(G, attacker.x, attacker.y).high ? 12 : 0) + (flank ? 10 : 0);
  if (opts.sure) hit = 100;
  hit = Math.max(40, Math.min(100, hit));
  const crit = flank || LF.terrainAt(G, attacker.x, attacker.y).high ? 18 : 8;
  let counter = 0;
  if (!opts.noCounter && target.alive && target.side !== attacker.side && LF.canAttack(G, target, attacker)) {
    counter = Math.max(1, Math.round((target.atk - attacker.def - LF.terrainAt(G, attacker.x, attacker.y).def) / 2));
  }
  return { dmg, hit, crit, counter, flank, cover: t.cover, terrain: t.name,
    kills: dmg >= target.hp + target.shield };
};

LF.dealDamage = function (G, target, amount, source, kind) {
  if (!target.alive) return 0;
  let left = amount;
  if (target.shield > 0 && kind !== 'burn') {
    const absorbed = Math.min(target.shield, left);
    target.shield -= absorbed; left -= absorbed;
    if (absorbed > 0) LF.addFloat(G, target.x, target.y - 0.95, 'shield -' + absorbed, '#bfe3ff');
  }
  target.hp -= left; target.flash = 0.35;
  if (source && source.side === 'hero') G.stats.dealt += left;
  if (target.side === 'hero') G.stats.taken += left;
  if (target.hp <= 0) {
    target.hp = 0; target.alive = false;
    if (source && source.side === 'hero') G.stats.kills++;
    LF.burst(G, target.x, target.y, target.side === 'hero' ? '#ffd166' : '#c9a7eb', 26, 130);
    LF.addFloat(G, target.x, target.y - 0.8, target.name + ' falls!', '#ffffff', true);
    LF.addLog(G, target.name + ' (' + LF.CLASSES[target.cls].label + ') is defeated!');
    LF.playSound(G, 'fall');
  }
  return left;
};

LF.strike = function (G, attacker, target, opts) {
  opts = opts || {};
  const f = LF.forecast(G, attacker, target, opts);
  attacker.lungeX = Math.sign(target.x - attacker.x) * 0.22;
  attacker.lungeY = Math.sign(target.y - attacker.y) * 0.22;
  const ranged = LF.dist(attacker, target) > 1 || attacker.rMax > 1;
  if (ranged) G.projectiles.push({ x0: attacker.x, y0: attacker.y - 0.35, x1: target.x, y1: target.y - 0.3,
    t: 0, life: 0.34, color: LF.CLASSES[attacker.cls].accent, kind: attacker.cls });
  LF.playSound(G, ranged ? 'shoot' : 'swing');
  const roll = G.rng() * 100;
  if (roll > f.hit) {
    LF.addFloat(G, target.x, target.y - 0.8, 'MISS' + (f.cover ? ' (cover!)' : ''), '#d7dbe8', true);
    LF.addLog(G, attacker.name + ' misses ' + target.name + (f.cover ? ' — the ' + f.terrain + ' cover saves it.' : '.'));
    return { hit: false, dmg: 0, forecast: f };
  }
  let dmg = f.dmg;
  const crit = G.rng() * 100 < f.crit;
  if (crit) dmg = Math.round(dmg * 1.5);
  LF.burst(G, target.x, target.y, crit ? '#ffd166' : '#ff8fa3', crit ? 22 : 13, 110);
  LF.addFloat(G, target.x, target.y - 0.85, (crit ? 'CRIT ' : '') + '-' + dmg, crit ? '#ffd166' : '#ffdf6b', crit);
  LF.addLog(G, attacker.name + ' hits ' + target.name + ' for ' + dmg + (crit ? ' (critical!)' : '') +
    (f.flank ? ' — flanked!' : '') + '.');
  LF.dealDamage(G, target, dmg, attacker, 'hit');
  G.shake = Math.max(G.shake, crit ? 5 : 2.5);
  LF.playSound(G, 'hit');
  if (opts.burn && target.alive) { target.burn = Math.max(target.burn, 2); LF.addFloat(G, target.x, target.y - 1.25, 'BURNING', '#ffb347'); }
  if (opts.stun && target.alive) { target.stun = 1; LF.addFloat(G, target.x, target.y - 1.25, 'STUNNED', '#ffe066', true); }
  if (opts.drain && target.alive !== undefined && attacker.alive) {
    const heal = Math.min(6, attacker.maxHp - attacker.hp);
    if (heal > 0) { attacker.hp += heal; LF.addFloat(G, attacker.x, attacker.y - 0.8, '+' + heal + ' drained', '#bfe3ff'); }
  }
  /* Counterattack at half strength if the defender survives in range. */
  if (target.alive && f.counter > 0 && attacker.alive && !opts.noCounter) {
    LF.schedule(G, () => {
      if (!target.alive || !attacker.alive || G.mode !== 'battle') return;
      LF.addFloat(G, attacker.x, attacker.y - 0.85, 'counter -' + f.counter, '#ffb3c1');
      LF.addLog(G, target.name + ' counters ' + attacker.name + ' for ' + f.counter + '.');
      target.lungeX = Math.sign(attacker.x - target.x) * 0.18;
      target.lungeY = Math.sign(attacker.y - target.y) * 0.18;
      LF.dealDamage(G, attacker, f.counter, target, 'hit');
      LF.checkEnd(G);
    });
  }
  return { hit: true, dmg, crit, forecast: f };
};

/* Ability targeting rules per class: what tiles may be chosen. */
LF.abilityTargets = function (G, unit) {
  const out = [];
  const push = (x, y) => { if (LF.inBoard(x, y)) out.push({ x, y }); };
  switch (unit.cls) {
    case 'warden': case 'husk': case 'wraith':
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const t = LF.unitAt(G, unit.x + dx, unit.y + dy);
        if (t && t.side !== unit.side) push(unit.x + dx, unit.y + dy);
      } break;
    case 'lancer':
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]])
        for (let i = 1; i <= 4; i++) push(unit.x + dx * i, unit.y + dy * i);
      break;
    case 'archer':
      for (let y = 0; y < LF.BOARD.rows; y++) for (let x = 0; x < LF.BOARD.cols; x++) {
        const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
        if (d >= 2 && d <= 4) push(x, y);
      } break;
    case 'mage': case 'spitter':
      for (let y = 0; y < LF.BOARD.rows; y++) for (let x = 0; x < LF.BOARD.cols; x++) {
        const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
        if (d >= 1 && d <= 3) push(x, y);
      } break;
    case 'mender':
      for (const a of G.units) if (a.alive && a.side === 'hero' && LF.dist(unit, a) <= 3) push(a.x, a.y);
      break;
    case 'brute': case 'bellkeeper':
      push(unit.x, unit.y); break;
  }
  return out;
};

LF.useAbility = function (G, unit, tx, ty) {
  const cls = LF.CLASSES[unit.cls];
  unit.cd = cls.cd;
  LF.addLog(G, unit.name + ' uses ' + cls.ability + '!');
  LF.showBanner(G, cls.ability.toUpperCase());
  const foesNear = (cx, cy, r) => G.units.filter(u => u.alive && u.side !== unit.side &&
    Math.abs(u.x - cx) + Math.abs(u.y - cy) <= r);
  switch (unit.cls) {
    case 'warden': {
      const t = LF.unitAt(G, tx, ty); if (t) LF.strike(G, unit, t, { bonus: 3, stun: true, noCounter: true });
      LF.playSound(G, 'slam'); break;
    }
    case 'husk': {
      const t = LF.unitAt(G, tx, ty); if (t) LF.strike(G, unit, t, { bonus: 1, burn: true });
      break;
    }
    case 'wraith': {
      const t = LF.unitAt(G, tx, ty); if (t) LF.strike(G, unit, t, { bonus: 2, drain: true, noCounter: true });
      LF.playSound(G, 'drain'); break;
    }
    case 'lancer': {
      const dx = Math.sign(tx - unit.x), dy = Math.sign(ty - unit.y);
      let hitAny = false;
      for (let i = 1; i <= 4; i++) {
        const t = LF.unitAt(G, unit.x + dx * i, unit.y + dy * i);
        if (t && t.side !== unit.side) { LF.strike(G, unit, t, { bonus: 2, noCounter: true }); hitAny = true; }
        LF.burst(G, unit.x + dx * i, unit.y + dy * i, '#a8f0d1', 5, 60);
      }
      if (!hitAny) LF.addLog(G, 'The spear whistles through empty air.');
      LF.playSound(G, 'shoot'); break;
    }
    case 'archer': case 'mage': case 'spitter': {
      const burn = unit.cls !== 'archer';
      LF.burst(G, tx, ty, unit.cls === 'mage' ? '#ffb347' : '#d8f26e', 30, 150);
      G.shake = Math.max(G.shake, 4);
      for (const t of foesNear(tx, ty, 1)) LF.strike(G, unit, t, { bonus: unit.cls === 'mage' ? 1 : -1, burn, noCounter: true, sure: unit.cls === 'mage' });
      LF.playSound(G, 'boom'); break;
    }
    case 'mender': {
      const t = LF.unitAt(G, tx, ty);
      if (t && t.side === 'hero') {
        const heal = Math.min(15, t.maxHp - t.hp);
        t.hp += heal; t.shield += 4; t.burn = 0;
        LF.addFloat(G, t.x, t.y - 0.85, '+' + heal + ' HP  shield+4', '#8dffb0', true);
        LF.burst(G, t.x, t.y, '#ffe9a8', 20, 80);
        LF.addLog(G, 'Alba kindles ' + t.name + ': +' + heal + ' HP, lantern shield, burn cleansed.');
      }
      LF.playSound(G, 'heal'); break;
    }
    case 'brute': {
      G.shake = 7; LF.burst(G, unit.x, unit.y, '#f2c14e', 30, 140);
      for (const t of foesNear(unit.x, unit.y, 1)) LF.strike(G, unit, t, { bonus: 2, noCounter: true });
      LF.playSound(G, 'slam'); break;
    }
    case 'bellkeeper': {
      G.shake = 9; LF.burst(G, unit.x, unit.y, '#ffd166', 44, 180);
      for (const t of foesNear(unit.x, unit.y, 2)) LF.strike(G, unit, t, { bonus: 0, noCounter: true });
      LF.addLog(G, 'The drowned bell tolls — the water itself strikes!');
      LF.playSound(G, 'bell'); break;
    }
  }
};
