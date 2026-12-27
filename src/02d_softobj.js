/* ================= 02d soft objects · 일러스트풍 사물, 아이콘, 벽, 집, 바닥 =================
   사물의 원점 (0,0) 은 타일 아래쪽 가운데. 타일 한 칸은 x -8~8, y -16~0. */
function sFoliage(g, cs, col) {      // 겹친 원 무리를 한 덩어리 잎으로: 뒤 덩이부터 그늘·빛을 넣고 잎 무늬를 흩뿌린다
  const edge = () => { g.beginPath(); for (const [x, y, r] of cs) { for (let i = 0; i <= 9; i++) { const a = i / 9 * 6.2832, k = r * (1 + (i % 2) * .09); if (i) g.quadraticCurveTo(x + Math.cos(a - .35) * k * 1.07, y + Math.sin(a - .35) * k * 1.07, x + Math.cos(a) * r, y + Math.sin(a) * r); else g.moveTo(x + r, y); } g.closePath(); } };
  edge(); g.strokeStyle = ink(col); g.lineWidth = 1.15; g.stroke(); g.fillStyle = shadeC(col); g.fill();
  g.save(); edge(); g.clip(); const rnd = mulberry32(Math.round(cs.length * 91 + cs[0][2] * 100));
  for (const [x, y, r] of cs.slice().sort((a, b) => a[1] - b[1])) {
    sEll(g, x + r * .1, y + r * .12, r, r); g.fillStyle = shadeC(col); g.fill(); sEll(g, x + r * .16, y - r * .14, r * .9, r * .84); g.fillStyle = col; g.fill(); sEll(g, x + r * .3, y - r * .36, r * .58, r * .46, .3); g.fillStyle = shade(col, 1.2); g.fill();
    for (let i = 0; i < r * 2.4; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r * .92, lx = x + Math.cos(a) * d, ly = y + Math.sin(a) * d, up = ly < y - r * .1; g.beginPath(); g.ellipse(lx, ly, .85, .42, a, 0, 6.2832); g.fillStyle = up ? rgba(shade(col, 1.42), .6) : rgba(shade(col, .55), .4); g.fill(); }
  }
  g.restore();
}
function sTrunk(g, w, hgt, col) { cel(g, () => { g.beginPath(); g.moveTo(-w - 1.4, .5); g.quadraticCurveTo(-w * .7, -1.4, -w * .75, -hgt); g.lineTo(w * .75, -hgt); g.quadraticCurveTo(w * .7, -1.4, w + 1.6, .5); g.quadraticCurveTo(w * .4, -.3, 0, .7); g.quadraticCurveTo(-w * .5, -.2, -w - 1.4, .5); g.closePath(); }, col, .5); sLine(g, [-w * .2, -hgt + 1, -w * .3, -.8], rgba(shade(col, .6), .6), .35); }
function sShard(g, x, y, hgt, w, a, col) { g.save(); g.translate(x, y); g.rotate(a); sPoly(g, [-w, 0, -w * .9, -hgt * .62, 0, -hgt, w * .9, -hgt * .62, w, 0], .2); sTone(g, col, -hgt, 0, .45); sPoly(g, [0, -hgt, w * .9, -hgt * .62, w, 0, .1, 0]); g.fillStyle = rgba(shade(col, .6), .35); g.fill(); sGloss(g, -w * .4, -hgt * .5, w * .18, hgt * .3, 0, .7); g.restore(); }
function sFlame(g, f, y) {
  const t = [-1.1, .9, 0][f % 3];
  sGlow(g, 0, y - 3.5, 8, '#ffb347', .55);
  g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(-4.2, y, -3.8, y - 4.2, -1.4, y - 5.6); g.quadraticCurveTo(-.2, y - 6.6, t, y - 9); g.quadraticCurveTo(t + 1.2, y - 6.4, 2, y - 5.4); g.bezierCurveTo(4, y - 3.8, 4.2, y, 0, y); g.closePath(); sTone(g, '#ff8a3c', y - 9, y, .4);
  g.beginPath(); g.moveTo(0, y - .4); g.bezierCurveTo(-2.4, y - .4, -2.2, y - 2.8, -.7, y - 3.7); g.quadraticCurveTo(0, y - 4.4, t * .5, y - 5.8); g.quadraticCurveTo(.8, y - 4.2, 1.2, y - 3.6); g.bezierCurveTo(2.4, y - 2.6, 2.4, y - .4, 0, y - .4); g.closePath(); sFlat(g, '#ffe07a');
}
const LEAF = { n: ['#4f9a4a', '#7a5430'], l: ['#66b254', '#7a5430'], d: ['#2f6e4a', '#5a4030'] };
const STONE = { n: '#9a97a6', d: '#635e70' };
const SOBJ = {
  tree: [[-11, -28, 11, 2], g => { sTrunk(g, 1.6, 9, LEAF.n[1]); sFoliage(g, [[0, -16.6, 7.4], [-5.3, -13, 5.2], [5.3, -13, 5.2], [-2.8, -21.2, 4.8], [3.2, -20.8, 4.6]], LEAF.n[0]); }],
  tree2: [[-11, -28, 11, 2], g => { sTrunk(g, 1.6, 9, LEAF.l[1]); sFoliage(g, [[0, -17, 7], [-5.6, -13.6, 4.8], [5, -12.6, 5.4], [1.4, -21.6, 5]], LEAF.l[0]); for (const [x, y] of [[-4, -15], [3.6, -18.4], [5.4, -12]]) { sEll(g, x, y, .8, .8); sFlat(g, '#ff8a8a', .25); } }],
  treeD: [[-11, -28, 11, 2], g => { sTrunk(g, 1.7, 9, LEAF.d[1]); sFoliage(g, [[0, -16.6, 7.4], [-5.3, -13, 5.2], [5.3, -13, 5.2], [-2.8, -21.2, 4.8], [3.2, -20.8, 4.6]], LEAF.d[0]); }],
  pine: [[-10, -30, 10, 2], g => sPine(g, LEAF.d)], pine2: [[-10, -30, 10, 2], g => sPine(g, LEAF.n)],
  bush: [[-9, -12, 9, 2], g => { sFoliage(g, [[-3.7, -3.5, 3.8], [3.7, -3.5, 3.8], [0, -5.8, 4.4]], LEAF.n[0]); for (const [x, y] of [[-3.4, -4.6], [1.4, -6.4], [4, -3.2], [-.6, -2.6]]) { sEll(g, x, y, .8, .8); sFlat(g, '#e5484d', .25); } }],
  bushD: [[-9, -12, 9, 2], g => { sFoliage(g, [[-3.7, -3.5, 3.8], [3.7, -3.5, 3.8], [0, -5.8, 4.4]], LEAF.d[0]); for (const [x, y] of [[-3.4, -4.6], [1.4, -6.4], [4, -3.2]]) { sEll(g, x, y, .75, .75); sFlat(g, '#ffd23f', .25); } }],
  rock: [[-9, -11, 9, 2], g => sRock(g, STONE.n)], rockD: [[-9, -11, 9, 2], g => sRock(g, STONE.d)],
  stump: [[-7, -9, 7, 2], g => { sPoly(g, [-4.5, -4.8, 4.5, -4.8, 5.2, .2, -5.2, .2], 1); sTone(g, '#7a5430', -4.8, .2); sEll(g, 0, -4.9, 4.6, 1.9); sTone(g, '#d2aa74', -6.8, -3); g.strokeStyle = rgba('#8a6a40', .7); g.lineWidth = .3; sEll(g, 0, -4.9, 2.8, 1.1); g.stroke(); sEll(g, 0, -4.9, 1.2, .5); g.stroke(); }],
  fence: [[-9, -12, 9, 2], g => { for (const y of [-7.8, -3.8]) { sPoly(g, [-8.6, y - .9, 8.6, y - .9, 8.6, y + .9, -8.6, y + .9], .6); sTone(g, '#b08a5a', y - .9, y + .9, .45); } for (const x of [-5.4, 5.4]) { sPoly(g, [x - 1.2, .2, x - 1.2, -9.6, x, -10.8, x + 1.2, -9.6, x + 1.2, .2], .5); sTone(g, '#c29a66', -10.8, .2, .45); } }],
  lamp: [[-10, -27, 10, 2], g => { sGlow(g, 0, -18.4, 9.5, '#ffe9a0', .6); sEll(g, 0, -.3, 2.4, 1); sTone(g, '#3a3648', -1.3, .7, .45); sLimb(g, 0, -.4, 0, -15.6, 1.1, '#4a4658'); sPoly(g, [-3, -20.4, 0, -23.4, 3, -20.4], .5); sTone(g, '#3a3648', -23.4, -20.4, .45); sPoly(g, [-2.4, -20.4, 2.4, -20.4, 1.9, -15.6, -1.9, -15.6], .5); sTone(g, '#ffe07a', -20.4, -15.6, .5); sGloss(g, -.6, -18.4, .6, 1.4, 0, .7); }],
  well: [[-11, -24, 11, 2], g => {
    sPoly(g, [-7, -6.6, 7, -6.6, 7.5, .2, -7.5, .2], 1.4); sTone(g, '#9a9faa', -6.6, .2);
    for (const [x, y, w] of [[-5.6, -4.4, 3.4], [-1.4, -4.4, 3.8], [3.2, -4.4, 3.2], [-3.8, -1.8, 3.6], [.6, -1.8, 3.6]]) { sPoly(g, [x, y, x + w, y, x + w, y + 1.9, x, y + 1.9], .6); g.strokeStyle = rgba('#5c6170', .55); g.lineWidth = .3; g.stroke(); }
    sEll(g, 0, -6.7, 7.2, 2.6); sTone(g, '#b8bdc8', -9.3, -4.1); sEll(g, 0, -6.5, 5.3, 1.7); sFlat(g, '#3d7fd6', .35); sGloss(g, -1.6, -6.9, 1.6, .4, 0, .5);
    sLimb(g, -6, -6.8, -6, -17.4, 1.2, '#7a5430'); sLimb(g, 6, -6.8, 6, -17.4, 1.2, '#7a5430'); sLimb(g, -6, -14.8, 6, -14.8, .8, '#7a5430');
    sLine(g, [0, -14.8, 0, -10.6], '#d9c08a', .35); sPoly(g, [-1.5, -10.8, 1.5, -10.8, 1.2, -8.2, -1.2, -8.2], .4); sTone(g, '#a8783f', -10.8, -8.2, .4);
    sPoly(g, [-9.4, -16.4, 0, -22.4, 9.4, -16.4], 1); sTone(g, '#b85a40', -22.4, -16.4);
  }],
  anvil: [[-9, -13, 9, 2], g => { sTrunk(g, 3, 4.4, '#7a5430'); celPoly(g, [-7.4, -10.4, 5.6, -10.4, 5.6, -8, 2.8, -7.2, 2, -5.4, 3.6, -4.2, -3.6, -4.2, -2, -5.4, -2.8, -7.4, -6, -8.4], .4, '#77728a', .5); sLine(g, [-6.4, -9.9, 5, -9.9], 'rgba(255,255,255,.5)', .5); }],
  crate: [[-8, -14, 8, 2], g => { sPoly(g, [-6, -12, 6, -12, 6, .2, -6, .2], 1); sTone(g, '#b0803f', -12, .2); g.strokeStyle = ink('#b0803f'); g.lineWidth = .45; sPoly(g, [-4.5, -10.5, 4.5, -10.5, 4.5, -1.3, -4.5, -1.3], .5); g.stroke(); sLine(g, [-4.5, -10.5, 4.5, -1.3], ink('#b0803f'), .5); sLine(g, [4.5, -10.5, -4.5, -1.3], ink('#b0803f'), .5); sGloss(g, -3, -11, 2, .4, 0, .3); }],
  board: [[-9, -19, 9, 2], g => {
    sLimb(g, -4.8, 0, -4.8, -8, 1.1, '#7a5430'); sLimb(g, 4.8, 0, 4.8, -8, 1.1, '#7a5430');
    sPoly(g, [-7.2, -15.4, 7.2, -15.4, 7.2, -5.2, -7.2, -5.2], .9); sTone(g, '#b0803f', -15.4, -5.2);
    for (const [x, y, a] of [[-3.6, -11.6, -.1], [.6, -10.2, .08], [4, -12.2, -.05]]) { g.save(); g.translate(x, y); g.rotate(a); sPoly(g, [-1.6, -2.2, 1.6, -2.2, 1.6, 2.2, -1.6, 2.2], .3); sFlat(g, '#f4ead2', .3); sLine(g, [-.9, -.4, .9, -.4], '#a59a80', .3); sLine(g, [-.9, .7, .5, .7], '#a59a80', .3); sEll(g, 0, -1.6, .45, .45); sFlat(g, '#e5484d'); g.restore(); }
    sPoly(g, [-8, -16.8, 8, -16.8, 7.5, -15, -7.5, -15], .4); sTone(g, '#7a5430', -16.8, -15, .45);
  }],
  way: [[-10, -21, 10, 2], g => { sGlow(g, 0, -10, 10, '#59d0ff', .5); sEll(g, 0, -.9, 5.4, 1.9); sTone(g, '#8d8a99', -2.8, 1); sEll(g, 0, -2.4, 3.8, 1.4); sTone(g, '#a4a1b0', -3.8, -1); sShard(g, 0, -2.6, 15, 3, 0, '#59d0ff'); }],
  crystal: [[-9, -15, 9, 2], g => sCrystals(g, '#59d0ff')], crystalV: [[-9, -15, 9, 2], g => sCrystals(g, '#b07aff')],
  stal: [[-6, -13, 6, 2], g => { sPoly(g, [-3.8, .2, -1.3, -6, 0, -10.8, 1.7, -5, 4, .2], .5); sTone(g, '#6e6880', -10.8, .2); sLine(g, [-.6, -8, -1.6, -2], rgba('#a39eb6', .7), .4); }],
  dead: [[-9, -19, 9, 2], g => { const c = '#6a6070'; sLimb(g, 0, -8, -5, -14, 1.1, c); sLimb(g, -3.4, -12, -7, -12.6, .7, c); sLimb(g, 0, -8.5, 4.8, -13.6, 1, c); sLimb(g, 3, -11.8, 7, -10.8, .7, c); sLimb(g, 0, -9, .7, -16.8, .9, c); sLimb(g, .4, -13.6, -1.9, -16.6, .6, c); sTrunk(g, 1.5, 9.4, c); }],
  reed: [[-6, -14, 6, 2], g => { for (const [x, tx, hh] of [[-2, -3.6, 9], [0, .6, 11.6], [2, 3.8, 8.4]]) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x, -hh * .6, tx, -hh); g.strokeStyle = ink('#6f9a5a'); g.lineWidth = 1.2; g.stroke(); g.strokeStyle = '#7fae66'; g.lineWidth = .6; g.stroke(); } for (const [x, y] of [[.5, -10.6], [-3.3, -8.2]]) { sPoly(g, [x - .8, y - 2, x + .8, y - 2, x + .8, y + 1, x - .8, y + 1], .7); sTone(g, '#8a5a2f', y - 2, y + 1, .4); } }],
  pillar: [[-8, -24, 8, 2], g => { sPoly(g, [-5.4, -2.6, 5.4, -2.6, 6.2, .2, -6.2, .2], .6); sTone(g, '#5e6380', -2.6, .2); sPoly(g, [-3.8, -18.4, 3.8, -18.4, 3.8, -2.6, -3.8, -2.6], .4); sTone(g, '#6c7190', -18.4, -2.6); for (const x of [-1.6, 0, 1.6]) sLine(g, [x, -17.4, x, -3.6], rgba('#3a3d52', .45), .35); sGloss(g, -2.6, -10.4, .45, 6.4, 0, .22); sPoly(g, [-5.8, -21, 5.8, -21, 4.7, -18.2, -4.7, -18.2], .6); sTone(g, '#7a7f9e', -21, -18.2); }],
  dummy: [[-8, -18, 8, 2], g => { sEll(g, 0, -.2, 3, 1); sTone(g, '#7a5430', -1.2, .8, .4); sLimb(g, 0, -.4, 0, -6, 1.2, '#7a5430'); sLimb(g, -5.8, -9.8, 5.8, -9.8, 1.1, '#7a5430'); sEll(g, 0, -7.4, 3.7, 4); sTone(g, '#dcc48e', -11.4, -3.4); sEll(g, 0, -7.2, 2, 2); sFlat(g, '#ffffff', .3); sEll(g, 0, -7.2, 1, 1); sFlat(g, '#e5484d'); sEll(g, 0, -13.4, 2.9, 2.7); sTone(g, '#dcc48e', -16.1, -10.7); for (const s of [-1, 1]) { sLine(g, [s * 1.1 - .45, -14.1, s * 1.1 + .45, -13.2], '#3a2a1a', .35); sLine(g, [s * 1.1 + .45, -14.1, s * 1.1 - .45, -13.2], '#3a2a1a', .35); } }],
  nest: [[-9, -10, 9, 2], g => { sEll(g, 0, -2.2, 7.2, 3); sTone(g, '#b89a5a', -5.2, .8); sEll(g, 0, -2.8, 5.4, 1.9); sFlat(g, '#7a6030'); for (const [x, c] of [[-3, '#ffb38a'], [0, '#a8d8ff'], [3, '#d2cde0']]) { sEll(g, x, -4.4 - (x ? 0 : .5), 1.9, 2.3); sTone(g, c, -7, -2, .4); sGloss(g, x - .6, -5.4, .5, .7, 0, .6); } g.beginPath(); g.ellipse(0, -2.2, 7.2, 3, 0, 0, Math.PI); g.closePath(); sTone(g, '#c2a466', -2.2, .8); for (const x of [-4.6, -1.6, 1.8, 4.6]) sLine(g, [x, -1.6, x + 1.2, -.2], rgba('#7a6030', .7), .35); }],
  bones: [[-6, -7, 6, 2], g => { const b = (x0, y0, x1, y1) => { sLimb(g, x0, y0, x1, y1, .9, '#e9e2cf'); for (const [x, y] of [[x0, y0], [x1, y1]]) { sEll(g, x, y, .9, .9); sFlat(g, '#e9e2cf', .3); } }; b(-3.2, -1, 3.2, -3.4); b(-2.8, -3.6, 3, -.9); }],
  mush: [[-5, -8, 5, 2], g => { sPoly(g, [-1.2, -3.4, 1.2, -3.4, 1.5, .1, -1.5, .1], .6); sTone(g, '#f4e9cf', -3.4, .1, .4); sBlob(g, [-4, -2.8, -3.4, -5.8, 0, -7.4, 3.4, -5.8, 4, -2.8, 0, -2.2]); sTone(g, '#dd4b43', -7, -2.4, .45); sEll(g, -1.2, -5, .7, .5); sFlat(g, '#fff4e0'); sEll(g, 1.6, -4.2, .5, .4); sFlat(g, '#fff4e0'); }],
};
function sPine(g, L) {
  sTrunk(g, 1.4, 6, L[1]);
  for (const [w, yb, yt, k] of [[9.2, -3.2, -15.5, .84], [7.4, -9.6, -21.6, .98], [5.4, -15.8, -28, 1.12]]) {
    const c = shade(L[0], k), p = () => { g.beginPath(); g.moveTo(0, yt); g.quadraticCurveTo(w * .35, (yt + yb) / 2, w, yb + .6); for (let i = 0; i < 4; i++) { const x0 = w - i * w / 2, x1 = x0 - w / 2; g.quadraticCurveTo(x0 - w * .12, yb + 1.9, (x0 + x1) / 2, yb - .2); g.lineTo(x1, yb + (i < 3 ? 1.2 : .6)); } g.quadraticCurveTo(-w * .35, (yt + yb) / 2, 0, yt); g.closePath(); };
    cel(g, p, c, .52, 1.3, -.8); g.save(); p(); g.clip(); for (let i = 0; i < 5; i++) sLine(g, [w * (.1 + i * .17), yb - 1.6 - (4 - i) * 1.5, w * (.2 + i * .17), yb - .4 - (4 - i) * 1.4], rgba(shade(c, 1.5), .6), .5); g.restore();
  }
}
function sRock(g, col) {
  celBlob(g, [4.6, .6, 4.4, -1.8, 6.6, -2.8, 8.6, -1.4, 8.4, .6], col, .42);
  const p = () => sPoly(g, [-6.8, .5, -7.4, -4, -4.4, -8.4, 1.6, -9.6, 5.8, -6.6, 6.8, -1.6, 5.4, .6], .8); cel(g, p, col, .55, 1.4, -1.2); g.save(); p(); g.clip(); sPoly(g, [-4.2, -8.4, 1.6, -9.6, 5.6, -6.8, 2.2, -5.2, -2, -5.4]); g.fillStyle = shade(col, 1.26); g.fill(); sLine(g, [-2, -5.4, -3.4, -.4], rgba(shade(col, .5), .55), .4); sLine(g, [2.2, -5.2, 3.4, -1.2], rgba(shade(col, .5), .55), .4); g.restore();
  for (const [x, w] of [[-5.6, 2], [3.4, 1.6]]) { g.beginPath(); g.moveTo(x - w, .7); g.quadraticCurveTo(x - w * .6, -2, x - w * .2, .4); g.quadraticCurveTo(x, -2.6, x + w * .3, .4); g.quadraticCurveTo(x + w * .7, -1.8, x + w, .7); g.closePath(); sFlat(g, '#5f9a4a', .28); }
}
function sCrystals(g, col) {
  sGlow(g, 0, -5, 9, col, .4);
  sBlob(g, [-6, .3, -6.4, -2.2, 0, -3.4, 6.4, -2.2, 6, .3, 0, .9]); sTone(g, '#5a5468', -3, .8);
  sShard(g, -3.4, -1.4, 7.4, 1.7, -.38, col); sShard(g, 3.6, -1.2, 6.2, 1.6, .42, col); sShard(g, 0, -1.6, 11.4, 2.2, .04, col);
}
function sPortal(g, f, c1, c2) {
  sGlow(g, 0, -9, 13, c1, .45);
  const inner = () => { g.beginPath(); g.moveTo(-5, .2); g.lineTo(-5, -10); g.arc(0, -10, 5, Math.PI, 0); g.lineTo(5, .2); g.closePath(); };
  inner(); const gr = g.createRadialGradient(0, -8.5, .5, 0, -8.5, 9.5); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.35, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fill();
  g.save(); inner(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = .7; for (let i = 0; i < 3; i++) { const a = f * 2.094 + i * 2.094; g.beginPath(); g.arc(0, -8.5, 2 + i * 1.7, a, a + 2.5); g.stroke(); } g.restore();
  g.beginPath(); g.moveTo(-7.8, .2); g.lineTo(-7.8, -10); g.arc(0, -10, 7.8, Math.PI, 0); g.lineTo(7.8, .2); g.lineTo(5, .2); g.lineTo(5, -10); g.arc(0, -10, 5, 0, Math.PI, true); g.lineTo(-5, .2); g.closePath(); sTone(g, '#9a97a6', -17.8, .2);
  g.strokeStyle = rgba('#55506a', .6); g.lineWidth = .35; for (const y of [-3, -6.4, -9.8]) { sLine(g, [-7.8, y, -5, y], g.strokeStyle, .35); sLine(g, [5, y, 7.8, y], g.strokeStyle, .35); } for (const a of [-2.5, -2, -1.571, -1.14, -.64]) sLine(g, [Math.cos(a) * 5, -10 + Math.sin(a) * 5, Math.cos(a) * 7.8, -10 + Math.sin(a) * 7.8], g.strokeStyle, .35);
}
/* ---------- 벽 블록: 윗면 16 + 앞면 8. 이음매가 보이지 않게 가장자리는 평평하게 둔다 ---------- */
const WALLC = { cwall: ['#6c6682', '#3c3749', '#8a84a0'], kwall: ['#5a5f7a', '#363a50', '#7a809e'] };
function sWallTop(g, key, v) {      // (-8,-24)~(8,-8)
  const c = WALLC[key]; g.fillStyle = c[0]; g.fillRect(-8, -24, 16, 16);
  const r = mulberry32(900 + v * 31 + key.length);
  for (let i = 0; i < 3; i++) { const x = -5 + r() * 10, y = -21.5 + r() * 11, w = .7 + r() * 1.1; sEll(g, x, y, w, w * .6); g.fillStyle = rgba(i % 2 ? c[2] : c[1], .2); g.fill(); }
  if (key === 'cwall') sLine(g, [-3 + v * 2, -19, -1 + v * 2, -16.5, -2.4 + v * 2, -13.6], rgba(c[1], .3), .3);
  else { g.strokeStyle = rgba(c[1], .3); g.lineWidth = .3; g.strokeRect(-6.5, -22.5, 13, 13); }
}
function sWallFront(g, key, v) {      // (-8,-8)~(8,0)
  const c = WALLC[key], gr = g.createLinearGradient(0, -8, 0, 0); gr.addColorStop(0, shade(c[1], 1.15)); gr.addColorStop(1, shade(c[1], .72)); g.fillStyle = gr; g.fillRect(-8, -8, 16, 8);
  g.strokeStyle = rgba('#1d1a28', .5); g.lineWidth = .35;
  if (key === 'kwall') { sLine(g, [-8, -4, 8, -4], g.strokeStyle, .35); for (const x of [-4, 4]) sLine(g, [x, -8, x, -4], g.strokeStyle, .35); for (const x of [-8, 0, 8]) sLine(g, [x, -4, x, 0], g.strokeStyle, .35); }
  else { sLine(g, [-8, -4.4, -2, -3.6, 3, -4.6, 8, -4], g.strokeStyle, .35); sLine(g, [-3 + v, -8, -2, -3.6], g.strokeStyle, .35); sLine(g, [3, -4.6, 4 - v, 0], g.strokeStyle, .35); }
  g.fillStyle = rgba(c[2], .8); g.fillRect(-8, -8.5, 16, 1);
  if (v === 2 && key === 'kwall') { sPoly(g, [-3, -8.4, 3, -8.4, 3, -1.4, 0, -2.8, -3, -1.4], .3); sTone(g, '#8e2a3a', -8.4, -1.4, .4); sEll(g, 0, -5.6, 1.1, 1.1); sFlat(g, '#f0c75a', .25); }
}
function softWall(key, front) { return [0, 1, 2].map(v => sprS(-8, -24, 8, 0, g => { sWallTop(g, key, v % 2); if (front) sWallFront(g, key, v); })); }
/* ---------- 마을 건물 (가로 3칸): 집마다 생김새가 다르다. 연기·깃발·불빛은 화면에서 따로 움직인다(HFX) ---------- */
const TIM = '#6e4526';
function hWall(g, x0, y0, x1, y1, col) {
  celPoly(g, [x0, y0, x1, y0, x1, y1, x0, y1], .4, col, .5, 1.4, 0); const r = mulberry32(Math.round(x0 * 7 + y0)); g.save(); sPoly(g, [x0, y0, x1, y0, x1, y1, x0, y1]); g.clip();
  for (let i = 0; i < 12; i++) { sEll(g, x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 1 + r() * 3, .5 + r()); g.fillStyle = rgba(r() < .5 ? shade(col, 1.2) : shade(col, .82), .28); g.fill(); } g.fillStyle = 'rgba(46,24,66,.26)'; g.fillRect(x0, y0, x1 - x0, 3.4); g.restore();
}
function hBeam(g, x0, y0, x1, y1, w) { const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a) * w / 2, ny = Math.cos(a) * w / 2; celPoly(g, [x0 + nx, y0 + ny, x1 + nx, y1 + ny, x1 - nx, y1 - ny, x0 - nx, y0 - ny], .15, TIM, .36, .3, -.3); }
function hStone(g, x0, y0, x1, y1, col, n) {
  g.save(); sPoly(g, [x0, y0, x1, y0, x1, y1, x0, y1], .5); g.fillStyle = shadeC(col); g.fill(); g.strokeStyle = ink(col); g.lineWidth = .55; g.stroke(); g.clip(); const r = mulberry32(Math.round(x0 * 13 + y1 * 5 + 99)), hh = (y1 - y0) / n;
  for (let k = 0; k < n; k++) for (let x = x0 - r() * 3; x < x1;) { const w = 2.6 + r() * 3; sPoly(g, [x + .25, y0 + k * hh + .25, x + w - .25, y0 + k * hh + .25, x + w - .25, y0 + (k + 1) * hh - .25, x + .25, y0 + (k + 1) * hh - .25], .8); g.fillStyle = shade(col, .9 + r() * .26); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + .8, y0 + k * hh + .45, w - 1.8, .4); x += w; } g.restore();
}
function hRoof(g, p, col, y0, y1) {      // 기와: 줄마다 겹친 비늘. 몇 장은 색이 다르다
  const path = () => sPoly(g, p, .9); cel(g, path, col, .6, 1.4, -1); g.save(); path(); g.clip(); const r = mulberry32(Math.round(y0 * 31 + p[0]));
  for (let y = y0 + 1.2, k = 0; y < y1 + 3; y += 3.1, k++) for (let x = -34 + (k % 2) * 2.1; x < 34; x += 4.2) { const q = r(); g.beginPath(); g.moveTo(x - 2.1, y - 1.6); g.lineTo(x - 2.1, y); g.quadraticCurveTo(x, y + 2.6, x + 2.1, y); g.lineTo(x + 2.1, y - 1.6); g.closePath(); g.fillStyle = q < .16 ? shade(col, 1.22) : (q < .32 ? shade(col, .84) : shade(col, 1.03)); g.fill(); g.strokeStyle = rgba(ink(col), .55); g.lineWidth = .32; g.stroke(); }
  const gr = g.createLinearGradient(-26, 0, 26, 0); gr.addColorStop(0, 'rgba(40,16,60,.34)'); gr.addColorStop(.55, 'rgba(40,16,60,0)'); gr.addColorStop(1, 'rgba(255,240,200,.16)'); g.fillStyle = gr; g.fillRect(-34, y0 - 4, 68, y1 - y0 + 10); g.restore(); path(); g.strokeStyle = ink(col); g.lineWidth = .6; g.stroke();
}
function hWin(g, x, y, w, h, o) {      // 불 켜진 창. o.arch 둥근 창, o.box 꽃 상자, o.sh 덧문 색
  o = o || {}; const p = d => () => { g.beginPath(); if (o.arch) { g.moveTo(x - w / 2 - d, y + h + d); g.lineTo(x - w / 2 - d, y + w / 2); g.arc(x, y + w / 2, w / 2 + d, Math.PI, 0); g.lineTo(x + w / 2 + d, y + h + d); g.closePath(); } else g.rect(x - w / 2 - d, y - d, w + d * 2, h + d * 2); };
  if (o.sh) for (const q of [-1, 1]) { celPoly(g, [x + q * (w / 2 + .9), y - .6, x + q * (w / 2 + 3.4), y - .2, x + q * (w / 2 + 3.4), y + h + .4, x + q * (w / 2 + .9), y + h + .6], .2, o.sh, .4); for (let i = 1; i < 4; i++) sLine(g, [x + q * (w / 2 + 1.3), y + h * i / 4, x + q * (w / 2 + 3), y + h * i / 4], rgba(ink(o.sh), .7), .3); }
  cel(g, p(1), TIM, .42); p(0)(); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#ffb84f'); gr.addColorStop(.6, '#ffe08a'); gr.addColorStop(1, '#fff3c4'); g.fillStyle = gr; g.fill(); g.strokeStyle = ink(TIM); g.lineWidth = .3; g.stroke();
  sLine(g, [x, y, x, y + h], TIM, .55); sLine(g, [x - w / 2, y + h * .45, x + w / 2, y + h * .45], TIM, .55); g.save(); p(0)(); g.clip(); sPoly(g, [x - w * .4, y + h, x + w * .1, y, x + w * .32, y, x - w * .16, y + h]); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill(); g.restore();
  if (o.box) { const by = y + h + 1.4; celPoly(g, [x - w / 2 - 1.8, by, x + w / 2 + 1.8, by, x + w / 2 + 1.2, by + 2.4, x - w / 2 - 1.2, by + 2.4], .3, '#9a6636', .4); const n = Math.round(w / 1.7); for (let i = 0; i <= n; i++) { const fx = x - w / 2 - .6 + i * (w + 1.2) / n; sEll(g, fx, by - .3, 1.25, 1.1); sFlat(g, '#5fa04a', .28); sEll(g, fx, by - 1.3 - (i % 2) * .5, .85, .8); sFlat(g, ['#ff7a8a', '#ffd86a', '#ffffff', '#c9a2ff'][i % 4], .24); } }
}
function hDoor(g, x, y, w, h, col) {
  const p = d => () => { g.beginPath(); g.moveTo(x - w / 2 - d, y); g.lineTo(x - w / 2 - d, y - h + w / 2); g.arc(x, y - h + w / 2, w / 2 + d, Math.PI, 0); g.lineTo(x + w / 2 + d, y); g.closePath(); };
  cel(g, p(1.3), '#a9a4b4', .48); g.save(); p(1.3)(); g.clip(); for (let i = 0; i < 9; i++) { const a = Math.PI + i * .3927; sLine(g, [x + Math.cos(a) * w / 2, y - h + w / 2 + Math.sin(a) * w / 2, x + Math.cos(a) * (w / 2 + 2), y - h + w / 2 + Math.sin(a) * (w / 2 + 2)], 'rgba(60,50,80,.6)', .35); } g.restore(); cel(g, p(0), col, .45); g.save(); p(0)(); g.clip(); for (let i = 1; i < 5; i++) sLine(g, [x - w / 2 + i * w / 5, y - h, x - w / 2 + i * w / 5, y], rgba(ink(col), .7), .35); for (const k of [.3, .72]) { g.fillStyle = '#4a4658'; g.fillRect(x - w / 2, y - h * k, w * .7, .9); } g.restore();
  celEll(g, x + w * .28, y - h * .42, .75, .75, GOLD, .3); celPoly(g, [x - w / 2 - 2, y, x + w / 2 + 2, y, x + w / 2 + 2.6, y + 1.5, x - w / 2 - 2.6, y + 1.5], .3, '#b4b0c0', .42);
}
function hSign(g, x, y, k) {      // 처마 밑에 매달린 간판
  hBeam(g, x - 4.4, y - 1.4, x + 4.4, y - 1.4, .9); for (const q of [-3, 3]) sLine(g, [x + q, y - 1, x + q, y + 1], '#4a4658', .4); cel(g, () => sPoly(g, [x - 4.6, y + .8, x + 4.6, y + .8, x + 4.6, y + 8.2, x, y + 9.6, x - 4.6, y + 8.2], .8), '#f0dfb2', .52); g.save(); g.translate(x, y + 4.8);
  if (k === 'shop') { celPoly(g, [-.8, -3.4, .8, -3.4, .8, -1.6, -.8, -1.6], .2, '#8a5a2f', .3); celEll(g, 0, .6, 2.6, 2.4, '#e5484d', .38); sGloss(g, .9, -.2, .7, .5, 0, .8); }
  else if (k === 'smith') { celPoly(g, [-3.4, -2, 3, -2, 1.6, .2, 1, .2, 1, 1.4, 2.4, 2.6, -2.4, 2.6, -1, 1.4, -1, .2, -3, -.8], .2, '#6a6580', .36); }
  else if (k === 'inn') { g.beginPath(); g.arc(-.3, 0, 2.9, .6, 5.3); g.arc(1.1, -.5, 2.2, 4.6, 1.1, true); g.closePath(); sFlat(g, '#f0b541', .36); g.fillStyle = '#f0b541'; softStarPath(g, 2.2, -1.2, 1.1); g.fill(); }
  else if (k === 'trainer') for (const q of [-1, 1]) { g.save(); g.rotate(q * .75); celPoly(g, [-.55, 1.2, -.55, -3, 0, -3.8, .55, -3, .55, 1.2], 0, '#dbe5f2', .3); celPoly(g, [-1.5, 1.2, 1.5, 1.2, 1.5, 1.9, -1.5, 1.9], .1, GOLD, .26); celPoly(g, [-.4, 1.9, .4, 1.9, .4, 3.2, -.4, 3.2], .1, TIM, .26); g.restore(); }
  else { g.beginPath(); softStarPath(g, 0, 0, 3.1); sFlat(g, '#f0b541', .36); } g.restore();
}
function softStarPath(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.571, k = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); }
function hChimney(g, x, y0, y1) { hStone(g, x - 3, y0, x + 3, y1, '#a29cae', 4); celPoly(g, [x - 3.9, y0 - 1.6, x + 3.9, y0 - 1.6, x + 3.9, y0 + .4, x - 3.9, y0 + .4], .3, '#847e96', .45); }
function hBarrel(g, x, y) { cel(g, () => { g.beginPath(); g.moveTo(x - 2.4, y - 6); g.quadraticCurveTo(x - 3.4, y - 3, x - 2.4, y); g.quadraticCurveTo(x, y + .8, x + 2.4, y); g.quadraticCurveTo(x + 3.4, y - 3, x + 2.4, y - 6); g.closePath(); }, '#a8703a', .45); for (const k of [-4.6, -1.5]) sLine(g, [x - 2.9, y + k, x, y + k + .6, x + 2.9, y + k], '#5c586c', .7); celEll(g, x, y - 6, 2.4, .9, '#c48a4e', .4); }
function hCrate(g, x, y, w, cols) { celPoly(g, [x, y - 3.6, x + w, y - 3.6, x + w, y, x, y], .3, '#b98046', .42); sLine(g, [x + .3, y - 1.8, x + w - .3, y - 1.8], rgba(TIM, .8), .35); for (let i = 0; i < w / 1.5 - .6; i++) { const c = cols[i % cols.length]; celEll(g, x + 1.1 + i * 1.5, y - 4 - (i % 2) * .5, 1.05, 1, c, .28); sGloss(g, x + 1.4 + i * 1.5, y - 4.5 - (i % 2) * .5, .25, .2, 0, .8); } }
const HOUSE = {
  shop(g) {
    hWall(g, -22, -26, 22, 0, '#f2e3c2'); hStone(g, -22.6, -4, 22.6, .4, '#a8a2b2', 2);
    for (const x of [-21.4, 21.4]) hBeam(g, x, -26, x, -3.6, 1.8);
    sPoly(g, [-18.4, -17.4, 5.4, -17.4, 5.4, -5.4, -18.4, -5.4]); sFlat(g, '#3a2436', .5); const gl = g.createLinearGradient(0, -17, 0, -5); gl.addColorStop(0, 'rgba(255,190,90,.55)'); gl.addColorStop(1, 'rgba(255,190,90,.1)'); g.fillStyle = gl; g.fill();
    hBeam(g, -17.6, -12.2, 4.8, -12.2, .8); for (const [x, c] of [[-16, '#e5484d'], [-13.2, '#4c8dff'], [-10.4, '#7ce38b'], [-7.6, '#c9a2ff'], [-4.8, '#ffd23f'], [-2, '#ff8aa8'], [1, '#4c8dff'], [3.4, '#e5484d']]) { celPoly(g, [x - .4, -15.8, x + .4, -15.8, x + .4, -14.6, x - .4, -14.6], .1, '#c48a4e', .22); celEll(g, x, -13.6, 1.15, 1.15, c, .28); sGloss(g, x + .3, -14, .3, .3, 0, .9); }
    celPoly(g, [-19.6, -6.4, 6.4, -6.4, 6, -.2, -19.2, -.2], .4, '#a8703a', .5); for (let x = -16; x < 6; x += 3.4) sLine(g, [x, -5, x, -.4], rgba(TIM, .7), .35); hBeam(g, -20, -6.4, 6.8, -6.4, 1.3); hCrate(g, -18, -6.8, 6.6, ['#e5484d', '#ff7a5a']); hCrate(g, -9.6, -6.8, 6.6, ['#ffd23f', '#f0a83c']); celEll(g, 1.6, -8.2, 2, 1.7, '#8fc46a', .36);
    hDoor(g, 14, 0, 9, 16, '#8f5f36'); hBarrel(g, 23.4, .6);
    hRoof(g, [-27, -24.6, -18.6, -46.6, 18.6, -46.6, 27, -24.6], '#c9573e', -46.6, -24.6); celPoly(g, [-19.4, -48, 19.4, -48, 18.6, -45, -18.6, -45], .6, '#a03e30', .5);
    celPoly(g, [-7, -38, 0, -44, 7, -38, 5.6, -30.6, -5.6, -30.6], .3, '#f2e3c2', .5); hWin(g, 0, -37.4, 5.6, 5.6, {}); hRoof(g, [-9, -36.6, 0, -45.4, 9, -36.6, 7, -35.4, 0, -42, -7, -35.4], '#c9573e', -45, -36); hChimney(g, 13.6, -55, -46);
    for (let i = 0; i < 7; i++) { const x = -20.6 + i * 4, c = i % 2 ? '#fff6e6' : '#e5484d'; cel(g, () => { g.beginPath(); g.moveTo(x + 1.1, -23.6); g.lineTo(x + 5.1 - .4, -23.6); g.lineTo(x + 4, -17.6); g.quadraticCurveTo(x + 2, -15.6, x, -17.6); g.closePath(); }, c, .4, .7, 0); } hBeam(g, -20.4, -23.6, 8.4, -23.6, 1.2); hSign(g, 14, -26, 'shop');
  },
  smith(g) {
    hStone(g, -22, -26, 22, .4, '#8f8a9c', 7); for (const x of [-21.2, -1, 21.2]) hBeam(g, x, -26, x, 0, 1.9); hBeam(g, -22, -25, 22, -25, 1.8);
    g.beginPath(); g.moveTo(-18, 0); g.lineTo(-18, -12); g.arc(-10.6, -12, 7.4, Math.PI, 0); g.lineTo(-3.2, 0); g.closePath(); sFlat(g, '#241626', .6); sGlow(g, -10.6, -4.6, 12, '#ff7a2a', .85); g.save(); g.beginPath(); g.rect(-18, -20, 14.8, 20); g.clip();
    celPoly(g, [-16.4, 0, -15.4, -5.6, -5.8, -5.6, -4.8, 0], .5, '#5a4a56', .45); for (const [x, y, q] of [[-13.6, -5.6, 1.7], [-11, -6.2, 2], [-8, -5.7, 1.7]]) celEll(g, x, y, q, 1.2, '#ff8a2a', .3); sGlow(g, -10.6, -7, 6, '#ffe07a', .9); g.restore(); for (let i = 0; i < 7; i++) { const a = Math.PI + i * .449; celPoly(g, [-10.6 + Math.cos(a) * 7.2, -12 + Math.sin(a) * 7.2, -10.6 + Math.cos(a) * 9.6, -12 + Math.sin(a) * 9.6, -10.6 + Math.cos(a + .42) * 9.6, -12 + Math.sin(a + .42) * 9.6, -10.6 + Math.cos(a + .42) * 7.2, -12 + Math.sin(a + .42) * 7.2], .2, i % 2 ? '#b8b0c0' : '#a29aac', .38); }
    hDoor(g, 13.6, 0, 9, 16, '#5f4a3e'); hBeam(g, 2, -15, 8, -15, .9); for (const [x, k] of [[3, 'sword'], [5.4, 'hammer'], [7.4, 'sword']]) { g.save(); g.translate(x, -11.4); g.rotate(3.1416); g.scale(.42, .42); drawWeapon(g, k, {}, BASE); g.restore(); }
    hRoof(g, [-27, -24.6, -20, -45, 20, -45, 27, -24.6], '#56637e', -45, -24.6); celPoly(g, [-20.8, -46.4, 20.8, -46.4, 20, -43.6, -20, -43.6], .6, '#424d66', .5); hStone(g, 7, -60, 17, -38, '#8f8a9c', 6); celPoly(g, [5.6, -62, 18.4, -62, 18.4, -59, 5.6, -59], .4, '#6e6880', .5); sEll(g, 12, -61.8, 4.2, .9); sFlat(g, '#ff7a2a'); hSign(g, 13.6, -26, 'smith');
    hBarrel(g, -24.4, .8);
  },
  inn(g) {
    hWall(g, -20.6, -20, 20.6, 0, '#efe0c0'); hStone(g, -21.2, -3.6, 21.2, .4, '#a8a2b2', 2); for (const x of [-20, -5.4, 5.8, 20]) hBeam(g, x, -20, x, -3.4, 1.7); hBeam(g, -19.6, -4, -14, -10, 1.1); hBeam(g, 19.6, -4, 14, -10, 1.1);
    hWin(g, -12.6, -15.6, 7, 7.4, { box: 1 }); hWin(g, 13, -15.6, 7, 7.4, { box: 1 }); hDoor(g, .2, 0, 8.4, 15.4, '#7a4f34'); hWall(g, -23.4, -38, 23.4, -20, '#f6ead0'); hBeam(g, -24, -20, 24, -20, 2.2); hBeam(g, -24, -37, 24, -37, 1.6); for (const x of [-22.6, -7.6, 7.6, 22.6]) hBeam(g, x, -37, x, -21, 1.6); for (const q of [-1, 1]) { hBeam(g, q * 21.6, -21, q * 17.6, -26, 1); }
    for (const x of [-15, 0, 15]) hWin(g, x, -33.6, 6.2, 7.6, { sh: '#4e8f6e', box: x === 0 ? 1 : 0 });
    hRoof(g, [-28.4, -36.6, -19, -56, 19, -56, 28.4, -36.6], '#4e8f6e', -56, -36.6); celPoly(g, [-19.8, -57.4, 19.8, -57.4, 19, -54.6, -19, -54.6], .6, '#3a7056', .5); hChimney(g, -13, -63, -54); for (const x of [-8, 8]) { celPoly(g, [x - 3.4, -45, x, -48.6, x + 3.4, -45, x + 2.8, -40.6, x - 2.8, -40.6], .3, '#f6ead0', .42); hWin(g, x, -44.4, 2.6, 3, {}); hRoof(g, [x - 5, -44.2, x, -49.8, x + 5, -44.2, x + 3.8, -43.2, x, -47.4, x - 3.8, -43.2], '#4e8f6e', -49, -44); }
    for (const [x, y] of [[-21, -2], [-20.4, -6.4], [-21.4, -10.6], [-20.2, -14.6], [-18.4, -17.4]]) { sEll(g, x, y, 2.1, 1.7); sFlat(g, '#5fa04a', .32); sEll(g, x + .7, y - .6, .9, .6); g.fillStyle = '#8fc46a'; g.fill(); } hSign(g, 24.6, -20, 'inn'); hBarrel(g, 23, .6);
  },
  trainer(g) {
    hStone(g, -24, -4, 24, .6, '#a8a2b2', 2); hWall(g, -21, -24, 21, -3.6, '#ecdcb8'); for (const x of [-20.4, -8.6, 8.6, 20.4]) { hBeam(g, x, -24, x, -3.4, 2.2); } hBeam(g, -21, -14, -8.6, -14, 1); hBeam(g, 8.6, -14, 21, -14, 1);
    sPoly(g, [-7.4, -20.6, 7.4, -20.6, 7.4, -3.6, -7.4, -3.6]); sFlat(g, '#2a1a2c', .5); sGlow(g, 0, -9, 10, '#ffb45a', .5); for (const q of [-1, 1]) { celPoly(g, [q * 7.2, -20.4, q * 2.6, -20.4, q * 2.6, -3.8, q * 7.2, -3.8], .2, '#b07a48', .42); for (const y of [-16.4, -12.2, -8]) sLine(g, [q * 7, y, q * 2.8, y], rgba(TIM, .8), .45); sLine(g, [q * 4.9, -20.4, q * 4.9, -3.8], rgba(TIM, .8), .45); }
    for (const [x, c] of [[-14.6, '#a8323f'], [14.6, '#3f5fa8']]) { g.save(); g.translate(x, -8.6); g.scale(1.02, 1.02); drawShield(g, c, 2); g.restore(); hWin(g, x, -21, 6, 4.4, {}); }
    const eave = (y0, y1, w0, w1, c) => { hRoof(g, [-w1 - 3.4, y1 - 2.8, -w1 * .8, y1 - 3.2, -w0, y0, w0, y0, w1 * .8, y1 - 3.2, w1 + 3.4, y1 - 2.8, w1, y1 + 1, -w1, y1 + 1], c, y0, y1 + 1); }; eave(-38, -23.6, 17, 25.6, '#9a3f40'); hWall(g, -11, -44, 11, -37, '#ecdcb8'); for (const x of [-10.4, 0, 10.4]) hBeam(g, x, -44, x, -37, 1.4); eave(-56, -43, 7, 15.6, '#9a3f40'); celPoly(g, [-8, -57.6, 8, -57.6, 7.4, -55, -7.4, -55], .5, '#7a2f34', .45); for (const q of [-1, 1]) cel(g, () => { g.beginPath(); g.moveTo(q * 7, -56); g.quadraticCurveTo(q * 9.6, -58.4, q * 9.4, -61.4); g.quadraticCurveTo(q * 6.8, -60.4, q * 5.6, -57.4); g.closePath(); }, GOLD, .4); hSign(g, 0, -31.6, 'trainer');
    for (const [x, k, a] of [[24.6, 'spear', .08], [26.6, 'sword', .2]]) { g.save(); g.translate(x, -3.6); g.rotate(a); g.scale(.72, .72); drawWeapon(g, k, {}, BASE); g.restore(); } celPoly(g, [22.6, -5.4, 28.4, -5.4, 28.4, -4, 22.6, -4], .3, TIM, .4); for (const x of [23.4, 27.6]) hBeam(g, x, -4.4, x, .8, 1);
  },
  chief(g) {
    hWall(g, -22, -25, 22, 0, '#f8ecd4'); hStone(g, -22.6, -4.4, 22.6, .4, '#b4aebe', 2); for (const x of [-21.2, -9.2, 9.2, 21.2]) celPoly(g, [x - 1.3, -25, x + 1.3, -25, x + 1.3, -3.8, x - 1.3, -3.8], .3, '#fffaf0', .42);
    hWin(g, -15.2, -19.6, 6.4, 10.4, { arch: 1, box: 1 }); hWin(g, 15.2, -19.6, 6.4, 10.4, { arch: 1, box: 1 }); hDoor(g, 0, 0, 11.6, 19, '#7a5298'); for (const [w, y] of [[9.6, 1.2], [11.6, 2.4]]) celPoly(g, [-w, y - .4, w, y - .4, w + .6, y + 1, -w - .6, y + 1], .3, '#c4bfce', .4);
    hRoof(g, [-28, -23.6, -20, -42, 20, -42, 28, -23.6], '#7358a8', -42, -23.6); celPoly(g, [-13, -24, 0, -38.6, 13, -24], .3, '#f8ecd4', .5); celEll(g, 0, -29, 3.9, 3.9, TIM, .45); const cs = ['#ff8aa8', '#ffd86a', '#8fd0ff', '#b6f2a8', '#c9a2ff', '#ffb38a']; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, -29); g.arc(0, -29, 3, i * 1.0472, (i + 1) * 1.0472); g.closePath(); g.fillStyle = cs[i]; g.fill(); g.strokeStyle = ink(TIM); g.lineWidth = .28; g.stroke(); } hRoof(g, [-16.4, -22.6, 0, -41.6, 16.4, -22.6, 13.4, -21.6, 0, -37.2, -13.4, -21.6], '#7358a8', -41, -22);
    hWall(g, -6, -52, 6, -40.4, '#f8ecd4'); for (const x of [-5.4, 5.4]) celPoly(g, [x - .9, -52, x + .9, -52, x + .9, -40.4, x - .9, -40.4], .2, '#fffaf0', .36); g.beginPath(); g.moveTo(-3, -41.4); g.lineTo(-3, -47); g.arc(0, -47, 3, Math.PI, 0); g.lineTo(3, -41.4); g.closePath(); sFlat(g, '#3a2850', .4); cel(g, () => { g.beginPath(); g.moveTo(-1.9, -42.6); g.quadraticCurveTo(-1.6, -47.4, 0, -47.6); g.quadraticCurveTo(1.6, -47.4, 1.9, -42.6); g.closePath(); }, GOLD, .36); sEll(g, 0, -42.2, .6, .6); sFlat(g, '#8a6a2a', .2);
    hRoof(g, [-8.6, -50.6, 0, -64, 8.6, -50.6], '#7358a8', -64, -50.6); sLine(g, [0, -63.4, 0, -66], '#8a6a2a', .7); softStarPath(g, 0, -67.4, 2.1); sFlat(g, '#ffd86a', .34);
  },
};
/* 살아 움직이는 부분: 굴뚝 연기, 깃발, 어른거리는 불빛 (집 그림의 원점 기준) */
const HFX = {
  shop: { smoke: [[13.6, -57]], glow: [[-6, -12, 13, '#ffb45a']] }, smith: { smoke: [[12, -62], [12, -62]], glow: [[-10.6, -7, 15, '#ff7a2a']], spark: [-10.6, -8] }, inn: { smoke: [[-13, -65]], glow: [[0, -30, 18, '#ffd07a'], [0, -11, 14, '#ffd07a']] },
  trainer: { flag: [[-23, -26, '#c7343f'], [23, -26, '#3f5fa8']], glow: [[0, -9, 11, '#ffb45a']] }, chief: { flag: [[-19, -42, '#8e6fd0'], [19, -42, '#8e6fd0']], glow: [[-15.2, -14, 9, '#ffd07a'], [15.2, -14, 9, '#ffd07a'], [0, -29, 7, '#ffe9a0']] },
};
/* ---------- 아이콘 (12×12 칸, 원점은 왼쪽 위) ---------- */
function sIcoWeapon(g, k) {
  g.translate(6, 6); g.scale(.82, .82);
  if (k === 'bow') { g.beginPath(); g.arc(-3, 0, 6.4, -.95, .95); g.strokeStyle = ink('#8a5a34'); g.lineWidth = 1.9; g.stroke(); g.strokeStyle = '#a8703a'; g.lineWidth = 1.1; g.stroke(); const x = -3 + Math.cos(.95) * 6.4, y = Math.sin(.95) * 6.4; sLine(g, [x, -y, x, y], '#f4ead2', .35); sLine(g, [-3.6, 0, 4.4, 0], '#c9a06a', .45); sPoly(g, [4.2, -.9, 5.8, 0, 4.2, .9]); sFlat(g, '#dfe7f2', .25); return; }
  g.rotate(.7854);
  if (k === 'sword') { sPoly(g, [-.9, -1.6, -.9, -5.8, 0, -7.4, .9, -5.8, .9, -1.6]); sTone(g, '#dfe7f2', -7.4, -1.6, .45); sPoly(g, [-2.3, -1.7, 2.3, -1.7, 2.3, -.8, -2.3, -.8], .3); sTone(g, '#f0b541', -1.7, -.8, .4); sPoly(g, [-.6, -.8, .6, -.8, .6, 3.4, -.6, 3.4], .3); sTone(g, '#7a4a2b', -.8, 3.4, .4); sEll(g, 0, 4, .9, .9); sTone(g, '#f0b541', 3.1, 4.9, .35); }
  else if (k === 'spear' || k === 'lance') { sLimb(g, 0, 6.6, 0, -3.6, .9, '#8a5a34'); sPoly(g, [0, -7.6, 1.5, -4.4, 0, -3, -1.5, -4.4]); sTone(g, '#dfe7f2', -7.6, -3, .45); if (k === 'lance') { g.beginPath(); g.moveTo(.4, -2.6); g.quadraticCurveTo(3.6, -3.4, 5.2, -.6); g.quadraticCurveTo(2.6, -.6, .4, .8); g.closePath(); sTone(g, '#e5484d', -3.4, .8, .4); } else { sPoly(g, [-.8, -2.8, .8, -2.8, 1.1, -1, 0, -1.6, -1.1, -1]); sTone(g, '#e5484d', -2.8, -1, .35); } }
  else if (k === 'staff') { sLimb(g, 0, 6.6, 0, -3.4, 1, '#8a5a34'); sGlow(g, 0, -5, 4.6, '#7ad7ff', .5); sEll(g, 0, -5, 2.1, 2.1); sTone(g, '#7ad7ff', -7.1, -2.9, .45); sGloss(g, -.6, -5.8, .7, .5, 0, .8); }
  else { sLimb(g, 0, 6.6, 0, -2.6, 1, '#8a5a34'); for (const a of [-1.2, 0, 1.2]) { sPoly(g, [Math.sin(a) * 1.4, -4.8 - Math.cos(a) * 1.4, Math.sin(a) * 3.5, -4.8 - Math.cos(a) * 3.5, Math.sin(a + .5) * 1.6, -4.8 - Math.cos(a + .5) * 1.6]); sFlat(g, '#f0b541', .3); } sEll(g, 0, -4.8, 2.3, 2.3); sTone(g, '#f0c75a', -7.1, -2.5, .45); }
}
const SICO = {
  pot(g, liq, cork) { sPoly(g, [4.9, .9, 7.1, .9, 7.1, 2.4, 4.9, 2.4], .3); sTone(g, cork, .9, 2.4, .4); sPoly(g, [5, 2.3, 7, 2.3, 7, 4.4, 5, 4.4], .2); sFlat(g, '#e8f1fb', .4); sEll(g, 6, 7.6, 4, 3.7); sFlat(g, '#e8f1fb', .5); g.save(); sEll(g, 6, 7.6, 3.4, 3.1); g.clip(); const gr = g.createLinearGradient(0, 5.4, 0, 11); gr.addColorStop(0, shade(liq, 1.25)); gr.addColorStop(1, shade(liq, .8)); g.fillStyle = gr; g.fillRect(2, 5.9, 8, 6); g.restore(); sGloss(g, 4.4, 6.6, .8, 1.3, .5, .75); },
  fruit(g) { sLine(g, [6, 3.2, 6.6, 1.4], '#7a5230', .6); sBlob(g, [6.6, 1.8, 8.6, .6, 9.8, 2, 8, 3.2]); sTone(g, '#5fc46a', .6, 3.2, .4); sEll(g, 6, 7, 4.2, 4); sTone(g, '#ffd23f', 3, 11); sEll(g, 7.6, 8.4, 1.6, 1.5); g.fillStyle = rgba('#f08a3c', .5); g.fill(); sGloss(g, 4.4, 5.6, 1.1, .8, -.5, .7); },
  scroll(g) { sPoly(g, [2.4, 2.4, 9.6, 2.4, 9.6, 9.6, 2.4, 9.6], .5); sTone(g, '#f4ead2', 2.4, 9.6); for (const y of [4.6, 6, 7.4]) sLine(g, [3.8, y, 8.2 - (y > 7 ? 1.6 : 0), y], '#a59a80', .35); for (const y of [2, 10]) { sPoly(g, [1.4, y - 1, 10.6, y - 1, 10.6, y + 1, 1.4, y + 1], .9); sTone(g, '#d9c8a0', y - 1, y + 1, .45); } sEll(g, 8.4, 8.6, 1.1, 1.1); sFlat(g, '#e5484d', .3); },
  ring(g) { g.beginPath(); g.ellipse(6, 7.6, 3.5, 3.1, 0, 0, 6.2832); g.strokeStyle = ink('#f0b541'); g.lineWidth = 2; g.stroke(); g.strokeStyle = '#f0c75a'; g.lineWidth = 1.2; g.stroke(); sPoly(g, [4.4, 3.6, 6, 1.6, 7.6, 3.6, 6, 5.2], .3); sTone(g, '#59d0ff', 1.6, 5.2, .4); sGloss(g, 5.5, 2.9, .5, .4, 0, .8); },
  amulet(g) { g.beginPath(); g.arc(6, 2.2, 3.9, .25, 2.9); g.strokeStyle = ink('#f0b541'); g.lineWidth = 1.2; g.stroke(); g.strokeStyle = '#f0c75a'; g.lineWidth = .6; g.stroke(); sEll(g, 6, 8, 2.9, 2.9); sTone(g, '#f0c75a', 5.1, 10.9); sEll(g, 6, 8, 1.6, 1.6); sTone(g, '#e5484d', 6.4, 9.6, .35); sGloss(g, 5.4, 7.4, .5, .4, 0, .8); },
  feather(g) { g.beginPath(); g.moveTo(2, 10.4); g.quadraticCurveTo(2.4, 4.4, 9.8, 1.4); g.quadraticCurveTo(10, 7.2, 3.6, 10); g.closePath(); sTone(g, '#f4ead2', 1.4, 10.4); sLine(g, [1.6, 10.8, 8.6, 2.8], '#a8926a', .4); for (const [x, y] of [[4.4, 7.4], [6, 5.6], [7.4, 4.2]]) sLine(g, [x, y, x + 1.6, y + .6], rgba('#a8926a', .6), .3); },
  egg(g, c, sp) { g.beginPath(); g.moveTo(6, 1.4); g.bezierCurveTo(9.6, 1.4, 10.4, 7, 9.6, 8.6); g.bezierCurveTo(8.6, 11.2, 3.4, 11.2, 2.4, 8.6); g.bezierCurveTo(1.6, 7, 2.4, 1.4, 6, 1.4); g.closePath(); sTone(g, c, 1.4, 10.8); for (const [x, y, r] of [[4.4, 6.4, .9], [7.4, 4.6, .7], [7, 8.4, .8]]) { sEll(g, x, y, r, r); sFlat(g, sp); } sGloss(g, 4.4, 3.8, .9, 1.2, .4, .6); },
  coin(g) { sEll(g, 6, 6, 4.4, 4.4); sTone(g, '#f0c75a', 1.6, 10.4); g.beginPath(); g.arc(6, 6, 3, 0, 6.2832); g.strokeStyle = rgba('#b0762a', .7); g.lineWidth = .45; g.stroke(); sLine(g, [6, 4.2, 6, 7.8], '#b0762a', .8); sGloss(g, 4.4, 4.2, 1, .6, -.6, .6); },
  armor(g, a, b) { sPoly(g, [1.6, 2.6, 4.2, 1.6, 6, 3, 7.8, 1.6, 10.4, 2.6, 9.6, 5.2, 8.8, 5, 9, 10.6, 3, 10.6, 3.2, 5, 2.4, 5.2], .7); sTone(g, a, 1.6, 10.6); sPoly(g, [3.4, 7.4, 8.6, 7.4, 8.6, 8.6, 3.4, 8.6], .2); sFlat(g, b, .3); sLine(g, [6, 3.4, 6, 7.2], rgba(shade(a, .5), .6), .35); sGloss(g, 4.2, 4.4, .8, 1.2, .3, .4); },
};
/* 장비 아이콘. 색은 종류(heavy 쇠 · light 가죽 · robe 천)로 나뉜다 */
const GMAT = { heavy: ['#aeb9c9', '#f0b541'], light: ['#96703f', '#4e9a63'], robe: ['#6a4fb0', '#f0b541'] };
const GICO = {
  shield(g) { g.beginPath(); g.moveTo(1.8, 2.2); g.quadraticCurveTo(6, .8, 10.2, 2.2); g.quadraticCurveTo(10.4, 8.6, 6, 11.2); g.quadraticCurveTo(1.6, 8.6, 1.8, 2.2); g.closePath(); sTone(g, '#4b6fae', 1, 11.2); sPoly(g, [5.2, 1.6, 6.8, 1.6, 6.8, 10.4, 6, 11, 5.2, 10.4]); sTone(g, '#f0b541', 1.6, 11, .3); sPoly(g, [2, 4.6, 10, 4.6, 9.9, 6.1, 2.1, 6.1]); sTone(g, '#f0b541', 4.6, 6.1, .3); sGloss(g, 3.6, 3.4, .8, .6, -.4, .5); },
  buckler(g) { sEll(g, 6, 6, 4.8, 4.8); sTone(g, '#9a6a3c', 1.2, 10.8); g.beginPath(); g.arc(6, 6, 3.9, 0, 6.2832); g.strokeStyle = '#d2d9e4'; g.lineWidth = .8; g.stroke(); sEll(g, 6, 6, 1.7, 1.7); sTone(g, '#dfe7f2', 4.3, 7.7, .4); for (let i = 0; i < 6; i++) { sEll(g, 6 + Math.cos(i * 1.047) * 3.9, 6 + Math.sin(i * 1.047) * 3.9, .4, .4); sFlat(g, '#f0b541', .15); } },
  kite(g) { g.beginPath(); g.moveTo(2, 2.4); g.quadraticCurveTo(6, -.4, 10, 2.4); g.quadraticCurveTo(9.6, 7, 6, 11.6); g.quadraticCurveTo(2.4, 7, 2, 2.4); g.closePath(); sTone(g, '#c7343f', .8, 11.6); sPoly(g, [6, 2.6, 7.4, 5.4, 6, 8.6, 4.6, 5.4]); sTone(g, '#f4ead2', 2.6, 8.6, .35); sGloss(g, 3.6, 3, .7, .5, -.4, .5); },
  quiver(g) { for (const [x, c] of [[4, '#e5484d'], [6, '#f4ead2'], [8, '#7ce38b']]) { sLine(g, [x + .6, 4.6, x + 1.2, 1.8], '#a8703a', .5); sPoly(g, [x + .4, 2.8, x + 1.2, .6, x + 2, 2.6, x + 1.2, 2.2]); sFlat(g, c, .25); } sPoly(g, [2.8, 4, 9.6, 4.6, 8.4, 11.2, 3.8, 10.8], .8); sTone(g, '#96703f', 4, 11.2); sPoly(g, [2.9, 4.4, 9.5, 5, 9.3, 6.3, 2.9, 5.7], .2); sTone(g, '#d9a94e', 4.4, 6.3, .3); },
  tome(g) { sPoly(g, [2, 1.6, 9.6, 1.6, 9.6, 10.8, 2, 10.8], .7); sTone(g, '#4a3f8f', 1.6, 10.8); sPoly(g, [3, 9.4, 9.8, 9.4, 9.8, 10.6, 3, 10.6], .2); sFlat(g, '#f4ead2', .25); sLine(g, [3.2, 1.8, 3.2, 9.2], '#f0b541', .4); softStarPath(g, 6.5, 5.4, 2.3); sFlat(g, '#7ad7ff', .3); sGloss(g, 5, 3, 1, .5, -.4, .4); },
  scripture(g) { sPoly(g, [2, 1.6, 9.6, 1.6, 9.6, 10.8, 2, 10.8], .7); sTone(g, '#f0ead8', 1.6, 10.8); sPoly(g, [3, 9.4, 9.8, 9.4, 9.8, 10.6, 3, 10.6], .2); sFlat(g, '#fffdf4', .25); sPoly(g, [5.8, 2.8, 7.1, 2.8, 7.1, 8.6, 5.8, 8.6], .15); sTone(g, '#f0b541', 2.8, 8.6, .3); sPoly(g, [4.4, 4.2, 8.5, 4.2, 8.5, 5.4, 4.4, 5.4], .15); sTone(g, '#f0b541', 4.2, 5.4, .3); },
  h_heavy(g, a, b) { sPoly(g, [5.4, .6, 6.6, .6, 7, 3.4, 5, 3.4], .3); sTone(g, '#e5484d', .6, 3.4, .3); g.beginPath(); g.moveTo(2, 10.4); g.lineTo(2, 6.4); g.arc(6, 6.4, 4, Math.PI, 0); g.lineTo(10, 10.4); g.lineTo(7.6, 10.4); g.lineTo(7, 7.4); g.lineTo(5, 7.4); g.lineTo(4.4, 10.4); g.closePath(); sTone(g, a, 2.4, 10.4); sPoly(g, [2, 5.8, 10, 5.8, 10, 7.2, 2, 7.2], .2); sTone(g, b, 5.8, 7.2, .3); sGloss(g, 4.2, 4.2, .9, .6, -.5, .5); },
  h_light(g, a, b) { g.beginPath(); g.moveTo(1.8, 10.6); g.quadraticCurveTo(1.4, 2, 6.8, 1.4); g.quadraticCurveTo(10.8, 3, 10.2, 10.6); g.quadraticCurveTo(8.6, 9.4, 8.2, 7); g.quadraticCurveTo(6, 4.6, 3.8, 7); g.quadraticCurveTo(3.4, 9.6, 1.8, 10.6); g.closePath(); sTone(g, b, 1.4, 10.6); sEll(g, 6, 7.8, 2.1, 1.9); sFlat(g, '#241a2c'); sEll(g, 6, 10.4, .8, .7); sTone(g, a, 9.7, 11.1, .3); },
  h_robe(g, a, b) { g.beginPath(); g.ellipse(6, 7.6, 4.4, 2.3, 0, 0, 6.2832); g.strokeStyle = ink(b); g.lineWidth = 2; g.stroke(); g.strokeStyle = b; g.lineWidth = 1.2; g.stroke(); sPoly(g, [4, 6, 6, 2, 8, 6, 6, 7.6]); sTone(g, b, 2, 7.6, .35); sEll(g, 6, 5.6, 1.2, 1.4); sTone(g, a, 4.2, 7, .3); sGloss(g, 5.6, 5, .4, .4, 0, .8); },
  g_x(g, a, b) { sPoly(g, [3.2, 6.4, 8.6, 6.4, 9.4, 11, 2.4, 11], .5); sTone(g, a, 6.4, 11); sPoly(g, [3, 7, 8.8, 7, 9, 8.2, 2.8, 8.2], .2); sTone(g, b, 7, 8.2, .3); for (const [x, y] of [[3.6, 2.2], [5, 1.4], [6.4, 1.6], [7.8, 2.6]]) { sPoly(g, [x - .8, y, x + .7, y, x + .7, 6.8, x - .8, 6.8], .6); sTone(g, a, y, 6.8, .35); } sPoly(g, [1.4, 4.4, 2.8, 4, 3.8, 6.8, 2.8, 7.4], .5); sTone(g, a, 4, 7.4, .35); },
  b_x(g, a, b) { g.beginPath(); g.moveTo(3.4, 1.4); g.lineTo(7.4, 1.4); g.lineTo(7.4, 6.6); g.quadraticCurveTo(10.8, 7.2, 10.8, 10.4); g.lineTo(3.2, 10.4); g.closePath(); sTone(g, a, 1.4, 10.4); sPoly(g, [3, 1.2, 7.8, 1.2, 7.8, 2.8, 3, 2.8], .3); sTone(g, b, 1.2, 2.8, .3); sPoly(g, [3, 10, 11, 10, 11, 11.2, 3, 11.2], .3); sTone(g, '#4a3428', 10, 11.2, .3); sGloss(g, 4.6, 4.6, .5, 1.1, 0, .4); },
  brace(g, c) { g.beginPath(); g.ellipse(6, 6.4, 4.3, 3.4, 0, 0, 6.2832); g.strokeStyle = ink('#f0b541'); g.lineWidth = 2.9; g.stroke(); g.strokeStyle = '#f0c75a'; g.lineWidth = 2; g.stroke(); g.strokeStyle = rgba('#ffffff', .45); g.lineWidth = .5; g.stroke(); sEll(g, 6, 9.7, 1.7, 1.6); sTone(g, c, 8.1, 11.3, .4); sGloss(g, 5.5, 9.2, .5, .4, 0, .8); }
};
const BRACE_COL = { str: '#e5484d', dex: '#5fc46a', int: '#4c8dff', vit: '#ffb347' };
const ICON_KEYS = ['potR', 'potR2', 'potR3', 'potB', 'potB2', 'fruit', 'scroll', 'ring', 'amulet', 'feather', 'egg_ember', 'egg_dew', 'egg_pebble', 'coin', 'w_sword', 'w_spear', 'w_bow', 'w_staff', 'w_mace', 'w_lance', 'a_heavy', 'a_light', 'a_robe', 'o_shield', 'o_buckler', 'o_kite', 'o_quiver', 'o_tome', 'o_scripture', 'brace_str', 'brace_dex', 'brace_int', 'brace_vit'].concat(['h', 'g', 'b'].flatMap(s => ['heavy', 'light', 'robe'].map(m => s + '_' + m)));
function softIcon(k) {
  const mk = fn => sprS(0, 0, 12, 12, fn);
  const pots = { potR: ['#e5484d', '#8a5a2f'], potR2: ['#c7343f', '#f0b541'], potR3: ['#ff7a9a', '#f0b541'], potB: ['#4c8dff', '#8a5a2f'], potB2: ['#3f5fc0', '#f0b541'] };
  if (pots[k]) return mk(g => SICO.pot(g, pots[k][0], pots[k][1]));
  const eggs = { egg_ember: ['#ffb38a', '#e5484d'], egg_dew: ['#a8d8ff', '#4c8dff'], egg_pebble: ['#d2cde0', '#77718a'] };
  if (eggs[k]) return mk(g => SICO.egg(g, eggs[k][0], eggs[k][1]));
  const [s, m] = k.split('_');
  if (s === 'o' && GICO[m]) return mk(g => GICO[m](g)); if (s === 'brace') return mk(g => GICO.brace(g, BRACE_COL[m]));
  if (GMAT[m]) { const f = s === 'a' ? SICO.armor : GICO[k] || GICO[s + '_x']; if (f) return mk(g => f(g, GMAT[m][0], GMAT[m][1])); }
  if (k.slice(0, 2) === 'w_') return mk(g => sIcoWeapon(g, k.slice(2)));
  return SICO[k] ? mk(g => SICO[k](g)) : undefined;
}
const OBJ_KEYS = Object.keys(SOBJ).concat(['brazier', 'portal', 'portalR', 'cwall', 'kwall', 'cwallT', 'kwallT', 'house_shop', 'house_smith', 'house_inn', 'house_trainer', 'house_chief']);
function softObj(k) {
  const pic = picObj(k); if (pic) return pic;
  const d = SOBJ[k]; if (d) return sprS(d[0][0], d[0][1], d[0][2], d[0][3], d[1]);
  if (k === 'brazier') return [0, 1, 2].map(f => sprS(-9, -20, 9, 2, g => { sLimb(g, -2.8, 0, -1.2, -5, .8, '#4a4658'); sLimb(g, 2.8, 0, 1.2, -5, .8, '#4a4658'); sFlame(g, f, -7.4); sPoly(g, [-4.6, -8.6, 4.6, -8.6, 3.1, -4.8, -3.1, -4.8], .9); sTone(g, '#55506a', -8.6, -4.8); }));
  if (k === 'portal') return [0, 1, 2].map(f => sprS(-13, -23, 13, 2, g => sPortal(g, f, '#7ad7ff', '#6a4fd0')));
  if (k === 'portalR') return [0, 1, 2].map(f => sprS(-13, -23, 13, 2, g => sPortal(g, f, '#ff8a6a', '#8a1f3a')));
  if (k === 'cwall' || k === 'kwall') return softWall(k, true);
  if (k === 'cwallT' || k === 'kwallT') return softWall(k.slice(0, 5), false);
  if (k.slice(0, 6) === 'house_') return sprS(-32, -71, 32, 5, HOUSE[k.slice(6)]);
  return undefined;
}
function buildSoftSprites() {
  const lazy = make => new Proxy({}, { get(t, k) { if (typeof k !== 'string') return undefined; if (!(k in t)) t[k] = make(k); return t[k]; } });
  return { soft: 1, mon: lazy(softMon), pet: lazy(softPet), npc: lazy(softNpc), icon: lazy(softIcon), obj: lazy(softObj) };
}

/* ---------- 바닥: 타일 경계가 드러나지 않게 넓은 붓질로 겹쳐 칠한다 ---------- */
const GS = 3;      // 바닥 텍스처 배율
function bakeGroundSoft(m) {
  const w = m.w, h = m.h, c = mkCanvas(w * 16 * GS, h * 16 * GS), g = c.getContext('2d'), th = m.theme, T = m.tiles;
  g.scale(GS, GS); g.lineJoin = 'round'; g.lineCap = 'round';
  const r = mulberry32(m.def.seed * 7 + 3), at = (x, y) => tileAt(m, x, y);
  const baseSet = th.grass || th.cave || th.floor, isG = t => t === T_GRASS || t === T_GRASS2;
  const pic = {}, pf = k => (k in pic ? pic[k] : (pic[k] = picFloor(g, m.def.theme, k))), PB = pf(th.grass ? 'grass' : (th.cave ? 'cave' : 'floor'));      // 그림으로 된 바닥. 없으면 null 이고 아래 색으로 칠한다
  g.fillStyle = PB || baseSet[0]; g.fillRect(0, 0, w * 16, h * 16); if (PB) { g.fillStyle = rgba(baseSet[0], th.grass ? .34 : .2); g.fillRect(0, 0, w * 16, h * 16); }      // 지역의 색을 얇게 덮어 무늬를 가라앉힌다. 그래야 선 사람이 잘 보인다
  const each = (type, fn) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (T[y * w + x] === type) fn(x, y, x * 16, y * 16); };
  // 같은 지형끼리는 반듯하게 잇고, 바깥으로 드러난 모서리만 둥글린다. 드러난 변에는 붓 자국을 얹어 선이 살짝 울게 한다.
  const pad = (px, py, gr, rad, col) => {
    const x = px >> 4, y = py >> 4, t = T[y * w + x], L = at(x - 1, y) === t, Rt = at(x + 1, y) === t, U = at(x, y - 1) === t, D = at(x, y + 1) === t;
    const x0 = px - (L ? .3 : gr), x1 = px + 16 + (Rt ? .3 : gr), y0 = py - (U ? .3 : gr), y1 = py + 16 + (D ? .3 : gr), tl = !L && !U, tr = !Rt && !U, br = !Rt && !D, bl = !L && !D;
    g.beginPath(); g.moveTo(x0 + (tl ? rad : 0), y0);
    g.lineTo(x1 - (tr ? rad : 0), y0); if (tr) g.quadraticCurveTo(x1, y0, x1, y0 + rad);
    g.lineTo(x1, y1 - (br ? rad : 0)); if (br) g.quadraticCurveTo(x1, y1, x1 - rad, y1);
    g.lineTo(x0 + (bl ? rad : 0), y1); if (bl) g.quadraticCurveTo(x0, y1, x0, y1 - rad);
    g.lineTo(x0, y0 + (tl ? rad : 0)); if (tl) g.quadraticCurveTo(x0, y0, x0 + rad, y0);
    g.closePath(); g.fillStyle = col; g.fill();
    const bump = (cx, cy, hz) => { if (r() < .6) { const a = 2 + r() * 3.4, b = gr * .55 + r() * gr * .5; sEll(g, cx, cy, hz ? a : b, hz ? b : a); g.fill(); } };
    if (!U) bump(px + 4 + r() * 8, y0 + .3, 1); if (!D) bump(px + 4 + r() * 8, y1 - .3, 1); if (!L) bump(x0 + .3, py + 4 + r() * 8, 0); if (!Rt) bump(x1 - .3, py + 4 + r() * 8, 0);
  };
  const mottle = (n, cols, a0, a1, r0, r1) => { for (let i = 0; i < n; i++) { const x = r() * w * 16, y = r() * h * 16, rad = r0 + r() * (r1 - r0); sGlow(g, x, y, rad, cols[Math.floor(r() * cols.length)], a0 + r() * (a1 - a0)); } };
  // 풀밭의 얼룩
  if (PB) { if (th.grass) each(T_GRASS2, (x, y, px, py) => sGlow(g, px + 8, py + 8, 15, th.grass2[1], .28)); }
  else if (th.grass) {
    mottle(Math.round(w * h / 2.2), [th.grass[1], th.grass[2], th.grass[2]], .12, .3, 9, 26);
    each(T_GRASS2, (x, y, px, py) => sGlow(g, px + 8, py + 8, 15, th.grass2[1], .55));
  } else mottle(Math.round(w * h / 2.6), [baseSet[1], baseSet[2]], .14, .32, 8, 22);
  // 풀 포기와 꽃
  if (th.grass && !PB) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!isG(T[y * w + x])) continue;
    const n = r() < .55 ? 1 + (r() < .3 ? 1 : 0) : 0;
    for (let i = 0; i < n; i++) { const tx = x * 16 + 2 + r() * 12, ty = y * 16 + 4 + r() * 11, col = rgba(shade(th.grass[1], .86), .75); g.strokeStyle = col; g.lineWidth = .5; for (const d of [-1.3, 0, 1.3]) { g.beginPath(); g.moveTo(tx + d * .4, ty); g.quadraticCurveTo(tx + d * .6, ty - 1.8, tx + d * 1.1, ty - 2.6 - (d ? 0 : .8)); g.stroke(); } }
    if (th.flowers && r() < .13) { const fx = x * 16 + 3 + r() * 10, fy = y * 16 + 3 + r() * 10, fc = ['#ffffff', '#ffd86a', '#ffa8c4', '#cfc0ff'][Math.floor(r() * 4)]; for (let k = 0; k < 5; k++) { sEll(g, fx + Math.cos(k * 1.257) * .9, fy + Math.sin(k * 1.257) * .9, .7, .7); g.fillStyle = fc; g.fill(); } sEll(g, fx, fy, .55, .55); g.fillStyle = '#f0b541'; g.fill(); }
    else if (!th.flowers && r() < .05) { sEll(g, x * 16 + 3 + r() * 10, y * 16 + 4 + r() * 9, 1.6 + r(), .8 + r() * .4); g.fillStyle = rgba(shade(baseSet[1], .8), .5); g.fill(); }
  }
  // 길: 어두운 테두리를 넓게 깔고 그 위에 밝은 흙
  if (th.path) {
    each(T_PATH, (x, y, px, py) => pad(px, py, 2.2, 6.5, rgba(shade(th.path[1], .8), .9)));
    each(T_PATH, (x, y, px, py) => pad(px, py, .9, 6, pf('path') || th.path[0]));
    if (pf('path')) each(T_PATH, (x, y, px, py) => { g.fillStyle = rgba(th.path[0], .3); g.fillRect(px, py, 16, 16); });
    if (!pf('path')) each(T_PATH, (x, y, px, py) => { sGlow(g, px + 3 + r() * 10, py + 3 + r() * 10, 5 + r() * 4, th.path[2], .3); for (let i = 0; i < 2; i++) if (r() < .6) { sEll(g, px + 2 + r() * 12, py + 2 + r() * 12, .6 + r() * .7, .4 + r() * .4, r() * 3); g.fillStyle = rgba(r() < .5 ? th.path[1] : th.path[2], .8); g.fill(); } });
  }
  // 돌바닥(마을 광장)
  if (th.stone) {
    each(T_STONE, (x, y, px, py) => pad(px, py, 1.4, 4, shade(th.stone[1], .82)));
    if (pf('stone')) each(T_STONE, (x, y, px, py) => pad(px, py, .4, 3.4, pf('stone')));
    else each(T_STONE, (x, y, px, py) => {      // 줄마다 반 칸씩 어긋난 돌
      for (let j = 0; j < 2; j++) {
        const oy = py + j * 8 + .7, segs = ((y * 2 + j) & 1) ? [-4, 4, 12] : [0, 8];
        for (const sx of segs) {
          let a = px + sx + .7, b = px + sx + 8 - .7;
          if (sx < 0) { if (at(x - 1, y) === T_STONE) continue; a = px + .7; }
          if (sx > 8 && at(x + 1, y) !== T_STONE) b = px + 16 - .7;
          const col = [th.stone[0], th.stone[2], shade(th.stone[0], .93), shade(th.stone[2], .95)][Math.floor(r() * 4)];
          sPoly(g, [a, oy, b, oy, b, oy + 6.6, a, oy + 6.6], Math.min(2, (b - a) / 2.2)); g.fillStyle = col; g.fill(); g.fillStyle = 'rgba(255,255,255,.13)'; sEll(g, a + (b - a) * .36, oy + 2, (b - a) * .24, 1); g.fill();
        }
      }
    });
  }
  // 동굴 바닥의 금과 자갈
  if (th.cave && !PB) each(T_CAVE, (x, y, px, py) => { if (r() < .16) { const cx = px + 3 + r() * 8, cy = py + 3 + r() * 8; sLine(g, [cx, cy, cx + 2 + r() * 2, cy + 1.2, cx + 3 + r() * 2, cy + 3.4], rgba(shade(th.cave[1], .7), .7), .4); } if (r() < .3) { sEll(g, px + 2 + r() * 12, py + 2 + r() * 12, .9 + r(), .6 + r() * .5); g.fillStyle = rgba(th.cave[2], .7); g.fill(); } });
  // 성채 바닥: 큰 석판
  if (th.floor && !PB) each(T_FLOOR, (x, y, px, py) => {
    sPoly(g, [px + .5, py + .5, px + 15.5, py + .5, px + 15.5, py + 15.5, px + .5, py + 15.5], 1.2); const gr = g.createLinearGradient(px, py, px + 16, py + 16); gr.addColorStop(0, shade(th.floor[2], .92)); gr.addColorStop(.5, th.floor[0]); gr.addColorStop(1, th.floor[1]); g.fillStyle = gr; g.fill();
    g.strokeStyle = rgba('#14121f', .5); g.lineWidth = .5; g.stroke();
    if (r() < .12) { const cx = px + 4 + r() * 6, cy = py + 4 + r() * 6; sLine(g, [cx, cy, cx + 2.4, cy + 1.4, cx + 2.8, cy + 3.6], rgba('#14121f', .5), .35); }
  });
  if (th.carpet) each(T_CARPET, (x, y, px, py) => {
    const pc = pf('carpet'); g.fillStyle = pc || th.carpet[0]; g.fillRect(px, py, 16, 16); if (!pc) sGlow(g, px + 8, py + 8, 9, shade(th.carpet[0], 1.25), .25);
    g.fillStyle = th.carpet[2];
    if (at(x - 1, y) !== T_CARPET) { g.fillRect(px + 1.2, py, 1, 16); g.fillStyle = th.carpet[1]; g.fillRect(px, py, .8, 16); g.fillStyle = th.carpet[2]; }
    if (at(x + 1, y) !== T_CARPET) { g.fillRect(px + 13.8, py, 1, 16); g.fillStyle = th.carpet[1]; g.fillRect(px + 15.2, py, .8, 16); g.fillStyle = th.carpet[2]; }
    if ((y & 1) === 0 && !pc) { const cx = at(x - 1, y) !== T_CARPET ? px + 9 : px + 7; sPoly(g, [cx, py + 5.4, cx + 2.6, py + 8, cx, py + 10.6, cx - 2.6, py + 8]); g.fillStyle = rgba(th.carpet[2], .7); g.fill(); }
  });
  each(T_WOOD, (x, y, px, py) => { g.fillStyle = '#5a3d24'; g.fillRect(px, py, 16, 16); for (let i = 0; i < 4; i++) { sPoly(g, [px + .3, py + i * 4 + .3, px + 15.7, py + i * 4 + .3, px + 15.7, py + i * 4 + 3.7, px + .3, py + i * 4 + 3.7], .8); const gr = g.createLinearGradient(0, py + i * 4, 0, py + i * 4 + 4); gr.addColorStop(0, '#c08a55'); gr.addColorStop(1, '#96673c'); g.fillStyle = gr; g.fill(); } });
  // 물: 젖은 기슭 → 물 → 얕은 가운데 → 반짝임
  if (th.water) {
    each(T_WATER, (x, y, px, py) => pad(px, py, 2.4, 6.5, rgba(mixHex(th.water[1], (th.path || th.grass)[1], .5), .95)));
    each(T_WATER, (x, y, px, py) => pad(px, py, 1, 6, pf('water') || th.water[0]));
    each(T_WATER, (x, y, px, py) => { if (!pf('water')) sGlow(g, px + 8, py + 8, 10, th.water[2], .3); else { g.fillStyle = rgba(th.water[0], .3); g.fillRect(px, py, 16, 16); } if (at(x, y - 1) !== T_WATER) { g.fillStyle = rgba(th.water[1], .55); g.fillRect(px - .5, py - .6, 17, 2.4); } });
    each(T_WATER, (x, y, px, py) => { for (let i = 0; i < 2; i++) if (r() < .55) { const wx = px + 2 + r() * 9, wy = py + 4 + r() * 9; g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + 1.6, wy - .9, wx + 3.2, wy); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = .45; g.stroke(); } });
  }
  // 벽: 윗면은 반 칸 올려 이어 붙이고, 아래가 트인 곳에만 앞면을 세운다
  if (m.wallKey) {
    const key = m.wallKey, cw = WALLC[key], pw = picTile(g, 'c_' + m.def.theme), pt = picTile(g, 'f_' + m.def.theme + (key === 'cwall' ? '-cave' : '-floor')); m.wallPic = !!(pw && pt);      // pw: 그림으로 된 벽(전투 땅의 절벽과 같은 돌)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (T[y * w + x] !== T_WALL) continue;
      const v = m.wallVar[y * w + x] || 0;
      if (pw && pt) {      // 윗면은 바닥과 같은 돌을 밝게, 앞면은 절벽과 같은 돌
        const px = x * 16, py = y * 16, open = at(x, y + 1) !== T_WALL && at(x, y + 1) >= 0; g.fillStyle = pt; g.fillRect(px, py - 8, 16, open ? 16 : 24); g.fillStyle = 'rgba(206,196,236,.27)'; g.fillRect(px, py - 8, 16, open ? 16 : 24); if (!open) continue;
        g.fillStyle = pw; g.fillRect(px, py + 8, 16, 8); const q = g.createLinearGradient(0, py + 8, 0, py + 16); q.addColorStop(0, 'rgba(20,14,40,.12)'); q.addColorStop(1, 'rgba(20,14,40,.6)'); g.fillStyle = q; g.fillRect(px, py + 8, 16, 8); g.fillStyle = 'rgba(255,240,215,.3)'; g.fillRect(px, py + 7.6, 16, .8); continue;
      }
      g.save(); g.translate(x * 16 + 8, y * 16 + 16); sWallTop(g, key, v % 2); if (at(x, y + 1) < 0) { g.fillStyle = cw[0]; g.fillRect(-8, -8, 16, 8); } else if (at(x, y + 1) !== T_WALL) sWallFront(g, key, v); g.restore();
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {      // 윗면 가장자리 선
      if (T[y * w + x] !== T_WALL) continue; const px = x * 16, py = y * 16 - 8;
      if (at(x, y - 1) !== T_WALL && at(x, y - 1) >= 0) sLine(g, [px, py + .4, px + 16, py + .4], rgba(cw[2], .9), .9);
      if (at(x - 1, y) !== T_WALL && at(x - 1, y) >= 0) sLine(g, [px + .3, py, px + .3, py + 16], rgba(cw[1], .8), .6);
      if (at(x + 1, y) !== T_WALL && at(x + 1, y) >= 0) sLine(g, [px + 15.7, py, px + 15.7, py + 16], rgba(cw[1], .8), .6);
    }
  }
  // 사물 그림자
  g.fillStyle = 'rgba(22,14,44,.2)';
  for (let y = 0; y < h; y++) for (const ob of m.objs[y]) {
    const k = ob.k; if (k === m.wallKey || (m.wallPic && at(ob.x, y + 1) === T_WALL) || k === 'portal' || k === 'portalR' || k === 'bones' || k === 'mush' || k === 'reed') continue;
    const rx = k.startsWith('house') ? 25 : (k.startsWith('tree') || k.startsWith('pine') ? 7 : (k === 'well' ? 8.5 : 5.6));
    sEll(g, ob.x * 16 + 8, y * 16 + 15.4, rx, rx * .32); g.fill();
  }
  m.groundS = c;
}
