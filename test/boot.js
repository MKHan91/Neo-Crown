// 부팅 시간 재기: 그림 굽기, 타이틀 그리기, 첫 지도 만들기 (헤드리스 기준이라 실제 기기와는 다르다)
const { open } = require('./lib');
(async () => {
  const t = await open();
  const r = await t.page.evaluate(() => {
    const m = (fn) => { const a = performance.now(); fn(); return +(performance.now() - a).toFixed(1); };
    const out = {};
    out.buildSprites = m(() => buildSoftSprites());
    out.paintTitle = m(() => paintTitleBg());
    out.resize = m(() => resize());
    const nav = performance.getEntriesByType('navigation')[0];
    out.domContentLoaded = nav ? Math.round(nav.domContentLoadedEventEnd) : null;
    out.startGame_town = m(() => dbgParty(1, ['inf']));
    out.enter_meadow = m(() => go('meadow', 6, 18));
    out.firstRender = m(() => render());
    out.allTierLooks = m(() => { for (const c in CLASSES) for (let k = 1; k <= NT; k++) cmdSprite(c, k); });
    return out;
  });
  console.log(JSON.stringify(r));
  await t.done();
})();
