/* ================= 사선 시점 시험판 =================
   본편 game.js 뒤에 붙여, 그리는 함수와 누른 자리를 읽는 함수만 바꿔 끼운다. 전투 규칙은 본편 그대로다.
   요령: 그리는 동안만 유닛·효과의 좌표를 "사선 화면에서의 자리"로 바꿔 두면 본편의 그리기 함수를 고치지 않고 쓸 수 있다.
   shortcut: 높이는 보이기만 하고 명중·사거리·이동 비용에는 영향이 없다. 본편에 넣기로 하면 04b_battle 에서 다룬다. */
const TW = 26, TH = 15, HZ = 9, BS = 4, FLOOR = -5, ZTOP = 8;      // 칸 너비·높이, 한 층 높이(아트 px), 굽는 배율, 섬 밑바닥 층, 가장 높은 층
const ISO = { m: null, H: null, tex: null, wall: null, base: null, occ: null, falls: [], bx: 0, by: 0, pan: { x: 0, y: 0 }, lx: null, ly: 0, tap: { x: 0, y: 0 }, deco: null };
const isoP = (x, y, z) => [(x - y) * TW / 2, (x + y) * TH / 2 - z * HZ];

/* ---------- 시험용 지도: 폭포가 떨어지는 언덕과 그 앞의 풀밭 ---------- */
const ISO_RECT = { x0: 6, y0: 6, x1: 14, y1: 14 };
const ISO_IN = ['444433333', '444332233', '443322223', '333222222', '332222222', '222222222', '222222222', '222222221', '222222211'];      // 전장 안의 층. 이웃 칸과는 한 층까지만 차이 나고, 앞쪽일수록 낮아서 뒤 칸을 가리지 않는다
function isoHeight(x, y) {
  const r = ISO_RECT;
  if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return +ISO_IN[y - r.y0][x - r.x0];
  const river = x === 16 || x === 17;
  if (y <= 4) return river ? 6 : (y <= 2 ? 7 : 6) - (x >= 12 && x < 16 && y === 4 ? 1 : 0) + (x <= 3 && y <= 3 ? 1 : 0);
  if (x <= 4) return Math.max(2, (y < 11 ? 7 : (y < 14 ? 5 : (y < 17 ? 3 : 2))) - (x === 4 ? 1 : 0));
  if (river) return 1;
  if (y === 5) return x <= 9 ? 5 : (x <= 11 ? 4 : 3);
  if (x === 5) return y < 11 ? 5 : (y < 14 ? 3 : 2);
  if (x >= 18) return y < 8 ? 4 : (y < 13 ? 2 : 1);
  if (y >= 17) return x < 9 ? 1 : 0;
  return x === 15 ? (y < 9 ? 3 : (y < 13 ? 2 : 1)) : 1;
}
ZONES.iso = { name: '이슬 초원 · 사선 시점', theme: 'iso', w: 21, h: 21, bgm: 'field', seed: 4242 };
THEMES.iso = Object.assign({}, THEMES.meadow, { grass: ['#86bb55', '#6fa546', '#a6d267'], grass2: ['#7ab04e', '#639a40', '#97c55c'], path: ['#dcbd87', '#c09d68', '#efd6a6'], water: ['#3f9fd8', '#2b7fbd', '#8fdcf4'], bg: '#bfe3ee', night: 0 });
MAP_BUILD.iso = (m, rng) => {
  const w = m.w, set = (x, y, t, solid) => { m.tiles[y * w + x] = t; if (solid) m.solid[y * w + x] = 1; };
  for (let y = 0; y < m.h; y++) for (let x = 0; x < w; x++) set(x, y, rng() < .3 ? T_GRASS2 : T_GRASS);
  for (let y = 0; y < m.h; y++) for (const x of [16, 17]) set(x, y, T_WATER, 1);
  for (const [x, y] of [[9, 20], [9, 19], [10, 19], [10, 18], [10, 17], [10, 16], [10, 15], [10, 14], [10, 13], [10, 12], [11, 12], [11, 11], [12, 11], [13, 11], [14, 11], [15, 11], [18, 11], [19, 11], [20, 11]]) set(x, y, T_PATH);
  for (const x of [16, 17]) { set(x, 11, T_WOOD); m.solid[11 * w + x] = 0; }
  const O = (k, L) => { for (const [x, y] of L) addObj(m, x, y, k, 1); };
  O('tree', [[1, 1], [4, 2], [7, 1], [11, 2], [14, 1], [1, 6], [2, 10], [19, 2], [3, 14], [20, 17]]); O('tree2', [[2, 3], [5, 0], [9, 3], [13, 3], [3, 8], [20, 5], [1, 13], [19, 20]]); O('pine2', [[0, 4], [3, 0], [8, 0], [12, 0], [0, 8], [18, 0], [20, 0], [1, 17]]);
  O('bush', [[6, 4], [12, 5], [4, 6], [18, 6], [20, 9], [5, 12], [18, 13], [12, 18], [6, 17]]); O('rock', [[8, 11], [13, 10], [15, 6], [4, 10], [19, 14], [14, 18]]); O('stump', [[12, 14], [19, 8]]);
  m.entry = { x: 10, y: 13 };
};

/* ---------- 절벽 바위결 ---------- */
function isoWall(seed) {
  const U = 21 * 16, V = (ZTOP - FLOOR) * HZ, c = mkCanvas(U * BS, V * BS), g = c.getContext('2d'), r = mulberry32(seed); g.scale(BS, BS); g.lineJoin = 'round';
  g.fillStyle = '#6e5746'; g.fillRect(0, 0, U, V);
  const cols = ['#b89b7a', '#a88b6b', '#c6ab88', '#9c8064', '#b0927a'];
  for (let v = -2, row = 0; v < V; row++) {      // 층층이 쌓인 바위: 위는 밝고 아래 모서리는 어둡다
    const hh = 4 + r() * 3.4;
    for (let u = -6 - r() * 8; u < U + 4;) {
      const ww = 6 + r() * 11, j = () => (r() - .5) * 1.3, col = shade(cols[Math.floor(r() * cols.length)], 1.02 - v / V * .3);
      const p = [u + .4 + j() * .4, v + .4 + j(), u + ww * .5, v + .2 + j(), u + ww - .4, v + .4 + j(), u + ww - .4 + j() * .4, v + hh - .5, u + ww * .5, v + hh - .3 + j() * .5, u + .4, v + hh - .5];
      sPoly(g, p, 1.3); g.fillStyle = col; g.fill();
      g.save(); g.clip(); g.fillStyle = 'rgba(255,240,205,.3)'; g.fillRect(u, v - 1, ww, 2.1); g.fillStyle = 'rgba(56,34,40,.26)'; g.fillRect(u, v + hh - 1.6, ww, 2.4); g.fillRect(u + ww - 1.5, v, 1.6, hh);
      if (r() < .35) sLine(g, [u + ww * (.25 + r() * .4), v + .6, u + ww * (.3 + r() * .3), v + hh * .5, u + ww * (.25 + r() * .5), v + hh], 'rgba(66,46,42,.5)', .35);
      g.restore(); u += ww;
    }
    v += hh;
  }
  for (let i = 0; i < 70; i++) sGlow(g, r() * U, r() * V, 6 + r() * 14, r() < .5 ? '#4b3547' : '#ffe6b8', .1 + r() * .12);
  for (let i = 0; i < 26; i++) sGlow(g, r() * U, r() * V, 4 + r() * 7, '#6f9a45', .2 + r() * .2);
  return c;
}

/* ---------- 바닥과 절벽 굽기 ---------- */
const isoZ = (x, y) => (x < 0 || y < 0 || x >= ISO.m.w || y >= ISO.m.h) ? FLOOR : ISO.H[y * ISO.m.w + x];      // 칸 윗면의 층(물은 조금 낮다)
function isoDia(c, x, y, z, i) {      // 칸 윗면 마름모. i: 안으로 들인 양(음수면 이웃과 겹쳐 이음매를 감춘다)
  const [X, Y] = isoP(x, y, z), k = TH / TW; c.beginPath(); c.moveTo(X, Y + i * k * 1.4); c.lineTo(X + TW / 2 - i * 1.4, Y + TH / 2); c.lineTo(X, Y + TH - i * k * 1.4); c.lineTo(X - TW / 2 + i * 1.4, Y + TH / 2); c.closePath();
}
function isoTile(g, x, y) {
  const m = ISO.m, z = isoZ(x, y), t = m.tiles[y * m.w + x], r = mulberry32(x * 131 + y * 977 + 5), water = t === T_WATER, wood = t === T_WOOD, grass = t === T_GRASS || t === T_GRASS2;
  const A = isoP(x, y + 1, z), Bt = isoP(x + 1, y + 1, z), C = isoP(x + 1, y, z), K = TW / 32, L = TH / 32, top = isoP(x, y, z);
  for (const s of [0, 1]) {      // 0: 왼쪽 앞면(+y), 1: 오른쪽 앞면(+x, 그늘)
    const nx = x + s, ny = y + 1 - s, zn = isoZ(nx, ny), drop = (z - zn) * HZ, P0 = s ? C : A, edge = zn === FLOOR; if (drop < .1) continue;
    const sx = s ? -K : K, u0 = (s ? y : x) * 16;
    g.save(); g.transform(sx, L, 0, 1, P0[0], P0[1]); g.beginPath(); g.rect(-.3, -.3, 16.6, drop + .5); g.clip();
    if (water || (wood && !edge)) {      // 폭포, 다리의 널 옆면
      if (wood) { const q = g.createLinearGradient(0, 3, 0, drop); q.addColorStop(0, '#173f66'); q.addColorStop(1, '#3489c2'); g.fillStyle = q; g.fillRect(-.3, 0, 16.6, drop + .5); g.fillStyle = '#7a5233'; g.fillRect(-.3, -.3, 16.6, 3.2); g.fillStyle = '#5b3a22'; for (const u of [1.5, 13]) g.fillRect(u, 0, 1.6, drop); }
      else { const q = g.createLinearGradient(0, 0, 0, drop); q.addColorStop(0, '#8fdcf4'); q.addColorStop(.25, '#5cb9e6'); q.addColorStop(1, edge ? 'rgba(214,238,244,0)' : '#bfeefa'); g.fillStyle = q; g.fillRect(-.3, -.3, 16.6, drop + .5); if (!ISO.falls.some(f => f.x === x && f.y === y && f.s === s)) ISO.falls.push({ x, y, s, z, drop, edge }); }
    } else {
      g.drawImage(ISO.wall, Math.max(0, u0 - .3) * BS, (ZTOP - z) * HZ * BS, 16.6 * BS, (drop + .5) * BS, -.3, -.3, 16.6, drop + .5);
      g.fillStyle = s ? 'rgba(44,34,88,.42)' : 'rgba(255,214,140,.1)'; g.fillRect(-.3, -.3, 16.6, drop + .5);
      let q = g.createLinearGradient(0, 0, 0, 4.5); q.addColorStop(0, 'rgba(38,30,40,.5)'); q.addColorStop(1, 'rgba(38,30,40,0)'); g.fillStyle = q; g.fillRect(-.3, 0, 16.6, 4.5);
      if (edge) { q = g.createLinearGradient(0, drop * .25, 0, drop); q.addColorStop(0, 'rgba(208,234,242,0)'); q.addColorStop(1, 'rgba(208,234,242,1)'); g.fillStyle = q; g.fillRect(-.3, 0, 16.6, drop + .5); }
      else { q = g.createLinearGradient(0, drop - 5, 0, drop); q.addColorStop(0, 'rgba(34,24,48,0)'); q.addColorStop(1, 'rgba(34,24,48,.42)'); g.fillStyle = q; g.fillRect(-.3, drop - 5, 16.6, 5.5); }
    }
    g.restore();
  }
  g.save(); isoDia(g, x, y, z, -.35); g.clip();
  g.save(); g.transform(K, L, -K, L, top[0], top[1]); g.drawImage(ISO.tex, (x * 16 - 1) * GS, (y * 16 - 1) * GS, 18 * GS, 18 * GS, -1, -1, 18, 18);
  if (!water) {
    g.fillStyle = z > 2 ? 'rgba(255,246,190,' + Math.min(.16, (z - 2) * .035) + ')' : 'rgba(40,60,110,' + (2 - z) * .06 + ')'; g.fillRect(-1, -1, 18, 18);
    for (let k = 1; k <= 3; k++) {      // 왼쪽 위에서 드는 햇빛: 높은 칸의 그림자가 오른쪽 아래로 눕는다
      const e = Math.min(1, (isoZ(x - k, y) - z) * .5 - (k - 1)); if (x - k < 0 || e <= .02) continue;
      g.fillStyle = 'rgba(38,44,96,.26)'; g.fillRect(-1, -1, e * 16 + 1, 18); break;
    }
    for (const [dx, dy] of [[-1, 0], [0, -1]]) if (x + dx >= 0 && y + dy >= 0 && isoZ(x + dx, y + dy) > z + .1) { const q = dx ? g.createLinearGradient(0, 0, 5, 0) : g.createLinearGradient(0, 0, 0, 5); q.addColorStop(0, 'rgba(30,26,62,.42)'); q.addColorStop(1, 'rgba(30,26,62,0)'); g.fillStyle = q; g.fillRect(-1, -1, 18, 18); }
  }
  g.restore(); g.restore();
  if (water) return;
  for (const s of [0, 1]) {      // 아래로 떨어지는 모서리: 풀이 바위 위로 늘어진다
    if (isoZ(x + s, y + 1 - s) > z - .1) continue; const P0 = s ? C : A, dir = s ? -1 : 1;
    if (grass) for (let i = 0; i <= 9; i++) {
      const k = i / 9, X = P0[0] + dir * k * TW / 2, Y = P0[1] + k * TH / 2, len = 1 + r() * 2.5; sEll(g, X, Y + len * .35, 1.15, len * .75); g.fillStyle = shade(s ? '#5f9440' : '#74a949', .92 + r() * .14); g.fill();
    }
    sLine(g, [P0[0], P0[1], Bt[0], Bt[1]], wood ? '#d9a870' : (grass ? (s ? 'rgba(190,226,120,.55)' : 'rgba(226,246,150,.85)') : 'rgba(255,236,190,.8)'), .7);
  }
  if (grass) {
    const n = r() < .6 ? 1 + (r() < .4 ? 1 : 0) : 0;
    for (let i = 0; i < n; i++) { const [X, Y] = isoP(x + .2 + r() * .65, y + .2 + r() * .65, z); for (const d of [-1.4, 0, 1.4]) { g.beginPath(); g.moveTo(X + d * .4, Y); g.quadraticCurveTo(X + d * .6, Y - 2, X + d * 1.2, Y - 3 - (d ? 0 : 1)); g.strokeStyle = d ? 'rgba(86,136,54,.9)' : 'rgba(178,218,104,.95)'; g.lineWidth = .6; g.stroke(); } }
    if (r() < .2) for (let i = 0; i < 2; i++) { const [X, Y] = isoP(x + .2 + r() * .6, y + .2 + r() * .6, z), fc = ['#ffffff', '#ffd86a', '#ff9fc0', '#cfc0ff'][Math.floor(r() * 4)]; sLine(g, [X, Y, X, Y - 2.2], '#5f9440', .45); for (let k = 0; k < 5; k++) { sEll(g, X + Math.cos(k * 1.257), Y - 2.8 + Math.sin(k * 1.257) * .8, .75, .7); g.fillStyle = fc; g.fill(); } sEll(g, X, Y - 2.8, .55, .5); g.fillStyle = '#f0a832'; g.fill(); }
  }
  for (const ob of m.objs[y]) if (ob.x === x) { const [X, Y] = isoP(x + .5, y + .5, z), rx = /tree|pine/.test(ob.k) ? 11 : 7; g.save(); isoDia(g, x, y, z, -.35); g.clip(); sEll(g, X + rx * .3, Y + 1.4, rx, rx * .5, .3); g.fillStyle = 'rgba(38,44,96,.3)'; g.fill(); g.restore(); }
}
function isoBake(m) {
  ISO.m = m; ISO.falls = []; ISO.H = new Float32Array(m.w * m.h);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const t = m.tiles[y * m.w + x]; ISO.H[y * m.w + x] = t === T_WATER ? isoHeight(x, y) - .35 : (t === T_WOOD ? 2 : isoHeight(x, y)); }
  const flat = Object.assign({}, m, { tiles: m.tiles.map(t => t === T_GRASS || t === T_GRASS2 ? 99 : t), objs: m.objs.map(() => []) }); bakeGroundSoft(flat); ISO.tex = flat.groundS;      // 풀 포기와 꽃은 눕지 않게 따로 심는다
  ISO.wall = isoWall(77);
  ISO.bx = -m.h * TW / 2 - 24; ISO.by = -ZTOP * HZ - 10;
  const bw = (m.w + m.h) * TW / 2 + 48, bh = (m.w + m.h) * TH / 2 - FLOOR * HZ - ISO.by + 16;
  ISO.base = mkCanvas(bw * BS, bh * BS); const g = ISO.base.getContext('2d'); g.scale(BS, BS); g.translate(-ISO.bx, -ISO.by); g.lineJoin = g.lineCap = 'round';
  for (let d = 0; d < m.w + m.h - 1; d++) for (let x = Math.max(0, d - m.h + 1); x <= Math.min(m.w - 1, d); x++) isoTile(g, x, d - x);
  const r = mulberry32(9);      // 섬 밑을 감싸는 구름
  for (let i = 0; i < 60; i++) { const k = r(), s = r() < .5, [X, Y] = s ? isoP(k * m.w, m.h, FLOOR) : isoP(m.w, k * m.h, FLOOR); sGlow(g, X, Y - 2 + r() * 10, 12 + r() * 14, '#e6f4f7', .8); }
  ISO.occ = {}; const A = ISO_RECT;      // 유닛을 가릴 수 있는 솟은 칸은 유닛 뒤에 한 번 더 그린다
  for (let y = A.y0; y <= Math.min(m.h - 1, A.y1 + 2); y++) for (let x = A.x0; x <= Math.min(m.w - 1, A.x1 + 2); x++) {
    const z = isoZ(x, y); if (z <= Math.min(isoZ(x - 1, y), isoZ(x, y - 1), isoZ(x - 1, y - 1)) + .3) continue;
    const [X, Y] = isoP(x, y, z), drop = Math.max(0, z - Math.min(isoZ(x + 1, y), isoZ(x, y + 1))) * HZ, ox = X - TW / 2 - 2, oy = Y - 6, w = TW + 4, h = TH + drop + 10, c = mkCanvas(w * BS, h * BS), q = c.getContext('2d');
    q.scale(BS, BS); q.translate(-ox, -oy); q.lineJoin = q.lineCap = 'round'; isoTile(q, x, y); ISO.occ[y * m.w + x] = { c, ox, oy, w, h };
  }
  const sky = ISO.sky = mkCanvas(8, 256), sg = sky.getContext('2d'), q = sg.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#7fc0e6'); q.addColorStop(.45, '#c4e6f0'); q.addColorStop(1, '#e9f4ee'); sg.fillStyle = q; sg.fillRect(0, 0, 8, 256);
  const cl = ISO.cloud = mkCanvas(256, 96), cg = cl.getContext('2d'); for (let i = 0; i < 26; i++) { const k = r(); sGlow(cg, 40 + k * 176, 58 - Math.sin(k * 3.14) * 22 * r(), 16 + r() * 20, '#ffffff', .5); }
}

/* ---------- 카메라와 누른 자리 ---------- */
camCalc = function (snap) {
  const d = R.dpr, I = insets(), r = ISO_RECT, vw = (R.w - I.l - I.r) * d, vh = (R.h - I.t - I.b) * d;
  const W0 = (r.x1 - r.x0 + r.y1 - r.y0 + 2) * TW / 2, H0 = (r.x1 - r.x0 + r.y1 - r.y0 + 2) * TH / 2 + 34, fit = Math.min(vw / (W0 * .93), vh / H0) / R.S0, k = snap ? 1 : Math.min(1, R.dt * 6);
  R.Z += (clamp(fit, .6, 1.5) - R.Z) * k; const S = R.S = R.S0 * R.Z * (1 + FEEL.punch * .035);
  const C = isoP((r.x0 + r.x1 + 1) / 2, (r.y0 + r.y1 + 1) / 2, 3), mx = Math.max(0, (W0 - vw / S) / 2 + 8), my = Math.max(0, (H0 - vh / S) / 2 + 8), pan = ISO.pan;
  if (IN.drag) { if (ISO.lx != null) { pan.x -= (IN.lx - ISO.lx) * d / S; pan.y -= (IN.ly - ISO.ly) * d / S; } ISO.lx = IN.lx; ISO.ly = IN.ly; }
  else { ISO.lx = null; const f = B.focus; if (f) { const P = isoP(f.x, f.y, 3); pan.x += (P[0] - C[0] - pan.x) * k; pan.y += (P[1] - C[1] - pan.y) * k; } }
  pan.x = clamp(pan.x, -mx - (IN.drag ? 30 : 0), mx + (IN.drag ? 30 : 0)); pan.y = clamp(pan.y, -my - (IN.drag ? 30 : 0), my + (IN.drag ? 30 : 0));
  R.ox = C[0] + pan.x - R.cv.width / S / 2 - (I.l - I.r) / 2 * d / S; R.oy = C[1] + pan.y - R.cv.height / S / 2 - (I.t - I.b) / 2 * d / S;
};
screenToTile = function (cx, cy) {      // 앞에 있는 칸부터 본다: 높은 칸이 뒤 칸을 가리면 보이는 쪽이 눌린다
  const q = R.cv.getBoundingClientRect(), ax = (cx - q.left) * R.dpr / R.S + R.ox, ay = (cy - q.top) * R.dpr / R.S + R.oy, m = ISO.m; ISO.tap = { x: ax, y: ay };
  const inv = z => { const a = ax / TW, b = (ay + z * HZ) / TH; return { x: b + a, y: b - a }; };
  for (let d = m.w + m.h - 2; d >= 0; d--) for (let x = Math.max(0, d - m.h + 1); x <= Math.min(m.w - 1, d); x++) {
    const p = inv(isoZ(x, d - x)); if (Math.floor(p.x) === x && Math.floor(p.y) === d - x) return p;
    const f = inv(isoZ(x, d - x)), fx = f.x - x, fy = f.y - (d - x);      // 앞면(절벽)을 누르면 그 위 칸으로 친다
    if ((fx >= 1 || fy >= 1) && Math.abs(ax - (x - (d - x)) * TW / 2) < TW / 2) { const [X, Y] = isoP(x + .5, d - x + .5, isoZ(x, d - x)), low = Math.min(isoZ(x + 1, d - x), isoZ(x, d - x + 1)), dy = ay - Y - (TH / 2 - Math.abs(ax - X) * TH / TW); if (dy >= 0 && dy < (isoZ(x, d - x) - low) * HZ - 1) return { x: x + .5, y: d - x + .5 }; }
  }
  return inv(2);
};
pickBattle = pickUnitAt = function (tx, ty) {      // 몸을 눌러도 그 유닛. 앞에 선 유닛이 먼저다
  const a = unitAt(Math.floor(tx), Math.floor(ty)), ok = u => u && !u.dead && !u.off, T = ISO.tap; if (ok(a)) return a;
  const free = B.reach && B.sel && B.mode !== 'skill' && B.reach.d[Math.floor(ty) * B.reach.w + Math.floor(tx)] > 0;
  return W.units.filter(ok).sort((p, q) => q.x + q.y - p.x - p.y).find(u => { const [X, Y] = isoUnitAt(u), h = u.spr.h, w = u.spr.big ? 12 : 6.5; return Math.abs(T.x - X) < w && T.y < Y + 3 && T.y > Y - h * (free && u.kind === 'cmd' ? .45 : .9) - (u.fly ? 5 : 0); }) || null;
};

/* ---------- 그리는 동안만 좌표를 사선 화면으로 바꾼다 ---------- */
function isoLift(u) {      // 유닛이 선 층. 층이 다른 칸으로 옮길 때는 뛰어오르고 뛰어내린다
  const z1 = isoZ(u.x, u.y), v = u.mv; if (!v) return z1; const z0 = isoZ(v.fx, v.fy), k = clamp(v.t / v.dur, 0, 1);
  return z0 + (z1 - z0) * k + (z0 !== z1 ? Math.sin(k * 3.1416) * (.45 + .55 * Math.abs(z1 - z0)) : 0);
}
function isoUnitAt(u) { return isoP(u.fx + .5, u.fy + .5, isoLift(u)); }
function isoFace(u) {
  let d = 0; if (u.mv) d = (u.x - u.mv.fx) - (u.y - u.mv.fy); else if (u.act) d = (u.act.tx - u.x) - (u.act.ty - u.y);
  else { let b = null, bd = 99; for (const o of W.units) if (!o.dead && !o.off && o.side !== u.side) { const q = cheb(o.x, o.y, u.x, u.y); if (q < bd) { bd = q; b = o; } } if (b) { d = (b.x - u.x) - (b.y - u.y); if (Math.abs(d) < 2 && u._if) d = 0; } }      // 쉴 때는 가장 가까운 적을 본다
  if (d) u._if = sgn(d); return u._if || (u._if = u.face);
}
function isoAnchor(x, y) {      // 조각·글자는 화면 위에서 움직이므로, 처음 생긴 칸만큼만 옮겨 준다. x, y: 칸 중심 기준 자리
  let b = null, bd = 9; for (const u of W.units) { if (u.off) continue; const dx = Math.abs(x - u.fx - .5), dy = y - u.fy - .5; if (dx < .95 && dy > -3 && dy < .8) { const s = dx + Math.abs(dy) * .4; if (s < bd) { bd = s; b = u; } } }
  const tx = b ? b.fx : Math.floor(x), ty = b ? b.fy : Math.floor(y), P = b ? isoUnitAt(b) : isoP(tx + .5, ty + .5, isoZ(clamp(tx, 0, ISO.m.w - 1), clamp(ty, 0, ISO.m.h - 1)));
  return [P[0] / 16 - tx - .5, (P[1] - 4) / 16 - ty - .5];
}
function isoSwap() {
  const undo = [], put = (o, v) => { const old = {}; for (const k in v) old[k] = o[k]; undo.push([o, old]); Object.assign(o, v); };
  const spot = (x, y) => { const [X, Y] = isoP(x + .5, y + .5, isoZ(Math.round(x), Math.round(y))); return [(X - 8) / 16, (Y - 12) / 16]; };
  const pos = new Map(); for (const u of W.units) pos.set(u, isoUnitAt(u));
  for (const f of W.fx) {
    const [x, y] = spot(f.x, f.y), v = { x, y }; if (f.x2 != null) [v.x2, v.y2] = spot(f.x2, f.y2);
    if (f.face != null) { if (!f._if) { const s = W.units.find(u => u.act && Math.abs(u.act.tx - f.x) < 1.5 && Math.abs(u.act.ty - f.y) < 1.5); f._if = s ? s._if || f.face : f.face; } v.face = f._if; }
    put(f, v);
  }
  for (const p of W.parts) { if (!p._o) p._o = isoAnchor(p.x, p.y); put(p, { x: p.x + p._o[0], y: p.y + p._o[1] }); }
  for (const t of W.texts) { if (!t._o) t._o = isoAnchor(t.x + .5, t.y + .5); put(t, { x: t.x + t._o[0], y: t.y + t._o[1] }); }
  for (const p of W.proj) {      // 화살·마법탄: 던진 층에서 맞는 층까지, 활은 포물선으로
    const tx = p.t && !p.t.dead ? p.t.fx : p.lx, ty = p.t && !p.t.dead ? p.t.fy : p.ly, left = Math.hypot(tx + .5 - p.x, ty + .35 - p.y); if (!p._d) { p._d = Math.max(.5, left); p._z = isoZ(p.src.x | 0, p.src.y | 0); }
    const k = clamp(1 - left / p._d, 0, 1), z = p._z + (isoZ(Math.round(tx), Math.round(ty)) - p._z) * k, arc = p.kind === 'arrow' ? p._d * 2.6 : p._d * .8, [X, Y0] = isoP(p.x, p.y + .15, z), Y = Y0 - 7 - Math.sin(k * 3.1416) * arc;
    const vx = (Math.cos(p.ang) - Math.sin(p.ang)) * TW / 2, vy = (Math.cos(p.ang) + Math.sin(p.ang)) * TH / 2 - (isoZ(Math.round(tx), Math.round(ty)) - p._z) / p._d * HZ - Math.cos(k * 3.1416) * 3.1416 * arc / p._d;
    put(p, { x: X / 16, y: Y / 16, ang: Math.atan2(vy, vx) });
  }
  for (const u of W.units) {
    const [X, Y] = pos.get(u), v = { fx: (X - 8) / 16, fy: (Y - 12) / 16, face: isoFace(u), kx: (u.kx - u.ky) * TW / 32, ky: (u.kx + u.ky) * TH / 32, _d: Math.ceil(u.fx + u.fy - .01) };
    if (u.kdx || u.kdy) { v.kdx = sgn((u.kdx || 0) - (u.kdy || 0)) || u._if; v.kdy = ((u.kdx || 0) + (u.kdy || 0)) * .5; }
    if (u.act) { const dx = u.act.tx - u.x, dy = u.act.ty - u.y, L = Math.max(1, Math.abs(dx - dy)); put(u.act, { tx: u.x + clamp((dx - dy) / L, -1, 1), ty: u.y + clamp((dx + dy) / (L * 2), -.6, .6) }); }
    put(u, v);
  }
  return () => { for (let i = undo.length; i--;) Object.assign(undo[i][0], undo[i][1]); };
}

/* ---------- 칸 표시 ---------- */
function isoMarks() {      // 칸 번호 → [채움, 테두리, 굵기, 예고 표시]
  const M = new Map(), w = ISO.m.w, t = R.time, add = (x, y, f, s, lw, mark) => { const i = y * w + x; if (!M.has(i)) M.set(i, []); M.get(i).push([f, s, lw || .5, mark]); }; if (!B.on) return M;
  const u = B.sel, Q = B.reach;
  if (B.threat && !B.threat.m.dead) for (const p of B.threat.tiles) add(p.x, p.y, 'rgba(255,70,70,.22)');
  if (u && Q && B.mode !== 'skill' && B.phase === 'player' && !W.auto) { const mc = moveCost(u), pu = .5 + .5 * Math.sin(t * 4); for (const i of Q.list) { const d = Q.d[i]; if (!d) continue; const strong = u.tick - d * mc >= ATK_COST; add(i % w, (i / w) | 0, strong ? 'rgba(40,104,255,' + (.42 + .08 * pu).toFixed(2) + ')' : 'rgba(40,104,255,.2)', strong ? 'rgba(214,236,255,.9)' : 'rgba(200,226,255,.4)', .6); } }
  if (B.mode === 'skill' && B.skTiles) { const self = B.sk.tgt !== 'enemy', pu = .5 + .5 * Math.sin(t * 6); for (const p of B.skTiles) add(p.x, p.y, self ? 'rgba(255,200,90,' + (.3 + .14 * pu).toFixed(2) + ')' : 'rgba(255,160,60,.2)', self ? 'rgba(255,230,160,.8)' : null); }
  for (const cs of W.casts) { const pu = .5 + .5 * Math.sin(t * 7); for (const p of cs.tiles) add(p.x, p.y, 'rgba(255,50,50,' + (.28 + .2 * pu).toFixed(2) + ')', 'rgba(255,120,120,.95)', .8, 5 + pu * 2); }
  return M;
}
function isoGround(c, x, y, L) {      // 전장 격자와 표시. 층마다 제 높이에 얹는다
  const r = ISO_RECT, z = isoZ(x, y); if (B.on && x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) {
    isoDia(c, x, y, z, .15); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = .4; c.stroke();
    const e = (a, b) => { sLine(c, [...a, ...b], 'rgba(60,34,20,.45)', 1.7); sLine(c, [...a, ...b], 'rgba(255,226,140,.95)', .8); };
    if (x === r.x0) e(isoP(x, y, z), isoP(x, y + 1, z)); if (y === r.y0) e(isoP(x, y, z), isoP(x + 1, y, z)); if (x === r.x1) e(isoP(x + 1, y, z), isoP(x + 1, y + 1, z)); if (y === r.y1) e(isoP(x, y + 1, z), isoP(x + 1, y + 1, z));
  }
  for (const [f, s, lw, mk] of L || []) {
    isoDia(c, x, y, z, .9); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); }
    if (mk) { const [X, Y] = isoP(x + .5, y + .5, z), a = mk * .8, b = a * TH / TW; sLine(c, [X - a, Y, X + a, Y], 'rgba(255,226,170,.85)', .9); sLine(c, [X, Y - b, X, Y + b], 'rgba(255,226,170,.85)', .9); }
  }
}
function isoRings(c, u) {      // 고른 유닛·노리는 적 표시(바꾼 좌표로 부른다)
  const t = R.time, px = u.fx * 16 + 8, py = u.fy * 16 + 13, big = u.spr.big, ring = (col, rr, lw, dash) => { const pu = 1 + .08 * Math.sin(t * 8); if (dash) c.setLineDash([2.2, 1.6]); sEll(c, px, py, (big ? 13 : 8.4) * pu * rr, (big ? 6.6 : 4.4) * pu * rr); c.strokeStyle = 'rgba(20,10,30,.6)'; c.lineWidth = lw + 1; c.stroke(); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); c.setLineDash([]); };
  if (B.phase === 'player' && !W.auto) { if (B.mode === 'skill' && B.skT) { if (B.skT.includes(u)) ring('#ff5a5a', 1.1, 1.3); } else if (B.hl) { if (B.hl.now.includes(u)) ring('#ff6464', 1, 1.1); else if (B.hl.move.includes(u)) ring('#ffb070', .92, .8, true); } }
  if (B.phase === 'enemy' && B.cur === u) ring('#ff8a8a', 1.05, 1); if (B.sel === u) ring('#ffd23f', 1, 1.3);
}
function isoFalls(c) {      // 폭포 물줄기와 물보라
  const t = R.time; for (const f of ISO.falls) {
    const P0 = f.s ? isoP(f.x + 1, f.y, f.z) : isoP(f.x, f.y + 1, f.z), K = TW / 32, L = TH / 32; c.save(); c.transform(f.s ? -K : K, L, 0, 1, P0[0], P0[1]); c.beginPath(); c.rect(0, 0, 16, f.drop); c.clip();
    for (let i = 0; i < 9; i++) { const u = (i * 7.3 + f.x * 3 + f.y) % 16, k = (t * (.9 + (i % 3) * .2) + i * .37) % 1, y = k * (f.drop + 16) - 16; c.globalAlpha = f.edge ? .5 * (1 - k) : .75; c.fillStyle = i % 3 ? '#ffffff' : '#c9f2fd'; c.fillRect(u, y, .7 + (i % 2) * .7, 9 + (i % 4) * 3); }
    c.restore(); if (f.edge) continue;
    for (let i = 0; i < 6; i++) { const k = (t * 1.2 + i / 6) % 1, X = P0[0] + (f.s ? -1 : 1) * TW / 2 * ((i * .37 + .1) % 1), Y = P0[1] + TH / 2 * ((i * .37 + .1) % 1) + f.drop; c.globalAlpha = (1 - k) * .75; sEll(c, X, Y - k * 5, 2 + k * 4, 1.5 + k * 2.6); c.fillStyle = '#f2fcff'; c.fill(); }
  }
  c.globalAlpha = 1;
}

/* ---------- 한 장면 그리기 ---------- */
render = function () {
  const m = W.map, c = R.ctx; if (!m || !c || m.id !== 'iso') return; if (ISO.m !== m) isoBake(m);
  camCalc(); const S = R.S, cw = R.cv.width, ch = R.cv.height, vw = cw / S, vh = ch / S, t = R.time; let ox = R.ox, oy = R.oy;
  if (FEEL.trauma > 0) { const q = FEEL.trauma * FEEL.trauma; ox += (Math.sin(t * 71) + Math.sin(t * 113 + 1.3)) * 2.4 * q; oy += (Math.sin(t * 89 + 2.1) + Math.sin(t * 127 + .7)) * 2.4 * q; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.lineJoin = c.lineCap = 'round'; c.drawImage(ISO.sky, 0, 0, cw, ch);
  c.setTransform(S, 0, 0, S, -ox * S, -oy * S);
  for (let i = 0; i < 7; i++) { const w = 130 + i * 18, x = ((i * 137 + t * (2 + i * .5)) % 760) - 440, y = -120 + (i * 83) % 420; c.globalAlpha = .75; c.drawImage(ISO.cloud, x, y, w, w * .375); } c.globalAlpha = 1;
  c.drawImage(ISO.base, ISO.bx, ISO.by, ISO.base.width / BS, ISO.base.height / BS);
  const M = isoMarks(), back = isoSwap();
  try {
    isoFalls(c); c.strokeStyle = '#ffffff'; c.lineWidth = .6;
    for (let y = 0; y < m.h; y++) for (const x of [16, 17]) { if (m.tiles[y * m.w + x] !== T_WATER) continue; const ph = t * 1.6 + x * 2.1 + y * 3.7, a = (Math.sin(ph) + 1) * .28; if (a < .05) continue; const [X, Y] = isoP(x + .3 + ((x * 7 + y * 5) % 4) / 10, y + ((t * .35 + (x * 3 + y * 7) * .13) % 1), isoZ(x, y)); c.globalAlpha = a; c.beginPath(); c.moveTo(X - 2, Y); c.quadraticCurveTo(X, Y - 1, X + 2, Y); c.stroke(); } c.globalAlpha = 1;      // 물결
    const night = FEEL.dark > .01, lit = u => B.on && !u.off && u.kind !== 'npc', O = G.spr.obj, by = []; for (const u of W.units) (by[clamp(u._d, 0, m.w + m.h)] = by[u._d] || []).push(u);
    const fxs = W.fx, unders = fxs.filter(f => f.under || f.type === 'crack'); W.fx = unders; softFx(c, true); W.fx = fxs;
    for (let d = 0; d < m.w + m.h - 1; d++) {
      for (let x = Math.max(0, d - m.h + 1); x <= Math.min(m.w - 1, d); x++) { const y = d - x, i = y * m.w + x, oc = ISO.occ[i]; if (oc) c.drawImage(oc.c, oc.ox, oc.oy, oc.w, oc.h); isoGround(c, x, y, M.get(i)); }
      for (let x = Math.max(0, d - m.h + 1); x <= Math.min(m.w - 1, d); x++) for (const ob of m.objs[d - x]) {
        if (ob.x !== x) continue; let sp = O[ob.k]; if (!sp) continue; if (sp.length) sp = sp[ob.v || 0]; const [X, Y] = isoP(x + .5, d - x + .5, isoZ(x, d - x)); if (X < ox - 40 || X > ox + vw + 40) continue;
        c.save(); c.translate(X, Y + 2.5); c.rotate(Math.sin(t * 1.1 + x * .9 + d * .5) * .016 * (SWAY[ob.k] || 0)); c.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h); c.restore();
      }
      if (by[d] && !night) for (const u of by[d].sort((a, b) => a.fy - b.fy)) { if (B.on && !u.dead) isoRings(c, u); softUnit(c, u); }
    }
    if (night) { c.fillStyle = 'rgba(8,6,24,' + FEEL.dark.toFixed(3) + ')'; c.fillRect(ox - 40, oy - 40, vw + 80, vh + 80); softFx(c, true); W.units.filter(lit).sort((a, b) => a._d - b._d).forEach(u => softUnit(c, u)); }
    const s = B.sel; if (s && !s.dead && B.on) { const ay = s.fy * 16 + 14 - s.spr.h - 9 + Math.sin(t * 6) * 1.2, ax = s.fx * 16 + 8; sPoly(c, [ax - 2.8, ay - 2.4, ax + 2.8, ay - 2.4, ax, ay + 1.4], .6); c.fillStyle = '#ffd23f'; c.fill(); c.strokeStyle = 'rgba(27,21,38,.85)'; c.lineWidth = .5; c.stroke(); }
    softProj(c); softFx(c, false); softParts(c);
    c.globalAlpha = 1; for (let i = 0; i < 18; i++) { const k = (t * .05 + i * .37) % 1, X = ox + ((i * 97.3 + t * 3) % (vw + 20)) - 10, Y = oy + vh * (1 - k) + Math.sin(t + i) * 5; c.globalAlpha = Math.sin(k * 3.14) * .7; sEll(c, X, Y, .6, .6); c.fillStyle = '#fffbe0'; c.fill(); } c.globalAlpha = 1;      // 햇빛에 떠다니는 꽃가루
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'lighter'; c.drawImage(vSpr('isoSun', 64, 64, g => { const q = g.createRadialGradient(6, 0, 0, 6, 0, 62); q.addColorStop(0, 'rgba(255,222,150,.34)'); q.addColorStop(1, 'rgba(255,222,150,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), 0, 0, cw, ch); c.globalCompositeOperation = 'source-over';
    softHi(c, ox, oy);
  } finally { back(); }
};

/* ---------- 시험판 시작: 저장하지 않고, 끝나면 처음부터 다시 ---------- */
loadLocal = () => null; saveGame = cloudInit = () => { };
artParty = s => ((s && s.cmd) || []).map(c => artName(c.cls, c.tier, c.who));
function isoStart() {
  const cls = ['inf', 'pike', 'arc', 'mage'], s = freshSave('한별', cls[0]);
  s.cmd = cls.map((k, i) => { const c = freshCmd(['한별', '도윤', '서아', '지호'][i], k, 20); autoAlloc(c); skAuto(c); const st = calcStats(c); c.hp = st.maxHp; c.mp = st.maxMp; return c; });
  s.inv = { hp1: 10, hp2: 10, mp1: 10 }; s.story = Object.fromEntries(STORY.map(x => [x.id, 1])); s.tips = { battle: 1, srpg: 1, auto: 1 }; s.seen = { iso: 1 }; s.map = 'iso'; s.x = 10; s.y = 13;
  G.s = s; W.units = []; Promise.all(artParty(s).map(artFetch)).then(() => {
    startGame(false); if (ISO.m !== W.map) isoBake(W.map); ISO.pan = { x: 0, y: 0 };
    const mon = [['kingblob', 11, 7], ['leafsw', 13, 9], ['acorn', 9, 8], ['bee', 13, 7]].map(([id, x, y]) => { const u = monUnit(id, 17); place(u, x, y); u.ai.home = { x, y }; W.units.push(u); return u; });
    battleStart(mon[0], { rect: ISO_RECT, title: '전투 개시', sub: '사선 시점 시험판' });
  });
}
showTitle = isoStart; const isoBoot0 = boot; boot = () => isoBoot0({});      // 새 판이 올라와 다시 열려도 늘 전투부터
battleEnd = win => { uiTurnBanner(win ? '승리!' : '전투 끝', '곧 처음부터 다시 시작합니다', 'start'); setTimeout(isoStart, 2200); };
