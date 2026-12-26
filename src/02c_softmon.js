/* ================= 02c soft monsters · 일러스트풍 몬스터, 펫, 마을 사람 ================= */
function sCrown(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  sPoly(g, [-3.6, 0, -4.2, -3.9, -2, -2, 0, -4.8, 2, -2, 4.2, -3.9, 3.6, 0], .3); sTone(g, '#f0c75a', -4.8, 0, .45);
  for (const [cx, c] of [[-2.2, '#59d0ff'], [0, '#e5484d'], [2.2, '#59d0ff']]) { sEll(g, cx, -1, .6, .6); sFlat(g, c, .2); }
  g.restore();
}
function sBlush(g, x, y, dx, r) { g.save(); g.globalAlpha = .32; g.fillStyle = '#ff6a6a'; for (const s of [-1, 1]) { sEll(g, x + s * dx, y, r, r * .6); g.fill(); } g.restore(); }
const SMON = {
  blob(g, P) {
    const body = [-7.4, .5, -7.9, -4.8, -4.4, -10.6, 0, -11.6, 4.4, -10.6, 7.9, -4.8, 7.4, .5, 0, 1.1];
    sBlob(g, body); sTone(g, P.b, -11.4, 1);
    g.save(); sBlob(g, body); g.clip(); sGlow(g, -1.6, -7.4, 6.6, P.B, .85); g.restore();
    sGloss(g, -3, -8.1, 2.1, 1.05, -.5, .7); sGloss(g, -5, -5.3, .7, .5, 0, .6);
    sEyes(g, 0, -4.8, 2.7, 1.1, '#1b1526');
    g.beginPath(); g.arc(0, -3.3, 1.1, .4, 2.74); g.strokeStyle = P.m; g.lineWidth = .45; g.stroke();
    sBlush(g, 0, -3.4, 4.6, 1.1);
    if (P.crown) sCrown(g, 0, -10.4, .9);
  },
  rabbit(g, P) {
    for (const s of [-1, 1]) { sEll(g, s * 2.5, -15.4, 1.7, 4.5, s * .16); sTone(g, P.w, -19.9, -10.9); sEll(g, s * 2.5, -15.2, .75, 3.1, s * .16); sFlat(g, P.p); }
    sEll(g, 5.3, -3.2, 1.7, 1.6); sTone(g, P.w, -4.8, -1.6, .45);
    sEll(g, 0, -4.1, 5.1, 4.2); sTone(g, P.w, -8.3, .1);
    for (const s of [-1, 1]) { sEll(g, s * 2.7, -.5, 2.1, 1.15); sTone(g, P.w, -1.6, .65, .45); }
    sEll(g, 0, -8.8, 5.3, 4.5); sTone(g, P.w, -13.3, -4.3);
    sPoly(g, [-1.1, -12.4, 0, -16.8, 1.1, -12.4], .3); sTone(g, P.y, -16.8, -12.4, .4);
    sEyes(g, 0, -9.2, 2.3, .95, '#1b1526'); sEll(g, 0, -7.6, .6, .45); sFlat(g, P.p); sBlush(g, 0, -7.6, 3.6, 1);
  },
  acorn(g, P) {
    sLimb(g, 7.4, .6, 7.4, -11.4, .7, '#8a5a34'); sPoly(g, [7.4, -14.8, 8.6, -11.9, 7.4, -10.8, 6.2, -11.9]); sTone(g, '#dfe7f2', -14.8, -10.8, .4);
    for (const s of [-1, 1]) { sEll(g, s * 2.2, -.5, 1.8, 1); sTone(g, P.C, -1.5, .5, .4); }
    sBlob(g, [-6, -9, -5.6, -2.4, 0, 1.4, 5.6, -2.4, 6, -9]); sTone(g, P.n, -9, .5);
    const cap = () => { g.beginPath(); g.moveTo(-6.4, -7); g.bezierCurveTo(-6.8, -12.2, -3.1, -13.8, 0, -13.8); g.bezierCurveTo(3.1, -13.8, 6.8, -12.2, 6.4, -7); g.quadraticCurveTo(3.2, -8.6, 0, -8.1); g.quadraticCurveTo(-3.2, -8.6, -6.4, -7); g.closePath(); };
    cap(); sTone(g, P.c, -13.8, -7);
    g.save(); cap(); g.clip(); g.globalAlpha = .5; for (let i = -12; i < 12; i += 2.2) { sLine(g, [i, -14, i + 6, -6], P.C, .35); sLine(g, [i + 6, -14, i, -6], P.C, .35); } g.restore();
    sPoly(g, [-.7, -13.5, .8, -16, 2, -15.3, .8, -13.3], .3); sTone(g, P.C, -16, -13.3, .4);
    sEyes(g, 0, -5, 2.1, .95, '#1b1526'); sBlush(g, 0, -3.6, 3.6, .9);
  },
  bee(g, P, f) {
    g.save(); g.globalAlpha = .8; for (const s of [-1, 1]) { sEll(g, s * 5.5, f ? -6.4 : -10.2, 4.1, 2.3, s * (f ? .5 : -.55)); sTone(g, '#e6f6ff', -12.5, -4, .4); } g.restore();
    sPoly(g, [-.9, -1.6, 0, .7, .9, -1.6]); sFlat(g, P.k);
    sEll(g, 0, -6, 4.6, 5); sTone(g, P.y, -11, -1, 0);
    g.save(); sEll(g, 0, -6, 4.6, 5); g.clip(); g.fillStyle = P.k; g.fillRect(-5, -5.5, 10, 1.5); g.fillRect(-5, -2.9, 10, 1.4); g.restore();
    sEll(g, 0, -6, 4.6, 5); g.strokeStyle = ink(P.y); g.lineWidth = .5; g.stroke();
    for (const s of [-1, 1]) { sLine(g, [s * 1.5, -10.6, s * 3, -13.2], P.k, .4); sEll(g, s * 3.1, -13.4, .6, .6); sFlat(g, P.k); }
    sEyes(g, 0, -8, 1.9, .95, '#1b1526'); sBlush(g, 0, -6.8, 3.2, .8);
  },
  bat(g, P, f) {
    const Wp = f ? [2.4, -6.2, 6.6, -5.8, 11.8, -1.6, 8.8, -2.6, 6.6, -4.2, 4.8, -2.2, 2.6, -4] : [2.4, -7.6, 6.4, -13.2, 12.2, -11.2, 10.2, -7.2, 7.6, -8.4, 5.6, -5.4, 2.8, -5.2];
    for (const s of [-1, 1]) {
      const p = Wp.map((v, i) => i % 2 ? v : v * s); sPoly(g, p, .5); sTone(g, P.P, -13, -1.8);
      sLine(g, [p[0], p[1], p[4], p[5]], ink(P.P), .3); sLine(g, [p[0], p[1], p[8], p[9]], ink(P.P), .3);
      if (P.spot) { sEll(g, s * (f ? 7.4 : 8), f ? -4.4 : -10, 1.5, 1.5); sFlat(g, P.spot, .3); sEll(g, s * (f ? 7.4 : 8), f ? -4.4 : -10, .6, .6); sFlat(g, '#2b2036'); }
    }
    for (const s of [-1, 1]) { sPoly(g, [s * 1.1, -10, s * 3.5, -13.8, s * 3.7, -9], .3); sTone(g, P.p, -13.8, -9, .45); }
    if (P.horn) for (const s of [-1, 1]) { sPoly(g, [s * .6, -10.4, s * 1.4, -14.6, s * 2.2, -10.2], .2); sTone(g, '#e9dfc4', -14.6, -10.2, .35); }
    for (const s of [-1, 1]) { sEll(g, s * 1.5, -2.4, .9, .7); sFlat(g, P.P, .3); }
    sEll(g, 0, -6.6, 3.8, 4.1); sTone(g, P.p, -10.7, -2.5);
    for (const s of [-1, 1]) { sGlow(g, s * 1.55, -7.4, 2, P.r, .5); sEll(g, s * 1.55, -7.4, 1, 1.1); sFlat(g, P.r); sEll(g, s * 1.75, -7.8, .35, .35); sFlat(g, '#ffffff'); }
    for (const s of [-1, 1]) { sPoly(g, [s * .4, -5.2, s * 1.3, -5.2, s * .85, -3.9]); sFlat(g, '#ffffff'); }
  },
  shroom(g, P) {
    for (const s of [-1, 1]) { sEll(g, s * 2.2, -.5, 1.9, 1.05); sTone(g, P.c, -1.5, .6, .45); }
    sPoly(g, [-3.9, -8, 3.9, -8, 4.4, -.9, -4.4, -.9], 1.8); sTone(g, P.c, -8, -.9);
    const cap = [-9, -7.2, -8, -13.2, 0, -17.2, 8, -13.2, 9, -7.2, 0, -5.8];
    sBlob(g, cap); sTone(g, P.r, -16.2, -6.5);
    g.save(); sBlob(g, cap); g.clip(); for (const [x, y, r] of [[-4.4, -11.6, 1.5], [1, -13.6, 1.8], [5.2, -10.4, 1.3], [-1.4, -8.8, 1], [-7, -8.4, 1]]) { sEll(g, x, y, r, r * .8); sFlat(g, '#fff4e0'); } g.restore();
    sGloss(g, -3.4, -14, 2, .7, -.4, .35);
    sEyes(g, 0, -4.5, 1.9, .9, '#1b1526'); g.beginPath(); g.arc(0, -3, .8, .4, 2.74); g.strokeStyle = '#7a3b2a'; g.lineWidth = .4; g.stroke(); sBlush(g, 0, -3.2, 3, .8);
  },
  wolf(g, P, f) {
    const lx = f ? [[-6.4, -7.8], [-3.6, -2.2], [2.4, 3.9], [4.8, 6.8]] : [[-5.6, -5.6], [-3.5, -3.5], [2.8, 2.8], [4.8, 4.8]];
    const leg = (i, col) => { sLimb(g, lx[i][0], -4.2, lx[i][1], -.9, 1.6, col); sEll(g, lx[i][1] + .3, -.5, 1.25, .75); sFlat(g, shade(col, .7), .3); };
    sBlob(g, [-6.6, -8.8, -12.8, -13, -13.6, -7.2, -9, -4.8]); sTone(g, P.g, -12.6, -5);
    leg(0, P.G); leg(2, P.G);
    sEll(g, -1, -6.3, 7.1, 3.7); sTone(g, P.g, -10, -2.6);
    g.save(); g.globalAlpha = .55; sEll(g, -.4, -4.1, 5, 1.4); sFlat(g, P.w); g.restore();
    leg(1, P.g); leg(3, P.g);
    sPoly(g, [3.6, -11.2, 4.5, -15.4, 6.6, -12], .3); sTone(g, P.G, -15.4, -11.2, .45);
    sEll(g, 6.6, -9.2, 3.7, 3.4); sTone(g, P.g, -12.6, -5.8);
    sPoly(g, [6.4, -12, 8, -15.6, 9.3, -11.4], .3); sTone(g, P.g, -15.6, -11.4, .45);
    sEll(g, 10.1, -8, 2.6, 1.75, .1); sTone(g, P.w, -9.8, -6.3, .45);
    sEll(g, 12.2, -8.7, .75, .6); sFlat(g, P.k);
    sLine(g, [8.4, -7.2, 11.6, -7], P.k, .3);
    sEll(g, 7.7, -10, .95, .75, -.3); sFlat(g, P.e); sEll(g, 7.9, -10, .35, .5); sFlat(g, P.k);
    sLine(g, [6.4, -11.4, 9, -10.7], P.k, .4);
  },
  golem(g, P) {
    for (const s of [-1, 1]) { sPoly(g, [s * 1, -3.4, s * 5.2, -3.4, s * 5.6, .4, s * .8, .4], .9); sTone(g, P.g, -3.4, .4); }
    for (const s of [-1, 1]) { sBlob(g, [s * 5.6, -11.6, s * 10.6, -10.4, s * 11, -3, s * 7.6, -1.2, s * 5.4, -4]); sTone(g, P.G, -11.6, -1.2); }
    sPoly(g, [-6.2, -12.2, 6.2, -12.2, 6.9, -3, -6.9, -3], 2.2); sTone(g, P.G, -12.2, -3);
    sLine(g, [-2.6, -9.6, -.6, -7.4, -1.8, -5], ink(P.G), .35); sLine(g, [3.2, -10.6, 2.2, -8.2], ink(P.G), .35);
    sPoly(g, [-3.4, -17, 3.4, -17, 3.8, -11.6, -3.8, -11.6], 1.4); sTone(g, P.G, -17, -11.6);
    sPoly(g, [-2.6, -15, 2.6, -15, 2.6, -13.2, -2.6, -13.2], .6); sFlat(g, '#1b1526');
    for (const s of [-1, 1]) { sGlow(g, s * 1.3, -14.1, 1.8, P.y, .7); sEll(g, s * 1.3, -14.1, .7, .6); sFlat(g, P.y); }
    if (P.cry) for (const [x, y, a] of [[-6.4, -12.6, -.5], [6.2, -12.4, .45], [0, -17, 0]]) { g.save(); g.translate(x, y); g.rotate(a); sPoly(g, [-1.3, 0, 0, -5.2, 1.3, 0], .2); sTone(g, P.m, -5.2, 0, .4); sGloss(g, -.3, -2.6, .3, 1.4, 0, .6); g.restore(); }
    else { sBlob(g, [-6.4, -12, -3.6, -13.2, -1.4, -11.8, -3.4, -10.4, -6.2, -10]); sTone(g, P.m, -13.2, -10, .4); sBlob(g, [3.4, -4.6, 6.4, -5.2, 6.6, -3.2, 4, -3]); sTone(g, P.m, -5.2, -3, .4); }
  },
  wisp(g, P, f) {
    const t = f ? 1.6 : -1.2;
    sGlow(g, 0, -6.5, 9.5, P.C, .5);
    g.beginPath(); g.moveTo(0, -1.2); g.bezierCurveTo(-6.4, -1.2, -6.2, -8.4, -2.4, -11); g.quadraticCurveTo(-.6, -12.6, t, -15.2); g.quadraticCurveTo(t + 1.6, -12, 3, -10.4); g.bezierCurveTo(6.4, -7.6, 6.2, -1.2, 0, -1.2); g.closePath(); sTone(g, P.c, -15.2, -1.2);
    g.beginPath(); g.moveTo(0, -2.2); g.bezierCurveTo(-4, -2.2, -3.8, -7, -1.4, -8.8); g.quadraticCurveTo(-.2, -9.8, t * .5, -11.4); g.quadraticCurveTo(1.2, -9.2, 2, -8.2); g.bezierCurveTo(4, -6.4, 3.8, -2.2, 0, -2.2); g.closePath(); sFlat(g, P.C);
    sGloss(g, -.4, -5.2, 1.8, 1.4, 0, .7);
    sEyes(g, 0, -5.4, 1.5, .75, P.e);
  },
  toad(g, P) {
    for (const s of [-1, 1]) { sEll(g, s * 6.6, -1.1, 2.6, 1.5); sTone(g, P.g, -2.6, .4); }
    sEll(g, 0, -4.4, 8.2, 4.6); sTone(g, P.g, -9, .2);
    g.save(); sEll(g, 0, -4.4, 8.2, 4.6); g.clip(); sEll(g, 0, -1.8, 5.8, 2.9); sFlat(g, P.y); for (const [x, y, r] of [[-5.4, -6.2, 1], [5, -6.8, .9], [6.6, -4, .7], [-6.8, -3.6, .6]]) { sEll(g, x, y, r, r * .8); sFlat(g, P.G); } g.restore();
    for (const s of [-1, 1]) { sEll(g, s * 4.2, -8.6, 2.6, 2.6); sTone(g, P.g, -11.2, -6); sEll(g, s * 4.2, -8.8, 1.7, 1.7); sFlat(g, P.w, .3); sEll(g, s * 4.2, -8.8, 1.1, .6); sFlat(g, '#1b1526'); }
    g.beginPath(); g.moveTo(-5.4, -4.2); g.quadraticCurveTo(0, -2.6, 5.4, -4.2); g.strokeStyle = P.m; g.lineWidth = .5; g.stroke();
    if (P.crown) { for (const s of [-1, 1]) { sPoly(g, [s * 1.6, -9.4, s * 3.4, -13.4, s * 3.4, -9.2], .2); sTone(g, '#e5484d', -13.4, -9.2, .35); } sPoly(g, [-1.4, -9.2, 0, -12.6, 1.4, -9.2], .2); sTone(g, '#f0c75a', -12.6, -9.2, .35); }
  },
};
/* ---------- 몬스터 정의표: [그리는 함수, 팔레트, 프레임 수, 모드, 영역, 높이, 배율] ---------- */
const SBOX = { s: [-11.5, -21, 11.5, 2.5], w: [-14.5, -17, 14.5, 2.5] };
const SMDEF = {
  blob: ['blob', { b: '#5fc46a', B: '#b6f2a8', m: '#2f6b3a' }, 1, 'two', 's', 13],
  kingblob: ['blob', { b: '#f2c14e', B: '#fff1b0', m: '#8a5a1a', crown: 1 }, 1, 'two', 's', 13, 2],
  rabbit: ['rabbit', { w: '#f6f1e8', p: '#f29bb0', y: '#f0b541' }, 1, 'two', 's', 18],
  acorn: ['acorn', { C: '#6b4423', c: '#8f5f33', n: '#e6c084' }, 1, 'two', 's', 15],
  bee: ['bee', { y: '#f7d046', k: '#2a2230' }, 2, 'fly', 's', 15],
  bat: ['bat', { p: '#8a68aa', P: '#5a3e78', r: '#ff5a5a' }, 2, 'fly', 'w', 14],
  cbat: ['bat', { p: '#6a7c9e', P: '#434f6c', r: '#ffd23f' }, 2, 'fly', 'w', 14],
  moth: ['bat', { p: '#d6b47c', P: '#b4609a', r: '#7cff8a', spot: '#ffe9a0' }, 2, 'fly', 'w', 14],
  garg: ['bat', { p: '#8a92a4', P: '#596074', r: '#ff3a3a', horn: 1 }, 2, 'fly', 'w', 14, 2],
  shroom: ['shroom', { r: '#dd4b43', c: '#f4e9cf' }, 1, 'two', 's', 17],
  wolf: ['wolf', { g: '#8a92a4', G: '#666d80', w: '#e9edf4', e: '#ffd23f', k: '#241b2e' }, 2, 'ride', 'w', 15],
  wolfking: ['wolf', { g: '#e6ecf5', G: '#b4bfd0', w: '#ffffff', e: '#59d0ff', k: '#241b2e' }, 2, 'ride', 'w', 15, 2],
  golem: ['golem', { g: '#625d6e', G: '#938e9f', y: '#ffd23f', m: '#6aae58' }, 1, 'two', 's', 18],
  cgolem: ['golem', { g: '#46648a', G: '#7ab2da', y: '#ffffff', m: '#bff0ff', cry: 1 }, 1, 'two', 's', 20, 2],
  wisp: ['wisp', { c: '#3fa7d6', C: '#a8e6ff', e: '#1b3a5a' }, 2, 'fly', 's', 15],
  toad: ['toad', { g: '#68a052', G: '#48783c', w: '#ffffff', m: '#2f4a2a', y: '#e3dc98' }, 1, 'two', 's', 12],
  gtoad: ['toad', { g: '#8674a8', G: '#5e4c7e', w: '#ffffff', m: '#3a2a4a', y: '#e6d0ee' }, 1, 'two', 's', 12, 2],
  marshlord: ['toad', { g: '#44846f', G: '#2c5e52', w: '#ffe14a', m: '#1f3a34', y: '#cfe6a8', crown: 1 }, 1, 'two', 's', 14, 3],
};
/* ---------- 사람형 몬스터·마을 사람의 차림 ---------- */
const SLOOK = (() => {
  const gob = { skin: '#84ba5c', face: ['ears'], cloth: '#8a5a3a', trim: '#5a3a22', legs: '#5a4a3a', fierce: 1 };
  const skel = { skin: '#efe8d6', face: ['skull'], cloth: '#5a5568', trim: '#3a3548', legs: '#d8d0b8', boots: '#b8b09a' };
  const liz = { skin: '#55b490', hair: '#2f7d6a', hairStyle: 'spiky', eye: '#3a2a10', tail: 1, cloth: '#8a6a3f', trim: '#5a4428', legs: '#3f8a6f', boots: '#2f6a55', fierce: 1 };
  const dk = { skin: '#b8b0c0', cloth: '#3e3a4e', trim: '#8a2a3a', legs: '#2c2838', boots: '#1f1b2a', metal: '#55506a', plume: '#8a2a3a', dark: '#ff5a5a', pauldron: 1 };
  const A = Object.assign;
  return {
    leafsw: [0, { skin: '#d6edb8', hair: '#3f8a47', hairStyle: 'spiky', cloth: '#5fa55a', trim: '#8a5a2f', legs: '#3f7a45', weapon: 'sword', fierce: 1 }],
    gobS: [0, A({}, gob, { weapon: 'dagger', shield: '#7a5630' })], gobP: [0, A({}, gob, { weapon: 'spear', head: ['band'], plume: '#c7343f' })],
    gobM: [0, A({}, gob, { weapon: 'staff', orb: '#ff6ad5', robe: 1, cloth: '#5a357a', trim: '#f0b541', head: ['hood'], hood: '#6a3f8f' })],
    gobchief: [0, { skin: '#74aa4e', face: ['ears'], head: ['horns'], cloth: '#7a3a2a', trim: '#f0b541', pauldron: 1, metal: '#8a7a5a', cape: '#8a2a2a', weapon: 'club', legs: '#4a3a2a', fierce: 1 }, 2],
    skelS: [0, A({}, skel, { weapon: 'sword' })], skelP: [0, A({}, skel, { weapon: 'spear' })],
    skelR: [1, A({}, skel, { coat: '#ded6be', mane: '#5a5568', pennant: '#5a5568', saddle: '#3a3548', heye: '#e5484d' })],
    lizP: [0, A({}, liz, { weapon: 'spear' })], lizS: [0, A({}, liz, { weapon: 'sword', shield: '#b88a3a', head: ['helm'], metal: '#b89454', plume: '#e5484d' })],
    lizR: [1, A({}, liz, { coat: '#72a44e', mane: '#3f6a2f', pennant: '#ffe14a', saddle: '#5a4428', heye: '#3a2a10' })],
    witch: [0, { skin: '#d6e6c8', hair: '#3a2a4a', hairStyle: 'long', head: ['hat'], hat: '#3a5a4a', cloth: '#2f4a3f', trim: '#9cff6a', robe: 1, weapon: 'staff', orb: '#9cff6a', eye: '#3a6a2a' }],
    dkS: [0, A({}, dk, { head: ['full'], weapon: 'sword', shield: '#6a2a3e' })], dkP: [0, A({}, dk, { head: ['full'], weapon: 'spear' })],
    dkA: [0, A({}, dk, { head: ['hood'], hood: '#2e2a3e', weapon: 'bow', pauldron: 0, eye: '#ff5a5a', fierce: 1 })],
    dkH: [0, A({}, dk, { head: ['hood'], hood: '#4e2140', cloth: '#3e1a34', robe: 1, weapon: 'staff', orb: '#ff4a8a', pauldron: 0, eye: '#ff5a5a', fierce: 1 })],
    dkR: [1, A({}, dk, { head: ['full'], coat: '#343044', mane: '#8a2a3a', pennant: '#8a2a3a', saddle: '#5a2a3a', heye: '#ff5a5a' })],
    dkcap: [0, A({}, dk, { head: ['full'], metal: '#77728a', plume: '#f0b541', trim: '#f0b541', cape: '#8a2a3a', weapon: 'sword', shield: '#f0b541' })],
    wraith: [1, { skin: '#b8d8f0', cloth: '#3a4a6a', trim: '#59d0ff', head: ['full'], metal: '#55688c', plume: '#59d0ff', dark: '#9ff0ff', pauldron: 1, coat: '#86b0d0', mane: '#d6ecff', pennant: '#59d0ff', saddle: '#2a3a5a', heye: '#9ff0ff' }, 2],
    darklord: [0, { skin: '#b8b0c0', cloth: '#2a2438', trim: '#c7343f', legs: '#1e1a2a', boots: '#15121e', head: ['full', 'horns'], metal: '#383248', plume: '#c7343f', dark: '#ff3a3a', horn: '#c7343f', pauldron: 1, cape: '#7a1f2a', weapon: 'gsword' }, 2],
  };
})();
const SNPC = {
  chief: { hair: '#f1f1f1', hairStyle: 'knot', beard: '#f1f1f1', cloth: '#7a4a8a', trim: '#f0b541', robe: 1 },
  shop: { hair: '#c8553d', cloth: '#3f8a6a', trim: '#f0b541', legs: '#5a4a3a', head: ['band'], plume: '#f0b541' },
  smith: { skin: '#d9a070', hair: '#5a3d24', beard: '#5a3d24', cloth: '#6a4a3a', trim: '#2a2230', legs: '#3a3648', weapon: 'club', wood: '#77748a' },
  trainer: { hair: '#2b2036', hairStyle: 'spiky', cloth: '#a83a3a', trim: '#f0b541', pauldron: 1, cape: '#3a3648', weapon: 'sword', legs: '#3a3648' },
  pet: { hair: '#ffb3c7', hairStyle: 'long', cloth: '#f7e7a0', trim: '#ff8aa8', robe: 1 },
  inn: { hair: '#8a5a2f', hairStyle: 'pony', cloth: '#e9d8c0', trim: '#a85a3a', robe: 1 },
};
function softMon(id) {
  const d = SMDEF[id];
  if (d) {
    const k = d[6] || 1, b = SBOX[d[4]], fr = [];
    for (let f = 0; f < d[2]; f++) fr.push(sprS(b[0], b[1], b[2], b[3], g => SMON[d[0]](g, d[1], f), k));
    return { fr, mode: d[3], h: d[5] * k, fly: d[3] === 'fly', big: k > 1 };
  }
  const L = SLOOK[id]; if (!L) return undefined;
  const sp = L[0] ? softRider(L[1], L[2]) : softHumanoid(L[1], L[2]);
  if (id === 'dkcap') sp.elite = 1;
  return sp;
}
function softNpc(id) { return SNPC[id] ? softHumanoid(SNPC[id]) : undefined; }
const _cmdSprS = {};
function softCmd(cls, tier, who) {
  const k = cls + tier + (who || '');
  if (!_cmdSprS[k]) { const o = cmdLook(cls, tier, who); _cmdSprS[k] = o.rider ? softRider(o) : softHumanoid(o); }
  return _cmdSprS[k];
}

/* ---------- 펫 (3종 × 성장 3단계) ---------- */
const SPET = {
  ember(g, st) {
    const k = [.8, .95, 1.12][st]; g.scale(k, k);
    sGlow(g, 0, -4.5, 8, '#ffb347', .45);
    if (st === 2) { sBlob(g, [-5.4, -1, -6.4, -5.4, -3.2, -7.4, -2.6, -11.2, .2, -8.6, 1.6, -12.6, 3.4, -8, 6.2, -5.6, 5.4, -1, 0, .4]); sTone(g, '#e5484d', -12.6, .4); }
    if (st >= 1) for (const s of [-1, 1]) { sPoly(g, [s * 1.6, -6.6, s * 4.6, -10, s * 4.2, -5.2], .4); sTone(g, '#ff8a3c', -10, -5.2, .4); }
    g.beginPath(); g.moveTo(0, .3); g.bezierCurveTo(-5.6, .3, -5.2, -5.6, -1.8, -7.2); g.quadraticCurveTo(-.2, -8.4, .6, -10.8); g.quadraticCurveTo(1.6, -8.2, 2.6, -7); g.bezierCurveTo(5.4, -5, 5.6, .3, 0, .3); g.closePath(); sTone(g, '#ff8a3c', -10.8, .3);
    g.beginPath(); g.moveTo(0, -.5); g.bezierCurveTo(-3.4, -.5, -3.2, -4, -1, -5.2); g.quadraticCurveTo(0, -6, .4, -7.4); g.quadraticCurveTo(1, -5.8, 1.6, -5); g.bezierCurveTo(3.4, -3.6, 3.4, -.5, 0, -.5); g.closePath(); sFlat(g, '#ffd86a');
    sEyes(g, 0, -3, 1.5, .7, '#3a1a10'); sBlush(g, 0, -2, 2.6, .7);
  },
  dew(g, st) {
    const k = [.8, .95, 1.12][st]; g.scale(k, k);
    if (st >= 1) { for (const s of [-1, 1]) { sBlob(g, [0, -9, s * 1.2, -12.2, s * 4.2, -12.6, s * 2.6, -9.8]); sTone(g, '#5fc46a', -12.6, -9, .4); } }
    g.beginPath(); g.moveTo(0, .4); g.bezierCurveTo(-6.2, .4, -5.2, -5.4, 0, -10.2); g.bezierCurveTo(5.2, -5.4, 6.2, .4, 0, .4); g.closePath(); sTone(g, '#5ab8f0', -10.2, .4);
    sGloss(g, -1.8, -4.4, 1.5, 2.2, .5, .6); sGloss(g, -2.6, -1.4, .6, .5, 0, .6);
    sEyes(g, 0, -2.8, 1.6, .72, '#1b3a5a'); sBlush(g, 0, -1.7, 2.8, .7);
    if (st === 2) sCrown(g, 0, -8.2, .52);
  },
  pebble(g, st) {
    const k = [.8, .95, 1.12][st]; g.scale(k, k);
    if (st >= 1) for (const s of [-1, 1]) { sEll(g, s * 2.4, -.2, 1.6, .9); sTone(g, '#6e6880', -1.1, .7, .4); }
    if (st === 2) for (const [x, a, hh] of [[-1.6, -.35, 4.2], [.8, .1, 5.6], [2.8, .5, 3.6]]) { g.save(); g.translate(x, -6.8); g.rotate(a); sPoly(g, [-1.1, 0, 0, -hh, 1.1, 0], .2); sTone(g, '#59d0ff', -hh, 0, .4); sGloss(g, -.25, -hh * .5, .25, hh * .28, 0, .6); g.restore(); }
    sBlob(g, [-5, .4, -5.6, -4.6, -2.6, -8.2, 2.8, -8, 5.6, -4.4, 5, .4, 0, 1]); sTone(g, '#a29cb2', -8, .8);
    sBlob(g, [-3.6, -6.6, -1.6, -7.6, 1.2, -7, -.6, -5.6, -3.4, -5.2]); sFlat(g, '#c9c4d6');
    if (st >= 1) { sBlob(g, [1.6, -7.4, 4.4, -6.2, 5, -4, 2.8, -5]); sTone(g, '#6aae58', -7.4, -4, .35); }
    sEyes(g, 0, -3, 1.7, .72, '#1b1526'); g.beginPath(); g.arc(0, -1.6, .7, .4, 2.74); g.strokeStyle = '#5a5468'; g.lineWidth = .35; g.stroke();
  },
};
function softPet(kind) { return SPET[kind] ? [0, 1, 2].map(st => sprS(-9.5, -19, 9.5, 2, g => SPET[kind](g, st))) : undefined; }
