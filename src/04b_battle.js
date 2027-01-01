/* ================= 04b battle · 턴제 격자 전투 (아군 턴 ↔ 적 턴) =================
   필드에서 몬스터와 닿으면 그 자리 둘레가 전장이 된다. 지휘관 전원이 나와서, 아군 턴에는 유닛마다
   틱을 이동·공격·스킬에 나눠 쓰고, 턴을 넘기면 적이 같은 규칙으로 움직인다.
   연출(이동·공격 모션, 화살, 예약된 타격)이 끝날 때까지는 다음 행동으로 넘어가지 않는다. */
const B = {
  on: false, phase: '', t: 0, turn: 0, rect: null, sel: null, mode: '', sk: null, ski: -1, skT: null, skTiles: null, reach: null, hl: null, q: [], wait: 0, cur: null,
  sym: null, scn: false, undo: null, sum: null, fallen: [], focus: null, win: false, endT: 0, dirty: false, threat: null
};
function inArena(x, y) { const r = B.rect; return !B.on || !r || (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1); }
function arenaRect(cx, cy, w, h) {
  const m = W.map, x0 = clamp(cx - (w >> 1), 0, Math.max(0, m.w - w)), y0 = clamp(cy - (h >> 1), 0, Math.max(0, m.h - h));
  return { x0, y0, x1: Math.min(m.w - 1, x0 + w - 1), y1: Math.min(m.h - 1, y0 + h - 1) };
}
function moveCost(u) { return u.buffs.shock ? 999 : Math.round(u.mvc * (u.buffs.slow ? 2 : 1) * (u.buffs.snipe ? 1.5 : 1)); }      // 감전되면 걷지 못한다
function focus(u) { if (u) B.focus = { x: u.x + .5, y: u.y + .5 }; }

/* ---------- 전투 시작 ---------- */
function deployTile(cx, cy, ref, back, foe) {      // 전장 안 빈칸 가운데 (cx,cy) 가까이. 아군은 적에게서 조금 물러나, 적은 아군과 붙지 않게
  const r = B.rect, m = W.map; let best = null, bs = 1e9;
  for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
    if (!freeTile(x, y) || (m.reach && !m.reach[y * m.w + x]) || portalAt(x, y)) continue;
    const d = cheb(x, y, cx, cy), dr = ref ? cheb(x, y, ref.x, ref.y) : 9;
    let sc = d + Math.random() * .4;
    if (foe) sc += (dr <= 1 ? 6 : 0) - Math.min(dr, 4) * .3;
    else sc += back ? -Math.min(dr, 6) * .45 : (dr <= 1 ? .6 : 0) - Math.min(dr, 3) * .1;
    if (sc < bs) { bs = sc; best = { x, y }; }
  }
  return best;
}
/* 진영: 우리 편은 화면 왼쪽 아래(y 가 큰 쪽), 적은 오른쪽 위에 줄지어 선다. 앞줄 근접, 두 칸(좁은 전장은 한 칸) 뒤 원거리, 한 사람 건너 한 칸을 비우고, 붙어야 하면 사선 화면에서 몸이 겹치지 않는 쪽 옆 칸에 선다.
   ax 'y' 가 기본이고, 물이나 벽 때문에 자리가 나쁘면 'x'(우리 편 오른쪽 아래)로 돌린다. */
const isRear = u => u.kind === 'cmd' ? /^(arc|mage|priest)$/.test(u.c.cls) : u.range > 2;
function linkedTiles(r, at) {      // 전장 안에서 at 까지 걸어서 닿는 칸. 유닛은 비켜 설 것이므로 막힌 것으로 치지 않는다
  const m = W.map, w = m.w, ok = new Set(), q = [], add = (x, y) => { const i = y * w + x; if (x < r.x0 || x > r.x1 || y < r.y0 || y > r.y1 || ok.has(i) || m.solid[i]) return; ok.add(i); q.push([x, y]); };
  add(at.x, at.y); for (let k = 0; k < q.length; k++) for (let j = 0; j < 4; j++) add(q[k][0] + DX[j], q[k][1] + DY[j]); return ok;
}
function lineUp(us, r, ax, foe, ok, mid) {      // 자리를 정하기만 한다: [유닛, x, y] 목록과 줄에서 벗어난 정도. 자리가 모자라면 null
  const m = W.map, V = ax === 'y', d0 = V ? r.y0 : r.x0, d1 = V ? r.y1 : r.x1, half = (d0 + d1) / 2, g = d1 - d0 > 6 ? 2 : 1, a0 = V ? r.x0 : r.y0, a1 = V ? r.x1 : r.y1; if (mid == null) mid = Math.round((a0 + a1) / 2);
  let front = us.filter(u => !isRear(u)), rear = us.filter(isRear); if (!front.length) { front = rear; rear = []; } while (front.length > 4) rear.push(front.pop()); while (rear.length > 4 && front.length < 4) front.push(rear.pop());
  const out = [], used = []; let cost = 0;
  for (const [row, depth] of [[front, foe ? d0 + g : d1 - g], [rear, foe ? d0 : d1]]) {
    const off = row.map((_, i) => i * 2 - row.length + 1).sort((p, q) => Math.abs(p) - Math.abs(q));      // 앞에 적힌 사람(선두, 대장)이 가운데
    for (let i = 0; i < row.length; i++) {
      let best = null, bs = 1e9;
      for (const k of ok) {
        const x = k % m.w, y = (k / m.w) | 0, d = V ? y : x, a = V ? x : y; if ((foe ? d > half - 1 : d < half + 1) || portalAt(x, y) || (m.reach && !m.reach[k]) || used.includes(k) || (W.occ[k] && !W.occ[k].side)) continue; const who = W.occ[k]; if (who && (who.kind === 'npc' || who.off)) continue;
        const sc = Math.abs(a - mid - off[i]) + Math.abs(d - depth) * 1.3 + Math.max(0, ...used.map(j => { const p = j % m.w, q = (j / m.w) | 0; return cheb(p, q, x, y) > 1 ? 0 : Math.abs(p - q - x + y) < 2 ? 2 : .9; })); if (sc < bs) { bs = sc; best = k; }
      }
      if (best === null) return null; used.push(best); cost += bs; out.push([row[i], best % m.w, (best / m.w) | 0]);
    }
  }
  out.cost = cost; return out;
}
function takePlaces(L) { for (const [u] of L) freeOcc(u); for (const [u, x, y] of L) { place(u, x, y); fxPuff(x, y, u.side === 'ally' ? '#ffe9a0' : '#e6e1f0'); } }
function fieldFor(lead, sym, na, nf) {      // 두 진영이 가장 반듯하게 서는 전장과 방향을 고른다. 부딪친 자리에서 세 칸까지 옮겨 본다. 넓이는 싸우는 수만큼(6~9칸), 터가 막혀 좁으면 한 칸씩 넓힌다
  const cx = Math.round((lead.x + sym.x) / 2), cy = Math.round((lead.y + sym.y) / 2), A = Array.from({ length: na }, (_, i) => ({ kind: 'mon', range: i > 1 ? 3 : 1 })), F = Array.from({ length: nf }, (_, i) => ({ kind: 'mon', range: i > 2 ? 3 : 1 })); let best = null, bs = 1e9;
  for (let n = clamp(na + nf, 6, 9); n <= 9 && !best; n++) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const r = arenaRect(cx + dx, cy + dy, n, n), ok = linkedTiles(r, lead); if (ok.size < 24) continue;
    for (const ax of ['y', 'x']) { const a = lineUp(A, r, ax, false, ok), f = a && lineUp(F, r, ax, true, ok); if (!f) continue; const c = a.cost + f.cost + (Math.abs(dx) + Math.abs(dy)) * .35 + (ax === 'x' ? 5 : 0) - ok.size * .03; if (c < bs) { bs = c; best = { r, ax }; } }
  }
  return best;
}
function battleStart(sym, o) {
  if (B.on || !W.ctrl || W.ctrl.dead) return; o = o || {};
  const s = G.s, lead = W.ctrl, m = W.map;
  W.intent = null; setTarget(null); s.battles = (s.battles | 0) + 1;
  const alive = crew().filter(c => c.hp > 0).length, top = Math.max(...crew().map(c => c.lv));
  const duel = !!sym && !!sym.d.duel, want = !sym ? 0 : duel ? 1 : sym.d.elite ? Math.max(2, alive) : (alive === 1 ? (top < 4 ? 1 : ri(1, 2)) : clamp(alive + ri(0, alive >= 3 ? 2 : 1), 2, 6));
  const spot = o.rect || !sym ? null : fieldFor(lead, sym, alive, want), rect = o.rect || (spot ? spot.r : arenaRect(Math.round((lead.x + sym.x) / 2), Math.round((lead.y + sym.y) / 2), 9, 9));
  Object.assign(B, { on: true, phase: 'intro', t: 0, turn: 0, rect, sel: null, mode: '', sk: null, ski: -1, skT: null, skTiles: null, reach: null, hl: null, q: [], wait: 0, cur: null, sym: sym || null, scn: !!o.scn, ambush: !!o.ambush, undo: null, endKey: '', endMax: 0, endLeft: 0, fallen: [], again: 0, threat: null, dirty: false, win: false, sum: { exp: 0, gold: 0, kills: 0, items: [] } });
  B.focus = o.scn ? { x: lead.x + .5, y: lead.y - 2 } : null;
  const inR = u => u.x >= rect.x0 && u.x <= rect.x1 && u.y >= rect.y0 && u.y <= rect.y1;
  for (const u of W.units) {
    u.lasted = 0; if (u.kind !== 'mon' || u.dead) continue;
    u.off = !(o.scn || u === sym || inR(u)); u.done = false; u.started = false; u.casted = false; u.ai.state = 'idle'; u.buffs = {}; u.ai.cds = {};
    if (u.off && u.mv) { u.mv = null; u.fx = u.x; u.fy = u.y; }
  }
  if (!o.scn) {      // 닿은 몬스터가 무리를 이끌고 나온다. 머릿수는 우리 부대에 맞춘다
    const sp = m.def.spawns || [];
    const near = foes().filter(u => u !== sym).sort((a, b) => cheb(a.x, a.y, sym.x, sym.y) - cheb(b.x, b.y, sym.x, sym.y));
    near.slice(Math.max(0, want - 1)).forEach(u => {      // 자리가 없는 구경꾼은 전장 밖으로 비킨다
      let best = null, bd = 1e9;
      for (let y = rect.y0 - 3; y <= rect.y1 + 3; y++) for (let x = rect.x0 - 3; x <= rect.x1 + 3; x++) { if (inR({ x, y }) || !freeTile(x, y) || (m.reach && !m.reach[y * m.w + x])) continue; const d = cheb(x, y, u.x, u.y); if (d < bd) { bd = d; best = { x, y }; } }
      if (best) { freeOcc(u); place(u, best.x, best.y); u.ai.home = { x: best.x, y: best.y }; }
      u.off = true;
    });
    for (let k = foes().length; k < want; k++) {
      let id = sym.d.elite ? null : sym.mid;
      if (!id || chance(.35)) { const g = sp[clamp((sym.grp >= 0 ? sym.grp : sp.length - 1) + ri(-1, sym.d.elite ? 0 : 1), 0, sp.length - 1)]; if (g) id = g[0]; }
      if (!id) id = sym.mid;
      const p = deployTile(sym.x, sym.y, lead, false, true); if (!p) break;
      const u = monUnit(id, Math.max(1, Math.min(sym.lv, MON[id].lv + ri(0, 2)))); place(u, p.x, p.y); u.ai.home = { x: p.x, y: p.y }; u.gen = true; u.grp = -1; W.units.push(u);
    }
  }
  lead.buffs = {}; lead.cd = {}; lead.chg = 0; lead.tick = 0; lead.done = false; lead.route = null; if (lead.mv) { lead.mv = null; lead.fx = lead.x; lead.fy = lead.y; }
  const ref = sym || (W.scn && W.scn.boss) || null;
  s.cmd.forEach((c, i) => {      // 나머지 지휘관이 선두 곁으로 나온다
    if (i === lead.ci || c.hp <= 0 || c.bench) return;
    const back = c.cls === 'arc' || c.cls === 'mage' || c.cls === 'priest', p = deployTile(lead.x, lead.y, ref, back, false); if (!p) return;
    const u = cmdUnit(i); u.tick = 0; place(u, p.x, p.y); W.units.push(u);
  });
  const ok = linkedTiles(rect, lead), ax = spot ? spot.ax : 'y', ours = [lead, ...allies().filter(u => u !== lead)], theirs = o.scn ? [] : [sym, ...foes().filter(u => u !== sym)];
  const A = lineUp(ours, rect, ax, false, ok, o.scn ? lead.x : null), F = theirs.length ? lineUp(theirs, rect, ax, true, ok) : null;
  if (A && (F || o.scn)) { takePlaces(A); if (F) takePlaces(F); } else for (const u of ours.concat(theirs)) if (u !== lead && u !== sym) fxPuff(u.x, u.y, '#ffe9a0');      // 터가 너무 좁으면 부딪친 자리 둘레에 선 그대로
  if (ref) { ours.forEach(u => faceTo(u, ref)); theirs.forEach(u => faceTo(u, lead)); }
  setupPet(); uiBattle(true);
  uiTurnBanner(o.title || (duel ? '한판 승부!' : o.ambush ? '기습!' : '전투 개시'), o.sub || (sym.name + (duel ? '' : ' 무리') + ' · Lv.' + sym.lv), 'start');
  FEEL.punch = 1; if (sym) sfx(sym.d.elite ? 'boss' : 'engage');
  if (!s.tips.srpg) { s.tips.srpg = 1; uiLog('내 차례: 지휘관을 고르고 파란 칸으로 이동, 적을 눌러 공격합니다.', 'tip'); uiLog('행동마다 틱이 줍니다. 더 할 일이 없으면 차례가 저절로 적에게 넘어갑니다.', 'tip'); }
}

/* ---------- 차례 ---------- */
function turnStart(u) {
  u.done = false; u.moved = false; u.casted = false; u._fl = 0; const b = u.buffs;
  let tick = u.maxTick;
  if (u.d && u.d.boss && !u.enraged && u.hp < u.maxHp * 0.3) { u.enraged = true; floatText(u.x, u.y - 2.4, '격노!', 'crit', 0, { pop: 1 }); fx('ring', u.x, u.y, { dur: .5, r: 2, col: '#ff5a5a' }); sfx('boss'); }
  if (u.enraged) tick += 30;
  tick += bSum(b, 'tick'); const rg = u.c && u.hp > 0 && u.hp < u.maxHp ? skPas(u.c, 'regen') + wv(u, 'regen') : 0; if (rg) healUnit(u, u.maxHp * rg / 100); if (u.c && u.hp > 0) u.mp = Math.min(u.maxMp, u.mp + u.maxMp * wv(u, 'mreg') / 100);      // 가속·전투 명령, 생명의 근원
  if (b.stun || b.freeze) { tick = 0; u.done = true; floatText(u.x, u.y - 1.2, b.freeze ? '빙결' : '기절', 'dis', 0); }
  if (u.tickLoss) { tick = Math.max(0, tick - u.tickLoss); u.tickLoss = 0; }
  u.tick = u.t0 = tick;
  let i = 0; for (const k in b) if (ST[k].dot) {      // 화상·출혈·중독
    const d = Math.max(1, u.dot[k] | 0); u.hp -= d; floatText(u.x + (i++ - .5) * .5, u.y - .8, ST[k].n + ' ' + d, 'dmg', 0, { pop: 1 }); fx('burst', u.x, u.y, { dur: .3, col: ST[k].col });
  }
  if (u.hp <= 0) { kill(u); if (u.dead) u.done = true; }
}
function turnEnd(u) {
  const b = u.buffs, sn = b.snipe; for (const k in b) if (--b[k] <= 0) delete b[k];
  if (sn && !b.snipe) applyCmdStats(u);
  if (u.cd) for (const k in u.cd) if (--u.cd[k] <= 0) delete u.cd[k];
  if (u.ai) for (const k in u.ai.cds) if (--u.ai.cds[k] <= 0) delete u.ai.cds[k];
}
function wakePack(m) { for (const o of W.units) if (o.kind === 'mon' && !o.dead && o.sleep && (o === m || (m.pack != null && o.pack === m.pack))) { o.sleep = false; fx('alert', o.x, o.y, { dur: .5, u: o }); } }
function beginPhase(side) {
  B.phase = side; B.cur = null; B.q.length = 0; B.undo = null; B.mode = ''; B.sk = null; B.threat = null;
  if (side === 'player') {
    B.turn++;
    for (const u of allies()) turnStart(u);
    petTurn('start');
    uiTurnBanner('아군 턴', B.turn + '턴', 'ally'); sfx('turnA');
    B.sel = null; if (!W.auto) bSelectNext();
  } else {
    bSelect(null);
    uiTurnBanner('적 턴', '', 'enemy'); sfx('turnE');
    for (const m of foes()) { m.started = false; m.done = false; }
    // 잠든 무리: 아군이 다가오면 깨어난다. 보스 무리는 앞의 두 무리가 쓰러져도 깬다
    const as = allies(), sl = foes().filter(m => m.sleep);
    for (const m of sl) if (m.sleep && as.some(a => cheb(a.x, a.y, m.x, m.y) <= 5)) wakePack(m);
    if (sl.length && sl.every(m => m.pack === 2) && !foes().some(m => m.pack !== 2)) sl.forEach(wakePack);
    // 지난 턴에 예고한 스킬이 먼저 터진다
    for (const c of W.casts.slice()) B.q.push(() => {
      if (!W.casts.includes(c)) return;
      const m = c.m; endCast(c);
      if (m.dead) return;
      if ((m.buffs.stun || m.buffs.freeze) && !m.d.boss) { floatText(m.x, m.y - 1.2, '차단!', 'adv', 0); return; }
      focus(m); resolveCast(m, c); B.wait = 0.3;
    });
  }
  hudDirty();
}
function endPlayerPhase() {
  if (B.phase !== 'player') return;
  bSelect(null); B.phase = 'pend';
  for (const u of allies()) turnEnd(u);
  petTurn('end');
  B.q.push(() => beginPhase('enemy')); B.wait = 0.15;
}
function endEnemyPhase() { for (const m of foes()) turnEnd(m); beginPhase('player'); }
function battleBusy() {
  if (FEEL.stop > 0 || W.proj.length || W.timers.length) return true;
  for (const u of W.units) if (!u.dead && !u.off && (u.mv || u.act || (u.route && u.route.length))) return true;
  return false;
}
/* 싸움의 고비: 대본에 mid_<시나리오> 가 있고 아직 안 봤으면, 보스의 체력이 절반 아래로 내려가거나 우리 편이 모두 쓰러진 순간 한 번 튼다.
   그 전에는 보스가 쓰러지지 않고(kill), 장면이 끝나면 모두 일어나 절반부터 이어서 싸운다. */
function midScene() { const sn = W.scn, st = B.scn && sn && !sn.done && STORY.find(x => x.id === 'mid_' + sn.id); return st && !G.s.story[st.id] ? st : null; }
function midPlay(st) {
  const boss = W.scn.boss; bSelect(null); B.phase = 'mid'; B.q.length = 0; for (const c of W.casts.slice()) endCast(c);
  focus(boss); fx('ring', boss.x, boss.y, { dur: 1.1, r: 9, col: '#8a5aff' }); shake(6); sfx('boss');
  for (const a of allies()) { const n = Math.round(a.hp) - 1; if (n > 0) floatText(a.x, a.y - .8, '-' + n, 'hurt', 0, { pop: 1 }); a.hp = 1; }
  hudDirty(); addTimer(1.2, () => { closeLive(); storyPlay(st, midRise); });
}
function midRise() {
  const boss = W.scn.boss; raiseFallen(1); boss.hp = Math.max(boss.hp, Math.round(boss.maxHp * .5));
  for (const a of allies()) { for (const k in a.buffs) if (!ST[k].good) delete a.buffs[k]; a.mp = a.maxMp; healUnit(a, a.maxHp); }
  const u = allies().find(a => a.ci === 0) || allies()[0]; W.ctrl = u; G.s.active = u.ci; setupPet(); u.buffs.awake = 5; vxSelf(u, [u], SK_AWAKE);
  beginPhase('player'); uiTurnBanner('한 번 더!', '모두가 다시 일어났다', 'start'); bgmPlay('rise');
}
function checkEnd() {
  const fo = foes().length, al = allies().length, st = midScene(); if (st && (!al || W.scn.boss.hp < W.scn.boss.maxHp * .5)) { midPlay(st); return true; }
  if (!fo || (B.scn && W.scn && W.scn.done)) { B.phase = 'end'; B.win = true; B.endT = WIN_T; for (const u of allies()) u.buffs = {}; bSelect(null); sfx('win'); return true; }      // 기절이나 빙결을 달고 기뻐하지 않게 걸린 것을 모두 푼다
  if (!al) { B.phase = 'end'; B.win = false; B.endT = 0.8; bSelect(null); return true; }
  return false;
}
function battleUpdate(dt) {
  B.t += dt;
  if (B.phase === 'intro') { const bs = B.scn && W.scn && W.scn.boss; if (bs) focus(B.t < 1.7 ? bs : W.ctrl); if (B.t > (bs ? 2.4 : .85) && !battleBusy()) { if (B.ambush) { for (const u of allies()) u.tick = 0; beginPhase('enemy'); } else beginPhase('player'); } return; }      // 기습당하면 적이 먼저 움직인다. 보스전은 보스부터 비추고 우리 편으로 온다
  if (B.phase === 'done' || B.phase === 'mid') return;      // mid: 고비 장면이 끝나면 midRise 가 이어 간다
  if (B.phase === 'end') { if (B.win) winBeat(dt); B.endT -= dt; if (B.endT <= 0 && !battleBusy()) { B.phase = 'done'; battleEnd(B.win); } return; }
  if (battleBusy()) return;
  if (checkEnd()) return;
  if (B.wait > 0) { B.wait -= dt; return; }
  if (B.q.length) { B.q.shift()(); return; }
  if (B.phase === 'enemy') enemyStep();
  else if (B.phase === 'player') { if (W.auto) allyAutoStep(); else playerSettle(dt); }
}
function battleEnd(win, fled) {
  const s = G.s, sum = B.sum; s.turnSum = (s.turnSum | 0) + B.turn;
  for (const c of W.casts.slice()) endCast(c);
  W.danger.fill(0); W.units.forEach(syncCmd); for (const f of B.fallen) if (f.up) fillCmd(s.cmd[f.ci]); B.fallen = [];      // 쓰러진 동안 레벨이 오른 지휘관은 가득 찬 채 일어난다
  if (B.scn && win) { scnReward(); return; }      // 마지막 자세 위에 결과 창이 뜨고, 창을 닫으면 leaveScenario 가 전투를 걷는다
  if (B.scn) { B.on = false; uiBattle(false); scnEnd(false); return; }
  if (!win && !fled) { B.on = false; uiBattle(false); defeat(); return; }
  const lead = (W.ctrl && !W.ctrl.dead) ? W.ctrl : allies()[0];
  for (const u of W.units) {
    if (u.kind === 'cmd' && u !== lead && !u.dead) { freeOcc(u); u.gone = true; fxPuff(u.x, u.y, '#ffe9a0'); }
    else if (u.kind === 'mon' && !u.dead) {
      if (u.gen) { freeOcc(u); u.gone = true; fxPuff(u.x, u.y); }
      u.off = false; u.sleep = false; u.done = false; u.buffs = {}; u.route = null; u.ai.state = 'idle'; u.ai.wt = 2.5 + Math.random() * 2; u.ai.cast = null;
    }
  }
  s.cmd.forEach(c => { if (c.hp <= 0) c.hp = 1; });      // 쓰러졌던 지휘관은 숨만 붙여 일으킨다
  W.ctrl = lead; s.active = lead.ci; lead.buffs = {}; lead.cd = {}; lead.tick = lead.maxTick; lead.done = false; lead.route = null;
  B.on = false; B.sel = null; W.grace = fled ? 4 : 2.5; setupPet(); uiBattle(false);
  if (win && B.sym && B.sym.d.duel) s.flags.duel = 1; if (win) { uiVictory(sum); sfx('coin'); } else uiLog('전투에서 물러났습니다.', 'tip');
  G.dirty = true; saveGame(false, true);
}
function bFlee() {
  if (!B.on || B.phase !== 'player' || battleBusy()) return;
  if (B.scn) { uiConfirm('전투 포기', '시나리오를 포기하고 마을로 돌아갑니다.', '포기', () => { if (B.on) { B.phase = 'done'; battleEnd(false); } }); return; }
  B.phase = 'done'; sfx('swap'); battleEnd(false, true);
}

/* ---------- 내 차례: 고르기·이동·공격·스킬 ---------- */
function bCancel() { B.mode = ''; B.sk = null; B.ski = -1; B.skT = null; B.skTiles = null; hudDirty(); }
function bSelect(u) { B.sel = u || null; B.mode = ''; B.sk = null; B.ski = -1; B.skT = null; B.skTiles = null; B.threat = null; bRefresh(); if (u) focus(u); }
function bSelectNext() { const as = allies(), i = B.sel ? as.indexOf(B.sel) : -1; for (let k = 1; k <= as.length; k++) { const u = as[(i + k + as.length) % as.length]; if (u && !u.done) { bSelect(u); return true; } } bSelect(null); return false; }
function bRefresh() {      // 고른 지휘관이 갈 수 있는 칸과 칠 수 있는 적
  const u = B.sel; B.reach = null; B.hl = null; B.dirty = false;
  if (u && !u.dead && B.phase === 'player' && u.side === 'ally' && !u.done) {
    const mc = moveCost(u); B.reach = bfs(u, Math.floor(u.tick / mc), B.rect, 'ally');
    const hl = { now: [], move: [] };
    if (u.tick >= atkCost(u)) {
      const R2 = bfs(u, Math.floor((u.tick - atkCost(u)) / mc), B.rect, 'ally');
      for (const e of foes()) {
        if (cheb(u.x, u.y, e.x, e.y) <= u.range) hl.now.push(e);
        else if (R2.list.some(i => cheb(i % R2.w, (i / R2.w) | 0, e.x, e.y) <= u.range)) hl.move.push(e);
      }
    }
    B.hl = hl;
  }
  hudDirty();
}
function rangeTiles(cx, cy, r) { const out = []; for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (inMap(x, y) && inArena(x, y) && !W.map.solid[y * W.map.w + x]) out.push({ x, y }); return out; }
function skillTargets(u, sk) {
  return foes().filter(e => {
    const d = cheb(u.x, u.y, e.x, e.y); if (d > sk.range || d < 1) return false;
    if (sk.line && !(aligned(u, e) && lineTiles(u, e, sk.line).some(p => p.x === e.x && p.y === e.y))) return false;      // 일직선이고, 사이에 벽이 없어야 한다
    if (sk.rush && d > 1) { let ok = false; for (let dy = -1; dy <= 1 && !ok; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && freeTile(e.x + dx, e.y + dy) && inArena(e.x + dx, e.y + dy)) { ok = true; break; } return ok; }
    return true;
  });
}
function inShape(sk, dx, dy) { dx = Math.abs(dx); dy = Math.abs(dy); return sk.shape === 'dia' ? dx + dy <= (sk.area || sk.range) : (sk.shape !== 'x' || dx === dy || Math.max(dx, dy) <= 1); }
function skillArea(u, sk, t) {      // 이 스킬이 덮는 칸 (실제 타격·미리보기·자동 전투 판단이 함께 쓴다)
  if (sk.tgt === 'around') return rangeTiles(u.x, u.y, sk.range).filter(p => (p.x !== u.x || p.y !== u.y) && inShape(sk, p.x - u.x, p.y - u.y));
  if (sk.tgt === 'self') return sk.range ? rangeTiles(u.x, u.y, sk.range) : [{ x: u.x, y: u.y }];
  if (sk.tgt === 'tile') return rangeTiles(u.x, u.y, sk.range).filter(p => freeTile(p.x, p.y) && (!W.map.reach || W.map.reach[p.y * W.map.w + p.x]));
  if (!t) return [];
  if (sk.line) return lineTiles(u, t, sk.line);
  if (sk.area) return rangeTiles(t.x, t.y, sk.area).filter(p => inShape(sk, p.x - t.x, p.y - t.y));
  return [{ x: t.x, y: t.y }];
}
function bMove(u, x, y, R) {
  const path = bfsPath(R, x, y); if (!path.length) return;
  B.undo = { u, x: u.x, y: u.y, tick: u.tick, face: u.face };
  u.tick -= path.length * moveCost(u); u.route = path; B.reach = null; B.hl = null; B.dirty = true; B.threat = null; hudDirty();
}
function bAttack(u, t) { B.undo = null; basicAttack(u, t); B.reach = null; B.hl = null; B.dirty = true; hudDirty(); }
function bCast(u, sk, t) {
  if (!canCast(u, sk)) return;
  B.undo = null; castSkill(u, sk, t); bCancel(); B.reach = null; B.hl = null; B.dirty = true;
}
function bAttackFlow(u, t) {      // 적을 누르면: 닿으면 바로 치고, 안 닿으면 칠 수 있는 자리까지 걸어가서 친다
  if (u.tick < atkCost(u)) { uiDeny('틱이 모자랍니다 (공격은 ' + atkCost(u) + ')'); return; }
  if (cheb(u.x, u.y, t.x, t.y) <= u.range) { bAttack(u, t); return; }
  const mc = moveCost(u), R = bfs(u, Math.floor((u.tick - atkCost(u)) / mc), B.rect, 'ally');
  let best = -1, bs = 1e9;
  for (const i of R.list) { const x = i % R.w, y = (i / R.w) | 0, d = cheb(x, y, t.x, t.y); if (d > u.range || !R.d[i]) continue; const sc = R.d[i] * 10 - (u.range > 1 ? d * 3 : 0) + (W.danger[i] ? 40 : 0); if (sc < bs) { bs = sc; best = i; } }
  if (best < 0) { uiDeny('닿지 않습니다'); B.threat = threatOf(t); return; }
  bMove(u, best % R.w, (best / R.w) | 0, R); sfx('step');
  B.q.push(() => { if (!u.dead && !t.dead && cheb(u.x, u.y, t.x, t.y) <= u.range && u.tick >= atkCost(u)) bAttack(u, t); });
}
function threatOf(m) {      // 그 적이 다음 차례에 닿을 수 있는 칸(붉게 보여 준다)
  const mc = moveCost(m), R = bfs(m, Math.floor(Math.max(0, m.maxTick - m.ac) / mc), B.rect, 'enemy'), seen = {}, out = [];
  for (const i of R.list) { const x = i % R.w, y = (i / R.w) | 0; for (const p of rangeTiles(x, y, m.range)) { const k = p.y * R.w + p.x; if (!seen[k]) { seen[k] = 1; out.push(p); } } }
  return { m, tiles: out };
}
function battleTapUnit(t) {
  if (t.kind === 'mon' && !t.off) setTarget(t);
  if (B.phase !== 'player' || W.auto || battleBusy() || B.q.length) return;
  const u = B.sel;
  if (t.kind === 'cmd') {
    if (B.mode === 'skill' && /self|around/.test(B.sk.tgt) && t === u) { bCast(u, B.sk, null); return; }
    if (t !== u) { bSelect(t); sfx('ui'); } else if (B.mode) bCancel();
    return;
  }
  if (t.kind !== 'mon' || t.off) return;
  if (!u || u.done || u.dead) { B.threat = threatOf(t); return; }
  if (B.mode === 'skill') {
    if (B.sk.tgt !== 'enemy') { bCancel(); return; }
    if (!B.skT.includes(t)) { uiDeny(B.sk.line && !aligned(u, t) ? '일직선에 놓인 적만 노릴 수 있습니다' : '사거리 밖입니다'); return; }
    bCast(u, B.sk, t); return;
  }
  bAttackFlow(u, t);
}
function battleTapTile(x, y) {
  if (B.phase !== 'player' || W.auto || battleBusy() || B.q.length) return;
  const u = B.sel;
  if (B.mode === 'skill') {
    if (B.sk.tgt !== 'enemy' && B.skTiles && B.skTiles.some(p => p.x === x && p.y === y)) bCast(u, B.sk, B.sk.tgt === 'tile' ? { x, y } : null); else bCancel();
    return;
  }
  B.threat = null;
  if (!u || u.done || !B.reach || !inMap(x, y)) return;
  const R = B.reach, i = y * R.w + x;
  if (R.d[i] > 0 && !unitAt(x, y)) { bMove(u, x, y, R); sfx('step'); }
}
function bSkill(i) {
  if (!B.on || B.phase !== 'player' || W.auto || battleBusy() || B.q.length) return;
  const u = B.sel;
  if (!u || u.dead || u.done) { uiDeny('먼저 지휘관을 고르세요'); return; }
  const sk = skillAt(u, i);
  if (!sk) { const nx = skSlots(u.c)[i]; uiDeny(nx ? '레벨 ' + TIER_LV[nx.tier - 1] + '에 배웁니다' : '빈 칸입니다. 메뉴의 스킬 트리에서 넣을 수 있습니다'); return; }
  if (B.mode === 'skill' && B.sk === sk) { if (/self|around/.test(sk.tgt)) bCast(u, sk, null); else bCancel(); return; }
  if (u.cd[sk.id]) { uiDeny(u.cd[sk.id] + '턴 뒤에 다시 쓸 수 있습니다'); return; }
  if (u.mp < skMp(u, sk)) { uiDeny('마력이 모자랍니다'); return; }
  if (u.tick < skCost(u, sk)) { uiDeny('틱이 모자랍니다 (' + sk.name + ' ' + skCost(u, sk) + ')'); return; }
  B.mode = 'skill'; B.sk = sk; B.ski = i; B.threat = null;
  if (sk.tgt === 'enemy') { B.skT = skillTargets(u, sk); B.skTiles = rangeTiles(u.x, u.y, sk.range); if (!B.skT.length) { uiDeny(sk.line ? '일직선 사거리 안에 적이 없습니다' : '사거리 안에 적이 없습니다'); bCancel(); return; } }
  else { B.skT = []; B.skTiles = skillArea(u, sk, null); }
  sfx('ui'); hudDirty();
}
function bBasic() {      // 평타 단추: 스킬 고르기를 거두고, 닿는 적이 있으면 바로 친다
  if (!B.on || B.phase !== 'player' || W.auto || battleBusy() || B.q.length) return;
  const u = B.sel; if (!u || u.dead || u.done) { uiDeny('먼저 지휘관을 고르세요'); return; }
  const was = B.mode; bCancel(); if (B.dirty || !B.hl) bRefresh(); if (was === 'skill') { sfx('ui'); return; }
  if (u.tick < atkCost(u)) { uiDeny('틱이 모자랍니다 (공격은 ' + atkCost(u) + ')'); return; }
  const hl = B.hl || { now: [], move: [] }, L = hl.now.length ? hl.now : hl.move, t = W.target && L.includes(W.target) ? W.target : L.slice().sort((a, b) => a.hp - b.hp)[0];
  if (t) { setTarget(t); bAttackFlow(u, t); } else uiDeny('칠 수 있는 적이 없습니다');
}
function bWait() { if (!B.on || B.phase !== 'player' || W.auto || battleBusy() || B.q.length) return; const u = B.sel; if (u && !u.done) { u.done = true; B.undo = null; sfx('ui'); } bSelectNext(); }
function bEndTurn() { if (!B.on || B.phase !== 'player' || W.auto || battleBusy() || B.q.length) return; sfx('ui'); endPlayerPhase(); }
function bUndo() {
  const d = B.undo; if (!B.on || B.phase !== 'player' || !d || battleBusy() || B.q.length || d.u.dead) return;
  const u = d.u; freeOcc(u); place(u, d.x, d.y); u.tick = d.tick; u.face = d.face; u.done = false; B.undo = null; fxPuff(d.x, d.y, '#cfe8ff'); sfx('swap'); bSelect(u);
}
function bMoveKey(dx, dy) {      // 방향키: 고른 지휘관을 한 칸
  if (!B.on || B.phase !== 'player' || W.auto || battleBusy() || B.q.length) return;
  const u = B.sel; if (!u || u.done || !B.reach) return;
  const x = u.x + dx, y = u.y + dy, o = unitAt(x, y);
  if (o && o.kind === 'mon' && !o.off) { battleTapUnit(o); return; }
  if (inMap(x, y) && B.reach.d[y * B.reach.w + x] === 1 && !o) { const keep = B.undo && B.undo.u === u ? B.undo : null; bMove(u, x, y, B.reach); if (keep) B.undo = keep; sfx('step'); }
}
function canHit(u) {      // 남은 틱으로 걸어가서라도 칠 수 있는 적이 있나
  const mc = moveCost(u), es = foes(), ways = [{ cost: atkCost(u), range: u.range }];
  for (const sk of skLoad(u.c)) if (sk.mult && canCast(u, sk)) ways.push({ cost: skCost(u, sk), range: sk.range });
  return ways.some(k => { if (u.tick < k.cost) return false; const R = bfs(u, Math.floor((u.tick - k.cost) / mc), B.rect, 'ally'); return es.some(e => cheb(u.x, u.y, e.x, e.y) <= k.range || R.list.some(i => cheb(i % R.w, (i / R.w) | 0, e.x, e.y) <= k.range)); });
}
function autoEndTime(as) {      // 0 = 아직 할 일이 남았다. 되돌리거나 버프를 쓸 여지가 있으면 길게 기다린다
  if (!as.every(u => u.done || (u.tick < u.t0 && !canHit(u)))) return 0;
  const rest = as.filter(u => !u.done);
  if (B.undo || rest.some(u => u.tick >= atkCost(u) || skLoad(u.c).some(sk => !sk.mult && canCast(u, sk)))) return 4;
  return rest.length ? 1.5 : 0.01;
}
function playerSettle(dt) {      // 연출이 끝나고 손이 빈 순간마다: 다 쓴 지휘관을 정리하고, 모두 할 일이 끝났으면 잠깐 뒤 턴을 넘긴다
  const as = allies();
  for (const u of as) if (!u.done && u.tick < Math.min(moveCost(u), ITEM_TICK)) u.done = true;
  const key = B.turn + '|' + foes().length + '|' + as.map(u => u.x + ',' + u.y + ',' + u.tick + ',' + u.mp + ',' + u.done).join('|');
  if (key !== B.endKey) { B.endKey = key; B.endMax = B.endLeft = autoEndTime(as); hudDirty(); }
  if (B.endMax && !B.mode && !IN.down) {
    const n = Math.ceil(B.endLeft); B.endLeft -= dt; if (Math.ceil(B.endLeft) !== n) hudDirty();
    if (B.endLeft <= 0) { endPlayerPhase(); return; }
  }
  if (as.some(u => !u.done) && (!B.sel || B.sel.dead || B.sel.done)) bSelectNext(); else if (B.dirty) bRefresh();
}

/* ---------- 적 AI ---------- */
function monAttack(m, t) {
  m.tick -= m.ac; faceTo(m, t);
  const ranged = m.range > 2;
  m.act = {
    t: 0, dur: 0.44, hitAt: 0.22, hit: false, tx: t.x, ty: t.y, lunge: !ranged, fn: () => {
      if (ranged) shoot(m, t, { kind: m.d.proj || 'arrow', mult: 1, type: m.dtype });
      else { fxSlash(t.x, t.y, m.face, false, '#ffb0b0'); hit(m, t, { mult: 1, type: m.dtype }); }
    }
  };
  sfx(ranged ? 'shoot' : 'slash');
}
function enemyStep() {
  let m = B.cur;
  if (!m || m.dead || m.done) {
    const as = allies(); m = null; let bd = 1e9;
    for (const e of foes()) { if (e.started || e.sleep) continue; let d = 1e9; for (const a of as) d = Math.min(d, cheb(a.x, a.y, e.x, e.y)); if (d < bd) { bd = d; m = e; } }
    if (!m) { endEnemyPhase(); return; }
    B.cur = m; m.started = true; turnStart(m);
    if (m.done) { B.wait = 0.25; return; }
    focus(m);
  }
  if (!enemyAct(m)) { m.done = true; B.wait = 0.08; }
}
function approachStep(u, targets, pass) {      // 닿는 적이 없을 때: 가장 가까운 상대 쪽으로 틱이 닿는 데까지
  const mc = moveCost(u), full = bfs(u, 99, B.rect, pass); let gi = -1, gd = 1e9;
  for (const i of full.list) { const x = i % full.w, y = (i / full.w) | 0; let dd = 1e9; for (const a of targets) dd = Math.min(dd, cheb(x, y, a.x, a.y)); const sc = Math.max(0, dd - u.range) * 100 + full.d[i]; if (sc < gd) { gd = sc; gi = i; } }
  if (gi < 0 || !full.d[gi]) return false;
  const path = bfsPath(full, gi % full.w, (gi / full.w) | 0); let k = Math.min(path.length, Math.floor(u.tick / mc));
  while (k > 0 && unitAt(path[k - 1].x, path[k - 1].y)) k--;
  if (!k) return false;
  u.tick -= k * mc; u.route = path.slice(0, k); u.moved = true; return true;
}
function enemyAct(m) {
  const mad = m.buffs.confuse, as = mad ? foes().filter(e => e !== m) : allies(); if (!as.length || m.ai.cast) return false;      // 혼란에 빠지면 제 편을 친다
  const ai = m.ai, d = m.d;
  let near = null, nd = 1e9; for (const a of as) { const dd = cheb(m.x, m.y, a.x, a.y); if (dd < nd) { nd = dd; near = a; } }
  if (d.skills && !mad && !m.casted && m.tick >= 40) {
    for (let i = 0; i < d.skills.length; i++) {
      const sk = d.skills[i];
      if (sk.once ? ai.used[sk.once] : ai.cds[i]) continue;
      if (!skReady(m, sk, near, nd)) continue;
      if (startCast(m, sk, i, near)) { m.casted = true; if (sk.k === 'summon' || sk.k === 'heal') m.tick -= 40; else m.tick = 0; return true; }
    }
  }
  const ac = m.ac, mc = moveCost(m);
  const pickT = (x, y) => { let best = null, bs = 1e9; for (const a of as) { const dd = cheb(x, y, a.x, a.y); if (a.dead || dd > m.range) continue; const sc = a.hp / a.maxHp * 4 + dd * .1 - (affinity(m, a, m.dtype) > 1 ? 1.2 : 0) + (a.buffs.guard ? 1.5 : 0); if (sc < bs) { bs = sc; best = a; } } return best; };
  if (m.tick >= ac) { const t = pickT(m.x, m.y); if (t) { monAttack(m, t); return true; } }
  if (m.moved || m.tick < mc) return false;
  if (m.tick >= ac + mc) {      // 움직여서 칠 수 있는 자리를 찾는다
    const R = bfs(m, Math.floor((m.tick - ac) / mc), B.rect, 'enemy'); let best = -1, bs = 1e9;
    for (const i of R.list) {
      if (!R.d[i]) continue; const x = i % R.w, y = (i / R.w) | 0; let ok = false, far = 0;
      for (const a of as) { const dd = cheb(x, y, a.x, a.y); if (dd <= m.range) { ok = true; far = Math.max(far, dd); } }
      if (!ok) continue; const sc = R.d[i] - (m.range > 1 ? far * 1.5 : 0) + Math.random() * .3; if (sc < bs) { bs = sc; best = i; }
    }
    if (best >= 0) { const path = bfsPath(R, best % R.w, (best / R.w) | 0); m.tick -= path.length * mc; m.route = path; m.moved = true; return true; }
  }
  return approachStep(m, as, 'enemy');
}

/* ---------- 아군 자동 전투 ---------- */
function buffNow(u, sk, es, as) {      // 피해를 주지 않는 스킬을 지금 쓸 만한가
  const near = r => as.filter(a => cheb(a.x, a.y, u.x, u.y) <= r), hard = es.length >= 3 || es.some(e => e.d.elite || e.d.boss), rich = u.mp > u.maxMp * .4 && u.tick >= 70;
  switch (sk.id) {
    case 'heal': return near(5).some(a => a.hp < a.maxHp * .55);
    case 'h_angel': return near(5).filter(a => a.hp < a.maxHp * .65).length >= 2; case 'h_sacrifice': return false;
    case 'p_boil': return u.hp < u.maxHp * .5; case 'i_blood': return hard && u.hp > u.maxHp * .7 && !u.buffs.blood; case 'h_pray': return hard && rich && as.length >= 2 && !['hpower', 'stone', 'resist', 'surge'].some(k => u.buffs[k]);
    case 'i_stone': case 'm_iarmor': case 'm_farmor': case 'i_resist': return !u.buffs[sk.buff] && u.hp < u.maxHp * .65 && es.some(e => cheb(e.x, e.y, u.x, u.y) <= 2);
    case 'sanctuary': return B.fallen.length > 0 || as.filter(a => a.hp < a.maxHp * .5).length >= 2;
    case 'cure': return near(5).some(a => a.buffs.stun || a.buffs.freeze) || near(5).filter(a => a.hp < a.maxHp * .7).length >= 2;
    case 'quick': return near(2).length >= 2 && es.length >= 2;
    case 'bless': case 'mguard': return !u.buffs[sk.buff] && hard && as.length >= 2;
    case 'guard': case 'spirit': case 'calm': case 'counter': return !u.buffs[sk.buff] && u.hp < u.maxHp * .6 && es.some(e => cheb(e.x, e.y, u.x, u.y) <= 2);
    case 'lcharge': return hard && rich && u.chg < CHG_MAX;
    case 'teleport': case 'c_blink': return false;
  }
  return !u.buffs[sk.buff] && hard && rich;
}
const AUTO_PCT = [10, 20, 30, 40, 50], autoPct = c => AUTO_PCT.includes(c.ar) ? c.ar : (CLASSES[c.cls].dtype === 'phys' ? 20 : 50);      // 자동 전투에서 스킬을 섞는 비율. 무기를 드는 직업은 평타가 기본이라 낮게 시작한다
function bestCast(u, es, any) {      // any: 비율에 따라 스킬을 쓸 차례. 평타보다 조금 못해도 쓴다
  let best = null, be = CLASSES[u.c.cls].bm / atkCost(u) * (any ? .55 : 1.15); const as = allies();
  for (const sk of skLoad(u.c)) {
    if (!canCast(u, sk)) continue;
    if (!sk.mult) { if (buffNow(u, sk, es, as)) return { sk, t: null }; continue; }
    if (sk.pay && u.hp < u.maxHp * .5) continue;
    const w = sk.mult * skHits(sk) + (sk.st ? .2 : 0) + (sk.drain ? .4 : 0), c = skCost(u, sk);
    for (const t of sk.tgt === 'around' ? [null] : skillTargets(u, sk)) {
      const n = Math.min(sk.pickN || 99, skillArea(u, sk, t).map(foeAt).filter(Boolean).length) * (sk.jump ? Math.min(2, 1 + (es.length - 1) * .4) : 1); if (!n || (n === 1 && !t && es.length > 1)) continue;
      if (n === 1 && t && w >= 2.5 && t.hp < u.atk * 1.2 && !t.d.elite && !t.d.boss) continue;      // 약한 적에게 큰 기술을 낭비하지 않는다
      const e = n * w / c * (t && affinity(u, t, u.dtype) > 1 ? 1.15 : 1); if (e > be) { be = e; best = { sk, t }; }
    }
  }
  return best;
}
function allyAct(u) {
  const es = foes(); if (!es.length) return false;
  const mc = moveCost(u), w = W.map.w;
  if (W.danger[u.y * w + u.x] && !u.moved && u.tick >= mc) {      // 붉은 칸 위라면 먼저 벗어난다
    const R = bfs(u, Math.floor(u.tick / mc), B.rect, 'ally'); let best = -1, bd = 1e9;
    for (const i of R.list) if (R.d[i] && !W.danger[i] && R.d[i] < bd) { bd = R.d[i]; best = i; }
    if (best >= 0) { const path = bfsPath(R, best % w, (best / w) | 0); u.tick -= path.length * mc; u.route = path; u.moved = true; return true; }
  }
  // 회복은 비율과 상관없이 급하면 쓴다. 나머지는 정해 둔 비율만큼만: 평타 한 번마다 몫이 쌓이고, 100 이 되면 스킬 차례다
  const mend = skLoad(u.c).find(sk => sk.hp && canCast(u, sk) && buffNow(u, sk, es, allies())); if (mend) { castSkill(u, mend, null); return true; }
  if (u.due == null) u.due = 50 + ri(0, 40);
  if (u.due >= 100) { const cast = bestCast(u, es, true); if (cast) { u.due -= 100; castSkill(u, cast.sk, cast.t); return true; } }
  const pickT = (x, y) => { let best = null, bs = 1e9; for (const e of es) { const dd = cheb(x, y, e.x, e.y); if (e.dead || dd > u.range) continue; const sc = e.hp / e.maxHp * 3 - (affinity(u, e, u.dtype) > 1 ? 1.5 : 0) + (affinity(u, e, u.dtype) < 1 ? 1 : 0) + dd * .05; if (sc < bs) { bs = sc; best = e; } } return best; };
  if (u.tick >= atkCost(u)) { const t = pickT(u.x, u.y); if (t) { u.due = Math.min(200, u.due + 100 * autoPct(u.c) / (100 - autoPct(u.c))); basicAttack(u, t); return true; } }
  if (u.moved || u.tick < mc) return false;
  if (u.c.cls === 'priest' && u.tick < atkCost(u) + mc) return false;
  if (u.tick >= atkCost(u) + mc) {
    const R = bfs(u, Math.floor((u.tick - atkCost(u)) / mc), B.rect, 'ally'); let best = -1, bs = 1e9;
    for (const i of R.list) {
      if (!R.d[i]) continue; const x = i % R.w, y = (i / R.w) | 0; let ok = false, far = 0, adj = 0;
      for (const e of es) { const dd = cheb(x, y, e.x, e.y); if (dd <= u.range) { ok = true; far = Math.max(far, dd); } if (dd <= 1) adj++; }
      if (!ok) continue; const sc = R.d[i] - (u.range > 1 ? far * 2 - adj * 2 : 0) + (W.danger[i] ? 30 : 0); if (sc < bs) { bs = sc; best = i; }
    }
    if (best >= 0) { const path = bfsPath(R, best % R.w, (best / R.w) | 0); u.tick -= path.length * mc; u.route = path; u.moved = true; return true; }
  }
  return approachStep(u, es, 'ally');
}
function allyAutoStep() {
  let u = B.cur;
  if (!u || u.dead || u.done || u.side !== 'ally') {
    u = allies().find(a => !a.done) || null; B.cur = u;
    if (!u) { endPlayerPhase(); return; }
    u.moved = false; B.sel = u; B.reach = null; B.hl = null; focus(u); hudDirty();
  }
  if (!allyAct(u)) { u.done = true; B.wait = 0.04; }
}
