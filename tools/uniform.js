// 교복 차림 주인공: 보병 1단 그림의 얼굴에 교복 몸을 그려 붙이고 표정 여덟을 만든다 → art/uni.webp 와 meta.json 의 uni
// Gemini 로 뽑은 교복 표정 시트(가로 4 × 세로 2)가 생기면 이 파일 대신 그 시트를 쓴다. node tools/uniform.js
const path = require('path'), fs = require('fs'), ENV = require('../test/env'), { chromium } = ENV.playwright(), ART = path.join(__dirname, '..', 'art');
const FACES = ['calm', 'smile', 'sad', 'wow', 'scared', 'shut', 'brave', 'blush'];
(async () => {
  const meta = JSON.parse(fs.readFileSync(path.join(ART, 'meta.json'), 'utf8')), src = 'data:image/webp;base64,' + fs.readFileSync(path.join(ART, 'inf1.webp')).toString('base64');
  const b = await chromium.launch({ executablePath: ENV.chrome, headless: true, args: ['--no-sandbox'] }), p = await b.newPage();
  const out = await p.evaluate(async ([src, q, FACES]) => {
    const im = new Image(); im.src = src; await im.decode(); const W = 190, H = 334, K = 4, DX = 0, INK = '#1d1626', SK = '#f8d2ae';
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const sheet = mk((W + 2) * FACES.length, H), sg = sheet.getContext('2d'); sg.imageSmoothingQuality = 'high';
    FACES.forEach((face, n) => {
      const c = mk(W * K, H * K), g = c.getContext('2d'); g.scale(K, K); g.lineJoin = g.lineCap = 'round'; g.imageSmoothingQuality = 'high'; const X = 8; g.translate(X, 0);
      const P = (pts, col, dark, lw) => {      // pts: 부드러운 닫힌 곡선(점 사이는 이차 곡선), 왼쪽 위에서 빛
        g.beginPath(); for (const [op, ...a] of pts) g[op](...a); g.closePath(); const bx = P.b; const gr = g.createLinearGradient(bx[0], bx[1], bx[2], bx[3]); gr.addColorStop(0, col); gr.addColorStop(1, dark || col); g.fillStyle = gr; g.fill(); if (lw !== 0) { g.strokeStyle = INK; g.lineWidth = lw || 2; g.stroke(); }
      };
      const box = (...b) => { P.b = b; }, M = 'moveTo', L = 'lineTo', Q = 'quadraticCurveTo', C = 'bezierCurveTo', line = (pts, col, w) => { g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
      const NAVY = '#3a4a78', NAVY2 = '#222c4e', GREY = '#7d8291', GREY2 = '#4f5464', up = face === 'scared' || face === 'shut';
      // 다리와 구두
      box(100, 200, 132, 306); P([[M, 95, 196], [L, 127, 196], [Q, 131, 250, 131, 306], [Q, 118, 311, 105, 307], [Q, 104, 250, 95, 222]], GREY, GREY2); box(58, 200, 90, 306); P([[M, 61, 196], [L, 97, 196], [Q, 95, 230, 82, 268], [Q, 78, 290, 76, 308], [Q, 62, 313, 49, 308], [Q, 52, 250, 61, 196]], GREY, GREY2);
      line([111, 214, 116, 258, 117, 304], 'rgba(40,42,58,.45)', 1.4); line([74, 214, 68, 260, 62, 304], 'rgba(40,42,58,.45)', 1.4); line([98, 214, 92, 236, 84, 262], 'rgba(30,30,46,.55)', 2); line([121, 262, 126, 268, 130, 266], 'rgba(40,42,58,.4)', 1.2); line([54, 276, 60, 281, 68, 278], 'rgba(40,42,58,.4)', 1.2);
      for (const [x, y] of [[104, 302], [47, 304]]) { box(x, y, x + 10, y + 26); P([[M, x + 2, y + 3], [Q, x + 14, y + 8, x + 28, y + 3], [Q, x + 30, y + 10, x + 41, y + 14], [Q, x + 46, y + 23, x + 38, y + 25], [L, x + 2, y + 25], [Q, x - 3, y + 14, x + 2, y + 3]], '#6b4433', '#3b2620'); line([x + 1, y + 21.5, x + 41, y + 21.5], '#231613', 2.2); line([x + 25, y + 9, x + 29, y + 13, x + 35, y + 13], 'rgba(255,225,200,.35)', 1.5); }
      // 뒤쪽 팔(화면 오른쪽)
      const arm = (s, f) => { if (up) return; const m = v => f ? 186 - v : v; box(m(40), 116, m(66), 196);
        P([[M, m(56), 113], [C, m(42), 118, m(38), 140, m(36), 160], [Q, m(33), 180, m(33), 193], [Q, m(42), 199, m(54), 195], [Q, m(56), 176, m(61), 160], [Q, m(66), 140, m(66), 124]], NAVY, NAVY2); box(m(36), 190, m(50), 214); P([[M, m(36), 194], [Q, m(33), 204, m(37), 212], [Q, m(42), 218, m(49), 212], [Q, m(54), 204, m(52), 195]], SK, '#e0a888', 1.8); line([m(34), 190, m(43), 195, m(53), 191], '#ffffff', 2.6); line([m(41), 206, m(41), 212], 'rgba(120,60,50,.5)', 1.2); line([m(46), 206, m(46), 212], 'rgba(120,60,50,.5)', 1.2); line([m(44), 148, m(50), 152, m(58), 148], 'rgba(14,18,40,.55)', 1.4); line([m(41), 170, m(47), 173, m(55), 170], 'rgba(14,18,40,.4)', 1.3); };
      arm(0, true);
      // 셔츠와 넥타이, 재킷
      box(80, 104, 110, 170); P([[M, 74, 104], [L, 118, 104], [L, 112, 172], [L, 86, 172]], '#ffffff', '#cfd3e2', 0); g.save();
      box(94, 116, 104, 168); P([[M, 93, 122], [L, 103, 122], [L, 107, 158], [L, 100, 169], [L, 92, 159]], '#d8404a', '#8f1f30', 1.6); g.restore();
      const jacket = (pts, d) => { box(...d); P(pts, NAVY, NAVY2); };
      jacket([[M, 74, 104], [Q, 56, 108, 50, 122], [Q, 56, 160, 55, 204], [Q, 76, 211, 100, 207], [L, 99, 164], [Q, 84, 136, 78, 110]], [56, 110, 98, 206]); jacket([[M, 113, 104], [Q, 129, 108, 137, 121], [Q, 131, 160, 134, 202], [Q, 118, 210, 98, 208], [L, 99, 164], [Q, 109, 136, 114, 112]], [104, 110, 140, 206]);
      for (const [pts, d] of [[[[M, 76, 107], [L, 66, 122], [L, 74, 126], [L, 71, 132], [L, 98, 163], [Q, 85, 138, 79, 112]], [68, 110, 92, 160]], [[[M, 113, 107], [L, 124, 121], [L, 117, 126], [L, 121, 131], [L, 99, 163], [Q, 109, 138, 112, 113]], [104, 110, 122, 160]]]) { box(...d); P(pts, '#4a5c90', '#2b3760', 1.7); }
      line([62, 176, 72, 180, 84, 178], 'rgba(14,18,40,.75)', 1.8); line([112, 178, 121, 179, 128, 176], 'rgba(14,18,40,.75)', 1.8); line([60, 138, 63, 160, 61, 186], 'rgba(14,18,40,.4)', 1.6); line([128, 140, 125, 160, 127, 186], 'rgba(14,18,40,.4)', 1.6); line([90, 186, 96, 192, 99, 204], 'rgba(14,18,40,.4)', 1.4);
      for (const y of [168, 184]) { g.beginPath(); g.arc(103, y, 2.5, 0, 7); g.fillStyle = '#e9bd52'; g.fill(); g.strokeStyle = '#6a4a1c'; g.lineWidth = 1; g.stroke(); } box(118, 138, 126, 150); P([[M, 117, 138], [L, 126, 138], [Q, 126, 146, 121.5, 149], [Q, 117, 146, 117, 138]], '#f0c75a', '#b9872e', 1.2);
      arm(1, false);
      if (up) for (const f of [true, false]) {      // 두 주먹을 가슴 앞에 모은다
        const m = v => f ? 187 - v : v; box(m(44), 116, m(84), 176); P([[M, m(58), 113], [C, m(42), 118, m(38), 142, m(42), 164], [Q, m(47), 176, m(60), 172], [L, m(88), 151], [Q, m(86), 142, m(79), 138], [L, m(62), 148], [Q, m(68), 134, m(68), 122]], NAVY, NAVY2); line([m(80), 138, m(87), 144, m(88), 151], '#ffffff', 2.8); box(m(80), 134, m(94), 152); P([[M, m(82), 138], [Q, m(86), 130, m(93), 133], [Q, m(97), 142, m(93), 149], [Q, m(88), 153, m(85), 148]], SK, '#e0a888', 1.8); line([m(88), 137, m(94), 138], 'rgba(120,60,50,.5)', 1.1); line([m(88), 141.5, m(95), 142.5], 'rgba(120,60,50,.5)', 1.1);
      }
      // 머리: 목까지만 오려 온다
      g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(196, 0); g.lineTo(196, 100); g.lineTo(112, 100); g.quadraticCurveTo(110, 108, 101, 121); g.quadraticCurveTo(86, 114, 79, 102); g.lineTo(76, 94); g.lineTo(0, 94); g.closePath(); g.clip(); g.drawImage(im, q[0], q[1], q[2], q[3], DX, 0, q[2], q[3]); g.restore();
      // 셔츠 깃
      box(76, 98, 96, 122); P([[M, 78, 97], [L, 73, 107], [L, 84, 124], [L, 98, 119], [Q, 86, 112, 78, 97]], '#ffffff', '#d5d9e8', 1.7); box(100, 98, 116, 122); P([[M, 112, 98], [L, 118, 107], [L, 111, 123], [L, 98, 119], [Q, 108, 111, 112, 98]], '#ffffff', '#d5d9e8', 1.7); box(94, 117, 103, 127); P([[M, 93.5, 118.5], [L, 102.5, 118.5], [L, 101.5, 127], [L, 95, 127]], '#d8404a', '#a02838', 1.5);
      // 표정: 눈썹과 입을 지우고 다시 그린다
      const wipe = (x, y, w, h, r) => { g.save(); g.translate(x, y); g.rotate(r || 0); g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 7); g.fillStyle = SK; g.filter = 'blur(' + K * .35 + 'px)'; g.fill(); g.restore(); }, BR = '#2c232c';
      const mouth = () => wipe(106, 87.3, 6.6, 1.9), brows = (l, r) => { wipe(96.4, 57.2, 7.6, 2.4, .28); wipe(122.6, 57.6, 5.4, 2.2, -.36); for (const a of [l, r]) { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[2], a[3], a[4], a[5]); g.strokeStyle = BR; g.lineWidth = 2.1; g.stroke(); } };
      const soft = [[88.5, 57.4, 95, 54.2, 102, 56.4], [117.6, 56.4, 122.6, 54, 127.4, 56.6]], worry = [[88, 59.6, 94, 55.2, 102.4, 54.4], [117, 54.2, 123, 55, 127.8, 59.2]], high = [[88, 54.6, 95, 50.6, 102, 53.4], [117.4, 53.2, 122.8, 50.8, 127.6, 54]];
      const lip = (a, w) => line(a, '#7a3a34', w || 1.5), cheek = al => { for (const x of [88, 123]) { const r = g.createRadialGradient(x, 80, 0, x, 80, 8); r.addColorStop(0, 'rgba(255,96,96,' + al + ')'); r.addColorStop(1, 'rgba(255,96,96,0)'); g.fillStyle = r; g.fillRect(x - 9, 71, 18, 18); } }, open = (w, h) => { g.beginPath(); g.ellipse(106, 88, w, h, 0, 0, 7); g.fillStyle = '#7a2430'; g.fill(); g.strokeStyle = '#4a1a22'; g.lineWidth = 1.1; g.stroke(); g.beginPath(); g.ellipse(106, 88 + h * .5, w * .6, h * .36, 0, 0, 7); g.fillStyle = '#e07a7a'; g.fill(); };
      const drop = () => { g.beginPath(); g.moveTo(133, 52); g.quadraticCurveTo(137.4, 59, 133.4, 61); g.quadraticCurveTo(129.4, 59.4, 133, 52); g.fillStyle = '#bfe6ff'; g.fill(); g.strokeStyle = '#5a9ac8'; g.lineWidth = .8; g.stroke(); };
      if (face === 'calm') brows(...soft);
      else if (face === 'smile') { brows(...soft); mouth(); lip([101, 86.2, 106.4, 90.6, 111.6, 86]); cheek(.18); }
      else if (face === 'sad') { brows(...worry); mouth(); lip([101.6, 89, 106, 85.6, 110.6, 88.8]); }
      else if (face === 'wow') { brows(...high); mouth(); open(3.6, 4.6); }
      else if (face === 'scared') { brows(...worry); mouth(); g.beginPath(); g.moveTo(100.6, 88); g.quadraticCurveTo(102.4, 85.4, 104.4, 87.6); g.quadraticCurveTo(106.4, 90, 108.4, 87.4); g.quadraticCurveTo(110, 85.6, 111.6, 87.8); g.strokeStyle = '#7a3a34'; g.lineWidth = 1.5; g.stroke(); drop(); }
      else if (face === 'shut') { brows(...worry); for (const [x, y, w] of [[94.2, 66.6, 9.4], [120.4, 66.6, 6.6]]) wipe(x, y, w, 7.4); for (const [a, b, c2, d] of [[86, 66.6, 102.4, 67.6], [115, 67.6, 126.6, 66.4]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c2) / 2, b + 5, c2, d); g.strokeStyle = BR; g.lineWidth = 2; g.stroke(); } mouth(); lip([101.4, 88.6, 106, 86, 110.8, 88.4], 1.7); drop(); }
      else if (face === 'blush') { brows(...worry); mouth(); lip([102, 87, 105, 89.4, 109.6, 87]); cheek(.5); for (const x of [86, 121]) for (let i = 0; i < 3; i++) line([x + i * 2.6, 81.4, x + 1.6 + i * 2.6, 78.4], 'rgba(214,70,80,.6)', .9); }
      sg.drawImage(c, n * (W + 2), 0, W, H);
    });
    return { url: sheet.toDataURL('image/webp', .92), W, H };
  }, [src, meta.inf1.f.idle, FACES]);
  await b.close(); fs.writeFileSync(path.join(ART, 'uni.webp'), Buffer.from(out.url.split(',')[1], 'base64'));
  const q = meta.inf1.f.idle; meta.uni = { h: meta.inf1.h, face: meta.inf1.face, f: Object.fromEntries(FACES.map((k, i) => [k === 'calm' ? 'idle' : k, [i * (out.W + 2), 0, out.W, out.H, q[4] + 8, q[5], q[6]]])) };
  fs.writeFileSync(path.join(ART, 'meta.json'), JSON.stringify(meta)); console.log('uni', FACES.length);
})();
