// 설정에서 그림체를 바꿔 본다: 일러스트 → 도트 → 일러스트, 그리고 다시 열었을 때 기억하는지
const { open } = require('./lib');
(async () => {
  const t = await open();
  const st = () => t.page.evaluate(() => ({ gfx: G.gfx, attr: document.documentElement.dataset.gfx, softUnits: W.units.filter(u => u.spr && u.spr.fr[0].soft).length, pixUnits: W.units.filter(u => u.spr && !u.spr.fr[0].soft).length, ground: !!(W.map && W.map.ground), groundS: !!(W.map && W.map.groundS), townG: [!!getMap('town').ground, !!getMap('town').groundS], S: +R.S.toFixed(2), potIcon: document.querySelector('#btn-hp canvas').width, stored: localStorage.getItem('dawn-commander.gfx') }));
  await t.step('start in soft', async () => { await t.page.evaluate(() => { dbgParty(10, ['cav', 'mage'], { petActive: 0, pets: [{ kind: 'pebble', lv: 12, exp: 0 }] }); go('meadow', 10, 18); toggleAuto(); sim(8); W.auto = false; }); await t.sleep(300); return st(); });
  await t.step('switch to pixel in settings', async () => {
    await t.page.evaluate(() => { while (UI.stack.length) closeModal(); openMenu('sys'); }); await t.sleep(300);
    await t.shot('tg-0-settings');
    await t.page.evaluate(() => { [...document.querySelectorAll('.modal button')].find(b => b.textContent === '도트').click(); }); await t.sleep(500);
    const r = await st(); if (r.gfx !== 'pixel' || r.softUnits || !r.ground || r.groundS || r.stored !== 'pixel') throw new Error('not fully pixel: ' + JSON.stringify(r)); return r;
  });
  await t.shot('tg-1-settings-pixel');
  await t.step('play in pixel', async () => { await t.page.evaluate(() => { while (UI.stack.length) closeModal(); toggleAuto(); sim(6); W.auto = false; }); await t.sleep(400); return t.page.evaluate(() => snap()); });
  await t.shot('tg-2-pixel-field');
  await t.step('back to soft', async () => {
    await t.page.evaluate(() => { openMenu('sys'); }); await t.sleep(200);
    await t.page.evaluate(() => { [...document.querySelectorAll('.modal button')].find(b => b.textContent === '일러스트').click(); }); await t.sleep(500);
    const r = await st(); if (r.gfx !== 'soft' || r.pixUnits || r.ground || !r.groundS || r.stored !== 'soft') throw new Error('not fully soft: ' + JSON.stringify(r));
    await t.page.evaluate(() => { while (UI.stack.length) closeModal(); toggleAuto(); sim(4); W.auto = false; }); await t.sleep(400); return r;
  });
  await t.shot('tg-3-soft-field');
  await t.step('pixel survives reload', async () => {
    await t.page.evaluate(() => { setGfx('pixel', true); saveGame(true, true); }); await t.page.reload(); await t.sleep(900);
    const r = await t.page.evaluate(() => ({ gfx: G.gfx, title: !document.getElementById('title').hidden, bg: document.getElementById('title-bg').width, menu: [...document.querySelectorAll('#t-menu button')].map(b => b.id) }));
    if (r.gfx !== 'pixel' || r.bg !== 320) throw new Error(JSON.stringify(r));
    await t.page.evaluate(() => setGfx('soft', true)); await t.sleep(300);
    const r2 = await t.page.evaluate(() => ({ gfx: G.gfx, bg: document.getElementById('title-bg').width })); if (r2.bg !== 960) throw new Error(JSON.stringify(r2));
    return [r, r2];
  });
  await t.done();
})();
