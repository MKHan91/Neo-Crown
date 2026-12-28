/* ================= 05 render · 화면 해상도 그대로, 부드럽게 그린다 =================
   좌표 단위는 "아트 px"(타일 = 16). 캔버스에 배율 변환을 걸어 두고 소수 좌표 그대로 그린다.
   타격감(흔들림·넉백·플래시·줌)은 FEEL 과 유닛에 적힌 값을 읽어 여기서만 화면에 옮긴다 — 판정 좌표는 건드리지 않는다. */
const R = { cv: null, ctx: null, S: 4, S0: 4, Z: 1, dpr: 1, ox: 0, oy: 0, w: 360, h: 640, rows: [], cap: 2, q: 0, qn: 0, qt: 0, bad: 0, iso: false, fade: 0, veil: '', lightS: null, time: 0, dt: 0.016, sx: 0, sy: 0, rot: 0 };
const SFONT = '"Jua","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
function resize() {
  const cv = R.cv; if (!cv) return;
  const w = cv.clientWidth || window.innerWidth || 360, h = cv.clientHeight || window.innerHeight || 640;
  const dpr = Math.min(window.devicePixelRatio || 1, R.cap);
  R.dpr = dpr; R.w = w; R.h = h; cv.width = Math.max(2, Math.round(w * dpr)); cv.height = Math.max(2, Math.round(h * dpr));
  const tileCss = clamp(Math.min(w, h) / 9.5, 34, 60);
  R.ctx = cv.getContext('2d'); R.S0 = tileCss * dpr / 16; R.S = R.S0 * R.Z;
}
function insets() {      // 전투 중 HUD 가 가리는 가장자리(CSS px)
  const w = R.w, h = R.h;
  const k = HUD.two ? 65 : 0;      // 스킬 단추가 두 줄이면 그만큼 올라간다
  if (h >= w) return { l: 4, r: 4, t: 200, b: 176 + k };
  if (h <= 480) return { l: 218, r: 208, t: 4, b: 4 };
  return { l: 218, r: 24, t: 20, b: 152 + k };
}
function camCalc(snap) {
  const m = W.map, mw = m.w * 16, mh = m.h * 16, u = W.ctrl;
  if (B.on) return isoCam(snap);
  let cx, cy;
  if (u) { cx = u.fx * 16 + 8; cy = u.fy * 16 + 8; }
  else { cx = R.cx || mw / 2; cy = R.cy || mh / 2; }
  const k = snap || R.cx == null || !(R.camEase > 0) ? 1 : Math.min(1, R.dt * 6);
  R.Z = m.fine ? townZ() : 1; R.cx = k < 1 ? R.cx + (cx - R.cx) * k : cx; R.cy = k < 1 ? R.cy + (cy - R.cy) * k : cy;
  if (R.camEase > 0) R.camEase -= R.dt;
  const S = R.S0 * R.Z * (1 + FEEL.punch * 0.035); R.S = S;
  const sw = R.cv.width / S, sh = R.cv.height / S;
  let ox = R.cx - sw / 2, oy = R.cy - sh / 2;
  ox = mw <= sw ? -(sw - mw) / 2 : clamp(ox, 0, mw - sw); oy = mh <= sh ? -(sh - mh) / 2 : clamp(oy, 0, mh - sh);
  R.ox = ox; R.oy = oy;
}
function camSnap() { if (R.cv && W.map) camCalc(true); }
function screenToTile(cx, cy) {      // CSS 좌표 → 타일 좌표(실수)
  const rect = R.cv.getBoundingClientRect();
  const ax = (cx - rect.left) * R.dpr / R.S + R.ox, ay = (cy - rect.top) * R.dpr / R.S + R.oy;
  return B.on ? isoPick(ax, ay) : { x: ax / 16, y: ay / 16 };
}
function headTop(u) { const a = u.clip && picOf('nm_' + u.clip), A = a && a.m.work; return Math.max(u.spr.top || u.spr.h, A ? A.r[5] / A.r[6] : 0); }      // 이름표를 얹을 높이: 치켜든 망치도 가리지 않는다
function clipFrame(u) {      // 짧은 영상에서 뽑은 주민의 움직임(tools/npc-anim.py). 걷기는 걸은 거리로 장을 골라 발이 미끄러지지 않는다. 맞는 동작이 없으면 null
  const a = picOf('nm_' + u.clip); if (!a) return null; const go = !!(u.way || u.mv), A = go ? a.m.walk : a.m.work; if (!A) return null; const [x, y, w, h, ax, ay, px, cols] = A.r, n = A.n; let i;
  if (go) i = Math.floor((u.dist || 0) / A.step * n) % n;
  else if (A.q) { let t = (R.time * 1000 + u.id * 700) % A.len, k = 0; u.hitT = (t - A.hit) / 1000; while (k < A.q.length - 1 && t >= A.q[k][1]) t -= A.q[k++][1]; i = A.q[k][0]; }      // 박자가 있는 일. hitT: 내려친 지 몇 초
  else { const len = A.how === 'pong' ? 2 * n - 2 : n, rest = A.rest || 0, t = (R.time + u.id * 1.7) % (len / A.fps + rest), k = Math.min(len - 1, Math.floor(t * A.fps)); i = k < n ? k : 2 * n - 2 - k; if (rest && t * A.fps >= len) i = A.how === 'pong' ? 0 : n - 1; }
  return { c: a.im, s: [x + (i % cols) * (w + 2), y + (i / cols | 0) * (h + 2), w, h], i, ax: ax / px, ay: ay / px, w: w / px, h: h / px, at: A.at };
}
function unitFrame(u) {
  if (u.clip) { const f = clipFrame(u); if (f) return f; }
  const sp = u.spr, m = sp.mode; let i = 0;
  if (sp.rig) return rigFrame(u, sp);
  if (m === 'walk') { if (u.mv) i = [0, 1, 0, 2][Math.floor(u.anim * 9) % 4]; }
  else if (m === 'ride') { if (u.mv) i = Math.floor(u.anim * 9) % 2; }
  else if (m === 'two') i = Math.floor(u.anim * 2.4) % 2;
  else if (m === 'fly') i = Math.floor(u.anim * 9) % 2;
  return sp.fr[i] || sp.fr[0];
}
const NPC_WORK = { smith: ['atk', .8, .45], trainer: ['atk', .7, 2.6], shop: ['win', .9, 4.2], pet: ['win', .8, 3.4], inn: ['win', .8, 5.6] };      // 마을 사람이 하는 일: [동작, 걸리는 초, 쉬는 초]
function rigFrame(u, sp) {      // 지금 하는 일에 맞는 동작과 장을 고른다
  const n = sp.n, a = u.act;
  if (u.dead || (u.stag > 0 && !a)) return sp.get('hurt', 0);
  if (a) {      // 맞는 순간(hitAt)이 동작의 0.6 지점에 오게 맞춘다
    const k = a.t < a.hitAt ? a.t / a.hitAt * .6 : .6 + .4 * Math.min(1, (a.t - a.hitAt) / Math.max(.01, a.dur - a.hitAt)), st = a.mo in n ? a.mo : (a.wind && !a.lunge && !sp.bow ? 'cast' : 'atk');
    return sp.get(st, Math.min(n[st] - 1, Math.round(k * (n[st] - 1))));
  }
  if (u.mv || u.way || u.keyT > 0 || (u.route && u.route.length)) return sp.get('walk', Math.floor(u.anim * 13) % n.walk);
  if (u.kind === 'cmd' && B.on && B.win) return sp.get('win', Math.floor(R.time * 7) % n.win);      // 그림이 있으면 05d 의 동작이 대신한다
  if (B.on && !u.off && u.kind !== 'npc' && u.hp < u.maxHp * .3) return sp.get('weak', Math.floor(R.time * 4) % n.weak);
  if (NPC_WORK[u.nid]) { const [st, on, rest] = NPC_WORK[u.nid], t = (R.time + u.id) % (on + rest); if (t < on) return sp.get(st, Math.min(n[st] - 1, Math.floor(t / on * n[st]))); }
  if ((R.time + u.id * 1.37) % 3.7 < .13) return sp.get('blink', 0);
  return sp.get('idle', Math.floor(u.anim * 5 + u.id) % n.idle);
}
function softWhite(fr, col) {      // 단색 실루엣(피격 플래시·빙결·기운)
  const cache = fr.tint || (fr.tint = {});
  if (!cache[col]) { const c = mkCanvas(fr.c.width, fr.c.height), g = c.getContext('2d'); g.drawImage(fr.c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); cache[col] = c; }
  return cache[col];
}
function softHalo(fr, col) {      // 엘리트·보스를 감싼 빛. 그림자 번짐(shadowBlur)은 매번 그리면 아주 느려서 동작 그림마다 한 번만 굽는다
  const cache = fr.tint || (fr.tint = {}), key = 'halo' + col;
  if (!cache[key]) { const q = fr.c.width / fr.w / 2, c = mkCanvas(Math.ceil((fr.w + 10) * q), Math.ceil((fr.h + 10) * q)), g = c.getContext('2d'); g.shadowColor = col; g.shadowBlur = 3.6 * q; for (let i = 0; i < 2; i++) g.drawImage(fr.c, 5 * q, 5 * q, fr.w * q, fr.h * q); cache[key] = c; }
  return cache[key];
}
function softBar(c, x, y, w, hgt, k, col, back, ghost) {
  sPoly(c, [x - .5, y - .5, x + w + .5, y - .5, x + w + .5, y + hgt + .5, x - .5, y + hgt + .5], (hgt + 1) / 2); c.fillStyle = 'rgba(74,44,70,.92)'; c.fill();
  c.fillStyle = back; c.fillRect(x, y, w, hgt);
  if (ghost > k) { c.fillStyle = '#ffffff'; c.fillRect(x, y, w * Math.min(1, ghost), hgt); }      // 방금 깎인 만큼이 하얗게 남았다가 줄어든다
  if (k > 0) { c.fillStyle = col; c.fillRect(x, y, Math.max(.6, w * Math.min(1, k)), hgt); c.fillStyle = 'rgba(255,255,255,.32)'; c.fillRect(x, y, Math.max(.6, w * Math.min(1, k)), hgt * .4); }
}
function softDots(c, u, x, top) { let bx = x + 1.4; for (const k in u.buffs) if (ST[k]) { sEll(c, bx, top - 2.2, 1.5, 1.5); c.fillStyle = ST[k].col; c.fill(); c.strokeStyle = 'rgba(74,44,70,.8)'; c.lineWidth = .4; c.stroke(); bx += 3.8; } }      // 걸린 상태
function softStar(c, x, y, r) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * .7854 - 1.571, rr = i % 2 ? r * .42 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }

/* ---------- 유닛 ---------- */
function softUnit(c, u) {
  const sp = u.spr, inB = B.on && !u.off && u.kind !== 'npc', px = u.fx * 16 + 8 + u.kx * 16, py = u.fy * 16 + 14 + u.ky * 16, wp = winOn(u) ? winPose(u, winAt(u)) : null, wx = wp ? wp.x * (u.face < 0 ? -1 : 1) : 0, wk = wp ? 1 - Math.min(.45, wp.y * .03) : 1, fr = wp ? null : unitFrame(u), big = sp.big;      // wp: 이긴 지휘관의 자세(05d). 그림자와 기운도 따라간다
  if (!u.isObj && !u.dead) { c.fillStyle = 'rgba(22,14,44,.26)'; sEll(c, u.fx * 16 + 8 + u.kx * 9 + wx, u.fy * 16 + 14.3 + u.ky * 9, (big ? 10.5 : 5.4) * wk, (big ? 3.4 : 1.9) * wk); c.fill(); }
  const tier = u.kind === 'cmd' ? u.c.tier : 0;
  if (tier >= 12 && !u.dead) champAura(c, u, px + wx, py, false);
  else if (tier >= 11 && !u.dead) {      // 레전드마스터의 기운. 챌린저기사단은 05b 의 champAura
    const col = '#ffd23f', pu = .5 + .5 * Math.sin(R.time * 3.2 + u.id);
    c.globalAlpha = .34 + .16 * pu; sGlow(c, px, py - 8, 15 + pu * 2, col, .8);
    c.globalAlpha = .8; c.fillStyle = col; for (let i = 0; i < 4; i++) { const ph = (R.time * .55 + i * .25 + u.id * .13) % 1; softStar(c, px + Math.sin(i * 2.4 + u.id) * 6.5, py - ph * 23, 1.15 * (1 - ph)); }
    c.globalAlpha = 1;
  }
  if (wp) { winDraw(c, u, px, py, wp); if (tier >= 12) champAura(c, u, px + wx, py, true); return; }
  let dx = 0, dy = 0, rot = 0, sx = 1, sy = 1, alpha = 1; const a = u.act;
  if (a) {
    const ax = clamp(a.tx - u.x, -1, 1), ay = clamp(a.ty - u.y, -1, 1);
    if (a.t < a.hitAt) {      // 준비: 몸을 뒤로 빼며 웅크렸다가, 맞는 순간 앞으로 튕긴다
      const k = a.t / a.hitAt, back = k < .62 ? k / .62 : 1, snap = k < .62 ? 0 : Math.pow((k - .62) / .38, 2);
      const d = a.lunge ? -2.6 * back + 9 * snap : -1.4 * back + 1.4 * snap;
      dx = ax * d; dy = ay * d; if (!sp.rig) { sx = 1 + .09 * back - .14 * snap; sy = 1 - .09 * back + .12 * snap; rot = u.face * (-.1 * back + .26 * snap) * (a.lunge ? 1 : .4); if (a.wind) dy -= Math.sin(k * 3.14) * 2.2; }
    } else {
      const e = Math.min(1, (a.t - a.hitAt) / Math.max(.01, a.dur - a.hitAt)), d = (a.lunge ? 6.4 : -1.6) * (1 - e) * (1 - e);
      dx = ax * d; dy = ay * d;
    }
  }
  if (sp.fly) dy -= 5 + Math.sin(u.anim * 4) * 1.5;
  else if (!u.isObj && !a && !sp.rig) {
    if (u.mv) { const ph = u.anim * 14.1; dy -= Math.abs(Math.sin(ph)) * (sp.mode === 'ride' ? .9 : 1.4); rot += Math.sin(ph) * (sp.mode === 'walk' || sp.mode === 'one' ? .05 : .02); }
    else if (!(u.stag > 0)) { const b = Math.sin(u.anim * 2.6) * (sp.mode === 'two' ? .034 : .013); sy = 1 + b; sx = 1 - b * .6; }
  }
  if (u.stag > 0 && !u.dead) { const k = Math.min(1, u.stag / .14); sx *= 1 + .13 * k; sy *= 1 - .13 * k; rot += (u.kdx || 0) * .2 * k; }      // 경직: 눌리며 맞은 쪽으로 젖혀진다
  if (u.buffs.stun) dx += Math.sin(R.time * 40) * .8;
  if (u.dead) { const k = u.deadT / .5; alpha = Math.max(0, 1 - k * k); dx += (u.kdx || 0) * k * 14; dy += (u.kdy || 0) * k * 9 - Math.sin(k * 3.14) * 5; rot += (u.kdx || .4) * k * 1.3; sx *= 1 - k * .35; sy *= 1 - k * .35; }
  if (inB && !u.dead) softAura(c, u, px + dx, py + dy, false);
  if (u.buffs.clone && !u.dead) for (const [ox, oy] of [[-11, -4], [11, -4], [0, 6]]) { c.save(); c.globalAlpha = .45; c.translate(px + dx + ox, py + dy + oy); c.scale(u.face < 0 ? -1 : 1, 1); c.drawImage(softWhite(fr, '#cfe8ff'), -fr.ax, -fr.ay, fr.w, fr.h); c.globalAlpha = .5; c.drawImage(fr.c, -fr.ax, -fr.ay, fr.w, fr.h); c.restore(); }      // 분신
  c.save(); c.translate(px + dx, py + dy); if (rot) c.rotate(rot); c.scale((u.face < 0 && !u.isObj ? -1 : 1) * sx, sy); c.globalAlpha = alpha;
  const glow = u.dead ? null : (u.d ? (u.d.elite || u.d.boss ? '#ffd65a' : (u.d.tint ? '#8a6cff' : null)) : (tier >= 12 ? champCol(u.c) : null));
  if (glow) { c.globalAlpha = alpha * (.6 + .3 * Math.sin(R.time * 6)); c.drawImage(softHalo(fr, glow), -fr.ax - 5, -fr.ay - 5, fr.w + 10, fr.h + 10); c.globalAlpha = alpha; }
  if (fr.s) c.drawImage(fr.c, ...fr.s, -fr.ax, -fr.ay, fr.w, fr.h); else c.drawImage(fr.c, -fr.ax, -fr.ay, fr.w, fr.h);
  if (u.d && u.d.tint && !u.dead) { c.globalAlpha = alpha * .3; c.drawImage(softWhite(fr, u.d.tint), -fr.ax, -fr.ay, fr.w, fr.h); c.globalAlpha = alpha; }
  if (u.flash > 0 || (u.dead && u.deadT < .12)) { c.globalAlpha = alpha * (flashOn() ? .92 : .28); c.drawImage(softWhite(fr, u.flashCol || '#ffffff'), -fr.ax, -fr.ay, fr.w, fr.h); }
  else if (u.buffs.freeze && !u.dead) { c.globalAlpha = .5; c.drawImage(softWhite(fr, '#a8e4ff'), -fr.ax, -fr.ay, fr.w, fr.h); }
  else if (inB && !u.dead && (u.off || (u.done && B.phase === 'player' && u.kind === 'cmd') || u.sleep)) { c.globalAlpha = .4; c.drawImage(softWhite(fr, '#1b1526'), -fr.ax, -fr.ay, fr.w, fr.h); }
  c.restore();
  if (tier >= 12 && !u.dead) champAura(c, u, px + dx, py + dy, true);
  if (inB && !u.dead) softAura(c, u, px + dx, py + dy, true);
  if (fr.at && u.hitT >= 0 && u.hitT < .7) {      // 망치가 모루에 닿는 순간: 번쩍임과 튀어 떨어지는 불티
    const k = u.hitT, X = px + fr.at[0] * u.face, Y = py + fr.at[1]; c.save(); c.globalCompositeOperation = 'lighter'; if (k < .25) { c.globalAlpha = 1 - k / .25; sGlow(c, X, Y, 9 + k * 26, '#ffb04a', .95); }
    for (let i = 0; i < 12; i++) { const an = -2.75 + i * .2 + Math.sin(i * 7.3 + u.id) * .16, v = 30 + (i * 37 % 26), T = k - (i % 3) * .012; if (T < 0 || T > .32 + (i % 4) * .1) continue; const x = X + Math.cos(an) * v * T, y = Y + Math.sin(an) * v * T + 62 * T * T, q = Math.max(0, T - .035), x2 = X + Math.cos(an) * v * q, y2 = Y + Math.sin(an) * v * q + 62 * q * q; c.globalAlpha = Math.max(0, 1 - T / .62); sLine(c, [x2, y2, x, y], i % 3 ? '#ffd27a' : '#ff8a3c', .55); }
    c.restore(); c.globalAlpha = 1; if (!u.rang) { u.rang = 1; const L = W.ctrl; if (L && Math.hypot(L.fx - u.fx, L.fy - u.fy) < 11) sfx('anvil'); }
  } else u.rang = 0;
  if (u.nid === 'smith' && !fr.s) { const k = ((R.time + u.id) % 1.25) - .5; if (k > 0 && k < .22) for (let i = 0; i < 7; i++) { const an = -2.9 + i * .42, d = 3 + k * 42; c.globalAlpha = 1 - k / .22; sLine(c, [px + 13 + Math.cos(an) * d * .5, py - 9 + Math.sin(an) * d * .5, px + 13 + Math.cos(an) * d, py - 9 + Math.sin(an) * d], i % 2 ? '#ffe07a' : '#ff9a3c', .7); } c.globalAlpha = 1; }      // 모루에 튀는 불티
  if (u.dead || u.kind === 'npc') return;
  const top = py - (sp.top || sp.h) - (sp.fly ? 6 : 0) - 2.5, bx0 = u.fx * 16 + 8;
  if (u.buffs.stun) { c.fillStyle = '#ffd23f'; const an = R.time * 8; for (let i = 0; i < 3; i++) softStar(c, bx0 + Math.cos(an + i * 2.09) * 5, top + 4 + Math.sin(an + i * 2.09) * 2, 1.3); }
  if (u.sleep) softWorldText(c, 'z', bx0 + 4 + Math.sin(R.time * 2) * 1.5, top + 1 - ((R.time * .6) % 1) * 4, '#cfe8ff', 5);
  if (u.kind === 'mon') {
    if (u.off) return;
    if (inB || u.hp < u.maxHp || u === W.target) {
      const bw = big ? 26 : 14, x0 = bx0 - bw / 2;
      softBar(c, x0, top, bw, 2, u.hp / u.maxHp, (u.d.elite || u.d.boss) ? '#ffb347' : '#ef5a5f', '#4a1a22', u.ghost);
      softDots(c, u, x0, top);
    }
  } else if (u.kind === 'cmd') {
    softDots(c, u, bx0 - 7, top);
    if (inB && !B.win) {      // 이겨서 뛰어오를 때는 막대가 얼굴을 가리지 않게 걷는다
      softBar(c, bx0 - 7, top, 14, 2, u.hp / u.maxHp, '#7ce38b', '#1f4a2b', u.ghost);
      c.fillStyle = 'rgba(74,44,70,.85)'; c.fillRect(bx0 - 7, top + 2.7, 14, 1.1); c.fillStyle = '#ffd23f'; c.fillRect(bx0 - 7, top + 2.7, 14 * clamp(u.tick / 100, 0, 1), 1.1);
      if (u.tick > 100) { c.fillStyle = '#fff6c2'; c.fillRect(bx0 - 7, top + 2.7, 14 * clamp((u.tick - 100) / 100, 0, 1), 1.1); }
    }
  }
}
function softPetDraw(c) {
  const pet = W.pet; if (!pet) return;
  const sp = G.spr.pet[pet.p.kind][petStage(pet.p) - 1], px = pet.x * 16 + 8, py = pet.y * 16 + 12 + Math.sin(R.time * 5) * 1.4 - (B.on && B.win ? Math.abs(Math.sin(R.time * 9)) * 7 : 0);      // 이기면 펫도 깡충거린다
  c.fillStyle = 'rgba(22,14,44,.2)'; sEll(c, px, pet.y * 16 + 13.6, 4.2, 1.5); c.fill();
  c.save(); c.translate(px, py); const b = Math.sin(R.time * 5) * .04; c.scale(pet.face < 0 ? -(1 - b) : 1 - b, 1 + b); c.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h); c.restore();
}

function softTarget(c) {
  const t = W.target; if (!t || t.dead) return;
  const px = t.fx * 16 + 8, py = t.fy * 16 + 13.6, big = t.spr && t.spr.big, pu = 1 + .08 * Math.sin(R.time * 8); c.globalAlpha = .7 + .3 * Math.sin(R.time * 8); sEll(c, px, py, (big ? 12 : 7) * pu, (big ? 4.6 : 3) * pu); c.strokeStyle = 'rgba(120,10,20,.6)'; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#ff6464'; c.lineWidth = 1.1; c.stroke(); c.globalAlpha = 1;
}
function softProj(c) {
  for (const p of W.proj) {
    const x = p.x * 16, y = p.y * 16, col = PROJ_COL[p.kind] || '#ffffff';
    c.save(); c.translate(x, y); c.rotate(p.ang);
    const E = p.o.el && EL[p.o.el]; if (E) { c.globalCompositeOperation = 'lighter'; const s = p.o.big ? 1.5 : 1; for (let i = 0; i < 6; i++) gl(c, -i * 4.6 * s, 0, (6.4 - i * .8) * s, E[1], .6 - i * .08); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    if (p.kind === 'ice') { c.rotate(-1.571); vShape(c, 'shard', 1.1, '#6fc8ff', '#e6fbff'); }
    else if (p.kind === 'fire' && E) { c.globalCompositeOperation = 'lighter'; const s = p.o.big ? 1.6 : 1; for (let i = 0; i < 5; i++) gl(c, -i * 3 * s + Math.random() * 2, (Math.random() - .5) * 3 * s, (7 - i) * s, i % 2 ? '#ff5a1a' : '#ffb04a', .8); gl(c, 0, 0, 5 * s, '#fff0b0', 1); }
    else if (p.kind === 'arrow') { const n = p.o.big ? 10 : 6.5; if (p.o.big) { c.globalAlpha = .5; sLine(c, [-n - 9, 0, -n, 0], '#fff7c2', 1.6); c.globalAlpha = 1; } sLine(c, [-n, 0, 0, 0], 'rgba(60,40,20,.7)', 1.3); sLine(c, [-n, 0, -.4, 0], '#d2a56e', .7); sPoly(c, [1.6, 0, -.8, -1.1, -.8, 1.1]); c.fillStyle = '#f4f7fb'; c.fill(); sLine(c, [-n, 0, -n - 1.2, -1.1], '#f4ead2', .5); sLine(c, [-n, 0, -n - 1.2, 1.1], '#f4ead2', .5); }
    else { for (let i = 3; i >= 1; i--) { c.globalAlpha = .22 * (4 - i); sGlow(c, -i * 2.6, 0, 3.2 - i * .5, col, .9); } c.globalAlpha = 1; sGlow(c, 0, 0, 5, col, .95); sEll(c, 0, 0, 1.3, 1.3); c.fillStyle = '#ffffff'; c.fill(); }
    c.restore();
  }
}
const PSHAPE = {      // 흩날리는 조각의 모양
  feather(c, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(0, -r * 1.7); c.quadraticCurveTo(r * .9, -r * .2, 0, r * 1.6); c.quadraticCurveTo(-r * .7, -r * .2, 0, -r * 1.7); c.fill(); c.strokeStyle = 'rgba(120,110,150,.5)'; c.lineWidth = .3; c.beginPath(); c.moveTo(0, -r * 1.3); c.lineTo(0, r * 1.9); c.stroke(); },
  leaf(c, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(0, -r * 1.4); c.quadraticCurveTo(r, 0, 0, r * 1.2); c.quadraticCurveTo(-r, 0, 0, -r * 1.4); c.fill(); },
  flake(c, r, col) { c.fillStyle = col; softStar(c, 0, 0, r * 1.2); }, plus(c, r, col) { c.fillStyle = col; c.fillRect(-r * .35, -r, r * .7, r * 2); c.fillRect(-r, -r * .35, r * 2, r * .7); },
  heart(c, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(0, r); c.bezierCurveTo(-r * 1.7, -r * .2, -r, -r * 1.3, 0, -r * .5); c.bezierCurveTo(r, -r * 1.3, r * 1.7, -r * .2, 0, r); c.fill(); },
  bub(c, r, col) { c.strokeStyle = col; c.lineWidth = .5; sEll(c, 0, 0, r, r); c.stroke(); c.fillStyle = 'rgba(255,255,255,.7)'; sEll(c, -r * .35, -r * .35, r * .25, r * .25); c.fill(); }
};
function softParts(c) {
  for (const p of W.parts) {
    const k = p.t / p.dur, x = p.x * 16, y = p.y * 16;
    if (p.kind === 'spark') { c.globalAlpha = 1 - k * k; const L = .055 * (1 - k * .5); sLine(c, [x, y, x - p.vx * 16 * L, y - p.vy * 16 * L], p.col, p.r * (1 - k * .6)); }
    else if (p.kind === 'shard') { c.globalAlpha = 1 - k * k; c.save(); c.translate(x, y); c.rotate(p.rot + k * 9); c.fillStyle = p.col; const s = p.r * (1 - k * .4); c.fillRect(-s, -s * .6, s * 2, s * 1.2); c.restore(); }
    else if (p.kind === 'ember') { c.globalCompositeOperation = 'lighter'; gl(c, x + Math.sin(k * 9 + p.rot) * 1.6, y, p.r * 2.3 * (1 - k * .6), p.col, 1 - k * k); c.globalCompositeOperation = 'source-over'; }
    else if (PSHAPE[p.kind]) { c.globalAlpha = 1 - k * k * k; c.save(); c.translate(x + Math.sin(k * 5 + p.rot) * 2, y); c.rotate(p.kind === 'plus' || p.kind === 'heart' ? 0 : p.rot + k * 2.4); PSHAPE[p.kind](c, p.r, p.col); c.restore(); }
    else if (p.kind === 'dust') { c.globalAlpha = (1 - k) * .5; c.fillStyle = p.col; sEll(c, x, y, p.r * (.6 + k), p.r * (.5 + k * .8)); c.fill(); }
    else { c.globalAlpha = (1 - k) * .8; sGlow(c, x, y, p.r * 2.4 * (1 - k * .5), p.col, .9); }
  }
  c.globalAlpha = 1;
}
function softFx(c, under) {
  for (const f of W.fx) {
    if (f.delay > 0 || (f.type === 'crack' || !!f.under) !== !!under) continue;
    const k = f.t / f.dur; let x = f.x * 16 + 8, y = f.y * 16 + 8; const col = f.col || '#ffffff';
    if (f.u && !f.u.gone && f.type !== 'slash') { x = f.u.fx * 16 + 8; y = f.u.fy * 16 + 8; }
    c.save();
    switch (f.type) {
      case 'crack': {      // 큰 기술이 남기는 바닥 균열
        c.globalAlpha = (k < .7 ? 1 : (1 - k) / .3) * .55; const s = (f.x * 7 + f.y * 13) % 5;
        for (let i = 0; i < 4; i++) { const a = i * 1.57 + s * .4, r1 = 6.5 - (i % 2); sLine(c, [x, y + 3, x + Math.cos(a) * r1 * .5, y + 3 + Math.sin(a) * r1 * .32, x + Math.cos(a + .35) * r1, y + 3 + Math.sin(a + .35) * r1 * .6], 'rgba(20,12,30,.9)', .8); }
        break;
      }
      case 'slash': {
        const r = f.big ? 11.5 : 8, dir = f.face > 0 ? 1 : -1, a0 = f.face > 0 ? -1.3 : Math.PI + 1.3, t1 = Math.min(1, k * 1.9), t0 = Math.max(0, k * 1.9 - .55);
        const A = a0 + dir * t0 * 2.6, Bq = a0 + dir * t1 * 2.6; c.globalAlpha = 1 - k * .5;
        for (const [w, cl] of [[f.big ? 5 : 3.6, rgba(f.col || '#8fb8ff', .45)], [f.big ? 2.8 : 2, rgba(f.col || '#cfe8ff', .85)], [.9, '#ffffff']]) { c.beginPath(); c.ellipse(x, y - 2, r, r * .9, 0, A, Bq, dir < 0); c.strokeStyle = cl; c.lineWidth = w * (1 - k * .6); c.stroke(); }
        break;
      }
      case 'impact': {      // 맞은 자리의 섬광: 때린 방향으로 길쭉한 별
        const s = (f.big ? 9 : 6) * (.5 + k * .9); c.globalAlpha = 1 - k * k; c.translate(x, y - 3); c.rotate(f.ang || 0);
        c.fillStyle = '#ffffff'; sPoly(c, [-s * 1.5, 0, 0, -s * .22, s * 1.9, 0, 0, s * .22]); c.fill(); sPoly(c, [0, -s, s * .2, 0, 0, s, -s * .2, 0]); c.fill();
        c.globalAlpha *= .8; sGlow(c, 0, 0, s * 1.2, col, .9); break;
      }
      case 'spark': { c.globalAlpha = 1 - k; const d = 2 + k * 6.5; for (let i = 0; i < 6; i++) { const an = i * 1.047 + .3; sLine(c, [x + Math.cos(an) * d, y - 3 + Math.sin(an) * d, x + Math.cos(an) * (d + 2.2), y - 3 + Math.sin(an) * (d + 2.2)], col, .9); } if (k < .5) sGlow(c, x, y - 3, 4, col, .8); break; }
      case 'puff': { c.globalAlpha = (1 - k) * .85; c.fillStyle = col === '#ffffff' ? '#ece7f5' : col; const d = 3 + k * 7; for (let i = 0; i < 7; i++) { const an = i * .9; sEll(c, x + Math.cos(an) * d, y - 2 + Math.sin(an) * d * .7 - k * 4, 2.3 * (1 - k * .5), 2.3 * (1 - k * .5)); c.fill(); } break; }
      case 'ring': { const r = (f.r || 1.4) * 16 * (.3 + .7 * k); c.globalAlpha = 1 - k * .8; sEll(c, x, y, r, r * .8); c.strokeStyle = col; c.lineWidth = 1.6 * (1 - k * .5); c.stroke(); c.globalAlpha *= .25; c.fillStyle = col; c.fill(); break; }
      case 'spin': { const r = (f.r || 1.4) * 14, a0 = k * 7; c.globalAlpha = 1 - k; for (const o of [0, 3.14]) { c.beginPath(); c.ellipse(x, y - 1, r, r * .7, 0, a0 + o, a0 + o + 1.9); c.strokeStyle = 'rgba(207,232,255,.9)'; c.lineWidth = 2.6 * (1 - k * .5); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = .9; c.stroke(); } break; }
      case 'gather': {      // 기술을 쓰기 전에 기운이 모여든다
        c.globalAlpha = Math.min(1, k * 3) * .9; const r = 15 * (1 - k); sEll(c, x, y - 4, r + 2, (r + 2) * .8); c.strokeStyle = col; c.lineWidth = 1.2; c.stroke();
        for (let i = 0; i < 7; i++) { const an = i * .9 + k * 3, d = 15 * (1 - k) + 2; c.fillStyle = col; softStar(c, x + Math.cos(an) * d, y - 5 + Math.sin(an) * d * .8, 1.3); }
        c.globalAlpha = k * .7; sGlow(c, x, y - 6, 9, col, .9); break;
      }
      case 'beam': { const x2 = f.x2 * 16 + 8, y2 = f.y2 * 16 + 8, wv = 1 - k; c.globalAlpha = wv; sLine(c, [x, y - 2, x2, y2 - 2], rgba(col, .35), 13 * wv + 2); sLine(c, [x, y - 2, x2, y2 - 2], rgba(col, .8), 6 * wv + 1); sLine(c, [x, y - 2, x2, y2 - 2], '#ffffff', 2.2 * wv + .4); break; }
      case 'boom': { const r = (f.big ? 16 : 5) + k * (f.big ? 38 : 16); c.globalAlpha = 1 - k * k; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,250,210,' + (k < .5 ? 1 : .2) + ')'); g.addColorStop(.45, rgba(f.col || '#ff8a3c', .9)); g.addColorStop(1, rgba(f.col || '#ff8a3c', 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); break; }
      case 'burst': { const tx = f.x * 16 + 8, ty = f.y * 16 + 8; c.globalAlpha = 1 - k; sGlow(c, tx, ty, 5 + k * 9, f.col || '#ff8a3c', .95); if (k < .35) sGlow(c, tx, ty, 4, '#ffffff', .9); break; }
      case 'meteor': { const mx = x + (1 - k) * 46, my = y - (1 - k) * 96; c.globalAlpha = .9; for (let i = 5; i >= 1; i--) { c.globalAlpha = .16 * (6 - i); sGlow(c, mx + i * 3.4, my - i * 7, 9 - i, '#ff8a3c', .9); } c.globalAlpha = 1; sGlow(c, mx, my, 12, '#ffb070', .95); sEll(c, mx, my, 4.2, 4.2); c.fillStyle = '#fff6d0'; c.fill(); c.globalAlpha = .35 * k; sEll(c, x, y + 2, 30 * k, 12 * k); c.fillStyle = '#ff5a2a'; c.fill(); break; }
      case 'frost': {
        c.globalAlpha = (1 - k) * .45; sPoly(c, [f.x * 16 - 16, f.y * 16 - 16, f.x * 16 + 32, f.y * 16 - 16, f.x * 16 + 32, f.y * 16 + 32, f.x * 16 - 16, f.y * 16 + 32], 6); c.fillStyle = '#a8e4ff'; c.fill();
        c.globalAlpha = 1 - k; c.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) softStar(c, x + ((i % 3) - 1) * 16 + ((i * 7) % 5) - 2, y + (Math.floor(i / 3) - 1) * 16 + ((i * 5) % 7) - 3 - k * 4, 2.2);
        break;
      }
      case 'bolt': {
        c.globalAlpha = 1 - k * .6; const pts = [x, y - 2]; for (let i = 1; i < 13; i++) pts.push(x + (((i * 37 + (f.x | 0) * 11) % 9) - 4), y - 2 - i * 6.2);
        sLine(c, pts, 'rgba(255,240,150,.45)', 3.6); sLine(c, pts, '#fff7c2', 1.6); sLine(c, pts, '#ffffff', .7); c.globalAlpha = (1 - k) * .7; sGlow(c, x, y, 11, '#fff7c2', .9); break;
      }
      case 'smite': { c.globalAlpha = (1 - k) * .9; const g = c.createLinearGradient(x - 4, 0, x + 4, 0); g.addColorStop(0, 'rgba(255,241,168,0)'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, 'rgba(255,241,168,0)'); c.fillStyle = g; c.fillRect(x - 4, y - 72, 8, 76); sEll(c, x, y + 2, 8, 2.6); c.fillStyle = 'rgba(255,250,210,.8)'; c.fill(); break; }
      case 'heal': { c.globalAlpha = 1 - k; for (let i = 0; i < 4; i++) { const sx = x + [-6, 5, -2, 7][i], sy = y - 2 - i * 3 - k * 12; sLine(c, [sx - 1.5, sy, sx + 1.5, sy], '#2f8a4a', 1.5); sLine(c, [sx, sy - 1.5, sx, sy + 1.5], '#2f8a4a', 1.5); sLine(c, [sx - 1.3, sy, sx + 1.3, sy], '#8ff0a0', .8); sLine(c, [sx, sy - 1.3, sx, sy + 1.3], '#8ff0a0', .8); } break; }
      case 'buff': { c.globalAlpha = 1 - k; c.strokeStyle = col; c.lineWidth = .9; for (let j = 0; j < 2; j++) { sEll(c, x, y + 4 - (k + j * .3) * 18, 8, 3); c.stroke(); } break; }
      case 'levelup': {
        c.globalAlpha = (1 - k) * .6; const g = c.createLinearGradient(x - 6, 0, x + 6, 0); g.addColorStop(0, 'rgba(255,210,63,0)'); g.addColorStop(.5, '#fff7c2'); g.addColorStop(1, 'rgba(255,210,63,0)'); c.fillStyle = g; c.fillRect(x - 6, y - 62, 12, 68);
        c.globalAlpha = 1 - k; c.fillStyle = '#fff7c2'; for (let i = 0; i < 8; i++) { const an = i * .785 + k * 3, d = 6 + k * 12; softStar(c, x + Math.cos(an) * d, y - 6 - k * 22 + Math.sin(an) * 4, 1.6); }
        break;
      }
      case 'arrowfall': { const yy = y - 26 + k * 26, ac = f.star ? '#fff7c2' : '#d2a56e'; if (f.star) { c.globalAlpha = .5; sLine(c, [x, yy - 16, x, yy], '#ffe9a0', 1.6); c.globalAlpha = 1; } sLine(c, [x, yy - 6.5, x, yy], ac, .8); sPoly(c, [x, yy + 1.6, x - 1, yy - .6, x + 1, yy - .6]); c.fillStyle = '#f4f7fb'; c.fill(); if (k > .85) { sEll(c, x, y + 1, 3.4, 1.1); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill(); } break; }
      case 'mark': { const s = 7 - k * 3, tx = f.x * 16 + 8, ty = f.y * 16 + 8; c.globalAlpha = 1 - k; for (const [qx, qy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) sLine(c, [tx + qx * s, ty + qy * (s - 2.6), tx + qx * s, ty + qy * s, tx + qx * (s - 2.6), ty + qy * s], '#ffd23f', .9); break; }
      case 'alert': { const hh = (f.u && f.u.spr) ? f.u.spr.h : 16, yy = y + 6 - hh - 9 - Math.sin(k * 3.14) * 3; sPoly(c, [x - 1.1, yy - 1, x + 1.1, yy - 1, x + .8, yy + 4, x - .8, yy + 4], .7); c.fillStyle = '#ff5a5a'; c.fill(); c.strokeStyle = 'rgba(74,44,70,.9)'; c.lineWidth = .6; c.stroke(); sEll(c, x, yy + 6, 1, 1); c.fill(); c.stroke(); break; }
      default: if (f.type[0] === 'v') { c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; VD[f.type.slice(1)](c, f, k, x, y); } break;      // 스킬 효과는 05b 에
      case 'trail': { const x2 = f.x2 * 16 + 8, y2 = f.y2 * 16 + 8; c.globalAlpha = (1 - k) * .75; sLine(c, [x, y - 2, x2, y2 - 2], 'rgba(255,233,160,.5)', 5); sLine(c, [x, y - 2, x2, y2 - 2], '#fff7c2', 1.8); break; }
    }
    c.restore();
  }
}
function houseFx(c, F, X, Y, s) {      // 집의 살아 있는 부분: 창과 화덕의 불빛, 굴뚝 연기, 깃발
  const t = R.time; c.save(); c.globalCompositeOperation = 'lighter'; for (const [x, y, r, col] of F.glow || []) { c.globalAlpha = .2 + .06 * Math.sin(t * 7 + x) + .04 * Math.sin(t * 17 + y); sGlow(c, X + x, Y + y, r, col, .8); } c.restore();
  for (const [x, y, col] of F.flag || []) {
    const fx = X + x, fy = Y + y, w = i => Math.sin(t * 4.2 - i * 1.5 + x) * (.5 + i * .5); sLimb(c, fx, fy + 6, fx, fy - 12, .7, '#8a6a3a'); sEll(c, fx, fy - 12.6, 1, 1); c.fillStyle = GOLD; c.fill();
    c.beginPath(); c.moveTo(fx + .4, fy - 11.6); for (let i = 1; i <= 4; i++) c.lineTo(fx + .4 + i * 2.5, fy - 11.4 + w(i)); c.lineTo(fx + 8.4, fy - 8.6 + w(3.5)); for (let i = 4; i >= 0; i--) c.lineTo(fx + .4 + i * 2.5, fy - 5.6 + w(i)); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = ink(col); c.lineWidth = .5; c.stroke(); softStarPath(c, fx + 4.6, fy - 8.6 + w(2), 1.7); c.fillStyle = '#fff3c8'; c.fill();
  }
  (F.smoke || []).forEach(([x, y], j) => { for (let i = 0; i < 5; i++) { const k = (t * .2 + i / 5 + j * .1 + s * .37) % 1; c.globalAlpha = Math.sin(k * 3.14) * .5; sEll(c, X + x + k * 7 + Math.sin(t * .9 + i * 2 + j) * 1.6 * k, Y + y - k * 17, 1.5 + k * 3.8, 1.3 + k * 3.2); c.fillStyle = '#e9e6f0'; c.fill(); } }); c.globalAlpha = 1;
  if (F.spark) { for (let i = 0; i < 5; i++) { const q = ((t + 2) / 1.25 + i * .2) % 1; c.globalAlpha = 1 - q; c.fillStyle = i % 2 ? '#ffd23f' : '#ff8a3c'; sEll(c, X + F.spark[0] + Math.sin(i * 3 + Math.floor(t + i)) * 5 * q, Y + F.spark[1] - q * 11, .6, .6); c.fill(); } c.globalAlpha = 1; }
}
function softLight(c, ox, oy) {
  const cw = R.cv.width, ch = R.cv.height, S = R.S, q = 6, lw = Math.ceil(cw / q), lh = Math.ceil(ch / q);
  if (!R.lightS || R.lightS.width !== lw || R.lightS.height !== lh) { R.lightS = document.createElement('canvas'); R.lightS.width = lw; R.lightS.height = lh; }      // 매번 새로 그리는 것이라 그래픽 메모리에 둔다
  const L = R.lightS.getContext('2d'), m = W.map, k = S / q;
  L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, lw, lh); L.fillStyle = ART_META['g_' + m.id] ? 'rgba(20,14,46,0.36)' : 'rgba(8,6,18,0.74)'; L.fillRect(0, 0, lw, lh);
  L.globalCompositeOperation = 'destination-out';
  const hs = vSpr('hole', 64, 64, g => { const q = g.createRadialGradient(32, 32, 6.4, 32, 32, 32); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  const hole = (ax, ay, ar) => { const x = (ax - ox) * k, y = (ay - oy) * k, r = ar * k; if (x < -r || y < -r || x > lw + r || y > lh + r) return; L.drawImage(hs, x - r, y - r, r * 2, r * 2); };
  if (B.on && B.rect) { const r = B.rect; const P = isoP((r.x0 + r.x1 + 1) / 2, (r.y0 + r.y1 + 1) / 2, 2); hole(P[0], P[1], Math.max(r.x1 - r.x0, r.y1 - r.y0) * 17 + 30); }      // 전장은 훤히 밝힌다
  for (const u of W.units) if (u.kind === 'cmd' && !u.dead) hole(u.fx * 16 + 8, u.fy * 16 + 6, u === W.ctrl ? 84 : 54);
  for (const l of m.lights) { const P = B.on ? isoP(l.x + .5, l.y + .5, isoZ(l.x, l.y) + 1) : [l.x * 16 + 8, l.y * 16 + 4]; hole(P[0], P[1], l.r * 16 * (.94 + .06 * Math.sin(R.time * 5 + l.x))); }
  for (const p of W.proj) hole(p.x * 16, p.y * 16, 18);
  for (const cs of W.casts) for (const p of cs.tiles) { const P = isoP(p.x + .5, p.y + .5, isoZ(p.x, p.y)); hole(P[0], P[1], 20); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(R.lightS, 0, 0, lw, lh, 0, 0, lw * q, lh * q);
}
const _txt = new Map();      // 테두리 글자는 그리는 값이 비싸서 한 번 구운 것을 다시 쓴다. 웹 글꼴 조각이 늦게 오면 비운다(loadFont)
function softText(c, txt, x, y, col, px, k) {      // k: 튀어나올 때의 배율
  px = Math.round(px); k = k || 1; const key = px + col + txt; let s = _txt.get(key);
  if (!s) {
    const cv = mkCanvas(1, 1), g = cv.getContext('2d'), lw = Math.max(2, px * .3), font = px + 'px ' + SFONT; g.font = font; cv.width = Math.ceil(g.measureText(txt).width + lw * 2 + 2); cv.height = Math.ceil(px * 1.5 + lw * 2);
    s = { cv, ax: cv.width / 2, ay: px * 1.1 + lw }; g.font = font; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(74,44,70,.92)'; g.lineWidth = lw; g.strokeText(txt, s.ax, s.ay); g.fillStyle = col; g.fillText(txt, s.ax, s.ay);
    if (_txt.size > 150) _txt.delete(_txt.keys().next().value); _txt.set(key, s);
  }
  c.drawImage(s.cv, x - s.ax * k, y - s.ay * k, s.cv.width * k, s.cv.height * k);
}
function softBubble(c, txt, x, y, px, a) {      // 말풍선. x, y: 꼬리 끝
  c.save(); c.globalAlpha = Math.max(0, a); c.textAlign = 'center'; c.font = '700 ' + px + 'px ' + SFONT; const w = c.measureText(txt).width / 2 + px * .8, h = px * 1.9, r = px * .8, b = y - px * .55; c.beginPath(); c.moveTo(x - w + r, b - h); c.arcTo(x + w, b - h, x + w, b, r); c.arcTo(x + w, b, x - w, b, r); c.lineTo(x + px * .4, b); c.lineTo(x, y); c.lineTo(x - px * .4, b); c.arcTo(x - w, b, x - w, b - h, r); c.arcTo(x - w, b - h, x + w, b - h, r); c.closePath();
  c.fillStyle = 'rgba(255,250,236,.96)'; c.fill(); c.strokeStyle = '#3a2c3e'; c.lineWidth = Math.max(1, px * .12); c.stroke(); c.fillStyle = '#3a2c3e'; c.fillText(txt, x, b - h / 2 + px * .36); c.restore();
}
function softPlate(c, txt, x, y, col, px, on, key) {      // 그림 마을의 이름표: 남색 판 위의 글자. x 가운데, y 아래. 사람이 화면 끝에 걸려도 글자는 화면 안에 둔다. key: 옆에 붙일 글쇠
  c.save(); c.textAlign = 'center'; c.font = '700 ' + px + 'px ' + SFONT; const tw = c.measureText(txt).width, kw = key ? c.measureText(key).width * .82 + px * .8 : 0, w = tw + px * 1.2 + (key ? kw + px * .4 : 0), H = px * 1.55, cw = R.cv.width; if (x > 0 && x < cw) x = clamp(x, w / 2 + px * .4, cw - w / 2 - px * .4);
  if (HUD.rc) { const d = R.dpr; for (const r of HUD.rc) if (Math.min(x + w / 2, r.right * d) - Math.max(x - w / 2, r.left * d) > px * .5 && Math.min(y, r.bottom * d) - Math.max(y - H, r.top * d) > H * .25) { c.restore(); return; } }      // 정보창에 반쯤 가려질 이름표는 걸지 않는다
  c.beginPath(); c.roundRect(x - w / 2, y - H, w, H, H * .32); c.fillStyle = 'rgba(46,52,76,.84)'; c.fill(); c.strokeStyle = on ? '#ecd48c' : 'rgba(230,223,200,.6)'; c.lineWidth = px * (on ? .15 : .085); c.stroke(); const tx = x - (key ? (kw + px * .4) / 2 : 0); c.fillStyle = col; c.fillText(txt, tx, y - H * .29);
  if (key) { const kx = x + w / 2 - kw / 2 - px * .45; c.beginPath(); c.roundRect(kx - kw / 2, y - H * .84, kw, H * .68, H * .16); c.fillStyle = '#fbf5e3'; c.fill(); c.fillStyle = '#3b4159'; c.font = '700 ' + px * .82 + 'px ' + SFONT; c.fillText(key, kx, y - H * .34); } c.restore();
}
function softWorldText(c, txt, x, y, col, px) { c.textAlign = 'center'; c.font = px + 'px ' + SFONT; c.lineJoin = 'round'; c.strokeStyle = 'rgba(74,44,70,.9)'; c.lineWidth = px * .3; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y); }
const TXT_SOFT = { dmg: ['#ffffff', 18], crit: ['#ffd23f', 27], critlab: ['#ff9d4a', 13], hurt: ['#ff7a7a', 19], heal: ['#8ff0a0', 17], mp: ['#8ab6ff', 15], gold: ['#ffc85a', 13], exp: ['#8fe8c8', 13], skill: ['#ffe9a0', 16], adv: ['#8ff0a0', 13], dis: ['#b9b3d6', 13], miss: ['#d6d1e6', 13], lv: ['#ffd23f', 24] };
function softHi(c, ox, oy) {      // 화면 px 로 그리는 것: 색조, 안개, 기술 컷인, 글자
  const S = R.S, m = W.map, cw = R.cv.width, ch = R.cv.height, d = R.dpr;
  { const v = m.theme.night && !m.fine && !ART_META['g_' + m.id] ? (G.s.flags.s4 ? 'dawn' : 'night') : ''; if (R.veil !== v) $('veil').className = R.veil = v; }      // 밤 색조와 가장자리 어둠은 화면 위에 덮은 #veil 이 맡는다
  if (m.theme.fog) { for (let i = 0; i < 4; i++) { const y = ((i * .27 + R.time * .012 * (i % 2 ? 1 : -1)) % 1 + 1) % 1 * ch, s = vSpr('fog', 4, 64, g => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(210,235,225,0)'); q.addColorStop(.5, 'rgba(210,235,225,.1)'); q.addColorStop(1, 'rgba(210,235,225,0)'); g.fillStyle = q; g.fillRect(0, 0, 4, 64); }); c.drawImage(s, 0, y, cw, ch * .16); } }
  const ti = FEEL.tint; if (ti) { c.globalAlpha = ti.a * Math.pow(1 - ti.t / ti.dur, 1.6); c.globalCompositeOperation = 'screen'; c.fillStyle = ti.col; c.fillRect(0, 0, cw, ch); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const cut = FEEL.cut;
  if (cut && cut.big) {      // 고유·공용 스킬: 화면이 어두워지고 이름이 가로지른다
    const k = cut.t / cut.dur, e = k < .22 ? k / .22 : 1, out = k > .8 ? (k - .8) / .2 : 0, y = ch * (R.h >= R.w ? .3 : .24), bh = 58 * d;
    c.globalAlpha = (1 - out) * .92; const g = c.createLinearGradient(0, 0, cw, 0); g.addColorStop(0, 'rgba(255,246,232,0)'); g.addColorStop(.25, 'rgba(255,246,232,.92)'); g.addColorStop(.75, 'rgba(255,246,232,.92)'); g.addColorStop(1, 'rgba(255,246,232,0)');
    c.fillStyle = g; c.fillRect(0, y - bh / 2 * e, cw, bh * e);
    c.fillStyle = 'rgba(226,166,74,.95)'; c.fillRect(0, y - bh / 2 * e - 1.5 * d, cw, 1.5 * d); c.fillRect(0, y + bh / 2 * e, cw, 1.5 * d);
    c.globalAlpha = (1 - out) * .5; c.strokeStyle = '#e2a64a'; c.lineWidth = 1.2 * d; for (let i = 0; i < 7; i++) { const ly = y - bh * .42 + i * bh * .14, lx = ((R.time * 2.6 + i * .37) % 1) * cw * 1.4 - cw * .2; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + cw * .16, ly); c.stroke(); }
    c.globalAlpha = 1 - out; const tx = cw / 2 + (1 - e) * cw * .5 - out * cw * .3;
    softText(c, cut.name, tx, y + 11 * d, cut.col, 34 * d); softText(c, cut.who, tx, y - 17 * d, '#ffffff', 13 * d);
    c.globalAlpha = 1;
  }
  if (STY.on) return;      // 장면이 나오는 동안에는 이름표를 걸지 않는다. 제목과 겹친다
  const nr = m.fine && W.ctrl && !W.ctrl.way && !UI.stack.length ? townNear(3.4) : null;
  for (const u of W.units) {
    if (u.kind !== 'npc') continue;
    const q = m.fine ? TOWN_K : 1, x = (u.fx * 16 + 8 - ox) * S, y = (u.fy * 16 + 14 - oy - (headTop(u) + 2.5) * q) * S;
    if (x < -200 || y < -50 || x > cw + 200 || y > ch + 50) continue;
    if (m.fine) { const far = W.ctrl && Math.hypot(u.fx - W.ctrl.fx, (u.fy - W.ctrl.fy) * 1.3) > 9, on = W.intent && W.intent.npc === u; if (!far || on) softPlate(c, u.name, x, y, '#fbf5e3', 12.5 * d, on, u === nr && R.keys ? 'Space' : ''); softPlate(c, u.role, x, far && !on ? y : y - 21 * d, '#ffdf9a', 11.5 * d, on); continue; }      // 그림 마을: 멀리 있는 사람은 하는 일만
    softText(c, u.name, x, y, '#fff6e0', 13 * d); softText(c, u.role, x, y - 17 * d, '#ffc85a', 11.5 * d);
  }
  if (!B.on) for (const p of m.portals) {
    const x = ((m.fine ? p.X : p.x * 16 + 8) - ox) * S, y = ((m.fine ? p.Y - 16 - 2 * Math.sin(R.time * 3) : p.y * 16 - 8) - oy) * S; if (x < -200 || y < -50 || x > cw + 200 || y > ch + 50) continue;
    const lock = p.need && !G.s.flags[p.need];
    if (m.fine) softPlate(c, (lock ? '잠김 · ' : '') + p.label + ' →', x, y, lock ? '#ffb3a6' : '#cdf4ff', 12.5 * d); else softText(c, (lock ? '잠김 · ' : '') + p.label, x, y, p.red || lock ? '#ffa596' : '#cdf4ff', 13 * d);
  }
  if (W.mode === 'town') for (const n of W.units) {      // 할 말이 있는 사람과 건네는 말
    if (n.kind !== 'npc') continue; const q = m.fine ? TOWN_K : 1, x = (n.fx * 16 + 8 - ox) * S, y = (n.fy * 16 + 14 - oy - (headTop(n) + 2) * q) * S, k = npcMark(n);
    if (k) softText(c, k, x, y - (m.fine ? 47 : 36) * d + Math.sin(R.time * 5) * (m.fine ? 2.5 * d : 2 * S), k === '?' ? '#9cf0ff' : '#ffd23f', 26 * d); if (n.sayT > 0) softBubble(c, NPCS[n.nid].hi, x, y - ((k ? 66 : 34) + (m.fine ? 12 : 0)) * d, 13 * d, Math.min(1, n.sayT * 4, (3.2 - n.sayT) * 6));
  }
  for (const f of W.texts) {      // 숫자: 튀어나왔다가(pop) 맞은 방향으로 살짝 흘러 오른다
    if (f.t < 0) continue;      // 조금 늦게 뜨는 글자(보상)
    const k = f.t / f.dur, st = TXT_SOFT[f.cls] || TXT_SOFT.dmg;
    const x = ((f.x + .5 + f.ox + (f.vx || 0) * (1 - Math.pow(1 - k, 2)) * .55) * 16 - ox) * S, y = ((f.y + .3) * 16 - oy - (f.cls === 'skill' ? 4 + k * 6 : (1 - Math.pow(1 - k, 2)) * 15)) * S;
    c.globalAlpha = k > .72 ? Math.max(0, (1 - k) / .28) : 1;
    let pop = 1; if (f.pop) { const p = Math.min(1, k / .16); pop = 1 + (1 - p) * .85 + Math.sin(p * 3.14) * .12; }
    softText(c, f.txt, x, y, st[0], st[1] * d, pop);
  }
  c.globalAlpha = 1;
}
const SWAY = { tree: 1, tree2: 1, treeD: 1, pine: .6, pine2: .6, bush: .8, bushD: .8, reed: 1.6 };
function render() {
  const m = W.map, c = R.ctx; if (!m || !c) return;
  if (R.iso !== B.on) { R.iso = B.on; R.fade = 1; camSnap(); }      // 전투가 열리고 닫힐 때 화면을 살짝 어둡게 넘긴다
  if (B.on) isoRender(); else if (m.fine) townRender(m, c); else flatRender(m, c);
  if (R.fade > 0) { c.globalAlpha = R.fade; c.fillStyle = '#f8e8da'; c.fillRect(0, 0, R.cv.width, R.cv.height); c.globalAlpha = 1; R.fade -= R.dt * 3; }
}
function flatRender(m, c) {
  camCalc();
  const S = R.S, cw = R.cv.width, ch = R.cv.height, vw = cw / S, vh = ch / S;
  let ox = R.ox, oy = R.oy, rot = 0;
  if (FEEL.trauma > 0) {      // 감쇠형 흔들림: 세기는 trauma², 방향은 매끄러운 잡음
    const t2 = FEEL.trauma * FEEL.trauma, t = R.time;
    ox += (Math.sin(t * 71) + Math.sin(t * 113 + 1.3)) * .5 * 5.5 * t2; oy += (Math.sin(t * 89 + 2.1) + Math.sin(t * 127 + .7)) * .5 * 5.5 * t2; rot = Math.sin(t * 61 + .4) * .022 * t2;
  }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = m.theme.bg; c.fillRect(0, 0, cw, ch);
  if (rot) { c.translate(cw / 2, ch / 2); c.rotate(rot); c.translate(-cw / 2, -ch / 2); }
  c.transform(S, 0, 0, S, -ox * S, -oy * S);
  const base = c.getTransform();
  const GP = groundOf(m);
  const gx = Math.max(0, ox - 2), gy = Math.max(0, oy - 2), gw = Math.min(m.w * 16 - gx, vw + 5 - (gx - ox)), gh = Math.min(m.h * 16 - gy, vh + 5 - (gy - oy));
  if (GP && gw > 0 && gh > 0) c.drawImage(GP.c, gx * GP.k, gy * GP.k, gw * GP.k, gh * GP.k, gx, gy, gw, gh);
  const y0 = Math.max(0, Math.floor(oy / 16) - 1), y1 = Math.min(m.h - 1, Math.floor((oy + vh) / 16) + 3), x0 = Math.floor(ox / 16) - 2, x1 = Math.floor((ox + vw) / 16) + 2;
  if (m.theme.water) {      // 물결 반짝임
    c.strokeStyle = '#ffffff'; c.lineWidth = .5;
    for (let y = Math.max(0, y0); y <= y1; y++) for (let x = Math.max(0, x0); x <= Math.min(m.w - 1, x1); x++) {
      if (m.tiles[y * m.w + x] !== T_WATER) continue;
      const ph = R.time * 1.3 + x * 2.1 + y * 3.7, a = (Math.sin(ph) + 1) * .2; if (a < .04) continue;
      const wx = x * 16 + 3 + ((x * 7 + y * 13) % 8) + Math.sin(ph * .5) * 1.2, wy = y * 16 + 5 + ((x * 5 + y * 3) % 8);
      c.globalAlpha = a; c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + 1.8, wy - 1, wx + 3.6, wy); c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (GP && GP.pic) { c.fillStyle = 'rgba(30,22,58,.24)'; for (let y = y0; y <= y1; y++) for (const o of m.objs[y]) { if (o.x < x0 || o.x > x1 || o.k === m.wallKey || /portal|bones|mush|reed/.test(o.k)) continue; const rx = /tree|pine|dead/.test(o.k) ? 8 : 6; sEll(c, o.x * 16 + 9, y * 16 + 15.2, rx, rx * .34); c.fill(); } }      // 사물 그림자
  softFx(c, true); softTarget(c);
  const rows = R.rows; for (let y = y0; y <= y1; y++) { if (rows[y]) rows[y].length = 0; else rows[y] = []; }
  for (const u of W.units) { const ry = clamp(Math.round(u.fy), y0, y1); if (u.fx >= x0 - 1 && u.fx <= x1 + 1 && Math.round(u.fy) >= y0 && Math.round(u.fy) <= y1) rows[ry].push(u); }
  for (const u of W.amb || []) { const ry = Math.round(u.fy); if (ry >= y0 && ry <= y1 && u.fx >= x0 && u.fx <= x1) rows[ry].push(u); }
  if (W.pet && W.ctrl && !W.ctrl.dead) { const ry = Math.round(W.pet.y); if (ry >= y0 && ry <= y1) rows[ry].push(W.pet); }
  const O = G.spr.obj, at = Math.floor(R.time * 7), wk = m.wallKey;
  for (let y = y0; y <= y1; y++) {
    const objs = m.objs[y];
    for (let i = 0; i < objs.length; i++) {
      const ob = objs[i]; if (ob.x < x0 || ob.x > x1) continue;
      if (ob.k === wk && GP && GP.pic) { const gy = Math.max(0, y * 16 - 8), gh = tileAt(m, ob.x, y + 1) === T_WALL ? 16 : 24; c.drawImage(GP.c, ob.x * 16 * GP.k, gy * GP.k, 16 * GP.k, gh * GP.k, ob.x * 16, gy, 16, gh); continue; }      // 뒤에 선 것을 가리는 벽: 바닥 그림에서 그 자리를 그대로 덮는다
      let sp = O[ob.k === wk && tileAt(m, ob.x, y + 1) === T_WALL ? wk + 'T' : ob.k]; if (!sp) continue;
      if (sp.length) sp = ob.anim ? sp[at % sp.length] : sp[ob.v || 0];
      const X = ob.x * 16 + 8, Y = y * 16 + 16, sw = SWAY[ob.k];
      if (sw) { c.save(); c.translate(X, Y); c.rotate(Math.sin(R.time * 1.1 + ob.x * .9 + y * .5) * .016 * sw); c.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h); c.restore(); }
      else c.drawImage(sp.c, X - sp.ax, Y - sp.ay, sp.w, sp.h);
      if (ob.k.slice(0, 6) === 'house_') houseFx(c, HFX[ob.k.slice(6)], X, Y, ob.x);
    }
    const us = rows[y]; if (us.length > 1) us.sort((a, b) => (a.fy === undefined ? a.y : a.fy) - (b.fy === undefined ? b.y : b.fy));
    for (const u of us) { if (u.p) softPetDraw(c); else softUnit(c, u); }
  }
  softProj(c); softFx(c, false); softParts(c);
  if (m.dark) { softLight(c, ox, oy); c.setTransform(base); }
  c.setTransform(1, 0, 0, 1, 0, 0);
  softHi(c, ox, oy);
}
