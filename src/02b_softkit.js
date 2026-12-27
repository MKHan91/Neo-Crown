/* ================= 02b soft kit · 그림 도구 =================
   곡선·그라데이션으로 그린다. 좌표 단위는 "아트 px"(타일 = 16)이고,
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
const FRM = { m: new Map(), n: 0, max: 64e6 };      // 구운 동작 그림 전체. 64MB 를 넘으면 오래 안 쓴 것부터 버린다(다시 필요하면 다시 굽는다)
function frameOf(cache, key, bake) {
  let f = cache[key]; if (f) { FRM.m.delete(f); FRM.m.set(f, cache); return f; }
  f = cache[key] = bake(); f.key = key; f.n = f.c.width * f.c.height * 4; FRM.m.set(f, cache); FRM.n += f.n;
  for (const [o, c] of FRM.m) { if (FRM.n <= FRM.max || o === f) break; FRM.m.delete(o); FRM.n -= o.n; if (c[o.key] === o) delete c[o.key]; }
  return f;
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
function sGlow(g, x, y, r, col, a) {      // 색마다 한 번 구워 두고 늘려 쓴다: 프레임마다 그라데이션을 만들면 휴대폰에서 느리다
  if (r <= 0) return; const s = vSpr('s' + col, 64, 64, q => { const gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, rgba(col, 1)); gr.addColorStop(1, rgba(col, 0)); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); });
  const al = g.globalAlpha; g.globalAlpha = al * (a == null ? .7 : a); g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalAlpha = al;
}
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
