// 일러스트풍 스프라이트를 한 장에 늘어놓고 눈으로 본다: node test/softsheet.js <세트> (mon|cmd|obj|icon)
const { open } = require('./lib');
const which = process.argv[2] || 'mon';
(async () => {
  const t = await open({ ctx: { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false } });
  const info = await t.page.evaluate((which) => {
    const Z = 4;      // 화면 배율(아트 1px = 4px)
    const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 900; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:999;image-rendering:auto;width:1280px;height:900px';
    document.body.append(cv); const g = cv.getContext('2d');
    const bg = which === 'obj' ? '#6aae58' : '#7fbf6a'; g.fillStyle = bg; g.fillRect(0, 0, 1280, 900); g.fillStyle = '#4b4658'; g.fillRect(0, 600, 1280, 300);
    let x = 40, y = 150, rowH = 0; const out = [];
    const put = (sp, label) => {
      if (!sp) { out.push('MISSING ' + label); return; }
      const w = sp.w * Z, h = sp.h * Z;
      if (x + w > 1260) { x = 40; y += rowH + 30; rowH = 0; }
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x + sp.ax * Z, y, Math.min(w * .3, 30), 5, 0, 0, 7); g.fill();
      g.drawImage(sp.c, x, y - sp.ay * Z, w, h);
      g.fillStyle = '#fff'; g.font = '11px sans-serif'; g.fillText(label, x, y + 22);
      x += w + 6; rowH = Math.max(rowH, h);
    };
    try {
      if (which === 'mon') { for (const id of Object.keys(SMDEF).concat(Object.keys(SLOOK))) { const sp = softMon(id); const k = sp.big ? .5 : 1; const f = sp.fr[0]; put(k === 1 ? f : { c: f.c, w: f.w * k, h: f.h * k, ax: f.ax * k, ay: f.ay * k }, id); } }
      if (which === 'mon2') { for (const id of ['bee', 'bat', 'moth', 'wisp', 'wolf', 'gobS', 'skelR']) { const sp = softMon(id); sp.fr.forEach((f, i) => put(f, id + i)); } for (const k of ['ember', 'dew', 'pebble']) softPet(k).forEach((s, i) => put(s, k + (i + 1))); for (const id of Object.keys(SNPC)) put(softNpc(id).fr[0], id); for (const id of ['kingblob', 'garg', 'wolfking', 'cgolem', 'gtoad', 'marshlord', 'gobchief', 'wraith', 'darklord']) { const f = softMon(id).fr[0]; put({ c: f.c, w: f.w * .62, h: f.h * .62, ax: f.ax * .62, ay: f.ay * .62 }, id); } }
      if (which === 'cmd') { for (const cls of ['inf', 'pike', 'cav', 'arc', 'mage', 'priest']) for (let tier = 1; tier <= 5; tier++) put(softCmd(cls, tier).fr[0], cls + tier); }
      if (which === 'obj') { const O = buildSoftSprites().obj; for (const k of OBJ_KEYS) { let sp = O[k]; if (sp && sp.length) sp = sp[0]; const big = sp && sp.w > 40; put(big ? { c: sp.c, w: sp.w * .6, h: sp.h * .6, ax: sp.ax * .6, ay: sp.ay * .6 } : sp, k); } }
      if (which === 'icon') { const I = buildSoftSprites().icon; for (const k of ICON_KEYS) { const sp = I[k]; put(sp ? { c: sp.c, w: sp.w * 1.6, h: sp.h * 1.6, ax: 0, ay: sp.h * 1.6 } : null, k); } }
    } catch (e) { out.push('ERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
    return out;
  }, which);
  console.log(JSON.stringify(info));
  await t.shot('soft-' + which);
  await t.done();
})();
