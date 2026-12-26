// 그림체별 화면 훑어보기: node test/softlook.js [soft|pixel] [set]
const { open } = require('./lib');
const gfx = process.argv[2] || 'soft', set = process.argv[3] || 'a';
(async () => {
  const t = await open({ gfx });
  const P = gfx === 'soft' ? 'sl-' : 'px-';
  if (set === 'a') {
    await t.shot(P + '01-title');
    await t.step('create', async () => { await t.page.tap('#btn-new'); await t.sleep(400); });
    await t.shot(P + '02-create');
    await t.step('start', async () => { await t.page.tap('#btn-start'); await t.sleep(700); await t.page.evaluate(() => { while (UI.stack.length) closeModal(); }); await t.sleep(500); });
    await t.shot(P + '03-town');
    await t.step('party', async () => t.page.evaluate(() => dbgParty(8, ['inf', 'arc', 'mage'], { petActive: 0, pets: [{ kind: 'ember', lv: 6, exp: 0 }] })));
    await t.step('meadow', async () => { await t.page.evaluate(() => { go('meadow', 8, 18); toggleAuto(); sim(14); }); await t.sleep(500); });
    await t.shot(P + '04-meadow');
    await t.step('menu', async () => { await t.page.evaluate(() => { W.auto = false; while (UI.stack.length) closeModal(); openMenu('cmd'); }); await t.sleep(400); });
    await t.shot(P + '05-menu');
    await t.step('bag', async () => { await t.page.evaluate(() => { closeModal(); openMenu('bag'); }); await t.sleep(400); });
    await t.shot(P + '06-bag');
  } else {
    await t.step('party', async () => t.page.evaluate(() => dbgParty(26, ['cav', 'priest', 'pike', 'mage'], { petActive: 0, pets: [{ kind: 'dew', lv: 14, exp: 0 }], flags: { s1: 1, s2: 1, s3: 1 } })));
    for (const [z, x, y] of [['forest', 10, 20], ['mine', 8, 32], ['marsh', 8, 20], ['citadel', 20, 30]]) {
      await t.step(z, async () => { await t.page.evaluate(([z, x, y]) => { W.auto = false; go(z, x, y); toggleAuto(); sim(10); }, [z, x, y]); await t.sleep(500); return t.page.evaluate(() => snap()); });
      await t.shot(P + '1-' + z);
    }
    await t.step('scenario', async () => { await t.page.evaluate(() => { W.auto = false; while (UI.stack.length) closeModal(); startScenario('s2'); }); await t.sleep(900); await t.page.evaluate(() => { while (UI.stack.length) closeModal(); toggleAuto(); sim(6); }); await t.sleep(500); });
    await t.shot(P + '2-scn');
  }
  await t.done();
})();
