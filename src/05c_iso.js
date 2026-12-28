/* ================= 05c iso · 전투는 사선 시점으로 =================
   전투가 벌어진 자리 둘레를 지도에서 잘라, 나무·길·물·벽은 그대로 두고 높낮이를 입혀 비스듬히 내려다본다. 마을과 필드는 05 의 위에서 보는 시점 그대로다.
   요령: 그리는 동안만 유닛·효과의 좌표를 "사선 화면에서의 자리"로 바꿔 두면(isoSwap) 05·05b 의 그리기 함수를 그대로 쓸 수 있다.
   shortcut: 높이는 보이기만 하고 명중·사거리·이동 비용에는 영향이 없다. 규칙에 넣으려면 04b 에서 isoZ 를 읽는다. */
const TW = 26, TH = 15, HZ = 9, BS = 4, FLOOR = -6, ZTOP = 10, ISO_PAD = 7;      // 칸 너비·높이, 한 층 높이(아트 px), 굽는 배율, 밑바닥 층, 가장 높은 층, 전장 둘레로 더 보여 줄 칸
const ISO = { m: null, rect: null, x0: 0, y0: 0, w: 0, h: 0, H: null, look: null, gp: null, lip: null, rock: null, rockOf: null, base: null, occ: {}, falls: [], waters: [], bx: 0, by: 0, pan: { x: 0, y: 0 }, tap: { x: 0, y: 0 } };
const isoP = (x, y, z) => [(x - y) * TW / 2, (x + y) * TH / 2 - z * HZ];
const ISO_LOOK = {      // 지역마다: 땅 색(없으면 05 와 같은 색), 바위 색 다섯과 틈, 하늘 셋과 안개, 햇빛, 높낮이의 세기
  meadow: { th: { grass: ['#86bb55', '#6fa546', '#a6d267'], grass2: ['#7ab04e', '#639a40', '#97c55c'], path: ['#dcbd87', '#c09d68', '#efd6a6'], water: ['#3f9fd8', '#2b7fbd', '#8fdcf4'] }, rock: ['#b89b7a', '#a88b6b', '#c6ab88', '#9c8064', '#b0927a'], gap: '#6e5746', sky: ['#7fc0e6', '#c4e6f0', '#e9f4ee'], mist: '#d0eaf2', sun: 'rgba(255,222,150,', rise: 1 },
  forest: { th: { grass: ['#5d9a50', '#4b8544', '#7cb662'], grass2: ['#548f4a', '#44793e', '#70a95a'], path: ['#bda576', '#a08a5e', '#d2bd90'], water: ['#3a86b4', '#2c6a94', '#74bede'] }, rock: ['#92866c', '#80755d', '#a0947a', '#736952', '#897f6a'], gap: '#4c4437', sky: ['#4a8c93', '#8fc0ae', '#c4dfc6'], mist: '#b9d8c4', sun: 'rgba(236,246,170,', rise: 1.1 },
  marsh: { th: { grass: ['#628a63', '#517553', '#7ba07c'], grass2: ['#78724f', '#645f42', '#8d8762'], path: ['#93875f', '#7b714e', '#aa9e76'], water: ['#3c7a7d', '#2f6265', '#6fb0ab'] }, rock: ['#77725f', '#696453', '#858069', '#5e5a4a', '#716c5b'], gap: '#3d3a2f', sky: ['#4b6d73', '#7b9c98', '#a3bbb0'], mist: '#9ab3a9', rise: .5 },
  mine: { rock: ['#6c6682', '#5e5873', '#7a7492', '#544f68', '#66607b'], gap: '#2c2838', sky: ['#0b0912', '#15121c', '#1c1826'], mist: '#15121c', rise: .8 },
  citadel: { rock: ['#5a5f7a', '#51566f', '#656a87', '#4a4f67', '#585d76'], gap: '#282b3d', brick: 1, sky: ['#0a0914', '#121124', '#1a1930'], mist: '#121124', rise: .7 },
  abyss: { rock: ['#4f4678', '#463e6b', '#5a5088', '#3e365f', '#4b4272'], gap: '#1e1836', brick: 1, sky: ['#070510', '#0f0a1f', '#1a1232'], mist: '#0f0a1f', rise: .7 }
};

/* ---------- 높낮이: 뒤는 높고 앞은 낮게, 길과 물과 벽은 지도 그대로 ---------- */
function isoHeights(m, r) {
  const { x0, y0, w, h } = ISO, H = ISO.H = new Float32Array(w * h), n = noiseGrid(mulberry32(m.def.seed + r.x0 * 131 + r.y0 * 977), w, h, 3.2), rise = ISO.look.rise, mid = (r.x0 + r.x1 + r.y0 + r.y1) / 2, half = (r.x1 - r.x0 + r.y1 - r.y0) / 2;
  const at = (x, y) => (y - y0) * w + x - x0, tile = i => m.tiles[(y0 + ((i / w) | 0)) * m.w + x0 + i % w], wet = t => t === T_WATER, inR = (x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const i = at(x, y), back = Math.max(r.x0 - x, r.y0 - y, 0), front = Math.max(x - r.x1, y - r.y1, 0), t = tile(i); let z = 2.4 + rise * ((mid - x - y) / half * 1.2 + (n[i] - .5) * 2.4);
    if (back) z += rise * Math.min(4.5, .5 + back); if (front) z -= t === T_PATH || t === T_CARPET ? Math.min(3, front) : Math.min(3, 1 + front);
    H[i] = clamp(Math.round(z), 0, ZTOP - 4);
  }
  for (let k = 0, on = true; on && k < 80; k++) {      // 전장 안과 물가의 이웃 칸은 한 층까지만 차이 나고, 이어진 물은 한 높이고, 앞 칸은 바로 뒤 칸보다 높지 않다(뒤에 선 유닛이 가리지 않게)
    on = false; const low = (i, z) => { if (H[i] > z) { H[i] = z; on = true; } };
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const i = at(x, y), t = wet(tile(i)); if (x > r.x0 && y > r.y0 && x <= r.x1 + 2 && y <= r.y1 + 2) low(i, H[i - w - 1]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (a < x0 || b < y0 || a >= x0 + w || b >= y0 + h) continue; const j = at(a, b); if (t) low(i, H[j]); else if (wet(tile(j)) || (inR(x, y) && inR(a, b))) low(i, H[j] + 1); }
    }
  }
  for (let i = 0; i < w * h; i++) if (wet(tile(i))) H[i] -= .5;
  for (let i = 0; i < w * h; i++) if (tile(i) === T_WALL) { const x = x0 + i % w, y = y0 + ((i / w) | 0); H[i] += (x < r.x0 || y < r.y0) && x <= r.x1 && y <= r.y1 ? 3 + (n[i] > .5 ? 1 : 0) : .9; }      // 뒤쪽 벽은 높이 솟고, 전장 안과 앞쪽 벽은 낮춰 시야를 틔운다
}

/* ---------- 절벽 바위결 ---------- */
function isoWall(L, th) {
  const U = 32 * 16, V = (ZTOP - FLOOR) * HZ, c = mkCanvas(U * BS, V * BS), g = c.getContext('2d'), r = mulberry32(77); g.scale(BS, BS); g.lineJoin = 'round';
  const pic = th && picTile(g, 'c_' + th); if (pic) { g.fillStyle = pic; g.fillRect(0, 0, U, V); const q = g.createLinearGradient(0, 0, 0, V); q.addColorStop(0, 'rgba(24,18,44,0)'); q.addColorStop(1, 'rgba(24,18,44,.36)'); g.fillStyle = q; g.fillRect(0, 0, U, V); return c; }      // 그림으로 된 절벽
  g.fillStyle = L.gap; g.fillRect(0, 0, U, V);
  for (let v = L.brick ? 0 : -2, row = 0; v < V; row++) {      // 층층이 쌓인 바위(성채는 반듯한 벽돌): 위는 밝고 아래 모서리는 어둡다
    const hh = L.brick ? HZ / 2 : 4 + r() * 3.4;
    for (let u = L.brick ? -(row % 2) * 5 : -6 - r() * 8; u < U + 4;) {
      const ww = L.brick ? 10 : 6 + r() * 11, q = L.brick ? .3 : 1.3, j = () => (r() - .5) * q, col = shade(L.rock[Math.floor(r() * L.rock.length)], 1.02 - v / V * .3);
      sPoly(g, [u + .4 + j() * .4, v + .4 + j(), u + ww * .5, v + .2 + j(), u + ww - .4, v + .4 + j(), u + ww - .4 + j() * .4, v + hh - .5, u + ww * .5, v + hh - .3 + j() * .5, u + .4, v + hh - .5], q); g.fillStyle = col; g.fill();
      g.save(); g.clip(); g.fillStyle = 'rgba(255,240,205,' + (L.th ? .3 : .14) + ')'; g.fillRect(u, v - 1, ww, 2.1); g.fillStyle = 'rgba(30,18,34,.28)'; g.fillRect(u, v + hh - 1.6, ww, 2.4); g.fillRect(u + ww - 1.5, v, 1.6, hh);
      if (r() < (L.brick ? .08 : .35)) sLine(g, [u + ww * (.25 + r() * .4), v + .6, u + ww * (.3 + r() * .3), v + hh * .5, u + ww * (.25 + r() * .5), v + hh], 'rgba(40,26,36,.5)', .35);
      g.restore(); u += ww;
    }
    v += hh;
  }
  for (let i = 0; i < 100; i++) sGlow(g, r() * U, r() * V, 6 + r() * 14, r() < .5 ? '#3a2a40' : shade(L.rock[2], 1.3), .1 + r() * .12);
  if (L.th) for (let i = 0; i < 40; i++) sGlow(g, r() * U, r() * V, 4 + r() * 7, L.th.grass[1], .2 + r() * .2);      // 이끼
  return c;
}

/* ---------- 바닥과 절벽 굽기 ---------- */
const isoZ = (x, y) => (x < ISO.x0 || y < ISO.y0 || x >= ISO.x0 + ISO.w || y >= ISO.y0 + ISO.h) ? FLOOR : ISO.H[(y - ISO.y0) * ISO.w + x - ISO.x0];      // 칸 윗면의 층
function isoDia(c, x, y, z, i) {      // 칸 윗면 마름모. i: 안으로 들인 양(음수면 이웃과 겹쳐 이음매를 감춘다)
  const [X, Y] = isoP(x, y, z), k = TH / TW; c.beginPath(); c.moveTo(X, Y + i * k * 1.4); c.lineTo(X + TW / 2 - i * 1.4, Y + TH / 2); c.lineTo(X, Y + TH - i * k * 1.4); c.lineTo(X - TW / 2 + i * 1.4, Y + TH / 2); c.closePath();
}
function isoTile(g, x, y) {
  const m = ISO.m, look = ISO.look, z = isoZ(x, y), t = m.tiles[y * m.w + x], wall = t === T_WALL, G = ISO.lip || look.th && look.th.grass, W4 = look.th && look.th.water, r = mulberry32(x * 131 + y * 977 + 5), water = t === T_WATER, wood = t === T_WOOD, grass = t === T_GRASS || t === T_GRASS2;
  const A = isoP(x, y + 1, z), Bt = isoP(x + 1, y + 1, z), C = isoP(x + 1, y, z), K = TW / 32, L = TH / 32, top = isoP(x, y, z);
  for (const s of [0, 1]) {      // 0: 왼쪽 앞면(+y), 1: 오른쪽 앞면(+x, 그늘)
    const nx = x + s, ny = y + 1 - s, zn = isoZ(nx, ny), drop = (z - zn) * HZ, P0 = s ? C : A, edge = zn === FLOOR; if (drop < .1) continue;
    const sx = s ? -K : K, u0 = (s ? y - ISO.y0 : x - ISO.x0) * 16;
    g.save(); g.transform(sx, L, 0, 1, P0[0], P0[1]); g.beginPath(); g.rect(-.3, -.3, 16.6, drop + .5); g.clip();
    if (water || (wood && !edge)) {      // 폭포, 다리의 널 옆면
      if (wood) { const q = g.createLinearGradient(0, 3, 0, drop); q.addColorStop(0, shade(W4[1], .5)); q.addColorStop(1, W4[1]); g.fillStyle = q; g.fillRect(-.3, 0, 16.6, drop + .5); g.fillStyle = '#7a5233'; g.fillRect(-.3, -.3, 16.6, 3.2); g.fillStyle = '#5b3a22'; for (const u of [1.5, 13]) g.fillRect(u, 0, 1.6, drop); }
      else { const q = g.createLinearGradient(0, 0, 0, drop); q.addColorStop(0, W4[2]); q.addColorStop(.25, W4[0]); q.addColorStop(1, rgba(look.mist, 0)); g.fillStyle = q; g.fillRect(-.3, -.3, 16.6, drop + .5); if (!ISO.falls.some(f => f.x === x && f.y === y && f.s === s)) ISO.falls.push({ x, y, s, z, drop }); }
    } else {
      g.drawImage(ISO.rock, Math.max(0, u0 - .3) * BS, (ZTOP - z) * HZ * BS, 16.6 * BS, (drop + .5) * BS, -.3, -.3, 16.6, drop + .5);
      g.fillStyle = s ? 'rgba(34,26,72,.42)' : (look.sun ? 'rgba(255,214,140,.1)' : 'rgba(180,190,255,.05)'); g.fillRect(-.3, -.3, 16.6, drop + .5);
      let q = g.createLinearGradient(0, 0, 0, 4.5); q.addColorStop(0, 'rgba(38,30,40,.5)'); q.addColorStop(1, 'rgba(38,30,40,0)'); g.fillStyle = q; g.fillRect(-.3, 0, 16.6, 4.5);
      if (edge) { q = g.createLinearGradient(0, drop * .25, 0, drop); q.addColorStop(0, rgba(look.mist, 0)); q.addColorStop(1, look.mist); g.fillStyle = q; g.fillRect(-.3, 0, 16.6, drop + .5); }
      else { q = g.createLinearGradient(0, drop - 5, 0, drop); q.addColorStop(0, 'rgba(34,24,48,0)'); q.addColorStop(1, 'rgba(34,24,48,.42)'); g.fillStyle = q; g.fillRect(-.3, drop - 5, 16.6, 5.5); }
    }
    g.restore();
  }
  g.save(); isoDia(g, x, y, z, -.35); g.clip();
  g.save(); g.transform(K, L, -K, L, top[0], top[1]);
  const gp = ISO.gp; if (gp.pic) { const [sx, sy] = isoSrc(m, x, y, wall); g.drawImage(gp.c, (sx * 16 - 1) * gp.k, (sy * 16 - 1) * gp.k, 18 * gp.k, 18 * gp.k, -1, -1, 18, 18); if (wall) { g.fillStyle = 'rgba(214,206,240,.16)'; g.fillRect(-1, -1, 18, 18); } }
  else if (wall) { g.fillStyle = shade(look.rock[2], 1.12); g.fillRect(-1, -1, 18, 18); for (let i = 0; i < 4; i++) { sPoly(g, [(i % 2) * 8 + .5, (i >> 1) * 8 + .5, (i % 2) * 8 + 7.5, (i >> 1) * 8 + .5, (i % 2) * 8 + 7.5, (i >> 1) * 8 + 7.5, (i % 2) * 8 + .5, (i >> 1) * 8 + 7.5], 1.4); g.fillStyle = shade(look.rock[Math.floor(r() * 5)], 1.12 + r() * .16); g.fill(); } }
  else g.drawImage(gp.c, ((x - ISO.x0) * 16 - 1) * GS, ((y - ISO.y0) * 16 - 1) * GS, 18 * GS, 18 * GS, -1, -1, 18, 18);
  if (!water) {
    g.fillStyle = z > 2 ? 'rgba(255,246,190,' + Math.min(.16, (z - 2) * .035).toFixed(3) + ')' : 'rgba(40,60,110,' + ((2 - z) * .06).toFixed(3) + ')'; g.fillRect(-1, -1, 18, 18);
    for (let k = 1; k <= 3; k++) {      // 왼쪽 위에서 드는 햇빛: 높은 칸의 그림자가 오른쪽 아래로 눕는다
      const e = Math.min(1, (isoZ(x - k, y) - z) * .5 - (k - 1)); if (e <= .02) continue;
      g.fillStyle = 'rgba(38,44,96,.26)'; g.fillRect(-1, -1, e * 16 + 1, 18); break;
    }
    for (const [dx, dy] of [[-1, 0], [0, -1]]) if (isoZ(x + dx, y + dy) > z + .1) { const q = dx ? g.createLinearGradient(0, 0, 5, 0) : g.createLinearGradient(0, 0, 0, 5); q.addColorStop(0, 'rgba(30,26,62,.42)'); q.addColorStop(1, 'rgba(30,26,62,0)'); g.fillStyle = q; g.fillRect(-1, -1, 18, 18); }
  }
  g.restore(); g.restore();
  if (water) return;
  for (const s of [0, 1]) {      // 아래로 떨어지는 모서리: 풀이 바위 위로 늘어진다
    if (isoZ(x + s, y + 1 - s) > z - .1) continue; const P0 = s ? C : A, dir = s ? -1 : 1;
    if (grass) for (let i = 0; i <= 9; i++) {
      const k = i / 9, X = P0[0] + dir * k * TW / 2, Y = P0[1] + k * TH / 2, len = 1 + r() * 2.5; sEll(g, X, Y + len * .35, 1.15, len * .75); g.fillStyle = shade(G[1], (s ? .84 : 1) * (.95 + r() * .14)); g.fill();
    }
    sLine(g, [P0[0], P0[1], Bt[0], Bt[1]], wood ? '#d9a870' : (grass ? rgba(shade(G[2], 1.2), s ? .5 : .85) : (look.th ? 'rgba(255,236,190,.8)' : rgba(shade(look.rock[2], 1.5), s ? .4 : .75))), .7);
  }
  if (grass && !gp.pic) {
    const n = r() < .6 ? 1 + (r() < .4 ? 1 : 0) : 0;
    for (let i = 0; i < n; i++) { const [X, Y] = isoP(x + .2 + r() * .65, y + .2 + r() * .65, z); for (const d of [-1.4, 0, 1.4]) { g.beginPath(); g.moveTo(X + d * .4, Y); g.quadraticCurveTo(X + d * .6, Y - 2, X + d * 1.2, Y - 3 - (d ? 0 : 1)); g.strokeStyle = d ? shade(G[1], .84) : shade(G[2], 1.08); g.lineWidth = .6; g.stroke(); } }
    if (m.theme.flowers && r() < .2) for (let i = 0; i < 2; i++) { const [X, Y] = isoP(x + .2 + r() * .6, y + .2 + r() * .6, z), fc = ['#ffffff', '#ffd86a', '#ff9fc0', '#cfc0ff'][Math.floor(r() * 4)]; sLine(g, [X, Y, X, Y - 2.2], G[1], .45); for (let k = 0; k < 5; k++) { sEll(g, X + Math.cos(k * 1.257), Y - 2.8 + Math.sin(k * 1.257) * .8, .75, .7); g.fillStyle = fc; g.fill(); } sEll(g, X, Y - 2.8, .55, .5); g.fillStyle = '#f0a832'; g.fill(); }
  }
  for (const ob of m.objs[y]) if (ob.x === x && !wall && !/portal|bones|mush|reed/.test(ob.k)) { const [X, Y] = isoP(x + .5, y + .5, z), rx = /tree|pine/.test(ob.k) ? 11 : 7; g.save(); isoDia(g, x, y, z, -.35); g.clip(); sEll(g, X + rx * .3, Y + 1.4, rx, rx * .5, .3); g.fillStyle = 'rgba(38,44,96,.3)'; g.fill(); g.restore(); }
}
function isoSrc(m, x, y, wall) {      // 바닥 그림에서 이 칸을 떠 올 자리. 그림의 벽은 반 칸 위로 솟아 있어서, 벽 윗면은 반 칸 위에서 뜨고 벽 뒤에 반쯤 가린 바닥은 같은 무늬의 다른 칸에서 빌린다
  if (wall) return [x, y - .5]; const T = (a, b) => tileAt(m, a, b), t = T(x, y); if (T(x, y + 1) !== T_WALL) return [x, y];
  for (const [a, b] of [[0, -2], [0, -4], [-2, 0], [2, 0], [-2, -2], [2, -2], [-4, 0], [4, 0], [-4, -2], [4, -2], [0, -6]]) if (T(x + a, y + b) === t && T(x + a, y + b + 1) !== T_WALL) return [x + a, y + b]; return [x, y - .5];
}
function isoEach(fn) { const { x0, y0, w, h } = ISO; for (let d = 0; d < w + h - 1; d++) for (let x = Math.max(0, d - h + 1); x <= Math.min(w - 1, d); x++) fn(x0 + x, y0 + d - x); }      // 뒤에서 앞으로
function isoBake() {      // 전투가 시작될 때 한 번
  const m = W.map, r = B.rect; if (ISO.rect === r) return;
  const x0 = Math.max(0, r.x0 - ISO_PAD), y0 = Math.max(0, r.y0 - ISO_PAD), w = Math.min(m.w, r.x1 + ISO_PAD + 1) - x0, h = Math.min(m.h, r.y1 + ISO_PAD + 1) - y0, look = ISO_LOOK[m.def.theme];
  Object.assign(ISO, { m, rect: r, x0, y0, w, h, look, falls: [], waters: [], occ: {}, pan: { x: 0, y: 0 } }); isoHeights(m, r);
  const tiles = new Uint8Array(w * h); isoEach((x, y) => { const t = m.tiles[y * m.w + x]; tiles[(y - y0) * w + x - x0] = t === T_GRASS || t === T_GRASS2 ? 99 : t; if (t === T_WATER) ISO.waters.push([x, y]); });      // 풀 포기와 꽃은 눕지 않게 따로 심으므로 바닥에서는 뺀다
  const P = ART_META['g_' + m.id]; ISO.lip = P && P.lip ? [P.lip[0], P.lip[0], P.lip[1]] : null; ISO.gp = P ? groundOf(m) : null; if (!ISO.gp) { const flat = { w, h, def: m.def, tiles, theme: Object.assign({}, m.theme, look.th), objs: Array.from({ length: h }, () => []) }; bakeGroundSoft(flat); ISO.gp = { c: flat.groundS, k: GS }; }
  if (ISO.rockOf !== look) { ISO.rock = isoWall(look, m.def.theme); ISO.rockOf = look; }
  ISO.bx = (x0 - y0 - h) * TW / 2 - 24; ISO.by = (x0 + y0) * TH / 2 - ZTOP * HZ - 10;
  ISO.base = mkCanvas(((w + h) * TW / 2 + 48) * BS, ((w + h) * TH / 2 + (ZTOP - FLOOR) * HZ + 26) * BS); const g = ISO.base.getContext('2d'); g.scale(BS, BS); g.translate(-ISO.bx, -ISO.by); g.lineJoin = g.lineCap = 'round';
  isoEach((x, y) => isoTile(g, x, y));
  const q = mulberry32(9); for (let i = 0; i < 60; i++) { const k = q(), [X, Y] = q() < .5 ? isoP(x0 + k * w, y0 + h, FLOOR) : isoP(x0 + w, y0 + k * h, FLOOR); sGlow(g, X, Y - 2 + q() * 10, 12 + q() * 14, look.mist, .8); }      // 밑동을 감싸는 안개
  for (let y = r.y0; y <= Math.min(y0 + h - 1, r.y1 + 2); y++) for (let x = r.x0; x <= Math.min(x0 + w - 1, r.x1 + 2); x++) {      // 유닛을 가릴 수 있는 솟은 칸은 유닛 뒤에 한 번 더 그린다
    const z = isoZ(x, y); if (z <= Math.min(isoZ(x - 1, y), isoZ(x, y - 1), isoZ(x - 1, y - 1)) + .3) continue;
    const [X, Y] = isoP(x, y, z), drop = Math.max(0, z - Math.min(isoZ(x + 1, y), isoZ(x, y + 1))) * HZ, ox = X - TW / 2 - 2, oy = Y - 6, tw = TW + 4, th = TH + drop + 10, c = mkCanvas(tw * BS, th * BS), k = c.getContext('2d');
    k.scale(BS, BS); k.translate(-ox, -oy); k.lineJoin = k.lineCap = 'round'; isoTile(k, x, y); ISO.occ[y * m.w + x] = { c, ox, oy, w: tw, h: th };
  }
}

/* ---------- 카메라와 누른 자리 ---------- */
function isoCam(snap) {
  isoBake(); const d = R.dpr, I = insets(), r = B.rect, n = r.x1 - r.x0 + r.y1 - r.y0 + 2, vw = (R.w - I.l - I.r) * d, vh = (R.h - I.t - I.b) * d, W0 = n * TW / 2, H0 = n * TH / 2 + 34, k = snap ? 1 : Math.min(1, R.dt * 6), pan = ISO.pan, f = B.focus; let z = clamp(Math.min(vw / (W0 * .93), vh / H0) / R.S0, .68, 1.5), P = f && isoP(f.x, f.y, 3);
  if (B.win) {      // 이기면 살아남은 지휘관이 모두 들어오는 만큼 다가간다
    const L = allies().map(isoUnitAt), X = L.map(q => q[0]), Y = L.map(q => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
    if (L.length) { z = clamp(Math.min(vw / (x1 - x0 + 64), vh / (y1 - y0 + 84)) / R.S0, z, z * 1.35); P = [(x0 + x1) / 2, (y0 + y1) / 2 - 14]; }
  }
  R.Z += (z - R.Z) * k; const S = R.S = R.S0 * R.Z * (1 + FEEL.punch * .035);
  const C = isoP((r.x0 + r.x1 + 1) / 2, (r.y0 + r.y1 + 1) / 2, 3), mx = Math.max(0, (W0 - vw / S) / 2 + 8), my = Math.max(0, (H0 - vh / S) / 2 + 8);
  if (P) { pan.x += (P[0] - C[0] - pan.x) * k; pan.y += (P[1] - C[1] - pan.y) * k; }
  pan.x = clamp(pan.x, -mx, mx); pan.y = clamp(pan.y, -my, my);
  R.ox = C[0] + pan.x - R.cv.width / S / 2 - (I.l - I.r) / 2 * d / S; R.oy = C[1] + pan.y - R.cv.height / S / 2 - (I.t - I.b) / 2 * d / S;
}
function isoPick(ax, ay) {      // 화면 자리(아트 px) → 칸. 앞에 있는 칸부터 본다: 높은 칸이 뒤 칸을 가리면 보이는 쪽이 눌린다
  isoBake(); ISO.tap = { x: ax, y: ay }; let hit = null; const inv = z => { const a = ax / TW, b = (ay + z * HZ) / TH; return { x: b + a, y: b - a }; };
  isoEach((x, y) => {
    if (hit && W.map.tiles[y * W.map.w + x] === T_WALL) return;      // 벽 뒤에 가린 칸을 누른 것으로 친다
    const z = isoZ(x, y), p = inv(z); if (Math.floor(p.x) === x && Math.floor(p.y) === y) { hit = p; return; }
    const [X, Y] = isoP(x + .5, y + .5, z), dx = Math.abs(ax - X), dy = ay - Y - (TH / 2 - dx * TH / TW); if (dx < TW / 2 && dy >= 0 && dy < (z - (ax < X ? isoZ(x, y + 1) : isoZ(x + 1, y))) * HZ - 1) hit = { x: x + .5, y: y + .5 };      // 앞면(절벽)을 누르면 그 위 칸으로 친다
  });
  return hit || inv(2);
}
function pickBattle(tx, ty) {      // 전투: 칸에 선 유닛, 아니면 몸이 눌린 유닛. 앞에 선 유닛이 먼저고, 갈 수 있는 칸을 가린 아군의 머리는 칸으로 친다
  const x = Math.floor(tx), y = Math.floor(ty), a = unitAt(x, y), ok = u => u && !u.dead && !u.off && u.kind !== 'npc', T = ISO.tap; if (ok(a)) return a;
  if (B.mode === 'skill' && B.sk.tgt === 'tile' && B.skTiles.some(p => p.x === x && p.y === y)) return null;      // 빈칸을 고르는 스킬: 앞에 선 유닛의 몸에 가려도 칸이 눌린 것이다
  const free = B.reach && B.sel && B.mode !== 'skill' && B.reach.d[y * B.reach.w + x] > 0;
  return W.units.filter(ok).sort((p, q) => q.x + q.y - p.x - p.y).find(u => { const [X, Y] = isoUnitAt(u); return Math.abs(T.x - X) < (u.spr.big ? 12 : 6.5) && T.y < Y + 3 && T.y > Y - u.spr.h * (free && u.kind === 'cmd' ? .45 : .9) - (u.fly ? 5 : 0); }) || null;
}

/* ---------- 그리는 동안만 좌표를 사선 화면으로 바꾼다 ---------- */
function isoLift(u) {      // 유닛이 선 층. 층이 다른 칸으로 옮길 때는 뛰어오르고 뛰어내린다
  const z1 = isoZ(u.x, u.y), v = u.mv; if (!v) return z1; const z0 = isoZ(v.fx, v.fy), k = clamp(v.t / v.dur, 0, 1);
  return z0 + (z1 - z0) * k + (z0 !== z1 ? Math.sin(k * 3.1416) * (.45 + .55 * Math.abs(z1 - z0)) : 0);
}
function isoUnitAt(u) { return isoP(u.fx + .5, u.fy + .5, isoLift(u)); }
function isoFace(u) {
  let d = 0; if (u.mv) d = (u.x - u.mv.fx) - (u.y - u.mv.fy); else if (u.act) d = (u.act.tx - u.x) - (u.act.ty - u.y);
  else { let b = null, bd = 99; for (const o of W.units) if (!o.dead && !o.off && o.kind !== 'npc' && o.side !== u.side) { const q = cheb(o.x, o.y, u.x, u.y); if (q < bd) { bd = q; b = o; } } if (b) { d = (b.x - u.x) - (b.y - u.y); if (Math.abs(d) < 2 && u._if) d = 0; } }      // 쉴 때는 가장 가까운 적을 본다
  if (d) u._if = sgn(d); return u._if || (u._if = u.face);
}
function isoAnchor(x, y) {      // 조각·글자는 화면 위에서 움직이므로, 처음 생긴 칸만큼만 옮겨 준다. x, y: 칸 중심 기준 자리
  let b = null, bd = 9; for (const u of W.units) { if (u.off) continue; const dx = Math.abs(x - u.fx - .5), dy = y - u.fy - .5; if (dx < .95 && dy > -3 && dy < .8) { const s = dx + Math.abs(dy) * .4; if (s < bd) { bd = s; b = u; } } }
  const tx = b ? b.fx : Math.floor(x), ty = b ? b.fy : Math.floor(y), P = b ? isoUnitAt(b) : isoP(tx + .5, ty + .5, isoZ(tx, ty));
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
  if (W.pet) { const p = W.pet, [X, Y] = isoP(p.x + .5, p.y + .5, isoZ(Math.round(p.x), Math.round(p.y))); put(p, { x: (X - 8) / 16, y: (Y - 12) / 16, face: (W.ctrl && W.ctrl._if) || p.face, _d: Math.ceil(p.x + p.y - .01) }); }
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
  const M = new Map(), w = ISO.m.w, t = R.time, add = (x, y, f, s, lw, mark) => { const i = y * w + x; if (!M.has(i)) M.set(i, []); M.get(i).push([f, s, lw || .5, mark]); };
  const u = B.sel, Q = B.reach;
  if (B.threat && !B.threat.m.dead) for (const p of B.threat.tiles) add(p.x, p.y, 'rgba(255,70,70,.22)');
  if (u && Q && B.mode !== 'skill' && B.phase === 'player' && !W.auto) { const mc = moveCost(u), pu = .5 + .5 * Math.sin(t * 4); for (const i of Q.list) { const d = Q.d[i]; if (!d) continue; const strong = u.tick - d * mc >= atkCost(u); add(i % w, (i / w) | 0, strong ? 'rgba(40,104,255,' + (.42 + .08 * pu).toFixed(2) + ')' : 'rgba(40,104,255,.2)', strong ? 'rgba(214,236,255,.9)' : 'rgba(200,226,255,.4)', .6); } }
  if (B.mode === 'skill' && B.skTiles) { const self = B.sk.tgt !== 'enemy', pu = .5 + .5 * Math.sin(t * 6); for (const p of B.skTiles) add(p.x, p.y, self ? 'rgba(255,200,90,' + (.3 + .14 * pu).toFixed(2) + ')' : 'rgba(255,160,60,.2)', self ? 'rgba(255,230,160,.8)' : null); }
  for (const cs of W.casts) { const pu = .5 + .5 * Math.sin(t * 7); for (const p of cs.tiles) add(p.x, p.y, 'rgba(255,50,50,' + (.28 + .2 * pu).toFixed(2) + ')', 'rgba(255,120,120,.95)', .8, 5 + pu * 2); }
  return M;
}
function isoGround(c, x, y, L) {      // 전장 격자와 표시. 층마다 제 높이에 얹는다
  const r = B.rect, z = isoZ(x, y); if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) {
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
function isoFalls(c) {      // 잘린 자리로 떨어지는 물줄기
  const t = R.time; for (const f of ISO.falls) {
    const P0 = f.s ? isoP(f.x + 1, f.y, f.z) : isoP(f.x, f.y + 1, f.z), K = TW / 32, L = TH / 32; c.save(); c.transform(f.s ? -K : K, L, 0, 1, P0[0], P0[1]); c.beginPath(); c.rect(0, 0, 16, f.drop); c.clip();
    for (let i = 0; i < 9; i++) { const u = (i * 7.3 + f.x * 3 + f.y) % 16, k = (t * (.9 + (i % 3) * .2) + i * .37) % 1, y = k * (f.drop + 16) - 16; c.globalAlpha = .5 * (1 - k); c.fillStyle = i % 3 ? '#ffffff' : '#c9f2fd'; c.fillRect(u, y, .7 + (i % 2) * .7, 9 + (i % 4) * 3); }
    c.restore();
  }
  c.globalAlpha = 1;
}

/* ---------- 한 장면 그리기 ---------- */
function isoRender() {
  const m = W.map, c = R.ctx; isoCam(); const S = R.S, cw = R.cv.width, ch = R.cv.height, vw = cw / S, vh = ch / S, t = R.time, L = ISO.look; let ox = R.ox, oy = R.oy, rot = 0;
  if (FEEL.trauma > 0) { const q = FEEL.trauma * FEEL.trauma; ox += (Math.sin(t * 71) + Math.sin(t * 113 + 1.3)) * 2.75 * q; oy += (Math.sin(t * 89 + 2.1) + Math.sin(t * 127 + .7)) * 2.75 * q; rot = Math.sin(t * 61 + .4) * .022 * q; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.lineJoin = c.lineCap = 'round';
  c.drawImage(vSpr('sky' + m.def.theme, 8, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256); L.sky.forEach((k, i) => q.addColorStop(i / 2, k)); g.fillStyle = q; g.fillRect(0, 0, 8, 256); }), 0, 0, cw, ch);
  if (rot) { c.translate(cw / 2, ch / 2); c.rotate(rot); c.translate(-cw / 2, -ch / 2); }
  c.transform(S, 0, 0, S, -ox * S, -oy * S); const base = c.getTransform();
  if (L.th) { const cl = vSpr('cloud', 256, 96, g => { const r = mulberry32(5); for (let i = 0; i < 26; i++) { const k = r(); sGlow(g, 40 + k * 176, 58 - Math.sin(k * 3.14) * 22 * r(), 16 + r() * 20, '#ffffff', .5); } }); for (let i = 0; i < 7; i++) { const w = 130 + i * 18; c.globalAlpha = .7; c.drawImage(cl, ISO.bx - 100 + ((i * 137 + t * (2 + i * .5)) % 760), ISO.by - 40 + (i * 83) % 420, w, w * .375); } c.globalAlpha = 1; }
  c.drawImage(ISO.base, ISO.bx, ISO.by, ISO.base.width / BS, ISO.base.height / BS);
  const M = isoMarks(), back = isoSwap();
  try {
    isoFalls(c); c.strokeStyle = '#ffffff'; c.lineWidth = .6;
    for (const [x, y] of ISO.waters) { const ph = t * 1.6 + x * 2.1 + y * 3.7, a = (Math.sin(ph) + 1) * .28; if (a < .05) continue; const [X, Y] = isoP(x + .3 + ((x * 7 + y * 5) % 4) / 10, y + .3 + ((x * 3 + y * 7) % 5) / 10, isoZ(x, y)); c.globalAlpha = a; c.beginPath(); c.moveTo(X - 2, Y); c.quadraticCurveTo(X, Y - 1, X + 2, Y); c.stroke(); } c.globalAlpha = 1;      // 물결
    const night = FEEL.dark > .01, O = G.spr.obj, by = {}, at = Math.floor(t * 7), live = W.units.filter(u => !u.off && !u.dead), fxs = W.fx; for (const u of W.units) if (!u.off) (by[u._d] = by[u._d] || []).push(u); if (W.pet) (by[W.pet._d] = by[W.pet._d] || []).push(W.pet);      // 전투에 끼지 않은 몬스터는 그리지 않는다
    W.fx = fxs.filter(f => f.under || f.type === 'crack'); if (!night) softFx(c, true); W.fx = fxs;
    let d = ISO.x0 + ISO.y0; const units = () => { for (const u of (by[d] || []).sort((a, b) => a.fy - b.fy)) { if (u.p) { softPetDraw(c); continue; } if (night && u.kind !== 'npc') continue; if (!u.dead) isoRings(c, u); softUnit(c, u); } };
    const objs = [];      // 같은 줄에서는 바닥 → 사물 → 유닛 순서
    const flush = () => {
      for (const [ob, x, y] of objs) {
        let sp = O[ob.k]; if (!sp) continue; if (sp.length) sp = ob.anim ? sp[at % sp.length] : sp[ob.v || 0]; const [X, Y] = isoP(x + .5, y + .5, isoZ(x, y)); if (X < ox - 40 || X > ox + vw + 40) continue;
        const hide = sp.h > 24 && (live.some(u => u._d < x + y && Math.abs(u.fx * 16 + 8 - X) < 15 && u.fy * 16 + 12 > Y - sp.h) || (Math.max(x - B.rect.x1, y - B.rect.y1) === 1));      // 뒤에 선 유닛이나 전장 맨 앞줄을 가리는 나무는 비쳐 보인다
        c.save(); if (hide) c.globalAlpha = .45; c.translate(X, Y + 2.5); c.rotate(Math.sin(t * 1.1 + x * .9 + y * .5) * .016 * (SWAY[ob.k] || 0)); c.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h); c.restore();
      }
      objs.length = 0; units();
    };
    isoEach((x, y) => {
      if (x + y !== d) { flush(); d = x + y; } const i = y * m.w + x, oc = ISO.occ[i]; if (oc) c.drawImage(oc.c, oc.ox, oc.oy, oc.w, oc.h); isoGround(c, x, y, M.get(i));
      for (const ob of m.objs[y]) if (ob.x === x && ob.k !== m.wallKey) objs.push([ob, x, y]);
    }); flush();
    if (night) { c.fillStyle = 'rgba(8,6,24,' + FEEL.dark.toFixed(3) + ')'; c.fillRect(ox - 40, oy - 40, vw + 80, vh + 80); softFx(c, true); W.units.filter(u => !u.off && u.kind !== 'npc').concat(B.win && W.pet || []).sort((a, b) => a._d - b._d).forEach(u => u.p ? softPetDraw(c) : softUnit(c, u)); }      // 큰 기술: 세상이 어두워지고 싸우는 사람과 기술의 빛만 떠오른다
    const s = B.sel; if (s && !s.dead) { const ay = s.fy * 16 + 14 - (s.spr.top || s.spr.h) - 9 + Math.sin(t * 6) * 1.2, ax = s.fx * 16 + 8; sPoly(c, [ax - 2.8, ay - 2.4, ax + 2.8, ay - 2.4, ax, ay + 1.4], .6); c.fillStyle = '#ffd23f'; c.fill(); c.strokeStyle = 'rgba(27,21,38,.85)'; c.lineWidth = .5; c.stroke(); }
    softProj(c); softFx(c, false); softParts(c); c.globalAlpha = 1;
    if (L.sun) { for (let i = 0; i < 18; i++) { const k = (t * .05 + i * .37) % 1, X = ox + ((i * 97.3 + t * 3) % (vw + 20)) - 10, Y = oy + vh * (1 - k) + Math.sin(t + i) * 5; c.globalAlpha = Math.sin(k * 3.14) * .7; sEll(c, X, Y, .6, .6); c.fillStyle = '#fffbe0'; c.fill(); } c.globalAlpha = 1; }      // 햇빛에 떠다니는 꽃가루
    if (m.dark) { softLight(c, ox, oy); c.setTransform(base); }
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (L.sun) { c.globalCompositeOperation = 'lighter'; c.drawImage(vSpr('sun' + m.def.theme, 64, 64, g => { const q = g.createRadialGradient(6, 0, 0, 6, 0, 62); q.addColorStop(0, L.sun + '.34)'); q.addColorStop(1, L.sun + '0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), 0, 0, cw, ch); c.globalCompositeOperation = 'source-over'; }
    softHi(c, ox, oy);
  } finally { back(); }
}
