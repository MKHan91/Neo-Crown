/* ================= 02a rig · 관절로 움직이는 2등신 캐릭터 =================
   오른쪽을 보는 반측면(3/4) 그림이다. 발밑 가운데가 (0,0), 위가 -y, 정수리가 -24 쯤.
   차림(o)은 02_sprites 의 cmdLook, 자세(P)는 아래 poseOf 가 정한다. 각도는 0 = 아래(팔·다리), + = 앞쪽(오른쪽).
   무기 각도 wa 는 0 = 위, + = 앞으로 눕는다. */
const _shC = {};
function shadeC(col) { return _shC[col] || (_shC[col] = mixHex(shade(col, .68), '#4a2f7a', .22)); }
function cel(g, path, col, lw, dx, dy) {      // 셀 셰이딩: 그늘색으로 깔고, 빛 쪽(오른쪽 위)으로 민 같은 모양을 밝게 얹은 뒤 외곽선
  path(); g.fillStyle = shadeC(col); g.fill();
  g.save(); path(); g.clip(); g.translate(dx == null ? .75 : dx, dy == null ? -.6 : dy); path(); g.fillStyle = shade(col, 1.05); g.fill(); g.restore();
  if (lw !== 0) { path(); g.strokeStyle = ink(col); g.lineWidth = lw || .5; g.stroke(); }
}
function capPath(g, x0, y0, x1, y1, r0, r1) { const a = Math.atan2(y1 - y0, x1 - x0); g.beginPath(); g.arc(x0, y0, r0, a + 1.5708, a + 4.7124); g.arc(x1, y1, r1, a - 1.5708, a + 1.5708); g.closePath(); }
function celLimb(g, x0, y0, x1, y1, r0, r1, col, lw) { cel(g, () => capPath(g, x0, y0, x1, y1, r0, r1), col, lw, .5, -.35); }
function celPoly(g, p, r, col, lw, dx, dy) { cel(g, () => sPoly(g, p, r), col, lw, dx, dy); }
function celBlob(g, p, col, lw, dx, dy) { cel(g, () => sBlob(g, p), col, lw, dx, dy); }
function celEll(g, x, y, rx, ry, col, lw, rot, dx, dy) { cel(g, () => sEll(g, x, y, rx, ry, rot), col, lw, dx, dy); }
function lockPath(g, p, b) {      // 머리카락 갈래: 꼭짓점 사이를 살짝 휜 선으로 잇는다
  g.beginPath(); g.moveTo(p[0], p[1]);
  for (let i = 2; i <= p.length; i += 2) { const x = p[i % p.length], y = p[(i + 1) % p.length], X = p[i - 2], Y = p[i - 1]; g.quadraticCurveTo((X + x) / 2 + (y - Y) * b, (Y + y) / 2 - (x - X) * b, x, y); }
  g.closePath();
}
const GOLD = '#f0c75a';

/* ---------- 자세 ---------- */
const READY = {      // 무기별 기본자세
  sword: { an: [.45, .95], af: [.7, 1.1], wa: .85, ln: [-.24, .1], lf: [.3, .16] },
  spear: { an: [.7, .7], af: [.4, .9], wa: .6, ln: [-.24, .1], lf: [.3, .16] },
  bow: { an: [.1, .9], af: [.95, .55], wa: .3, ln: [-.22, .1], lf: [.3, .16] },
  staff: { an: [.85, .55], af: [.35, .8], wa: .5, ln: [-.12, .05], lf: [.16, .08] },
  mace: { an: [.25, .8], af: [.35, .9], wa: .95, ln: [-.12, .05], lf: [.16, .08] },
  none: { an: [.12, .3], af: [.2, .4], wa: 0, ln: [-.1, .04], lf: [.12, .04] },
};
READY.dagger = READY.sword; READY.club = READY.mace; READY.hammer = READY.mace;
READY.gsword = { an: [.5, .8], af: [.5, 1], wa: .7, ln: [-.3, .1], lf: [.36, .2] };
const BASE = { bob: 0, hx: 0, lean: 0, head: 0, sway: 0, draw: -1, glow: 0, smear: 0, two: null, ex: null, blink: 0, tuck: 0 };
const SWING = [[0, {}], [.3, { an: [3.15, .6], wa: -.95, lean: -.2, head: -.08, hx: -1.2, af: [.9, .6], sway: -.4 }], [.5, { an: [3.3, .7], wa: -1.25, lean: -.26, head: -.1, hx: -1.5, af: [1, .5], sway: -.5 }],
  [.6, { an: [1.4, .1], wa: 1.75, lean: .3, head: .06, hx: 1.6, af: [-.5, .6], ln: [-.62, .25], lf: [.72, .35], bob: .7, sway: 1.1, smear: 1 }], [.74, { an: [.75, .15], wa: 2.55, lean: .32, head: .06, hx: 1.5, af: [-.6, .5], ln: [-.6, .25], lf: [.7, .35], bob: .8, sway: .7, smear: .25 }], [1, {}]];
const THRUST = [[0, {}], [.34, { an: [-.95, 2.1], wa: 1.5, lean: -.14, hx: -1.5, two: 4.4, ln: [-.4, .2], sway: -.3 }], [.5, { an: [-1.1, 2.2], wa: 1.52, lean: -.18, hx: -1.8, two: 4.6, ln: [-.42, .2], sway: -.4 }],
  [.6, { an: [1.5, .06], wa: 1.56, lean: .26, hx: 2.4, two: 2.2, ln: [-.72, .2], lf: [.8, .45], bob: .9, sway: 1, smear: 1 }], [.76, { an: [1.45, .08], wa: 1.56, lean: .24, hx: 2.2, two: 2.2, ln: [-.7, .2], lf: [.78, .45], bob: .9, sway: .5 }], [1, {}]];
const SHOOT = [[0, {}], [.22, { af: [1.5, .06], wa: 0, draw: .15, lean: -.04 }], [.5, { af: [1.52, .04], wa: 0, draw: 1, lean: -.12, head: .02 }], [.57, { af: [1.54, .02], wa: .04, draw: 1, lean: -.12 }],
  [.6, { af: [1.5, .06], wa: -.06, draw: -1, an: [-.5, 1.9], lean: .04, sway: .5 }], [.8, { af: [1.45, .1], wa: .02, an: [-.4, 1.7] }], [1, {}]];
const WAVE = [[0, {}], [.32, { an: [3.2, .3], wa: -.2, lean: -.12, head: -.06, glow: .8, sway: -.3, hx: -.6 }], [.5, { an: [3.35, .3], wa: -.35, lean: -.15, head: -.08, glow: 1.1, sway: -.4, hx: -.8 }],
  [.6, { an: [1.45, .15], wa: 1.05, lean: .2, glow: 1.6, sway: .8, hx: 1, af: [-.4, .5] }], [.78, { an: [1.35, .2], wa: .95, lean: .16, glow: .9, sway: .3, hx: .8 }], [1, {}]];
const CAST_R = [[0, {}], [.3, { an: [3.35, .1], af: [2.2, .2], wa: .06, lean: -.06, head: -.14, glow: 1.2, ex: 'shut', bob: -.4, sway: .5 }], [.5, { an: [3.45, .1], af: [2.35, .2], wa: 0, lean: -.1, head: -.18, glow: 1.9, ex: 'shut', bob: -.9, sway: .8 }],
  [.6, { an: [1.5, .1], af: [1.5, .05], wa: .8, lean: .2, glow: 2, ex: 'brave', sway: 1, hx: 1 }], [.84, { an: [1.4, .1], af: [1.3, .2], wa: .7, lean: .12, glow: 1, sway: .3 }], [1, {}]];
const CAST_M = [[0, {}], [.3, { an: [3.35, .05], wa: .08, af: [.2, 1.6], lean: -.08, head: -.1, glow: 1.2, ex: 'brave', bob: .3 }], [.6, { an: [3.45, .05], wa: 0, af: [.2, 1.7], lean: -.1, head: -.14, glow: 2, ex: 'brave', bob: -.6, sway: .9 }], [.82, { an: [3.4, .05], wa: .04, af: [.2, 1.6], lean: -.06, glow: 1.2, sway: .4 }], [1, {}]];
const HURT = { an: [-.6, .5], af: [1, .8], wa: 1.7, lean: -.3, head: -.22, hx: -1, ln: [.1, .3], lf: [.6, .3], bob: .5, ex: 'pain', sway: -.8 };
function mixPose(a, b, k) {
  const o = {}; k = k * k * (3 - 2 * k);
  for (const n in a) { const x = a[n], y = b[n]; o[n] = Array.isArray(x) ? [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k] : (typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : (k < .5 ? x : y)); }
  return o;
}
function keyPose(R, K, t) {      // 열쇠 자세 사이를 이어 k 시점의 자세를 만든다
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1]; return mixPose(Object.assign({}, R, a[1]), Object.assign({}, R, b[1]), clamp((t - a[0]) / (b[0] - a[0]), 0, 1));
}
const RIG_N = { idle: 6, walk: 8, atk: 11, cast: 11, hurt: 1, win: 4, weak: 4, blink: 1 };      // 동작별 장수
function poseOf(o, st, i) {
  const w = o.rider ? 'lance' : (o.weapon || 'none'), R = Object.assign({}, BASE, READY[w] || (o.rider ? { an: [.3, .8], af: [.5, .9], wa: .8, ln: [0, 0], lf: [0, 0] } : READY.none)), k = i / RIG_N[st], f = k * 6.2832;
  if (st === 'idle' || st === 'blink') return Object.assign(R, { bob: .3 - .3 * Math.cos(f), head: .025 * Math.sin(f), an: [R.an[0] + .05 * Math.sin(f), R.an[1]], af: [R.af[0] - .05 * Math.sin(f), R.af[1]], sway: .22 * Math.sin(f - .8), blink: st === 'blink' ? 1 : 0 });
  if (st === 'walk') {
    const s = Math.sin(f), c = Math.cos(f), leg = (s, c) => [.66 * s, 1.0 * Math.max(0, c)];
    return Object.assign(R, { ln: leg(s, c), lf: leg(-s, -c), bob: .55 - .95 * Math.abs(c), lean: .09, an: [R.an[0] - .32 * s, R.an[1]], af: [R.af[0] + .5 * s, R.af[1]], wa: R.wa + .06 * s, sway: .55 + .3 * Math.sin(f * 2), head: .03 * Math.sin(f * 2) });
  }
  if (st === 'atk') return keyPose(R, w === 'bow' ? SHOOT : (w === 'spear' || w === 'lance' ? THRUST : (w === 'staff' ? WAVE : SWING)), i / (RIG_N.atk - 1));
  if (st === 'cast') return keyPose(R, o.robe ? CAST_R : CAST_M, i / (RIG_N.cast - 1));
  if (st === 'hurt') return Object.assign(R, HURT);
  if (st === 'win') { const j = Math.max(0, Math.sin(f)); return Object.assign(R, { an: [3.4, .05], wa: .05 + .1 * Math.cos(f), af: [1.9 - .5 * j, 1.1], bob: .5 - 3 * j, tuck: j, ex: 'joy', head: -.08, sway: .4 + j }); }
  return Object.assign(R, { lean: .24 + .02 * Math.sin(f), head: .16, bob: 1 + .3 * Math.sin(f), an: [.25, .3], af: [.5, .5], wa: w === 'bow' ? .5 : 2.5, ln: [-.35, .6], lf: [.6, .9], ex: 'tired', sway: .1 });      // weak: 지친 모습
}

/* ---------- 무기: 쥔 손이 (0,0), 날이 위(-y). 등급 L 이 오르면 커지고 금장이 붙는다 ---------- */
const WLEN = { sword: 12.4, dagger: 7.6, gsword: 18, spear: 14.5, staff: 13, mace: 11, club: 12, hammer: 10, lance: 20 };
function drawWeapon(g, kind, o, P) {
  const L = o.wl | 0, gl = o.wglow || null, steel = '#dbe5f2', bl = gl ? mixHex(steel, gl, .3) : steel, wood = o.wood || '#8a5a34', glow = 1 + P.glow;
  if (kind === 'sword' || kind === 'dagger' || kind === 'gsword') {
    const k = kind === 'dagger' ? .62 : (kind === 'gsword' ? 1.5 : 1 + L * .07), n = 12.2, w = 1.05 + L * .05;
    g.scale(k, k); if (gl || P.glow > .2) sGlow(g, 0, -n * .6, n * .55 * Math.min(1.5, .8 + P.glow * .4), gl || '#ffe9a0', .45);
    celPoly(g, [-w, -1.6, -w * 1.06, -n + 2.2, 0, -n - .4, w * 1.06, -n + 2.2, w, -1.6], 0, bl, .45, .9, 0);
    sLine(g, [0, -n + 1.6, 0, -2], rgba('#6f82a6', .75), .32); sLine(g, [w * .5, -n + 3, w * .5, -2.6], 'rgba(255,255,255,.85)', .28);
    const gw = 2.5 + L * .22; celPoly(g, [-gw, -2 - L * .12, 0, -1.7, gw, -2 - L * .12, gw - .3, -.7, 0, -.5, -gw + .3, -.7], .3, L >= 1 ? GOLD : '#a7adb8', .42);
    if (L >= 2) { sEll(g, 0, -1.2, .7, .7); sFlat(g, o.gem || '#e5484d', .25); sGloss(g, -.2, -1.4, .2, .2, 0, .9); }
    celPoly(g, [-.6, -.6, .6, -.6, .55, 1.9, -.55, 1.9], .2, '#7a4a2b', .38); celEll(g, 0, 2.3, .85, .8, L >= 1 ? GOLD : '#a7adb8', .35);
  } else if (kind === 'spear' || kind === 'lance') {
    const n = WLEN[kind] + L * .5, b = kind === 'lance' ? 5 : 8.5, tw = kind === 'lance' ? 1.05 + L * .1 : .5;
    if (kind === 'lance') { celPoly(g, [-.7, b, .7, b, .7, -.5, -.7, -.5], .3, wood, .4); celPoly(g, [-2.1, -.6, 2.1, -.6, 1.1, -2.6, -1.1, -2.6], .3, L >= 2 ? GOLD : o.metal || steel, .42); celPoly(g, [-tw, -2.4, tw, -2.4, .4, -n + 2, -.4, -n + 2], .2, L >= 3 ? mixHex(bl, GOLD, .3) : mixHex(wood, steel, L >= 1 ? .6 : 0), .42); }
    else celLimb(g, 0, b, 0, -n + 3.4, .48, .48, wood, .4);
    if (gl || P.glow > .2) sGlow(g, 0, -n + 1, 5.5 * glow * .7, gl || '#ffe9a0', .55);
    celPoly(g, [0, -n - 1.6 - L * .4, 1.5 + L * .14, -n + 1.8, .7, -n + 3.6, -.7, -n + 3.6, -1.5 - L * .14, -n + 1.8], .1, bl, .45); sLine(g, [0, -n - .6, 0, -n + 3], rgba('#6f82a6', .7), .28);
    if (kind === 'spear' && L >= 2) celPoly(g, [.5, -n + 3, 4.2 + L * .2, -n + 1.4, 3.8, -n + 6.4, 2.2, -n + 4.6, .5, -n + 5], .2, bl, .4);
    const pn = kind === 'lance' ? o.pennant || '#e5484d' : (L >= 3 ? GOLD : '#e5484d'), s = P.sway;
    if (kind === 'lance') { cel(g, () => { g.beginPath(); g.moveTo(-.3, -n + 3.8); g.quadraticCurveTo(-3.6, -n + 2.8 - s, -7.2 - L * .4, -n + 5.4 + s); g.quadraticCurveTo(-4.4, -n + 6.2, -6.4 - L * .3, -n + 8.6 + s * .6); g.quadraticCurveTo(-3, -n + 7.4 - s * .4, -.3, -n + 8); g.closePath(); }, pn, .42); }
    else celPoly(g, [-.7, -n + 3.8, .7, -n + 3.8, 1.2, -n + 6.2, .3, -n + 5.6, -.6 - s, -n + 6.8, -1.1, -n + 5.6], .2, pn, .35);
  } else if (kind === 'staff') {
    const n = 11.4 + L * .5, oc = o.orb || '#7ad7ff';
    celLimb(g, 0, 7.4, 0, -n + 2.6, .5, .62, wood, .4); if (L >= 2) for (const y of [2.6, -4.6]) celPoly(g, [-.95, y - .5, .95, y - .5, .95, y + .5, -.95, y + .5], .2, GOLD, .3);
    sGlow(g, 0, -n, (5.6 + L * .5) * glow * .8, oc, .7);
    const arc = lw => { g.beginPath(); if (L >= 2) { g.moveTo(-.6, -n + 3); g.bezierCurveTo(-4.8, -n + 2.4, -4.2, -n - 4, -.6, -n - 4.4); g.moveTo(.6, -n + 3); g.bezierCurveTo(4.8, -n + 2.4, 4.4, -n - 2.4, 2, -n - 4); } else { g.moveTo(-2.4, -n - 1.4); g.quadraticCurveTo(-2.6, -n + 2.6, 0, -n + 2.8); g.quadraticCurveTo(2.6, -n + 2.6, 2.4, -n - 1.4); } g.lineWidth = lw; g.stroke(); };
    g.strokeStyle = ink(GOLD); arc(1.6); g.strokeStyle = L >= 1 ? GOLD : wood; arc(.85);
    const r = 2.15 + L * .14; celEll(g, 0, -n, r, r, oc, .42); sGlow(g, .3, -n - .3, r * 1.1, '#ffffff', .55); sGloss(g, -.6, -n - .8, .7, .5, -.6, .9);
    if (L >= 4) for (const [dx, dy] of [[-5, -2.6], [5, -3.4], [0, -6.6]]) celPoly(g, [dx, -n + dy - 1.4, dx + .8, -n + dy, dx, -n + dy + 1.4, dx - .8, -n + dy], 0, shade(oc, 1.25), .3);
  } else if (kind === 'mace') {
    const n = 9.6 + L * .5; celLimb(g, 0, 5.2, 0, -n + 2.4, .5, .56, wood, .4); if (gl || P.glow > .2) sGlow(g, 0, -n, 6 * glow * .8, gl || '#fff2a8', .6);
    if (L >= 2) for (const q of [-1, 1]) cel(g, () => { g.beginPath(); g.moveTo(q * 1.3, -n + 1.1); g.quadraticCurveTo(q * 6, -n - .8, q * 5.4, -n - 4.6); g.quadraticCurveTo(q * 3.4, -n - 2, q * 1.2, -n - 1.2); g.closePath(); }, '#fff6d8', .35);
    else for (const a of [-1.25, 0, 1.25]) celPoly(g, [Math.sin(a) * 1.4 - .6, -n - Math.cos(a) * 1.4, Math.sin(a) * 3.8, -n - Math.cos(a) * 3.8, Math.sin(a) * 1.4 + .6, -n - Math.cos(a) * 1.4], 0, GOLD, .35);
    celEll(g, 0, -n, 2.4 + L * .1, 2.4 + L * .1, GOLD, .45); sGloss(g, -.7, -n - .9, .8, .5, -.6, .8);
    if (L >= 3) { celPoly(g, [-.5, -n - 6.6, .5, -n - 6.6, .5, -n - 2.2, -.5, -n - 2.2], .15, GOLD, .3); celPoly(g, [-1.7, -n - 5.4, 1.7, -n - 5.4, 1.7, -n - 4.5, -1.7, -n - 4.5], .15, GOLD, .3); }
  } else if (kind === 'club') {
    celPoly(g, [-.7, 2.4, .7, 2.4, 2.1, -10, 1, -12.2, -1.2, -12.2, -2.2, -10], .9, wood, .5); for (const [x, y] of [[-1.7, -9.6], [1.8, -8.4], [-1.2, -6.4], [1.6, -11]]) celPoly(g, [x - .6, y + .6, x * 1.7, y - .4, x + .6, y + .8], 0, '#e9dfc4', .3); sLine(g, [-.4, -10, -.2, -3], rgba(shade(wood, .55), .7), .35);
  } else if (kind === 'hammer') {
    celLimb(g, 0, 2.4, 0, -7.6, .5, .5, '#8a5a34', .4); celPoly(g, [-3.2, -10.4, 3.2, -10.4, 3.4, -6.6, -3.4, -6.6], .6, '#8a92a4', .5); celPoly(g, [-3.6, -10, -2.4, -10, -2.4, -7, -3.6, -7], .3, '#b8c0ce', .35);
  }
}
function drawBow(g, o, P) {      // 앞손이 (0,0). draw 0~1 이면 시위를 당긴 만큼, -1 이면 놓은 채
  const L = o.wl | 0, gl = o.wglow, wood = o.wood || '#8a5a34', d = Math.max(0, P.draw), r = 8.4 + L * .5, bx = -1.2 - d * 1.2, by = r * (1 - d * .06), c = L >= 3 ? mixHex(wood, GOLD, .55) : wood;
  if (gl || P.glow > .2) sGlow(g, 0, 0, r * 1.1, gl || '#b6f2a8', .35);
  for (const [w, col] of [[2 + L * .12, ink(wood)], [1.15 + L * .12, c]]) { g.beginPath(); g.moveTo(bx, -by); g.quadraticCurveTo(2.6 - d * .6, -r * .55, .3, 0); g.quadraticCurveTo(2.6 - d * .6, r * .55, bx, by); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
  const px = d > 0 ? -1.2 - d * 5 : bx; sLine(g, [bx, -by, px, 0, bx, by], gl || '#f4ead2', .34);
  if (L >= 2) for (const q of [-1, 1]) celEll(g, bx, q * by, .85, .85, GOLD, .3);
  celPoly(g, [-.7, -1.7, .9, -1.7, .9, 1.7, -.7, 1.7], .5, shade(wood, .7), .35);
  if (P.draw >= 0) { sLine(g, [px, 0, 5.6, 0], '#e2c08a', .5); celPoly(g, [5.2, -.95, 7.6, 0, 5.2, .95], 0, gl ? mixHex('#dbe5f2', gl, .5) : '#dbe5f2', .3); celPoly(g, [px, -.2, px - 1.6, -1.1, px + .8, -.2], 0, '#e5484d', .2); celPoly(g, [px, .2, px - 1.6, 1.1, px + .8, .2], 0, '#e5484d', .2); if (gl) sGlow(g, 6, 0, 3, gl, .7); }
}
function drawShield(g, col, lv) {
  const k = 1 + lv * .1; g.scale(k, k);
  const sh = s => () => { g.beginPath(); g.moveTo(0, -4.6 * s); g.quadraticCurveTo(2.2 * s, -3.6 * s, 3.5 * s, -3.8 * s); g.quadraticCurveTo(3.9 * s, 1.2 * s, 0, 4.8 * s); g.quadraticCurveTo(-3.5 * s, 1.2 * s, -3 * s, -3.8 * s); g.quadraticCurveTo(-1.6 * s, -3.6 * s, 0, -4.6 * s); g.closePath(); };
  cel(g, sh(1), lv >= 2 ? GOLD : '#c3ccd9', .5); cel(g, sh(.76), col, .32);
  if (lv >= 2) { g.save(); sh(.76)(); g.clip(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-.35, -5, .9, 10); g.fillRect(-4, -1.5, 8, .9); g.restore(); }
  celEll(g, .1, -1, 1.05, 1.05, GOLD, .32); if (lv >= 3) { sEll(g, .1, -1, .5, .5); sFlat(g, '#59d0ff'); } sGloss(g, -1.2, -2.6, .9, .4, -.5, .6);
}
function drawWings(g, col, s) {      // 12단: 등 뒤에 펼쳐진 빛의 날개
  for (const q of [1, -1]) {
    sGlow(g, q * 8 - 1.6, -11, 11, col, .35);
    for (let i = 3; i >= 0; i--) {
      const a = (q > 0 ? .75 : -.95) + q * i * .33 - q * s * .12, n = (q > 0 ? 10.5 : 14.5) - i * 1.7, bx = q * 1.6 - 1.2, by = -6.2 + i * .9;
      g.save(); g.translate(bx, by); g.rotate(a); cel(g, () => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-2.6, -n * .5, 0, -n); g.quadraticCurveTo(2.4, -n * .5, 0, 0); g.closePath(); }, col, .4); sLine(g, [0, -1, 0, -n + 1.4], rgba(GOLD, .8), .3); g.restore();
    }
  }
}

/* ---------- 머리: 가운데가 (0,0), 반지름 6 남짓. 얼굴은 오른쪽으로 살짝 돌아가 있다 ---------- */
const EXPR = {      // b 눈썹 기울기(+ 성남, − 울상) · up 눈썹 높이 · eye 눈 모양 · m 입 모양
  calm: { b: .06, m: 'flat' }, smile: { b: -.12, up: .2, m: 'smile' }, joy: { b: -.12, up: .5, eye: 'arc', m: 'open' }, sad: { b: -.55, m: 'frown' }, scared: { b: -.75, up: .4, eye: 'small', m: 'wave', sweat: 1 },
  wow: { b: -.05, up: .9, eye: 'big', m: 'o' }, brave: { b: .6, m: 'firm' }, blush: { b: -.35, up: .15, m: 'smile', cheek: 1 }, shut: { b: -.1, eye: 'shut', m: 'flat' }, cry: { b: -.55, up: .15, m: 'smile', tear: 1, cheek: 1 },
  pain: { b: .5, eye: 'squint', m: 'grit' }, tired: { b: -.5, eye: 'half', m: 'frown', sweat: 1 },
};
function drawFace(g, o, P) {
  const skin = o.skin || '#f8d3ac', E = EXPR[P.ex || o.expr] || { b: o.fierce ? .7 : .08, m: o.fierce ? 'firm' : 'flat' }, dk = '#2a1c33', ec = o.eye || '#4a3a5a', mk = mixHex(shade(skin, .45), '#7a2f3a', .4), eye = P.blink ? 'shut' : E.eye;
  const bc = o.hair && !o.fierce ? shade(o.hair, .55) : dk;
  cel(g, () => { g.beginPath(); g.moveTo(-5.4, -2.4); g.bezierCurveTo(-5.4, -7.4, 5.9, -7.6, 6, -2); g.bezierCurveTo(6.1, 1.6, 4.8, 3.8, 2.1, 5.5); g.quadraticCurveTo(.9, 6, -.6, 5.2); g.bezierCurveTo(-3.4, 4.4, -5.3, 2, -5.4, -2.4); g.closePath(); }, skin, .5, .9, -.3);
  g.save(); g.globalAlpha = E.cheek ? .55 : .24; g.fillStyle = '#ff6a78'; sEll(g, -2.5, 2.7, 1.4, .8); g.fill(); sEll(g, 4.3, 2.7, 1.05, .75); g.fill(); g.restore();
  if (E.cheek) for (const x of [-3, -2.3, 4, 4.6]) sLine(g, [x + .2, 2.3, x - .2, 3.1], rgba('#e5486a', .7), .22);
  for (const [cx, w] of [[-1.35, 1.28], [3.55, 1.05]]) {
    const q = cx < 0 ? -1 : 1, cy = .75, h = eye === 'big' ? 2.1 : 1.8, W2 = eye === 'big' ? w * 1.08 : w;
    if (eye === 'arc' || eye === 'shut') { g.beginPath(); if (eye === 'arc') g.arc(cx, cy + .9, W2 * 1.05, 3.5, 5.93); else g.arc(cx, cy - .1, W2 * 1.05, .35, 2.79); g.strokeStyle = dk; g.lineWidth = .6; g.stroke(); if (o.lash) sLine(g, [cx + q * W2 * .95, cy + .4, cx + q * (W2 + .6), cy + .1], dk, .4); }
    else if (eye === 'squint') { sLine(g, [cx - q * -W2, cy - 1, cx - q * W2 * .7, cy + .15, cx - q * -W2, cy + 1.2], dk, .58); }
    else {
      const top = eye === 'half' ? cy - .2 : cy - h;
      g.save(); sEll(g, cx, cy, W2, h); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(cx - 3, cy - 3, 6, 6);
      const s = eye === 'small', gr = g.createLinearGradient(0, cy - h, 0, cy + h); gr.addColorStop(0, shade(ec, .32)); gr.addColorStop(.45, shade(ec, .8)); gr.addColorStop(1, shade(ec, 1.55));
      sEll(g, cx + .14, cy + .08, s ? W2 * .42 : W2 * .86, s ? h * .42 : h * .95); g.fillStyle = s ? dk : gr; g.fill();
      if (!s) { sEll(g, cx + .16, cy - .1, W2 * .36, h * .42); g.fillStyle = shade(ec, .22); g.fill(); g.fillStyle = 'rgba(30,14,50,.28)'; g.fillRect(cx - 3, cy - h - .2, 6, .95); }
      if (eye === 'half') { g.fillStyle = skin; g.fillRect(cx - 3, cy - 3, 6, 2.8); }
      g.restore();
      if (!s) { sEll(g, cx - .32, cy - .62 + (eye === 'half' ? .7 : 0), .4, .52); g.fillStyle = '#ffffff'; g.fill(); sEll(g, cx + .48, cy + .85, .22, .26); g.fill(); }
      g.beginPath(); g.moveTo(cx - W2 - .15, top + .95); g.quadraticCurveTo(cx - W2 * .5, top - .3, cx + .1, top - .12); g.quadraticCurveTo(cx + W2 * .8, top - .1, cx + W2 + .15, top + 1); g.strokeStyle = dk; g.lineWidth = .62; g.stroke();
      if (o.lash) { sLine(g, [cx + q * W2 * .95, top + .8, cx + q * (W2 + .8), top + .1], dk, .42); sLine(g, [cx + q * W2 * 1, top + 1.3, cx + q * (W2 + .75), top + .95], dk, .32); }
      g.beginPath(); g.arc(cx, cy, h * .96, 1.15, 2); g.strokeStyle = rgba(dk, .5); g.lineWidth = .22; g.stroke();
    }
    const by = cy - 2.75 - (E.up || 0), s = q * E.b; g.beginPath(); g.moveTo(cx - W2 * .95, by + (q < 0 ? -E.b : E.b) * .9 + .2); g.quadraticCurveTo(cx, by - .35, cx + W2 * .95, by + (q < 0 ? E.b : -E.b) * .9 + .2); g.strokeStyle = bc; g.lineWidth = .52; g.stroke();
    if (E.tear) { cel(g, () => { g.beginPath(); g.moveTo(cx + .2, cy + 1.5); g.quadraticCurveTo(cx + 1.1, cy + 3.2, cx + .2, cy + 3.3); g.quadraticCurveTo(cx - .7, cy + 3.2, cx + .2, cy + 1.5); }, '#9fdcff', .2); }
  }
  g.beginPath(); const mx = 1.45, my = 3.75;
  if (E.m === 'smile') { g.moveTo(mx - 1.1, my - .3); g.quadraticCurveTo(mx, my + .85, mx + 1, my - .35); }
  else if (E.m === 'frown') { g.moveTo(mx - .9, my + .3); g.quadraticCurveTo(mx, my - .7, mx + .9, my + .3); }
  else if (E.m === 'wave') { g.moveTo(mx - 1.3, my + .1); g.lineTo(mx - .6, my - .4); g.lineTo(mx, my + .2); g.lineTo(mx + .6, my - .4); g.lineTo(mx + 1.2, my + .1); }
  else if (E.m === 'open') { g.moveTo(mx - 1.2, my - .6); g.quadraticCurveTo(mx, my - .3, mx + 1.1, my - .6); g.quadraticCurveTo(mx + .7, my + 1.5, mx, my + 1.4); g.quadraticCurveTo(mx - .9, my + 1.4, mx - 1.2, my - .6); g.fillStyle = '#a8323f'; g.fill(); }
  else if (E.m === 'o') { g.ellipse(mx, my + .1, .6, .9, 0, 0, 6.2832); g.fillStyle = '#a8323f'; g.fill(); }
  else if (E.m === 'grit') { g.rect(mx - 1.1, my - .5, 2.1, 1); g.fillStyle = '#ffffff'; g.fill(); g.moveTo(mx - 1.1, my); g.lineTo(mx + 1, my); }
  else { const n = E.m === 'firm' ? .9 : .6; g.moveTo(mx - n, my); g.lineTo(mx + n, my - (E.m === 'firm' ? .15 : 0)); }
  g.strokeStyle = mk; g.lineWidth = .4; g.stroke();
  if (E.sweat) cel(g, () => { g.beginPath(); g.moveTo(-4.2, -3.6); g.quadraticCurveTo(-3, -1.2, -4.2, -1); g.quadraticCurveTo(-5.5, -1.2, -4.2, -3.6); g.closePath(); }, '#a8e0ff', .25);
  if (o.beard) cel(g, () => lockPath(g, [-4.6, 1.4, -4.4, 5.4, -2.6, 7.4, -1.4, 6.8, 0, 9.4, 1.4, 7, 2.8, 8, 3.6, 5.6, 5.2, 4.2, 4.8, 2, 2.8, 3.1, 1.4, 2.7, -.4, 3.2, -2.6, 2.4], .12), o.beard, .45);
}
function drawSkull(g, o) {
  cel(g, () => { g.beginPath(); g.moveTo(-5.4, -2); g.bezierCurveTo(-5.6, -7.6, 6, -7.8, 6, -1.6); g.quadraticCurveTo(6, 1.8, 4.2, 2.6); g.lineTo(4, 5.2); g.lineTo(-.6, 5.6); g.lineTo(-1, 3.2); g.quadraticCurveTo(-5.2, 2.4, -5.4, -2); g.closePath(); }, o.skin, .5);
  for (const [x, w] of [[-.9, 1.7], [3.6, 1.35]]) { sEll(g, x, .1, w, 1.95); sFlat(g, '#241a30'); sGlow(g, x + .2, .3, 1.8, o.dark || '#ff5a5a', .8); sEll(g, x + .2, .3, .5, .55); sFlat(g, '#ffe0c0'); }
  sPoly(g, [1.8, 1.8, 2.4, 3, 1.3, 3], 0); sFlat(g, '#241a30'); for (let x = -.2; x < 4; x += 1) sLine(g, [x, 3.7, x, 5.2], rgba('#6a6278', .8), .32); sLine(g, [-.8, 4.4, 4, 4.3], rgba('#6a6278', .8), .28); sLine(g, [-2.4, -5.4, -1.4, -3.6, -2.2, -2.6], rgba('#6a6278', .7), .3);
}
const HAIR = {      // front: 정수리와 앞머리 · back: 몸 뒤로 흐르는 머리 · 숱의 결은 clip 안에 얹는다
  spiky: { front: [-5.3, 1.8, -7.3, .2, -6.3, -1.2, -8.8, -2.9, -6.7, -4, -8, -7.1, -4.9, -6.8, -4.6, -10, -1.5, -8.2, .8, -10.8, 2.4, -8, 5.7, -9.3, 5.5, -6.6, 8.2, -5.9, 6.6, -3.7, 7.5, -1.2, 5.9, -1.6, 5.4, .5, 4.3, -2.2, 2.9, .5, 1.7, -2.5, -.3, .9, -1.4, -2.3, -3.6, 1.4, -4.1, -1.2], b: .1 },
  short: { front: [-5.2, 1.6, -6.7, -.6, -6.6, -4.6, -4.6, -7.6, -.8, -8.7, 3.4, -8.2, 6.3, -5.6, 6.8, -2, 5.9, -.4, 5, -2.2, 3.4, -.3, 2, -2.4, 0, .2, -1.4, -2.2, -3.4, .8, -4.2, -1.4], b: .12 },
  long: { front: [-4.9, 3.6, -6.6, 1, -6.9, -4, -4.8, -7.7, -.6, -8.9, 3.8, -8.1, 6.6, -5.2, 7, -.4, 6.6, 4.4, 5.6, 2, 5.6, -1.4, 4.2, .4, 3, -2.4, 1.2, .6, -.2, -2.3, -2, 1.2, -3.1, -1.4, -4.1, 1], b: .12, back: s => [-5.6, -4, -8.2, 1, -8.4 - s * 1.4, 7, -9.2 - s * 2.6, 11.6, -6.8 - s * 2, 10.6, -5.6 - s * 1.8, 13, -3.6 - s, 11, -1.2, 12, 1.4, 9.4, 4.2, 5, 5.4, -1] },
  pony: { front: [-5.1, 1.8, -6.6, -.6, -6.5, -4.8, -4.4, -7.7, -.6, -8.7, 3.6, -8, 6.4, -5.2, 6.8, -1.4, 5.8, .8, 5.2, -1.8, 3.4, .1, 1.8, -2.5, -.4, .7, -1.8, -2.1, -3.4, 1.2, -4.2, -1.2], b: .12, back: s => [-3.4, -6.4, -7.6, -8.4, -10.4 - s, -4.6, -10.8 - s * 2, 1.6, -9.2 - s * 2.6, 7.4, -7.8 - s * 2, 4.8, -7.2 - s, .4, -5.4, -3] },
};
HAIR.knot = { front: HAIR.short.front, b: .12, bun: 1 };
function drawHair(g, o, P, back) {
  const H = HAIR[o.hairStyle] || HAIR.short, c = o.hair, s = P.sway;
  if (back) { if (H.back) { const p = H.back(s); cel(g, () => lockPath(g, p, .1), shade(c, .9), .5); g.save(); lockPath(g, p, .1); g.clip(); for (let i = 0; i < 4; i++) sLine(g, [-5 + i * 2.4, -4, -7 + i * 2.2 - s, 5, -6 + i * 2 - s * 2, 12], rgba(shade(c, .5), .5), .35); g.restore(); } if (H.bun) { celEll(g, -2.4, -9.4, 2.5, 2.2, c, .5); } return; }
  cel(g, () => lockPath(g, H.front, H.b), c, .52, .7, -.75);
  g.save(); lockPath(g, H.front, H.b); g.clip();
  g.strokeStyle = rgba(shade(c, .5), .55); g.lineWidth = .32; for (const [x0, x1, y1] of [[-2.6, -4.6, -.6], [-1, -1.6, -1], [.6, 1.6, -1.6], [2, 4.2, -1.4], [3.4, 6, -2.6]]) { g.beginPath(); g.moveTo(x0 * .5 + .4, -7.8); g.quadraticCurveTo(x0 * 1.3, -5, x1, y1); g.stroke(); }
  g.beginPath(); g.moveTo(-4.8, -4.6); g.quadraticCurveTo(-3.2, -6.9, .6, -7); g.quadraticCurveTo(4.4, -6.8, 5.6, -4.8); g.lineTo(4.6, -4.6); g.lineTo(3.9, -5.5); g.lineTo(2.8, -4.7); g.lineTo(1.8, -5.8); g.lineTo(.4, -4.9); g.lineTo(-.8, -5.8); g.lineTo(-2, -4.6); g.lineTo(-3, -5.3); g.closePath(); g.fillStyle = rgba(shade(c, 1.62), .62); g.fill();      // 윤기
  g.restore();
}
function drawGear(g, o, P, has, A) {      // 머리에 쓰는 것
  const metal = o.metal || '#b4c0d0', s = P.sway;
  const plume = (x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); cel(g, () => { g.beginPath(); g.moveTo(1, .6); g.bezierCurveTo(.8, -4.4, -3.6, -5.8, -7.4 - s, -3.6 + s * .6); g.bezierCurveTo(-5.4, -3.4, -5.8, -1.6, -8 - s * 1.4, .8 + s); g.bezierCurveTo(-4.8, .4, -3.4, -.4, -1.6, 1); g.closePath(); }, o.plume || '#e5484d', .45); sLine(g, [.2, -.2, -2.6, -3, -5.8 - s, -2.6], rgba('#ffffff', .4), .35); g.restore(); };
  if (has('halo')) { sGlow(g, -.4, -11.4, 7, '#fff2a8', .5); g.beginPath(); g.ellipse(-.4, -11.4, 5, 1.5, -.08, 0, 6.2832); g.strokeStyle = ink(GOLD); g.lineWidth = 1.5; g.stroke(); g.strokeStyle = '#fff2a8'; g.lineWidth = .85; g.stroke(); }
  if (has('helm')) {
    cel(g, () => { g.beginPath(); g.moveTo(6.7, -1.9); g.bezierCurveTo(7, -7.2, 3.4, -9.4, -.2, -9.3); g.bezierCurveTo(-4.8, -9.2, -7.4, -6.4, -7.2, -1.4); g.lineTo(-6.8, 3.4); g.quadraticCurveTo(-5.4, 5.6, -3.4, 5); g.lineTo(-3.1, 1.6); g.quadraticCurveTo(-3.4, -1.3, -2.4, -2.3); g.quadraticCurveTo(2.4, -3.4, 6.7, -1.9); g.closePath(); }, metal, .52);
    cel(g, () => { g.beginPath(); g.moveTo(7.2, -2.1); g.quadraticCurveTo(2, -4.2, -4.4, -2.2); g.lineTo(-4.2, -4.3); g.quadraticCurveTo(2.4, -6.2, 7, -4); g.closePath(); }, A >= 3 ? GOLD : shade(metal, .88), .42);      // 이마의 챙
    sGloss(g, 2, -7.6, 2.4, .8, .22, .6); for (const y of [.4, 2.4]) { sEll(g, -5.2, y, .42, .42); sFlat(g, A >= 3 ? GOLD : shade(metal, .6), .2); }
    if (has('crest')) { cel(g, () => { g.beginPath(); g.moveTo(-3.6, -1.6); g.quadraticCurveTo(-8, -2.6, -10.2, -6.4); g.quadraticCurveTo(-7.8, -5.8, -7, -5.9); g.quadraticCurveTo(-8, -7, -8.4, -8.6); g.quadraticCurveTo(-4.6, -7, -2.8, -3.4); g.closePath(); }, '#fff6e0', .42); sLine(g, [-4, -2.8, -7.4, -5.2], rgba(GOLD, .9), .35); }
    plume(-.4, -8.8, has('crest') ? 1.3 : .95);
  }
  if (has('full')) {
    cel(g, () => { g.beginPath(); g.moveTo(-6.2, -1.6); g.bezierCurveTo(-6.6, -9.4, 6.9, -9.6, 6.9, -1.6); g.lineTo(6.6, 2.4); g.quadraticCurveTo(5, 5.6, 2.2, 6.4); g.lineTo(-2.6, 5.6); g.quadraticCurveTo(-6.2, 4.2, -6.2, -1.6); g.closePath(); }, metal, .55);
    sPoly(g, [-2.4, -1.4, 6.6, -1.6, 6.2, .9, 1.9, 1.7, -2.2, 1], .5); sFlat(g, '#130e1c', .35); const dk = o.dark || '#ff5a5a';
    for (const [x, w] of [[-.4, 1.15], [4, .95]]) { sGlow(g, x, -.1, 2.8, dk, .85); sPoly(g, [x - w, -.7, x + w, -.2, x + w * .6, .5, x - w, .3], 0); sFlat(g, mixHex(dk, '#ffffff', .35)); }
    cel(g, () => { g.beginPath(); g.moveTo(2, -9); g.lineTo(2.9, -1.8); g.lineTo(1.4, -1.8); g.lineTo(.4, -9.1); g.closePath(); }, shade(metal, 1.15), .35); for (const x of [.4, 1.9, 3.4]) sLine(g, [x, 2.9, x + .15, 4.7], rgba('#130e1c', .8), .45); sGloss(g, -1.8, -6.6, 1.8, .8, -.4, .45); plume(-.4, -8.6, .95);
  }
  if (has('hood')) {
    const hc = o.hood || o.cloth; cel(g, () => { g.beginPath(); g.moveTo(1.4, -9.6); g.bezierCurveTo(6.8, -9.6, 8.6, -4.6, 7.4, .6); g.quadraticCurveTo(6.6, 4.4, 3.2, 6.9); g.lineTo(-4.4, 6.4); g.bezierCurveTo(-7.8, 3.8, -8.6, -1, -7.6, -4.6); g.quadraticCurveTo(-8.4, -7, -10.4, -7.6); g.quadraticCurveTo(-4.6, -10.6, 1.4, -9.6); g.closePath(); g.moveTo(6, .2); g.bezierCurveTo(6.6, -5.4, 2, -6.8, -.6, -6.2); g.bezierCurveTo(-4.4, -5.2, -4.6, .4, -3.2, 3.2); g.quadraticCurveTo(-1.4, 5.8, 1.6, 5.7); g.quadraticCurveTo(5.4, 4, 6, .2); g.closePath(); }, hc, .5, .6, -.5); sLine(g, [-6.8, -4.4, -5.8, 2.4], rgba(shade(hc, .5), .6), .4);
    g.beginPath(); g.moveTo(6, .2); g.bezierCurveTo(6.6, -5.4, 2, -6.8, -.6, -6.2); g.bezierCurveTo(-4.4, -5.2, -4.6, .4, -3.2, 3.2); g.strokeStyle = o.trim || GOLD; g.lineWidth = .55; g.stroke();
  }
  if (has('band')) { const bc = o.plume || o.trim || '#e5484d'; for (const [dy, k] of [[0, 1], [1.6, .8]]) cel(g, () => { g.beginPath(); g.moveTo(-6.2, -3); g.quadraticCurveTo(-9 - s, -2.6 + dy + s, -10.6 - s * 1.6, dy * 1.6 + s * 1.4); g.quadraticCurveTo(-8.4 - s, dy + .6, -6, -1.7); g.closePath(); }, bc, .35); cel(g, () => { g.beginPath(); g.moveTo(-6.4, -3.6); g.quadraticCurveTo(.4, -5.4, 6.7, -3.4); g.lineTo(6.7, -1.8); g.quadraticCurveTo(.4, -3.7, -6.3, -1.8); g.closePath(); }, bc, .4); }
  if (has('circlet')) { g.beginPath(); g.moveTo(-6.4, -3); g.quadraticCurveTo(1, -5.2, 6.7, -2.8); g.strokeStyle = ink(GOLD); g.lineWidth = 1.5; g.stroke(); g.strokeStyle = GOLD; g.lineWidth = .85; g.stroke(); celPoly(g, [2, -6.6, 3.2, -4.3, 2, -2.6, .8, -4.3], 0, o.gem || '#59d0ff', .35); sGloss(g, 1.7, -4.9, .35, .6, 0, .9); }
  if (has('ribbon')) { for (const q of [-1, 1]) { cel(g, () => { g.beginPath(); g.moveTo(-5.4, -5.6); g.quadraticCurveTo(-5.4 + q * 2.2, -9, -5.4 + q * 3.8, -7.6); g.quadraticCurveTo(-5.4 + q * 4, -4.6, -5.4, -5.6); g.closePath(); }, '#e5486a', .42); } for (const d of [0, 1.6]) cel(g, () => { g.beginPath(); g.moveTo(-5.6, -5.2); g.quadraticCurveTo(-7.4 - s, -3 + d * .4, -8.2 - s * 1.4 + d, .2 + d * .4); g.lineTo(-6.6 - s + d, -.4); g.quadraticCurveTo(-6 - s * .4, -3, -5, -5); g.closePath(); }, '#d63a5c', .35); celEll(g, -5.4, -5.6, 1, .95, '#ff6a86', .38); }
  if (has('feather')) cel(g, () => { g.beginPath(); g.moveTo(-4.4, -3.4); g.bezierCurveTo(-9.6 - s, -6.4, -10.6 - s, -11, -8.6 - s, -14.4); g.bezierCurveTo(-5.6, -12, -3.4, -8, -3, -4); g.closePath(); }, o.plume || '#7ce38b', .45);
  if (has('hat')) {
    const hc = o.hat || '#5a3f8f', k = 1 + (o.tier > 4 ? .1 : 0); g.save(); g.translate(.2, -3.4); g.rotate(-.1); g.scale(k, k);
    celEll(g, 0, .2, 10.4, 2.7, hc, .52); cel(g, () => { g.beginPath(); g.moveTo(-6.4, -.4); g.bezierCurveTo(-5.6, -6, -4.8, -9.6, -8.6 - s, -13.2 + s * .5); g.bezierCurveTo(-3.6, -13.6, 2.2, -11, 6.4, -.6); g.quadraticCurveTo(0, 1.7, -6.4, -.4); g.closePath(); }, hc, .52); sLine(g, [-4.8, -5.6, -3, -6.6], rgba(shade(hc, .5), .7), .4); sLine(g, [-5.2, -9, -3.4, -9.4], rgba(shade(hc, .5), .7), .4);
    cel(g, () => { g.beginPath(); g.moveTo(-6.3, -2.6); g.quadraticCurveTo(.2, -.4, 5.8, -2.6); g.lineTo(6.4, -.7); g.quadraticCurveTo(0, 1.6, -6.4, -.5); g.closePath(); }, o.trim || GOLD, .38); celPoly(g, [2, -3.6, 3.7, -1.2, 2, 1.1, .3, -1.2], 0, has('hatgem') ? o.orb || '#7ad7ff' : GOLD, .35); if (has('hatgem')) sGlow(g, 2, -1.2, 3.4, o.orb || '#7ad7ff', .6); g.restore();
  }
  if (has('mitre')) { cel(g, () => { g.beginPath(); g.moveTo(-5.8, -3.4); g.quadraticCurveTo(-7, -9, -1, -14.8); g.quadraticCurveTo(6.4, -9.4, 6.2, -3.2); g.quadraticCurveTo(0, -5, -5.8, -3.4); g.closePath(); }, o.cloth || '#ffffff', .5); cel(g, () => { g.beginPath(); g.moveTo(-6, -4.6); g.quadraticCurveTo(0, -6.4, 6.4, -4.4); g.lineTo(6.2, -2.6); g.quadraticCurveTo(0, -4.6, -5.8, -2.8); g.closePath(); }, o.trim || GOLD, .38); sLine(g, [.6, -12, 1, -6.4], o.trim || GOLD, .9); sLine(g, [-1.4, -9.6, 3, -9.8], o.trim || GOLD, .9); }
  if (has('horns')) for (const [x, q, k] of [[-3.6, -1, 1], [5, 1, .85]]) cel(g, () => { g.beginPath(); g.moveTo(x - q * 1.4, -5.6); g.quadraticCurveTo(x + q * 4.4 * k, -6.6, x + q * 4.2 * k, -12.4 * k - 1); g.quadraticCurveTo(x + q * 1, -9.6, x - q * 1.6, -7.6); g.closePath(); }, o.horn || '#e9dfc4', .45);
  if (has('crown')) {
    celPoly(g, [-5.6, -4, -6.9, -9, -3.9, -7.2, -2.7, -11, -.2, -7.6, 1.6, -11.8, 3.2, -7.4, 6, -10, 6.2, -7, 7.4, -8.4, 6.6, -3.6, 1, -5], .2, GOLD, .48); cel(g, () => { g.beginPath(); g.moveTo(-5.8, -5.2); g.quadraticCurveTo(.6, -7, 6.9, -4.9); g.lineTo(6.6, -3.2); g.quadraticCurveTo(.8, -5.2, -5.5, -3.5); g.closePath(); }, '#dba53a', .35);
    for (const [x, y, c] of [[-3.2, -4.9, '#e5484d'], [1.4, -5.6, o.gem || '#59d0ff'], [5, -4.8, '#e5484d']]) { celEll(g, x, y, .85, .85, c, .25); sGloss(g, x - .2, y - .25, .25, .2, 0, .9); } sGloss(g, -2.2, -8.2, 1, .4, -.6, .7);
  }
}
function drawHead(g, o, P, has, A) {
  const full = has('full'), skull = has('skull'), covered = has('helm') || has('hood') || full;
  if (has('ears')) { cel(g, () => { g.beginPath(); g.moveTo(-3.6, -1.8); g.quadraticCurveTo(-9, -5.4, -12.4, -4.4); g.quadraticCurveTo(-9.4, .4, -3.8, 1.8); g.closePath(); }, o.skin, .45); cel(g, () => { g.beginPath(); g.moveTo(5.4, -1.6); g.quadraticCurveTo(8.6, -4.6, 10.2, -4); g.quadraticCurveTo(8.8, .2, 5.4, 1); g.closePath(); }, o.skin, .45); }
  if (skull) drawSkull(g, o); else if (!full) drawFace(g, o, P);
  if (!full && !skull && !has('ears') && !covered) celEll(g, -4.5, .9, 1.05, 1.5, o.skin || '#f8d3ac', .4);
  if (o.hair && !full && !skull) { if (has('helm') || has('hood')) { g.save(); g.beginPath(); if (has('hood')) { g.moveTo(6, .2); g.bezierCurveTo(6.6, -5.4, 2, -6.8, -.6, -6.2); g.bezierCurveTo(-4.4, -5.2, -4.6, .4, -3.2, 3.2); g.closePath(); } else g.rect(-2.8, -3.4, 10, 8); g.clip(); drawHair(g, o, P, false); g.restore(); } else drawHair(g, o, P, false); }
  drawGear(g, o, P, has, A);
}

/* ---------- 몸 전체 ---------- */
const jt = (x, y, a, n) => [x + Math.sin(a) * n, y + Math.cos(a) * n];
function ik(sx, sy, tx, ty, n, bend) {      // 두 마디 팔이 (tx,ty) 에 닿게 팔꿈치 자리를 구한다
  const dx = tx - sx, dy = ty - sy, d = Math.min(n * 2 - .01, Math.hypot(dx, dy)) || .01, a = Math.atan2(dy, dx), h = Math.sqrt(Math.max(0, n * n - d * d / 4)) * bend;
  const ex = sx + Math.cos(a) * d / 2 - Math.sin(a) * h, ey = sy + Math.sin(a) * d / 2 + Math.cos(a) * h; return [ex, ey, sx + Math.cos(a) * d, sy + Math.sin(a) * d];
}
function drawRig(g, o, P, seat) {
  const cloth = o.cloth || '#8a8a99', trim = o.trim || shade(cloth, .6), metal = o.metal || '#b4c0d0', skin = o.skin || '#f8d3ac', A = o.arm != null ? o.arm : (o.pauldron ? 2 : 0), pad = o.pad != null ? o.pad : (o.pauldron ? 1 : 0), RL = o.robeLv | 0;
  const plate = A >= 3 ? (A >= 6 ? '#fbf6e6' : metal) : null, hd = (o.head || []).concat(o.face || []), has = k => hd.includes(k), s = P.sway, N = 2.75, hipY = -5.7 + P.bob;
  g.save(); g.translate(P.hx, 0);
  const upper = fn => { g.save(); g.translate(0, hipY); g.rotate(P.lean); fn(); g.restore(); };
  // 등 뒤
  upper(() => {
    if (o.wings) drawWings(g, o.wings, s);
    if (o.cape) {
      const L = o.capeLv || 2, n = L >= 2 ? 5.6 : 2.4, w = 4.2 + L * .9, b = P.lean * 5, p = () => { g.beginPath(); g.moveTo(1.6, -5.9); g.bezierCurveTo(-3.4, -6.4, -5 - s * 1.2, -2.4, -w - 1.2 - s * 3 - b, n - .4 - Math.abs(s) * .9); g.quadraticCurveTo(-w * .5 - s * 2 - b, n + 1 - s * .5, -w * .1 - s - b * .6, n - .2); g.quadraticCurveTo(1.4, n + .7, 3, n - .6); g.quadraticCurveTo(3.4, -1.6, 2.6, -5.6); g.closePath(); };
      cel(g, p, o.cape, .52, 1, -.8); g.save(); p(); g.clip(); for (const k of [.25, .55, .8]) sLine(g, [-1.6 * k, -5, -w * k - s * k, -1, -w * k * 1.2 - s * 2.4 * k - b * k, n + 1], rgba(shade(o.cape, .5), .6), .45); if (L >= 3) { g.beginPath(); g.moveTo(-w - 1.6 - s * 3 - b, n - 1); g.quadraticCurveTo(-w * .5 - s * 2 - b, n + .4 - s * .5, 3, n - .9); g.strokeStyle = o.capeIn || GOLD; g.lineWidth = .8; g.stroke(); } g.restore();
    }
    if (o.tail) cel(g, () => { g.beginPath(); g.moveTo(-1.6, -1.6); g.bezierCurveTo(-6, .4, -8 - s, 4.6, -12 - s, 2 - s); g.bezierCurveTo(-9, 6.6, -3.4, 5.2, -.4, .8); g.closePath(); }, skin, .5);
  });
  if (o.hair && !['helm', 'hood', 'full', 'skull'].some(has)) upper(() => { g.translate(.4, -5.8); g.rotate(P.head - P.lean * .55); g.translate(.5, -5.5); drawHair(g, o, P, true); });
  // 다리
  const boot = o.boots || (A >= 1 ? '#5a3f2e' : '#6a4a34'), legC = plate ? shade(plate, .92) : (o.legs || '#4a4458');
  const leg = (hx0, a, far) => {
    const k = jt(hx0, hipY + .1, a[0], 2.75), f0 = jt(k[0], k[1], a[0] - a[1], 2.35), fy = Math.min(f0[1], -.55 - P.tuck * 1.6), fx = f0[0], c = far ? shade(legC, .82) : legC, b = far ? shade(boot, .82) : boot, pc = plate ? (far ? shade(plate, .8) : plate) : null;
    if (P.tuck) k[1] -= P.tuck;
    celLimb(g, hx0, hipY, k[0], k[1], 1.5, 1.25, c); celLimb(g, k[0], k[1], fx, fy, 1.25, 1.05, pc || b);
    cel(g, () => { g.beginPath(); g.moveTo(fx - 1.2, fy - .5); g.quadraticCurveTo(fx - 1.7, fy + .85, fx - .9, fy + .85); g.lineTo(fx + 2, fy + .85); g.quadraticCurveTo(fx + 2.6, fy - .1, fx + 1, fy - .7); g.closePath(); }, pc || b, .45, .4, -.4);
    if (pc) celEll(g, k[0] + .3, k[1], 1.15, 1.05, A >= 4 ? GOLD : shade(pc, 1.08), .38); else if (A >= 1) sLine(g, [k[0] - 1.1, k[1] + .7, k[0] + 1.3, k[1] + .6], shade(boot, 1.5), .5);
  };
  if (!seat) { leg(1.25, P.lf, true); leg(-1.05, P.ln, false); }
  // 팔 자리 셈 (상체 좌표)
  const Sn = [-1.9, -4.9], Sf = [2.3, -5], En = jt(Sn[0], Sn[1], P.an[0], N), Hn = jt(En[0], En[1], P.an[0] + P.an[1], N), Ef = jt(Sf[0], Sf[1], P.af[0], N), Hf = jt(Ef[0], Ef[1], P.af[0] + P.af[1], N), wk = seat ? 'lance' : o.weapon, bow = wk === 'bow';
  if (bow && P.draw >= 0) { const t = ik(Sn[0], Sn[1], Hf[0] - 1.4 - P.draw * 5, Hf[1], N + .3, -1); En[0] = t[0]; En[1] = t[1]; Hn[0] = t[2]; Hn[1] = t[3]; }
  if (P.two != null && !o.shield) { const t = ik(Sf[0], Sf[1], Hn[0] + Math.sin(P.wa) * P.two, Hn[1] - Math.cos(P.wa) * P.two, N, 1); Ef[0] = t[0]; Ef[1] = t[1]; Hf[0] = t[2]; Hf[1] = t[3]; }
  const sleeve = o.robe ? cloth : plate || cloth, fore = o.robe ? cloth : (A >= 2 ? shade(plate || metal, .96) : (A >= 1 ? '#8a5a3a' : skin)), handC = A >= 3 && !o.robe ? shade(plate || metal, .88) : skin;
  const arm = (S0, E, H0, far) => {
    const f = c => far ? shade(c, .84) : c; celLimb(g, S0[0], S0[1], E[0], E[1], 1.35, 1.15, f(sleeve)); if (o.robe) { const a = Math.atan2(H0[1] - E[1], H0[0] - E[0]), nx = -Math.sin(a), ny = Math.cos(a), hx = H0[0] - Math.cos(a) * .3, hy = H0[1] - Math.sin(a) * .3; celPoly(g, [E[0] + nx * 1.1, E[1] + ny * 1.1, E[0] - nx * 1.1, E[1] - ny * 1.1, hx - nx * 1.5, hy - ny * 1.5, hx + nx * 2.1, hy + ny * 2.1], .5, f(cloth), .45); sLine(g, [hx - nx * 1.4, hy - ny * 1.4, hx + nx * 2, hy + ny * 2], trim, .7); } else celLimb(g, E[0], E[1], H0[0], H0[1], 1.12, .98, f(fore)); celEll(g, H0[0], H0[1], 1.12, 1.08, f(handC), .42);
  };
  const pauld = (x, y, far) => {
    if (!pad) return; const r = 1.9 + pad * .3, pc = far ? shade(plate || metal, .84) : plate || metal; g.save(); g.translate(x, y); g.rotate(far ? .25 : -.2);
    if (pad >= 4) celPoly(g, [-.8, -.8, -2.4, -4.4, 1.6, -1.8], .2, GOLD, .4); if (pad >= 2) celEll(g, .1, 1.1, r * .92, r * .6, shade(pc, .92), .42); celEll(g, 0, 0, r, r * .8, pc, .48); if (pad >= 3) { g.beginPath(); g.ellipse(0, 0, r * .98, r * .78, 0, .3, 2.84); g.strokeStyle = GOLD; g.lineWidth = .55; g.stroke(); } sGloss(g, .3, -.6, .8, .35, .2, .65); g.restore();
  };
  // 상체
  upper(() => {
    arm(Sf, Ef, Hf, true); pauld(Sf[0] + .4, Sf[1] - .1, true);
    if (bow) { g.save(); g.translate(Hf[0], Hf[1]); g.rotate(P.wa); drawBow(g, o, P); g.restore(); celEll(g, Hf[0], Hf[1], 1.05, 1.05, handC, .4); }
  });
  if (o.robe) {      // 긴 옷자락: 허리에서 발등까지
    const b = seat ? 4 : 5.2 - P.bob, st = (P.ln[0] - P.lf[0]) * 1.1, wv = s * 1.1; g.save(); g.translate(0, hipY);
    const p = () => { g.beginPath(); g.moveTo(-2.8, -1.4); g.bezierCurveTo(-4.2, 1, -5.2 - wv, b - 1.4, -5.8 - wv - Math.max(0, -st), b - .2); g.quadraticCurveTo(-2.8 - wv * .6, b + .7, -.2, b + .1); g.quadraticCurveTo(3 , b + .7, 5.4 + Math.max(0, st) - wv * .3, b - .2); g.bezierCurveTo(4.6, b - 2, 4, 1, 3.1, -1.4); g.closePath(); };
    cel(g, p, cloth, .52, 1, -.6); g.save(); p(); g.clip(); for (const x of [-2.6, .2]) sLine(g, [x * .6, 0, x - wv * .5, b], rgba(shade(cloth, .55), .55), .4);
    sPoly(g, [1.4, -2, 2.9, -2, 3.7 - wv * .2, b + 1, 1.6 - wv * .2, b + 1], .2); sFlat(g, trim, .3); g.beginPath(); g.moveTo(-7 - wv, b - 1); g.quadraticCurveTo(0, b - .1, 7, b - 1); g.strokeStyle = trim; g.lineWidth = RL >= 2 ? 1.3 : .8; g.stroke(); if (RL >= 3) { g.beginPath(); g.moveTo(-7 - wv, b - 2.6); g.quadraticCurveTo(0, b - 1.7, 7, b - 2.6); g.lineWidth = .4; g.stroke(); } g.restore();
    if (RL >= 4) for (const x of [-3.4, -.4]) celPoly(g, [x - wv * .6, b - 4, x + .8 - wv * .6, b - 3, x - wv * .6, b - 2, x - .8 - wv * .6, b - 3], 0, RL >= 5 ? '#ffffff' : GOLD, .25); g.restore();
  }
  upper(() => {
    const torso = () => { g.beginPath(); g.moveTo(-3, -5.9); g.quadraticCurveTo(.4, -6.7, 3, -5.9); g.quadraticCurveTo(4.3, -3.4, 3.2, -.5); g.lineTo(3.1, .5); g.lineTo(-2.7, .5); g.lineTo(-2.8, -.5); g.quadraticCurveTo(-3.7, -3.2, -3, -5.9); g.closePath(); };
    cel(g, torso, o.robe ? cloth : plate || cloth, .52, .9, -.4);
    g.save(); torso(); g.clip();
    if (o.uniform) { sPoly(g, [-.6, -6.6, 3.6, -6.6, 1.9, -1.8], 0); sFlat(g, '#fbfaf6', .3); sPoly(g, [1, -6.2, 2.3, -6.2, 2.5, -2.4, 1.8, -1.2, 1.1, -2.4], 0); sFlat(g, '#c7343f', .28); sLine(g, [1.8, -1.6, 1.9, .5], ink(cloth), .35); for (const y of [-.9, -.1]) { sEll(g, .9, y, .28, .28); sFlat(g, GOLD); } }
    else if (plate && !o.robe) { sLine(g, [1.4, -6.4, 1.8, -3.4, 1.4, .5], rgba(shade(plate, .5), .8), .4); sLine(g, [-3.6, -2.8, 1.8, -1.9, 4, -2.9], rgba(shade(plate, .5), .7), .38); sGloss(g, 2.7, -4.5, .5, 1.1, .2, .75); if (A >= 4) { sLine(g, [-3.4, -5.4, 1.6, -3.5, 4, -5.2], GOLD, .7); } if (A >= 5) { sLine(g, [-3.2, -1.2, 1.7, -.4, 3.6, -1.2], GOLD, .5); } }
    else if (A === 2 && !o.robe) { celPoly(g, [-3.6, -6.4, 4, -6.4, 3.8, -2.6, 1.6, -1.3, -3.2, -2.4], .6, metal, .42); sGloss(g, 2.6, -4.7, .5, 1, .2, .75); sLine(g, [1.4, -6.2, 1.6, -1.6], rgba(shade(metal, .5), .7), .35); }
    else { sLine(g, [-1, -6.4, 1.6, -4.2, 3.2, -6.2], trim, .8); if (A === 1) { sLine(g, [-3.4, -5.4, 3.4, -.4], ink('#8a5a34'), 1.7); sLine(g, [-3.4, -5.4, 3.4, -.4], '#a8703f', 1.05); celPoly(g, [-3.6, -4.4, -1.2, -5.8, .2, -.2, -3, -.2], .4, '#8a5a3a', .35); } else sLine(g, [1.6, -4.2, 1.7, .5], rgba(shade(cloth, .55), .6), .35); if (o.robe && RL >= 2) { sPoly(g, [-4, -6.8, 4.4, -6.8, 4.2, -3.6, 1.6, -2.2, -3.6, -3.4], .8); sTone(g, shade(cloth, .9), -6.8, -2.2, .4); sLine(g, [-3.8, -3.5, 1.6, -2.4, 4.3, -3.7], trim, .6); } }
    g.restore();
    if (A >= 4 || (o.robe && RL >= 1)) { celEll(g, 1.6, o.robe ? -3.2 : -3.3, 1.05, 1.05, o.gem || '#59d0ff', .35); g.beginPath(); g.arc(1.6, o.robe ? -3.2 : -3.3, 1.15, 0, 6.2832); g.strokeStyle = GOLD; g.lineWidth = .4; g.stroke(); sGloss(g, 1.3, -3.6, .3, .25, 0, .95); }
    if (!o.robe) {      // 허리 아래 치마 갑옷 또는 옷자락
      const sk = plate || cloth, sw = s * .7, n = plate ? 2.5 : 1.9; celPoly(g, [-3, -.2, .1, -.2, -.3 - sw * .4, n, -3.9 - sw, n - .3], .4, shade(sk, .97), .45); celPoly(g, [.3, -.2, 3.3, -.2, 4.1 - sw * .2, n - .3, .6 - sw * .3, n], .4, sk, .45); if (A >= 4) { sLine(g, [-3.7 - sw, n - .7, -.3 - sw * .4, n - .4], GOLD, .45); sLine(g, [.7, n - .4, 3.9, n - .7], GOLD, .45); }
      if (A >= 5) { celPoly(g, [.2, -.2, 2.8, -.2, 2.9 - sw, 3.4, 1.6 - sw, 4.4, .3 - sw, 3.4], .2, A >= 6 ? '#2c4fa8' : o.cape || trim, .42); celPoly(g, [1.5 - sw * .6, .8, 2.1 - sw * .6, 1.7, 1.5 - sw * .6, 2.6, .9 - sw * .6, 1.7], 0, GOLD, .25); }
    }
    celPoly(g, [-3, -.75, 3.35, -.75, 3.4, .55, -3, .55], .3, A >= 4 || RL >= 3 ? GOLD : (A >= 1 || o.robe ? '#8a5a34' : trim), .4); celPoly(g, [.9, -.85, 2.5, -.85, 2.5, .65, .9, .65], .3, GOLD, .35); if (!o.robe && A < 3 && !o.uniform) celPoly(g, [-2.7, 0, -.9, 0, -.8, 1.7, -2.8, 1.7], .5, '#8a5a34', .38);
    if (o.shield && !seat) { g.save(); g.translate(Hf[0] + 1.1, Hf[1] + .3); g.rotate(P.af[0] * .25 - .15); drawShield(g, o.shield, o.sl | 0); g.restore(); }
    // 머리
    if (o.fur) for (const [x, y, r] of [[-3.2, -5.5, 1.5], [3.6, -5.4, 1.35], [-1.7, -5.1, 1.5], [2.2, -5, 1.4], [.3, -4.9, 1.5]]) celEll(g, x, y, r, r * .85, '#f6efdd', .36);
    g.save(); g.translate(.4, -5.8); g.rotate(P.head - P.lean * .55); g.translate(.5, -5.5); drawHead(g, o, P, has, A); g.restore();
    // 휘두른 자국
    if (P.smear > .05) { const n = (WLEN[wk] || 8) * (wk === 'gsword' ? 1.05 : 1), x = Hn[0], y = Hn[1], c = o.wglow || '#ffffff'; g.save(); g.globalAlpha = P.smear * .8; if (wk === 'spear' || wk === 'lance') { for (const d of [-1.6, 0, 1.6]) { const l = n * (d ? .7 : 1.05); sLine(g, [x + 2, y + d, x + l, y + d * .4], c, d ? .5 : 1.4); } } else if (wk && wk !== 'staff') { g.translate(x - 1.5, y - 1); const e = P.wa - 1.5708; g.beginPath(); g.arc(0, 0, n * 1.08, e - 2.5, e + .06); g.arc(-n * .12, n * .06, n * .7, e, e - 2.3, true); g.closePath(); const gr = g.createLinearGradient(-n * .8, -n * .6, n * .8, n * .3); gr.addColorStop(0, rgba(c, 0)); gr.addColorStop(.55, rgba(c, .55)); gr.addColorStop(1, rgba(c, .95)); g.fillStyle = gr; g.fill(); } g.restore(); }
    if (wk && !bow) { g.save(); g.translate(Hn[0], Hn[1]); g.rotate(P.wa); drawWeapon(g, wk, o, P); g.restore(); if (P.two != null && !o.shield) celEll(g, Hf[0], Hf[1], 1.05, 1.05, handC, .4); }
    arm(Sn, En, Hn, false); pauld(Sn[0] - .2, Sn[1] - .3, false);
    if (P.glow > .4 && !wk) sGlow(g, Hn[0], Hn[1], 5 * P.glow, '#fff2a8', .6);
  });
  g.restore();
}

/* ---------- 기수: 오른쪽을 보는 말 위에 사람을 앉힌다 ---------- */
function drawRider(g, o, st, i) {
  const n = RIG_N[st], f = i / n * 6.2832, coat = o.coat || '#b88a5a', mane = o.mane || '#5a3d24', saddle = o.saddle || '#8a2a3a', metal = o.metal || '#b4c0d0', run = st === 'walk', a = st === 'atk' ? i / (n - 1) : 0;
  const rear = st === 'atk' ? (a < .5 ? -.16 * a * 2 : (a < .62 ? .1 : .1 * (1 - a) * 2.6)) : (st === 'win' ? -.2 * Math.max(0, Math.sin(f)) : (st === 'hurt' ? .1 : (st === 'cast' ? -.1 : 0))), hy = run ? -.6 * Math.abs(Math.sin(f)) : (st === 'idle' ? .12 * Math.sin(f) : 0), P = poseOf(o, st, i); P.hx = 0; P.bob = 0;
  const lg = (x, y, ph, far) => { const s = run ? Math.sin(f + ph) : 0, c = run ? Math.max(0, Math.cos(f + ph)) : 0, up = rear < -.05 && x > 0 ? -rear * 5 : 0, k = jt(x, y, s * .7 + up * .8, 3.1), q = jt(k[0], k[1], s * .7 - c * 1.3 - up * .9 + (x < 0 ? .08 : -.04), 3), col = far ? shade(coat, .74) : coat; celLimb(g, x, y, k[0], k[1], 1.6, 1.1, col); celLimb(g, k[0], k[1], q[0], q[1], .98, .82, col); celPoly(g, [q[0] - 1, q[1] - .3, q[0] + .9, q[1] - .3, q[0] + 1.5, q[1] + 1, q[0] - 1.1, q[1] + 1], .3, far ? '#2a2230' : '#3a3042', .38); };
  g.save(); g.translate(0, hy); g.translate(-5, -1); g.rotate(rear); g.translate(5, 1);
  if (o.wings) { g.save(); g.translate(-1.4, -13.6); drawWings(g, o.wings, P.sway); g.restore(); }
  lg(-5.2, -7, 2.2, true); lg(4.6, -7, 3.6, true);
  const s = P.sway; cel(g, () => { g.beginPath(); g.moveTo(-7.6, -10.4); g.bezierCurveTo(-13 - s, -12, -14.6 - s * 2, -6, -13.4 - s * 2.4, -1.8); g.bezierCurveTo(-11.4 - s, -4.4, -9.4, -4.6, -7.4, -7.2); g.closePath(); }, mane, .5);
  cel(g, () => { g.beginPath(); g.moveTo(-8.6, -8.4); g.bezierCurveTo(-9, -12.4, -4.6, -12.8, -.6, -12); g.bezierCurveTo(3, -12.4, 6.4, -12.8, 7.8, -9.6); g.bezierCurveTo(8.4, -5.8, 5.6, -4.6, 1, -4.6); g.bezierCurveTo(-3.6, -4.4, -8.2, -4.4, -8.6, -8.4); g.closePath(); }, coat, .55, .9, -1);
  if (o.capar) { const p = () => { g.beginPath(); g.moveTo(-8.4, -10.4); g.quadraticCurveTo(-1, -13.4, 7.2, -11.2); g.quadraticCurveTo(8.4, -6.6, 7.4 - s * .4, -2.8); g.quadraticCurveTo(4, -3.9, 1.6, -2.6); g.quadraticCurveTo(-3, -3.6, -8.6 - s, -2.4); g.quadraticCurveTo(-9.4, -6.6, -8.4, -10.4); g.closePath(); }; cel(g, p, o.capar, .5, .9, -.8); g.save(); p(); g.clip(); g.beginPath(); g.moveTo(-10, -3.4); g.quadraticCurveTo(-2, -4.6, 1.6, -3.6); g.quadraticCurveTo(5, -4.8, 9, -3.8); g.strokeStyle = GOLD; g.lineWidth = .8; g.stroke(); for (const x of [-6, -1.6, 4]) celPoly(g, [x, -7.6, x + 1, -6.2, x, -4.8, x - 1, -6.2], 0, GOLD, .25); g.restore(); }
  // 목과 머리
  g.save(); g.translate(5.6, -10.4); g.rotate(rear * -.5 + (run ? .06 * Math.sin(f * 2) : .03 * Math.sin(f)));
  cel(g, () => { g.beginPath(); g.moveTo(-2.8, 1.4); g.bezierCurveTo(-1.6, -3.4, 1, -7, 3.4, -9); g.lineTo(6.4, -6.4); g.bezierCurveTo(4.8, -3.4, 3.6, .4, 2.6, 3.2); g.closePath(); }, coat, .52);
  cel(g, () => { g.beginPath(); g.moveTo(2.4, -9.2); g.lineTo(2.9, -12); g.lineTo(4.6, -9.8); g.quadraticCurveTo(7.4, -9.6, 9.6, -5.8); g.quadraticCurveTo(10.4, -3.4, 8.6, -3.2); g.quadraticCurveTo(6.8, -3.4, 5.6, -4.8); g.quadraticCurveTo(2.6, -5.4, 2.4, -9.2); g.closePath(); }, coat, .52);
  cel(g, () => { g.beginPath(); g.moveTo(8.2, -6.6); g.quadraticCurveTo(10.6, -4, 8.6, -3.2); g.quadraticCurveTo(7.2, -3.4, 6.8, -4.6); g.closePath(); }, shade(coat, .8), .35); sEll(g, 9, -4.6, .3, .35); sFlat(g, '#2a1c26');
  sEll(g, 5.8, -7.4, .72, .9); sFlat(g, o.heye || '#241b2e'); sGloss(g, 6, -7.7, .25, .28, 0, .95); sLine(g, [6.9, -8.4, 6.2, -4.4], '#7a3f2a', .55); sLine(g, [6.2, -4.4, 1, -1.6], '#7a3f2a', .4);
  if (o.barding) { celPoly(g, [3.4, -10, 5.4, -9.6, 8.8, -5.8, 7.6, -5, 5, -7.8], .4, metal, .42); celPoly(g, [-1.6, -1.8, 3, -3.4, 3.4, 1.6, .4, 3.4], .8, metal, .45); sLine(g, [-1.2, -1.4, 2.8, -2.8], GOLD, .5); }
  cel(g, () => lockPath(g, [3.4, -11.2, 1.4, -10.6, -.6 - s * .4, -8.4, -2.2 - s, -6, -1.8 - s, -4.4, -3.4 - s, -2, -2.6, -1.4, -3.6, .8, -1.8, -.2, .4, -4, 2, -7, 4.2, -9.2], .1), mane, .45); g.restore();
  lg(-6.2, -7.2, 0, false); lg(5.6, -7.2, 5.2, false);
  celPoly(g, [-4.6, -13, 2.6, -13, 3.4, -8.4, -5.2, -8.4], 1.2, saddle, .5); sLine(g, [-4.8, -9, 3, -9], GOLD, .5);
  g.save(); g.translate(-1, -7.4); g.scale(.94, .94); drawRig(g, o, P, true); g.restore();
  const lc = (o.arm | 0) >= 3 ? metal : (o.legs || '#4a4458'), bc = (o.arm | 0) >= 3 ? shade(metal, .9) : (o.boots || '#5a3f2e'); celLimb(g, -1, -12.4, 1.8, -9.4, 1.6, 1.3, lc); celLimb(g, 1.8, -9.4, 1, -6.4, 1.2, 1, bc); celPoly(g, [-.1, -6.6, 1.8, -7, 3.6, -5.5, 3.4, -4.8, 0, -4.8], .4, bc, .42); sLine(g, [1.2, -10, 1.6, -4.7], rgba('#5a3a26', .8), .35);
  g.restore();
}

/* ---------- 동작 프레임: 처음 쓰일 때 한 장씩 굽는다 ---------- */
const BX = { n: [-17, -36, 19, 4], a: [-26, -42, 31, 9], rn: [-20, -44, 24, 4], ra: [-23, -48, 34, 5] };
function rigSprite(o, k) {
  if (o.art) return artSprite(o.art, o.weapon, o.rider, o.wglow);
  k = k || 1; const cache = {}, R = o.rider, tall = (o.head || []).some(h => h === 'hat' || h === 'mitre' || h === 'halo' || h === 'crown' || h === 'horns');
  const sp = {
    rig: 1, n: RIG_N, mode: R ? 'ride' : 'walk', big: k > 1, h: (R ? 33 : (tall ? 28.5 : 25)) * k, face: R ? [0, -23.4 * k, 7.4 * k] : [1, -17 * k, 7.6 * k], bow: o.weapon === 'bow',
    get(st, i) {
      const key = st + i; if (cache[key]) return cache[key];
      const wide = st === 'atk' || st === 'cast' || st === 'win' || st === 'weak' || st === 'hurt', b = BX[(R ? 'r' : '') + (wide ? 'a' : 'n')];
      return cache[key] = sprS(b[0], b[1], b[2], b[3], g => { if (R) drawRider(g, o, st, i); else drawRig(g, o, poseOf(o, st, i)); }, k);
    },
    drop() { for (const n in cache) delete cache[n]; }
  };
  Object.defineProperty(sp, 'fr', { get: () => [sp.get('idle', 0)] });
  return sp;
}
function rigBig(o, res) {      // 전직 연출·대화 장면용 큰 그림
  if (o.art) return sprS(-27, -o.art.h - 8, 27, 4, g => artDraw(g, o.art, artPose('idle', 0)), 1, res);
  const b = BX[o.rider ? 'rn' : 'n']; return sprS(b[0], b[1], b[2], b[3], g => { if (o.rider) drawRider(g, o, 'idle', 0); else drawRig(g, o, poseOf(o, 'idle', 0)); }, 1, res);
}
