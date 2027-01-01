/* ================= 04 engine · 필드 걷기, 유닛, 피해 계산, 타격감 ================= */
let UID = 1;
const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
const PROJ_COL = { arrow: '#f4ead2', ice: '#a8e4ff', fire: '#ff8a3c', bolt: '#7ad7ff', holy: '#fff1a8', dark: '#b07aff', wisp: '#7fd4f5' };
const W = {
  map: null, units: [], occ: null, danger: null, fx: [], proj: [], casts: [], texts: [], timers: [], respawns: [], parts: [], t: 0, frame: 0, mode: 'town',
  ctrl: null, target: null, intent: null, pet: null, scn: null, auto: false, zoneKills: 0, eliteAt: 25, grace: 0, potionCd: 0
};
/* 타격감: 히트스톱·흔들림·줌은 여기 한곳에 모아 두고, 그리기 쪽이 읽어 쓴다 */
const FEEL = { stop: 0, trauma: 0, slowT: 0, punch: 0, dark: 0, night: 0, tint: null,      // night 어두워짐(1 이 가장 깊다) · tint 화면 번쩍임
  cut: null, calm: false, n: 0, log: null };

/* ---------- 기본 도우미 ---------- */
function inMap(x, y) { const m = W.map; return x >= 0 && y >= 0 && x < m.w && y < m.h; }
function unitAt(x, y) { return inMap(x, y) ? W.occ[y * W.map.w + x] : null; }
function freeTile(x, y) { if (!inMap(x, y)) return false; const i = y * W.map.w + x; return !W.map.solid[i] && !W.occ[i]; }
function place(u, x, y) { u.x = x; u.y = y; u.fx = x; u.fy = y; u.mv = null; W.occ[y * W.map.w + x] = u; }
function freeOcc(u) { const i = u.y * W.map.w + u.x; if (W.occ[i] === u) W.occ[i] = null; }
function addTimer(d, fn) { W.timers.push({ t: W.t + d, fn }); }
function addBuff(u, k, n) {      // n = 턴 수. 자기 편 차례에 건 것은 이번 차례가 끝날 때 하나 줄므로 하나 더 얹는다
  if (!u || u.dead) return;
  if (B.on && (B.phase === 'player') === (u.side === 'ally')) n += 1;
  u.buffs[k] = Math.max(u.buffs[k] || 0, n);
}
function allies() { return W.units.filter(u => u.kind === 'cmd' && !u.dead); }
function foes() { return W.units.filter(u => u.kind === 'mon' && !u.dead && !u.off); }
function enemiesNear(x, y, r) { return W.units.filter(u => u.kind === 'mon' && !u.dead && !u.off && cheb(u.x, u.y, x, y) <= r); }
function portalAt(x, y) { return W.map.portals.find(p => p.x === x && p.y === y) || null; }
function lowestAlly(u, r) {
  let best = null, bp = 2;
  for (const a of W.units) { if (a.dead || a.kind !== 'cmd' || cheb(u.x, u.y, a.x, a.y) > r) continue; const p = a.hp / a.maxHp; if (p < bp) { bp = p; best = a; } }
  return best;
}
function nearFree(x, y, maxR, rect) {
  const m = W.map, ok = (xx, yy) => freeTile(xx, yy) && (!m.reach || m.reach[yy * m.w + xx]) && (!rect || (xx >= rect.x0 && xx <= rect.x1 && yy >= rect.y0 && yy <= rect.y1));
  if (ok(x, y)) return { x, y };
  for (let r = 1; r <= (maxR || 6); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    if (ok(x + dx, y + dy)) return { x: x + dx, y: y + dy };
  }
  return null;
}
function fx(type, x, y, o) { W.fx.push(Object.assign({ type, x, y, t: 0, dur: 0.3 }, o || {})); }
function fxSlash(x, y, face, big, col) { fx('slash', x, y, { dur: big ? 0.3 : 0.22, face: face || 1, big: !!big, col }); }
function fxPuff(x, y, col) { fx('puff', x, y, { dur: 0.42, col: col || '#e6e1f0' }); }
function fxBuff(u, col) { fx('buff', u.x, u.y, { dur: 0.7, u, col }); }
function floatText(x, y, txt, cls, ox, o) {
  W.texts.push(Object.assign({ x, y, txt: String(txt), cls: cls || 'dmg', t: 0, dur: cls === 'skill' ? 1.1 : 0.9, ox: ox == null ? (Math.random() - 0.5) * 0.5 : ox, vx: 0 }, o || {}));
  if (W.texts.length > 48) W.texts.shift();
}
function part(o) { if (R.q > 1 && Math.random() < .5) return; if (W.parts.length < 340) W.parts.push(Object.assign({ t: 0, dur: 0.4, vx: 0, vy: 0, g: 0, r: 1, col: '#ffffff', kind: 'dot' }, o)); }

/* ---------- 타격감 ---------- */
function feelOn() { return !FEEL.calm && !(G.s && G.s.opt && G.s.opt.shake === false); }
function flashOn() { return !FEEL.calm && !(G.s && G.s.opt && G.s.opt.flash === false); }      // 번쩍임 줄이기: 꺼 두면 맞을 때의 흰 번쩍임을 옅게
function addTrauma(a) { if (feelOn()) FEEL.trauma = Math.min(1, FEEL.trauma + a); }
function shake(a) { addTrauma(a * 0.09); }      // 예전 호출과의 호환
function hitStop(d) { if (!FEEL.calm) FEEL.stop = Math.max(FEEL.stop, d); }
function sparks(x, y, dx, dy, n, col, pow) {      // 맞은 자리에서 때린 방향으로 튀는 불티
  for (let i = 0; i < n; i++) {
    const a = Math.atan2(dy, dx) + (Math.random() - .5) * 1.9, v = (3.5 + Math.random() * 6) * (pow || 1);
    part({ x: x + .5, y: y + .25, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, g: 14, dur: .22 + Math.random() * .2, r: .9 + Math.random() * .8, col, kind: 'spark' });
  }
}
function dust(x, y, n) { for (let i = 0; i < (n || 3); i++) part({ x: x + .5 + (Math.random() - .5) * .5, y: y + .82, vx: (Math.random() - .5) * 1.6, vy: -.5 - Math.random() * .8, dur: .34 + Math.random() * .2, r: 1.6 + Math.random() * 1.2, col: '#d9d2c4', kind: 'dust' }); }
function shards(u, dx, dy) {      // 쓰러질 때 몸 색 조각이 흩어진다
  const col = u.kind === 'cmd' ? '#ffd0d0' : (u.d && u.d.tint) || '#f4f0ff', n = u.spr && u.spr.big ? 22 : 12;
  for (let i = 0; i < n; i++) {
    const a = Math.atan2(dy, dx) + (Math.random() - .5) * 2.6, v = 2.5 + Math.random() * 6.5;
    part({ x: u.x + .5 + (Math.random() - .5) * .5, y: u.y + .1 + (Math.random() - .5) * .6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3.5, g: 17, dur: .45 + Math.random() * .3, r: 1 + Math.random() * 1.4, col: i % 3 ? col : '#ffffff', kind: 'shard', rot: Math.random() * 6 });
  }
}
/* 한 번의 타격에 딸린 연출을 모두 같은 프레임에 시작한다:
   히트스톱 · 피격 플래시 · 감쇠형 흔들림 · 방향성 넉백과 경직 · 숫자 · 불티 · 효과음 · 체력바 잔상 */
function feelHit(src, dst, h) {
  const big = h.crit || h.heavy, kill = h.kill, hurt = dst.kind === 'cmd', bigBody = dst.spr && dst.spr.big;
  let dx = dst.x - (src && src.x != null ? src.x : dst.x), dy = dst.y - (src && src.y != null ? src.y : dst.y - 1);
  const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
  hitStop(kill ? 0.085 : (big ? 0.06 : 0.028));
  dst.flash = 0.085; dst.flashCol = hurt ? '#ff8080' : (h.crit ? '#fff3b0' : '#ffffff');
  addTrauma((kill ? 0.4 : (big ? 0.32 : 0.15)) + (hurt ? 0.08 : 0));
  const kb = (big ? 0.42 : 0.25) * (bigBody ? 0.45 : 1) * (kill ? 1.6 : 1);
  dst.kx = dx * kb; dst.ky = dy * kb; dst.stag = big ? 0.22 : 0.14; dst.kdx = dx; dst.kdy = dy;
  if (!(dst.ghostT > 0)) dst.ghost = clamp((dst.hp + h.dmg) / dst.maxHp, 0, 1);
  dst.ghostT = 0.34;
  const top = dst.y - (bigBody ? 1.7 : 0.75);
  floatText(dst.x, top, h.dmg, hurt ? 'hurt' : (h.crit ? 'crit' : 'dmg'), (Math.random() - .5) * .3, { vx: dx * 1.1, pop: 1 });
  if (h.crit) floatText(dst.x, top - .55, '치명타!', 'critlab', 0, { pop: 1 });
  if (!hurt) { if (h.aff > 1.05) floatText(dst.x, top - (h.crit ? 1.05 : .55), '유리!', 'adv', 0); else if (h.aff < 0.95) floatText(dst.x, top - (h.crit ? 1.05 : .55), '불리', 'dis', 0); }
  const col = h.type === 'magic' ? '#c9a2ff' : (h.type === 'holy' ? '#fff1a8' : (h.crit ? '#ffd23f' : '#ffffff'));
  sparks(dst.x, dst.y, dx, dy, kill ? 14 : (big ? 10 : 6), col, big ? 1.25 : 1);
  fx('impact', dst.x, dst.y, { dur: big ? 0.26 : 0.18, col, big: !!big, ang: Math.atan2(dy, dx) });
  if (big || kill) fx('ring', dst.x, dst.y, { dur: 0.3, r: big ? 1.1 : .8, col });
  sfx(hurt ? 'hurt' : (h.crit ? 'crit' : (big ? 'hitH' : 'hit')));
  if (h.crit || kill) FEEL.punch = Math.max(FEEL.punch, kill ? 1 : .6);
  FEEL.n++; FEEL.log = { frame: W.frame, stop: FEEL.stop, flash: dst.flash, trauma: FEEL.trauma, kb: Math.hypot(dst.kx, dst.ky), stag: dst.stag, ghost: dst.ghostT, text: W.texts.length, parts: W.parts.length, sfx: (typeof _sfxFrame !== 'undefined' ? _sfxFrame : -1) };
}
function feelUpdate(dt) {
  if (FEEL.stop > 0) FEEL.stop -= dt;
  if (FEEL.trauma > 0) { FEEL.trauma *= Math.exp(-dt * 5.5); if (FEEL.trauma < 0.012) FEEL.trauma = 0; }
  if (FEEL.punch > 0) { FEEL.punch *= Math.exp(-dt * 9); if (FEEL.punch < 0.01) FEEL.punch = 0; }
  if (FEEL.slowT > 0) FEEL.slowT -= dt;
  const c = FEEL.cut; if (c) { c.t += dt; if (c.t >= c.dur) FEEL.cut = null; }
  if (FEEL.night > 0) FEEL.night -= dt * 1.1; if (FEEL.tint && (FEEL.tint.t += dt) >= FEEL.tint.dur) FEEL.tint = null;
  FEEL.dark += (Math.max(c ? (c.big ? .6 : .44) : 0, clamp(FEEL.night, 0, 1) * .7) - FEEL.dark) * Math.min(1, dt * 11);
  for (let i = W.parts.length - 1; i >= 0; i--) { const p = W.parts[i]; p.t += dt; if (p.t >= p.dur) { W.parts.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind === 'dust') { p.vx *= .92; p.vy *= .92; } }
}

/* ---------- 유닛 ---------- */
function mkUnit(o) {
  return Object.assign({
    id: UID++, x: 0, y: 0, fx: 0, fy: 0, face: 1, mv: null, act: null, route: null, hp: 1, maxHp: 1, mp: 0, maxMp: 0, tick: 0, maxTick: 100,
    atk: 1, matk: 1, def: 0, mdef: 0, crit: 0, range: 1, arm: 'N', fly: false, undead: false, dtype: 'phys', buffs: {}, dot: {}, chg: 0, flash: 0, flashCol: '#ffffff',
    kx: 0, ky: 0, stag: 0, ghost: 0, ghostT: 0, dead: false, deadT: 0, gone: false, side: 'enemy', kind: 'mon', anim: Math.random() * 10, mvc: 15, ac: 40, done: false, off: false
  }, o);
}
function applyCmdStats(u) {
  const c = u.c, st = calcStats(c), cl = CLASSES[c.cls];
  u.maxHp = st.maxHp; u.maxMp = st.maxMp; u.atk = st.atk; u.matk = st.matk; u.def = st.def; u.mdef = st.mdef; u.crit = st.crit; u.maxTick = st.maxTick;
  u.range = Math.max(1, cl.range + (u.buffs.snipe ? 2 : 0) + wv(u, 'rng')); u.arm = cl.arm; u.dtype = cl.dtype; u.mvc = Math.max(3, cl.mv * clamp(1 - wv(u, 'mv') / 100, .35, 2)); u.ac = atkCost(u); u.name = c.name; u.lv = c.lv; u.spr = cmdSprite(c.cls, c.tier, c.who, c.sex); artFetch(artName(c.cls, c.tier + 1, c.who, c.sex));      // 다음 단 그림은 전직 연출 전에 미리 받아 둔다
 
  if (W.pet && W.pet.p.kind === 'pebble' && u === W.ctrl) u.def *= 1 + 0.1 * petStage(W.pet.p) + 0.004 * W.pet.p.lv;
  if (u.hp > u.maxHp) u.hp = u.maxHp; if (u.mp > u.maxMp) u.mp = u.maxMp;
}
function cmdUnit(ci) {
  const c = G.s.cmd[ci], u = mkUnit({ side: 'ally', kind: 'cmd', ci, c, tick: 100, cd: {} });
  u.hp = c.hp; u.mp = c.mp; applyCmdStats(u); u.hp = clamp(c.hp, 0, u.maxHp); u.mp = clamp(c.mp, 0, u.maxMp); u.tick = u.maxTick;
  return u;
}
function syncCmd(u) { if (u && u.kind === 'cmd' && !u.swapped) { u.c.hp = Math.max(0, Math.round(u.hp)); u.c.mp = Math.max(0, Math.round(u.mp)); } }
function fillCmd(c) { const st = calcStats(c); c.hp = st.maxHp; c.mp = st.maxMp; }
function refreshCmdUnits() { for (const u of W.units) if (u.kind === 'cmd' && !u.dead) applyCmdStats(u); hudDirty(); }
function monUnit(id, lv) {
  const d = MON[id]; lv = lv || d.lv; const st = monStats(d, lv), spd = d.spd || 0.36, iv = d.int || 2.2;
  return mkUnit({
    side: 'enemy', kind: 'mon', mid: id, d, name: d.name, lv, hp: st.hp, maxHp: st.hp, atk: st.atk, matk: st.atk, def: st.def, mdef: st.mdef, crit: 0.03,
    range: d.range || 1, arm: d.arm || 'N', fly: !!d.fly, undead: !!d.undead, dtype: d.dtype || 'phys', moveDur: spd,
    mvc: spd <= .26 ? 10 : (spd <= .36 ? 15 : (spd <= .45 ? 18 : 22)), ac: clamp(Math.round(iv * 5) * 5 + 15, 55, 80), maxTick: d.boss ? 160 : (d.elite ? 130 : 100),      // 보통 몬스터는 턴마다 한 번, 강적·보스는 두 번 친다
    exp: st.exp, gold: st.gold, grp: -1,
    ai: { state: 'idle', home: null, wt: Math.random() * 3, cds: {}, used: {}, cast: null, aggro: d.aggro || 0 },
    spr: G.spr.mon[d.look || id]
  });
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
  const u = monUnit(id, MON[id].lv + ri(0, MON[id].lv < 10 ? 1 : 2)); place(u, p.x, p.y); u.grp = gi; u.ai.home = { x: p.x, y: p.y }; W.units.push(u); return u;
}

/* ---------- 맵 진입 ---------- */
function enterMap(id, x, y) {
  W.units.forEach(syncCmd);
  if (B.on) { B.on = false; uiBattle(false); }
  const s = G.s, m = getMap(id);
  W.map = m; W.units = []; W.occ = new Array(m.w * m.h).fill(null); W.danger = new Uint8Array(m.w * m.h);
  W.fx = []; W.proj = []; W.casts = []; W.texts = []; W.timers = []; W.respawns = []; W.parts = [];
  W.target = null; W.intent = null; W.zoneKills = 0; W.eliteAt = 14 + ri(0, 6); W.scn = null; W.ctrl = null; W.pet = null; W.grace = 2;
  W.mode = m.def.scn ? 'scn' : (m.safe ? 'town' : 'field');
  if (W.mode !== 'scn') { s.map = id; s.seen[id] = 1; if (m.safe) s.home = id; }      // home: 마지막에 들른 마을
  for (const n of m.npcs) {
    const o = n.obj ? G.spr.obj[n.obj] : null;
    const u = mkUnit({ side: 'npc', kind: 'npc', nid: n.id, name: NPCS[n.id].name, role: NPCS[n.id].role, isObj: !!n.obj, nobj: n.obj || null, spr: o ? { fr: [o], mode: 'one', h: o.h } : G.spr.npc[n.id] });
    place(u, n.x, n.y); if (n.fx != null) { u.fx = n.fx; u.fy = n.fy; u.face = n.face || 1; u.still = n.still; } if (ART_META['nm_' + n.id]) u.clip = n.id; W.units.push(u);
  }
  if (!(s.cmd[s.active] && s.cmd[s.active].hp > 0 && !s.cmd[s.active].bench)) {
    let i = s.cmd.findIndex(c => c.hp > 0 && !c.bench);
    if (i < 0) { s.cmd.forEach(c => { c.hp = 1; }); i = 0; }
    s.active = i;
  }
  const u = cmdUnit(s.active);
  const p = nearFree(x == null ? m.entry.x : x, y == null ? m.entry.y : y, 8) || { x: m.entry.x, y: m.entry.y };
  place(u, p.x, p.y); if (m.fine) townPut(u, x == null ? m.entry.fx : x, y == null ? m.entry.fy : y); W.units.push(u); W.ctrl = u;
  if (m.def.spawns) m.def.spawns.forEach((g, gi) => { for (let i = 0; i < g[1]; i++) spawnMon(g[0], gi); });
  picPreload(m); setupPet(); camSnap(); hudDirty(); bgmPlay(m.def.bgm);
  if (W.mode === 'town') W.auto = false;
  for (const k in G.spr.mon) if (G.spr.mon[k] && G.spr.mon[k].drop) G.spr.mon[k].drop();      // 지난 지역의 동작 프레임은 비운다
  ambInit(); if (id === 'forest' && duelOn()) duelPut(6);
  G.dirty = true;
}
function setupPet() {
  const s = G.s, c = W.ctrl;
  W.pet = (s.petActive >= 0 && s.pets[s.petActive] && c) ? { p: s.pets[s.petActive], x: c.fx - 0.7, y: c.fy, cd: 0, face: 1 } : null;
  for (const u of W.units) if (u.kind === 'cmd' && !u.dead) applyCmdStats(u);
}

/* ---------- 길찾기 ---------- */
const _pf = { prev: null, q: null, st: null, gen: 0 };
function findPath(u, goal, gx, gy, maxN) {      // 필드용: 목표에 닿는 가장 짧은 길(없으면 가장 가까운 데까지)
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
function bfs(u, maxSteps, rect, pass) {      // 전투용: 걸음 수 안에 닿는 모든 칸. pass 를 주면 그 편 유닛은 지나갈 수 있다(멈출 수는 없다)
  const m = W.map, w = m.w, n = w * m.h, d = new Int16Array(n).fill(-1), prev = new Int32Array(n).fill(-1), q = [u.y * w + u.x], list = [];
  d[q[0]] = 0; list.push(q[0]);
  for (let hh = 0; hh < q.length; hh++) {
    const i = q[hh]; if (d[i] >= maxSteps) continue; const x = i % w, y = (i / w) | 0;
    for (let k = 0; k < 4; k++) {
      const xx = x + DX[k], yy = y + DY[k]; if (xx < 0 || yy < 0 || xx >= w || yy >= m.h) continue;
      if (rect && (xx < rect.x0 || xx > rect.x1 || yy < rect.y0 || yy > rect.y1)) continue;
      const j = yy * w + xx; if (d[j] >= 0 || m.solid[j]) continue;
      const o = W.occ[j]; if (o && !(pass && o.side === pass)) continue;
      d[j] = d[i] + 1; prev[j] = i; q.push(j); if (!o) list.push(j);
    }
  }
  return { d, prev, w, list };
}
function bfsPath(R, x, y) { const out = []; let i = y * R.w + x; while (R.prev[i] >= 0) { out.push({ x: i % R.w, y: (i / R.w) | 0 }); i = R.prev[i]; } return out.reverse(); }
function stepUnit(u, nx, ny, dur, through) {
  if (!through && !freeTile(nx, ny)) return false;
  freeOcc(u); const fx0 = u.x, fy0 = u.y;
  if (nx !== u.x) u.face = nx > u.x ? 1 : -1;
  u.x = nx; u.y = ny; if (!W.occ[ny * W.map.w + nx]) W.occ[ny * W.map.w + nx] = u; u.mv = { fx: fx0, fy: fy0, t: 0, dur };
  return true;
}

/* ---------- 피해 ---------- */
function affinity(src, dst, type) {
  let m = 1; const a = src.arm, b = dst.arm;
  if (TRI[a] === b) m *= 1.3; else if (TRI[b] === a) m *= 0.8;
  if (dst.fly) { if (a === 'A') m *= 1.5; else if (a === 'S' || a === 'P' || a === 'R') m *= 0.85; }
  if (dst.undead) { if (a === 'H' || type === 'holy') m *= 1.5; else if (a === 'A') m *= 0.8; }
  return m;
}
function flanked(dst, src) {      // 포위: 맞는 적 바로 옆에 때리는 이 말고 다른 아군이 서 있다
  for (const a of W.units) if (a.kind === 'cmd' && !a.dead && a !== src && cheb(a.x, a.y, dst.x, dst.y) <= 1) return true;
  return false;
}
function afflict(dst, k, n, dmg) {      // 상태 이상을 건다. dmg 는 화상·출혈·중독의 세기를 정한 타격
  const boss = dst.d && dst.d.boss, elite = dst.d && dst.d.elite;
  if (ST[k].hard && (boss || (elite && chance(.5)))) { if (boss && (k === 'stun' || k === 'freeze')) loseTick(dst, 30); floatText(dst.x, dst.y - 1.5, boss ? '버팀' : '저항', 'dis', 0); return; }
  if (ST[k].dot) dst.dot[k] = Math.max(dst.buffs[k] ? dst.dot[k] || 0 : 0, Math.round(dmg * DOT));
  addBuff(dst, k, n); floatText(dst.x, dst.y + .55, ST[k].n, 'dis', 0);      // 피해 숫자와 겹치지 않게 발밑에
}
function loseTick(dst, n) { const boss = dst.d && dst.d.boss; dst.tickLoss = Math.min(boss ? 60 : 200, (dst.tickLoss || 0) + (boss ? Math.min(30, n) : n)); }      // 보스는 한 턴에 60 까지만 잃는다
function bMul(b, k) { let m = 1; for (const n in b) if (ST[n] && ST[n][k]) m *= ST[n][k]; return m; }      // 걸린 상태들의 배율(표 ST 에 적힌 것)
function bSum(b, k) { let m = 0; for (const n in b) if (ST[n] && ST[n][k]) m += ST[n][k]; return m; }
function hit(src, dst, o) {
  if (!dst || dst.dead) return 0;
  const type = o.type || 'phys', phys = type === 'phys', arms = phys || o.asM, sb = src.buffs || {}, db = dst.buffs, boss = dst.d && dst.d.boss, S = webOf(src), D = webOf(dst);      // arms: 무기의 힘으로 때린다(마법화살은 막을 때만 마법)
  if (chance((db.evade ? .4 : 0) + bSum(db, 'eva') + (sb.blind ? .3 : 0) + (!phys && dst.c ? skPas(dst.c, 'meva') / 100 : 0) + (D.eva || 0) / 100)) { floatText(dst.x, dst.y - .9, '빗나감', 'dis', 0); return 0; }
  let a = (arms ? src.atk : src.matk) * (sb.bless ? 1.2 : 1) * (sb.awake ? 1.25 : 1) * (sb.rage ? 1.4 : 1) * bMul(sb, arms ? 'atk' : 'matk');
  if (arms) a *= (sb.weak ? (src.d && src.d.boss ? .75 : .5) : 1) * (sb.thunder ? 1.2 : 1) * (1 + .12 * (src.chg || 0));
  const d = (phys ? dst.def : dst.mdef) * (db.bless ? 1.2 : 1) * (db.awake ? 1.15 : 1) * bMul(db, phys ? 'def' : 'mdef') * (1 - (o.pen || 0));
  const base = a * (src.kind === 'cmd' ? 1 + webAura('aAtk') / 100 : 1) * (o.mult || 1) * (0.92 + Math.random() * 0.16);
  let dmg = Math.max(base * 0.15, base - d * (dst.kind === 'cmd' ? 1 + webAura('aDef') / 100 : 1) * 0.6);
  const aff = affinity(src, dst, type); dmg *= aff;
  const fl = B.on && dst.kind === 'mon' && src.kind === 'cmd' && flanked(dst, src); if (fl) dmg *= 1.15; if (S !== W0) dmg *= webDmg(src, dst, o, S, fl);
  let crit = false; if (!S.noCrit && (sb.sure || Math.random() < (src.crit || 0) + (sb.focus ? .25 : 0) + (sb.snipe ? .2 : 0) + (sb.awake ? .1 : 0) + bSum(sb, 'crit') + (o.crit || 0))) { dmg *= 1.6 + (S.cd || 0) / 100; crit = true; delete sb.sure; }
  if (sb.bless && dst.undead) dmg *= 1.3;
  if (phys ? db.sunder : db.msunder) dmg *= boss ? 1.15 : 1.3;
  if (db.rage) dmg *= 1.25; if (db.guard) dmg *= 0.55; if (db.clone) dmg *= .65; if (db.mguard && !phys) dmg *= .5;
  dmg *= bMul(db, 'take') * (phys ? 1 : bMul(db, 'takeM'));
  if (db.mana && phys) { dmg *= .5; const m = Math.min(dst.mp, dmg * .3); dst.mp -= m; dmg -= m; }
  if (D !== W0) { dmg *= Math.max(.3, 1 - (D.take || 0) / 100) * (phys ? 1 : Math.max(.3, 1 - (D.takeM || 0) / 100)); if (D.mind) { const m = Math.min(dst.mp, dmg * Math.min(.6, D.mind / 100)); dst.mp -= m; dmg -= m; } }
  dmg = Math.max(1, Math.round(dmg)); if (D.last && !dst.lasted && dmg >= dst.hp) { dst.lasted = 1; dmg = Math.max(0, dst.hp - 1); floatText(dst.x, dst.y - 1.5, '버텼다!', 'adv', 0); }
  dst.hp -= dmg;
  feelHit(src, dst, { dmg, crit, kill: dst.hp <= 0, heavy: !!o.heavy || (o.mult || 1) >= 1.8, type, aff });
  if (fl && !dst._fl) { dst._fl = 1; floatText(dst.x, dst.y - 1.5, '포위!', 'adv', 0); }
  if (dst.sleep) wakePack(dst);
  if (S !== W0) webHit(src, dst, o, S, dmg);
  if (dst.hp <= 0) { kill(dst, src); return dmg; }
  const sore = dmg * (1 + (S.dot || 0) / 100); if (o.st) for (const k in o.st) if (!o.p || chance(o.p)) afflict(dst, k, o.st[k], sore);
  if (S !== W0) for (const k in WEB_ILL) if (S[k] && chance(S[k] / 100) && !dst.dead) afflict(dst, WEB_ILL[k], k === 'stunC' ? 1 : 2, sore);
  if (D.thorn && src.kind === 'mon' && !src.dead) { const n = Math.max(1, Math.round(dmg * D.thorn / 100)); src.hp -= n; floatText(src.x, src.y - .7, String(n), 'dmg', 0); if (src.hp <= 0) kill(src, dst); }
  if (sb.thunder && phys && !o.echo && chance(.3)) afflict(dst, 'shock', 1);
  if (src.kind === 'mon' && !o.kind && cheb(src.x, src.y, dst.x, dst.y) <= 1) for (const n in db) if (ST[n].thorn && !src.dead) afflict(src, ST[n].thorn, 1, Math.max(dmg, dst.matk * .8));      // 얼음갑옷·불의갑옷
  if (sb.clone && !o.echo) addTimer(.12, () => hit(src, dst, { mult: (o.mult || 1) * .35, type, echo: 1 }));      // 분신의 추가타
  if ((db.counter || (D.counter && chance(D.counter / 100))) && !src.dead && src.kind === 'mon' && !o.kind && !dst.act && cheb(src.x, src.y, dst.x, dst.y) <= dst.range) {      // 되받아치기 (화살은 되받지 못한다)
    faceTo(dst, src); dst.act = { t: 0, dur: .36, hitAt: .14, hit: false, tx: src.x, ty: src.y, lunge: true, fn: () => { if (src.dead) return; fxSlash(src.x, src.y, dst.face, true, '#ffb347'); floatText(dst.x, dst.y - 1.3, '반격!', 'adv', 0); hit(dst, src, { mult: 1, type: dst.dtype, echo: 1 }); } };
  }
  return dmg;
}
const WEB_ILL = { burnC: 'burn', bleedC: 'bleed', poisC: 'poison', slowC: 'slow', stunC: 'stun' };
function webDmg(u, t, o, S, fl) {      // 별자리가 이 타격에 더하는 배율. 모두 더한 다음 한 번만 곱한다
  let n = 0; const g = k => S[k] || 0, far = cheb(u.x, u.y, t.x, t.y), hp = u.hp / Math.max(1, u.maxHp);
  if (o.sk) n += g('skill') + g(o.wide ? 'area' : 'one') + g(o.el); else if (!o.kind || !o.echo) n += g('basic');
  if (fl) n += g('flank'); if (t.d && (t.d.boss || t.d.elite)) n += g('boss'); if (t.hp >= t.maxHp) n += g('first'); if (t.hp < t.maxHp * .35) n += g('exec'); if (hp < .5) n += g('low'); if (far >= 3) n += g('far'); if (far <= 1) n += g('near'); if (t.undead) n += g('und');
  if (S.ill) for (const k in t.buffs) if (ST[k] && !ST[k].good) { n += g('ill'); break; }
  if (S.lone && !allies().some(a => a !== u && !a.dead && cheb(a.x, a.y, u.x, u.y) <= 2)) n += g('lone'); if (S.fury) n += g('fury') * (1 - hp) * 100; if (S.full && hp >= 1) n += g('full'); return Math.max(.2, 1 + n / 100);
}
function webHit(u, t, o, S, dmg) {      // 때린 뒤의 덤: 흡혈, 겹치는 타격, 쓰러뜨렸을 때
  if (S.leech && !u.dead && u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + Math.min(u.maxHp * .06, dmg * S.leech / 100));
  if (S.echo && o.sk && !o.echo && t.hp > 0 && chance(S.echo / 100)) addTimer(.14, () => hit(u, t, Object.assign({}, o, { echo: 1, st: null })));
  if (t.hp <= 0 && t.kind === 'mon' && !u.dead) { if (S.ktick && B.on) { u.tick = Math.min(u.tick + S.ktick, u.maxTick + 40); floatText(u.x, u.y - 1.1, '틱 +' + S.ktick, 'adv', 0); } if (S.kheal) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * S.kheal / 100); if (S.kmp) u.mp = Math.min(u.maxMp, u.mp + u.maxMp * S.kmp / 100); hudDirty(); }
}
const healUp = u => 1 + wv(u, 'heal') / 100;      // 주는 회복량
function healUnit(u, amt) {
  if (!u || u.dead) return; amt = Math.round(amt);
  u.hp = Math.min(u.maxHp, u.hp + amt); floatText(u.x, u.y - 0.7, '+' + amt, 'heal', null, { pop: 1 }); fx('heal', u.x, u.y, { dur: 0.6, u });
}
function kill(u, src) {
  if (u.dead) return; if (W.scn && u === W.scn.boss && midScene()) { u.hp = 1; return; }      // 고비 장면을 보기 전에는 쓰러지지 않는다
  if (u.kind === 'cmd' && !u.ci && B.on && !B.again && G.s.story.mid_s5) {      // 고유 능력 「한 번 더」: 주인공은 전투마다 한 번, 쓰러질 자리에서 다시 일어난다
    B.again = 1; u.hp = Math.round(u.maxHp * .35); for (const k in u.buffs) if (!ST[k].good) delete u.buffs[k]; u.buffs.awake = Math.max(u.buffs.awake | 0, 2); fx('levelup', u.x, u.y, { dur: 1, u }); floatText(u.x, u.y - 1.3, '한 번 더!', 'lv', 0, { pop: 1 }); uiBanner('한 번 더', '쓰러지면, 일어난다'); sfx('evo2'); hudDirty(); return;
  }
  u.dead = true; u.deadT = 0; u.hp = 0; u.act = null; u.mv = null; u.route = null; u.fx = u.x; u.fy = u.y; freeOcc(u);
  if (u.ai && u.ai.cast) endCast(u.ai.cast);
  shards(u, u.kdx || 0, u.kdy == null ? -1 : u.kdy); fxPuff(u.x, u.y);
  if (u.kind === 'mon') onMonKilled(u); else if (u.kind === 'cmd') onCmdDown(u);
  hudDirty();
}
function onMonKilled(m) {
  if (W.target === m) W.target = null;
  if (W.intent && W.intent.target === m) W.intent = null;
  sfx(m.d.boss || m.d.elite ? 'killB' : 'kill');
  if (B.on && !foes().length && !FEEL.calm) FEEL.slowT = 0.45;      // 마지막 한 마리: 잠깐 느리게
  if (m.noReward) return;
  const s = G.s;
  if (m.summoned) { gainExp(Math.round(m.exp * 0.3), m.lv); return; }
  s.kills++;
  const e = gainExp(m.exp, m.lv); dropLoot(m); petKill();
  if (B.on && B.sum) { B.sum.exp += e; B.sum.kills++; }
  if (e) floatText(m.x, m.y + 0.25, 'EXP +' + e, 'exp', 0, { t: -0.5 });      // 보상 글자는 피해 숫자가 지나간 뒤에
  if (W.mode === 'field') {
    W.zoneKills++; if (m.grp >= 0 && !m.gen) W.respawns.push({ t: W.t + ri(22, 36), id: m.mid, g: m.grp });
    questEvent('kill', W.map.id); askKill(m.mid);
  }
  if (W.scn && m === W.scn.boss) scnEnd(true);
  G.dirty = true;
}
function gainExp(base, mlv) {
  let shown = 0;
  G.s.cmd.forEach((c, i) => {
    if (c.lv >= MAXLV || c.bench) return;
    let e = base; const diff = c.lv - mlv;
    if (diff >= 12) e *= 0.2; else if (diff >= 7) e *= 0.5;
    if (c.hp <= 0 && !W.units.some(u => u.kind === 'cmd' && u.ci === i && !u.dead)) e *= 0.5;
    e = Math.max(1, Math.round(e)); if (i === 0 || (W.ctrl && W.ctrl.ci === i)) shown = e;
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
function onLevelUp(c) {      // 레벨이 오르면 HP와 MP가 가득 찬다. 전투 중에 쓰러져 있으면 다시 일어날 때 찬다
  if (c.auto) autoAlloc(c);
  const u = W.units.find(x => x.kind === 'cmd' && x.c === c && !x.dead), down = B.on && B.fallen.find(f => G.s.cmd[f.ci] === c);
  if (u) { applyCmdStats(u); u.hp = u.maxHp; u.mp = u.maxMp; fx('levelup', u.x, u.y, { dur: 1.0, u }); floatText(u.x, u.y - 1.3, 'LEVEL UP!', 'lv', 0, { pop: 1 }); }
  if (down) down.up = true; else fillCmd(c);
  uiLog(c.name + ' 레벨 ' + c.lv + ' 달성! HP와 MP가 가득 찼습니다.' + (c.sp ? ' 능력 포인트 ' + c.sp + '점' + (skPts(c) ? ', 스킬 포인트 ' + skPts(c) + '점' : '') + (webLeft(c) > 0 ? ', 별 ' + webLeft(c) + '점' : '') + '이 남아 있습니다.' : ''), 'good'); sfx('level'); hudDirty();
  if (c.tier < tierForLv(c.lv) && B.on) uiLog(c.name + ', 전투가 끝나면 성장합니다!', 'gold');
  const s = G.s;
  if (c === s.cmd[0] && !s.hired && c.lv === HIRE_LV) uiLog('원하는 직업의 동료를 한 명 영입할 수 있습니다. 교관 한울에게 가 보세요.', 'gold');
  G.dirty = true;
}
function addGold(n) { G.s.gold += n; if (B.on && B.sum) B.sum.gold += n; hudDirty(); }
function addItem(id, n, quiet) { G.s.inv[id] = (G.s.inv[id] || 0) + n; if (B.on && B.sum) B.sum.items.push(ITEMS[id].name + (n > 1 ? ' ×' + n : '')); else if (!quiet) uiLog(ITEMS[id].name + (n > 1 ? ' ×' + n : '') + ' 획득', 'item'); hudDirty(); }
const BAG = 80;
function addGear(it, quiet) {
  const s = G.s, g = gearInfo(it.id); if (!g) return; s.gear.push(it); const nm = gearName(it) + (it.q ? ' [' + RARITY[it.q] + ']' : '');
  if (B.on && B.sum) B.sum.items.push(nm); else if (!quiet) uiLog('장비 획득: ' + nm, 'gold');
  if (s.gear.length > BAG) {      // 가방이 넘치면 가장 값싼 것부터 판다
    let k = 0; s.gear.forEach((x, i) => { if (sellPrice(x) < sellPrice(s.gear[k])) k = i; }); const x = s.gear.splice(k, 1)[0]; s.gold += sellPrice(x); uiLog('가방이 가득 차 ' + josa(gearName(x), '을', '를') + ' 팔았습니다.', 'tip');
  }
}
function dropLoot(m) {
  const s = G.s, d = m.d, lv = m.lv, el = !!d.elite;
  const gold = Math.max(1, Math.round(m.gold * (0.7 + Math.random() * 0.6) * (1 + webAura('gold') / 100)));
  addGold(gold); floatText(m.x, m.y - 0.15, '+' + gold + 'G', 'gold', 0, { t: -0.32 });
  if (chance(el ? 1 : 0.13)) addItem(lv < 14 ? 'hp1' : (lv < 40 ? (chance(.6) ? 'hp2' : 'hp1') : (chance(.5) ? 'hp3' : 'hp2')), el ? 3 : 1);
  if (chance(el ? 0.7 : 0.06)) addItem(lv < 30 ? 'mp1' : 'mp2', el ? 2 : 1);
  for (let k = 0; k < 2; k++) if (chance([el ? 1 : .11, el ? .5 : 0][k])) {      // 네 번에 세 번은 우리 부대가 쓰는 것
    const it = dropGear(lv, el ? 1 : 0, chance(.75) ? pick(crew()).cls : pick(CLASS_ORDER)); addGear(it);
    if (it.q >= 2) { floatText(m.x, m.y - .7, RARITY[it.q] + '!', it.q === 3 ? 'lv' : 'gold', 0, { t: -.2, pop: 1 }); fx('smite', m.x, m.y, { dur: it.q === 3 ? 1 : .6 }); sfx('quest'); }
  }
  if (chance(el ? 0.12 : 0.004)) { const k = pick(PET_ORDER); s.eggs[k] = (s.eggs[k] || 0) + 1; uiLog(PETS[k].egg + '을 주웠다!', 'gold'); }
  if (chance(0.01)) addItem('fruit', 1);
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
  u.c.hp = 0; uiLog(u.c.name + ' 쓰러짐!', 'bad'); sfx('die'); G.s.downs = (G.s.downs | 0) + 1;
  if (B.on) { B.fallen.push({ ci: u.ci, x: u.x, y: u.y }); if (B.sel === u) bSelect(null); if (u === W.ctrl) { const nx = allies()[0]; if (nx) { W.ctrl = nx; G.s.active = nx.ci; setupPet(); } } }
}
function defeat() {
  closeLive();   uiBanner('전멸…', '마을에서 정신을 차립니다'); G.paused++;
  setTimeout(() => {
    G.paused--; const s = G.s, loss = Math.floor(s.gold * 0.05); s.gold -= loss;
    s.cmd.forEach(c => { c.hp = 1; });
    W.units = []; W.auto = false;
    fadeTo(() => { enterMap(homeTown()); if (loss > 0) uiLog('골드 ' + loss + 'G를 잃었습니다.', 'bad'); uiLog('모두 만신창이입니다. 여관에서 쉬어 가세요.', 'tip'); saveGame(); });
  }, 1500);
}

/* ---------- 기본 공격과 스킬 (연출은 실시간으로 흐르고, 차례는 전투 쪽이 기다렸다 넘긴다) ---------- */
function projKind(u) { return u.dtype === 'magic' ? 'bolt' : (u.dtype === 'holy' ? 'holy' : 'arrow'); }
function shoot(src, t, o) { W.proj.push({ x: src.fx + 0.5, y: src.fy + 0.35, t, src, o, kind: o.kind, speed: o.speed || 15, lx: t.x, ly: t.y, life: 0, ang: 0 }); }
function faceTo(u, t) { if (t.x !== u.x) u.face = t.x > u.x ? 1 : -1; }
function basicAttack(u, t) {
  u.tick -= atkCost(u); faceTo(u, t);
  const ranged = u.range > 2, cl = CLASSES[u.c.cls];
  u.act = {
    t: 0, dur: 0.4, hitAt: 0.2, hit: false, tx: t.x, ty: t.y, lunge: !ranged, fn: () => {
      if (ranged) shoot(u, t, { kind: projKind(u), mult: cl.bm, type: u.dtype });
      else { fxSlash(t.x, t.y, u.face); hit(u, t, { mult: cl.bm, type: u.dtype }); }
    }
  };
  sfx(ranged ? (u.dtype === 'phys' ? 'shoot' : 'magic') : 'slash');
}
function skillAt(u, i) { return skLoad(u.c)[i] || null; }
function skCost(u, sk) { return Math.max(10, Math.round(sk.cost * (u.buffs.chain ? .7 : 1) * (1 - wv(u, 'cost') / 100))); }
function skMp(u, sk) { return wv(u, 'hpCast') ? 0 : Math.max(0, Math.round(sk.mp * (u.buffs.chain ? 1.5 : 1) * (1 - wv(u, 'mpc') / 100))); }
function skHp(u, sk) { return wv(u, 'hpCast') && sk.mp ? Math.round(u.maxHp * (.02 + Math.min(.06, sk.mp * .0012))) : 0; }      // 운명의 별: MP 대신 드는 HP
function canCast(u, sk) { return u.tick >= skCost(u, sk) && u.mp >= skMp(u, sk) && u.hp > skHp(u, sk) && !(u.cd && u.cd[sk.id]); }
function castSkill(u, sk, t) {
  u.tick -= skCost(u, sk); u.mp -= skMp(u, sk); u.hp -= skHp(u, sk); if (sk.cd) u.cd[sk.id] = sk.cd;
  if (t) faceTo(u, t);
  const P = skillPower(u.c), big = sk.tier >= 9, long = /spin|double|flurry/.test(sk.mv);
  FEEL.cut = { t: 0, dur: big ? 0.95 : 0.55, name: sk.name, big, col: EL[sk.el][0], who: u.c.name, cls: u.c.cls, tier: u.c.tier };
  if (!big) floatText(u.x, u.y - 1.5, sk.name, 'skill', 0);
  vxCast(u, sk, big);
  u.act = { t: 0, mo: sk.mv, dur: big ? 1.05 : (long ? 0.8 : 0.66), hitAt: big ? 0.66 : 0.36, hit: false, tx: t ? t.x : u.x, ty: t ? t.y : u.y, lunge: !!(sk.lunge && t), wind: true, fn: () => (SKILL_FN[sk.id] || skillRun)(u, t, P, sk) };
  sfx(big ? 'ult' : 'skill');
}
function lineTiles(u, t, len) {      // u 에서 t 쪽으로 뻗는 직선(8방향)
  const dx = sgn(t.x - u.x), dy = sgn(t.y - u.y), out = [];
  for (let i = 1; i <= len; i++) { const x = u.x + dx * i, y = u.y + dy * i; if (!inMap(x, y) || W.map.solid[y * W.map.w + x]) break; out.push({ x, y }); }
  return out;
}
function aligned(u, t) { const dx = t.x - u.x, dy = t.y - u.y; return dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy); }
function dashTo(u, x, y, dur) { fx('trail', u.x, u.y, { dur: 0.28, x2: x, y2: y }); freeOcc(u); const fx0 = u.x, fy0 = u.y; if (x !== u.x) u.face = x > u.x ? 1 : -1; u.x = x; u.y = y; W.occ[y * W.map.w + x] = u; u.mv = { fx: fx0, fy: fy0, t: 0, dur: dur || 0.12 }; dust(fx0, fy0, 4); }
function foeAt(p) { const e = unitAt(p.x, p.y); return e && e.kind === 'mon' && !e.dead && !e.off ? e : null; }
function skHitOpt(u, e, sk, P) {      // 이 적에게 들어갈 타격 하나
  let m = sk.mult * P; if (sk.desp) m *= 2 - clamp(u.hp / u.maxHp, 0, 1); if (sk.vsUndead && e.undead) m *= sk.vsUndead; if (sk.combo && e.buffs[sk.combo]) m *= 1.5;
  return { mult: m, type: sk.asM ? 'magic' : u.dtype, asM: sk.asM, heavy: sk.heavy, st: sk.st, p: sk.p, pen: sk.pen, crit: sk.crit, sk: 1, el: sk.el, wide: sk.tgt === 'around' || !!sk.area || !!sk.line };
}
function skAfter(u, e, sk) {      // 맞힌 뒤의 덤: 틱 빼앗기 · 시전 끊기 · 밀어내기
  if (!e || e.dead) return;
  if (sk.drain) { loseTick(e, sk.drain); floatText(e.x, e.y - 1.3, '틱 소멸', 'dis'); }
  if (sk.cut && e.ai.cast && !e.d.boss) { endCast(e.ai.cast); floatText(e.x, e.y - 1.3, '차단!', 'adv', 0); }
  if (sk.strip) for (const k in e.buffs) if (ST[k].good) delete e.buffs[k];
  if (sk.push && !e.d.boss) {
    let to = null; const dx = sgn(e.x - u.x), dy = sgn(e.y - u.y), f = e.face; for (let i = 1; i <= sk.push; i++) { const x = e.x + dx * i, y = e.y + dy * i; if (!freeTile(x, y) || !inArena(x, y)) break; to = { x, y }; }
    if (to) { dashTo(e, to.x, to.y, .12 * Math.max(1, sk.push * .6)); e.face = f; }
  }
}
function skHit(u, e, sk, P) { if (e && !e.dead && !e.off && !u.dead && hit(u, e, skHitOpt(u, e, sk, P))) skAfter(u, e, sk); }
function skillRun(u, t, P, sk) {      // 표(01b_skills)에 적힌 대로 움직이는 스킬. 따로 짠 것은 SKILL_FN 에 있고, 보이는 것은 모두 04a_vfx 가 맡는다
  if (sk.pay) { const n = Math.min(u.hp - 1, Math.round(u.maxHp * sk.pay)); u.hp -= n; floatText(u.x, u.y - .8, '-' + n, 'hurt', 0); }
  if (sk.tgt === 'self') {
    if (sk.cure) for (const k in u.buffs) if (!ST[k].good) delete u.buffs[k];
    if (sk.chg) { u.chg = Math.min(CHG_MAX, u.chg + sk.chg); floatText(u.x, u.y - 1.1, '기 ' + u.chg + '/' + CHG_MAX, 'adv', 0); }
    const who = sk.buff && sk.range ? allies().filter(a => cheb(a.x, a.y, u.x, u.y) <= sk.range) : [u];
    who.forEach(a => { if (sk.buff) addBuff(a, sk.buff, sk.n); if (sk.buff === 'snipe') applyCmdStats(a); });
    if (sk.heal) healUnit(u, u.maxHp * sk.heal * healUp(u));
    vxSelf(u, who, sk); hudDirty(); return;
  }
  if (sk.rush && cheb(u.x, u.y, t.x, t.y) > 1) {
    let best = null, bd = 1e9;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = t.x + dx, y = t.y + dy; if ((dx || dy) && freeTile(x, y) && inArena(x, y)) { const d = cheb(x, y, u.x, u.y); if (d < bd) { bd = d; best = { x, y }; } } }
    if (best) dashTo(u, best.x, best.y);
  }
  const wide = sk.line || sk.area || sk.tgt === 'around', ts = skillArea(u, sk, t), n = sk.hits || (sk.hs ? sk.hs.length : 1), gap = n > 3 ? .09 : .14;
  const lag = sk.shot && !wide ? 0 : vxHit(u, t, sk, ts), at = h => sk.hs ? Object.assign({}, sk, { mult: sk.mult * sk.hs[h] }) : sk;      // lag: 눈에 보이는 것이 닿을 때까지의 시간
  if (sk.shot && !wide) {      // 화살·마력탄은 날아가서 맞는다
    for (let h = 0; h < n; h++) addTimer(gap * h, () => { if (u.dead || t.dead) return; const s = at(h); shoot(u, t, Object.assign({ kind: sk.shot, big: !!sk.heavy, el: sk.el, speed: sk.heavy ? 26 : 17, onHit: pos => { vxLand(sk, pos); skAfter(u, t, sk); } }, skHitOpt(u, t, s, P))); if (h) sfx('shoot'); });
  } else if (wide) {
    for (let w = 0; w < (sk.waves || 1); w++) for (let h = 0; h < n; h++) {
      const s = at(h), seen = new Set(), t0 = lag + gap * h + .32 * w, strike = e => { if (e && !seen.has(e)) { seen.add(e); skHit(u, e, s, P); } };      // seen: 밀려난 적이 옆 칸에서 또 맞지 않게
      if (sk.line) ts.forEach((p, i) => addTimer(t0 + .035 * i, () => strike(foeAt(p)))); else addTimer(t0, () => { if (!u.dead) ts.map(foeAt).filter(Boolean).forEach(strike); });
    }
  } else for (let h = 0; h < n; h++) addTimer(lag + gap * h, () => { if (!u.dead && !t.dead) skHit(u, t, at(h), P); });
  if (sk.back) {      // 쏘고 물러난다
    const dx = sgn(u.x - t.x), dy = sgn(u.y - t.y); let to = null;
    for (let i = 1; i <= sk.back; i++) { const x = u.x + dx * i, y = u.y + dy * i; if (!freeTile(x, y) || !inArena(x, y)) break; to = { x, y }; }
    if (to) { const f = u.face; dashTo(u, to.x, to.y, .2); u.face = f; }
  }
  if (sk.through) { let to = null; for (const p of ts) if (freeTile(p.x, p.y) && inArena(p.x, p.y)) to = p; if (to) dashTo(u, to.x, to.y, .18); }      // 뚫고 지나가 가장 먼 빈칸에 선다
}
function chainHit(u, t, P, sk) {      // 가까운 적으로 옮겨 붙는 번개
  const seen = new Set([t]); let cur = t, from = u, m = P;
  for (let i = 0; i <= sk.jump && cur; i++) {
    const e = cur, a = { x: from.x, y: from.y }, q = m; addTimer(.12 * i, () => { vxArc(a, e, sk, i); skHit(u, e, sk, q); });
    from = e; m *= sk.edge; cur = foes().filter(o => !seen.has(o) && cheb(o.x, o.y, e.x, e.y) <= 3).sort((p, q) => cheb(p.x, p.y, e.x, e.y) - cheb(q.x, q.y, e.x, e.y))[0]; if (cur) seen.add(cur);
  }
  addTimer(.12 * sk.jump + .3, () => { });
}
const SKILL_FN = {
  skycharge(u, t, P, sk) {
    const ts = lineTiles(u, t, sk.line), seen = new Set(); let dest = null; vxHit(u, t, sk, ts);
    for (const p of ts) { if (!inArena(p.x, p.y)) break; if (freeTile(p.x, p.y)) dest = p; }
    if (dest) dashTo(u, dest.x, dest.y, 0.24);
    ts.forEach((p, i) => addTimer(0.04 * i, () => enemiesNear(p.x, p.y, 1).forEach(e => { if (!seen.has(e)) { seen.add(e); skHit(u, e, sk, P); } })));
  },
  fire(u, t, P, sk) {
    shoot(u, t, Object.assign({ kind: 'fire', big: 1, el: 'fire', onHit: pos => { vxLand(sk, pos); enemiesNear(pos.x, pos.y, sk.area).forEach(e => { if (e !== t) skHit(u, e, sk, P * sk.edge); }); } }, skHitOpt(u, t, sk, P)));
  },
  c_chain: chainHit, m_chain: chainHit,
  a_multi(u, t, P, sk) {
    skillArea(u, sk, t).map(foeAt).filter(e => e && e !== t).sort((a, b) => cheb(a.x, a.y, t.x, t.y) - cheb(b.x, b.y, t.x, t.y)).slice(0, sk.pickN - 1).concat(t).forEach((e, i) => addTimer(.05 * i, () => { if (!e.dead) shoot(u, e, Object.assign({ kind: 'arrow', big: 1, el: sk.el, speed: 20, onHit: pos => vxLand(sk, pos) }, skHitOpt(u, e, sk, P))); }));
  },
  teleport(u, t, P, sk) { vxSelf(u, [u], sk); if (!freeTile(t.x, t.y)) return; freeOcc(u); place(u, t.x, t.y); vxSelf(u, [u], sk); sfx('swap'); },
  c_blink(u, t, P, sk) { SKILL_FN.teleport(u, t, P, sk); },
  heal(u, t, P, sk) { const a = lowestAlly(u, 5) || u; vxSelf(u, [a], sk); healUnit(a, (20 + u.matk * 1.6) * P * sk.up * healUp(u)); sfx('heal'); },
  h_angel(u, t, P, sk) { const L = allies().filter(a => cheb(a.x, a.y, u.x, u.y) <= sk.range); vxSelf(u, L, sk); L.forEach(a => healUnit(a, (15 + u.matk * .95) * P * sk.up * healUp(u))); sfx('heal'); },
  h_sacrifice(u, t, P, sk) {      // 바친 것의 절반만큼 다른 아군이 저마다 찬다
    const gave = Math.max(0, u.hp - 1) + u.mp, L = allies().filter(a => a !== u && cheb(a.x, a.y, u.x, u.y) <= sk.range); u.hp = 1; u.mp = 0; floatText(u.x, u.y - .8, '-' + Math.round(gave), 'hurt', 0); vxSelf(u, [u].concat(L), sk); L.forEach(a => healUnit(a, gave * .5 * sk.up)); sfx('heal'); hudDirty();
  },
  h_pray(u, t, P, sk) { const b = pick(['hpower', 'stone', 'resist', 'surge']), L = allies().filter(a => cheb(a.x, a.y, u.x, u.y) <= sk.range); L.forEach(a => addBuff(a, b, sk.n)); floatText(u.x, u.y - 1.1, ST[b].n, 'adv', 0); vxSelf(u, L, sk); hudDirty(); },
  cure(u, t, P, sk) {
    vxSelf(u, allies().filter(a => cheb(a.x, a.y, u.x, u.y) <= 5), sk); allies().filter(a => cheb(a.x, a.y, u.x, u.y) <= 5).forEach(a => {
      const held = a.buffs.stun || a.buffs.freeze; for (const k in a.buffs) if (!ST[k].good) delete a.buffs[k];
      if (held) { a.tick = Math.round(a.maxTick * .7); a.done = false; }
      healUnit(a, a.maxHp * .12 * sk.up * healUp(u));
    });
    sfx('heal'); hudDirty();
  },
  quick(u, t, P, sk) {
    const n = Math.round(30 * sk.up), L = allies().filter(a => cheb(a.x, a.y, u.x, u.y) <= sk.range); vxSelf(u, L, sk);
    L.forEach(a => { a.tick = Math.min(a.maxTick + n, a.tick + n); if (a.done && a.tick >= a.mvc) a.done = false; floatText(a.x, a.y - 1.1, '틱 +' + n, 'adv', 0); }); hudDirty();
  },
  sanctuary(u, t, P, sk) {
    raiseFallen(.3);
    vxSelf(u, allies(), sk); allies().forEach(a => healUnit(a, a.maxHp * Math.min(1, 0.6 * sk.up * healUp(u)))); sfx('heal'); hudDirty();
  }
};

/* ---------- 필드: 선두 지휘관이 걷고, 몬스터와 닿으면 전투 ---------- */
function raiseFallen(k) {      // 쓰러진 동료를 체력 k 만큼 채워 일으킨다
  for (const f of (B.on ? B.fallen.splice(0) : [])) {
    const c = G.s.cmd[f.ci], p = nearFree(f.x, f.y, 4, B.rect); if (!c || !p) continue;
    if (f.up) fillCmd(c); else c.hp = Math.round(calcStats(c).maxHp * k); const a = cmdUnit(f.ci); a.tick = 0; a.done = true; place(a, p.x, p.y); W.units.push(a);
    fx('smite', p.x, p.y, { dur: 0.4 }); fx('levelup', p.x, p.y, { dur: 1, u: a }); floatText(p.x, p.y - 1.3, '부활!', 'lv', 0, { pop: 1 });
  }
}
function setTarget(t) { if (W.target !== t) { W.target = t; hudDirty(); } }
function cmdTapUnit(t) {
  const u = W.ctrl; if (!u || u.dead) return;
  if (B.on) { battleTapUnit(t); return; }
  if (t.kind === 'mon') { setTarget(t); W.intent = { type: 'attack', target: t }; sfx('ui'); }
  else if (t.kind === 'npc') W.intent = { type: 'npc', npc: t };
}
function cmdTapTile(x, y) {
  if (B.on) { battleTapTile(x, y); return; }
  const u = W.ctrl; if (!u || u.dead || !inMap(x, y)) return;
  if (W.auto) { W.auto = false; hudDirty(); }
  W.intent = { type: 'move', x, y }; fx('mark', x, y, { dur: 0.35 });
}
function walkTo(u, it, goal, gx, gy) {
  if (!it.path || it.pi >= it.path.length || W.t - it.at > 0.6) { it.path = findPath(u, goal, gx, gy, 0); it.pi = 0; it.at = W.t; }
  const n = it.path[it.pi]; if (!n) return false;
  if (stepUnit(u, n.x, n.y, 0.14)) { it.pi++; return true; }
  it.path = null; return false;
}
function fieldCtl(u) {
  if (u.mv || u.dead) return; if (W.map.fine) { townCtl(u); return; }
  if (W.auto && !W.intent) autoHunt(u);
  const it = W.intent; if (!it) return;
  if (it.type === 'move') {
    if ((u.x === it.x && u.y === it.y) || !walkTo(u, it, (x, y) => x === it.x && y === it.y, it.x, it.y)) { if (!it.path || !it.path.length || it.pi >= it.path.length) W.intent = null; }
  } else if (it.type === 'attack') {
    const t = it.target; if (!t || t.dead || t.gone) { W.intent = null; return; }
    if (cheb(u.x, u.y, t.x, t.y) <= 1) { W.intent = null; battleStart(t, { first: true }); return; }
    if (!walkTo(u, it, (x, y) => cheb(x, y, t.x, t.y) <= 1, t.x, t.y) && !it.path) { it.fail = (it.fail || 0) + 1; if (it.fail > 20) W.intent = null; }
  } else if (it.type === 'npc') {
    const n = it.npc;
    if (cheb(u.x, u.y, n.x, n.y) <= 1) { W.intent = null; if (n.x !== u.x) u.face = n.x > u.x ? 1 : -1; uiNpc(n.nid); return; }
    if (!walkTo(u, it, (x, y) => cheb(x, y, n.x, n.y) <= 1, n.x, n.y) && !it.path) W.intent = null;
  }
}
function autoHunt(u) {      // 자동 사냥: 가장 가까운 몬스터에게 걸어간다. 지친 사람이 있으면 멈춘다
  const s = G.s; syncCmd(u);
  if (crew().some(c => c.hp < calcStats(c).maxHp * 0.4)) { W.auto = false; hudDirty(); uiLog('지친 지휘관이 있어 자동 사냥을 멈췄습니다. 물약을 쓰거나 여관에서 쉬세요.', 'bad'); return; }
  let best = null, bd = 1e9;
  const top = Math.max(...crew().map(c => c.lv));
  for (const m of W.units) { if (m.kind !== 'mon' || m.dead || m.lv > top + 4) continue; const d = cheb(u.x, u.y, m.x, m.y) + (m.d.elite ? 4 : 0) + (m.lv < top - 6 ? 40 : 0); if (d < bd) { bd = d; best = m; } }      // 너무 약한 놈은 멀리 돌아서라도 피한다
  if (best) { setTarget(best); W.intent = { type: 'attack', target: best }; }
}
function onArrive(u) {
  if (u !== W.ctrl || u.dead || B.on) return;
  const p = W.map.fine ? townDoor(u) : portalAt(u.x, u.y);
  if (p && !(W.intent && W.intent.type !== 'move')) { W.intent = null; usePortal(p); }
}
function usePortal(p) {
  if (p.scn) { uiScnPrompt(p.scn, false); return; }
  if (p.need && !G.s.flags[p.need]) { uiScnPrompt(p.need, true); return; }
  if (p.tale && !G.s.story[p.tale]) { W.intent = null; if (!UI.stack.length) uiNotice(p.label, ['성채로 가기 전에 왕도에 들러야 합니다. 두루마리에 떠오른 다음 수호자가 그곳에 있습니다.', '안개 습지 북쪽 길을 따라가면 왕도 해마루입니다.'], '돌아간다'); return; }      // 이야기를 건너뛰고 지나가지 않게
  travel(p.to, p.tx, p.ty);
}
const homeTown = () => { const h = G.s.home; return h && ZONES[h] && ZONES[h].safe && (h === 'town' || townPic(h)) ? h : 'town'; };
function travel(to, tx, ty) {
  sfx('tele');
  const from = W.map && W.map.id; fadeTo(() => {
    const door = TOWNS[to] && townPic(to) && (TOWNS[to].exits || []).find(e => e.to === from), e = gateSpot(to, from) || ZONE_ENTRY[to]; if (door) { enterMap(to); townPut(W.ctrl, (toUnit(W.map, door.in)[0] - 8) / 16, (toUnit(W.map, door.in)[1] - 14) / 16); camSnap(); setupPet(); } else enterMap(to, tx == null ? e && e[0] : tx, ty == null ? e && e[1] : ty);      // 마을에는 들어온 길 쪽에 선다
    saveGame(); zoneTips(to);
  });
}
function gateSpot(to, from) {      // 샛길 마을에서 나오면 그 마을로 들어갔던 문 앞에 선다
  if (!TOWNS[from] || from === 'town' || TOWNS[to]) return null; const m = getMap(to), p = m.portals.find(q => q.to === from); return p ? [p.x, p.y + (p.y > m.h / 2 ? -2 : 2)] : null;
}
function toggleAuto() {
  if (W.mode === 'town') { uiDeny('마을에서는 쓸 수 없습니다'); return; }
  W.auto = !W.auto; W.intent = null; hudDirty(); sfx('ui');
  if (W.auto && !G.s.tips.auto) { G.s.tips.auto = 1; uiLog('자동: 가까운 적을 찾아가 전투까지 알아서 치릅니다. 빈 땅을 누르면 꺼집니다.', 'tip'); }
}
function monField(m, dt) {      // 필드의 몬스터: 어슬렁거리다가, 사나운 놈은 지휘관을 보면 쫓아온다
  const ai = m.ai, u = W.ctrl; if (m.mv) return;
  ai.wt -= dt;
  const d = u && !u.dead ? cheb(m.x, m.y, u.x, u.y) : 99, hunt = ai.aggro && W.grace <= 0 && !W.map.safe;
  if (hunt && d <= 1) { battleStart(m, { ambush: true }); return; }
  if (hunt && d <= ai.aggro && cheb(m.x, m.y, ai.home.x, ai.home.y) <= 8) {
    if (ai.state !== 'chase') { ai.state = 'chase'; fx('alert', m.x, m.y, { dur: 0.5, u: m }); ai.wt = 0.25; }
    if (ai.wt <= 0) { ai.wt = m.moveDur * 1.5; const p = findPath(m, (x, y) => cheb(x, y, u.x, u.y) <= 1, u.x, u.y, 90)[0]; if (p) stepUnit(m, p.x, p.y, m.moveDur * 1.2); }
    return;
  }
  ai.state = 'idle';
  if (ai.wt <= 0) {
    ai.wt = 1.5 + Math.random() * 3.5; const k = ri(0, 3), nx = m.x + DX[k], ny = m.y + DY[k];
    if (freeTile(nx, ny) && cheb(nx, ny, ai.home.x, ai.home.y) <= 3 && !portalAt(nx, ny)) stepUnit(m, nx, ny, 0.4);
  }
}

/* ---------- 물약과 도구 ---------- */
function patient(k) {      // 필드에서 물약은 가장 지친 지휘관에게 간다
  syncCmd(W.ctrl);
  return crew().map(c => ({ c, max: calcStats(c)[k === 'hp' ? 'maxHp' : 'maxMp'] })).sort((a, b) => a.c[k] / a.max - b.c[k] / b.max)[0];
}
function usePotion(k) {
  const u = B.on ? B.sel : W.ctrl, s = G.s; if (!u || u.dead) { if (B.on) uiDeny('먼저 지휘관을 고르세요'); return false; }
  if (!B.on && W.potionCd > 0) return false;
  const p = B.on ? null : patient(k), max = p ? p.max : (k === 'hp' ? u.maxHp : u.maxMp), miss = max - (p ? p.c[k] : u[k]); let id = null;
  if (miss <= 0) { uiDeny(k === 'hp' ? '체력이 가득합니다' : '마력이 가득합니다'); return false; }
  for (const i of k === 'hp' ? ['hp1', 'hp2', 'hp3'] : ['mp1', 'mp2']) { if ((s.inv[i] || 0) > 0) { id = i; if (Math.max(ITEMS[i][k], ITEMS[i].pct * max) >= Math.min(miss, max * 0.45)) break; } }
  if (!id) { uiDeny(k === 'hp' ? '빨간 물약이 없습니다' : '파란 물약이 없습니다'); return false; }
  return useItem(id);
}
function useItem(id) {
  const s = G.s, it = ITEMS[id], inB = B.on, u = inB ? B.sel : W.ctrl;
  if (it && inB && W.auto) { uiDeny('자동 전투 중에는 전투가 끝난 뒤에 쓸 수 있습니다'); return false; }
  if (!it || !(s.inv[id] > 0) || !u || u.dead) return false;
  if (id === 'scroll') {
    if (W.mode === 'town') { uiDeny('이미 마을입니다'); return false; }
    if (inB) { uiDeny('전투 중에는 쓸 수 없습니다'); return false; }
    s.inv[id]--; travel(homeTown()); return true;
  }
  if (inB) {
    if (B.phase !== 'player' || battleBusy() || u.side !== 'ally') return false;
    if (u.tick < ITEM_TICK) { uiDeny('틱이 모자랍니다 (도구는 ' + ITEM_TICK + ')'); return false; }
  }
  const k = it.hp ? 'hp' : (it.mp ? 'mp' : null);
  if (k) {
    const p = inB ? null : patient(k), max = p ? p.max : (k === 'hp' ? u.maxHp : u.maxMp), cur = p ? p.c[k] : u[k], v = Math.round(Math.max(it[k], it.pct * max) * (1 + (webSum(p ? p.c : u.c).pot || 0) / 100));
    if (cur >= max) { uiDeny(k === 'hp' ? '체력이 가득합니다' : '마력이 가득합니다'); return false; }
    if (p) {
      p.c[k] = Math.min(max, cur + v); const me = p.c === u.c; if (me) u[k] = p.c[k];
      floatText(u.x, u.y - 0.7, (me ? '' : p.c.name + ' ') + '+' + v, k === 'hp' ? 'heal' : 'mp'); fx('heal', u.x, u.y, { dur: 0.6, u });
    } else if (k === 'hp') healUnit(u, v);
    else { u.mp = Math.min(max, cur + v); floatText(u.x, u.y - 0.7, '+' + v, 'mp'); }
  } else if (it.buff) {
    if (!inB) { uiDeny('전투 중에만 쓸 수 있습니다'); return false; }
    u.tick = Math.min(u.maxTick + 50, u.tick + 50 + ITEM_TICK); u.done = false; floatText(u.x, u.y - 1.1, '틱 +50', 'adv', 0); fxBuff(u, '#ffd23f');
  }
  s.inv[id]--; if (inB) { u.tick -= ITEM_TICK; B.undo = null; bRefresh(); } else W.potionCd = 0.25;
  sfx('heal'); hudDirty(); G.dirty = true; return true;
}

/* ---------- 적의 예고 스킬: 붉은 칸을 깔아 두고 다음 적 차례에 터뜨린다 ---------- */
function skReady(m, sk, t, dist) {
  switch (sk.k) {
    case 'around': return dist <= sk.r;
    case 'line': return dist <= Math.max(2, sk.len - 1) && aligned(m, t);
    case 'charge': return dist >= 2 && dist <= sk.len && aligned(m, t);
    case 'blast': return dist <= sk.range;
    case 'multi': return dist <= sk.range;
    case 'cross': return dist <= sk.r && (t.x === m.x || t.y === m.y || dist <= 2);
    case 'ring': return dist <= sk.r1 + 1;
    case 'summon': return m.hp <= m.maxHp * sk.hpBelow;
    case 'heal': return W.units.some(o => o.kind === 'mon' && !o.dead && !o.off && o.hp < o.maxHp * 0.7 && cheb(o.x, o.y, m.x, m.y) <= 6);
  }
  return false;
}
function skTiles(m, sk, t) {
  const out = [], mw = W.map.w, add = (x, y) => { if (inMap(x, y) && !W.map.solid[y * mw + x] && inArena(x, y)) out.push({ x, y }); };
  const dx = sgn(t.x - m.x), dy = sgn(t.y - m.y);
  switch (sk.k) {
    case 'around': for (let y = -sk.r; y <= sk.r; y++) for (let x = -sk.r; x <= sk.r; x++) if (x || y) add(m.x + x, m.y + y); break;
    case 'line': case 'charge':
      for (let i = 1; i <= sk.len; i++) { const x = m.x + dx * i, y = m.y + dy * i; if (!inMap(x, y) || W.map.solid[y * mw + x] || !inArena(x, y)) break; out.push({ x, y }); } break;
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
  const now = sk.k === 'summon' || sk.k === 'heal', tiles = now ? [] : skTiles(m, sk, t);
  if (!tiles.length && !now) return false;
  const ai = m.ai;
  if (sk.once) ai.used[sk.once] = 1; else ai.cds[idx] = Math.max(2, Math.round(sk.cd / 2.5)) + (m.enraged ? 0 : 1);
  const c = { m, sk, t: 0, dur: 1, tiles, target: t };
  floatText(m.x, m.y - (m.spr.big ? 2.4 : 1.3), sk.name, 'skill', 0); sfx('cast'); fx('gather', m.x, m.y, { dur: 0.4, u: m, col: '#ff8a8a' });
  if (now) { resolveCast(m, c); return true; }
  ai.cast = c; W.casts.push(c);
  const w = W.map.w; for (const p of tiles) W.danger[p.y * w + p.x]++;
  return true;
}
function endCast(c) {
  const w = W.map.w; for (const p of c.tiles) { const i = p.y * w + p.x; if (W.danger[i] > 0) W.danger[i]--; }
  const i = W.casts.indexOf(c); if (i >= 0) W.casts.splice(i, 1);
  if (c.m.ai.cast === c) c.m.ai.cast = null;
}
function resolveCast(m, c) {
  const sk = c.sk;
  if (sk.k === 'summon') {
    let n = 0;
    for (let k = 0; k < 60 && n < sk.n; k++) {
      const x = m.x + ri(-2, 2), y = m.y + ri(-2, 2);
      if (!freeTile(x, y) || !inArena(x, y)) continue;
      const u = monUnit(sk.mon, Math.max(1, m.lv - 2)); place(u, x, y); u.ai.home = { x, y }; u.summoned = true; u.gen = true; u.pack = m.pack; u.done = true; W.units.push(u); fxPuff(x, y, '#b07aff'); n++;
    }
    sfx('boss'); return;
  }
  if (sk.k === 'heal') {
    let best = null, bp = 1;
    for (const o of W.units) { if (o.kind !== 'mon' || o.dead || o.off || cheb(o.x, o.y, m.x, m.y) > 6) continue; const p = o.hp / o.maxHp; if (p < bp) { bp = p; best = o; } }
    if (best) { const amt = Math.round(best.maxHp * sk.pct * (best.d.boss ? 0.08 : 1)); best.hp = Math.min(best.maxHp, best.hp + amt); floatText(best.x, best.y - 0.8, '+' + amt, 'heal'); fx('heal', best.x, best.y, { dur: 0.6, u: best }); }
    return;
  }
  const type = sk.type || m.dtype; let any = false; vxFoe(m, sk, c.tiles, type);
  for (const p of c.tiles) {
    const u = unitAt(p.x, p.y);
    if (u && u.kind === 'cmd' && !u.dead) { hit(m, u, { mult: sk.mult, type, st: sk.stun ? { stun: 1 } : (sk.slow ? { slow: 2 } : null), heavy: 1 }); if (sk.drain && !u.dead) { u.tickLoss = (u.tickLoss || 0) + 50; floatText(u.x, u.y - 1.3, '틱 소멸', 'dis'); } any = true; }
  }
  if (sk.k === 'charge' && !m.dead) {
    let dest = null; for (const p of c.tiles) { if (freeTile(p.x, p.y)) dest = p; else break; }
    if (dest) dashTo(m, dest.x, dest.y, 0.16);
  }
  addTrauma(any ? .3 : .12); sfx('boom');
}

/* ---------- 펫 ---------- */
function petSrc(o, pet) {
  const p = pet.p, st = petStage(p), v = (10 + p.lv * 5) * (0.7 + 0.5 * st) + o.matk * 0.3 + o.atk * 0.3;
  return { kind: 'pet', side: 'ally', arm: 'N', buffs: {}, crit: 0.05, atk: v, matk: v, x: Math.round(pet.x), y: Math.round(pet.y) };
}
function petFollow(dt) {
  const pet = W.pet, o = W.ctrl; if (!pet || !o || o.dead) return;
  const tx = o.fx - o.face * 0.75, ty = o.fy - 0.1, k = Math.min(1, dt * 7);
  pet.x += (tx - pet.x) * k; pet.y += (ty - pet.y) * k; pet.face = o.face;
}
function petTurn(when) {      // 펫은 주인(선두)의 차례 앞뒤로 한 번씩 거든다
  const pet = W.pet, o = W.ctrl; if (!pet || !o || o.dead) return;
  const p = pet.p, st = petStage(p);
  if (when === 'start' && p.kind === 'dew') { const a = lowestAlly(o, 12); if (a && a.hp < a.maxHp * 0.95) healUnit(a, a.maxHp * (0.05 + 0.02 * st) + p.lv * 3); }
  if (when !== 'end') return;
  if (p.kind === 'ember') {
    const t = foes().filter(e => cheb(e.x, e.y, o.x, o.y) <= 6).sort((a, b) => a.hp - b.hp)[0];
    if (t) { W.proj.push({ x: pet.x + 0.5, y: pet.y + 0.3, t, src: petSrc(o, pet), o: { kind: 'fire', mult: 1, type: 'magic' }, kind: 'fire', speed: 12, lx: t.x, ly: t.y, life: 0, ang: 0 }); sfx('pet'); }
  } else if (p.kind === 'pebble' && st >= 2) {
    pet.cd--; const t = pet.cd <= 0 ? foes().find(e => cheb(e.x, e.y, o.x, o.y) <= 1) : null;
    if (t) { hit(petSrc(o, pet), t, { mult: 0.6, st: { stun: 1 } }); fx('ring', t.x, t.y, { dur: 0.3, r: 0.8, col: '#c4bfd0' }); pet.cd = 5 - st; }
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
  if (q.type === 'tale') return !!s.story[q.id];
  if (q.type === 'kill') return s.q.n >= q.n;
  return false;
}
function questCheck() { for (let g = 0; g < 20; g++) { const q = curQuest(); if (!q || !questOk(q)) return; questDone(true); } }
function questDone(inLoop) {
  const q = curQuest(), s = G.s; if (!q) return;
  s.q.i++; s.q.n = 0; giveReward(q.rw || {}, '퀘스트 완료 · ' + q.t);
  const nq = curQuest(); if (nq) uiLog('새 목표: ' + nq.d, 'tip');
  if (!inLoop) questCheck();
}
function giveReward(rw, title) {
  const s = G.s, parts = [];
  if (rw.gold) { s.gold += rw.gold; parts.push(fmt(rw.gold) + 'G'); }
  if (rw.items) for (const id in rw.items) { s.inv[id] = (s.inv[id] || 0) + rw.items[id]; parts.push(ITEMS[id].name + ' ×' + rw.items[id]); }
  if (rw.egg) { s.eggs[rw.egg] = (s.eggs[rw.egg] || 0) + 1; parts.push(PETS[rw.egg].egg); }
  uiBanner(title, parts.join(' · ')); sfx('quest'); hudDirty(); G.dirty = true;
}

/* ---------- 더사이더와의 대결(제2장): 「대군이 지나간다」가 끝나면 그 자리에서 싸운다. 지거나 물러나면 이길 때까지 숲에서 다시 기다리고, 이기면(battleEnd) 다음 장면이 나온다 ---------- */
const duelOn = () => !!G.s.story.march && !G.s.flags.duel;
function duelPut(far) {
  const L = W.ctrl, m = W.map, old = foes().find(u => u.d.duel); if (old) return old; let p = null, bs = 1e9;
  for (let y = L.y - 9; y <= L.y + 9; y++) for (let x = L.x - 9; x <= L.x + 9; x++) { if (!freeTile(x, y) || portalAt(x, y) || (m.reach && !m.reach[y * m.w + x])) continue; const sc = Math.abs(cheb(x, y, L.x, L.y) - far) + Math.random() * .3; if (sc < bs) { bs = sc; p = { x, y }; } }
  if (!p) return null; const u = monUnit(storySex('leon') === 'f' ? 'rivalf' : 'rival', clamp(Math.max(...crew().map(c => c.lv)), 14, 30)); place(u, p.x, p.y); u.ai.home = p; W.units.push(u); return u;
}
function duelStart() { const u = W.mode === 'field' && !B.on && duelOn() && duelPut(4); if (u) battleStart(u); }

/* ---------- 시나리오: 전장 전체가 한 판의 전투 ---------- */
function startScenario(id) { fadeTo(() => scnBegin(id)); }
function scnBegin(id) {
  const sc = SCN[id];
  {
    W.units.forEach(syncCmd);
    enterMap(sc.map);
    const m = W.map, lv = MON[sc.boss].lv;
    const put = (mid, x, y, pack) => {
      const p = nearFree(x, y, 4); if (!p) return null;
      const d = MON[mid], u = monUnit(mid, d.boss ? d.lv : clamp(d.lv, lv - 6, lv - 1)); place(u, p.x, p.y); if (d.elite) u.hp = u.maxHp = Math.round(u.maxHp * .6); if (!d.boss || lv > 20 && lv < 100) { u.atk *= .86; u.matk *= .86; }      // 이어서 싸우는 자리라 들판에서보다 가볍게
      u.ai.home = { x: p.x, y: p.y }; u.pack = pack; u.sleep = true; W.units.push(u); return u;
    };
    const spots = [[5, 9], [15, 9]];
    sc.packs.forEach((pk, pi) => { let k = 0; pk.forEach(([mid, n]) => { for (let i = 0; i < n; i++) { put(mid, spots[pi][0] + (k % 3) - 1, spots[pi][1] + Math.floor(k / 3), pi); k++; } }); });
    let k = 0; sc.guards.forEach(([mid, n]) => { for (let i = 0; i < n; i++) { put(mid, k % 2 ? 12 + (k >> 1) : 8 - (k >> 1), 5, 2); k++; } });
    const boss = put(sc.boss, 10, 3, 2);
    W.scn = { id, sc, boss, done: false, t: 0 };
    battleStart(null, { scn: true, rect: { x0: 2, y0: 2, x1: m.w - 3, y1: m.h - 3 }, title: '시나리오 · ' + sc.name, sub: '보스를 쓰러뜨리면 승리' });
    const st = STORY.find(x => x.id === 'pre_' + id); if (st && !G.s.story[st.id]) storyPlay(st);      // 처음 마주한 보스와의 대화
    sfx('boss');
  }
}
function scnEnd(win) {
  const sn = W.scn; if (!sn || sn.done) return; sn.done = true;
  if (win) {
    for (const u of W.units) if (u.kind === 'mon' && !u.dead) { u.noReward = true; kill(u, null); }
    sfx('level');      // 승리 동작이 끝나면 battleEnd 가 scnReward 를 부른다
  } else addTimer(1.3, () => uiScnResult(false, sn, false, 0, 0, []));
}
function scnReward() {
  const sn = W.scn, s = G.s, first = !s.flags[sn.id], rw = sn.sc.reward, k = first ? 1 : 0.3;
  const gold = Math.round(rw.gold * k), exp = Math.round(expNeed(sn.sc.rec) * (rw.expK || 1) * k);
  s.gold += gold; crew().forEach(c => { c.hp = Math.max(c.hp, 1); addExp(c, exp); });
  const got = [dropGear(sn.sc.rec, first ? 2 : 1, pick(crew()).cls)]; if (first && rw.gear) got.push({ id: rw.gear, plus: 0 }); got.forEach(it => addGear(it, true));      // 보스 전리품
  s.flags[sn.id] = 1; questCheck();
  uiScnResult(true, sn, first, gold, exp, got);
}
function leaveScenario() {
  const s = G.s;
  s.cmd.forEach(c => { c.hp = Math.max(c.hp, 1); });
  W.units = []; W.scn = null; B.on = false; uiBattle(false);
  fadeTo(() => { enterMap(homeTown()); saveGame(); });
}

/* ---------- 마을을 오가는 주민: 그림뿐이라 부딪히거나 말을 걸 수 없다 ---------- */
function ambInit() {
  W.amb = []; if (W.mode !== 'town') return; if (W.map.fine) { townAmb(); return; }
  const put = (spr, x, y, o) => { const p = nearFree(x, y, 5); if (p) W.amb.push(mkUnit(Object.assign({ side: 'npc', kind: 'npc', spr, x: p.x, y: p.y, fx: p.x, fy: p.y, dir: 0, wait: Math.random() * 2, spd: .3, trail: [] }, o))); return W.amb[W.amb.length - 1]; };
  const dog = put(G.spr.mon.dog, 16, 14, { spd: .17 }); put(softNpc('kid', .8), 13, 14, { spd: .19, lead: dog });
  put(softNpc('girl2', .95), 9, 14, {}); put(softNpc('granpa', .95), 20, 15, { spd: .5 });
}
function ambUpdate(dt) {
  for (const u of W.amb || []) {
    if (u.spots) { townWalker(u, dt); continue; } u.anim += dt; const m = u.mv;
    if (m) { m.t += dt; const k = Math.min(1, m.t / m.dur); u.fx = m.fx + (u.x - m.fx) * k; u.fy = m.fy + (u.y - m.fy) * k; if (k >= 1) u.mv = null; else continue; }
    if (u.wait > 0) { u.wait -= dt; continue; }
    let to = null; const w = W.map.w, ok = (x, y) => inMap(x, y) && !W.map.solid[y * w + x] && !unitAt(x, y) && !portalAt(x, y);
    if (u.lead) { const T = u.lead.trail; if (T.length > 2) to = T.shift(); }      // 아이는 개가 지나간 길을 따라 뛴다
    else { const D = [[1, 0], [0, 1], [-1, 0], [0, -1]], t = chance(.72) ? u.dir : ri(0, 3); for (let i = 0; i < 4 && !to; i++) { const q = (t + i) % 4, x = u.x + D[q][0], y = u.y + D[q][1]; if (ok(x, y)) { u.dir = q; to = { x, y }; } } if (chance(u.trail && u.spd < .2 ? .05 : .16)) u.wait = 1 + Math.random() * 2.6; }
    if (!to) continue; if (u.trail) { u.trail.push({ x: u.x, y: u.y }); if (u.trail.length > 4) u.trail.shift(); }
    if (to.x !== u.x) u.face = to.x > u.x ? 1 : -1; u.mv = { fx: u.x, fy: u.y, t: 0, dur: u.spd }; u.x = to.x; u.y = to.y;
  }
}

/* ---------- 리젠·스폰 ---------- */
function spawnUpdate() {
  if (W.mode !== 'field' || B.on) return;
  for (let i = W.respawns.length - 1; i >= 0; i--) {
    const r = W.respawns[i]; if (W.t < r.t) continue;
    const u = spawnMon(r.id, r.g); if (u) { W.respawns.splice(i, 1); fxPuff(u.x, u.y, '#ffffff'); } else r.t = W.t + 2;
  }
  const el = W.map.def.elite, c = W.ctrl;
  if (el && c && !c.dead && W.zoneKills >= W.eliteAt && !W.units.some(u => u.kind === 'mon' && !u.dead && u.d.elite)) {
    W.zoneKills = 0; W.eliteAt = 22 + ri(0, 10);
    let p = null;
    for (let k = 0; k < 80 && !p; k++) { const a = Math.random() * 6.283, d = 6 + Math.random() * 3, x = Math.round(c.x + Math.cos(a) * d), y = Math.round(c.y + Math.sin(a) * d); if (freeTile(x, y) && W.map.reach[y * W.map.w + x]) p = { x, y }; }
    if (p) { const e = spawnMon(el, -1, p); if (e) { uiBanner('강적 출현!', e.name + ' Lv.' + e.lv); sfx('boss'); fxPuff(p.x, p.y, '#ffd23f'); } }
  }
}
function projUpdate(dt) {
  for (let i = W.proj.length - 1; i >= 0; i--) {
    const p = W.proj[i]; p.life += dt;
    const alive = !p.t.dead && !p.t.gone; if (alive) { p.lx = p.t.x; p.ly = p.t.y; }
    const tx = (alive ? p.t.fx : p.lx) + 0.5, ty = (alive ? p.t.fy : p.ly) + 0.4, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), st = p.speed * dt;
    p.ang = Math.atan2(dy, dx);
    if (p.kind !== 'arrow' && Math.random() < .6) part({ x: p.x, y: p.y, vx: (Math.random() - .5) * 1.5, vy: (Math.random() - .5) * 1.5, dur: .25, r: 1.2, col: PROJ_COL[p.kind] || '#ffffff', kind: 'glow' });
    if (d <= st || p.life > 3) {
      W.proj.splice(i, 1);
      const from = { x: p.x - Math.cos(p.ang) - .5, y: p.y - Math.sin(p.ang) - .4 };      // 넉백은 날아온 방향으로
      if (alive) hit(Object.assign(Object.create(p.src), from), p.t, p.o);
      if (p.o.onHit) p.o.onHit({ x: p.lx, y: p.ly });
    } else { p.x += dx / d * st; p.y += dy / d * st; }
  }
}
function fxUpdate(dt) {
  for (let i = W.fx.length - 1; i >= 0; i--) { const f = W.fx[i]; if (f.delay > 0) { f.delay -= dt; continue; } f.t += dt; if (f.t >= f.dur) W.fx.splice(i, 1); }
}
function textUpdate(dt) { for (let i = W.texts.length - 1; i >= 0; i--) { const f = W.texts[i]; f.t += dt; if (f.t >= f.dur) W.texts.splice(i, 1); } }

/* ---------- 메인 업데이트 ---------- */
function worldUpdate(dt) {
  W.frame++;
  feelUpdate(dt);      // 흔들림·불티·줌은 멈춘 동안에도 흐른다
  textUpdate(dt);
  const sdt = FEEL.stop > 0 ? 0 : dt * (FEEL.slowT > 0 ? 0.3 : 1);      // 히트스톱: 시뮬레이션 시간만 멈춘다
  W.t += sdt;
  if (W.potionCd > 0) W.potionCd -= dt; if (W.grace > 0 && !B.on) W.grace -= dt;
  if (sdt > 0 && W.timers.length) {
    const due = []; W.timers = W.timers.filter(t => { if (t.t <= W.t) { due.push(t); return false; } return true; });
    for (const t of due) t.fn();
  }
  const us = W.units;
  for (let i = 0; i < us.length; i++) {
    const u = us[i];
    if (u.flash > 0) u.flash -= dt;
    if (u.stag > 0) u.stag -= dt; else if (u.kx || u.ky) { const k = Math.exp(-dt * 16); u.kx *= k; u.ky *= k; if (Math.abs(u.kx) + Math.abs(u.ky) < 0.01) u.kx = u.ky = 0; }
    if (u.ghostT > 0) u.ghostT -= dt; else if (u.ghost > 0) { const tg = Math.max(0, u.hp / u.maxHp); u.ghost = Math.max(tg, u.ghost - dt * 1.6); if (u.ghost <= tg) u.ghost = 0; }
    if (u.dead) { u.deadT += dt; if (u.deadT > 0.5) u.gone = true; continue; }
    if (u.off) continue;
    u.anim += sdt; if (u.keyT > 0) u.keyT -= sdt;
    if (u.way) { wayStep(u, sdt, true); if (u === W.ctrl) { const d = !u.way || W.intent && W.intent.type === 'move'; if (d) onArrive(u); } if (W.units !== us) return; }
    const m = u.mv;
    if (m) { m.t += sdt; const k = Math.min(1, m.t / m.dur); u.fx = m.fx + (u.x - m.fx) * k; u.fy = m.fy + (u.y - m.fy) * k; if (k >= 1) { u.mv = null; u.fx = u.x; u.fy = u.y; if (B.on && (!u.route || !u.route.length)) dust(u.x, u.y, 2); if (u === W.ctrl) onArrive(u); } }
    if (!u.mv && u.route && u.route.length) { const p = u.route.shift(); if (!stepUnit(u, p.x, p.y, 0.1, u.route.length > 0)) u.route = null; else if (!u.route.length) u.route = null; }
    const a = u.act;
    if (a) { a.t += sdt; if (!a.hit && a.t >= a.hitAt) { a.hit = true; a.fn(); } if (u.act === a && a.t >= a.dur) u.act = null; }
  }
  if (B.on) battleUpdate(sdt);
  else {
    const c = W.ctrl; if (c && !c.dead) fieldCtl(c);
    if (W.mode === 'field' && !B.on) for (let i = 0; i < us.length && !B.on; i++) { const u = us[i]; if (u.kind === 'mon' && !u.dead) monField(u, sdt); }
  }
  petFollow(dt); if (W.map.fine) townChat(sdt); ambUpdate(sdt); projUpdate(sdt); fxUpdate(sdt); spawnUpdate();
  if (W.units.some(u => u.gone)) W.units = W.units.filter(u => !u.gone);
  if (W.target && (W.target.dead || W.target.gone)) setTarget(null);
}
