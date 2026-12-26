/* ================= 03 maps · 지형 생성과 바닥 그리기 ================= */
const T_GRASS = 0, T_GRASS2 = 1, T_PATH = 2, T_WATER = 3, T_STONE = 4, T_CAVE = 5, T_FLOOR = 6, T_CARPET = 7, T_WOOD = 8, T_WALL = 9;
const THEMES = {
  town: { grass: ['#6aae58', '#579a49', '#84c66c'], grass2: ['#62a652', '#519244', '#7abc64'], path: ['#d2b47e', '#bb9b66', '#e4cc9c'], water: ['#3d7fd6', '#2f67b5', '#74aef2'], stone: ['#a2a7b2', '#868c98', '#bcc1cb'], bg: '#2f6b3a', flowers: 1, night: 1, mini: '#5a9a4c' },
  meadow: { grass: ['#62a84f', '#519443', '#7cc063'], grass2: ['#58a04a', '#478a3d', '#70b85a'], path: ['#cfae76', '#b89460', '#e0c592'], water: ['#3d7fd6', '#2f67b5', '#74aef2'], bg: '#2f6b3a', flowers: 1, night: 1, mini: '#5a9a4c' },
  forest: { grass: ['#3f7d48', '#336a3d', '#55985c'], grass2: ['#387241', '#2d5f37', '#4c8c54'], path: ['#a58f63', '#8c7750', '#baa57a'], water: ['#2f6f9e', '#255b84', '#5a9bc4'], bg: '#1f4a2b', night: 1, mini: '#3a7243' },
  mine: { cave: ['#4b4658', '#3c3748', '#5c566b'], path: ['#5d5566', '#4a4354', '#6e6678'], wall: ['#5a5468', '#3a3648'], bg: '#15121c', mini: '#4b4658' },
  marsh: { grass: ['#4c6e52', '#3e5c45', '#5e8263'], grass2: ['#5f5a40', '#4d4934', '#726c4f'], path: ['#7a7050', '#645c40', '#8e8462'], water: ['#2e5e63', '#244c51', '#4a8a88'], bg: '#1e3a36', fog: 1, night: 1, mini: '#4c6e52' },
  citadel: { floor: ['#3d4156', '#2e3144', '#4e536c'], carpet: ['#8e2a3a', '#6f1f2c', '#d7a544'], wall: ['#565a72', '#34374a'], bg: '#0e0d18', mini: '#3d4156' },
};
function tileAt(m, x, y) { return (x < 0 || y < 0 || x >= m.w || y >= m.h) ? -1 : m.tiles[y * m.w + x]; }
function addObj(m, x, y, k, solid, extra) {
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return;
  const o = Object.assign({ x, k }, extra || {}); m.objs[y].push(o); if (solid) m.solid[y * m.w + x] = 1; return o;
}
function noiseGrid(rng, w, h, cell) {
  const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2, g = new Float32Array(gw * gh);
  for (let i = 0; i < g.length; i++) g[i] = rng();
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = g[y0 * gw + x0], b = g[y0 * gw + x0 + 1], c = g[(y0 + 1) * gw + x0], d = g[(y0 + 1) * gw + x0 + 1];
    out[y * w + x] = (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
  }
  return out;
}
function wpick(rng, list) { let t = 0; for (const [, n] of list) t += n; let r = rng() * t; for (const [k, n] of list) { r -= n; if (r <= 0) return k; } return list[0][0]; }
function carveRoad(m, road, a, b, rng, rad) {
  let x = a[0], y = a[1], guard = 0;
  const mark = (cx, cy) => {
    for (let dy = 0; dy <= rad; dy++) for (let dx = 0; dx <= rad; dx++) {
      const xx = cx + dx, yy = cy + dy; if (xx < 1 || yy < 1 || xx >= m.w - 1 || yy >= m.h - 1) continue; road[yy * m.w + xx] = 1;
    }
  };
  while ((x !== b[0] || y !== b[1]) && guard++ < 600) {
    mark(x, y);
    const dx = b[0] - x, dy = b[1] - y;
    const horiz = dy === 0 ? true : (dx === 0 ? false : (Math.abs(dx) > Math.abs(dy) ? rng() < 0.72 : rng() < 0.28));
    if (horiz) x += sgn(dx); else y += sgn(dy);
  }
  mark(x, y);
}
function flood(m, sx, sy) {
  const w = m.w, h = m.h, seen = new Uint8Array(w * h), q = [sy * w + sx]; seen[q[0]] = 1;
  for (let qi = 0; qi < q.length; qi++) {
    const i = q[qi], x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = yy * w + xx; if (seen[j] || m.solid[j]) continue; seen[j] = 1; q.push(j);
    }
  }
  return seen;
}
function setPortal(m, p) { m.portals.push(p); addObj(m, p.x, p.y, p.red ? 'portalR' : 'portal', 0, { anim: 3 }); m.lights.push({ x: p.x, y: p.y, r: 3 }); }

/* ---------- 마을 ---------- */
const TOWN = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TPTTTPTTTTPTTTTTTTTPTTTTPTTTPT',
  'TT..,.................~~~~..TT',
  'TT....F..............~~~~~..TT',
  'TP..................,.~~~~..PT',
  'TT............::............TT',
  'TT............::..........b.TT',
  'TT..b.........::............TT',
  'TT............::............TT',
  'TT....:....########...:.cc..TT',
  'TT....:....########...:.....TT',
  'TT....:....########...:.....TT',
  'TT:::::::::########:::::::::::',
  'TT....:....########...:.....TT',
  'TT....:....########...:.....TT',
  'TT....:.......::......:.....TT',
  'TT............::............TT',
  'TT............::............TT',
  'TT....:.......::......:.....TT',
  'TT....' + ':'.repeat(17) + '.....TT',
  'TT..,...........F...........TT',
  'TP.....b..............r.....PT',
  'TTTTPTTTTTTTTPTTTTTTTTTPTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
];
function addHouse(m, left, bottom, kind) {
  addObj(m, left + 1, bottom, 'house_' + kind, 0);
  for (let y = bottom - 2; y <= bottom; y++) for (let x = left; x < left + 3; x++) m.solid[y * m.w + x] = 1;
}
function buildTown(m) {
  for (let y = 0; y < m.h; y++) {
    const row = TOWN[y] || '';
    for (let x = 0; x < m.w; x++) {
      const ch = row[x] || 'T', i = y * m.w + x;
      let t = T_GRASS;
      if (ch === ',') t = T_GRASS2; else if (ch === ':') t = T_PATH; else if (ch === '#') t = T_STONE; else if (ch === '~') t = T_WATER;
      m.tiles[i] = t; if (t === T_WATER) m.solid[i] = 1;
      if (ch === 'T') addObj(m, x, y, (x + y) % 3 ? 'tree' : 'tree2', 1);
      else if (ch === 'P') addObj(m, x, y, 'pine2', 1);
      else if (ch === 'b') addObj(m, x, y, 'bush', 1);
      else if (ch === 'r') addObj(m, x, y, 'rock', 1);
      else if (ch === 'c') addObj(m, x, y, 'crate', 1);
    }
  }
  addHouse(m, 13, 4, 'chief'); addHouse(m, 5, 8, 'shop'); addHouse(m, 21, 8, 'smith'); addHouse(m, 5, 17, 'inn'); addHouse(m, 21, 17, 'trainer');
  addObj(m, 14, 11, 'well', 1);
  [[10, 11], [19, 11], [10, 13], [19, 13]].forEach(([x, y]) => { addObj(m, x, y, 'lamp', 1); m.lights.push({ x, y, r: 3 }); });
  addObj(m, 25, 18, 'dummy', 1); addObj(m, 26, 20, 'dummy', 1);
  addObj(m, 9, 21, 'nest', 1); addObj(m, 11, 21, 'nest', 1);
  [[8, 20], [8, 21], [12, 20], [12, 21]].forEach(([x, y]) => addObj(m, x, y, 'fence', 1));
  m.npcs = [
    { id: 'chief', x: 14, y: 5 }, { id: 'shop', x: 6, y: 9 }, { id: 'smith', x: 22, y: 9 }, { id: 'inn', x: 6, y: 18 },
    { id: 'trainer', x: 22, y: 18 }, { id: 'pet', x: 10, y: 20 }, { id: 'board', x: 12, y: 8, obj: 'board' }, { id: 'way', x: 17, y: 8, obj: 'way' },
  ];
  setPortal(m, { x: 28, y: 12, to: 'meadow', label: '이슬 초원' });
  m.entry = { x: 15, y: 13 };
}

/* ---------- 야외 사냥터 ---------- */
function buildField(m, rng, o) {
  const w = m.w, h = m.h, n1 = noiseGrid(rng, w, h, 7), n2 = noiseGrid(rng, w, h, 4), road = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m.tiles[i] = n1[i] > 0.56 ? T_GRASS2 : T_GRASS;
  for (let k = 0; k < (o.lakes || 0); k++) {
    const cx = 6 + Math.floor(rng() * (w - 12)), cy = 5 + Math.floor(rng() * (h - 10)), rx = o.lakeR[0] + rng() * o.lakeR[1], ry = o.lakeR[0] * 0.8 + rng() * o.lakeR[1] * 0.8;
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      if (x < 3 || y < 3 || x >= w - 3 || y >= h - 3) continue;
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (d < 0.8 + (n2[y * w + x] - 0.5) * 0.9) m.tiles[y * w + x] = T_WATER;
    }
  }
  for (let i = 0; i < o.road.length - 1; i++) carveRoad(m, road, o.road[i], o.road[i + 1], rng, 1);
  for (const p of o.portals) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const x = p.x + dx, y = p.y + dy; if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) continue; road[y * w + x] = 1;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, border = (x < 2 || y < 2 || x >= w - 2 || y >= h - 2);
    if (border) { m.tiles[i] = T_GRASS; addObj(m, x, y, wpick(rng, o.border), 1); continue; }
    if (road[i]) { m.tiles[i] = (m.tiles[i] === T_WATER) ? T_WOOD : T_PATH; continue; }
    if (m.tiles[i] === T_WATER) { m.solid[i] = 1; continue; }
    const d = o.density * (0.35 + n2[i] * 1.5);
    if (rng() < d) addObj(m, x, y, wpick(rng, o.kinds), 1);
    else if (o.deco && rng() < o.decoP) addObj(m, x, y, wpick(rng, o.deco), 0);
  }
  // 길 가장자리는 잔디로 흐트러뜨린다
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x; if (m.tiles[i] !== T_PATH) continue;
    let n = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (road[(y + dy) * w + x + dx]) n++;
    if (n <= 2 && rng() < 0.45) m.tiles[i] = T_GRASS;
  }
  for (const p of o.portals) { m.tiles[p.y * w + p.x] = T_PATH; setPortal(m, p); }
}
/* ---------- 동굴 ---------- */
function buildCave(m, rng, o) {
  const w = m.w, h = m.h; let wall = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) wall[y * w + x] = (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) ? 1 : (rng() < (o.fill || 0.43) ? 1 : 0);
  for (let it = 0; it < 4; it++) {
    const nw = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h || wall[yy * w + xx]) c++; }
      nw[y * w + x] = (x < 2 || y < 2 || x >= w - 2 || y >= h - 2 || c >= 5) ? 1 : 0;
    }
    wall = nw;
  }
  const road = new Uint8Array(w * h);
  for (let i = 0; i < o.road.length - 1; i++) carveRoad(m, road, o.road[i], o.road[i + 1], rng, 2);
  for (const p of o.portals) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = p.x + dx, y = p.y + dy; if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) continue; road[y * w + x] = 1; }
  for (let i = 0; i < w * h; i++) { if (road[i]) wall[i] = 0; m.solid[i] = wall[i]; m.tiles[i] = wall[i] ? T_WALL : (road[i] && rng() < 0.8 ? T_PATH : T_CAVE); }
  const seen = flood(m, o.entry[0], o.entry[1]);
  for (let i = 0; i < w * h; i++) if (!wall[i] && !seen[i]) { wall[i] = 1; m.solid[i] = 1; m.tiles[i] = T_WALL; }
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x; if (wall[i] || road[i]) continue;
    let adj = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (wall[(y + dy) * w + x + dx]) adj++;
    const r = rng();
    if (adj >= 1 && r < 0.06) { addObj(m, x, y, rng() < 0.5 ? 'crystal' : 'crystalV', 1); m.lights.push({ x, y, r: 3.2 }); }
    else if (adj >= 1 && r < 0.13) addObj(m, x, y, 'stal', 1);
    else if (r < 0.018) addObj(m, x, y, 'rockD', 1);
    else if (r < 0.04) addObj(m, x, y, 'bones', 0);
  }
  // 막힌 곳이 생기지 않았는지 다시 확인하고, 닿지 않는 장식은 치운다
  const seen2 = flood(m, o.entry[0], o.entry[1]);
  for (const p of o.portals) {
    if (!seen2[p.y * w + p.x]) { for (let y = 0; y < h; y++) m.objs[y] = m.objs[y].filter(ob => { if (ob.k === 'stal' || ob.k === 'crystal' || ob.k === 'crystalV' || ob.k === 'rockD') { m.solid[y * w + ob.x] = 0; return false; } return true; }); m.lights.length = 0; break; }
  }
  wallObjects(m, 'cwall', rng);
  for (const p of o.portals) setPortal(m, p);
}
function wallObjects(m, key, rng) {      // 위쪽이 걸을 수 있는 벽만 오브젝트로 올린다 (캐릭터를 가려야 하므로)
  const w = m.w, h = m.h; m.wallKey = key; m.wallVar = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (m.tiles[i] !== T_WALL) continue;
    const v = Math.floor(rng() * 2); m.wallVar[i] = v;
    if (y > 0 && m.tiles[(y - 1) * w + x] !== T_WALL) addObj(m, x, y, key, 0, { v });
  }
}
/* ---------- 성채 ---------- */
function buildCitadel(m, rng) {
  const w = m.w, h = m.h;
  const isWall = (x, y) => {
    if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) return true;
    if ((y === 12 || y === 23) && !((x >= 6 && x <= 8) || (x >= 18 && x <= 21) || (x >= 31 && x <= 33))) return true;
    if ((x === 13 || x === 26) && !((y >= 6 && y <= 8) || (y >= 16 && y <= 19) || (y >= 27 && y <= 29))) return true;
    return false;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (isWall(x, y)) { m.tiles[i] = T_WALL; m.solid[i] = 1; continue; }
    m.tiles[i] = (x === 19 || x === 20) && y >= 3 ? T_CARPET : T_FLOOR;
    if (m.tiles[i] === T_FLOOR) {
      if (x % 6 === 4 && y % 6 === 5 && x !== 18 && x !== 21) addObj(m, x, y, 'pillar', 1);
      else if ((x === 17 || x === 22) && y % 5 === 2 && y > 3) { addObj(m, x, y, 'brazier', 1, { anim: 2 }); m.lights.push({ x, y, r: 3.5 }); }
    }
  }
  wallObjects(m, 'kwall', rng);
  // 깃발 달린 벽
  for (let y = 1; y < h - 1; y++) for (let x = 3; x < w - 3; x += 4) { const i = y * w + x; if (m.tiles[i] === T_WALL && m.tiles[i + w] !== T_WALL && tileAt(m, x, y + 1) >= 0) m.wallVar[i] = 2; }
  for (let y = 0; y < h; y++) for (const ob of m.objs[y]) if (ob.k === 'kwall') ob.v = m.wallVar[y * w + ob.x];
  setPortal(m, { x: 20, y: 33, to: 'marsh', tx: 43, ty: 20, label: '안개 습지' });
  setPortal(m, { x: 20, y: 3, scn: 's4', label: '옥좌의 문', red: 1 });
}
/* ---------- 시나리오 전장 ---------- */
function buildArena(m, rng) {
  const w = m.w, h = m.h, th = m.def.theme;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, border = (x < 2 || y < 2 || x >= w - 2 || y >= h - 2);
    if (th === 'mine' || th === 'citadel') {
      if (border) { m.tiles[i] = T_WALL; m.solid[i] = 1; }
      else m.tiles[i] = th === 'mine' ? (rng() < 0.2 ? T_PATH : T_CAVE) : ((x >= 9 && x <= 11) ? T_CARPET : T_FLOOR);
    } else {
      m.tiles[i] = rng() < 0.3 ? T_GRASS2 : T_GRASS;
      if (border) addObj(m, x, y, th === 'marsh' ? (rng() < 0.6 ? 'dead' : 'bushD') : (rng() < 0.6 ? 'treeD' : 'pine'), 1);
      else if (th === 'marsh' && ((x < 5 || x > 15) && (y < 6 || y > 12)) && rng() < 0.5) { m.tiles[i] = T_WATER; m.solid[i] = 1; }
    }
  }
  const deco = { forest: 'rockD', mine: 'crystal', marsh: 'dead', citadel: 'pillar' }[th];
  [[5, 7], [15, 7], [5, 12], [15, 12]].forEach(([x, y]) => { m.tiles[y * w + x] = (th === 'mine') ? T_CAVE : (th === 'citadel' ? T_FLOOR : T_GRASS); m.solid[y * w + x] = 0; addObj(m, x, y, deco, 1); if (th === 'mine') m.lights.push({ x, y, r: 4 }); });
  if (th === 'citadel') [[7, 4], [13, 4], [7, 14], [13, 14]].forEach(([x, y]) => { addObj(m, x, y, 'brazier', 1, { anim: 2 }); m.lights.push({ x, y, r: 4 }); });
  if (th === 'mine' || th === 'citadel') wallObjects(m, th === 'mine' ? 'cwall' : 'kwall', rng);
  m.entry = { x: 10, y: 15 };
}

const MAP_BUILD = {
  town: (m, r) => buildTown(m),
  meadow: (m, r) => buildField(m, r, {
    lakes: 2, lakeR: [2, 2.5], density: 0.05, border: [['tree', 3], ['tree2', 2], ['pine2', 1]], kinds: [['tree', 5], ['tree2', 3], ['bush', 3], ['rock', 2], ['stump', 1]],
    road: [[3, 18], [14, 15], [24, 20], [34, 16], [43, 18]],
    portals: [{ x: 2, y: 18, to: 'town', tx: 26, ty: 12, label: '해오름 마을' }, { x: 43, y: 18, to: 'forest', label: '속삭임 숲' }]
  }),
  forest: (m, r) => buildField(m, r, {
    lakes: 2, lakeR: [1.8, 2], density: 0.13, border: [['treeD', 3], ['pine', 3]], kinds: [['treeD', 6], ['pine', 5], ['bushD', 2], ['rockD', 1], ['stump', 1]],
    deco: [['mush', 1]], decoP: 0.02,
    road: [[3, 20], [12, 23], [22, 18], [30, 24], [38, 14], [44, 7]],
    portals: [{ x: 2, y: 20, to: 'meadow', tx: 41, ty: 18, label: '이슬 초원' }, { x: 44, y: 6, to: 'mine', need: 's1', label: '잿빛 폐광' }]
  }),
  mine: (m, r) => buildCave(m, r, {
    road: [[4, 34], [12, 30], [18, 24], [26, 20], [32, 12], [42, 5]], entry: [5, 33],
    portals: [{ x: 3, y: 34, to: 'forest', tx: 42, ty: 7, label: '속삭임 숲' }, { x: 42, y: 4, to: 'marsh', need: 's2', label: '안개 습지' }]
  }),
  marsh: (m, r) => buildField(m, r, {
    lakes: 16, lakeR: [1.4, 2], density: 0.045, border: [['dead', 3], ['bushD', 2], ['treeD', 1]], kinds: [['dead', 4], ['rockD', 2], ['bushD', 2]],
    deco: [['reed', 3], ['bones', 1]], decoP: 0.05,
    road: [[3, 20], [12, 17], [22, 22], [32, 17], [45, 20]],
    portals: [{ x: 2, y: 20, to: 'mine', tx: 40, ty: 5, label: '잿빛 폐광' }, { x: 45, y: 20, to: 'citadel', need: 's3', label: '검은 성채' }]
  }),
  citadel: (m, r) => buildCitadel(m, r),
  scn1: buildArena, scn2: buildArena, scn3: buildArena, scn4: buildArena,
};

/* ---------- 바닥 타일 그리기 ---------- */
function tileRng(x, y, s) { return mulberry32((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)); }
function paintTile(g, m, x, y, fr) {
  const t = m.tiles[y * m.w + x], th = m.theme, px = x * 16, py = y * 16, r = tileRng(x, y, m.def.seed);
  const dots = (col, n, w, h) => { g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(px + Math.floor(r() * (17 - w)), py + Math.floor(r() * (17 - h)), w, h); };
  if (t === T_GRASS || t === T_GRASS2) {
    const c = (t === T_GRASS ? th.grass : th.grass2) || th.grass || th.cave;
    g.fillStyle = c[0]; g.fillRect(px, py, 16, 16); dots(c[1], 7, 1, 2); dots(c[2], 4, 1, 1);
    if (th.flowers && r() < 0.11) {
      const fc = ['#ffffff', '#ffd23f', '#ff9ab8', '#c9b8ff'][Math.floor(r() * 4)], fx = px + 2 + Math.floor(r() * 10), fy = py + 2 + Math.floor(r() * 10);
      g.fillStyle = fc; g.fillRect(fx, fy, 1, 1); g.fillRect(fx + 2, fy + 1, 1, 1); g.fillRect(fx + 1, fy + 3, 1, 1); g.fillStyle = '#ffe98a'; g.fillRect(fx + 1, fy + 1, 1, 1);
    }
  } else if (t === T_PATH) {
    const c = th.path; g.fillStyle = c[0]; g.fillRect(px, py, 16, 16); dots(c[1], 6, 1, 1); dots(c[2], 3, 2, 1);
    const gc = th.grass || th.cave;
    if (gc) {
      g.fillStyle = gc[0];
      const nb = [[0, -1], [0, 1], [-1, 0], [1, 0]];
      for (let s = 0; s < 4; s++) {
        const nt = tileAt(m, x + nb[s][0], y + nb[s][1]); if (!(nt === T_GRASS || nt === T_GRASS2 || nt === T_CAVE)) continue;
        for (let i = 0; i < 16; i++) { if (r() < 0.55) { const d = r() < 0.3 ? 2 : 1; if (s === 0) g.fillRect(px + i, py, 1, d); else if (s === 1) g.fillRect(px + i, py + 16 - d, 1, d); else if (s === 2) g.fillRect(px, py + i, d, 1); else g.fillRect(px + 16 - d, py + i, d, 1); } }
      }
    }
  } else if (t === T_WATER) {
    const c = th.water; g.fillStyle = c[0]; g.fillRect(px, py, 16, 16);
    g.fillStyle = c[1]; for (let i = 0; i < 2; i++) g.fillRect(px + Math.floor(r() * 13), py + 3 + Math.floor(r() * 12), 3, 1);
    g.fillStyle = c[2]; for (let i = 0; i < 3; i++) { const wx = Math.floor(r() * 13), wy = 4 + Math.floor(r() * 11); g.fillRect(px + (wx + fr * 4) % 13, py + wy, 3, 1); }
    if (tileAt(m, x, y - 1) !== T_WATER) { g.fillStyle = shade(c[1], .7); g.fillRect(px, py, 16, 2); g.fillStyle = c[2]; g.fillRect(px, py + 2, 16, 1); }
    if (tileAt(m, x - 1, y) !== T_WATER) { g.fillStyle = c[2]; g.fillRect(px, py + 2, 1, 14); }
    if (tileAt(m, x + 1, y) !== T_WATER) { g.fillStyle = c[2]; g.fillRect(px + 15, py + 2, 1, 14); }
    if (tileAt(m, x, y + 1) !== T_WATER) { g.fillStyle = c[2]; g.fillRect(px, py + 15, 16, 1); }
  } else if (t === T_STONE) {
    const c = th.stone; g.fillStyle = c[0]; g.fillRect(px, py, 16, 16);
    g.fillStyle = c[1]; g.fillRect(px, py + 7, 16, 1); g.fillRect(px, py + 15, 16, 1); g.fillRect(px + 7, py, 1, 7); g.fillRect(px + 15, py, 1, 7); g.fillRect(px + 3, py + 8, 1, 7); g.fillRect(px + 11, py + 8, 1, 7);
    g.fillStyle = c[2]; g.fillRect(px, py, 7, 1); g.fillRect(px + 8, py, 7, 1); g.fillRect(px + 4, py + 8, 7, 1); dots(c[1], 2, 1, 1);
  } else if (t === T_CAVE) {
    const c = th.cave; g.fillStyle = c[0]; g.fillRect(px, py, 16, 16); dots(c[1], 6, 2, 1); dots(c[2], 4, 1, 1);
    if (r() < 0.12) { g.fillStyle = c[1]; const cx = px + 3 + Math.floor(r() * 8), cy = py + 3 + Math.floor(r() * 8); g.fillRect(cx, cy, 3, 1); g.fillRect(cx + 2, cy + 1, 2, 1); g.fillRect(cx + 3, cy + 2, 1, 2); }
  } else if (t === T_FLOOR) {
    const c = th.floor; g.fillStyle = c[0]; g.fillRect(px, py, 16, 16);
    g.fillStyle = c[1]; g.fillRect(px, py + 15, 16, 1); g.fillRect(px + 15, py, 1, 16);
    g.fillStyle = c[2]; g.fillRect(px, py, 15, 1); g.fillRect(px, py, 1, 15); dots(c[1], 3, 1, 1);
    if (r() < 0.1) { g.fillStyle = c[1]; const cx = px + 4 + Math.floor(r() * 7), cy = py + 4 + Math.floor(r() * 7); g.fillRect(cx, cy, 2, 1); g.fillRect(cx + 1, cy + 1, 1, 2); }
  } else if (t === T_CARPET) {
    const c = th.carpet; g.fillStyle = c[0]; g.fillRect(px, py, 16, 16); dots(c[1], 5, 1, 1);
    g.fillStyle = c[2];
    if (tileAt(m, x - 1, y) !== T_CARPET) { g.fillRect(px + 1, py, 1, 16); g.fillStyle = c[1]; g.fillRect(px, py, 1, 16); g.fillStyle = c[2]; }
    if (tileAt(m, x + 1, y) !== T_CARPET) { g.fillRect(px + 14, py, 1, 16); g.fillStyle = c[1]; g.fillRect(px + 15, py, 1, 16); g.fillStyle = c[2]; }
    if ((y & 1) === 0) g.fillRect(px + 7, py + 7, 2, 2);
  } else if (t === T_WOOD) {
    g.fillStyle = '#9c6b3f'; g.fillRect(px, py, 16, 16); g.fillStyle = '#7d5330'; for (let i = 3; i < 16; i += 4) g.fillRect(px, py + i, 16, 1);
    g.fillStyle = '#b8824f'; for (let i = 0; i < 16; i += 4) g.fillRect(px, py + i, 16, 1); dots('#7d5330', 3, 1, 1);
  } else if (t === T_WALL) {
    const c = th.wall || ['#5a5468', '#3a3648']; g.fillStyle = c[0]; g.fillRect(px, py, 16, 16);
  }
}
function bakeGround(m) {
  m.ground = null; m.groundS = null;      // 지금 그림체의 바닥만 구워 둔다
  if (G.gfx === 'soft') bakeGroundSoft(m);
  else { m.ground = []; }
  for (let fr = 0; fr < 2 && m.ground; fr++) {
    const c = mkCanvas(m.w * 16, m.h * 16), g = c.getContext('2d');
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) paintTile(g, m, x, y, fr);
    if (m.wallKey) {
      const wk = G.sprP.obj[m.wallKey];
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { if (m.tiles[y * m.w + x] === T_WALL) blit(g, wk[m.wallVar[y * m.w + x] || 0], x * 16 + 8, y * 16 + 16); }
    }
    m.ground.push(c);
  }
  // 미니맵
  const mc = mkCanvas(m.w, m.h), mg = mc.getContext('2d'), th = m.theme;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const i = y * m.w + x, t = m.tiles[i];
    mg.fillStyle = t === T_WATER ? '#3a6fb0' : (m.solid[i] ? '#1b1826' : (t === T_PATH || t === T_STONE || t === T_CARPET || t === T_WOOD ? '#c9b07a' : th.mini));
    mg.fillRect(x, y, 1, 1);
  }
  m.mini = mc;
}
const _maps = {};
function rebakeMaps() { for (const k in _maps) bakeGround(_maps[k]); }
function getMap(id) {
  if (_maps[id]) return _maps[id];
  const def = ZONES[id], w = def.w, h = def.h, rng = mulberry32(def.seed);
  const m = { id, def, name: def.name, w, h, theme: THEMES[def.theme], tiles: new Uint8Array(w * h), solid: new Uint8Array(w * h), objs: [], portals: [], npcs: [], lights: [], safe: !!def.safe, dark: !!def.dark, entry: null };
  for (let y = 0; y < h; y++) m.objs.push([]);
  MAP_BUILD[id](m, rng);
  if (!m.entry) { const e = ZONE_ENTRY[id]; m.entry = { x: e[0], y: e[1] }; }
  m.solid[m.entry.y * w + m.entry.x] = 0;
  m.reach = flood(m, m.entry.x, m.entry.y);
  bakeGround(m);
  // 메모리 절약: 지금 맵과 마을만 남긴다
  for (const k in _maps) if (k !== 'town') delete _maps[k];
  _maps[id] = m;
  return m;
}
