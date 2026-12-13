'use strict';
/* Screenshot presets (?shot=cover|ability|enemy|victory): stage real battle states
   through the game's own systems so every shot is an honest render. */
function place(G, name, x, y, hp) {
  const u = G.units.find(o => o.name === name && o.alive) || G.units.find(o => o.name === name);
  if (!u) return null;
  u.x = x; u.y = y; u.px = x; u.py = y;
  if (hp !== undefined) u.hp = hp;
  return u;
}
function placeFoe(G, cls, nth, x, y, hp) {
  const list = G.units.filter(o => o.cls === cls);
  const u = list[nth || 0];
  if (!u) return null;
  u.x = x; u.y = y; u.px = x; u.py = y;
  if (hp !== undefined) u.hp = hp;
  return u;
}
function setActive(G, unit) {
  LF.buildQueue(G);
  G.queue = [unit].concat(G.queue.filter(u => u.id !== unit.id));
  G.qIndex = 0; G.phase = 'move'; G.moved = false; G.targeting = null;
  G.origin = { x: unit.x, y: unit.y }; G.inspect = unit;
  G.cursor = { x: unit.x, y: unit.y };
  LF.refreshReachable(G);
}

LF.applyShot = function (G, shot) {
  G.shotMode = true; G.unlocked = 4;
  if (shot === 'cover') {
    LF.startMission(G, 1); G.round = 3;
    place(G, 'Bram', 5, 4, 29); place(G, 'Sera', 5, 2, 24); place(G, 'Pip', 3, 3, 23);
    const noor = place(G, 'Noor', 4, 5, 19); place(G, 'Alba', 3, 6, 25);
    const brute = placeFoe(G, 'brute', 0, 6, 5, 31);
    placeFoe(G, 'husk', 0, 7, 4, 14); placeFoe(G, 'wraith', 0, 8, 6, 20);
    placeFoe(G, 'spitter', 0, 10, 2, 18); placeFoe(G, 'husk', 1, 9, 7, 21);
    placeFoe(G, 'spitter', 1, 11, 4, 12); placeFoe(G, 'husk', 2, 8, 1, 9);
    G.log = ['Sera flanks the Brute — +2 damage!', 'Pip hits Spitter for 8 from the High Stones.',
      'Noor to act: blue = move, red = Sunburst range.'];
    G.stats = { dealt: 57, taken: 18, kills: 0 };
    setActive(G, noor);
    G.hover = { x: brute.x, y: brute.y };
    G.pathPreview = LF.pathTo(G.reachable, 5, 5);
    LF.addFloat(G, 7, 3.2, '-8', '#ffdf6b');
    LF.addFloat(G, 5, 3.15, 'FLANKED!', '#ffd166', true);
    G.banner = ''; G.bannerT = 0;
  } else if (shot === 'ability') {
    LF.startMission(G, 2); G.round = 4;
    place(G, 'Bram', 5, 4, 24); place(G, 'Sera', 4, 6, 19); place(G, 'Noor', 3, 5, 16);
    const pip = place(G, 'Pip', 4, 3, 21); place(G, 'Alba', 2, 4, 25);
    placeFoe(G, 'brute', 0, 7, 4, 26); placeFoe(G, 'husk', 0, 7, 3, 15);
    placeFoe(G, 'husk', 1, 8, 4, 21); placeFoe(G, 'spitter', 0, 10, 2, 18);
    placeFoe(G, 'wraith', 0, 8, 6, 13); placeFoe(G, 'spitter', 1, 11, 5, 18);
    placeFoe(G, 'husk', 2, 9, 7, 21); placeFoe(G, 'wraith', 1, 9, 8, 20);
    G.log = ['Alba kindles Bram: +12 HP, lantern shield.', 'Brute slams — Bram counters for 4.',
      'Pip readies Lantern Volley over the shrine lane.'];
    setActive(G, pip);
    G.targeting = { tiles: LF.abilityTargets(G, pip) };
    G.hover = { x: 7, y: 4 };
    G.banner = 'LANTERN VOLLEY'; G.bannerT = 1.2;
  } else if (shot === 'enemy') {
    LF.startMission(G, 3); G.round = 5;
    place(G, 'Bram', 6, 4, 21); place(G, 'Sera', 7, 6, 17); place(G, 'Pip', 3, 2, 14);
    place(G, 'Noor', 4, 7, 12); place(G, 'Alba', 3, 5, 19);
    const boss = placeFoe(G, 'bellkeeper', 0, 8, 4, 27);
    placeFoe(G, 'brute', 0, 8, 2, 22); placeFoe(G, 'wraith', 0, 7, 6, 11);
    placeFoe(G, 'spitter', 0, 11, 2, 18); placeFoe(G, 'spitter', 1, 11, 6, 9);
    placeFoe(G, 'husk', 0, 7, 3, 8); placeFoe(G, 'husk', 1, 10, 5, 15);
    boss.cd = 0;
    G.log = ['Noor Sunbursts the Bellkeeper — BURNING!', 'Sera pierces Husk and Wraith in one line.',
      'The bell begins to toll… spread out!'];
    setActive(G, boss);
    G.aiPlan = LF.planEnemyTurn(G, boss);
    G.intent = G.aiPlan.intent;
    G.aiTimer = 999;
    G.hover = null;
    G.banner = 'ENEMY TURN — THE BELLKEEPER'; G.bannerT = 1.4;
    LF.addFloat(G, 8, 3.1, 'BURNING', '#ffb347', true);
    boss.burn = 1;
  } else if (shot === 'victory') {
    LF.startMission(G, 3); G.round = 7;
    place(G, 'Bram', 2, 4, 18); place(G, 'Sera', 2, 6, 15); place(G, 'Pip', 1, 2, 14);
    place(G, 'Noor', 2, 7, 9); const alba = place(G, 'Alba', 1, 5, 19);
    const boss = placeFoe(G, 'bellkeeper', 0, 9, 4, 0);
    boss.alive = false;
    placeFoe(G, 'brute', 0, 8, 2, 0).alive = false;
    placeFoe(G, 'wraith', 0, 8, 6, 6);
    placeFoe(G, 'spitter', 0, 11, 2, 10); placeFoe(G, 'spitter', 1, 11, 6, 18);
    placeFoe(G, 'husk', 0, 7, 3, 0).alive = false;
    placeFoe(G, 'husk', 1, 10, 5, 12);
    G.stats = { dealt: 148, taken: 71, kills: 3 };
    setActive(G, alba);
    G.log = ['Bram Shield Slams the Bellkeeper — STUNNED!', 'Noor Sunbursts for 13. The bell cracks!',
      'Pip looses the final arrow…'];
    LF.checkEnd(G);
    G.banner = ''; G.bannerT = 0;
  }
};
