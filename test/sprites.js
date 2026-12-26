// 모든 스프라이트를 한 장에 펼쳐서 본다
const { open } = require('./lib');
(async () => {
  const T = await open({ ctx: { viewport: { width: 1180, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false } }), { page } = T;
  await page.evaluate(() => {
    document.body.innerHTML = ''; document.body.style.cssText = 'overflow:auto;background:#3a6b3a;margin:0';
    const cv = document.createElement('canvas'); cv.width = 1180; cv.height = 900; cv.style.cssText = 'image-rendering:pixelated;display:block'; document.body.append(cv);
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#4f8f4a'; g.fillRect(0, 0, 1180, 900); g.fillStyle = '#3d4156'; g.fillRect(0, 470, 1180, 430);
    const K = 3; let x = 10, y = 10, rowH = 0;
    const put = (s, label) => { if (x + s.w * K > 1170) { x = 10; y += rowH + 16; rowH = 0; } g.drawImage(s.c, x, y, s.w * K, s.h * K); if (label) { g.fillStyle = '#fff'; g.font = '10px sans-serif'; g.fillText(label, x, y + s.h * K + 10); } x += s.w * K + 8; rowH = Math.max(rowH, s.h * K); };
    for (const c of CLASS_ORDER) for (let t = 1; t <= 5; t++) put(cmdSprite(c, t).fr[0], c + t);
    x = 10; y += rowH + 16; rowH = 0;
    for (const id in G.spr.mon) { const sp = G.spr.mon[id]; const k = sp.big ? 0.5 : 1; const s = sp.fr[0]; if (x + s.w * K * k > 1170) { x = 10; y += rowH + 16; rowH = 0; } g.drawImage(s.c, x, y, s.w * K * k, s.h * K * k); g.fillStyle = '#fff'; g.font = '10px sans-serif'; g.fillText(id, x, y + s.h * K * k + 10); x += s.w * K * k + 8; rowH = Math.max(rowH, s.h * K * k); }
    x = 10; y += rowH + 16; rowH = 0;
    for (const id in G.spr.npc) put(G.spr.npc[id].fr[0], id);
    for (const k in G.spr.pet) G.spr.pet[k].forEach((s, i) => put(s, k + (i + 1)));
    for (const k in G.spr.icon) put(G.spr.icon[k], '');
    x = 10; y += rowH + 16; rowH = 0;
    for (const k in G.spr.obj) { let s = G.spr.obj[k]; if (s.length) s = s[0]; if (k.startsWith('house')) continue; put(s, k); }
    x = 10; y += rowH + 16; rowH = 0;
    for (const k in G.spr.obj) if (k.startsWith('house')) { const s = G.spr.obj[k]; g.drawImage(s.c, x, y, s.w * 2, s.h * 2); x += s.w * 2 + 8; }
    // 걷는 프레임
    const w = cmdSprite('inf', 3).fr, r = cmdSprite('cav', 2).fr; [w[1], w[2], r[0], r[1], G.spr.mon.wolf.fr[1], G.spr.mon.bee.fr[1], G.spr.mon.bat.fr[1]].forEach(s => { g.drawImage(s.c, x, y, s.w * 2, s.h * 2); x += s.w * 2 + 6; });
  });
  await T.sleep(200); await T.shot('50_sprites'); await T.done();
})();
