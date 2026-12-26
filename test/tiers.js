// 병종 6 × 전직 12단의 모습을 한 장에 늘어놓고 눈으로 본다: node test/tiers.js [배율]
const { open } = require('./lib');
(async () => {
  const k = +process.argv[2] || 2.6;
  const t = await open({ ctx: { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, isMobile: false, hasTouch: false } });
  const { page, shot, sleep } = t;
  await page.evaluate((k) => {
    const cv = document.createElement('canvas'), W0 = 1280, H0 = 900, d = 2; cv.width = W0 * d; cv.height = H0 * d;
    cv.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:900px;z-index:9999;background:#5c8a58';
    document.body.append(cv); const g = cv.getContext('2d'); g.scale(d, d);
    g.fillStyle = '#4c5a48'; g.fillRect(0, 450, W0, 450);
    g.font = '11px sans-serif'; g.textAlign = 'center';
    CLASS_ORDER.forEach((cls, r) => {
      for (let tier = 1; tier <= 12; tier++) {
        const sp = cmdSprite(cls, tier), f = sp.fr[0], x = 60 + (tier - 1) * 104, y = 120 + r * 148;
        g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y + 1, 14 * k / 2.6, 4, 0, 0, 7); g.fill();
        g.drawImage(f.c, x - f.ax * k, y - f.ay * k, f.w * k, f.h * k);
        g.fillStyle = '#fff'; g.fillText(tier + ' ' + CLASSES[cls].tiers[tier - 1], x, y + 16);
      }
    });
  }, k);
  await sleep(300); await shot('tiers');
  await t.done();
})();
