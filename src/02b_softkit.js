/* ================= 02b soft kit · 부드러운 일러스트풍: 그림 도구와 사람형 =================
   도트 대신 곡선·그라데이션으로 그린다. 좌표 단위는 도트판과 같은 "아트 px"(타일 = 16)이고,
   발밑 가운데가 (0,0), 위쪽이 -y. 텍스처는 SK 배로 크게 구워 두고 화면에서 부드럽게 줄여 쓴다. */
const SK = 6;
function hexRgb(h) { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mixHex(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return '#' + ((1 << 24) | (Math.round(A[0] + (B[0] - A[0]) * t) << 16) | (Math.round(A[1] + (B[1] - A[1]) * t) << 8) | Math.round(A[2] + (B[2] - A[2]) * t)).toString(16).slice(1); }
function rgba(h, a) { const c = hexRgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
function ink(col) { return mixHex(shade(col, .42), '#33203c', .35); }      // 검정 대신 색이 도는 외곽선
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

/* ---------- 무기와 방패 ---------- */
function sWeapon(g, kind, o) {
  const metal = '#dfe7f2', wood = o.wood || '#8a5a34', hx = 5.5, hy = -4.5;
  const blade = (len, w) => {
    sPoly(g, [-w, -1.5, -w, -len + w * 1.6, 0, -len, w, -len + w * 1.6, w, -1.5]); sTone(g, metal, -len, -1.5, .45);
    sLine(g, [0, -len + w, 0, -2], rgba('#7f8ea6', .7), .3);
    sPoly(g, [-w - 1.3, -1.7, w + 1.3, -1.7, w + 1.3, -.8, -w - 1.3, -.8], .3); sTone(g, '#f0b541', -1.7, -.8, .4);
    sPoly(g, [-.55, -.8, .55, -.8, .55, 1.5, -.55, 1.5], .3); sTone(g, '#7a4a2b', -.8, 1.5, .4);
  };
  g.save();
  if (kind === 'sword' || kind === 'dagger' || kind === 'gsword') {
    g.translate(hx + .3, hy); g.rotate(.2); const k = kind === 'dagger' ? .62 : (kind === 'gsword' ? 1.45 : 1); g.scale(k, k); blade(11.2, .95);
  } else if (kind === 'spear') {
    sLimb(g, hx + .9, 1, hx + .9, -19.5, .8, wood);
    sPoly(g, [hx + .9, -24.2, hx + 2.2, -20.6, hx + .9, -19, hx - .4, -20.6]); sTone(g, metal, -24.2, -19, .45);
    sPoly(g, [hx + .2, -18.8, hx + 1.6, -18.8, hx + 1.9, -16.9, hx + .9, -17.6, hx - .1, -16.9]); sTone(g, '#e5484d', -18.8, -16.9, .35);
  } else if (kind === 'bow') {
    g.beginPath(); g.arc(hx - 2.6, hy - 2.2, 8, -1.02, 1.02); g.strokeStyle = ink(wood); g.lineWidth = 1.7; g.stroke(); g.strokeStyle = wood; g.lineWidth = .95; g.stroke();
    const ax = hx - 2.6 + Math.cos(1.02) * 8, ay = Math.sin(1.02) * 8; sLine(g, [ax, hy - 2.2 - ay, ax, hy - 2.2 + ay], '#f4ead2', .3);
  } else if (kind === 'staff') {
    const oc = o.orb || '#7ad7ff';
    sLimb(g, hx + .7, 1, hx + .7, -17.6, .9, wood);
    sGlow(g, hx + .7, -20, 5.2, oc, .55);
    g.beginPath(); g.arc(hx + .7, -19.6, 2.7, .5, 2.64); g.strokeStyle = ink('#f0b541'); g.lineWidth = 1.3; g.stroke(); g.strokeStyle = '#f0b541'; g.lineWidth = .7; g.stroke();
    sEll(g, hx + .7, -20.1, 2.1, 2.1); sTone(g, oc, -22.2, -18, .45); sGloss(g, hx + .1, -20.9, .7, .5, -.5, .8);
  } else if (kind === 'mace') {
    sLimb(g, hx + .7, 1, hx + .7, -12.5, .9, wood);
    for (const a of [-1.2, 0, 1.2]) { sPoly(g, [hx + .7 + Math.sin(a) * 1.4, -15.2 - Math.cos(a) * 1.4, hx + .7 + Math.sin(a) * 3.6, -15.2 - Math.cos(a) * 3.6, hx + .7 + Math.sin(a + .5) * 1.6, -15.2 - Math.cos(a + .5) * 1.6]); sFlat(g, '#f0b541', .35); }
    sEll(g, hx + .7, -15.2, 2.3, 2.3); sTone(g, '#f0c75a', -17.5, -12.9, .45); sGloss(g, hx + .1, -16, .7, .5, -.5, .7);
  } else if (kind === 'club') {
    sPoly(g, [hx + .1, .6, hx + 1.3, .6, hx + 2.9, -12.6, hx + .9, -14, hx - 1.1, -12.6], .9); sTone(g, wood, -14, .6, .5);
    for (const [x, y] of [[hx + .2, -10.6], [hx + 1.8, -9.2], [hx + .7, -7.2]]) { sEll(g, x, y, .5, .5); sFlat(g, shade(wood, 1.5)); }
  }
  g.restore();
}
function sShield(g, col) {
  g.save(); g.translate(-5.9, -4.3);
  sPoly(g, [-3.3, -3.6, 3.3, -3.6, 3.3, .6, 0, 4.4, -3.3, .6], 1.3); sTone(g, '#c9d2de', -3.6, 4.4, .5);
  sPoly(g, [-2.4, -2.8, 2.4, -2.8, 2.4, .3, 0, 3.3, -2.4, .3], 1); sTone(g, col, -2.8, 3.3, .35);
  sEll(g, 0, -.5, .9, .9); sTone(g, '#f0c75a', -1.4, .4, .3); sGloss(g, -1.2, -1.8, .9, .4, -.5, .5);
  g.restore();
}

/* ---------- 사람형 (정면 2등신) ---------- */
function sChibi(g, o, leg, upper) {
  const skin = o.skin || '#f6cfa3', cloth = o.cloth || '#8a8a99', trim = o.trim || shade(cloth, .6), metal = o.metal || '#aeb9c9', hair = o.hair || null;
  const hd = (o.head || []).concat(o.face || []), has = k => hd.includes(k);
  const full = has('full'), skull = has('skull');
  if (o.cape && !upper) { sBlob(g, [-4.6, -9.6, 4.6, -9.6, 7.4, -1.4, 3.6, .7, 0, -.9, -3.6, .7, -7.4, -1.4]); sTone(g, o.cape, -9.6, .7); }
  if (o.tail && !upper) { g.beginPath(); g.moveTo(2.6, -4); g.quadraticCurveTo(10.4, -2.6, 10, -8.2); g.quadraticCurveTo(8.2, -4.8, 3, -1.6); g.closePath(); sTone(g, skin, -8.2, -1.6); }
  if (hair && !full && !skull) {      // 뒷머리
    if (o.hairStyle === 'long') { sBlob(g, [-7.4, -17, -8.2, -9, -6.6, -3.6, -3.4, -5.4, 3.4, -5.4, 6.6, -3.6, 8.2, -9, 7.4, -17]); sTone(g, shade(hair, .84), -17, -3.6); }
    else if (o.hairStyle === 'pony') { sBlob(g, [4.6, -19, 9.6, -17.6, 11, -11.6, 9, -6.4, 7.4, -10.2, 6, -15]); sTone(g, shade(hair, .88), -19, -6.4); }
    else if (o.hairStyle === 'knot') { sEll(g, 0, -21.9, 2.3, 2); sTone(g, hair, -23.9, -19.9); }
  }
  if (!upper && !o.robe) {      // 다리
    for (const s of [-1, 1]) {
      const up = (leg === 1 && s < 0) || (leg === 2 && s > 0) ? -1 : 0, fw = up ? s * .25 : 0;
      sPoly(g, [s * 1.95 - 1.4 + fw, -4.4, s * 1.95 + 1.4 + fw, -4.4, s * 1.95 + 1.3 + fw, -1 + up, s * 1.95 - 1.3 + fw, -1 + up], .9); sTone(g, o.legs || '#4a4458', -4.4, -1);
      sEll(g, s * 2.1 + fw, -.95 + up, 2.1, 1.25); sTone(g, o.boots || '#3d2f2a', -2.2 + up, .3 + up);
    }
  }
  if (o.robe && !upper) {      // 긴 옷
    sPoly(g, [-3.8, -9.4, 3.8, -9.4, 5.8, .2, -5.8, .2], 1.7); sTone(g, cloth, -9.4, .2);
    sPoly(g, [-.65, -8.6, .65, -8.6, .65, -.4, -.65, -.4], .2); sFlat(g, trim);
    sPoly(g, [-5.3, -1.9, 5.3, -1.9, 5.6, -.5, -5.6, -.5], .5); sFlat(g, trim);
    sPoly(g, [-3.8, -9.4, 3.8, -9.4, 5.8, .2, -5.8, .2], 1.7); g.strokeStyle = ink(cloth); g.lineWidth = .5; g.stroke();
  } else {
    sPoly(g, [-3.9, -9.4, 3.9, -9.4, 4.4, -3.1, -4.4, -3.1], 1.6); sTone(g, cloth, -9.4, -3.1);
    sPoly(g, [-4.15, -5, 4.15, -5, 4.3, -3.8, -4.3, -3.8], .3); sFlat(g, trim, .3);
    sEll(g, 0, -4.4, .75, .6); sFlat(g, '#f0c75a', .25);
    sLine(g, [-1.7, -9, 0, -7.3, 1.7, -9], trim, .6);
  }
  // 왼팔(방패 쪽)
  sLimb(g, -4.1, -8.1, -5.4, -5.1, 2.3, cloth); sEll(g, -5.5, -4.3, 1.25, 1.25); sTone(g, skin, -5.5, -3);
  if (o.shield && !upper) sShield(g, o.shield);
  // 오른팔(무기 쪽): 무기 → 팔 → 손 순서
  if (o.weapon && !upper) sWeapon(g, o.weapon, o);
  sLimb(g, 4.1, -8.1, 5.4, -5.1, 2.3, cloth); sEll(g, 5.5, -4.3, 1.25, 1.25); sTone(g, skin, -5.5, -3);
  if (o.pauldron) for (const s of [-1, 1]) { sEll(g, s * 4.5, -8.7, 2.6, 1.8, s * .25); sTone(g, metal, -10.5, -6.9); sGloss(g, s * 4.1, -9.3, .9, .4, 0, .5); }
  // 머리
  if (has('ears')) for (const s of [-1, 1]) { sPoly(g, [s * 5.2, -16, s * 10.6, -17.8, s * 5.8, -12], .5); sTone(g, skin, -17.8, -12); }
  else if (!full) for (const s of [-1, 1]) { sEll(g, s * 6.3, -13.5, .95, 1.35); sTone(g, skin, -14.8, -12.2, .4); }
  sEll(g, 0, -14.2, 6.4, 5.9); sTone(g, skin, -20.1, -8.3);
  if (skull) {
    for (const s of [-1, 1]) { sEll(g, s * 2.5, -13.9, 1.75, 2.05); sFlat(g, '#2b2036'); sEll(g, s * 2.5, -13.7, .55, .6); sFlat(g, o.dark || '#ff5a5a'); }
    sPoly(g, [0, -11.9, .6, -10.9, -.6, -10.9]); sFlat(g, '#2b2036');
    sLine(g, [-2.6, -9.7, 2.6, -9.7], '#6a6278', .35); for (let x = -1.8; x <= 1.8; x += 1.2) sLine(g, [x, -10.3, x, -9.1], '#6a6278', .3);
  } else if (!full) {
    sEyes(g, 0, -13.3, 2.5, 1.05, o.eye || '#2b2036', { angry: o.fierce, brow: ink(skin) });
    g.save(); g.globalAlpha = .3; g.fillStyle = '#ff6a6a'; for (const s of [-1, 1]) { sEll(g, s * 4.25, -11.3, 1.25, .75); g.fill(); } g.restore();
    g.beginPath(); g.arc(0, -11.5, .95, .5, 2.64); g.strokeStyle = ink(skin); g.lineWidth = .35; g.stroke();
    if (o.beard) { sBlob(g, [-5.2, -11.6, -4, -6.6, 0, -4.6, 4, -6.6, 5.2, -11.6, 2.6, -10, 0, -9.3, -2.6, -10]); sTone(g, o.beard, -11.6, -4.6); }
  }
  if (hair && !full && !skull) {      // 앞머리
    g.beginPath(); g.moveTo(-6.8, -13.3);
    if (o.hairStyle === 'spiky') { for (const [x, y] of [[-8.4, -17.4], [-5.7, -18.4], [-5.6, -22], [-2.4, -20.6], [.4, -23.4], [2.5, -20.6], [5.8, -21.8], [5.7, -18.4], [8.2, -17.2]]) g.lineTo(x, y); g.lineTo(6.8, -13.3); }
    else { g.bezierCurveTo(-7.6, -19.6, -3.7, -21.5, 0, -21.5); g.bezierCurveTo(3.7, -21.5, 7.6, -19.6, 6.8, -13.3); }
    g.lineTo(5.6, -14.6); g.quadraticCurveTo(3.9, -17.9, 2.2, -15.1); g.quadraticCurveTo(.3, -18.2, -1.5, -15.2); g.quadraticCurveTo(-3.6, -17.9, -5.6, -14.6); g.closePath();
    sTone(g, hair, -22, -13.3);
    g.save(); g.globalAlpha = .45; g.beginPath(); g.arc(-.4, -15.4, 4.7, 3.55, 4.6); g.strokeStyle = shade(hair, 1.5); g.lineWidth = .7; g.stroke(); g.restore();
  }
  // 머리 장식
  const plume = () => { sBlob(g, [-1, -21.2, .2, -25.6, 3.8, -25.8, 6, -22.4, 3.2, -23.2, 1.5, -20.9]); sTone(g, o.plume || '#e5484d', -25.8, -20.9); };
  if (has('helm')) {
    g.beginPath(); g.moveTo(-6.95, -13); g.bezierCurveTo(-7.7, -19.9, -3.7, -22, 0, -22); g.bezierCurveTo(3.7, -22, 7.7, -19.9, 6.95, -13);
    g.lineTo(6, -10.4); g.lineTo(4.4, -10.8); g.lineTo(4.9, -15.5); g.quadraticCurveTo(0, -17.4, -4.9, -15.5); g.lineTo(-4.4, -10.8); g.lineTo(-6, -10.4); g.closePath();
    sTone(g, metal, -22, -10.4);
    sPoly(g, [-.6, -16.7, .6, -16.7, .5, -12.4, -.5, -12.4], .25); sTone(g, metal, -16.7, -12.4, .35);
    sGloss(g, -3.1, -19.2, 2, .8, -.55, .5); plume();
  }
  if (full) {
    sEll(g, 0, -14.3, 6.75, 6.25); sTone(g, metal, -20.6, -8);
    sPoly(g, [-4.9, -15.6, 4.9, -15.6, 4.3, -12.3, -4.3, -12.3], 1); sFlat(g, '#17121f');
    const dk = o.dark || '#ff5a5a'; for (const s of [-1, 1]) { sGlow(g, s * 2.15, -13.9, 2.2, dk, .6); sEll(g, s * 2.15, -13.9, 1, .62); sFlat(g, dk); }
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
  if (has('circlet')) { g.beginPath(); g.moveTo(-6.3, -16.9); g.quadraticCurveTo(0, -19, 6.3, -16.9); g.strokeStyle = ink('#f0b541'); g.lineWidth = 1.5; g.stroke(); g.strokeStyle = '#f0c75a'; g.lineWidth = .8; g.stroke(); sEll(g, 0, -17.9, 1, 1); sTone(g, o.gem || '#59d0ff', -18.9, -16.9, .35); }
  if (has('hat')) {
    const hc = o.hat || '#5a3f8f';
    sEll(g, 0, -17.7, 9, 2.4); sTone(g, hc, -20.1, -15.3);
    g.beginPath(); g.moveTo(-5.7, -18.2); g.quadraticCurveTo(-4.2, -25.2, 4.8, -28.6); g.quadraticCurveTo(2.6, -25.6, 4.4, -23.6); g.quadraticCurveTo(5.6, -21.6, 5.7, -18.2); g.quadraticCurveTo(0, -16.3, -5.7, -18.2); g.closePath(); sTone(g, hc, -28.6, -17);
    g.beginPath(); g.moveTo(-5.5, -19.2); g.quadraticCurveTo(0, -17.3, 5.6, -19.2); g.strokeStyle = trim; g.lineWidth = 1.2; g.stroke();
    sEll(g, 0, -18.3, 1, .9); sFlat(g, '#ffe9a0', .3);
  }
  if (has('mitre')) {
    sPoly(g, [-4.9, -18.5, -5.5, -23.6, 0, -28.6, 5.5, -23.6, 4.9, -18.5], 1); sTone(g, cloth, -28.6, -18.5);
    sPoly(g, [-5, -19.9, 5, -19.9, 4.9, -18.5, -4.9, -18.5], .3); sFlat(g, trim, .3);
    sPoly(g, [-.6, -26, .6, -26, .6, -21, -.6, -21]); sFlat(g, trim); sPoly(g, [-2, -24.6, 2, -24.6, 2, -23.5, -2, -23.5]); sFlat(g, trim);
  }
  if (has('horns')) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 4, -18.9); g.quadraticCurveTo(s * 9.2, -19.4, s * 8.6, -24.8); g.quadraticCurveTo(s * 6.4, -21.2, s * 3, -20.6); g.closePath(); sTone(g, o.horn || '#e9dfc4', -24.8, -18.9); }
  if (has('crown')) { sPoly(g, [-3.7, -20.2, -4.1, -24, -2, -22.1, 0, -24.8, 2, -22.1, 4.1, -24, 3.7, -20.2], .3); sTone(g, '#f0c75a', -24.8, -20.2); sEll(g, 0, -21.4, .7, .7); sFlat(g, '#e5484d', .25); }
}
function softHumanoid(o, k) {
  k = k || 1;
  const tall = o.head && (o.head.includes('hat') || o.head.includes('mitre')), n = o.robe ? 1 : 3, fr = [];
  for (let f = 0; f < n; f++) fr.push(sprS(-13, tall ? -30.5 : -27.5, 13, 2.5, g => sChibi(g, o, f, false), k));
  return { fr, mode: o.robe ? 'one' : 'walk', h: (tall ? 27 : 22) * k, big: k > 1, face: [0, -14.4 * k, 7.6 * k] };
}

/* ---------- 기수 (옆모습 말 + 정면 상반신) ---------- */
function sRider(g, o, f) {
  const coat = o.coat || '#b88a5a', mane = o.mane || '#5a3d24', far = shade(coat, .76), saddle = o.saddle || '#8a2a3a';
  const legX = f ? [[-6.6, -7.9], [-3.6, -2.2], [2.6, 4.2], [5.6, 7.6]] : [[-5.6, -5.6], [-3.4, -3.4], [3.4, 3.4], [5.6, 5.6]];
  const legDraw = (i, col) => { const [x0, x1] = legX[i]; sLimb(g, x0, -5.2, x1, -1, 1.7, col); sEll(g, x1, -.6, 1.25, .85); sFlat(g, '#2a2230', .3); };
  g.beginPath(); g.moveTo(-8, -9.6); g.quadraticCurveTo(-13.6, -9.4, -12.6, -2.4); g.quadraticCurveTo(-10.6, -6.6, -7.6, -6.8); g.closePath(); sTone(g, mane, -9.6, -2.4);      // 꼬리
  legDraw(0, far); legDraw(2, far);
  sEll(g, -.6, -7.9, 8.3, 4.3); sTone(g, coat, -12.2, -3.6);
  sPoly(g, [4.6, -11, 8.2, -17.4, 11.6, -16.2, 9.2, -6.6], 1.6); sTone(g, coat, -17.4, -6.6);      // 목
  sEll(g, 11.7, -17.1, 3.6, 2.5, .5); sTone(g, coat, -19.6, -14.6);      // 머리
  sEll(g, 13.6, -15.7, 1.5, 1.2, .5); sTone(g, shade(coat, .82), -16.9, -14.5, .35);
  sPoly(g, [8.9, -19.2, 9.5, -22, 10.9, -19.6], .3); sTone(g, coat, -22, -19.2, .4);
  sEll(g, 11.3, -17.8, .55, .7); sFlat(g, o.heye || '#241b2e');
  sBlob(g, [8.4, -19.4, 5.4, -17.4, 3.2, -12, 5.2, -11.4, 7.4, -15.4]); sTone(g, mane, -19.4, -11.4);      // 갈기
  legDraw(1, coat); legDraw(3, coat);
  sPoly(g, [-4.8, -12.6, 3, -12.6, 3.6, -8.2, -5.2, -8.2], 1.2); sTone(g, saddle, -12.6, -8.2);
  sLine(g, [-1, -8.2, -1, -4.2], shade(saddle, .7), .7);
  g.save(); g.translate(-.9, -10.6); sChibi(g, o, 0, true); g.restore();
  sLimb(g, -.3, -11.4, .6, -7.2, 2.1, o.legs || '#4a4458'); sEll(g, 1.1, -6.3, 1.7, 1.1); sTone(g, o.boots || '#3d2f2a', -7.4, -5.2);
  // 창과 깃발
  const pn = o.pennant || '#e5484d';
  sLimb(g, 4.4, -12.4, 7.2, -31.6, .8, o.wood || '#8a5a34');
  sPoly(g, [7.5, -34.6, 8.6, -31.4, 7.2, -30.6, 6.1, -31.8]); sTone(g, '#dfe7f2', -34.6, -30.6, .45);
  g.beginPath(); g.moveTo(7.2, -30.2); g.quadraticCurveTo(10.6, -31.4, 13.6, -28.4); g.quadraticCurveTo(10.4, -27.6, 6.9, -26.6); g.closePath(); sTone(g, pn, -31, -26.6);
}
function softBig(o, res) {      // 지휘관 한 장을 화면 해상도에 맞춰 크게 굽는다 (전직 연출용)
  const tall = o.head && (o.head.includes('hat') || o.head.includes('mitre'));
  return o.rider ? sprS(-14.5, -36, 17, 2, g => sRider(g, o, 0), 1, res) : sprS(-13, tall ? -30.5 : -27.5, 13, 2.5, g => sChibi(g, o, 0, false), 1, res);
}
function softRider(o, k) {
  k = k || 1;
  const fr = [0, 1].map(f => sprS(-14.5, -36, 17, 2, g => sRider(g, o, f), k));
  return { fr, mode: 'ride', h: 31 * k, big: k > 1, face: [-.9 * k, -25 * k, 7.6 * k] };
}
