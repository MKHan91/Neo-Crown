// 전직 연출: 장면별로 멈춰 찍고, 누르면 닫히는지 본다. node test/evo.js [land]
const { open } = require('./lib');
const land = process.argv.includes('land');
(async () => {
  const t = await open(Object.assign({}, land ? { ctx: { viewport: { width: 800, height: 370 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } } : {}));
  const P = 'evo' + (land ? '-land' : '') + '-';
  await t.step('ready', async () => t.page.evaluate(() => { dbgParty(6, ['cav', 'mage']); G.s.cmd[0].tier = 1; G.s.cmd[1].tier = 1; refreshCmdUnits(); G.paused++; go('town', 22, 19); return { paused: G.paused, tier: G.s.cmd.map(c => c.tier) }; }));
  await t.sleep(300);
  await t.step('level is enough: grows on the spot', async () => {
    const r = await t.page.evaluate(() => {
      growCheck(); if (EVO.wait) evoStart(G.s.cmd[0], 1, true); EVO.wait = false; cancelAnimationFrame(EVO.raf);      // 자동 진행을 멈추고 장면별로 넘긴다
      return { on: EVO.on, hidden: document.getElementById('evo').hidden, paused: G.paused, tier: G.s.cmd.map(c => c.tier), gold: G.s.gold, u: +EVO.u.toFixed(2), A: [EVO.A.c.width, EVO.A.c.height], calm: EVO.calm };
    });
    if (!r.on) throw new Error(JSON.stringify(r)); return r;
  });
  const to = async (sec) => t.page.evaluate((sec) => { while (EVO.t < sec - 1e-6) evoStep(Math.min(.02, sec - EVO.t)); return +EVO.t.toFixed(2); }, sec);
  for (const [sec, name] of [[0.55, '1-charge'], [1.05, '2-charge-end'], [1.2, '3-flash'], [1.45, '4-reveal']]) { await to(sec); await t.shot(P + name); }
  await to(2.3); await t.sleep(1100); await t.shot(P + '5-settled');
  await t.step('texts + closable', async () => t.page.evaluate(() => ({ cls: document.getElementById('evo').className, name: document.getElementById('evo-name').textContent, from: document.getElementById('evo-from').textContent, to: document.getElementById('evo-to').textContent, gain: document.getElementById('evo-gain').textContent, canClose: EVO.canClose })));
  await t.step('key is swallowed, tap closes', async () => {
    await t.page.keyboard.press('m'); const mid = await t.page.evaluate(() => ({ on: EVO.on, modals: UI.stack.length }));
    await t.page.tap('#evo'); await t.sleep(450);
    const r = await t.page.evaluate(() => ({ on: EVO.on, hidden: document.getElementById('evo').hidden, paused: G.paused, modals: UI.stack.length, face: HUD.faceKey }));
    if (!mid.on || mid.modals || r.on || !r.hidden || r.paused !== 1) throw new Error(JSON.stringify([mid, r])); return [mid, r];
  });
  await t.step('second commander, real time', async () => {
    await t.page.evaluate(() => { G.paused = 0; });      // 멈춤이 풀리면 두 번째 사람도 저절로
    await t.sleep(2300); await t.shot(P + '6-live');
    const a = await t.page.evaluate(() => ({ t: +EVO.t.toFixed(2), on: EVO.on, swapped: EVO.swapped, sparks: EVO.sparks.length }));
    await t.sleep(900); await t.page.keyboard.press('Enter'); await t.sleep(450);
    const b = await t.page.evaluate(() => ({ on: EVO.on, paused: G.paused, tier: G.s.cmd.map(c => c.tier) })); if (!a.on || b.on || b.paused || b.tier.join() !== '2,2') throw new Error(JSON.stringify(b)); return [a, b];
  });
  await t.done();
})();
