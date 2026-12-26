// '움직임 줄이기'를 켠 기기: 번쩍임과 흔들림 없이 결과만 보여 주는지
const { open } = require('./lib');
(async () => {
  const t = await open({ ctx: { viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' } });
  await t.step('calm', async () => {
    const r = await t.page.evaluate(async () => { await Promise.all(['priest2', 'priest3'].map(artFetch)); dbgParty(16, ['priest']); G.s.cmd[0].tier = 2; refreshCmdUnits(); go('town', 22, 19); uiNpc('trainer'); [...document.querySelectorAll('.modal .m-body button')].find(x => x.textContent === '전직' && !x.disabled).click(); return { calm: EVO.calm, t: +EVO.t.toFixed(2), swapped: EVO.swapped, sparks: EVO.sparks.length }; });
    await t.sleep(700);
    const r2 = await t.page.evaluate(() => { const px = EVO.g.getImageData(4, 4, 1, 1).data; return { cls: document.getElementById('evo').className, corner: [px[0], px[1], px[2]], sparks: EVO.sparks.length, to: document.getElementById('evo-to').textContent, gain: document.getElementById('evo-gain').textContent, titleOpacity: getComputedStyle(document.querySelector('.evo-title')).opacity }; });
    if (!r.calm || r2.sparks || r2.corner[0] > 80) throw new Error(JSON.stringify([r, r2])); return [r, r2];
  });
  await t.shot('evo-calm');
  await t.step('close', async () => { await t.sleep(600); await t.page.tap('#evo'); await t.sleep(400); return t.page.evaluate(() => ({ on: EVO.on, paused: G.paused })); });
  await t.done();
})();
