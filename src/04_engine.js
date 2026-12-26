/* ================= 04 engine · 칸 이동과 틱 전투 ================= */
let UID = 1;
const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
const PROJ_COL = { arrow: '#f4ead2', fire: '#ff8a3c', bolt: '#7ad7ff', holy: '#fff1a8', dark: '#b07aff', wisp: '#7fd4f5' };
const W = {
  map: null, units: [], occ: null, danger: null, fx: [], proj: [], casts: [], texts: [], timers: [], respawns: [], t: 0, mode: 'town',
  ctrl: null, target: null, intent: null, queued: -1, pet: null, scn: null, auto: false, potionCd: 0, swapCd: 0, combatT: 0,
  zoneKills: 0, eliteAt: 25, shake: 0, benchT: 0
};

/* ---------- 기본 도우미 ---------- */
function inMap(x, y) { const m = W.map; return x >= 0 && y >= 0 && x < m.w && y < m.h; }
function unitAt(x, y) { return inMap(x, y) ? W.occ[y * W.map.w + x] : null; }
function freeTile(x, y) { if (!inMap(x, y)) return false; const i = y * W.map.w + x; return !W.map.solid[i] && !W.occ[i]; }
function place(u, x, y) { u.x = x; u.y = y; u.fx = x; u.fy = y; u.mv = null; W.occ[y * W.map.w + x] = u; }
function freeOcc(u) { const i = u.y * W.map.w + u.x; if (W.occ[i] === u) W.occ[i] = null; }
function addTimer(d, fn) { W.timers.push({ t: W.t + d, fn }); }
function busy(u) { return !!(u.mv || u.act || u.buffs.stun || u.buffs.freeze || (u.ai && u.ai.cast)); }
function addBuff(u, k, d) { if (!u || u.dead) return; u.buffs[k] = Math.max(u.buffs[k] || 0, d); }
function allies() { return W.units.filter(u => u.kind === 'cmd' && !u.dead); }
function enemiesNear(x, y, r) { return W.units.filter(u => u.kind === 'mon' && !u.dead && cheb(u.x, u.y, x, y) <= r); }
function portalAt(x, y) { return W.map.portals.find(p => p.x === x && p.y === y) || null; }
function nearestEnemy(u, maxD, lvCap) {
  let best = null, bd = 1e9;
  for (const e of W.units) {
    if (e.dead || e.kind !== 'mon') continue;
    const d = cheb(u.x, u.y, e.x, e.y); if (d > maxD) continue;
    const onMe = e.ai.state === 'aggro';
    if (lvCap && e.lv > lvCap && !onMe) continue;
    const sc = d - (onMe ? 2 : 0);
    if (sc < bd) { bd = sc; best = e; }
  }
  return best;
}
function nearestAlly(m, maxD) {
  let best = null, bd = 1e9;
  for (const a of W.units) { if (a.dead || a.kind !== 'cmd') continue; const d = cheb(m.x, m.y, a.x, a.y); if (d <= maxD && d < bd) { bd = d; best = a; } }
  return best;
}
function lowestAlly(u, r) {
  let best = null, bp = 2;
  for (const a of W.units) { if (a.dead || a.kind !== 'cmd' || cheb(u.x, u.y, a.x, a.y) > r) continue; const p = a.hp / a.maxHp; if (p < bp) { bp = p; best = a; } }
  return best;
}
function nearFree(x, y, maxR) {
  const m = W.map, ok = (xx, yy) => freeTile(xx, yy) && (!m.reach || m.reach[yy * m.w + xx]);
  if (ok(x, y)) return { x, y };
  for (let r = 1; r <= (maxR || 6); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    if (ok(x + dx, y + dy)) return { x: x + dx, y: y + dy };
  }
  return null;
}
function markCombat() { W.combatT = 4; }
function fx(type, x, y, o) { W.fx.push(Object.assign({ type, x, y, t: 0, dur: 0.3 }, o || {})); }
function fxSlash(x, y, face, big) { fx('slash', x, y, { dur: big ? 0.26 : 0.2, face: face || 1, big: !!big }); }
function fxPuff(x, y, col) { fx('puff', x, y, { dur: 0.42, col: col || '#e6e1f0' }); }
function fxBuff(u, col) { fx('buff', u.x, u.y, { dur: 0.7, u, col }); }
function floatText(x, y, txt, cls, ox) { W.texts.push({ x, y, txt: String(txt), cls: cls || 'dmg', t: 0, dur: cls === 'skill' ? 1.1 : 0.85, ox: ox == null ? (Math.random() - 0.5) * 0.5 : ox }); if (W.texts.length > 40) W.texts.shift(); }
function shake(a) { W.shake = Math.max(W.shake, a); }

/* ---------- 유닛 ---------- */
function mkUnit(o) {
  return Object.assign({
    id: UID++, x: 0, y: 0, fx: 0, fy: 0, face: 1, mv: null, act: null, hp: 1, maxHp: 1, mp: 0, maxMp: 0, tick: 0, maxTick: 100, regen: 25,
    atk: 1, matk: 1, def: 0, mdef: 0, crit: 0, range: 1, arm: 'N', fly: false, undead: false, dtype: 'phys', buffs: {}, flash: 0,
    dead: false, deadT: 0, gone: false, side: 'enemy', kind: 'mon', anim: Math.random() * 10, tired: false, runCost: 10
  }, o);
}
function applyCmdStats(u) {
  const c = u.c, st = calcStats(c), cl = CLASSES[c.cls];
  u.maxHp = st.maxHp; u.maxMp = st.maxMp; u.atk = st.atk; u.matk = st.matk; u.def = st.def; u.mdef = st.mdef; u.crit = st.crit; u.regen = st.regen; u.maxTick = st.maxTick;
  u.range = cl.range; u.arm = cl.arm; u.dtype = cl.dtype; u.runCost = cl.runCost; u.name = c.name; u.lv = c.lv; u.spr = cmdSprite(c.cls, c.tier);
  if (W.pet && W.pet.p.kind === 'pebble' && u === W.ctrl) u.def *= 1 + 0.1 * petStage(W.pet.p) + 0.004 * W.pet.p.lv;
  if (u.hp > u.maxHp) u.hp = u.maxHp; if (u.mp > u.maxMp) u.mp = u.maxMp;
}
function cmdUnit(ci) {
  const c = G.s.cmd[ci], u = mkUnit({ side: 'ally', kind: 'cmd', ci, c, tick: 100 });
  u.hp = c.hp; u.mp = c.mp; applyCmdStats(u); u.hp = clamp(c.hp, 0, u.maxHp); u.mp = clamp(c.mp, 0, u.maxMp);
  return u;
}
function syncCmd(u) { if (u && u.kind === 'cmd' && !u.swapped) { u.c.hp = Math.max(0, Math.round(u.hp)); u.c.mp = Math.max(0, Math.round(u.mp)); } }
function refreshCmdUnits() { for (const u of W.units) if (u.kind === 'cmd' && !u.dead) applyCmdStats(u); hudDirty(); }
function monUnit(id) {
  const d = MON[id], st = monStats(d);
  return mkUnit({
    side: 'enemy', kind: 'mon', mid: id, d, name: d.name, lv: d.lv, hp: st.hp, maxHp: st.hp, atk: st.atk, matk: st.atk, def: st.def, mdef: st.mdef, crit: 0.03,
    range: d.range || 1, arm: d.arm || 'N', fly: !!d.fly, undead: !!d.undead, dtype: d.dtype || 'phys', regen: 100 / (d.int || 2.2), moveDur: d.spd || 0.36,
    tick: Math.random() * 40, exp: st.exp, gold: st.gold, grp: -1,
    ai: { state: 'idle', home: null, wt: Math.random() * 3, target: null, cds: {}, used: {}, cast: null, aggro: d.aggro || 0, path: null, pi: 0, np: 0 },
    spr: G.spr.mon[id]
  });
}
function reskinUnits() {      // 그림체를 바꾸면 이미 나와 있는 유닛의 그림도 갈아 끼운다
  for (const u of W.units) {
    if (u.kind === 'cmd') u.spr = cmdSprite(u.c.cls, u.c.tier);
    else if (u.kind === 'mon') u.spr = G.spr.mon[u.mid];
    else if (u.kind === 'npc') { const o = u.nobj ? G.spr.obj[u.nobj] : null; u.spr = o ? { fr: [o], mode: 'one', h: o.h } : G.spr.npc[u.nid]; }
  }
}
function spawnMon(id, gi, pos) {
  const m = W.map; let p = pos;
  if (!p) {
    const g = m.def.spawns[gi];
    for (let k = 0; k < 50 && !p; k++) {
      const x = ri(g[2], g[4]), y = ri(g[3], g[5]);
      if (freeTile(x, y) && m.reach[y * m.w + x] && !portalAt(x, y) && (!W.ctrl || cheb(x, y, W.ctrl.x, W.ctrl.y) >= 6)) p = { x, y };
    }
  }
  if (!p) return null;
  const u = monUnit(id); place(u, p.x, p.y); u.grp = gi; u.ai.home = { x: p.x, y: p.y }; W.units.push(u); return u;
}

/* ---------- 맵 진입 ---------- */
function enterMap(id, x, y) {
  W.units.forEach(syncCmd);
  const s = G.s, m = getMap(id);
  W.map = m; W.units = []; W.occ = new Array(m.w * m.h).fill(null); W.danger = new Uint8Array(m.w * m.h);
  W.fx = []; W.proj = []; W.casts = []; W.texts = []; W.timers = []; W.respawns = [];
  W.target = null; W.intent = null; W.queued = -1; W.combatT = 0; W.zoneKills = 0; W.eliteAt = 22 + ri(0, 8); W.scn = null; W.ctrl = null; W.pet = null;
  W.mode = m.def.scn ? 'scn' : (m.safe ? 'town' : 'field');
  if (W.mode !== 'scn') { s.map = id; s.seen[id] = 1; }
  for (const n of m.npcs) {
    const o = n.obj ? G.spr.obj[n.obj] : null;
    const u = mkUnit({ side: 'npc', kind: 'npc', nid: n.id, name: NPCS[n.id].name, role: NPCS[n.id].role, isObj: !!n.obj, nobj: n.obj || null, spr: o ? { fr: [o], mode: 'one', h: o.h } : G.spr.npc[n.id] });
    place(u, n.x, n.y); W.units.push(u);
  }
  if (W.mode === 'scn') {
    const spots = [[10, 15], [9, 15], [11, 15], [10, 16]]; let k = 0;
    s.cmd.forEach((c, i) => { const st = calcStats(c); c.hp = st.maxHp; c.mp = st.maxMp; const u = cmdUnit(i); const p = nearFree(spots[k][0], spots[k][1], 4); k++; place(u, p.x, p.y); W.units.push(u); if (i === s.active) W.ctrl = u; });
    if (!W.ctrl) W.ctrl = W.units.find(u => u.kind === 'cmd');
  } else {
    if (!(s.cmd[s.active] && s.cmd[s.active].hp > 0)) {
      let i = s.cmd.findIndex(c => c.hp > 0);
      if (i < 0) { s.cmd.forEach(c => { const st = calcStats(c); c.hp = Math.round(st.maxHp * 0.5); c.mp = Math.round(st.maxMp * 0.5); }); i = 0; }
      s.active = i;
    }
    const u = cmdUnit(s.active);
    const p = nearFree(x == null ? m.entry.x : x, y == null ? m.entry.y : y, 8) || { x: m.entry.x, y: m.entry.y };
    place(u, p.x, p.y); W.units.push(u); W.ctrl = u;
  }
  if (m.def.spawns) m.def.spawns.forEach((g, gi) => { for (let i = 0; i < g[1]; i++) spawnMon(g[0], gi); });
  setupPet(); camSnap(); hudDirty(); bgmPlay(m.def.bgm);
  if (W.mode === 'town') W.auto = false;
  G.dirty = true;
}
function setupPet() {
  const s = G.s, c = W.ctrl;
  W.pet = (s.petActive >= 0 && s.pets[s.petActive] && c) ? { p: s.pets[s.petActive], x: c.fx - 0.7, y: c.fy, cd: 2, face: 1 } : null;
  for (const u of W.units) if (u.kind === 'cmd' && !u.dead) applyCmdStats(u);
}

/* ---------- 길찾기 (BFS) ---------- */
const _pf = { prev: null, q: null, st: null, gen: 0 };
function findPath(u, goal, gx, gy, maxN) {
  const m = W.map, w = m.w, h = m.h, n = w * h;
  if (!_pf.prev || _pf.prev.length < n) { _pf.prev = new Int32Array(n); _pf.q = new Int32Array(n); _pf.st = new Int32Array(n); _pf.gen = 0; }
  const prev = _pf.prev, q = _pf.q, st = _pf.st, gen = ++_pf.gen, s = u.y * w + u.x;
  let qh = 0, qt = 0, found = -1, best = s, bd = Math.abs(u.x - gx) + Math.abs(u.y - gy);
  q[qt++] = s; st[s] = gen; prev[s] = -1; maxN = maxN || n;
  while (qh < qt && qh < maxN) {
    const i = q[qh++], x = i % w, y = (i / w) | 0;
    if (i !== s && goal(x, y)) { found = i; break; }
    const d = Math.abs(x - gx) + Math.abs(y - gy); if (d < bd) { bd = d; best = i; }
    for (let k = 0; k < 4; k++) {
      const xx = x + DX[k], yy = y + DY[k]; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = yy * w + xx; if (st[j] === gen || m.solid[j]) continue;
      const o = W.occ[j]; if (o && o !== u) continue;
      st[j] = gen; prev[j] = i; q[qt++] = j;
    }
  }
  let e = found >= 0 ? found : best; if (e === s) return [];
  const path = []; while (e !== s && e >= 0) { path.push({ x: e % w, y: (e / w) | 0 }); e = prev[e]; }
  return path.reverse();
}
function stepUnit(u, nx, ny, dur) {
  if (!freeTile(nx, ny)) return false;
  freeOcc(u); const fx0 = u.x, fy0 = u.y;
  if (nx !== u.x) u.face = nx > u.x ? 1 : -1;
  u.x = nx; u.y = ny; W.occ[ny * W.map.w + nx] = u; u.mv = { fx: fx0, fy: fy0, t: 0, dur };
  return true;
}
function cmdStep(u, nx, ny, preferWalk) {
  const slow = !!u.buffs.slow;
  if (W.map.safe) return stepUnit(u, nx, ny, 0.15);
  if (u.tired && u.tick >= 38) u.tired = false;
  if (!preferWalk && !u.tired) {
    if (u.tick >= u.runCost) { if (stepUnit(u, nx, ny, slow ? 0.22 : 0.15)) { u.tick -= u.runCost; return true; } return false; }
    u.tired = true;
  }
  return stepUnit(u, nx, ny, slow ? 0.36 : 0.26);
}
function approach(u, t, range) {
  const ap = u.ap;
  if (!ap || ap.t !== t || W.t - ap.at > 0.5 || ap.pi >= ap.path.length || ap.tx !== t.x || ap.ty !== t.y) {
    u.ap = { t, at: W.t, pi: 0, tx: t.x, ty: t.y, path: findPath(u, (x, y) => cheb(x, y, t.x, t.y) <= range, t.x, t.y, 0) };
  }
  const n = u.ap.path[u.ap.pi]; if (!n) return false;
  const left = u.ap.path.length - u.ap.pi;
  const ok = cmdStep(u, n.x, n.y, left <= 2 && u.tick - u.runCost < ATK_COST);
  if (ok) u.ap.pi++; else u.ap = null;
  return ok;
}

/* ---------- 전투 ---------- */
function affinity(src, dst, type) {
  let m = 1; const a = src.arm, b = dst.arm;
  if (TRI[a] === b) m *= 1.3; else if (TRI[b] === a) m *= 0.8;
  if (dst.fly) { if (a === 'A') m *= 1.5; else if (a === 'S' || a === 'P' || a === 'R') m *= 0.85; }
  if (dst.undead) { if (a === 'H' || type === 'holy') m *= 1.5; else if (a === 'A') m *= 0.8; }
  return m;
}
function hit(src, dst, o) {
  if (!dst || dst.dead) return 0;
  const type = o.type || 'phys', phys = type === 'phys';
  const a = (phys ? src.atk : src.matk) * (src.buffs.bless ? 1.2 : 1);
  const d = (phys ? dst.def : dst.mdef) * (dst.buffs.bless ? 1.2 : 1);
  const base = a * (o.mult || 1) * (0.9 + Math.random() * 0.2);
  let dmg = Math.max(base * 0.15, base - d * 0.6);
  const aff = affinity(src, dst, type); dmg *= aff;
  let crit = false; if (o.forceCrit || Math.random() < (src.crit || 0)) { dmg *= 1.6; crit = true; }
  if (dst.buffs.guard) dmg *= 0.55;
  dmg = Math.max(1, Math.round(dmg));
  dst.hp -= dmg; dst.flash = 0.14;
  const resist = dst.d && dst.d.boss ? 0.35 : (dst.d && dst.d.elite ? 0.6 : 1);
  if (o.stun) addBuff(dst, 'stun', o.stun * resist);
  if (o.slow) addBuff(dst, 'slow', o.slow);
  if (o.freeze) addBuff(dst, 'freeze', o.freeze * resist);
  floatText(dst.x, dst.y - (dst.spr && dst.spr.big ? 1.6 : 0.7), dmg, dst.kind === 'cmd' ? 'hurt' : (crit ? 'crit' : 'dmg'));
  if (aff > 1.05 && dst.kind === 'mon') floatText(dst.x, dst.y - 1.25, '유리!', 'adv'); else if (aff < 0.95 && dst.kind === 'mon') floatText(dst.x, dst.y - 1.25, '불리', 'dis');
  fx('spark', dst.x, dst.y, { dur: 0.18, col: crit ? '#ffd23f' : '#ffffff' });
  sfx(dst.kind === 'cmd' ? 'hurt' : (crit ? 'crit' : 'hit')); if (crit) shake(2.5);
  markCombat();
  if (dst.kind === 'mon') aggro(dst, src.kind === 'cmd' ? src : W.ctrl);
  if (dst.hp <= 0) kill(dst, src);
  return dmg;
}
function healUnit(u, amt) {
  if (!u || u.dead) return; amt = Math.round(amt);
  u.hp = Math.min(u.maxHp, u.hp + amt); floatText(u.x, u.y - 0.7, '+' + amt, 'heal'); fx('heal', u.x, u.y, { dur: 0.6, u });
}
function aggro(m, t) {
  const ai = m.ai; if (!t || t.dead || m.dead) return;
  if (ai.state !== 'aggro') {
    ai.state = 'aggro'; ai.target = t; fx('alert', m.x, m.y, { dur: 0.5, u: m });
    if (m.d.fam || m.pack != null) for (const o of W.units) {
      if (o === m || o.dead || o.kind !== 'mon' || o.ai.state === 'aggro') continue;
      if ((m.pack != null && o.pack === m.pack) || (m.d.fam && o.d.fam === m.d.fam && cheb(o.x, o.y, m.x, m.y) <= 2)) { o.ai.state = 'aggro'; o.ai.target = t; }
    }
  } else if (!ai.target || ai.target.dead || Math.random() < 0.25) ai.target = t;
}
function kill(u, src) {
  if (u.dead) return;
  u.dead = true; u.deadT = 0; u.hp = 0; u.act = null; u.mv = null; u.fx = u.x; u.fy = u.y; freeOcc(u);
  if (u.ai && u.ai.cast) endCast(u.ai.cast);
  fxPuff(u.x, u.y);
  if (u.kind === 'mon') onMonKilled(u); else if (u.kind === 'cmd') onCmdDown(u);
  hudDirty();
}
function onMonKilled(m) {
  if (W.target === m) W.target = null;
  if (W.intent && W.intent.target === m) W.intent = null;
  for (const a of W.units) if (a.aiTarget === m) a.aiTarget = null;
  sfx('kill');
  if (m.noReward) return;
  const s = G.s;
  if (m.summoned) { gainExp(Math.round(m.exp * 0.3), m.lv); return; }
  s.kills++;
  const e = gainExp(m.exp, m.lv); dropLoot(m); petKill();
  if (e) floatText(m.x, m.y + 0.25, 'EXP +' + e, 'exp', 0);
  if (W.mode === 'field') {
    W.zoneKills++; if (m.grp >= 0) W.respawns.push({ t: W.t + ri(7, 13), id: m.mid, g: m.grp });
    questEvent('kill', W.map.id);
  }
  if (W.scn && m === W.scn.boss) scnEnd(true);
  G.dirty = true;
}
function isDeployed(i) { return W.units.some(u => u.kind === 'cmd' && !u.dead && u.ci === i); }
function gainExp(base, mlv) {
  let shown = 0;
  G.s.cmd.forEach((c, i) => {
    if (c.lv >= MAXLV) return;
    let e = base; const diff = c.lv - mlv;
    if (diff >= 10) e *= 0.2; else if (diff >= 6) e *= 0.5;
    if (!isDeployed(i)) e *= 0.5;
    e = Math.max(1, Math.round(e)); if (W.ctrl && W.ctrl.ci === i) shown = e;
    addExp(c, e);
  });
  return shown;
}
function addExp(c, e) {
  if (c.lv >= MAXLV) return;
  c.exp += e; let up = false;
  while (c.lv < MAXLV && c.exp >= expNeed(c.lv)) { c.exp -= expNeed(c.lv); c.lv++; c.sp += 3; up = true; }
  if (c.lv >= MAXLV) c.exp = 0;
  if (up) onLevelUp(c);
}
function onLevelUp(c) {
  if (c.auto) autoAlloc(c);
  const u = W.units.find(x => x.kind === 'cmd' && x.c === c && !x.dead), st = calcStats(c);
  if (u) { applyCmdStats(u); u.hp = u.maxHp; u.mp = u.maxMp; fx('levelup', u.x, u.y, { dur: 1.0, u }); floatText(u.x, u.y - 1.3, 'LEVEL UP!', 'lv'); }
  else if (c.hp > 0) { c.hp = st.maxHp; c.mp = st.maxMp; }
  uiLog(c.name + ' 레벨 ' + c.lv + ' 달성!', 'good'); sfx('level'); hudDirty();
  if (c.tier < 5 && c.lv === TIER_LV[c.tier]) uiLog(c.name + ' 전직 가능! 마을의 교관 한울을 찾아가세요.', 'gold');
  const s = G.s;
  if (c === s.cmd[0] && s.cmd.length < 4 && c.lv === RECRUIT_LV[s.cmd.length]) uiLog('새 부지휘관을 영입할 수 있습니다. 교관 한울에게 가 보세요.', 'gold');
  G.dirty = true;
}
function addGold(n) { G.s.gold += n; hudDirty(); }
function addItem(id, n, quiet) { G.s.inv[id] = (G.s.inv[id] || 0) + n; if (!quiet) uiLog(ITEMS[id].name + (n > 1 ? ' ×' + n : '') + ' 획득', 'item'); hudDirty(); }
function addGear(id, quiet) { const g = gearInfo(id); if (!g) return; G.s.gear.push({ id, plus: 0 }); if (!quiet) uiLog('장비 획득: ' + g.name, 'gold'); if (G.s.gear.length > 60) { const it = G.s.gear.shift(); G.s.gold += Math.round(gearInfo(it.id).price * 0.35); } }
function dropLoot(m) {
  const s = G.s, d = m.d, lv = m.lv, el = !!d.elite;
  const gold = Math.max(1, Math.round(m.gold * (0.7 + Math.random() * 0.6)));
  addGold(gold); floatText(m.x, m.y - 0.15, '+' + gold + 'G', 'gold', 0);
  if (chance(el ? 1 : 0.11)) addItem(lv < 8 ? 'hp1' : (lv < 18 ? (chance(.6) ? 'hp2' : 'hp1') : (chance(.5) ? 'hp3' : 'hp2')), el ? 3 : 1);
  if (chance(el ? 0.7 : 0.05)) addItem(lv < 14 ? 'mp1' : 'mp2', el ? 2 : 1);
  if (chance(el ? 1 : 0.04)) {
    const zt = W.map.def.gearTier || 0, tier = Math.min(4, zt + ((el || chance(.22)) ? 1 : 0));
    const cls = chance(.65) ? pick(s.cmd).cls : pick(CLASS_ORDER), cl = CLASSES[cls];
    addGear(chance(.5) ? 'w_' + cl.wtype + '_' + tier : 'a_' + cl.atype + '_' + tier);
  }
  if (chance(el ? 0.12 : 0.003)) { const k = pick(PET_ORDER); s.eggs[k] = (s.eggs[k] || 0) + 1; uiLog(PETS[k].egg + '을 주웠다!', 'gold'); }
  if (chance(el ? 0.3 : 0.005)) addGear(pick(['c_str', 'c_dex', 'c_int', 'c_vit']));
  if (chance(0.008)) addItem('fruit', 1);
}
function petKill() {
  const s = G.s;
  if (s.egg) {
    s.egg.warm++;
    if (s.egg.warm >= EGG_NEED) {
      const kind = s.egg.kind; s.egg = null; s.pets.push({ kind, lv: 1, exp: 0 });
      if (s.petActive < 0) s.petActive = s.pets.length - 1;
      setupPet(); uiBanner('알이 부화했다!', PETS[kind].names[0] + ' 탄생'); sfx('hatch'); questCheck();
    }
    hudDirty();
  }
  const pet = W.pet;
  if (pet && pet.p.lv < PET_MAXLV) {
    const p = pet.p; p.exp++;
    if (p.exp >= petNeed(p.lv)) {
      p.exp = 0; const st0 = petStage(p); p.lv++;
      if (petStage(p) > st0) { uiBanner('펫이 진화했다!', petName(p)); sfx('hatch'); if (W.ctrl) fx('levelup', W.ctrl.x, W.ctrl.y, { dur: 1, u: W.ctrl }); }
      else uiLog(petName(p) + ' Lv.' + p.lv, 'good');
      refreshCmdUnits();
    }
  }
}
function onCmdDown(u) {
  u.c.hp = 0; uiLog(u.c.name + ' 쓰러짐!', 'bad'); sfx('die');
  if (W.mode === 'scn') {
    if (u === W.ctrl) { const nx = W.units.find(a => a.kind === 'cmd' && !a.dead); if (nx) setCtrl(nx); }
    if (!W.units.some(a => a.kind === 'cmd' && !a.dead)) scnEnd(false);
    return;
  }
  const idx = G.s.cmd.findIndex((c, i) => i !== u.ci && c.hp > 0);
  if (idx >= 0) addTimer(0.7, () => fieldSwap(idx, true)); else addTimer(0.4, defeat);
}
function setCtrl(u) {
  if (!u || u.dead || u.kind !== 'cmd') return;
  W.ctrl = u; G.s.active = u.ci; W.intent = null; W.queued = -1; W.target = null; u.aiTarget = null; setupPet(); hudDirty();
}
function fieldSwap(ci, forced) {
  const s = G.s, old = W.ctrl, c = s.cmd[ci];
  if (!c || c.hp <= 0) { if (!forced) uiDeny('쓰러진 지휘관입니다. 여관에서 쉬게 하세요.'); return false; }
  if (!forced) {
    if (old && old.ci === ci) return false;
    if (W.swapCd > 0) { uiDeny('교대 대기 중'); return false; }
    if (old && busy(old)) return false;
  }
  const x = old ? old.x : W.map.entry.x, y = old ? old.y : W.map.entry.y;
  if (old) { syncCmd(old); if (!old.dead) freeOcc(old); old.swapped = true; old.dead = true; old.gone = true; W.units = W.units.filter(v => v !== old); }
  const p = nearFree(x, y, 6) || { x, y }, u = cmdUnit(ci);
  u.tick = forced ? 60 : 30; place(u, p.x, p.y); W.units.push(u); W.ctrl = u; s.active = ci; W.swapCd = 2.5; W.intent = null; W.queued = -1; W.target = null;
  for (const m of W.units) if (m.kind === 'mon' && m.ai.target === old) m.ai.target = u;
  setupPet(); fxPuff(p.x, p.y, '#ffe9a0'); sfx('swap'); hudDirty();
  return true;
}
function defeat() {
  uiBanner('전멸…', '마을에서 정신을 차립니다'); G.paused++;
  setTimeout(() => {
    G.paused--; const s = G.s, loss = Math.floor(s.gold * 0.05); s.gold -= loss;
    s.cmd.forEach(c => { const st = calcStats(c); c.hp = Math.round(st.maxHp * 0.5); c.mp = Math.round(st.maxMp * 0.5); });
    W.units = [];
    fadeTo(() => { enterMap('town'); if (loss > 0) uiLog('골드 ' + loss + 'G를 잃었습니다.', 'bad'); saveGame(); });
  }, 1500);
}

/* ---------- 기본 공격과 스킬 ---------- */
function projKind(u) { return u.dtype === 'magic' ? 'bolt' : (u.dtype === 'holy' ? 'holy' : 'arrow'); }
function shoot(src, t, o) { W.proj.push({ x: src.fx + 0.5, y: src.fy + 0.35, t, src, o, kind: o.kind, speed: o.speed || 14, lx: t.x, ly: t.y, life: 0, ang: 0 }); }
function basicAttack(u, t) {
  u.tick -= ATK_COST; markCombat();
  const ranged = u.range > 2, cl = CLASSES[u.c.cls];
  u.act = {
    t: 0, dur: 0.34, hitAt: 0.14, hit: false, tx: t.x, ty: t.y, lunge: !ranged, fn: () => {
      if (ranged) shoot(u, t, { kind: projKind(u), mult: cl.bm, type: u.dtype });
      else { fxSlash(t.x, t.y, u.face); hit(u, t, { mult: cl.bm, type: u.dtype }); }
    }
  };
  sfx(ranged ? (u.dtype === 'phys' ? 'shoot' : 'magic') : 'slash');
}
function skillAt(u, i) { const c = u.c; return (i >= 0 && i < 3 && i < c.tier) ? CLASSES[c.cls].skills[i] : null; }
function canCast(u, sk) { return u.tick >= sk.cost && u.mp >= sk.mp; }
function castSkill(u, sk, t) {
  u.tick -= sk.cost; u.mp -= sk.mp; markCombat();
  const P = skillPower(u.c);
  floatText(u.x, u.y - 1.2, sk.name, 'skill');
  u.act = { t: 0, dur: 0.42, hitAt: 0.18, hit: false, tx: t ? t.x : u.x, ty: t ? t.y : u.y, lunge: !!(sk.lunge && t), fn: () => SKILL_FN[sk.id](u, t, P) };
  sfx('skill');
}
const SKILL_FN = {
  smash(u, t, P) { fxSlash(t.x, t.y, u.face, true); hit(u, t, { mult: 1.9 * P }); shake(2); },
  whirl(u, t, P) { fx('ring', u.x, u.y, { dur: 0.3, r: 1.4, col: '#eef3fa' }); enemiesNear(u.x, u.y, 1).forEach(e => hit(u, e, { mult: 1.35 * P })); },
  guard(u) { addBuff(u, 'guard', 10); fxBuff(u, '#8fb8ff'); sfx('buff'); },
  pierce(u, t, P) {
    const dx = sgn(t.x - u.x), dy = sgn(t.y - u.y);
    for (let i = 1; i <= 3; i++) { const x = u.x + dx * i, y = u.y + dy * i; fxSlash(x, y, u.face); const e = unitAt(x, y); if (e && e.kind === 'mon' && !e.dead) hit(u, e, { mult: 1.6 * P }); }
  },
  sweep(u, t, P) { fx('ring', u.x, u.y, { dur: 0.32, r: 2.4, col: '#b9d3c0' }); enemiesNear(u.x, u.y, 2).forEach(e => hit(u, e, { mult: 1.15 * P, slow: 3 })); },
  thrust(u, t, P) { fxSlash(t.x, t.y, u.face, true); hit(u, t, { mult: 2.9 * P }); shake(3); },
  charge(u, t, P) {
    if (cheb(u.x, u.y, t.x, t.y) > 1) {
      let best = null, bd = 1e9;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = t.x + dx, y = t.y + dy; if ((dx || dy) && freeTile(x, y)) { const d = cheb(x, y, u.x, u.y); if (d < bd) { bd = d; best = { x, y }; } } }
      if (best) { fx('trail', u.x, u.y, { dur: 0.25, x2: best.x, y2: best.y }); freeOcc(u); const fx0 = u.x, fy0 = u.y; if (best.x !== u.x) u.face = best.x > u.x ? 1 : -1; u.x = best.x; u.y = best.y; W.occ[best.y * W.map.w + best.x] = u; u.mv = { fx: fx0, fy: fy0, t: 0, dur: 0.12 }; u.ap = null; }
    }
    fxSlash(t.x, t.y, u.face, true); hit(u, t, { mult: 1.8 * P, stun: 1.2 }); shake(3);
  },
  trample(u, t, P) { fx('ring', u.x, u.y, { dur: 0.3, r: 1.4, col: '#f0b541' }); enemiesNear(u.x, u.y, 1).forEach(e => hit(u, e, { mult: 1.25 * P, stun: 0.8 })); shake(2); },
  gale(u) { addBuff(u, 'haste', 10); fxBuff(u, '#ffe066'); sfx('buff'); },
  double(u, t, P) { shoot(u, t, { kind: 'arrow', mult: 1.05 * P }); addTimer(0.13, () => { if (!u.dead && !t.dead) { shoot(u, t, { kind: 'arrow', mult: 1.05 * P }); sfx('shoot'); } }); },
  rain(u, t, P) {
    const cx = t.x, cy = t.y;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) fx('arrowfall', cx + dx, cy + dy, { dur: 0.34, delay: Math.random() * 0.1 });
    addTimer(0.32, () => { if (!u.dead) enemiesNear(cx, cy, 1).forEach(e => hit(u, e, { mult: 1.2 * P })); });
  },
  snipe(u, t, P) { shoot(u, t, { kind: 'arrow', mult: 3.0 * P, speed: 24, big: true }); },
  fire(u, t, P) {
    shoot(u, t, { kind: 'fire', mult: 1.6 * P, type: 'magic', onHit: pos => { fx('boom', pos.x, pos.y, { dur: 0.36, col: '#ff8a3c' }); sfx('boom'); enemiesNear(pos.x, pos.y, 1).forEach(e => { if (e !== t) hit(u, e, { mult: 0.9 * P, type: 'magic' }); }); } });
  },
  frost(u, t, P) { const cx = t.x, cy = t.y; fx('frost', cx, cy, { dur: 0.5 }); sfx('frost'); enemiesNear(cx, cy, 1).forEach(e => hit(u, e, { mult: 1.0 * P, type: 'magic', freeze: 2.5 })); },
  bolt(u, t, P) {
    fx('bolt', t.x, t.y, { dur: 0.22 }); sfx('boom'); shake(3);
    const others = enemiesNear(t.x, t.y, 3).filter(e => e !== t).slice(0, 3);
    hit(u, t, { mult: 2.2 * P, type: 'magic' });
    others.forEach((e, i) => addTimer(0.1 * (i + 1), () => { if (!e.dead && !u.dead) { fx('bolt', e.x, e.y, { dur: 0.22 }); hit(u, e, { mult: 1.3 * P, type: 'magic' }); } }));
  },
  heal(u, t, P) { const a = lowestAlly(u, 5) || u; healUnit(a, (20 + u.matk * 1.6) * P); sfx('heal'); },
  smite(u, t, P) { fx('smite', t.x, t.y, { dur: 0.3 }); hit(u, t, { mult: 1.9 * P, type: 'holy' }); },
  bless(u) { allies().filter(a => cheb(a.x, a.y, u.x, u.y) <= 6).forEach(a => { addBuff(a, 'bless', 15); fxBuff(a, '#fff2a8'); }); sfx('buff'); },
};

/* ---------- 조작 (플레이어) ---------- */
function setTarget(t) { if (W.target !== t) { W.target = t; hudDirty(); } }
function cmdTapUnit(t) {
  const u = W.ctrl; if (!u || u.dead) return;
  if (t.kind === 'mon') { setTarget(t); W.intent = { type: 'attack', target: t }; if (W.auto) u.aiTarget = t; sfx('ui'); }
  else if (t.kind === 'npc') { W.intent = { type: 'npc', npc: t }; W.queued = -1; }
  else if (t.kind === 'cmd' && W.mode === 'scn' && t !== u) setCtrl(t);
}
function cmdTapTile(x, y) {
  const u = W.ctrl; if (!u || u.dead || !inMap(x, y)) return;
  W.intent = { type: 'move', x, y }; W.queued = -1; if (W.auto) { W.auto = false; hudDirty(); }
  fx('mark', x, y, { dur: 0.5 });
}
function cmdAttack() {
  const u = W.ctrl; if (!u || u.dead) return;
  // 바로 옆 NPC 가 있으면 말을 건다
  if (!W.target || W.target.dead) {
    const n = W.units.find(v => v.kind === 'npc' && cheb(v.x, v.y, u.x, u.y) <= 1);
    if (n && !nearestEnemy(u, 3)) { uiNpc(n.nid); return; }
  }
  let t = W.target && !W.target.dead ? W.target : nearestEnemy(u, 8);
  if (!t) { uiDeny('주변에 적이 없습니다'); return; }
  setTarget(t); W.intent = { type: 'attack', target: t };
}
function useSkill(i) {
  const u = W.ctrl; if (!u || u.dead) return;
  const sk = skillAt(u, i);
  if (!sk) { uiDeny('레벨 ' + TIER_LV[i] + ' 전직 후 배웁니다'); return; }
  if (W.queued === i) { W.queued = -1; hudDirty(); return; }
  if (u.mp < sk.mp) { uiDeny('MP가 부족합니다'); return; }
  if (sk.tgt === 'enemy') {
    let t = W.target && !W.target.dead ? W.target : nearestEnemy(u, sk.range + 4);
    if (!t) { uiDeny('대상이 없습니다'); return; }
    setTarget(t); W.intent = { type: 'attack', target: t };
  }
  W.queued = i; hudDirty();
}
function tryQueued(u) {
  const sk = skillAt(u, W.queued);
  if (!sk) { W.queued = -1; return false; }
  if (sk.tgt === 'enemy') return false;
  if (u.mp < sk.mp) { W.queued = -1; uiDeny('MP가 부족합니다'); hudDirty(); return false; }
  if (sk.tgt === 'around' && !enemiesNear(u.x, u.y, sk.range).length) { W.queued = -1; uiDeny('주변에 적이 없습니다'); hudDirty(); return false; }
  if (u.tick < sk.cost) return false;
  castSkill(u, sk, null); W.queued = -1; hudDirty(); return true;
}
function attackFlow(u, t, isPlayer) {
  if (!t || t.dead || t.gone) return false;
  let sk = null;
  if (isPlayer && W.queued >= 0) { sk = skillAt(u, W.queued); if (sk && sk.tgt !== 'enemy') sk = null; }
  const range = sk ? sk.range : u.range, d = cheb(u.x, u.y, t.x, t.y);
  if (d <= range) {
    if (t.x !== u.x) u.face = t.x > u.x ? 1 : -1;
    if (sk) {
      if (canCast(u, sk)) { castSkill(u, sk, t); W.queued = -1; hudDirty(); }
      else if (u.mp < sk.mp) { W.queued = -1; uiDeny('MP가 부족합니다'); hudDirty(); }
      return true;
    }
    if (u.tick >= ATK_COST) basicAttack(u, t);
    return true;
  }
  approach(u, t, range);
  return true;
}
function followMove(u, it) {
  if (u.x === it.x && u.y === it.y) { W.intent = null; return; }
  if (!it.path || it.pi >= it.path.length) {
    if (it.done) { W.intent = null; return; }
    it.path = findPath(u, (x, y) => x === it.x && y === it.y, it.x, it.y, 0); it.pi = 0; it.done = true;
    if (!it.path.length) { W.intent = null; return; }
  }
  const n = it.path[it.pi];
  if (cmdStep(u, n.x, n.y, false)) it.pi++;
  else { it.tries = (it.tries || 0) + 1; it.path = null; it.done = false; if (it.tries > 5) W.intent = null; }
}
function playerCtl(u) {
  if (busy(u)) return;
  if (W.queued >= 0 && tryQueued(u)) return;
  const it = W.intent; if (!it) return;
  if (it.type === 'move') followMove(u, it);
  else if (it.type === 'attack') { if (!attackFlow(u, it.target, true)) { W.intent = null; if (!W.target || W.target.dead) setTarget(null); } }
  else if (it.type === 'npc') {
    const n = it.npc;
    if (cheb(u.x, u.y, n.x, n.y) <= 1) { W.intent = null; if (n.x !== u.x) u.face = n.x > u.x ? 1 : -1; uiNpc(n.nid); }
    else if (!approach(u, n, 1)) { it.tries = (it.tries || 0) + 1; if (it.tries > 30) W.intent = null; }
  }
}
function onArrive(u) {
  if (u !== W.ctrl || u.dead) return;
  const p = portalAt(u.x, u.y);
  if (p && !(W.intent && W.intent.type === 'attack')) { W.intent = null; usePortal(p); }
}
function usePortal(p) {
  if (p.scn) { uiScnPrompt(p.scn, false); return; }
  if (p.need && !G.s.flags[p.need]) { uiScnPrompt(p.need, true); return; }
  travel(p.to, p.tx, p.ty);
}
function travel(to, tx, ty) {
  sfx('tele');
  fadeTo(() => { const e = ZONE_ENTRY[to]; enterMap(to, tx == null ? e[0] : tx, ty == null ? e[1] : ty); saveGame(); zoneTips(to); });
}
function toggleAuto() {
  if (W.mode === 'town') { uiDeny('마을에서는 쓸 수 없습니다'); return; }
  W.auto = !W.auto; W.intent = null; W.queued = -1; if (W.ctrl) W.ctrl.aiTarget = null; hudDirty(); sfx('ui');
  if (W.auto && !G.s.tips.auto) { G.s.tips.auto = 1; uiLog('자동 사냥: 가까운 적을 찾아 싸우고, 빈 땅을 누르면 꺼집니다.', 'tip'); }
}
function usePotion(type, auto, unit) {
  const u = unit || W.ctrl, s = G.s; if (!u || u.dead) return false;
  if (!unit && W.potionCd > 0) return false;
  const ids = type === 'hp' ? ['hp1', 'hp2', 'hp3'] : ['mp1', 'mp2'];
  const cur = type === 'hp' ? u.hp : u.mp, max = type === 'hp' ? u.maxHp : u.maxMp;
  if (cur >= max) { if (!auto) uiDeny(type === 'hp' ? '체력이 가득합니다' : '마력이 가득합니다'); return false; }
  const miss = max - cur; let id = null;
  for (const k of ids) { if ((s.inv[k] || 0) > 0) { id = k; if (ITEMS[k][type] >= Math.min(miss, max * 0.45)) break; } }
  if (!id) { if (!auto) uiDeny(type === 'hp' ? '빨간 물약이 없습니다' : '파란 물약이 없습니다'); return false; }
  return useItem(id, u);
}
function useItem(id, u) {
  const s = G.s, it = ITEMS[id]; u = u || W.ctrl;
  if (!it || !(s.inv[id] > 0) || !u || u.dead) return false;
  if (it.hp) { if (u.hp >= u.maxHp) { uiDeny('체력이 가득합니다'); return false; } healUnit(u, it.hp); }
  else if (it.mp) { if (u.mp >= u.maxMp) { uiDeny('마력이 가득합니다'); return false; } u.mp = Math.min(u.maxMp, u.mp + it.mp); floatText(u.x, u.y - 0.7, '+' + it.mp, 'mp'); }
  else if (it.buff) { addBuff(u, it.buff, 20); fxBuff(u, '#ffd23f'); }
  else if (id === 'scroll') {
    if (W.mode === 'town') { uiDeny('이미 마을입니다'); return false; }
    if (W.mode === 'scn') { uiDeny('전투 중에는 쓸 수 없습니다'); return false; }
    s.inv[id]--; travel('town'); return true;
  }
  s.inv[id]--; if (u === W.ctrl) W.potionCd = 1.0; else u.potCd = 3;
  sfx('heal'); hudDirty(); G.dirty = true; return true;
}

/* ---------- 아군 AI (자동 사냥, 시나리오 동료) ---------- */
function safeAdj(u) {      // 붉은 칸 밖으로 나가는 가장 짧은 길의 첫 걸음
  const w = W.map.w, path = findPath(u, (x, y) => !W.danger[y * w + x], u.x, u.y, 60);
  if (!path.length) return null;
  const e = path[path.length - 1];
  return W.danger[e.y * w + e.x] ? null : path[0];
}
function aiPickSkill(u, t) {
  const c = u.c, cl = CLASSES[c.cls], d = cheb(u.x, u.y, t.x, t.y);
  for (let i = Math.min(2, c.tier - 1); i >= 0; i--) {
    const sk = cl.skills[i];
    if (u.mp < sk.mp || u.tick < sk.cost + (u.dtype === 'phys' ? 20 : 0)) continue;
    if (sk.id === 'heal') continue;
    if (sk.tgt === 'self') { const b = { guard: 'guard', gale: 'haste', bless: 'bless' }[sk.id]; if (b && !u.buffs[b] && d <= 5) return sk; continue; }
    if (sk.tgt === 'around') { if (enemiesNear(u.x, u.y, sk.range).length >= 2) return sk; continue; }
    if (d <= sk.range && (t.hp > t.maxHp * 0.3 || (t.d && t.d.boss)) && Math.random() < (u.dtype === 'phys' ? 0.6 : 0.9)) return sk;
  }
  return null;
}
function allyAI(u, dt, isCtrl) {
  if (u.potCd > 0) u.potCd -= dt;
  if (busy(u)) return;
  const w = W.map.w;
  if (W.danger[u.y * w + u.x] > 0) { const s = safeAdj(u); if (s && cmdStep(u, s.x, s.y, false)) return; }
  if (!isCtrl && W.mode === 'scn' && u.hp < u.maxHp * 0.3 && !(u.potCd > 0)) usePotion('hp', true, u);
  const c = u.c;
  if (c.cls === 'priest') { const sk = skillAt(u, 0); if (sk && canCast(u, sk)) { const a = lowestAlly(u, 5); if (a && a.hp < a.maxHp * 0.6) { castSkill(u, sk, null); return; } } }
  if (isCtrl && W.mode === 'field') {
    const hunted = W.units.some(m => m.kind === 'mon' && !m.dead && m.ai.state === 'aggro');
    if (hunted) {
      u.resting = false;
      if (u.hp < u.maxHp * 0.3 && W.swapCd <= 0 && !((G.s.inv.hp1 || 0) + (G.s.inv.hp2 || 0) + (G.s.inv.hp3 || 0))) {
        let bi = -1, bp = 0.6; G.s.cmd.forEach((cm, i) => { if (i === u.ci || cm.hp <= 0) return; const p = cm.hp / calcStats(cm).maxHp; if (p > bp) { bp = p; bi = i; } });
        if (bi >= 0 && fieldSwap(bi, false)) { W.ctrl.aiTarget = null; return; }
      }
    } else {
      if (u.hp < u.maxHp * 0.5) u.resting = true; else if (u.hp >= u.maxHp * 0.85) u.resting = false;
      if (u.resting) { u.aiTarget = null; setTarget(null); return; }
    }
  }
  let t = u.aiTarget;
  if (!t || t.dead || t.gone || cheb(u.x, u.y, t.x, t.y) > 14) {
    t = W.mode === 'scn' ? (scnTarget(u) || null) : nearestEnemy(u, 40, u.lv + 2);
    u.aiTarget = t;
  }
  if (isCtrl) setTarget(t);
  if (!t) {
    if (!isCtrl && W.ctrl && !W.ctrl.dead && cheb(u.x, u.y, W.ctrl.x, W.ctrl.y) > 3) approach(u, W.ctrl, 2);
    return;
  }
  const sk = aiPickSkill(u, t);
  if (sk) { castSkill(u, sk, sk.tgt === 'enemy' ? t : null); return; }
  attackFlow(u, t, false);
}
function scnTarget(u) {       // 이미 싸우는 적 우선, 없으면 가장 가까운 적
  let best = null, bd = 1e9;
  for (const e of W.units) { if (e.dead || e.kind !== 'mon') continue; const d = cheb(u.x, u.y, e.x, e.y) + (e.ai.state === 'aggro' ? 0 : 6); if (d < bd) { bd = d; best = e; } }
  // 지휘하는 유닛에게서 너무 멀리 떨어진 적은 쫓지 않는다
  if (best && best.ai.state !== 'aggro' && W.ctrl && u !== W.ctrl && cheb(best.x, best.y, W.ctrl.x, W.ctrl.y) > 7) return null;
  return best;
}

/* ---------- 몬스터 AI ---------- */
function monStep(m, gx, gy, range) {
  const ai = m.ai;
  if (!ai.path || ai.pi >= ai.path.length || W.t >= ai.np || ai.gx !== gx || ai.gy !== gy) {
    ai.path = findPath(m, range > 0 ? ((x, y) => cheb(x, y, gx, gy) <= range) : ((x, y) => x === gx && y === gy), gx, gy, 320);
    ai.pi = 0; ai.np = W.t + 0.6; ai.gx = gx; ai.gy = gy;
  }
  const n = ai.path[ai.pi]; if (!n) return false;
  if (stepUnit(m, n.x, n.y, m.moveDur * (m.buffs.slow ? 1.7 : 1))) { ai.pi++; return true; }
  ai.path = null; return false;
}
function monAttack(m, t) {
  m.tick = 0; const d = m.d, ranged = m.range > 2 || !!d.proj, wind = (d.elite || d.boss) ? 0.3 : 0.2;
  m.act = {
    t: 0, dur: wind + 0.2, hitAt: wind, hit: false, tx: t.x, ty: t.y, lunge: !ranged, fn: () => {
      if (m.dead || t.dead) return;
      if (ranged) shoot(m, t, { kind: d.proj || 'dark', mult: 1, type: m.dtype });
      else if (cheb(m.x, m.y, t.x, t.y) <= m.range) { fxSlash(t.x, t.y, m.face); hit(m, t, { mult: 1, type: m.dtype }); }
      else floatText(t.x, t.y - 0.8, '회피', 'miss');
    }
  };
}
function skReady(m, sk, t, dist) {
  switch (sk.k) {
    case 'around': return dist <= sk.r;
    case 'line': return dist <= Math.max(2, sk.len - 1);
    case 'charge': { const dx = t.x - m.x, dy = t.y - m.y; return dist >= 2 && dist <= sk.len && (dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy)); }
    case 'blast': return dist <= sk.range;
    case 'multi': return dist <= sk.range;
    case 'cross': return dist <= sk.r && (t.x === m.x || t.y === m.y || dist <= 2);
    case 'ring': return dist <= sk.r1 + 1;
    case 'summon': return m.hp <= m.maxHp * sk.hpBelow;
    case 'heal': return W.units.some(o => o.kind === 'mon' && !o.dead && o.hp < o.maxHp * 0.7 && cheb(o.x, o.y, m.x, m.y) <= 6);
  }
  return false;
}
function skTiles(m, sk, t) {
  const out = [], mw = W.map.w, add = (x, y) => { if (inMap(x, y) && !W.map.solid[y * mw + x]) out.push({ x, y }); };
  const dx = sgn(t.x - m.x), dy = sgn(t.y - m.y);
  switch (sk.k) {
    case 'around': for (let y = -sk.r; y <= sk.r; y++) for (let x = -sk.r; x <= sk.r; x++) if (x || y) add(m.x + x, m.y + y); break;
    case 'line': case 'charge':
      for (let i = 1; i <= sk.len; i++) { const x = m.x + dx * i, y = m.y + dy * i; if (!inMap(x, y) || W.map.solid[y * mw + x]) break; out.push({ x, y }); } break;
    case 'blast': for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) add(t.x + x, t.y + y); break;
    case 'multi': {
      const as = allies(), seen = {};
      for (let k = 0; k < sk.n && as.length; k++) {
        const a = as[k % as.length], cx = a.x + (k < as.length ? 0 : ri(-2, 2)), cy = a.y + (k < as.length ? 0 : ri(-2, 2));
        for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const key = (cx + x) + ',' + (cy + y); if (!seen[key]) { seen[key] = 1; add(cx + x, cy + y); } }
      }
      break;
    }
    case 'cross': for (let i = 1; i <= sk.r; i++) { add(m.x + i, m.y); add(m.x - i, m.y); add(m.x, m.y + i); add(m.x, m.y - i); } break;
    case 'ring': for (let y = -sk.r1; y <= sk.r1; y++) for (let x = -sk.r1; x <= sk.r1; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); if (d >= sk.r0 && d <= sk.r1) add(m.x + x, m.y + y); } break;
  }
  return out;
}
function startCast(m, sk, idx, t) {
  const tiles = skTiles(m, sk, t);
  if (!tiles.length && sk.k !== 'summon' && sk.k !== 'heal') return false;
  const ai = m.ai;
  if (sk.once) ai.used[sk.once] = 1; else ai.cds[idx] = W.t + sk.cd * (m.enraged ? 0.7 : 1);
  const c = { m, sk, t: 0, dur: sk.wind || 1, tiles, target: t };
  ai.cast = c; W.casts.push(c);
  const w = W.map.w; for (const p of tiles) W.danger[p.y * w + p.x]++;
  floatText(m.x, m.y - (m.spr.big ? 2.4 : 1.2), sk.name, 'skill'); sfx('cast');
  return true;
}
function endCast(c) {
  const w = W.map.w; for (const p of c.tiles) { const i = p.y * w + p.x; if (W.danger[i] > 0) W.danger[i]--; }
  const i = W.casts.indexOf(c); if (i >= 0) W.casts.splice(i, 1);
  c.m.ai.cast = null;
}
function castTick(m, dt) {
  const c = m.ai.cast;
  if ((m.buffs.stun || m.buffs.freeze) && !m.d.boss) { endCast(c); floatText(m.x, m.y - 1.2, '차단!', 'adv'); return; }
  c.t += dt;
  if (c.t >= c.dur) { endCast(c); resolveCast(m, c); m.tick = 0; }
}
function resolveCast(m, c) {
  const sk = c.sk;
  if (sk.k === 'summon') {
    let n = 0;
    for (let k = 0; k < 40 && n < sk.n; k++) {
      const x = m.x + ri(-2, 2), y = m.y + ri(-2, 2);
      if (!freeTile(x, y)) continue;
      const u = monUnit(sk.mon); place(u, x, y); u.ai.home = { x, y }; u.summoned = true; u.pack = m.pack; W.units.push(u); fxPuff(x, y, '#b07aff');
      const t = nearestAlly(u, 40); if (t) { u.ai.state = 'aggro'; u.ai.target = t; } n++;
    }
    sfx('boss'); return;
  }
  if (sk.k === 'heal') {
    let best = null, bp = 1;
    for (const o of W.units) { if (o.kind !== 'mon' || o.dead || cheb(o.x, o.y, m.x, m.y) > 6) continue; const p = o.hp / o.maxHp; if (p < bp) { bp = p; best = o; } }
    if (best) { const amt = Math.round(best.maxHp * sk.pct * (best.d.boss ? 0.08 : 1)); best.hp = Math.min(best.maxHp, best.hp + amt); floatText(best.x, best.y - 0.8, '+' + amt, 'heal'); fx('heal', best.x, best.y, { dur: 0.6, u: best }); }
    return;
  }
  const type = sk.type || m.dtype; let any = false;
  for (const p of c.tiles) {
    fx('burst', p.x, p.y, { dur: 0.3, col: type === 'magic' ? '#b07aff' : '#ff8a3c' });
    const u = unitAt(p.x, p.y);
    if (u && u.kind === 'cmd' && !u.dead) { hit(m, u, { mult: sk.mult, type, stun: sk.stun, slow: sk.slow }); if (sk.drain && !u.dead) { u.tick = 0; floatText(u.x, u.y - 1.3, '틱 소멸', 'dis'); } any = true; }
  }
  if (sk.k === 'charge' && !m.dead) {
    let dest = null; for (const p of c.tiles) { if (freeTile(p.x, p.y)) dest = p; else break; }
    if (dest) { freeOcc(m); const fx0 = m.x, fy0 = m.y; m.x = dest.x; m.y = dest.y; W.occ[dest.y * W.map.w + dest.x] = m; m.mv = { fx: fx0, fy: fy0, t: 0, dur: 0.16 }; m.ai.path = null; }
  }
  shake(any ? 3 : 1.5); sfx('boom');
}
function monAI(m, dt) {
  const ai = m.ai, d = m.d;
  if (ai.cast) { castTick(m, dt); return; }
  if (m.buffs.stun || m.buffs.freeze || m.mv || m.act) return;
  if (ai.state === 'idle') {
    if (m.tick > 50) m.tick = 50;
    if (ai.aggro > 0) { const t = nearestAlly(m, ai.aggro); if (t) aggro(m, t); }
    if (ai.state === 'idle') {
      ai.wt -= dt;
      if (ai.wt <= 0) {
        ai.wt = 1.5 + Math.random() * 3.5;
        if (W.mode !== 'scn') { const k = Math.floor(Math.random() * 4), nx = m.x + DX[k], ny = m.y + DY[k]; if (ai.home && cheb(nx, ny, ai.home.x, ai.home.y) <= 4 && freeTile(nx, ny) && !portalAt(nx, ny)) stepUnit(m, nx, ny, m.moveDur * 1.7); }
      }
      return;
    }
  }
  if (ai.state === 'return') {
    m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.3 * dt);
    if (cheb(m.x, m.y, ai.home.x, ai.home.y) <= 1) { ai.state = 'idle'; ai.stuck = 0; return; }
    if (!monStep(m, ai.home.x, ai.home.y, 0)) { ai.stuck = (ai.stuck || 0) + dt; if (ai.stuck > 1.5) { ai.state = 'idle'; ai.home = { x: m.x, y: m.y }; ai.stuck = 0; } }
    return;
  }
  let t = ai.target;
  if (!t || t.dead || t.gone) { t = nearestAlly(m, W.mode === 'scn' ? 40 : 9); ai.target = t; if (!t) { ai.state = W.mode === 'scn' ? 'idle' : 'return'; return; } }
  if (W.mode !== 'scn' && cheb(m.x, m.y, ai.home.x, ai.home.y) > ((d.boss || d.elite) ? 18 : 13)) { ai.state = 'return'; ai.target = null; return; }
  const dist = cheb(m.x, m.y, t.x, t.y);
  if (t.x !== m.x) m.face = t.x > m.x ? 1 : -1;
  if (d.boss && !m.enraged && m.hp < m.maxHp * 0.3) { m.enraged = true; floatText(m.x, m.y - 2.6, '격노!', 'crit'); sfx('boss'); }
  if (d.skills) for (let i = 0; i < d.skills.length; i++) {
    const sk = d.skills[i];
    if (sk.once ? ai.used[sk.once] : ((ai.cds[i] || 0) > W.t)) continue;
    if (skReady(m, sk, t, dist) && startCast(m, sk, i, t)) return;
  }
  if (dist <= m.range) { if (m.tick >= 100) monAttack(m, t); return; }
  monStep(m, t.x, t.y, m.range);
}

/* ---------- 펫 ---------- */
function petSrc(o, pet) {
  const p = pet.p, st = petStage(p), v = (10 + p.lv * 5) * (0.7 + 0.5 * st) + o.matk * 0.25 + o.atk * 0.25;
  return { kind: 'pet', side: 'ally', arm: 'N', buffs: {}, crit: 0.05, atk: v, matk: v };
}
function petUpdate(dt) {
  const pet = W.pet, o = W.ctrl; if (!pet || !o || o.dead) return;
  const tx = o.fx - o.face * 0.75, ty = o.fy - 0.1, k = Math.min(1, dt * 7);
  pet.x += (tx - pet.x) * k; pet.y += (ty - pet.y) * k; pet.face = o.face;
  pet.cd -= dt; if (pet.cd > 0 || W.map.safe) return;
  const p = pet.p, st = petStage(p);
  let t = W.target && !W.target.dead ? W.target : null;
  if (!t) t = W.units.find(m => m.kind === 'mon' && !m.dead && m.ai.state === 'aggro' && m.ai.target === o) || null;
  const fighting = t && (t.ai.state === 'aggro' || t.hp < t.maxHp);
  if (p.kind === 'ember') {
    if (fighting && cheb(o.x, o.y, t.x, t.y) <= 6) { pet.cd = 3.3 - st * 0.35; W.proj.push({ x: pet.x + 0.5, y: pet.y + 0.3, t, src: petSrc(o, pet), o: { kind: 'fire', mult: 1, type: 'magic' }, kind: 'fire', speed: 11, lx: t.x, ly: t.y, life: 0, ang: 0 }); sfx('pet'); }
    else pet.cd = 0.4;
  } else if (p.kind === 'dew') {
    if (o.hp < o.maxHp * 0.92) { healUnit(o, o.maxHp * (0.03 + 0.012 * st) + p.lv * 2); pet.cd = 5; } else pet.cd = 0.5;
  } else {
    if (st >= 2 && fighting && cheb(o.x, o.y, t.x, t.y) <= 2) { hit(petSrc(o, pet), t, { mult: 0.6, stun: 0.9 + 0.3 * (st - 2) }); fx('ring', t.x, t.y, { dur: 0.3, r: 0.8, col: '#c4bfd0' }); pet.cd = 8; }
    else pet.cd = 0.5;
  }
}

/* ---------- 퀘스트 ---------- */
function curQuest() { return QUESTS[G.s.q.i] || null; }
function questEvent(type, arg) {
  const q = curQuest(); if (!q || q.type !== type) return;
  if (type === 'kill') { if (arg === q.zone) { G.s.q.n++; hudDirty(); if (G.s.q.n >= q.n) questDone(); } }
  else if (type === 'talk') { if (arg === q.npc) questDone(); }
}
function questOk(q) {
  const s = G.s;
  if (q.type === 'tier') return s.cmd.some(c => c.tier >= q.n);
  if (q.type === 'recruit') return s.cmd.length >= q.n;
  if (q.type === 'pet') return s.pets.length > 0;
  if (q.type === 'scn') return !!s.flags[q.id];
  if (q.type === 'kill') return s.q.n >= q.n;
  return false;
}
function questCheck() { for (let g = 0; g < 20; g++) { const q = curQuest(); if (!q || !questOk(q)) return; questDone(true); } }
function questDone(inLoop) {
  const q = curQuest(), s = G.s; if (!q) return;
  const rw = q.rw || {}, parts = [];
  if (rw.gold) { s.gold += rw.gold; parts.push(fmt(rw.gold) + 'G'); }
  if (rw.items) for (const id in rw.items) { s.inv[id] = (s.inv[id] || 0) + rw.items[id]; parts.push(ITEMS[id].name + ' ×' + rw.items[id]); }
  if (rw.egg) { s.eggs[rw.egg] = (s.eggs[rw.egg] || 0) + 1; parts.push(PETS[rw.egg].egg); }
  s.q.i++; s.q.n = 0;
  uiBanner('퀘스트 완료 · ' + q.t, parts.join(' · ')); sfx('quest'); hudDirty(); G.dirty = true;
  const nq = curQuest(); if (nq) uiLog('새 목표: ' + nq.d, 'tip');
  if (!inLoop) questCheck();
}

/* ---------- 시나리오 ---------- */
function startScenario(id) {
  const sc = SCN[id];
  fadeTo(() => {
    W.units.forEach(syncCmd);
    enterMap(sc.map);
    const put = (mid, x, y, pack) => {
      const p = nearFree(x, y, 4); if (!p) return null;
      const u = monUnit(mid); place(u, p.x, p.y); u.ai.home = { x: p.x, y: p.y }; u.pack = pack; u.ai.aggro = Math.max(u.ai.aggro, 5); W.units.push(u); return u;
    };
    const spots = [[5, 9], [15, 9]];
    sc.packs.forEach((pk, pi) => { let k = 0; pk.forEach(([mid, n]) => { for (let i = 0; i < n; i++) { put(mid, spots[pi][0] + (k % 3) - 1, spots[pi][1] + Math.floor(k / 3), pi); k++; } }); });
    let k = 0; sc.guards.forEach(([mid, n]) => { for (let i = 0; i < n; i++) { put(mid, k % 2 ? 12 + (k >> 1) : 8 - (k >> 1), 5, 2); k++; } });
    const boss = put(sc.boss, 10, 3, 2);
    W.scn = { id, sc, boss, done: false, t: 0 };
    uiBanner('시나리오 · ' + sc.name, '보스를 쓰러뜨리면 승리'); sfx('boss');
  });
}
function scnEnd(win) {
  const sn = W.scn; if (!sn || sn.done) return; sn.done = true;
  if (win) {
    for (const u of W.units) if (u.kind === 'mon' && !u.dead) { u.noReward = true; kill(u, null); }
    sfx('level');
    addTimer(1.6, () => {
      const s = G.s, first = !s.flags[sn.id], rw = sn.sc.reward, k = first ? 1 : 0.3;
      const gold = Math.round(rw.gold * k), exp = Math.round(rw.exp * k);
      W.units.forEach(syncCmd);
      s.gold += gold; s.cmd.forEach(c => { c.hp = Math.max(c.hp, 1); addExp(c, exp); });
      if (first && rw.gear) addGear(rw.gear, true);
      s.flags[sn.id] = 1; questCheck();
      uiScnResult(true, sn, first, gold, exp);
    });
  } else addTimer(1.2, () => uiScnResult(false, sn, false, 0, 0));
}
function leaveScenario() {
  const s = G.s;
  s.cmd.forEach(c => { const st = calcStats(c); c.hp = Math.max(c.hp, Math.round(st.maxHp * 0.5)); c.mp = Math.max(c.mp, Math.round(st.maxMp * 0.5)); });
  W.units = []; W.scn = null;
  fadeTo(() => { enterMap('town'); saveGame(); });
}

/* ---------- 리젠·스폰·회복 ---------- */
function spawnUpdate() {
  if (W.mode !== 'field') return;
  for (let i = W.respawns.length - 1; i >= 0; i--) {
    const r = W.respawns[i]; if (W.t < r.t) continue;
    const u = spawnMon(r.id, r.g); if (u) { W.respawns.splice(i, 1); fxPuff(u.x, u.y, '#ffffff'); } else r.t = W.t + 2;
  }
  const el = W.map.def.elite, c = W.ctrl;
  if (el && c && !c.dead && W.zoneKills >= W.eliteAt && !W.units.some(u => u.kind === 'mon' && !u.dead && u.d.elite)) {
    W.zoneKills = 0; W.eliteAt = 26 + ri(0, 10);
    let p = null;
    for (let k = 0; k < 80 && !p; k++) { const a = Math.random() * 6.283, d = 6 + Math.random() * 3, x = Math.round(c.x + Math.cos(a) * d), y = Math.round(c.y + Math.sin(a) * d); if (freeTile(x, y) && W.map.reach[y * W.map.w + x]) p = { x, y }; }
    if (p) { const e = spawnMon(el, -1, p); if (e) { uiBanner('강적 출현!', e.name + ' Lv.' + e.lv); sfx('boss'); fxPuff(p.x, p.y, '#ffd23f'); } }
  }
}
function regenUpdate(dt) {
  const u = W.ctrl, s = G.s; if (!u) return;
  const safe = W.map.safe, fight = W.combatT > 0;
  for (const a of W.units) {
    if (a.kind !== 'cmd' || a.dead) continue;
    const kh = safe ? 0.08 : (fight ? 0 : 0.04), km = safe ? 0.08 : (fight ? 0.004 : 0.03);
    if (kh > 0 && a.hp < a.maxHp) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * kh * dt);
    if (a.mp < a.maxMp) a.mp = Math.min(a.maxMp, a.mp + a.maxMp * km * dt);
  }
  W.benchT += dt;
  if (W.benchT >= 1) {
    W.benchT = 0;
    s.cmd.forEach((c, i) => { if (c.hp > 0 && !isDeployed(i)) { const st = calcStats(c), k = safe ? 0.08 : 0.01; c.hp = Math.min(st.maxHp, Math.round(c.hp + st.maxHp * k)); c.mp = Math.min(st.maxMp, Math.round(c.mp + st.maxMp * k)); } });
    hudDirty();
  }
  if (!u.dead && (s.opt.autoPot || W.auto) && W.potionCd <= 0 && !safe) {
    if (u.hp < u.maxHp * 0.38) usePotion('hp', true); else if (W.auto && u.mp < u.maxMp * 0.2) usePotion('mp', true);
  }
}
function projUpdate(dt) {
  for (let i = W.proj.length - 1; i >= 0; i--) {
    const p = W.proj[i]; p.life += dt;
    const alive = !p.t.dead && !p.t.gone; if (alive) { p.lx = p.t.x; p.ly = p.t.y; }
    const tx = (alive ? p.t.fx : p.lx) + 0.5, ty = (alive ? p.t.fy : p.ly) + 0.4, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), st = p.speed * dt;
    p.ang = Math.atan2(dy, dx);
    if (d <= st || p.life > 3) {
      W.proj.splice(i, 1);
      if (alive) hit(p.src, p.t, p.o);
      if (p.o.onHit) p.o.onHit({ x: p.lx, y: p.ly });
    } else { p.x += dx / d * st; p.y += dy / d * st; }
  }
}
function fxUpdate(dt) {
  for (let i = W.fx.length - 1; i >= 0; i--) { const f = W.fx[i]; if (f.delay > 0) { f.delay -= dt; continue; } f.t += dt; if (f.t >= f.dur) W.fx.splice(i, 1); }
  for (let i = W.texts.length - 1; i >= 0; i--) { const f = W.texts[i]; f.t += dt; if (f.t >= f.dur) W.texts.splice(i, 1); }
}

/* ---------- 메인 업데이트 ---------- */
function unitTimers(u, dt) {
  u.anim += dt; if (u.flash > 0) u.flash -= dt;
  const b = u.buffs; for (const k in b) { b[k] -= dt; if (b[k] <= 0) delete b[k]; }
  if (!b.freeze && !b.stun) {
    let r = u.regen; if (b.haste) r *= 1.7; if (b.slow) r *= 0.5; if (b.fruit) r *= 2; if (u.enraged) r *= 1.35;
    u.tick = Math.min(u.maxTick, u.tick + r * dt);
  }
}
function worldUpdate(dt) {
  W.t += dt;
  if (W.potionCd > 0) W.potionCd -= dt; if (W.swapCd > 0) W.swapCd -= dt; if (W.combatT > 0) W.combatT -= dt;
  if (W.shake > 0) W.shake = Math.max(0, W.shake - dt * 14);
  if (W.timers.length) {
    const due = []; W.timers = W.timers.filter(t => { if (t.t <= W.t) { due.push(t); return false; } return true; });
    for (const t of due) t.fn();
  }
  const us = W.units;
  for (let i = 0; i < us.length; i++) {
    const u = us[i];
    if (u.dead) { u.deadT += dt; if (u.deadT > 0.45) u.gone = true; continue; }
    unitTimers(u, dt);
    const m = u.mv;
    if (m) { m.t += dt; const k = Math.min(1, m.t / m.dur); u.fx = m.fx + (u.x - m.fx) * k; u.fy = m.fy + (u.y - m.fy) * k; if (k >= 1) { u.mv = null; u.fx = u.x; u.fy = u.y; if (u === W.ctrl) onArrive(u); } }
    const a = u.act;
    if (a) { a.t += dt; if (!a.hit && a.t >= a.hitAt) { a.hit = true; a.fn(); } if (u.act === a && a.t >= a.dur) u.act = null; }
  }
  for (let i = 0; i < us.length; i++) {
    const u = us[i]; if (u.dead) continue;
    if (u.kind === 'mon') monAI(u, dt);
    else if (u.kind === 'cmd') { if (u === W.ctrl && !W.auto) playerCtl(u); else allyAI(u, dt, u === W.ctrl); }
  }
  petUpdate(dt); projUpdate(dt); fxUpdate(dt); spawnUpdate(); regenUpdate(dt);
  if (W.units.some(u => u.gone)) W.units = W.units.filter(u => !u.gone);
  if (W.target && (W.target.dead || W.target.gone)) setTarget(null);
}
