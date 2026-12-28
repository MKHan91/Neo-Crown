/* ================= 03b towns · 그림 한 장으로 된 마을 =================
   마을은 art/t_<마을>.webp 한 장이다. 걸을 수 있는 땅(walk)·사람을 가리는 물건(occ)·원근(sc)은 자리표 ART_META['t_<마을>'] 에 있다(만드는 도구와 뜻은 tools/town.py).
   여기에는 사람 자리와 문, 연기와 불빛만 적는다. 좌표는 모두 그림을 그린 크기(1664×1248)의 px 이고, 게임에서는 단위(한 칸 16)로 바꿔 쓴다.
   칸은 저장·작은 지도·곁에 있는지 볼 때만 쓴다. 걷는 것은 4단위 눈금 위에서 어느 쪽으로든 곧게 걷고, 먼 곳에서는 작아진다. */
const TOWN_V = 88, TOWN_RUN = 1.45, FINE = 4;      // 걷는 빠르기(단위/초), 바로가기로 갈 때는 그 몇 배, 걷는 땅 한 눈
const TOWNS = {      // people: [누구, x, y, {face 보는 쪽, r [막는 자리 가로, 세로, 옆으로], at 말을 걸 때 설 곳}] · exits: 나가는 문(in 은 그 길로 들어왔을 때 서는 곳) · walkers: [누구, 빠르기, 들르는 곳들, 덧붙일 것]
  town: {
    sub: '해가 가장 먼저 뜨는 언덕 마을', entry: [853, 850],
    people: [['chief', 862, 596], ['shop', 1030, 640], ['inn', 668, 650], ['pet', 556, 716], ['smith', 405, 938, { r: [13, 4, 8], at: [470, 962], still: 1 }], ['trainer', 1262, 1140, { r: [9, 4], at: [1212, 1150], still: 1 }], ['board', 945, 660, { obj: 'board' }], ['way', 1018, 1048, { obj: 'way' }]],
    exits: [{ to: 'meadow', x: 1082, y: 1226, r: 13, in: [985, 1125] }],
    walkers: [['dog', 1.05, [[700, 800], [990, 780], [856, 872], [1177, 790], [600, 740], [1080, 1000]]], ['kid', .92, [[720, 820]], { lead: 0 }], ['girl2', .5, [[640, 700], [780, 660], [1080, 690], [1130, 790], [930, 850]]], ['granpa', .26, [[400, 735], [600, 760], [700, 850], [520, 960], [776, 556]]]],
    smoke: [[553, 372, 1], [365, 466, 1.05], [936, 334, .85], [1186, 380, 1], [1408, 506, 1.1]], glow: [[296, 885, 26, '#ff9a3c'], [320, 940, 30, '#ffb45a']], sail: [242, 203, 88], birds: 1
  },
  chorong: {
    sub: '등불이 지지 않는 나무 위 마을', entry: [896, 1033],
    people: [['moss', 592, 996], ['glow', 1121, 775], ['berry', 1342, 1077], ['board', 1046, 1052, { obj: 'board' }], ['way', 821, 1052, { obj: 'way' }]],
    exits: [{ to: 'forest', x: 896, y: 1232, r: 13, in: [896, 1158] }],
    walkers: [['rabbit', .9, [[1033, 1025], [750, 1012], [467, 1121], [317, 1000], [1030, 806], [942, 717], [1190, 850]]], ['rabbit', .8, [[533, 708], [467, 750], [667, 600], [400, 667], [500, 892], [583, 992]]]],
    glow: [[117, 696, 95, '#ffd07a'], [288, 193, 70, '#ffd07a'], [389, 143, 75, '#ffd07a'], [25, 279, 60, '#ffd07a'], [639, 122, 45, '#ffd07a'], [1052, 128, 34, '#ffd07a'], [1280, 146, 50, '#ffd07a'], [1387, 202, 85, '#ffd07a'], [1650, 221, 70, '#ffd07a'], [1563, 642, 75, '#ffd07a']], flies: [[750, 800, 90], [900, 1000, 70], [500, 700, 80], [1150, 900, 70], [1240, 830, 60], [640, 960, 60]], falls: [[826, 566, 632, 22], [752, 656, 724, 14]]
  },
  morugol: {
    sub: '용광로가 식지 않는 골짜기', entry: [717, 967],
    people: [['miner', 667, 942], ['forgem', 1012, 896], ['gem', 733, 871], ['coal', 1254, 958, { face: -1 }], ['board', 842, 1042, { obj: 'board' }], ['way', 1033, 971, { obj: 'way' }]],
    exits: [{ to: 'mine', x: 229, y: 454, r: 12, in: [288, 446] }],
    walkers: [['porter', .42, [[667, 917], [467, 667], [833, 567], [1025, 917], [517, 908], [292, 446], [583, 917], [1208, 996]]]],
    glow: [[821, 321, 60, '#ff8a3a'], [921, 342, 62, '#ff8a3a'], [1021, 358, 60, '#ff8a3a'], [850, 479, 50, '#ff8a3a'], [188, 383, 70, '#ff7a3a'], [754, 308, 30, '#ffb45a'], [1154, 375, 36, '#ffb45a'], [683, 767, 55, '#ffa04a'], [788, 725, 45, '#ffa04a'], [1017, 771, 55, '#ffa04a'], [1098, 804, 55, '#ffa04a']], falls: [[1522, 695, 806, 50], [1468, 200, 264, 18]]
  },
  naru: {
    sub: '안개 위에 떠 있는 호수 마을', entry: [775, 690],
    people: [['ferry', 852, 752], ['fisher', 512, 1042], ['pedlar', 948, 700], ['lake', 433, 498], ['board', 833, 593, { obj: 'board' }]],
    exits: [{ to: 'marsh', x: 408, y: 1229, r: 13, in: [375, 1154] }],
    walkers: [['porter', .42, [[1208, 467], [800, 717], [350, 1017]]], ['lady', .4, [[800, 717], [667, 542], [1000, 708], [1208, 467], [517, 833], [1333, 1108], [350, 1017]]]],
    glow: [[383, 807, 24, '#ffe08a'], [440, 783, 24, '#ffe08a'], [495, 757, 24, '#ffe08a'], [542, 725, 24, '#ffe08a'], [657, 467, 24, '#ffe08a'], [681, 452, 24, '#ffe08a'], [920, 443, 24, '#ffe08a'], [947, 456, 24, '#ffe08a'], [983, 468, 24, '#ffe08a'], [1018, 476, 24, '#ffe08a'], [1038, 688, 24, '#ffe08a'], [1063, 710, 24, '#ffe08a'], [1103, 739, 24, '#ffe08a'], [1157, 768, 24, '#ffe08a'], [1213, 796, 24, '#ffe08a'], [1278, 815, 24, '#ffe08a'], [1345, 825, 24, '#ffe08a']], birds: 1
  },
  haemaru: {
    sub: '별 무늬 광장이 있는 왕의 도시', entry: [854, 825],
    people: [['page', 929, 508, { face: -1 }], ['guard', 771, 504], ['bishop', 500, 638], ['book', 1162, 623, { face: -1 }], ['flower', 188, 843], ['board', 1408, 735, { obj: 'board' }], ['way', 542, 821, { obj: 'way' }]],
    exits: [{ to: 'marsh', x: 88, y: 1227, r: 14, in: [275, 1121] }],
    walkers: [['lady', .4, [[583, 633], [1208, 750], [833, 533], [1417, 800], [500, 833], [733, 883]]], ['porter', .5, [[1600, 765], [1083, 600], [708, 500], [917, 917], [300, 900]]]],
    glow: [[225, 933, 30, '#ffe08a'], [1372, 1062, 34, '#ffe08a']], smoke: [[1212, 184, 1.2], [1622, 224, 1.2]], birds: 1
  },
};
const townPic = id => (TOWNS[id] && ART_META['t_' + id]) || null;
const toUnit = (m, q) => [q[0] / m.P.px, (q[1] - m.P.top) / m.P.px];      // 그림 px → 단위
const feet = u => [u.fx * 16 + 8, u.fy * 16 + 14];
function townScale(m, Y) { const [y0, s0, y1, s1] = m.P.sc; return Math.max(.3, s0 + (Y - y0) * (s1 - s0) / (y1 - y0)); }
const fineAt = (F, X, Y) => { const x = X / FINE | 0, y = Y / FINE | 0; return X >= 0 && Y >= 0 && x < F.w && y < F.h && F.b[y * F.w + x]; };
function fineNear(F, X, Y) {      // 그 자리에서 가장 가까운 걸을 수 있는 눈
  const cx = Math.floor(X / FINE), cy = Math.floor(Y / FINE); let best = -1, bd = 1e9;
  for (let r = 0; r < Math.max(F.w, F.h); r++) {
    if (best >= 0 && r * r > bd) break;
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x += (y === cy - r || y === cy + r) ? 1 : Math.max(1, 2 * r)) if (x >= 0 && y >= 0 && x < F.w && y < F.h && F.b[y * F.w + x]) { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = y * F.w + x; } }
  }
  return best;
}
const fineXY = (F, i) => [(i % F.w + .5) * FINE, ((i / F.w | 0) + .5) * FINE];
function fineClear(F, a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6); for (let i = 1; i < n; i++) if (!fineAt(F, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; }
const _fp = { gen: 0 };
function finePath(m, X0, Y0, X1, Y1) {      // 들를 점들(단위). 여덟 쪽으로 길을 찾은 다음, 곧장 갈 수 있는 데는 곧게 편다
  const F = m.fine, w = F.w, n = w * F.h, s = fineNear(F, X0, Y0), e = fineNear(F, X1, Y1); if (s < 0 || e < 0) return [];
  const end = fineAt(F, X1, Y1) ? [X1, Y1] : fineXY(F, e); if (s === e) return Math.hypot(end[0] - X0, end[1] - Y0) > 1 ? [end] : [];
  if (!_fp.d || _fp.d.length < n) { _fp.d = new Int32Array(n); _fp.p = new Int32Array(n); _fp.g = new Int32Array(n); _fp.gen = 0; }
  const { d, p, g } = _fp, gen = ++_fp.gen, Q = [[s]]; d[s] = 0; p[s] = -1; g[s] = gen; let hit = false;
  for (let c = 0; c < Q.length && !hit; c++) for (const i of Q[c] || []) {      // 걸음 값(곧게 5, 비스듬히 7)마다 줄을 세워 가까운 것부터
    if (d[i] !== c) continue; if (i === e) { hit = true; break; } const x = i % w;
    for (let k = 0; k < 8; k++) {
      const dx = FDX[k], j = i + dx + FDY[k] * w; if (j < 0 || j >= n || x + dx < 0 || x + dx >= w || !F.b[j]) continue; const t = c + (k < 4 ? 5 : 7);
      if (k > 3 && (!F.b[i + dx] || !F.b[i + FDY[k] * w])) continue;      // 모서리를 비집고 지나가지 않는다
      if (g[j] !== gen || t < d[j]) { g[j] = gen; d[j] = t; p[j] = i; (Q[t] || (Q[t] = [])).push(j); }
    }
  }
  if (!hit) return []; const C = [], out = []; for (let i = e; i >= 0; i = p[i]) C.push(fineXY(F, i)); C.reverse(); C[0] = fineAt(F, X0, Y0) ? [X0, Y0] : C[0]; C[C.length - 1] = end;
  for (let a = 0; a < C.length - 1;) { let k = a + 1; while (k + 1 < C.length && fineClear(F, C[a], C[k + 1])) k++; out.push(C[k]); a = k; } return out;
}
const FDX = [1, -1, 0, 0, 1, 1, -1, -1], FDY = [0, 0, 1, -1, 1, -1, 1, -1];
function buildPicTown(m) {
  const T = TOWNS[m.id], P = m.P, F = m.fine = { w: m.w * 16 / FINE, h: m.h * 16 / FINE }, n = F.w * F.h, raw = atob(P.walk); F.b = new Uint8Array(n); for (let i = 0; i < n; i++) F.b[i] = raw.charCodeAt(i >> 3) >> (7 - (i & 7)) & 1;
  m.pic = 't_' + m.id; m.tiles.fill(T_GRASS); const at = q => { const [X, Y] = toUnit(m, q); return { X, Y, fx: (X - 8) / 16, fy: (Y - 14) / 16, x: Math.round((X - 8) / 16), y: Math.round((Y - 14) / 16) }; };
  for (const [id, x, y, o] of T.people) {      // 서 있는 사람 둘레는 비켜 간다
    const q = at([x, y]), s = townScale(m, q.Y), [rx, ry, ox] = (o && o.r) || [7, 3.4]; m.npcs.push(Object.assign({ id }, q, o));
    for (let yy = Math.floor((q.Y - ry * s) / FINE); yy <= (q.Y + ry * s) / FINE; yy++) for (let xx = Math.floor((q.X + (ox || 0) * s - rx * s) / FINE); xx <= (q.X + (ox || 0) * s + rx * s) / FINE; xx++) if (xx >= 0 && yy >= 0 && xx < F.w && yy < F.h) F.b[yy * F.w + xx] = 0;
  }
  m.entry = at(T.entry); const s0 = fineNear(F, m.entry.X, m.entry.Y), seen = new Uint8Array(n), q = [s0]; seen[s0] = 1;      // 들머리에서 닿는 땅만 남긴다
  for (const i of q) { const x = i % F.w; for (let k = 0; k < 4; k++) { const j = i + FDX[k] + FDY[k] * F.w; if (j < 0 || j >= n || x + FDX[k] < 0 || x + FDX[k] >= F.w || seen[j] || !F.b[j]) continue; seen[j] = 1; q.push(j); } } F.b = seen;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) m.solid[y * m.w + x] = fineAt(F, x * 16 + 8, y * 16 + 14) ? 0 : 1;
  m.reach = m.solid.map(v => v ? 0 : 1);
  for (const e of T.exits || []) if (ZONES[e.to] && (!ZONES[e.to].safe || townPic(e.to))) { const q2 = at([e.x, e.y]); m.portals.push(Object.assign({}, e, q2, { label: e.label || ZONES[e.to].name, r: e.r || 12 })); }
  m.occ = P.occ.map(o => { const p = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const L of o.p) { for (let i = 0; i < L.length; i += 2) { const x = L[i], y = L[i + 1]; i ? p.lineTo(x, y) : p.moveTo(x, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } p.closePath(); } return { b: o.b, npc: o.n, polys: o.p, p, x0, y0, x1, y1 }; });
  const r = mulberry32(m.def.seed); m.glint = []; for (const L of P.water || []) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < L.length; i += 2) { x0 = Math.min(x0, L[i]); x1 = Math.max(x1, L[i]); y0 = Math.min(y0, L[i + 1]); y1 = Math.max(y1, L[i + 1]); } for (let i = 0, k = (x1 - x0) * (y1 - y0) / 210; i < k; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (inPoly(L, x, y)) m.glint.push([x, y, r() * 6.3, 1.6 + r() * 2.6]); } }
  m.smoke = (T.smoke || []).map(q => [...toUnit(m, q), q[2] || 1]); m.glowL = (T.glow || []).map(q => [...toUnit(m, q), q[2] / P.px, q[3] || '#ffd98a']); m.sail = T.sail && [...toUnit(m, T.sail), T.sail[2] / P.px]; m.birds = T.birds; m.flies = (T.flies || []).map(q => [...toUnit(m, q), q[2] / P.px]); m.falls = (T.falls || []).map(([x, a, b, w]) => [...toUnit(m, [x, a]), toUnit(m, [x, b])[1], w / P.px]);
}
function inPoly(L, x, y) { let c = false; for (let i = 0, j = L.length - 2; i < L.length; j = i, i += 2) if ((L[i + 1] > y) !== (L[j + 1] > y) && x < (L[j] - L[i]) * (y - L[i + 1]) / (L[j + 1] - L[i + 1]) + L[i]) c = !c; return c; }

/* ---------- 걷기 ---------- */
function townPut(u, x, y) {      // 칸 자리에서 가장 가까운 걸을 수 있는 곳에 세운다
  const F = W.map.fine, X = x * 16 + 8, Y = y * 16 + 14, q = fineAt(F, X, Y) ? [X, Y] : fineXY(F, fineNear(F, X, Y)); u.way = null; u.mv = null; u.fx = (q[0] - 8) / 16; u.fy = (q[1] - 14) / 16; townTile(u);
}
function townTile(u) { const x = Math.round(u.fx), y = Math.round(u.fy), i = y * W.map.w + x; if (x !== u.x || y !== u.y) { freeOcc(u); u.x = x; u.y = y; } if (inMap(x, y) && !W.occ[i]) W.occ[i] = u; }
function townGo(u, X, Y) { const [a, b] = feet(u), L = finePath(W.map, a, b, X, Y); u.way = L.length ? L : null; return !!u.way; }
function wayStep(u, dt, solid) {      // 길을 따라 걷는다. 위아래로는 땅이 누워 보여 조금 천천히, 먼 곳에서는 작아진 만큼 천천히
  const s = townScale(W.map, u.fy * 16 + 14); let left = TOWN_V * (u.v || 1) * s * dt;
  while (left > .001 && u.way.length) {
    const q = u.way[0], [X, Y] = feet(u), dx = q[0] - X, dy = q[1] - Y, d = Math.hypot(dx, dy * 1.22), k = d <= left ? 1 : left / d;
    if (Math.abs(dx) > .6 && Math.abs(dx) > Math.abs(dy) * .22) u.face = dx > 0 ? 1 : -1;
    u.fx += dx * k / 16; u.fy += dy * k / 16; left -= d * k + .0001; u.dist = (u.dist || 0) + d * k / s; if (k === 1) u.way.shift();
  }
  if (!u.way.length) u.way = null; if (solid) townTile(u);
}
function townDoor(u) { const [X, Y] = feet(u), m = W.map; return m.portals.find(p => Math.hypot(p.X - X, (p.Y - Y) * 1.5) < p.r * townScale(m, p.Y)); }
function talkSpot(n) {      // 말을 걸 때 설 곳: 정해 둔 자리, 없으면 바라보는 쪽 앞
  const m = W.map, [X, Y] = feet(n), s = townScale(m, Y), d = (m.npcs.find(q => q.id === n.nid) || {}).at; if (d) return toUnit(m, d); const u = W.ctrl, side = feet(u)[0] < X ? -1 : 1; for (const k of [side, -side]) if (fineAt(m.fine, X + k * 15 * s, Y + 2.5 * s)) return [X + k * 15 * s, Y + 2.5 * s]; return fineXY(m.fine, fineNear(m.fine, X, Y + 8 * s));
}
function townCtl(u) {      // 마을에서 시킨 일을 한다
  const it = W.intent; u.v = (it && it.run) || 1; if (!it) { return; }
  if (it.type === 'move') { if (!it.on) { it.on = 1; townGo(u, it.X == null ? it.x * 16 + 8 : it.X, it.Y == null ? it.y * 16 + 14 : it.Y); } if (!u.way) W.intent = null; return; }
  if (it.type !== 'npc') { W.intent = null; return; }
  const n = it.npc; if (!it.on) { it.on = 1; const [x, y] = talkSpot(n); townGo(u, x, y); } if (u.way) return;
  W.intent = null; u.face = n.fx > u.fx ? 1 : -1; if (!n.isObj && !n.still) n.face = -u.face; uiNpc(n.nid);
}
function townSteer(u, F, X, Y, a0, k, far) {      // 누른 쪽이 막혔으면 좌우로 조금씩 틀어 본다. far 앞까지 트인 쪽을 먼저 골라 길 가장자리를 매끈하게 따라간다. 57도 넘게는 틀지 않아 벽을 마주 보면 멈춘다
  const L = u.slip || 1; for (const n of [far, 0]) for (const w of [0, .33, -.33, .66, -.66, 1, -1]) {
    const a = a0 + w * L, c = Math.cos(a), e = Math.sin(a) * .82; if (!fineAt(F, X + c * k, Y + e * k) || (n && (!fineAt(F, X + c * n, Y + e * n) || !fineClear(F, [X, Y], [X + c * n, Y + e * n])))) continue;
    if (w < 0) u.slip = -L; return [X + c * k, Y + e * k];
  }
  return null;
}
function townKeys(u, dx, dy, dt) {      // 방향키: 누르는 쪽으로. 길이 비스듬하면 길을 따라간다
  const m = W.map, F = m.fine, [X, Y] = feet(u), s = townScale(m, Y), k = TOWN_V * s * dt, nx = X + dx * k, ny = Y + dy * k * .82; if (W.auto) W.auto = false;
  if (!u.keyGo) { u.way = null; W.intent = null; u.keyGo = 1; } if (dx) u.face = dx;
  const n = W.units.find(v => v.kind === 'npc' && Math.hypot(feet(v)[0] - nx, (feet(v)[1] - ny) * 1.6) < 13 * s); if (n && (feet(n)[0] - X) * dx + (feet(n)[1] - Y) * dy > 0 && !IN.npcLock && !(fineAt(F, nx, ny))) { IN.npcLock = true; W.intent = null; uiNpc(n.nid); return; }
  const q = townSteer(u, F, X, Y, Math.atan2(dy, dx), k, 14 * s); if (!q) return;
  u.dist = (u.dist || 0) + Math.hypot(q[0] - X, q[1] - Y) / s; u.fx = (q[0] - 8) / 16; u.fy = (q[1] - 14) / 16; u.keyT = .12; townTile(u); onArrive(u);
}
function townPick(X, Y) {      // 눌린 곳의 사람. 없으면 그 집에 사는 사람
  const m = W.map, px = R.dpr / R.S; let best = null, bd = 1e9;      // px: 화면 1px 이 몇 단위인가. 작은 화면에서도 손끝만큼은 눌린다
  for (const u of W.units) { if (u.kind !== 'npc') continue; const [x, y] = feet(u), s = townScale(m, y), h = u.spr.h * s, d = Math.hypot(X - x, (Y - (y - h * .45)) * .6); if (Math.abs(X - x) < Math.max(11 * s, 22 * px) && Y > y - h - 30 * px && Y < y + Math.max(6, 12 * px) && d < bd) { bd = d; best = u; } }
  if (best) return best; const o = m.occ.find(q => q.npc && X > q.x0 && X < q.x1 && Y > q.y0 && Y < q.y1 && q.polys.some(L => inPoly(L, X, Y))); return o ? W.units.find(u => u.nid === o.npc) || null : null;
}
function townTap(tx, ty) { const u = W.ctrl, X = tx * 16, Y = ty * 16, n = townPick(X, Y); if (!u || u.dead) return; if (n) { W.intent = { type: 'npc', npc: n }; sfx('ui'); return; } W.intent = { type: 'move', X, Y }; const F = W.map.fine, q = fineAt(F, X, Y) ? [X, Y] : fineXY(F, fineNear(F, X, Y)); fx('mark', (q[0] - 8) / 16, (q[1] - 14) / 16 + .375, { dur: .35 }); }

/* ---------- 길 안내 ---------- */
function townNear(r) { const u = W.ctrl; let n = null, bd = r; if (u) for (const v of W.units) if (v.kind === 'npc') { const d = Math.hypot(v.fx - u.fx, (v.fy - u.fy) * 1.4); if (d < bd) { bd = d; n = v; } } return n; }      // 바로 곁의 사람
function townPlaces() { const m = W.map; return W.units.filter(u => u.kind === 'npc').map(n => ({ id: n.nid, n, name: n.name, role: n.role })).concat(m.portals.map(p => ({ id: '→' + p.to, p, name: p.label, role: '나가는 길' }))); }      // 이 마을의 갈 곳. 단추와 지도의 번호가 이 순서다
function townVisit(q) {      // 그곳까지 뛰어간다. 가는 중에 한 번 더 고르면 바로 그 앞에 선다
  const u = W.ctrl, it = W.intent; if (!q || !u || u.dead || W.leap) return; const [X, Y] = q.n ? talkSpot(q.n) : [q.p.X, q.p.Y];
  if (it && it.q === q.id && u.way) { W.leap = 1; fadeTo(() => { W.leap = 0; if (!W.map || !W.map.fine) return; townPut(u, (X - 8) / 16, (Y - 14) / 16); W.intent = q.n ? { type: 'npc', npc: q.n } : null; setupPet(); camSnap(); if (q.p) usePortal(q.p); }); return; }
  sfx('ui'); W.intent = q.n ? { type: 'npc', npc: q.n, run: TOWN_RUN, q: q.id } : { type: 'move', X, Y, run: TOWN_RUN, q: q.id };
}
function townZoom(z) { const m = W.map, lo = Math.max(R.cv.width / (m.w * 16), R.cv.height / (m.h * 16)) / R.S0; G.s.opt.tz = +clamp(z, Math.min(lo, 1), 1.5).toFixed(3); G.dirty = true; }      // 두 손가락·휠. 마을 그림 밖이 보일 만큼은 줄지 않는다
const townZ = () => (G.s && G.s.opt.tz) || (R.h >= R.w ? .76 : .82);      // 마을에서 보는 배율: 전투와 들판보다 조금 멀리

/* ---------- 오가는 사람들 ---------- */
function townAmb() {
  const m = W.map; W.amb = [];
  for (const [who, v, spots, o] of TOWNS[m.id].walkers || []) {
    const P = spots.map(q => toUnit(m, q)), k = ri(0, P.length - 1), spr = who === 'dog' || who === 'rabbit' ? G.spr.mon[who] : softNpc(who); if (!spr) continue;
    W.amb.push(mkUnit(Object.assign({ side: 'npc', kind: 'npc', spr, clip: who, v, spots: P, wait: Math.random() * 3, fx: (P[k][0] - 8) / 16, fy: (P[k][1] - 14) / 16 }, o)));
  }
  for (const u of W.amb) { if (u.lead != null) { const L = W.amb[u.lead]; u.lead = L; u.fx = L.fx - 1; u.fy = L.fy; } const [X, Y] = feet(u); if (!fineAt(m.fine, X, Y)) { const q = fineXY(m.fine, fineNear(m.fine, X, Y)); u.fx = (q[0] - 8) / 16; u.fy = (q[1] - 14) / 16; } u.x = Math.round(u.fx); u.y = Math.round(u.fy); }
}
function townWalker(u, dt) {
  u.anim += dt; if (u.way) wayStep(u, dt); u.x = Math.round(u.fx); u.y = Math.round(u.fy);
  if (u.lead) { u.wait -= dt; const L = u.lead, d = Math.hypot(L.fx - u.fx, L.fy - u.fy); if (u.wait <= 0 && d > 2.2) { u.wait = .45; const [x, y] = feet(L); townGo(u, x - L.face * 12, y); } else if (d <= 1.6 && u.way && !L.way) { u.way = null; u.face = L.fx > u.fx ? 1 : -1; } return; }      // 아이는 강아지를 쫓아다닌다
  if (u.way) return; if (u.wait > 0) { u.wait -= dt; return; }
  const [X, Y] = feet(u), P = u.spots.filter(q => Math.hypot(q[0] - X, q[1] - Y) > 20), q = P[ri(0, P.length - 1)]; u.wait = u.v > 1 ? .6 + Math.random() * 1.8 : 2 + Math.random() * 5; if (q) townGo(u, q[0] + (Math.random() - .5) * 8, q[1] + (Math.random() - .5) * 5);
}

function townChat(dt) {      // 가까이 가면 돌아보고 한마디 건넨다
  const c = W.ctrl; if (!c) return; let near = null, bd = 4.6;
  for (const u of W.units) { if (u.kind !== 'npc' || u.isObj) continue; if (u.sayT > 0) u.sayT -= dt; if (u.hush > 0) u.hush -= dt; const d = Math.hypot(u.fx - c.fx, (u.fy - c.fy) * 1.4); if (d < bd) { bd = d; near = u; } }
  if (!near) return; if (!near.still) { const dx = c.fx - near.fx; if (Math.abs(dx) > .8) near.face = dx > 0 ? 1 : -1; } if (!(near.hush > 0) && NPCS[near.nid].hi && !UI.stack.length && !STY.on) { near.sayT = 3.2; near.hush = 24; }
}

/* ---------- 그리기 ---------- */
function occBase(o, X) { if (typeof o.b === 'number') return o.b; let i = clamp(Math.floor((X - o.x0) / FINE), 0, o.b.length - 1); for (let k = 0; k < o.b.length && o.b[i] <= 0; k++) i = clamp(i + (k % 2 ? k + 1 : -k - 1), 0, o.b.length - 1); return o.b[i]; }
function townPicture(c, m, sx, sy, sw, sh) {      // 그림의 한 자리. 아직 안 왔으면 자리표에 든 작은 그림을 늘려 깔아 둔다
  const a = picOf(m.pic); let im = a && a.im; if (!im) { im = tinyPic(m, m.P.tiny); if (!im) return; }
  const k = im.naturalWidth / (m.w * 16), x = Math.max(0, sx), y = Math.max(0, sy), w = Math.min(m.w * 16, sx + sw) - x, h = Math.min(m.h * 16, sy + sh) - y; if (w > 0 && h > 0) c.drawImage(im, x * k, y * k, w * k, h * k, x, y, w, h);
}
function townCover(c, m, X, Y, h, s) {      // 이 사람보다 앞에 있는 물건을 그 위에 다시 그린다
  const x0 = X - 15 * s, x1 = X + 15 * s, y0 = Y - (h + 9) * s, y1 = Y + 3 * s; let on = false;
  for (const o of m.occ) {
    if (o.x1 < X - 8 * s || o.x0 > X + 8 * s || o.y1 < y0 || o.y0 > y1 || occBase(o, clamp(X, o.x0, o.x1)) <= Y) continue;
    c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip(); c.clip(o.p); townPicture(c, m, x0, y0, x1 - x0, y1 - y0); c.restore(); on = true;
  }
  return on;
}
function townSail(c, X, Y, r) {      // 돌아가는 풍차 날개
  c.save(); c.translate(X, Y); c.rotate(R.time * .55); c.lineJoin = 'miter';
  for (let i = 0; i < 4; i++) {
    c.rotate(1.5708); const a = r * .2, w = r * .2; c.fillStyle = 'rgba(255,246,226,.72)'; c.fillRect(a, -w * .3, r - a, w); c.strokeStyle = '#2a1c1e'; c.lineWidth = r * .022; c.strokeRect(a, -w * .3, r - a, w); c.beginPath(); c.moveTo(0, 0); c.lineTo(r, 0); c.lineWidth = r * .035; c.stroke(); c.lineWidth = r * .014; c.beginPath(); for (let k = 1; k < 6; k++) { const x = a + (r - a) * k / 6; c.moveTo(x, -w * .3); c.lineTo(x, w * .7); } c.moveTo(a, w * .35); c.lineTo(r, w * .35); c.stroke();
  }
  sEll(c, 0, 0, r * .07, r * .07); c.fillStyle = '#8a4a2e'; c.fill(); c.lineWidth = r * .022; c.stroke(); c.restore();
}
function townUnder(c, m, ox, oy, vw, vh) {      // 사람 발밑에 깔리는 움직임: 물결, 연기, 불빛, 풍차, 새
  const t = R.time, see = (x, y, r) => x > ox - r && x < ox + vw + r && y > oy - r && y < oy + vh + r;
  c.strokeStyle = '#ffffff'; for (const [x, y, p, w] of m.glint) { if (!see(x, y, 6)) continue; const q = t * 1.2 + p, a = Math.sin(q); if (a < .1) continue; const s = townScale(m, y); c.globalAlpha = a * .55; c.lineWidth = .55 * s; c.beginPath(); c.moveTo(x - w * s + Math.sin(q * .5), y); c.quadraticCurveTo(x, y - 1.1 * s, x + w * s, y); c.stroke(); } c.globalAlpha = 1;
  if (m.sail && see(m.sail[0], m.sail[1], 50)) townSail(c, ...m.sail);
  if (m.birds) { c.strokeStyle = 'rgba(60,40,60,.7)'; for (let i = 0; i < 6; i++) { const span = m.w * 16 + 160, x = (t * 11 + i * 9 + (i % 3) * 6 + (i > 3 ? 330 : 0)) % span - 80, y = 34 + (i % 3) * 7 + Math.abs((i % 4) - 1.5) * 4 + Math.sin(t * .5 + i) * 3, f = Math.sin(t * 7 + i * 1.7) * 1.6; if (!see(x, y, 8)) continue; c.lineWidth = .8; c.beginPath(); c.moveTo(x - 4, y - f); c.quadraticCurveTo(x - 1.6, y - 1.4 - f * .3, x, y); c.quadraticCurveTo(x + 1.6, y - 1.4 - f * .3, x + 4, y - f); c.stroke(); } }
  c.strokeStyle = '#ffffff'; for (const [x, y0, y1, w] of m.falls) if (see(x, y0, 40)) for (let i = 0; i < 9; i++) { const k = (t * .9 + i * .37) % 1, X = x + ((i * .618) % 1 - .5) * w, Y = y0 + (y1 - y0) * k; c.globalAlpha = Math.sin(k * 3.14) * .8; c.lineWidth = w * .05 + .2; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Math.min(y1, Y + (y1 - y0) * .2)); c.stroke(); } c.globalAlpha = 1;      // 폭포
  c.save(); c.globalCompositeOperation = 'lighter'; for (const [x, y, r, col] of m.glowL) if (see(x, y, r)) { c.globalAlpha = .26 + .08 * Math.sin(t * 7 + x) + .06 * Math.sin(t * 16.3 + y); sGlow(c, x, y, r, col, .8); } c.restore();
  const u = W.ctrl; if (u && u.way && W.intent && W.intent.on) { let [x, y] = feet(u), k = 9 - (t * 26) % 9; for (const q of u.way) { const D = Math.hypot(q[0] - x, q[1] - y); for (; k < D; k += 9) { const X = x + (q[0] - x) * k / D, Y = y + (q[1] - y) * k / D, s = townScale(m, Y); sEll(c, X, Y, 2.5 * s, 1.4 * s); c.fillStyle = 'rgba(58,44,62,.7)'; c.fill(); sEll(c, X, Y - .25 * s, 1.8 * s, .95 * s); c.fillStyle = '#ffe08a'; c.fill(); } k -= D; [x, y] = q; } }      // 가는 길: 발밑의 점들
  for (const p of m.portals) {      // 나가는 길: 바닥에 번지는 빛
    if (!see(p.X, p.Y, 30)) continue; const s = townScale(m, p.Y), lock = p.need && !G.s.flags[p.need], col = lock ? '255,150,130' : '255,246,190';
    for (let i = 0; i < 2; i++) { const k = (t * .5 + i * .5) % 1; c.globalAlpha = (1 - k) * .8; sEll(c, p.X, p.Y, (5 + 9 * k) * s, (2.2 + 4 * k) * s); c.strokeStyle = 'rgba(' + col + ',1)'; c.lineWidth = 1.1 * s; c.stroke(); } c.globalAlpha = .4; sEll(c, p.X, p.Y, 8 * s, 3.4 * s); c.fillStyle = 'rgba(' + col + ',.9)'; c.fill(); c.globalAlpha = 1;
  }
}
function townOver(c, m, ox, oy, vw, vh) {      // 사람 위로 지나가는 것: 굴뚝 연기, 반딧불
  const t = R.time; for (const [x, y, r] of m.smoke) for (let i = 0; i < 6; i++) { const k = (t * .13 + i / 6 + x * .013) % 1; c.globalAlpha = Math.sin(k * 3.1416) * .5; c.fillStyle = '#fffaf0'; sEll(c, x + k * 12 * r + Math.sin(t * .8 + i * 2 + x) * 2 * k, y - k * 24 * r, (1.3 + k * 4.6) * r, (1.1 + k * 3.8) * r); c.fill(); }
  c.save(); c.globalCompositeOperation = 'lighter'; for (let j = 0; j < m.flies.length; j++) { const [x, y, r] = m.flies[j]; for (let i = 0; i < 5; i++) { const a = t * (.25 + i * .06) + i * 2.1 + j * 1.3, q = .5 + .5 * Math.sin(t * 2.1 + i * 1.9 + j); c.globalAlpha = q * .9; sGlow(c, x + Math.cos(a) * r, y + Math.sin(a * 1.4) * r * .5, 2.6, '#ffe89a', .95); } } c.restore(); c.globalAlpha = 1;
}
function townRender(m, c) {
  camCalc(); const S = R.S, cw = R.cv.width, ch = R.cv.height, vw = cw / S, vh = ch / S, ox = R.ox, oy = R.oy;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.lineJoin = 'round'; c.lineCap = 'round'; c.fillStyle = m.theme.bg; c.fillRect(0, 0, cw, ch); c.transform(S, 0, 0, S, -ox * S, -oy * S);
  townPicture(c, m, ox - 1, oy - 1, vw + 2, vh + 2); const mh = m.h * 16, un = oy + vh - mh; if (un > 0) { c.save(); c.translate(0, mh * 2); c.scale(1, -1); townPicture(c, m, ox - 1, mh - un - 1, vw + 2, un + 1.5); c.restore(); }      // 바로가기 줄 뒤로 비치는 그림 아래쪽은 뒤집어 이어 그린다
  townUnder(c, m, ox, oy, vw, vh); softFx(c, true);
  const L = W.units.concat(W.amb || []); if (W.pet && W.ctrl && !W.ctrl.dead) L.push(W.pet); L.sort((a, b) => (a.p ? a.y : a.fy) - (b.p ? b.y : b.fy));
  for (const u of L) {
    const [X, Y] = u.p ? [u.x * 16 + 8, u.y * 16 + 13.6] : feet(u), s = townScale(m, Y); if (X < ox - 40 || X > ox + vw + 40 || Y < oy - 10 || Y > oy + vh + 70) continue;
    c.save(); c.translate(X, Y); c.scale(s, s); c.translate(-X, -Y); const body = () => { if (u.p) softPetDraw(c); else softUnit(c, u); }; body(); c.restore(); if (townCover(c, m, X, Y, u.p ? 14 : u.spr.h, s) && u === W.ctrl) { c.save(); c.globalAlpha = .34; c.translate(X, Y); c.scale(s, s); c.translate(-X, -Y); body(); c.restore(); }      // 집이나 나무 뒤로 가도 주인공은 비쳐 보인다
  }
  softFx(c, false); softParts(c); townOver(c, m, ox, oy, vw, vh); c.setTransform(1, 0, 0, 1, 0, 0); softHi(c, ox, oy);
}
