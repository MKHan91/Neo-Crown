// 부팅 시간 재기: 스프라이트 굽기, 타이틀 그리기, 첫 지도 만들기
const { open } = require('./lib');
(async () => {
  const t = await open();
  const r = await t.page.evaluate(() => {
    const m = (fn) => { const a = performance.now(); fn(); return +(performance.now() - a).toFixed(1); };
    const out = {};
    out.buildSprites = m(() => buildSprites());
    out.paintTitleBg = m(() => paintTitleBg());
    out.hudRebuild = m(() => { try { hudRebuild(); } catch (e) { } });
    out.resize = m(() => resize());
    const nav = performance.getEntriesByType('navigation')[0];
    out.domContentLoaded = nav ? Math.round(nav.domContentLoadedEventEnd) : null;
    return out;
  });
  console.log(JSON.stringify(r));
  const r2 = await t.page.evaluate(() => { const a = performance.now(); dbgParty(1, ['inf']); const b = performance.now(); const a2 = performance.now(); go('meadow', 6, 18); const b2 = performance.now(); const a3 = performance.now(); render(); const b3 = performance.now(); return { startGame_town: +(b - a).toFixed(1), enter_meadow: +(b2 - a2).toFixed(1), render: +(b3 - a3).toFixed(1) }; });
  console.log(JSON.stringify(r2));
  await t.done();
})();
