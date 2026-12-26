/* ================= 02b soft kit · 부드러운 일러스트풍: 그림 도구와 사람형 =================
   도트 대신 곡선·그라데이션으로 그린다. 좌표 단위는 도트판과 같은 "아트 px"(타일 = 16)이고,
   발밑 가운데가 (0,0), 위쪽이 -y. 텍스처는 SK 배로 크게 구워 두고 화면에서 부드럽게 줄여 쓴다. */
const SK = 6;
function hexRgb(h) { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mixHex(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return '#' + ((1 << 24) | (Math.round(A[0] + (B[0] - A[0]) * t) << 16) | (Math.round(A[1] + (B[1] - A[1]) * t) << 8) | Math.round(A[2] + (B[2] - A[2]) * t)).toString(16).slice(1); }
function rgba(h, a) { const c = hexRgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
function ink(col) { return mixHex(shade(col, .36), '#241630', .45); }      // 검정 대신 색이 도는 짙은 외곽선
// 논리 영역(x0,y0)~(x1,y1)을 가진 스프라이트를 굽는다. k 는 덩치(보스) 배율.
function sprS(x0, y0, x1, y1, draw, k, res) {
  k = k || 1; const SK = res || 6;      // res: 연출용으로 더 크게 구울 때의 배율
  const c = mkCanvas(Math.ceil((x1 - x0) * k * SK), Math.ceil((y1 - y0) * k * SK)), g = c.getContext('2d');
  g.scale(SK * k, SK * k); g.translate(-x0, -y0); g.lineJoin = 'round'; g.lineCap = 'round';
  draw(g);
  return { c, w: (x1 - x0) * k, h: (y1 - y0) * k, ax: -x0 * k, ay: -y0 * k, soft: 1 };
}
function sEll(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); }
function sPoly(g, p, r) {      // 다각형. r 을 주면 모서리를 둥글린다
  const n = p.length / 2; g.beginPath();
  if (!r) { g.moveTo(p[0], p[1]); for (let i = 1; i < n; i++) g.lineTo(p[i * 2], p[i * 2 + 1]); g.closePath(); return; }
  g.moveTo((p[0] + p[2]) / 2, (p[1] + p[3]) / 2);
  for (let i = 1; i <= n; i++) { const a = i % n, b = (i + 1) % n; g.arcTo(p[a * 2], p[a * 2 + 1], (p[a * 2] + p[b * 2]) / 2, (p[a * 2 + 1] + p[b * 2 + 1]) / 2, r); }
  g.closePath();
}
function sBlob(g, p) {      // 점들을 부드럽게 감싸는 닫힌 곡선
  const n = p.length / 2; g.beginPath(); g.moveTo((p[n * 2 - 2] + p[0]) / 2, (p[n * 2 - 1] + p[1]) / 2);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.quadraticCurveTo(p[i * 2], p[i * 2 + 1], (p[i * 2] + p[j * 2]) / 2, (p[i * 2 + 1] + p[j * 2 + 1]) / 2); }
  g.closePath();
}
function sTone(g, col, y0, y1, lw) {      // 지금 경로를 위는 밝게·아래는 어둡게 칠하고 색 외곽선을 두른다
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, shade(col, 1.17)); gr.addColorStop(.55, col); gr.addColorStop(1, shade(col, .8));
  g.fillStyle = gr; g.fill();
  if (lw !== 0) { g.strokeStyle = ink(col); g.lineWidth = lw || .5; g.stroke(); }
}
function sFlat(g, col, lw) { g.fillStyle = col; g.fill(); if (lw) { g.strokeStyle = ink(col); g.lineWidth = lw; g.stroke(); } }
function sGloss(g, x, y, rx, ry, rot, a) { g.save(); g.globalAlpha = a == null ? .45 : a; g.fillStyle = '#ffffff'; sEll(g, x, y, rx, ry, rot); g.fill(); g.restore(); }
function sGlow(g, x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(col, a == null ? .7 : a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
function sLimb(g, x0, y0, x1, y1, w, col) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = ink(col); g.lineWidth = w + .9; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
function sLine(g, p, col, w) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
function sEyes(g, x, y, dx, r, col, o) {      // 반짝이는 눈 한 쌍
  o = o || {};
  for (const s of [-1, 1]) {
    sEll(g, x + s * dx, y, r, r * (o.round ? 1 : 1.45)); g.fillStyle = col || '#2b2036'; g.fill();
    sEll(g, x + s * dx + r * .3, y - r * .55, r * .42, r * .46); g.fillStyle = '#ffffff'; g.fill();
    if (o.angry) sLine(g, [x + s * (dx + r * 1.6), y - r * 2.5, x + s * (dx - r * 1.1), y - r * 1.5], o.brow || '#2b2036', r * .55);
  }
}

/* ---------- 무기와 방패 (등급 wl·sl 이 오를수록 커지고 금장이 붙는다) ---------- */
function sWeapon(g, kind, o) {
  const steel = '#dfe7f2', wood = o.wood || '#8a5a34', gold = '#f0c75a', hx = 5.7, hy = -5.3, L = o.wl | 0, gl = o.wglow || null, bladeC = gl ? mixHex(steel, gl, .28) : steel;
  const blade = (len, w) => {
    if (gl) sGlow(g, 0, -len * .55, len * .66, gl, .6);
    sPoly(g, [-w, -1.5, -w, -len + w * 1.6, 0, -len, w, -len + w * 1.6, w, -1.5]); sTone(g, bladeC, -len, -1.5, .45);
    sLine(g, [0, -len + w, 0, -2], rgba('#7f8ea6', .7), .3);
    const gw = w + 1.3 + L * .14;
    sPoly(g, [-gw, -1.75, gw, -1.75, gw, -.75, -gw, -.75], .3); sTone(g, gold, -1.75, -.75, .4);
    if (L >= 2) { sEll(g, 0, -1.25, .55, .55); sFlat(g, o.gem || '#e5484d', .2); }
    sPoly(g, [-.55, -.8, .55, -.8, .55, 1.7, -.55, 1.7], .3); sTone(g, '#7a4a2b', -.8, 1.7, .4);
    if (L >= 3) { sEll(g, 0, 2.1, .75, .75); sTone(g, gold, 1.35, 2.85, .3); }
  };
  g.save();
  if (kind === 'sword' || kind === 'dagger' || kind === 'gsword') {
    g.translate(hx + .3, hy); g.rotate(.2); const k = kind === 'dagger' ? .62 : (kind === 'gsword' ? 1.5 : 1 + L * .1); g.scale(k, k); blade(11.8, .95 + L * .07);
  } else if (kind === 'spear') {
    const top = -22.4 - L * .7, sx = hx + .9;
    sLimb(g, sx, 1, sx, top + 4.4, .8, wood);
    if (gl) sGlow(g, sx, top + 2, 5.5, gl, .6);
    sPoly(g, [sx, top - .4 - L * .5, sx + 1.4 + L * .12, top + 3.4, sx, top + 5, sx - 1.4 - L * .12, top + 3.4]); sTone(g, bladeC, top - .4, top + 5, .45);
    if (L >= 2) { g.beginPath(); g.moveTo(sx + .7, top + 4.4); g.quadraticCurveTo(sx + 4.6, top + 4.2, sx + 3.8, top + 8.8); g.quadraticCurveTo(sx + 2.5, top + 6.6, sx + .7, top + 6.9); g.closePath(); sTone(g, bladeC, top + 4.2, top + 8.8, .4); }
    sPoly(g, [sx - .7, top + 5.2, sx + .7, top + 5.2, sx + 1, top + 7.1, sx, top + 6.4, sx - 1, top + 7.1]); sTone(g, L >= 3 ? gold : '#e5484d', top + 5.2, top + 7.1, .35);
  } else if (kind === 'bow') {
    const r = 8 + L * .45, cx = hx - 2.6, cy = hy - 2.8, ax = cx + Math.cos(1.02) * r, ay = Math.sin(1.02) * r;
    if (gl) { g.beginPath(); g.arc(cx, cy, r, -1.02, 1.02); g.strokeStyle = rgba(gl, .55); g.lineWidth = 3.6; g.stroke(); }
    g.beginPath(); g.arc(cx, cy, r, -1.02, 1.02); g.strokeStyle = ink(wood); g.lineWidth = 1.8 + L * .1; g.stroke(); g.strokeStyle = L >= 3 ? mixHex(wood, gold, .55) : wood; g.lineWidth = 1 + L * .1; g.stroke();
    sLine(g, [ax, cy - ay, ax, cy + ay], gl || '#f4ead2', .32);
    if (L >= 2) for (const q of [-1, 1]) { sEll(g, ax, cy + q * ay, .8, .8); sTone(g, gold, cy + q * ay - .8, cy + q * ay + .8, .3); }
    if (L >= 1) { sEll(g, cx + r, cy, .95, 1.5); sTone(g, shade(wood, .7), cy - 1.5, cy + 1.5, .3); }
  } else if (kind === 'staff') {
    const oc = o.orb || '#7ad7ff', top = -20.6 - L * .5, sx = hx + .7;
    sLimb(g, sx, 1, sx, top + 2.6, .9, wood);
    if (L >= 2) for (const y of [-2, top + 5]) { sPoly(g, [sx - .8, y - .5, sx + .8, y - .5, sx + .8, y + .5, sx - .8, y + .5], .2); sFlat(g, gold, .25); }
    sGlow(g, sx, top, 5.6 + L * .6, oc, .6);
    g.beginPath(); if (L >= 3) g.arc(sx, top + .2, 3.7, 2.2, 7.2); else g.arc(sx, top + .5, 2.7, .5, 2.64);
    g.strokeStyle = ink(gold); g.lineWidth = 1.4; g.stroke(); g.strokeStyle = gold; g.lineWidth = .75; g.stroke();
    sEll(g, sx, top - .1, 2.1 + L * .13, 2.1 + L * .13); sTone(g, oc, top - 2.4, top + 2.1, .45); sGloss(g, sx - .6, top - .9, .7, .5, -.5, .8);
    if (L >= 4) for (const [dx, dy] of [[-4.6, -2.2], [4.6, -3], [0, -5.6]]) { sPoly(g, [sx + dx, top + dy - 1.3, sx + dx + .7, top + dy, sx + dx, top + dy + 1.3, sx + dx - .7, top + dy]); sTone(g, shade(oc, 1.3), top + dy - 1.3, top + dy + 1.3, .3); }
  } else if (kind === 'mace') {
    const sx = hx + .7, top = -16 - L * .5;
    sLimb(g, sx, 1, sx, top + 2.7, .9, wood);
    if (gl) sGlow(g, sx, top, 5.6, gl, .55);
    if (L >= 2) for (const q of [-1, 1]) { g.beginPath(); g.moveTo(sx + q * 1.4, top + .9); g.quadraticCurveTo(sx + q * 5.4, top - 1.4, sx + q * 4.5, top - 4.6); g.quadraticCurveTo(sx + q * 2.9, top - 1.9, sx + q * 1.2, top - 1); g.closePath(); sTone(g, '#fff6d8', top - 4.6, top + .9, .35); }
    else for (const a of [-1.2, 0, 1.2]) { sPoly(g, [sx + Math.sin(a) * 1.4, top - Math.cos(a) * 1.4, sx + Math.sin(a) * 3.6, top - Math.cos(a) * 3.6, sx + Math.sin(a + .5) * 1.6, top - Math.cos(a + .5) * 1.6]); sFlat(g, gold, .35); }
    sEll(g, sx, top, 2.3 + L * .1, 2.3 + L * .1); sTone(g, gold, top - 2.4, top + 2.4, .45); sGloss(g, sx - .6, top - .8, .7, .5, -.5, .7);
    if (L >= 3) { sPoly(g, [sx - .45, top - 6.2, sx + .45, top - 6.2, sx + .45, top - 2.2, sx - .45, top - 2.2], .15); sFlat(g, gold, .3); sPoly(g, [sx - 1.5, top - 5.1, sx + 1.5, top - 5.1, sx + 1.5, top - 4.2, sx - 1.5, top - 4.2], .15); sFlat(g, gold, .3); }
  } else if (kind === 'club') {
    sPoly(g, [hx + .1, .6, hx + 1.3, .6, hx + 2.9, -13.6, hx + .9, -15, hx - 1.1, -13.6], .9); sTone(g, wood, -15, .6, .5);
    for (const [x, y] of [[hx + .2, -11.6], [hx + 1.8, -10], [hx + .7, -8]]) { sEll(g, x, y, .5, .5); sFlat(g, shade(wood, 1.5)); }
  }
  g.restore();
}
function sShield(g, col, lv) {
  const k = 1 + (lv | 0) * .1;
  g.save(); g.translate(-6.2, -5.4); g.scale(k, k);
  sPoly(g, [-3.4, -3.8, 3.4, -3.8, 3.4, .6, 0, 4.6, -3.4, .6], 1.3); sTone(g, lv >= 3 ? '#f0c75a' : '#c9d2de', -3.8, 4.6, .5);
  sPoly(g, [-2.5, -3, 2.5, -3, 2.5, .3, 0, 3.5, -2.5, .3], 1); sTone(g, col, -3, 3.5, .35);
  if (lv >= 2) { sLine(g, [0, -2.6, 0, 2.8], rgba('#ffffff', .5), .5); sLine(g, [-2.1, -.9, 2.1, -.9], rgba('#ffffff', .5), .5); }
  sEll(g, 0, -.9, .95, .95); sTone(g, '#f0c75a', -1.85, .05, .3); sGloss(g, -1.3, -2.1, .9, .4, -.5, .5);
  g.restore();
}
function sWings(g, col) {      // 12단: 등 뒤에 펼쳐진 빛의 날개
  for (const q of [-1, 1]) {
    sGlow(g, q * 9, -16, 10, col, .4);
    for (let i = 2; i >= 0; i--) {
      const bx = q * 3.2, by = -13 + i * 1.4, tx = q * (13.4 - i * 2.6), ty = -23.5 + i * 4.6, mx = (bx + tx) / 2, my = (by + ty) / 2, nx = -(ty - by), ny = tx - bx, nl = Math.hypot(nx, ny) || 1, w = 2.1;
      sBlob(g, [bx, by, mx + nx / nl * w, my + ny / nl * w, tx, ty, mx - nx / nl * w, my - ny / nl * w]); sTone(g, col, ty, by, .4);
      sLine(g, [bx, by, tx - q * .8, ty + .5], rgba('#f0c75a', .7), .3);
    }
  }
}

/* ---------- 사람형: 2등신(머리 반, 몸 반). 발밑 가운데가 (0,0), 정수리가 -24 ----------
   o.arm 갑옷 등급(0 천옷·1 가죽·2 흉갑·3 판금·4 금장·5 왕실·6 기사단), o.pad 견갑, o.cape/capeLv 망토, o.fur 털깃,
   o.robe 긴 옷(robeLv), o.head/face 머리 장식, o.weapon/wl, o.shield/sl, o.wglow 무기의 빛, o.wings 빛의 날개 */
const EXPR = {      // 표정: b 눈썹 기울기(+ 성남, − 울상) · up 눈썹 높이 · eye 눈 모양 · m 입 모양
  calm: { b: 0, m: 'flat' }, smile: { b: -.1, up: .2, m: 'smile' }, joy: { b: -.1, up: .4, eye: 'arc', m: 'open' }, sad: { b: -.5, m: 'frown' }, scared: { b: -.7, up: .3, eye: 'small', m: 'wave', sweat: 1 },
  wow: { b: 0, up: .8, eye: 'big', m: 'o' }, brave: { b: .5, m: 'firm' }, blush: { b: -.35, up: .1, m: 'smile', cheek: 1 }, shut: { b: -.1, eye: 'shut', m: 'flat' }, cry: { b: -.55, up: .1, m: 'smile', tear: 1, cheek: 1 },
};
function sFace(g, o, ey, ec, dk, skin, hair) {
  const E = EXPR[o.expr] || EXPR.calm, bc = hair ? shade(hair, .6) : dk, mk = ink(skin);
  if (E.cheek) { g.save(); g.globalAlpha = .5; g.fillStyle = '#ff7a86'; for (const q of [-1, 1]) { sEll(g, q * 4.2, -11.2, 1.35, .75); g.fill(); } g.restore(); }
  for (const q of [-1, 1]) {
    const ex = q * 2.6;
    if (E.eye === 'arc' || E.eye === 'shut') { g.beginPath(); if (E.eye === 'arc') g.arc(ex, ey + .7, 1.15, 3.5, 5.93); else g.arc(ex, ey - .3, 1.15, .4, 2.74); g.strokeStyle = dk; g.lineWidth = .55; g.stroke(); }
    else {
      const k = E.eye === 'big' ? 1.18 : 1, s = E.eye === 'small';
      sEll(g, ex, ey, k * 1.05, k * 1.45); g.fillStyle = s ? '#ffffff' : dk; g.fill(); if (s) { g.strokeStyle = dk; g.lineWidth = .35; g.stroke(); }
      sEll(g, ex, ey + (s ? 0 : .3), s ? .5 : .68 * k, s ? .65 : .92 * k); g.fillStyle = s ? dk : ec; g.fill();
      if (!s) { sEll(g, ex + .28, ey - .55, .34 * k, .38 * k); g.fillStyle = '#ffffff'; g.fill(); }
      sLine(g, [ex - 1.2, ey - 1.25 * k, ex + 1.2, ey - 1.25 * k], dk, .46);
    }
    if (o.lash) sLine(g, [ex + q * .9, ey - .9, ex + q * 1.8, ey - 1.5], dk, .42);
    const by = ey - 2.65 - (E.up || 0); sLine(g, [ex - 1.3, by + q * E.b, ex + 1.3, by - q * E.b], bc, .5);
    if (E.tear) { sEll(g, ex + q * .7, ey + 2, .5, .75); g.fillStyle = '#9fdcff'; g.fill(); g.strokeStyle = '#4f9fd0'; g.lineWidth = .2; g.stroke(); }
  }
  g.beginPath();
  if (E.m === 'smile') { g.moveTo(-1.2, -10.9); g.quadraticCurveTo(0, -9.7, 1.2, -10.9); }
  else if (E.m === 'frown') { g.moveTo(-1, -10.2); g.quadraticCurveTo(0, -11.2, 1, -10.2); }
  else if (E.m === 'wave') { g.moveTo(-1.5, -10.4); g.lineTo(-.75, -10.9); g.lineTo(0, -10.3); g.lineTo(.75, -10.9); g.lineTo(1.5, -10.4); }
  else if (E.m === 'open') { g.moveTo(-1.35, -11.1); g.lineTo(1.35, -11.1); g.quadraticCurveTo(0, -8.4, -1.35, -11.1); g.fillStyle = '#b8404a'; g.fill(); }
  else if (E.m === 'o') { g.ellipse(0, -10.4, .62, .85, 0, 0, 6.2832); g.fillStyle = '#b8404a'; g.fill(); }
  else { const w = E.m === 'firm' ? 1 : .7; g.moveTo(-w, -10.6); g.lineTo(w, -10.6); }
  g.strokeStyle = mk; g.lineWidth = .4; g.stroke();
  if (E.sweat) { g.beginPath(); g.moveTo(5.1, -18.2); g.quadraticCurveTo(6.5, -15.7, 5.1, -15.6); g.quadraticCurveTo(3.7, -15.7, 5.1, -18.2); g.fillStyle = '#9fdcff'; g.fill(); g.strokeStyle = '#4f9fd0'; g.lineWidth = .25; g.stroke(); }
}
function sChibi(g, o, leg, upper) {
  const skin = o.skin || '#f3cba0', cloth = o.cloth || '#8a8a99', trim = o.trim || shade(cloth, .6), metal = o.metal || '#aeb9c9', hair = o.hair || null, gold = '#f0c75a';
  const A = o.arm != null ? o.arm : (o.pauldron ? 2 : 0), P = o.pad != null ? o.pad : (o.pauldron ? 1 : 0), RL = o.robeLv | 0;
  const hd = (o.head || []).concat(o.face || []), has = k => hd.includes(k), full = has('full'), skull = has('skull');
  const plate = A >= 3 ? (A >= 6 ? '#fbf6e6' : metal) : null;
  if (o.wings && !upper) sWings(g, o.wings);
  if (o.cape && !upper) {      // 망토: 1 허리까지, 2~3 발목까지, 4 넓은 예복 망토
    const cl = o.capeLv || 2, cw = cl >= 4 ? 9.4 : (cl >= 2 ? 8.3 : 6.6), cb = cl >= 2 ? .5 : -3.6;
    g.beginPath(); g.moveTo(-4.3, -12.2); g.quadraticCurveTo(-cw - .8, -7, -cw, cb - .6); g.lineTo(-cw * .52, cb + .5); g.lineTo(0, cb - .5); g.lineTo(cw * .52, cb + .5); g.lineTo(cw, cb - .6); g.quadraticCurveTo(cw + .8, -7, 4.3, -12.2); g.closePath();
    sTone(g, o.cape, -12.2, cb);
    for (const q of [-1, 1]) sLine(g, [q * cw * .6, -8.5, q * cw * .7, cb - .8], rgba(shade(o.cape, .55), .8), .45);
    if (cl >= 3) { g.beginPath(); g.moveTo(-cw, cb - .9); g.lineTo(-cw * .52, cb + .2); g.lineTo(0, cb - .8); g.lineTo(cw * .52, cb + .2); g.lineTo(cw, cb - .9); g.strokeStyle = o.capeIn || gold; g.lineWidth = .7; g.stroke(); }
  }
  if (o.tail && !upper) { g.beginPath(); g.moveTo(2.6, -5); g.quadraticCurveTo(10.6, -3.4, 10.2, -9.4); g.quadraticCurveTo(8.4, -5.8, 3, -2.4); g.closePath(); sTone(g, skin, -9.4, -2.4); }
  g.save(); g.translate(0, -3.3); g.scale(.9, 1);      // 뒷머리 (머리 좌표계)
  if (hair && !full && !skull) {
    if (o.hairStyle === 'long') { sBlob(g, [-7.4, -17, -8.4, -9, -7, -2.6, -3.4, -4.6, 3.4, -4.6, 7, -2.6, 8.4, -9, 7.4, -17]); sTone(g, shade(hair, .82), -17, -2.6); }
    else if (o.hairStyle === 'pony') { sBlob(g, [4.6, -19, 10, -17.8, 11.6, -11, 9.6, -4.6, 7.6, -9.6, 6, -15]); sTone(g, shade(hair, .86), -19, -4.6); }
    else if (o.hairStyle === 'knot') { sEll(g, 0, -21.9, 2.3, 2); sTone(g, hair, -23.9, -19.9); }
  }
  g.restore();
  if (!upper && !o.robe) {      // 다리: 허벅지, 무릎 보호대, 장화
    for (const q of [-1, 1]) {
      const up = (leg === 1 && q < 0) || (leg === 2 && q > 0) ? -1.1 : 0, x = q * 1.9 + (up ? q * .3 : 0), lc = plate ? shade(plate, .9) : (o.legs || '#4a4458'), bc = plate ? shade(plate, .8) : (o.boots || '#3d2f2a');
      sPoly(g, [x - 1.35, -5.8, x + 1.35, -5.8, x + 1.2, -2.2 + up, x - 1.2, -2.2 + up], .7); sTone(g, lc, -5.8, -2.2);
      sPoly(g, [x - 1.5, -3.1 + up, x + 1.5, -3.1 + up, x + 1.85 + q * .25, -.15 + up, x - 1.65 + q * .25, -.15 + up], .8); sTone(g, bc, -3.1 + up, -.15 + up);
      if (plate) { sEll(g, x, -3.5 + up * .6, 1.25, .85); sTone(g, plate, -4.35, -2.65, .35); }
      if (A >= 4) sLine(g, [x - 1.25, -2.45 + up, x + 1.25, -2.45 + up], gold, .42);
    }
  }
  if (o.robe && !upper) {      // 긴 옷
    sPoly(g, [-3.9, -12, 3.9, -12, 6, .25, -6, .25], 1.6); sTone(g, cloth, -12, .25);
    if (RL >= 3) { sPoly(g, [-5.75, -3.5, 5.75, -3.5, 5.85, -2.3, -5.85, -2.3], .3); sFlat(g, shade(cloth, .78)); }
    sPoly(g, [-.85, -11.2, .85, -11.2, 1.05, -.3, -1.05, -.3], .2); sFlat(g, trim);
    sPoly(g, [-5.5, -1.9, 5.5, -1.9, 5.8, -.45, -5.8, -.45], .5); sFlat(g, trim);
    if (RL >= 4) for (const x of [-3.5, 3.5]) { sPoly(g, [x, -2, x + .75, -1.2, x, -.4, x - .75, -1.2]); sFlat(g, RL >= 5 ? '#ffffff' : gold); }
    if (RL >= 2) { sPoly(g, [-4.5, -12, 4.5, -12, 5.3, -8.6, 0, -7.2, -5.3, -8.6], 1.2); sTone(g, shade(cloth, RL >= 6 ? .94 : .86), -12, -7.2, .4); sLine(g, [-5, -8.7, 0, -7.4, 5, -8.7], trim, .5); }      // 어깨 덮개
    sPoly(g, [-4.35, -6.9, 4.35, -6.9, 4.55, -5.6, -4.55, -5.6], .3); sFlat(g, RL >= 1 ? gold : trim, .3);
    if (RL >= 1) { sEll(g, 0, -6.25, .8, .7); sFlat(g, o.gem || '#59d0ff', .25); }
    sPoly(g, [-3.9, -12, 3.9, -12, 6, .25, -6, .25], 1.6); g.strokeStyle = ink(cloth); g.lineWidth = .5; g.stroke();
  } else {
    if (!upper) {      // 허리 아래: 판금은 갑옷 치마, 아니면 옷자락
      if (plate) { for (const q of [-1, 1]) { sPoly(g, [q * .5, -6.8, q * 4.6, -6.8, q * 4.2, -3.9, q * 1, -3.5], .5); sTone(g, shade(plate, .95), -6.8, -3.5, .4); if (A >= 4) sLine(g, [q * 1.1, -3.9, q * 4.1, -4.3], gold, .4); } if (A >= 5) { sPoly(g, [-1.5, -6.8, 1.5, -6.8, 1.3, -2.6, 0, -1.7, -1.3, -2.6], .3); sTone(g, o.cape || cloth, -6.8, -1.7, .4); sEll(g, 0, -4.4, .7, .7); sFlat(g, gold, .2); } }
      else { sPoly(g, [-4.2, -7, 4.2, -7, 4.6, -4.1, -4.6, -4.1], .7); sTone(g, cloth, -7, -4.1); }
    }
    sPoly(g, [-4.1, -12.2, 4.1, -12.2, 3.6, -6, -3.6, -6], 1.3); sTone(g, plate || cloth, -12.2, -6);
    if (A === 1) { sLine(g, [-3.3, -11.8, 2.7, -6.5], ink(trim), 1.5); sLine(g, [-3.3, -11.8, 2.7, -6.5], shade(trim, .8), .9); }
    if (A === 2) { sPoly(g, [-3.6, -11.9, 3.6, -11.9, 3.1, -8.3, 0, -7.4, -3.1, -8.3], .8); sTone(g, metal, -11.9, -7.4, .4); sGloss(g, -1.8, -10.6, 1.1, .45, -.5, .45); }
    if (plate) { sLine(g, [0, -11.7, 0, -6.8], rgba(shade(plate, .6), .8), .4); sLine(g, [-3.5, -8.6, 0, -7.7, 3.5, -8.6], rgba(shade(plate, .6), .7), .35); sGloss(g, -1.9, -10.5, 1.2, .5, -.5, .5); }
    if (A >= 4) { sLine(g, [-3.6, -11.6, 0, -9.7, 3.6, -11.6], gold, .55); sEll(g, 0, -9.3, .95, .95); sTone(g, o.gem || '#59d0ff', -10.25, -8.35, .3); }
    if (A >= 5) { sLine(g, [-2.6, -7.6, -1.2, -8.3], gold, .35); sLine(g, [2.6, -7.6, 1.2, -8.3], gold, .35); }
    sPoly(g, [-3.85, -7, 3.85, -7, 3.95, -5.7, -3.95, -5.7], .3); sFlat(g, A >= 4 ? gold : trim, .3);
    sEll(g, 0, -6.35, .8, .65); sFlat(g, A >= 4 ? '#ffffff' : gold, .25);
    if (o.uniform) { sPoly(g, [-1.9, -12, 1.9, -12, 0, -8.2]); sFlat(g, '#fbfaf6', .3); sPoly(g, [-.55, -11.6, .55, -11.6, .75, -8.9, 0, -8, -.75, -8.9]); sFlat(g, '#c7343f', .25); }      // 교복: 흰 셔츠와 넥타이
    else if (!plate && A !== 2) sLine(g, [-1.7, -11.9, 0, -10.2, 1.7, -11.9], trim, .55);
  }
  const armC = plate || cloth, foreC = A >= 2 ? shade(plate || metal, .93) : cloth, handC = A >= 3 ? shade(plate || metal, .86) : skin;
  const arm = q => { sLimb(g, q * 4.2, -11, q * 5.3, -8.3, 2.2, armC); sLimb(g, q * 5.3, -8.3, q * 5.65, -6.1, 2, foreC); sEll(g, q * 5.65, -5.35, 1.15, 1.15); sTone(g, handC, -6.5, -4.2, .4); };
  arm(-1); if (o.shield && !upper) sShield(g, o.shield, o.sl);
  if (o.weapon && !upper) sWeapon(g, o.weapon, o);
  arm(1);
  if (P) for (const q of [-1, 1]) {      // 견갑: 등급이 오르면 겹치고, 금테를 두르고, 뿔 장식이 붙는다
    const r = 2.35 + P * .26, pc = plate || metal;
    if (P >= 4) { sPoly(g, [q * 5.4, -12.9, q * 8.6, -15.2, q * 6.9, -11.6], .3); sTone(g, pc, -15.2, -11.6, .4); }
    sEll(g, q * 4.75, -11.4, r, r * .74, q * .3); sTone(g, pc, -11.4 - r, -11.4 + r * .74);
    if (P >= 2) { sEll(g, q * 5.2, -10.3, r * .86, r * .5, q * .3); sTone(g, shade(pc, .9), -11, -9.6, .35); }
    if (P >= 3) { g.beginPath(); g.ellipse(q * 4.75, -11.4, r, r * .74, q * .3, 3.3, 6.1); g.strokeStyle = gold; g.lineWidth = .5; g.stroke(); }
    sGloss(g, q * 4.2, -12.1, .9, .4, 0, .5);
  }
  if (o.fur) for (let i = -3; i <= 3; i++) { sEll(g, i * 1.75, -11.9 + Math.abs(i) * .22, 1.55, 1.25); sTone(g, '#f3ecda', -13.2, -10.6, .35); }      // 털깃
  // ----- 머리 (머리 좌표계: 가운데 (0,-14.2), 반지름 6.4×5.9) -----
  g.save(); g.translate(0, -3.3); g.scale(.9, 1);
  if (has('halo')) { sGlow(g, 0, -26.2, 7, '#fff2a8', .5); g.beginPath(); g.ellipse(0, -26.2, 5, 1.4, 0, 0, 6.2832); g.strokeStyle = ink(gold); g.lineWidth = 1.5; g.stroke(); g.strokeStyle = '#fff2a8'; g.lineWidth = .8; g.stroke(); }
  if (has('ears')) for (const q of [-1, 1]) { sPoly(g, [q * 5.2, -16, q * 10.6, -17.8, q * 5.8, -12], .5); sTone(g, skin, -17.8, -12); }
  else if (!full) for (const q of [-1, 1]) { sEll(g, q * 6.3, -13.5, .95, 1.35); sTone(g, skin, -14.8, -12.2, .4); }
  sBlob(g, [0, -20.4, 5.6, -19.6, 6.6, -14.6, 5, -9.6, 0, -8, -5, -9.6, -6.6, -14.6, -5.6, -19.6]); sTone(g, skin, -20.4, -8);
  if (skull) {
    for (const q of [-1, 1]) { sEll(g, q * 2.5, -13.9, 1.75, 2.05); sFlat(g, '#2b2036'); sEll(g, q * 2.5, -13.7, .55, .6); sFlat(g, o.dark || '#ff5a5a'); }
    sPoly(g, [0, -11.9, .6, -10.9, -.6, -10.9]); sFlat(g, '#2b2036');
    sLine(g, [-2.6, -9.7, 2.6, -9.7], '#6a6278', .35); for (let x = -1.8; x <= 1.8; x += 1.2) sLine(g, [x, -10.3, x, -9.1], '#6a6278', .3);
  } else if (!full) {      // 얼굴: 눈동자 색이 도는 눈, 눈썹, 작은 입
    const ey = -13.3, ec = o.eye || '#3a2f4a', dk = '#241a30', X = o.expr;
    if (X) sFace(g, o, ey, ec, dk, skin, hair); else for (const q of [-1, 1]) {
      const ex = q * 2.6;
      sEll(g, ex, ey, 1, 1.42); g.fillStyle = dk; g.fill();
      sEll(g, ex, ey + .3, .66, .9); g.fillStyle = ec; g.fill();
      sEll(g, ex + .28, ey - .55, .32, .36); g.fillStyle = '#ffffff'; g.fill();
      if (o.lash) sLine(g, [ex + q * .8, ey - .9, ex + q * 1.7, ey - 1.5], dk, .42);
      sLine(g, [ex - 1.2, ey - 1.2 + (o.fierce ? q * .35 : 0), ex + 1.2, ey - 1.3 - (o.fierce ? q * .35 : 0)], dk, .46);
      sLine(g, [ex - 1.3, ey - 2.5 + q * (o.fierce ? .75 : .18), ex + 1.2, ey - 2.6 - q * (o.fierce ? .75 : .18)], hair && !o.fierce ? shade(hair, .6) : dk, .42);
    }
    if (!o.hero) { g.save(); g.globalAlpha = .22; g.fillStyle = '#ff6a6a'; for (const q of [-1, 1]) { sEll(g, q * 4.3, -11.3, 1.2, .7); g.fill(); } g.restore(); }
    if (!X) sLine(g, [-.7, -10.7, .7, -10.7], ink(skin), .36);
    if (o.beard) { sBlob(g, [-5.2, -11.6, -4, -6.6, 0, -4.6, 4, -6.6, 5.2, -11.6, 2.6, -10, 0, -9.3, -2.6, -10]); sTone(g, o.beard, -11.6, -4.6); }
  }
  if (hair && !full && !skull) {      // 앞머리
    g.beginPath(); g.moveTo(-6.8, -13.3);
    if (o.hairStyle === 'spiky') { for (const [x, y] of [[-8.4, -17.4], [-5.7, -18.4], [-5.6, -22], [-2.4, -20.6], [.4, -23.4], [2.5, -20.6], [5.8, -21.8], [5.7, -18.4], [8.2, -17.2]]) g.lineTo(x, y); g.lineTo(6.8, -13.3); }
    else { g.bezierCurveTo(-7.6, -19.6, -3.7, -21.5, 0, -21.5); g.bezierCurveTo(3.7, -21.5, 7.6, -19.6, 6.8, -13.3); }
    g.lineTo(5.6, -14.6); g.quadraticCurveTo(3.9, -17.9, 2.2, -15.1); g.quadraticCurveTo(.3, -18.2, -1.5, -15.2); g.quadraticCurveTo(-3.6, -17.9, -5.6, -14.6); g.closePath();
    sTone(g, hair, -22, -13.3);
    g.save(); g.globalAlpha = .45; g.beginPath(); g.arc(-.4, -15.4, 4.7, 3.55, 4.6); g.strokeStyle = shade(hair, 1.5); g.lineWidth = .7; g.stroke(); g.restore();
    if (o.hairStyle === 'long') for (const q of [-1, 1]) { sBlob(g, [q * 5.6, -15, q * 7.4, -12.6, q * 6.6, -8.4, q * 5.2, -10.6]); sTone(g, hair, -15, -8.4, .4); }      // 옆머리
  }
  const big = has('crest'), plume = () => { const k = big ? 1.4 : 1; g.save(); g.translate(0, -21.2); g.scale(k, k); sBlob(g, [-1, 0, .2, -4.4, 3.8, -4.6, 6, -1.2, 3.2, -2, 1.5, .3]); sTone(g, o.plume || '#e5484d', -4.6, .3); g.restore(); };
  if (has('helm')) {
    g.beginPath(); g.moveTo(-6.95, -13); g.bezierCurveTo(-7.7, -19.9, -3.7, -22, 0, -22); g.bezierCurveTo(3.7, -22, 7.7, -19.9, 6.95, -13);
    g.lineTo(6, -10.4); g.lineTo(4.4, -10.8); g.lineTo(4.9, -15.5); g.quadraticCurveTo(0, -17.4, -4.9, -15.5); g.lineTo(-4.4, -10.8); g.lineTo(-6, -10.4); g.closePath();
    sTone(g, metal, -22, -10.4);
    sPoly(g, [-.6, -16.7, .6, -16.7, .5, -12.4, -.5, -12.4], .25); sTone(g, metal, -16.7, -12.4, .35);
    if (A >= 3) { g.beginPath(); g.moveTo(-4.9, -15.5); g.quadraticCurveTo(0, -17.4, 4.9, -15.5); g.strokeStyle = gold; g.lineWidth = .5; g.stroke(); }
    sGloss(g, -3.1, -19.2, 2, .8, -.55, .5); plume();
  }
  if (full) {
    sEll(g, 0, -14.3, 6.75, 6.25); sTone(g, metal, -20.6, -8);
    sPoly(g, [-4.9, -15.6, 4.9, -15.6, 4.3, -12.3, -4.3, -12.3], 1); sFlat(g, '#17121f');
    const dk = o.dark || '#ff5a5a'; for (const q of [-1, 1]) { sGlow(g, q * 2.15, -13.9, 2.2, dk, .6); sEll(g, q * 2.15, -13.9, 1, .62); sFlat(g, dk); }
    for (const x of [-1.2, 0, 1.2]) sLine(g, [x, -11.2, x, -9.6], ink(metal), .35);
    sGloss(g, -3.2, -18.6, 2, .8, -.55, .4); plume();
  }
  if (has('hood')) {
    const hc = o.hood || cloth;
    g.beginPath(); g.moveTo(0, -22.6); g.bezierCurveTo(5.4, -22.6, 8.6, -18.4, 8.1, -13.4); g.bezierCurveTo(7.9, -11, 7.2, -9.6, 5.2, -8.4); g.lineTo(-5.2, -8.4);
    g.bezierCurveTo(-7.2, -9.6, -7.9, -11, -8.1, -13.4); g.bezierCurveTo(-8.6, -18.4, -5.4, -22.6, 0, -22.6); g.closePath();
    g.ellipse(0, -13.7, 5.35, 4.95, 0, 0, 6.2832, true);
    const gr = g.createLinearGradient(0, -22.6, 0, -8.4); gr.addColorStop(0, shade(hc, 1.17)); gr.addColorStop(1, shade(hc, .8)); g.fillStyle = gr; g.fill('evenodd');
    g.strokeStyle = ink(hc); g.lineWidth = .5; g.stroke();
  }
  if (has('band')) { g.beginPath(); g.moveTo(-6.5, -16.4); g.quadraticCurveTo(0, -18.6, 6.5, -16.4); const bc = o.plume || trim; g.strokeStyle = ink(bc); g.lineWidth = 2; g.stroke(); g.strokeStyle = bc; g.lineWidth = 1.2; g.stroke(); sLimb(g, 6.4, -16.4, 8.6, -14.4, .8, bc); sLimb(g, 6.4, -16.4, 9, -16.6, .8, bc); }
  if (has('circlet')) { g.beginPath(); g.moveTo(-6.3, -16.9); g.quadraticCurveTo(0, -19, 6.3, -16.9); g.strokeStyle = ink('#f0b541'); g.lineWidth = 1.6; g.stroke(); g.strokeStyle = gold; g.lineWidth = .9; g.stroke(); sPoly(g, [0, -20.3, 1.1, -18.2, 0, -16.9, -1.1, -18.2]); sTone(g, o.gem || '#59d0ff', -20.3, -16.9, .35); }
  if (has('ribbon')) { for (const q of [-1, 1]) { sPoly(g, [5.6, -18.6, 5.6 + q * 3.1, -20.7, 5.6 + q * 3, -16.7], .5); sTone(g, '#e5486a', -20.7, -16.7, .4); } sEll(g, 5.6, -18.6, .85, .85); sTone(g, '#e5486a', -19.4, -17.8, .35); }
  if (has('feather')) { g.beginPath(); g.moveTo(5.4, -17.2); g.quadraticCurveTo(11.4, -19.6, 9.6, -26.4); g.quadraticCurveTo(6.6, -22.6, 4.6, -18.6); g.closePath(); sTone(g, o.plume || '#7ce38b', -26.4, -17.2); sLine(g, [5.2, -17.6, 9, -24.6], rgba('#ffffff', .6), .3); }
  if (has('hat')) {
    const hc = o.hat || '#5a3f8f', hk = 1 + (o.tier > 4 ? .12 : 0);
    sEll(g, 0, -17.7, 9 * hk, 2.4); sTone(g, hc, -20.1, -15.3);
    g.beginPath(); g.moveTo(-5.7, -18.2); g.quadraticCurveTo(-4.2, -25.2 * hk, 4.8, -28.6 * hk); g.quadraticCurveTo(2.6, -25.6, 4.4, -23.6); g.quadraticCurveTo(5.6, -21.6, 5.7, -18.2); g.quadraticCurveTo(0, -16.3, -5.7, -18.2); g.closePath(); sTone(g, hc, -28.6 * hk, -17);
    g.beginPath(); g.moveTo(-5.5, -19.2); g.quadraticCurveTo(0, -17.3, 5.6, -19.2); g.strokeStyle = trim; g.lineWidth = 1.2; g.stroke();
    if (has('hatgem')) { sPoly(g, [0, -20.6, 1.3, -18.7, 0, -17.2, -1.3, -18.7]); sTone(g, o.orb || '#7ad7ff', -20.6, -17.2, .3); sGlow(g, 0, -18.8, 2.6, o.orb || '#7ad7ff', .5); }
    else { sEll(g, 0, -18.3, 1, .9); sFlat(g, '#ffe9a0', .3); }
  }
  if (has('mitre')) {
    sPoly(g, [-4.9, -18.5, -5.5, -23.6, 0, -28.6, 5.5, -23.6, 4.9, -18.5], 1); sTone(g, cloth, -28.6, -18.5);
    sPoly(g, [-5, -19.9, 5, -19.9, 4.9, -18.5, -4.9, -18.5], .3); sFlat(g, trim, .3);
    sPoly(g, [-.6, -26, .6, -26, .6, -21, -.6, -21]); sFlat(g, trim); sPoly(g, [-2, -24.6, 2, -24.6, 2, -23.5, -2, -23.5]); sFlat(g, trim);
  }
  if (has('horns')) for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 4, -18.9); g.quadraticCurveTo(q * 9.2, -19.4, q * 8.6, -24.8); g.quadraticCurveTo(q * 6.4, -21.2, q * 3, -20.6); g.closePath(); sTone(g, o.horn || '#e9dfc4', -24.8, -18.9); }
  if (has('crown')) {      // 큰 왕관: 뾰족한 다섯 끝과 보석
    sPoly(g, [-5.2, -19.4, -5.9, -24.4, -3.2, -22.2, -1.7, -25.6, 0, -22.4, 1.7, -25.6, 3.2, -22.2, 5.9, -24.4, 5.2, -19.4], .3); sTone(g, gold, -25.6, -19.4);
    sPoly(g, [-5.3, -20.6, 5.3, -20.6, 5.2, -19.4, -5.2, -19.4], .2); sFlat(g, '#d9a53a', .25);
    for (const [x, c] of [[-3.2, '#e5484d'], [0, o.gem || '#59d0ff'], [3.2, '#e5484d']]) { sEll(g, x, -21.2, .75, .75); sFlat(g, c, .22); }
    sGloss(g, -2.6, -23, 1, .4, -.4, .5);
  }
  g.restore();
}
const HBOX = [-16, -34, 16, 3];      // 사람형 스프라이트 한 장의 영역
function softHumanoid(o, k) {
  k = k || 1;
  const tall = o.head && (o.head.includes('hat') || o.head.includes('mitre') || o.head.includes('halo') || o.head.includes('crown')), n = o.robe ? 1 : 3, fr = [];
  for (let f = 0; f < n; f++) fr.push(sprS(HBOX[0], HBOX[1], HBOX[2], HBOX[3], g => sChibi(g, o, f, false), k));
  return { fr, mode: o.robe ? 'one' : 'walk', h: (tall ? 28.5 : 25) * k, big: k > 1, face: [0, -17.6 * k, 7.2 * k] };
}

/* ---------- 기수 (옆모습 말 + 정면 상반신) ---------- */
function sRider(g, o, f) {
  const coat = o.coat || '#b88a5a', mane = o.mane || '#5a3d24', far = shade(coat, .76), saddle = o.saddle || '#8a2a3a', metal = o.metal || '#aeb9c9', gold = '#f0c75a', L = o.wl | 0;
  const legX = f ? [[-6.6, -7.9], [-3.6, -2.2], [2.6, 4.2], [5.6, 7.6]] : [[-5.6, -5.6], [-3.4, -3.4], [3.4, 3.4], [5.6, 5.6]];
  const legDraw = (i, col) => { const [x0, x1] = legX[i]; sLimb(g, x0, -5.2, x1, -1, 1.7, col); sEll(g, x1, -.6, 1.25, .85); sFlat(g, '#2a2230', .3); };
  if (o.wings) { g.save(); g.translate(-.9, -6.9); sWings(g, o.wings); g.restore(); }
  if (o.cape) { g.beginPath(); g.moveTo(-3.6, -18.4); g.quadraticCurveTo(-13.4, -17, -14.6, -8.6); g.quadraticCurveTo(-10.6, -11.4, -8.4, -9); g.quadraticCurveTo(-5, -12.4, -1.4, -11.4); g.closePath(); sTone(g, o.cape, -18.4, -8.6); if ((o.capeLv | 0) >= 3) sLine(g, [-14.2, -9.2, -10.6, -11.6, -8.4, -9.4], o.capeIn || gold, .6); }
  g.beginPath(); g.moveTo(-8, -9.6); g.quadraticCurveTo(-13.6, -9.4, -12.6, -2.4); g.quadraticCurveTo(-10.6, -6.6, -7.6, -6.8); g.closePath(); sTone(g, mane, -9.6, -2.4);      // 꼬리
  legDraw(0, far); legDraw(2, far);
  sEll(g, -.6, -7.9, 8.3, 4.3); sTone(g, coat, -12.2, -3.6);
  if (o.capar) { g.beginPath(); g.moveTo(-8.4, -9.4); g.quadraticCurveTo(-.6, -12.6, 7.2, -9.6); g.lineTo(6.4, -4.4); g.quadraticCurveTo(-.6, -2.8, -7.8, -4.6); g.closePath(); sTone(g, o.capar, -12, -3.2, .45); g.beginPath(); g.moveTo(6.4, -4.6); g.quadraticCurveTo(-.6, -3, -7.8, -4.8); g.strokeStyle = gold; g.lineWidth = .65; g.stroke(); }      // 마갑 천
  sPoly(g, [4.6, -11, 8.2, -17.4, 11.6, -16.2, 9.2, -6.6], 1.6); sTone(g, coat, -17.4, -6.6);      // 목
  sEll(g, 11.7, -17.1, 3.6, 2.5, .5); sTone(g, coat, -19.6, -14.6);      // 머리
  sEll(g, 13.6, -15.7, 1.5, 1.2, .5); sTone(g, shade(coat, .82), -16.9, -14.5, .35);
  sPoly(g, [8.9, -19.2, 9.5, -22, 10.9, -19.6], .3); sTone(g, coat, -22, -19.2, .4);
  sEll(g, 11.3, -17.8, .55, .7); sFlat(g, o.heye || '#241b2e');
  if (o.barding) { sPoly(g, [9.4, -19.4, 12.6, -18.4, 14.4, -16.2, 12.4, -16.4, 10.2, -17.4], .5); sTone(g, metal, -19.4, -16.2, .4); sPoly(g, [5.4, -10.4, 8.8, -11.6, 9.4, -7.2, 6.6, -6], .7); sTone(g, metal, -11.6, -6, .4); sEll(g, 10.6, -18.6, .6, .6); sFlat(g, gold, .2); }      // 마갑
  sBlob(g, [8.4, -19.4, 5.4, -17.4, 3.2, -12, 5.2, -11.4, 7.4, -15.4]); sTone(g, mane, -19.4, -11.4);      // 갈기
  legDraw(1, coat); legDraw(3, coat);
  sPoly(g, [-4.8, -12.6, 3, -12.6, 3.6, -8.2, -5.2, -8.2], 1.2); sTone(g, saddle, -12.6, -8.2);
  sLine(g, [-1, -8.2, -1, -4.2], shade(saddle, .7), .7);
  g.save(); g.translate(-.9, -6.9); sChibi(g, o, 0, true); g.restore();
  sLimb(g, -.3, -12.4, .6, -7.2, 2.1, (o.arm | 0) >= 3 ? shade(metal, .9) : (o.legs || '#4a4458')); sEll(g, 1.1, -6.3, 1.7, 1.1); sTone(g, (o.arm | 0) >= 3 ? shade(metal, .8) : (o.boots || '#3d2f2a'), -7.4, -5.2);
  // 랜스와 깃발: 등급이 오르면 굵어지고 금장이 붙는다
  const pn = o.pennant || '#e5484d', tx = 7.9 + L * .12, ty = -36.4 - L * .8, bx = 4.4, by = -12.6;
  sLimb(g, bx - .6, by + 3.4, tx, ty + 3, .9 + L * .1, o.wood || '#8a5a34');
  if (L >= 2) { sPoly(g, [bx - 1.4, by - 1.6, bx + 2.2, by - 2.6, bx + 2, by - .2, bx - 1, by + .6], .5); sTone(g, L >= 3 ? gold : metal, by - 2.6, by + .6, .4); }      // 손 보호대
  if (o.wglow) sGlow(g, tx, ty + 1, 5.5, o.wglow, .6);
  sPoly(g, [tx + .4, ty - 1 - L * .4, tx + 1.6, ty + 2.6, tx, ty + 3.6, tx - 1.3, ty + 2.2]); sTone(g, o.wglow ? mixHex('#dfe7f2', o.wglow, .28) : '#dfe7f2', ty - 1, ty + 3.6, .45);
  g.beginPath(); g.moveTo(tx - .2, ty + 4); g.quadraticCurveTo(tx + 3.6, ty + 2.8, tx + 6.6 + L * .4, ty + 6); g.quadraticCurveTo(tx + 3.2, ty + 6.8, tx - .5, ty + 7.8); g.closePath(); sTone(g, pn, ty + 2.8, ty + 7.8);
}
const RBOX = [-16.5, -43, 18.5, 2.5];
function softBig(o, res) { return o.rider ? sprS(RBOX[0], RBOX[1], RBOX[2], RBOX[3], g => sRider(g, o, 0), 1, res) : sprS(HBOX[0], HBOX[1], HBOX[2], HBOX[3], g => sChibi(g, o, 0, false), 1, res); }      // 전직 연출용: 화면 해상도에 맞춰 크게
function softRider(o, k) {
  k = k || 1;
  const fr = [0, 1].map(f => sprS(RBOX[0], RBOX[1], RBOX[2], RBOX[3], g => sRider(g, o, f), k));
  return { fr, mode: 'ride', h: 34 * k, big: k > 1, face: [-.9 * k, -24.5 * k, 7.2 * k] };
}
