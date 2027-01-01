/* ================= 02c soft monsters · 일러스트풍 몬스터, 펫, 마을 사람 ================= */
function sCrown(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  sPoly(g, [-3.6, 0, -4.2, -3.9, -2, -2, 0, -4.8, 2, -2, 4.2, -3.9, 3.6, 0], .3); sTone(g, '#f0c75a', -4.8, 0, .45);
  for (const [cx, c] of [[-2.2, '#59d0ff'], [0, '#e5484d'], [2.2, '#59d0ff']]) { sEll(g, cx, -1, .6, .6); sFlat(g, c, .2); }
  g.restore();
}
function sBlush(g, x, y, dx, r) { g.save(); g.globalAlpha = .32; g.fillStyle = '#ff6a6a'; for (const s of [-1, 1]) { sEll(g, x + s * dx, y, r, r * .6); g.fill(); } g.restore(); }
/* ---------- 짐승·정령의 자세: f 한 바퀴 위상 · k 진행 · sq 늘고 눌림 · dx,y 자리 · rot 기울기 · mo 입 벌림 · eye 눈 ---------- */
function beastPose(st, i) {
  const n = RIG_N[st], f = i / n * 6.2832, k = i / Math.max(1, n - 1), A = { st, f, k, sq: 0, dx: 0, y: 0, rot: 0, mo: 0, eye: 'open', wing: f, run: 0, glow: 0, arm: 0 };
  if (st === 'idle') { A.sq = .035 * Math.sin(f); }
  else if (st === 'blink') A.eye = 'shut';
  else if (st === 'walk') { A.run = 1; A.hop = Math.abs(Math.sin(f)); A.sq = .1 * Math.cos(f * 2 + 3.14); }
  else if (st === 'atk') {
    const w = k < .5 ? Math.sin(k * 3.1416) : 0, h = k < .5 ? 0 : (k <= .6 ? (k - .5) / .1 : 1 - (k - .6) / .4), e = h * h * (3 - 2 * h);
    A.sq = -.2 * w + .13 * e; A.dx = -2.4 * w + 5 * e; A.rot = -.16 * w + .2 * e; A.mo = k > .3 ? Math.min(1, (k < .6 ? (k - .3) / .25 : 1 - (k - .72) / .28)) : 0; A.eye = 'angry'; A.arm = -w + 1.5 * e; A.wind = w; A.hit = e; A.wing = k * 12;
  } else if (st === 'cast') { const u = Math.sin(Math.min(1, k / .9) * 3.1416); A.sq = .06 * Math.sin(k * 25) * u + .06 * u; A.y = -2.5 * u; A.glow = u; A.eye = k < .55 ? 'shut' : 'angry'; A.mo = k > .55 ? u : 0; A.arm = -u; A.wing = k * 14; }
  else if (st === 'hurt') { A.sq = -.14; A.rot = -.24; A.dx = -1.6; A.eye = 'squint'; A.mo = .5; }
  else if (st === 'win') { A.y = -4 * Math.max(0, Math.sin(f)); A.eye = 'arc'; A.mo = .6; }
  else { A.sq = -.09 + .03 * Math.sin(f); A.eye = 'half'; A.mo = .25; }
  return A;
}
function mEyes(g, x, y, dx, r, A, col, o) {      // 몬스터의 눈 한 쌍. 오른쪽(앞) 눈이 조금 좁다
  o = o || {};
  for (const [q, w] of [[-1, 1], [1, .82]]) {
    const X = x + q * dx, rx = r * w, ry = r * 1.4;
    if (A.eye === 'shut' || A.eye === 'arc') { g.beginPath(); if (A.eye === 'arc') g.arc(X, y + r * .5, r * 1.1, 3.5, 5.93); else g.arc(X, y - r * .1, r * 1.1, .4, 2.74); g.strokeStyle = '#1b1526'; g.lineWidth = r * .5; g.stroke(); continue; }
    if (A.eye === 'squint') { sLine(g, [X + q * -rx * -1, y - r, X - q * rx * .8, y + .1, X + q * rx, y + r], '#1b1526', r * .5); continue; }
    const hh = A.eye === 'half' ? ry * .55 : ry; if (o.white) { sEll(g, X, y, rx * 1.35, hh * 1.2); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = '#1b1526'; g.lineWidth = r * .25; g.stroke(); }
    sEll(g, X, y, rx, hh); g.fillStyle = '#1b1526'; g.fill(); if (col) { sEll(g, X + .05, y + hh * .3, rx * .72, hh * .55); g.fillStyle = col; g.fill(); }
    sEll(g, X - rx * .3, y - hh * .42, rx * .42, hh * .32); g.fillStyle = '#ffffff'; g.fill(); sEll(g, X + rx * .35, y + hh * .45, rx * .2, hh * .16); g.fill();
    if (A.eye === 'angry' || o.angry) sLine(g, [X - q * rx * 1.5, y - ry * 1.02, X + q * rx * 1.4, y - ry * 1.75], '#1b1526', r * .48);
    else if (A.eye === 'half') sLine(g, [X - rx * 1.2, y - hh * .9, X + rx * 1.2, y - hh * .9], '#1b1526', r * .4);
  }
}
function mMouth(g, x, y, w, A, tooth) {
  if (A.mo > .12) { cel(g, () => { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - w * .25, x + w, y); g.quadraticCurveTo(x + w * .7, y + w * 1.9 * A.mo, x, y + w * 1.9 * A.mo); g.quadraticCurveTo(x - w * .7, y + w * 1.9 * A.mo, x - w, y); g.closePath(); }, '#8a2436', .3); if (tooth) for (const q of [-1, 1]) { sPoly(g, [x + q * w * .7, y - .1, x + q * w * .25, y - .1, x + q * w * .45, y + w * .6]); sFlat(g, '#ffffff'); } }
  else { g.beginPath(); g.arc(x, y - w * .5, w * .8, .5, 2.64); g.strokeStyle = '#1b1526'; g.lineWidth = .42; g.stroke(); }
}
const SMON = {
  blob(g, P, A) {
    if (A.run) g.translate(0, -A.hop * 3.4);
    const w = Math.sin(A.f) * .5, body = () => sBlob(g, [-8, .6, -8.8, -3.4, -6.2 - w * .4, -9.4, -1.2 + w, -12.8, 1.4 + w * 1.4, -12.6, 6.4 + w * .4, -9, 9, -3.2, 8.2, .6, 3, 1.4, -3, 1.4]);
    body(); const gr = g.createLinearGradient(0, -12, 0, 1.2); gr.addColorStop(0, shade(P.b, 1.28)); gr.addColorStop(.6, P.b); gr.addColorStop(1, shadeC(P.b)); g.fillStyle = gr; g.fill();
    g.save(); body(); g.clip(); sGlow(g, 2.4, -7.6, 8.5, P.B, .75); sEll(g, -1, 1.4, 8.6, 3); g.fillStyle = rgba(shadeC(P.b), .55); g.fill(); for (const [x, y, r] of [[-4.6, -3.4, .8], [-5.6, -5.6, .5], [5.8, -2, .6], [-3.2, -6.8, .4]]) { sEll(g, x, y + w, r, r); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .28; g.stroke(); } g.restore();
    body(); g.strokeStyle = ink(P.b); g.lineWidth = .6; g.stroke(); g.beginPath(); g.moveTo(-6.2, -6.4); g.quadraticCurveTo(-4.6, -10.4, -1.2, -11.2); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .9; g.stroke(); sGloss(g, 3.6, -9.4, 1.7, 1, .4, .85); sGloss(g, 5.8, -7.4, .55, .45, 0, .8);
    mEyes(g, 1.3, -4.8, 2.9, 1.25, A); mMouth(g, 1.4, -2.4, 1.3, A); sBlush(g, 1.3, -3, 4.9, 1.1); if (P.crown) { g.save(); g.translate(w, 0); g.rotate(w * .06); sCrown(g, .6, -11, 1.05); g.restore(); }
  },
  rabbit(g, P, A) {
    if (A.run) { g.translate(0, -A.hop * 5); g.rotate(-.18 * Math.cos(A.f)); }
    const e = A.run ? -.5 * A.hop : (A.st === 'atk' ? -.5 * A.arm : .06 * Math.sin(A.f)), leg = A.run ? A.hop * 2.2 : 0;
    celEll(g, -6.4, -4.4, 2, 1.9, '#ffffff', .45); cel(g, () => sBlob(g, [-6.2, -2, -6, -6.8, -1.2, -8, 3.2, -6.4, 4, -2, 2, .2, -4, .4]), P.w, .5);
    celEll(g, 3 + leg * .5, -.5, 1.7, 1, P.w, .42); celEll(g, -3.2 - leg, -2.6 + leg * .3, 2.6, 2.3, P.w, .45, .3); celEll(g, -2 - leg * 1.3, -.4 + leg * .2, 2.4, 1, P.w, .42);
    for (const [x, a, k] of [[1.2, -.5, .92], [-.4, -.75, 1]]) { g.save(); g.translate(x + 1, -11.4); g.rotate(a + e * .8); g.scale(k, k); cel(g, () => { g.beginPath(); g.moveTo(-1.4, .6); g.bezierCurveTo(-2.9, -4, -1.9, -8.4, .2, -9.4); g.bezierCurveTo(2.2, -7.4, 2, -3, 1.3, .6); g.closePath(); }, P.w, .48); cel(g, () => sBlob(g, [-.6, -.6, -.9, -4.6, .2, -7.6, 1, -4.4, .6, -.6]), P.p, 0); g.restore(); }
    cel(g, () => sBlob(g, [-3.4, -8, -2.6, -12.4, 2.4, -13.6, 6.8, -11.4, 7.2, -7.6, 4, -5, -.8, -5]), P.w, .52);
    cel(g, () => { g.beginPath(); g.moveTo(2, -12.6); g.quadraticCurveTo(3.4, -16.4, 6.8, -18.4); g.quadraticCurveTo(6.4, -14.6, 4.4, -11.8); g.closePath(); }, P.y, .45); for (const t of [.3, .55]) sLine(g, [2.4 + t * 3, -13 - t * 4, 4 + t * 2.2, -12.6 - t * 4], rgba(shade(P.y, .5), .7), .35);
    mEyes(g, 3, -9, 2.3, 1.05, A, '#c7343f'); celPoly(g, [4.8, -7.3, 6, -7.3, 5.4, -6.5], .2, P.p, .25); if (A.mo > .1) mMouth(g, 5.2, -6.2, .8, A); else { sLine(g, [5.4, -6.5, 5.4, -6], '#7a4a5a', .28); g.beginPath(); g.arc(4.8, -6.1, .6, .1, 2.6); g.moveTo(6.6, -6); g.arc(6, -6.1, .6, .1, 2.6); g.strokeStyle = '#7a4a5a'; g.lineWidth = .28; g.stroke(); } sBlush(g, 3.4, -7, 3.6, .9);
    sBlob(g, [-.6, -5.4, .8, -3.4, 2.4, -4.2, 3.6, -3, 4, -5.4]); sFlat(g, '#ffffff', .3);
  },
  acorn(g, P, A) {
    if (A.run) { g.translate(0, -Math.abs(Math.sin(A.f)) * 1.2); g.rotate(.07 * Math.sin(A.f)); }
    const s = A.run ? Math.sin(A.f) * 1.4 : 0, a = A.arm, hx = 5.4 + Math.max(0, a) * 3.4 + Math.min(0, a) * 4, sw = Math.sin(A.f) * .6;
    for (const q of [-1, 1]) { const x = q * 2.1 + .4, d = q * s; sLimb(g, x, -2.6, x + d * .6, -.9, .8, P.C); celEll(g, x + .5 + d, -.5, 1.7, .95, P.C, .4); }
    cel(g, () => { g.beginPath(); g.moveTo(-3, -8); g.quadraticCurveTo(-8.6 - sw, -7, -9 - sw * 1.4, -1.4); g.quadraticCurveTo(-6, -2.6, -3, -2.2); g.closePath(); }, '#6fae52', .45); sLine(g, [-3.4, -6.6, -8 - sw, -2.4], rgba('#2f5a2a', .6), .35);
    sLimb(g, -4.6, -4.4, -7 + a, -2.4 - Math.abs(a), .8, P.C);
    cel(g, () => sBlob(g, [-5.8, -8.4, -5.6, -3.4, -1, .6, .8, 1, 5.4, -3, 6, -8.4]), P.n, .52); for (const x of [-3, -.4, 2.6]) sLine(g, [x, -7, x * .7, -1.2], rgba(shade(P.n, .6), .35), .35);
    const cap = () => { g.beginPath(); g.moveTo(-6.8, -6.8); g.bezierCurveTo(-7.4, -12.4, -3.4, -14.4, .2, -14.4); g.bezierCurveTo(4, -14.4, 7.8, -12.2, 7, -6.8); g.quadraticCurveTo(3.4, -8.8, 0, -8.1); g.quadraticCurveTo(-3.4, -8.7, -6.8, -6.8); g.closePath(); };
    cel(g, cap, P.c, .55); g.save(); cap(); g.clip(); for (let y = -13.4, r = 0; y < -6; y += 1.7, r++) for (let x = -8 + (r % 2) * 1.1; x < 9; x += 2.2) { g.beginPath(); g.arc(x, y, 1.15, .1, 3.04); g.strokeStyle = rgba(P.C, .75); g.lineWidth = .35; g.stroke(); } g.restore(); sGloss(g, 2.6, -12.4, 1.8, .6, .3, .35);
    celPoly(g, [-.5, -14, .5, -17, 2, -17.4, 1.4, -13.9], .4, P.C, .42); cel(g, () => { g.beginPath(); g.moveTo(1.4, -16.6); g.quadraticCurveTo(4, -19.6, 7, -17.6); g.quadraticCurveTo(4.6, -15.4, 1.4, -16.6); g.closePath(); }, '#6fae52', .38);
    mEyes(g, 1.2, -5, 2.2, 1.05, A); mMouth(g, 1.3, -2.8, .9, A); sBlush(g, 1.2, -3.3, 3.8, .9);
    g.save(); g.translate(hx, -3.6); g.rotate(A.st === 'atk' || A.st === 'cast' ? 1.5 - Math.max(0, .5 - A.k) * 2 : .25); sLimb(g, 0, 6, 0, -9, .6, '#8a5a34'); celPoly(g, [0, -13.4, 1.6, -10, 0, -8.6, -1.6, -10], 0, '#dbe5f2', .42); celPoly(g, [-.7, -8.6, .7, -8.6, 1.1, -6.6, -1.1, -6.6], .2, '#e5484d', .3); g.restore(); sLimb(g, 4.2, -5, hx, -3.6, .7, P.C); celEll(g, hx, -3.6, .8, .8, P.C, .35);
  },
  bee(g, P, A) {
    const fl = Math.sin(A.wing * (A.st === 'idle' ? 3 : 1)), tail = A.st === 'atk' ? A.wind * -.5 + A.hit * 1.5 : .1 * Math.sin(A.f); g.translate(0, -1);
    const wing = (x, r, k) => { g.save(); g.translate(x, -10); g.rotate(r + fl * .35); g.globalAlpha = .82; cel(g, () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-4.4 * k, -2, -5.4 * k, -9 * k, -1.4 * k, -10 * k); g.bezierCurveTo(2.6 * k, -9.4 * k, 2.6 * k, -3, 0, 0); g.closePath(); }, '#dff2ff', .4); g.globalAlpha = 1; sLine(g, [-.2, -1, -1.6 * k, -8 * k], 'rgba(90,140,180,.6)', .25); g.restore(); };
    wing(-.4, .35, .9);
    g.save(); g.translate(-1.4, -6.4); g.rotate(-.35 - tail); celPoly(g, [-7, -.6, -10.6, .4, -7, 1.3], .2, P.k, .3); const ab = () => sEll(g, -3.6, .2, 4.8, 3.7); cel(g, ab, P.y, .5); g.save(); ab(); g.clip(); g.fillStyle = P.k; for (const x of [-7, -4.3, -1.6]) g.fillRect(x, -4, 1.35, 9); g.restore(); ab(); g.strokeStyle = ink(P.y); g.lineWidth = .5; g.stroke(); sGloss(g, -3.4, -2.2, 1.8, .6, 0, .5); g.restore();
    for (const x of [-.8, .8, 2.2]) sLimb(g, x, -4, x + .6 + Math.sin(A.f + x) * .3, -1.8, .4, P.k);
    cel(g, () => lockPath(g, [-2.6, -6.2, -2.9, -8.4, -1.4, -8.8, -.6, -10.4, .9, -9.4, 2.6, -9.8, 2.6, -8, 3.4, -6.2, 2, -5.4, 1, -4, -.6, -4.8, -2, -4.6], .1), '#fff0b8', .42);
    for (const [x, d] of [[2.6, 1.6], [4.6, 3.4]]) { g.beginPath(); g.moveTo(x, -11); g.quadraticCurveTo(x + d * .3, -14.4, x + d, -15 + fl * .2); g.strokeStyle = P.k; g.lineWidth = .5; g.stroke(); sEll(g, x + d, -15 + fl * .2, .75, .75); sFlat(g, P.k); }
    celEll(g, 3.8, -8, 4.1, 3.9, P.y, .52); mEyes(g, 4.8, -8.2, 1.9, 1.25, A); mMouth(g, 5, -5.8, .8, A); sBlush(g, 4.6, -6.3, 3, .75); wing(.6, -.1, 1);
  },
  bat(g, P, A) {
    const w = Math.sin(A.wing), up = w * .5 + .5, stone = !!P.horn; g.translate(0, -1.4 * w);
    const wing = q => {
      const X = v => q * v + (q > 0 ? 3 : .2), y = v => -7.6 + v * (up * 2 - 1), tip = [13.6, y(-7) - 1], mid = [9.4, y(-4.4) + 2.6], c = q > 0 ? P.P : shade(P.P, .86);
      cel(g, () => { g.beginPath(); g.moveTo(X(1.6), -9); g.quadraticCurveTo(X(6), y(-7.6) - 2.4, X(tip[0]), tip[1]); g.quadraticCurveTo(X(12.4), tip[1] + 3.2, X(12.8), tip[1] + 6.4); g.quadraticCurveTo(X(10.6), mid[1] + 1.2, X(8.8), mid[1] + 3.6); g.quadraticCurveTo(X(7), mid[1] + 1.4, X(4.8), -2.6); g.quadraticCurveTo(X(3), -4.6, X(1.4), -4.4); g.closePath(); }, c, .52);
      for (const [a, b] of [[12.8, tip[1] + 6.2], [8.8, mid[1] + 3.4], [4.8, -2.8]]) sLine(g, [X(2), -8.6, X((a + 4) * .55), (b - 9) * .5, X(a), b], ink(P.P), .38); if (P.spot) { celEll(g, X(8.6), mid[1] - 1, 1.9, 1.9, P.spot, .35); sEll(g, X(8.6), mid[1] - 1, .8, .8); sFlat(g, '#2b2036'); }
    };
    wing(-1); wing(1); if (stone) cel(g, () => { g.beginPath(); g.moveTo(-1, -3); g.quadraticCurveTo(-6, .6, -8.6, -3 + w); g.quadraticCurveTo(-5, 3.2, .6, -1.6); g.closePath(); }, P.p, .45);
    for (const q of [-1, 1]) celPoly(g, [q * 1.4 + .4, -2.4, q * 1.4 + 1.4, -2.4, q * 1.5 + 1.8, -.2, q * 1.4 + .8, -1, q * 1.4, -.2], .2, P.P, .35);
    cel(g, () => lockPath(g, [-3.4, -6.4, -3.2, -9.4, -1, -10.8, 2.6, -10.6, 4.6, -8.8, 4.8, -5.4, 3.4, -3.4, 2, -3.6, .8, -2.2, -.6, -3.4, -2.2, -3.4], .08), P.p, .52); if (!stone) for (const x of [-.8, .8, 2.4]) sLine(g, [x, -4.6, x + .3, -3.6], rgba(shade(P.p, 1.5), .8), .5);
    for (const [q, x] of [[-1, -1.6], [1, 3.6]]) { cel(g, () => { g.beginPath(); g.moveTo(x - q * 1.5, -9.8); g.quadraticCurveTo(x - q * .4, -13.6, x + q * 2.2, -15.6); g.quadraticCurveTo(x + q * 2.9, -11.6, x + q * 1.9, -8.8); g.closePath(); }, P.p, .46); if (!stone) { sPoly(g, [x - .4, -10, x + q * 1.6, -13.6, x + .8, -10], .3); sFlat(g, '#ffb0c4'); } else celPoly(g, [x - .2 - q, -10, x - q * 1.4, -14.6, x + .8 - q, -10.2], .2, '#e9dfc4', .35); }
    if (A.eye === 'shut' || A.eye === 'squint' || A.eye === 'arc') mEyes(g, 1.2, -7.4, 1.8, 1, A); else for (const [x, k] of [[-.6, 1], [2.9, .85]]) { sGlow(g, x, -7.4, 2.8, P.r, .65); sEll(g, x, -7.4, 1.2 * k, A.eye === 'half' ? .7 : 1.35); sFlat(g, P.r, .3); sEll(g, x + .15, -7.3, .4, .75); sFlat(g, '#1b1526'); sEll(g, x - .35, -7.9, .35, .35); sFlat(g, '#ffffff'); if (A.eye === 'angry') sLine(g, [x + (x > 1 ? -1.4 : -1.2), -9 - (x > 1 ? -.6 : .4), x + (x > 1 ? 1.2 : 1.4), -9 - (x > 1 ? .4 : -.6)], '#1b1526', .5); }
    if (A.mo > .12) mMouth(g, 1.2, -5.2, 1.4, A, true); else for (const x of [.3, 1.9]) { sPoly(g, [x - .1, -5.3, x + .8, -5.3, x + .35, -4]); sFlat(g, '#ffffff', .2); }
  },
  shroom(g, P, A) {
    if (A.run) { g.translate(0, -A.hop * 2); g.rotate(.08 * Math.sin(A.f)); } const s = A.run ? Math.sin(A.f) * 1.3 : 0, t = .05 * Math.sin(A.f) + (A.st === 'atk' ? A.hit * .3 - A.wind * .2 : 0);
    for (const q of [-1, 1]) celEll(g, q * 2.2 + .5 + q * s, -.5, 1.9, 1.1, '#d9b98a', .42); cel(g, () => sBlob(g, [-4.4, -8, -4.9, -2, -2.4, .4, 2.8, .4, 5.2, -2, 4.8, -8]), P.c, .52);
    if (A.glow > .1 || A.hit > .2) for (let i = 0; i < 7; i++) sGlow(g, Math.sin(i * 2.3) * 9 + 2, -15 - (i % 3) * 2.6, 1.8, '#c9f28a', .8 * Math.max(A.glow, A.hit || 0));
    for (const [x, y, q] of [[-4.6, -5, -1], [5, -5, 1]]) { sLimb(g, x, y, x + q * 1.8 + A.arm * .8, y + 1.4 - Math.abs(A.arm) * 2.6, .9, P.c); }
    mEyes(g, 1, -4.2, 2.1, 1.1, A); mMouth(g, 1.1, -2.1, .9, A); sBlush(g, 1, -2.6, 3.6, .9);
    g.save(); g.translate(0, -8); g.rotate(t); cel(g, () => { g.beginPath(); g.moveTo(-9.4, .4); g.quadraticCurveTo(0, 3.4, 9.6, .2); g.quadraticCurveTo(5, -1.4, 0, -1.2); g.quadraticCurveTo(-5, -1.2, -9.4, .4); g.closePath(); }, '#f6e6c4', .4); for (let x = -7; x < 8; x += 1.7) sLine(g, [x, .1, x * .92, 1.4], rgba('#b08a5a', .6), .28);
    const cap = () => { g.beginPath(); g.moveTo(-10, .4); g.bezierCurveTo(-11.4, -5.4, -6.4, -11, .4, -11); g.bezierCurveTo(7.2, -11, 11.6, -5.4, 10.2, .2); g.quadraticCurveTo(5.4, -1.8, 0, -1.5); g.quadraticCurveTo(-5.4, -1.6, -10, .4); g.closePath(); }; cel(g, cap, P.r, .58, 1, -.9);
    g.save(); cap(); g.clip(); for (const [x, y, r] of [[-4.8, -5.4, 1.9], [2, -8, 2.2], [7, -4, 1.7], [-1.2, -2.6, 1.3], [-8.6, -1.8, 1.3], [4.2, -1.7, .9]]) { sEll(g, x + .25, y + .3, r, r * .82); g.fillStyle = rgba(shadeC(P.r), .7); g.fill(); sEll(g, x, y, r, r * .8); g.fillStyle = '#fff6e4'; g.fill(); } g.restore(); sGloss(g, 4.6, -8.4, 2.2, .7, .5, .5); g.restore();
  },
  wolf(g, P, A) {
    const r = A.run, f = A.f; if (r) g.translate(0, -Math.abs(Math.sin(f)) * 1.6); const pitch = r ? .07 * Math.cos(f) : 0; g.rotate(pitch);
    const leg = (x, ph, far, back) => { const a = r ? Math.sin(f + ph) : (A.st === 'atk' ? (back ? -.5 * A.hit : .7 * A.hit - .2 * A.wind) : 0), b = r ? Math.max(0, Math.cos(f + ph)) : 0, c = far ? P.G : P.g, k = jt(x, -5.8, a * .75 + (back ? .22 : -.05), 2.9), q = jt(k[0], k[1], a * .75 - b * 1.2 - (back ? .3 : -.05), 2.7); celLimb(g, x, -5.8, k[0], k[1], back ? 2 : 1.6, 1.05, c, .45); celLimb(g, k[0], k[1], q[0], q[1], .95, .78, c, .42); celPoly(g, [q[0] - .9, q[1] - .4, q[0] + 1, q[1] - .5, q[0] + 1.9, q[1] + .8, q[0] - .8, q[1] + .8], .5, far ? P.G : P.w, .38); };
    leg(-5, 1.2, true, true); leg(4.2, 3.9, true, false); const tw = Math.sin(f) * (r ? 1.4 : .9);
    cel(g, () => lockPath(g, [-6.4, -9, -9.6, -12.4 - tw * .5, -12.6, -13.6 - tw, -15.8, -12 - tw, -17.4, -8.6 - tw * .8, -15, -9 - tw * .5, -15.2, -6.4, -12, -7, -11, -5, -7.4, -6], .1), P.g, .52); celPoly(g, [-15.6, -11.6 - tw, -17.4, -8.6 - tw * .8, -15, -9 - tw * .5, -13.6, -10.6 - tw * .6], .4, P.w, 0);
    cel(g, () => sBlob(g, [-8.2, -5, -8.6, -9.4, -4, -11.2, 2, -11, 6.4, -11.6, 7.4, -7, 5, -3.8, 0, -4.4, -4.4, -3.6]), P.g, .55, .9, -.8); g.save(); g.globalAlpha = .75; sBlob(g, [-4, -5.2, 0, -5.6, 4.4, -6, 5, -4.2, 0, -4.4]); g.fillStyle = P.w; g.fill(); g.restore();
    leg(-6, 0, false, true); leg(5.2, 2.7, false, false);
    cel(g, () => lockPath(g, [1.4, -12, .6, -9.4, 2, -8.8, 1.8, -6.4, 3.6, -6.4, 4, -3.8, 5.8, -5, 7.4, -3.6, 8.2, -6, 9.6, -9, 7, -13], .12), P.w, .48);      // 가슴 갈기
    g.save(); g.translate(7.6, -12); g.rotate((A.st === 'atk' ? -.25 * A.wind + .18 * A.hit : .04 * Math.sin(f)) - pitch);
    cel(g, () => { g.beginPath(); g.moveTo(-3, -2.4); g.quadraticCurveTo(-3.6, -7, -1.8, -8.8); g.quadraticCurveTo(.4, -6.6, .8, -3.4); g.closePath(); }, P.G, .48);
    if (A.mo > .12) { cel(g, () => { g.beginPath(); g.moveTo(1.6, 1.2); g.lineTo(6.8, 1.6 + A.mo * 2.6); g.quadraticCurveTo(5.4, 4.4 + A.mo * 1.6, 1, 3.2); g.closePath(); }, P.w, .42); sPoly(g, [2, 1, 7.4, .6, 6.6, 1.8 + A.mo * 2.2]); sFlat(g, '#8a2436'); }
    cel(g, () => lockPath(g, [-4.4, -1.6, -3.6, -4.4, 0, -5.6, 3.4, -4, 5.8, -1.9, 8.6, -1.2, 8.8, .4, 6.6, 1.5, 2.6, 1.8, .8, 3.4, -1, 2.6, -2.6, 3, -3, 1, -4.8, .6], .08), P.g, .54); g.save(); sBlob(g, [2, 1.8, 3.6, -.8, 8.6, -.7, 8.4, .6, 5.6, 1.6]); g.fillStyle = P.w; g.fill(); g.restore(); if (A.mo > .12) for (const x of [4.2, 6.6]) { sPoly(g, [x, 1.2, x + .9, 1.1, x + .5, 2.5]); sFlat(g, '#ffffff', .2); }
    cel(g, () => { g.beginPath(); g.moveTo(-1.4, -3.8); g.quadraticCurveTo(-.8, -8.4, 1.6, -9.8); g.quadraticCurveTo(3, -6.6, 2.6, -3.6); g.closePath(); }, P.g, .5); sPoly(g, [-.2, -4.4, 1.3, -8, 1.7, -4.2], .3); sFlat(g, '#e8a8a8');
    celEll(g, 8.7, -1, .95, .8, P.k, .25); sGloss(g, 8.9, -1.4, .3, .2, 0, .8); if (A.eye === 'shut' || A.eye === 'arc') { g.beginPath(); g.arc(2.8, -1.6, 1, .4, 2.74); g.strokeStyle = P.k; g.lineWidth = .5; g.stroke(); } else if (A.eye === 'squint') sLine(g, [2, -2.6, 3.6, -1.8, 2, -1], P.k, .5); else { sEll(g, 2.8, -1.8, 1.15, .95, -.2); sFlat(g, P.e, .32); sEll(g, 3, -1.8, .4, .75); sFlat(g, P.k); sEll(g, 2.6, -2.2, .28, .25); sFlat(g, '#ffffff'); } sLine(g, [1, -3.6, 4.4, -2.6], P.k, .6); g.restore();
  },
  golem(g, P, A) {
    const s = A.run ? Math.sin(A.f) : 0, up = A.st === 'atk' ? (A.wind * 1 + (A.k > .5 ? 0 : 0)) : (A.st === 'cast' ? A.glow : 0), slam = A.hit || 0; if (A.run) { g.translate(0, -Math.abs(s) * .8); g.rotate(.05 * s); }
    const rock = (p, c, lw) => { celPoly(g, p, .7, c, lw || .52, 1, -.9); };
    for (const q of [-1, 1]) rock([q * 1 + .3, -4, q * 5 + .6, -4, q * 5.6 + .8 + q * s, .5, q * .7 + .3 + q * s, .5], P.g);
    const arm = (q, far) => { const c = far ? shade(P.G, .84) : P.G; g.save(); g.translate(q * 6 + .6, -11); g.rotate(-q * (.08 + up * 2.3) + slam * (q > 0 ? -.9 : -.6) + s * .25 * q); rock([-2.4, -1.6, 2.2, -2, 2.6, 3.4, -2.2, 3.8], c); rock([-2.8, 3.4, 2.8, 3, 3.4, 8.6, .6, 10, -2.8, 9], c); sLine(g, [-1.2, 8.8, -1, 7], ink(P.G), .4); sLine(g, [.9, 9.4, .9, 7.4], ink(P.G), .4); g.restore(); };
    arm(1, true); rock([-6.6, -12, -3.4, -14.2, 4.4, -14, 7.6, -11.6, 7.4, -4.4, 4.8, -2.2, -4.6, -2.2, -7, -5], P.G, .58); sLine(g, [-3, -10.6, -.8, -8.4, -2, -5.6, -1.2, -3.8], ink(P.G), .42); sLine(g, [4.4, -12.4, 3, -9.8, 4.2, -8.4], ink(P.G), .42); sGloss(g, 4.6, -12.2, 1.8, .5, .2, .35);
    sGlow(g, 1.4, -7.6, 4 + A.glow * 3, P.y, .6 + A.glow * .3); celPoly(g, [1.4, -10, 3.3, -7.6, 1.4, -5.2, -.5, -7.6], .3, P.y, .35);
    g.save(); g.translate(1, -14.6); g.rotate(slam * .2 - up * .1); rock([-4.2, -1, -4, -5.6, -1.6, -7, 3.4, -6.8, 5, -4.4, 4.8, .2, 2, 1.6, -3, 1.2], P.G, .54); sPoly(g, [-2.6, -4, 4.4, -4.2, 4.2, -1.8, -2.4, -1.6], .5); sFlat(g, '#1b1526', .3); if (A.eye !== 'shut') for (const x of [-.6, 2.8]) { sGlow(g, x, -2.9, 2.5, P.y, .85); sPoly(g, A.eye === 'angry' ? [x - 1, -3.6 + (x > 1 ? .5 : 0), x + 1, -3.6 + (x > 1 ? 0 : .5), x + .7, -2.2, x - .7, -2.2] : [x - .8, -3.5, x + .8, -3.5, x + .7, -2.3, x - .7, -2.3], .2); sFlat(g, A.eye === 'half' ? shade(P.y, .6) : P.y); } g.restore();
    if (P.cry) for (const [x, y, a, n] of [[-5.8, -12.8, -.6, 7], [-3.4, -13.8, -.25, 8.6], [6.4, -12.6, .6, 6.4]]) { g.save(); g.translate(x, y); g.rotate(a); cel(g, () => sPoly(g, [-1.6, 0, -1.3, -n * .6, 0, -n, 1.4, -n * .6, 1.6, 0]), P.m, .45); sLine(g, [0, -n + 1, 0, -.6], 'rgba(255,255,255,.7)', .35); g.restore(); }
    else { for (const [x, y, w] of [[-4.6, -12.8, 3.4], [5, -12.2, 2.4], [-5.4, -4.4, 2]]) cel(g, () => lockPath(g, [x - w, y + .4, x - w * .5, y - 1.4, x, y - .9, x + w * .5, y - 1.5, x + w, y + .3, x + w * .4, y + 1.7, x, y + 1, x - w * .5, y + 1.9], .15), P.m, .4); }
    arm(-1, false);
  },
  wisp(g, P, A) {
    const t = Math.sin(A.f), u = Math.cos(A.f); sGlow(g, 0, -8, 12 + A.glow * 4, P.C, .5); if (A.st === 'atk') g.scale(1 + A.hit * .15, 1);
    const fl = (k, c, lw) => cel(g, () => { g.beginPath(); g.moveTo(.4, -.8); g.bezierCurveTo(-8 * k, -.8, -8.4 * k, -8, -4.6 * k - .4, -11 * k); g.quadraticCurveTo(-5.4 * k - t, -13.6 * k, -7 * k - t * 1.6, -15.4 * k); g.quadraticCurveTo(-2.6 * k, -14.8 * k, -1 * k, -13 * k); g.quadraticCurveTo(-.6 * k + u, -17 * k, -3 * k + t * 2, -20.4 * k); g.quadraticCurveTo(3.4 * k + u, -18 * k, 3.8 * k, -12.8 * k); g.quadraticCurveTo(5.6 * k, -14 * k, 6 * k + t, -16 * k); g.bezierCurveTo(8 * k, -11 * k, 9 * k, -.8, .4, -.8); g.closePath(); }, c, lw);
    fl(1, P.c, .5); g.save(); g.translate(.4, -.6); fl(.7, mixHex(P.c, P.C, .6), 0); g.translate(.3, -.4); fl(.46, '#f2fcff', 0); g.restore();
    for (let i = 0; i < 4; i++) { const q = (i / 4 + A.f / 6.2832) % 1; sEll(g, Math.sin(i * 2.6) * 8 - q * 2, -4 - q * 15, .9 * (1 - q), 1.2 * (1 - q)); g.fillStyle = rgba(P.C, .9 * (1 - q)); g.fill(); }
    mEyes(g, 1, -6, 1.9, 1.15, A, P.e); mMouth(g, 1.1, -3.6, .9, A);
  },
  toad(g, P, A) {
    const j = A.run ? A.hop : 0; g.translate(0, -j * 3.6); if (A.run) g.rotate(-.12 * Math.cos(A.f)); const puff = A.st === 'cast' ? A.glow : (A.st === 'atk' ? A.wind * .7 : .12 * (1 + Math.sin(A.f)));
    for (const [x, c] of [[-6.6, P.g], [7.2, shade(P.g, .86)]]) { cel(g, () => sBlob(g, [x - 3, -.2, x - 2.8, -5, x + 1.6, -5.6, x + 3, -2, x + 2, .3]), c, .5); for (const d of [-1.8, 0, 1.8]) celEll(g, x + d + .6, .2 + j, 1.1, .7, c, .35); }
    cel(g, () => sBlob(g, [-8.6, -1.6, -8.6, -7, -4, -10, 4.6, -10, 9.2, -7, 9.2, -1.6, 4, .6, -3.6, .6]), P.g, .58, .9, -.9); cel(g, () => sBlob(g, [-5.4, -2.6 - puff, -3, -4.8, 4.4, -4.8, 7.4, -2.6 - puff, 5, .4 + puff * .5, -3, .4 + puff * .5]), P.y, .4);
    for (const [x, y, r] of [[-6.4, -6.2, 1.2], [-4.2, -8.4, .9], [7.4, -5.6, 1], [-7.6, -3.6, .8], [1, -9.6, .7]]) { celEll(g, x, y, r, r * .85, P.G, .32); }
    for (const [x, k] of [[-3.4, 1], [5.4, .88]]) { celEll(g, x, -10, 3.1 * k, 2.9 * k, P.g, .52); if (A.eye === 'shut' || A.eye === 'squint' || A.eye === 'arc') { sLine(g, [x - 1.8, -9.8, x, -9.2, x + 1.8, -9.8], '#1b1526', .55); } else { celEll(g, x + .2, -10.2, 2.1 * k, 2.1 * k, P.w, .4); sEll(g, x + .5, -10.1, 1.5 * k, A.eye === 'half' ? .4 : .75); sFlat(g, '#1b1526'); sEll(g, x - .1, -10.9, .45, .4); sFlat(g, '#ffffff'); if (A.eye === 'angry') sLine(g, [x - 2.4, -12 - (x > 0 ? -.8 : .5), x + 2.4, -12 - (x > 0 ? .5 : -.8)], ink(P.g), .9); } }
    if (A.mo > .12) { cel(g, () => { g.beginPath(); g.moveTo(-5.4, -5.6); g.quadraticCurveTo(1, -7, 7.6, -5.6); g.quadraticCurveTo(6, -5 + A.mo * 4.6, 1, -5 + A.mo * 4.6); g.quadraticCurveTo(-4, -5 + A.mo * 4.6, -5.4, -5.6); g.closePath(); }, '#7a2036', .45); if (A.hit > .1) { g.beginPath(); g.moveTo(2, -3.6); g.quadraticCurveTo(8, -6.4, 9 + A.hit * 7, -4.4); g.strokeStyle = ink('#ff7a9a'); g.lineWidth = 2.6; g.stroke(); g.strokeStyle = '#ff7a9a'; g.lineWidth = 1.7; g.stroke(); celEll(g, 9.4 + A.hit * 7, -4.4, 1.7, 1.5, '#ff7a9a', .4); } }
    else { g.beginPath(); g.moveTo(-6, -5.6); g.quadraticCurveTo(1, -3.4, 8, -5.7); g.strokeStyle = P.m; g.lineWidth = .6; g.stroke(); } sEll(g, .5, -7.6, .35, .3); sFlat(g, P.G); sEll(g, 1.9, -7.6, .35, .3); sFlat(g, P.G);
    if (P.crown) { g.save(); g.translate(1, -11.4); g.rotate(-.05); celPoly(g, [-3.6, 0, -4.8, -5.2, -2, -2.6, 0, -6.8, 2, -2.6, 4.8, -5.2, 3.6, 0], .2, GOLD, .45); celEll(g, 0, -1.4, .9, .9, '#e5484d', .3); g.restore(); for (const [x, a] of [[-7.8, -.7], [9, .5]]) { g.save(); g.translate(x, -7); g.rotate(a); cel(g, () => { g.beginPath(); g.moveTo(-1.4, 0); g.quadraticCurveTo(-1.8, -4, .6, -6.4); g.quadraticCurveTo(1.8, -3, 1.4, 0); g.closePath(); }, '#7fae66', .4); g.restore(); } }
  },
  nox(g, P, A) {      // 밤을 먹는 자: 어둠의 덩이 한가운데 커다란 눈
    const t = Math.sin(A.f), op = A.eye === 'shut' ? .08 : (A.eye === 'half' || A.eye === 'squint' ? .5 : 1), hit = A.hit || 0; sGlow(g, 0, -10, 17 + A.glow * 6, P.C, .5 + A.glow * .3);
    for (let i = 0; i < 9; i++) { const a = i * .698 + .3, L = 9.5 + (i % 3) * 2.2 + Math.sin(A.f + i * 1.7) * 1.4 + hit * 3, x = Math.cos(a), y = Math.sin(a) * .9; g.beginPath(); g.moveTo(x * 5 - y * 2.4, -10 + y * 5 + x * 2.4); g.quadraticCurveTo(x * L * .8 - y * 3 * Math.sin(A.f + i), -10 + y * L * .8, x * L, -10 + y * L); g.quadraticCurveTo(x * L * .7, -10 + y * L * .7, x * 5 + y * 2.4, -10 + y * 5 - x * 2.4); g.closePath(); g.fillStyle = i % 2 ? P.b : P.B; g.fill(); g.strokeStyle = ink(P.b); g.lineWidth = .4; g.stroke(); }
    celEll(g, 0, -10, 7.6 + A.glow, 7.2 + A.glow, P.b, .55); for (const [x, y, r] of [[-4.4, -13.4, 1], [4.6, -7.2, .8], [3.8, -14, .7]]) { sEll(g, x, y, r, r); g.fillStyle = '#ffffff'; g.fill(); sGlow(g, x, y, r * 3, P.C, .8); }
    g.save(); g.beginPath(); g.moveTo(-6, -10); g.quadraticCurveTo(0, -10 - 8.4 * op, 6, -10); g.quadraticCurveTo(0, -10 + 8 * op, -6, -10); g.closePath(); g.fillStyle = '#fff3d8'; g.fill(); g.strokeStyle = '#120820'; g.lineWidth = .6; g.stroke(); g.clip(); sEll(g, .6 + hit, -10, 3.4, 3.7); g.fillStyle = P.r; g.fill(); sEll(g, .6 + hit, -10, 2.2, 3.4); g.fillStyle = mixHex(P.r, '#ffd23f', .6); g.fill(); sEll(g, .6 + hit, -10, .9 + .2 * t, 3.2); g.fillStyle = '#120820'; g.fill(); sEll(g, -.8, -12, .9, .7); g.fillStyle = '#ffffff'; g.fill(); g.restore();
    celPoly(g, [-5, -16.4, -6.4, -21.4, -3, -18.8, 0, -23.6, 3, -18.8, 6.4, -21.4, 5, -16.4, 0, -17.4], .2, P.g, .5); sGlow(g, 0, -19.4, 3.6, P.r, .8); celEll(g, 0, -18.9, 1, 1.1, P.r, .3);
  },
};
/* ---------- 몬스터 정의표: [그리는 함수, 팔레트, (안 씀), 모드, 영역, 높이, 배율] ---------- */
const SBOX = { s: [-21, -31, 31, 5], w: [-27, -31, 27, 6] };
const SMDEF = {
  blob: ['blob', { b: '#5fc46a', B: '#b6f2a8', m: '#2f6b3a' }, 1, 'two', 's', 13],
  kingblob: ['blob', { b: '#f2c14e', B: '#fff1b0', m: '#8a5a1a', crown: 1 }, 1, 'two', 's', 13, 2],
  slimelord: ['blob', { b: '#f07a5a', B: '#ffd0b0', m: '#7a2a1a', crown: 1 }, 1, 'two', 's', 14, 3],
  nox: ['nox', { b: '#2a1a4a', B: '#46307a', C: '#8a5aff', r: '#e5384a', g: '#6a5a9a' }, 2, 'fly', 's', 22, 2.3],
  rabbit: ['rabbit', { w: '#f6f1e8', p: '#f29bb0', y: '#f0b541' }, 1, 'two', 's', 18],
  acorn: ['acorn', { C: '#6b4423', c: '#8f5f33', n: '#e6c084' }, 1, 'two', 's', 15],
  bee: ['bee', { y: '#f7d046', k: '#2a2230' }, 2, 'fly', 's', 15],
  bat: ['bat', { p: '#8a68aa', P: '#5a3e78', r: '#ff5a5a' }, 2, 'fly', 'w', 14],
  cbat: ['bat', { p: '#6a7c9e', P: '#434f6c', r: '#ffd23f' }, 2, 'fly', 'w', 14],
  moth: ['bat', { p: '#d6b47c', P: '#b4609a', r: '#7cff8a', spot: '#ffe9a0' }, 2, 'fly', 'w', 14],
  garg: ['bat', { p: '#8a92a4', P: '#596074', r: '#ff3a3a', horn: 1 }, 2, 'fly', 'w', 14, 2],
  shroom: ['shroom', { r: '#dd4b43', c: '#f4e9cf' }, 1, 'two', 's', 17],
  wolf: ['wolf', { g: '#8a92a4', G: '#666d80', w: '#e9edf4', e: '#ffd23f', k: '#241b2e' }, 2, 'ride', 'w', 15],
  dog: ['wolf', { g: '#e2a85a', G: '#c0863e', w: '#fff4e0', e: '#5a3a1a', k: '#2a1c14' }, 2, 'ride', 'w', 15, .72],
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
    rival: [0, A({}, dk, { skin: '#f3cfae', hair: '#9c2f38', hairStyle: 'short', eye: '#5a3a26', trim: '#8a5aff', cape: '#1f1b2a', weapon: 'spear' })], rivalf: [0, A({}, dk, { skin: '#f3cfae', hair: '#9c2f38', hairStyle: 'pony', eye: '#5a3a26', lash: 1, trim: '#8a5aff', cape: '#1f1b2a', weapon: 'spear' })],
    wraith: [1, { skin: '#b8d8f0', cloth: '#3a4a6a', trim: '#59d0ff', head: ['full'], metal: '#55688c', plume: '#59d0ff', dark: '#9ff0ff', pauldron: 1, coat: '#86b0d0', mane: '#d6ecff', pennant: '#59d0ff', saddle: '#2a3a5a', heye: '#9ff0ff' }, 2],
    darklord: [0, { skin: '#b8b0c0', cloth: '#2a2438', trim: '#c7343f', legs: '#1e1a2a', boots: '#15121e', head: ['full', 'horns'], metal: '#383248', plume: '#c7343f', dark: '#ff3a3a', horn: '#c7343f', pauldron: 1, cape: '#7a1f2a', weapon: 'gsword' }, 2],
  };
})();
const SNPC = {
  chief: { weapon: 'staff', orb: '#ffd86a', wood: '#7a5430', hair: '#f1f1f1', hairStyle: 'knot', beard: '#f1f1f1', cloth: '#7a4a8a', trim: '#f0b541', robe: 1 },
  shop: { hair: '#c8553d', cloth: '#3f8a6a', trim: '#f0b541', legs: '#5a4a3a', head: ['band'], plume: '#f0b541' },
  smith: { skin: '#d9a070', hair: '#5a3d24', beard: '#5a3d24', cloth: '#6a4a3a', trim: '#2a2230', legs: '#3a3648', weapon: 'hammer', arm: 1 },
  trainer: { hair: '#2b2036', hairStyle: 'spiky', cloth: '#a83a3a', trim: '#f0b541', pauldron: 1, cape: '#3a3648', weapon: 'sword', legs: '#3a3648' },
  pet: { hair: '#ffb3c7', hairStyle: 'long', cloth: '#f7e7a0', trim: '#ff8aa8', robe: 1 },
  inn: { hair: '#8a5a2f', hairStyle: 'pony', cloth: '#e9d8c0', trim: '#a85a3a', robe: 1, lash: 1 },
  kid: { hair: '#7a4a2a', hairStyle: 'spiky', cloth: '#f08a3c', trim: '#ffe9a0', legs: '#4a6a9a', eye: '#5a3a26', expr: 'joy' },
  girl2: { hair: '#5a3a5e', hairStyle: 'pony', cloth: '#8fb8e8', trim: '#ffffff', robe: 1, eye: '#4a6aa8', lash: 1, expr: 'smile' },
  granpa: { hair: '#d8d4dc', hairStyle: 'short', beard: '#d8d4dc', cloth: '#7a8a5a', trim: '#e9dfc4', robe: 1, weapon: 'staff', orb: '#b98a5a', wood: '#8a6a44' },
};
function softMon(id) { return picMon(id, softMonCode(id)); }
function softMonCode(id) {
  const d = SMDEF[id];
  if (!d) { const L = SLOOK[id]; if (!L) return undefined; if (L[0]) L[1].rider = 1; return rigSprite(L[1], L[2]); }
  const k = d[6] || 1, b = SBOX[d[4]], cache = {}, sp = {
    rig: 1, n: RIG_N, mode: d[3], h: d[5] * k, fly: d[3] === 'fly', big: k > 1,
    get(st, i) { const key = st + i; return cache[key] || (cache[key] = sprS(b[0], b[1], b[2], b[3], g => { const A = beastPose(st, i); g.translate(A.dx, A.y); g.rotate(A.rot); g.scale(1 - A.sq * .7, 1 + A.sq); if (A.glow > .1) sGlow(g, 0, -7, 15 * A.glow, '#ffe9a0', .4); SMON[d[0]](g, d[1], A); }, k)); },
    drop() { for (const n in cache) delete cache[n]; }
  };
  Object.defineProperty(sp, 'fr', { get: () => [sp.get('idle', 0)] }); return sp;
}
function softNpc(id, k) { return SNPC[id] || ART_META['n_' + id] ? picNpc(id, rigSprite(SNPC[id] || SNPC_X, k)) : undefined; }
const SNPC_X = { hair: '#6a5a4a', cloth: '#8a7a9a', trim: '#e9d8c0', robe: 1 };      // 그림만 있는 주민이 그림을 기다리는 동안
const _cmdSprS = {};
function softCmd(cls, tier, who, sex) {
  const k = artName(cls, tier, who, sex) + '|' + (who || '') + (sex || '');
  if (!_cmdSprS[k]) _cmdSprS[k] = rigSprite(cmdLook(cls, tier, who, sex));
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
function softPet(kind) { return SPET[kind] ? [0, 1, 2].map(st => picStill('p_' + kind + (st + 1)) || sprS(-9.5, -19, 9.5, 2, g => SPET[kind](g, st))) : undefined; }
