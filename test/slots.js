// 저장 칸 셋: 새로 시작해도 하던 모험이 남는지, 골라 불러오기·복사·지우기, 셋 다 찼을 때 고른 칸만 덮어쓰는지, 예전 저장이 1번 칸이 되는지
const { open } = require('./lib');
(async () => {
  const T = await open({ ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } }), { page, step, sleep, shot } = T;
  const slots = () => page.evaluate(() => [0, 1, 2].map(i => { const t = localStorage.getItem(saveKey(i)); return t ? JSON.parse(t).cmd[0].name : null; }));
  const quiet = () => page.evaluate(() => { storyHide(); G.s.story.pro = 1; while (UI.stack.length) closeModal(); });
  const start = async name => { await page.fill('#cmd-name', name); await page.click('#btn-start'); await sleep(400); await quiet(); };
  const title = () => page.evaluate(() => { saveGame(true); toTitle(); }), want = async (a, w) => { const g = await slots(); if (JSON.stringify(g) !== JSON.stringify(a)) throw new Error(w + ' ' + JSON.stringify(g)); };
  await step('three adventures live side by side', async () => {
    if (await page.$('#btn-load')) throw new Error('load button without a save');
    await page.click('#btn-new'); await sleep(200); await start('하나'); await page.evaluate(() => { G.s.gold = 111; }); await title(); await want(['하나', null, null], 'first');
    await page.click('#btn-new'); await sleep(200); await start('둘'); await page.evaluate(() => { G.s.gold = 222; }); await title(); await want(['하나', '둘', null], 'second'); await shot('70_title_load');
    await page.click('#btn-new'); await sleep(200); await start('셋'); await title(); await want(['하나', '둘', '셋'], 'third'); return await slots();
  });
  await step('continue takes the last one, load takes any', async () => {
    await page.click('#btn-continue'); await sleep(300); let n = await page.evaluate(() => [G.s.cmd[0].name, SAVE.slot]); if (n[0] !== '셋' || n[1] !== 2) throw new Error('continue ' + n); await title();
    await page.click('#btn-load'); await sleep(250); await shot('71_slots'); await page.click('[data-slot="0"] .btn.gold'); await sleep(300); n = await page.evaluate(() => [G.s.cmd[0].name, G.s.gold, SAVE.slot, UI.stack.length]); if (n[0] !== '하나' || n[1] !== 111 || n[2] !== 0 || n[3]) throw new Error('load ' + n);
    await page.evaluate(() => { G.s.gold = 1110; }); await title(); await want(['하나', '둘', '셋'], 'after load'); const g = await page.evaluate(() => [0, 1].map(i => JSON.parse(localStorage.getItem(saveKey(i))).gold)); if (g[0] !== 1110 || g[1] !== 222) throw new Error('gold ' + g); return g;
  });
  await step('a full shelf asks which one to give up', async () => {
    await page.click('#btn-new'); await sleep(250); await shot('72_slots_full'); if (await page.$('#btn-start')) throw new Error('started without asking'); await page.click('[data-slot="1"] .btn.red'); await sleep(200); await page.click('.modal-wrap:last-of-type .m-foot .btn:not(.gold)'); await sleep(150); await want(['하나', '둘', '셋'], 'cancel');
    await page.click('[data-slot="1"] .btn.red'); await sleep(200); await page.click('.modal-wrap:last-of-type .btn.gold'); await sleep(250); await want(['하나', '둘', '셋'], 'before start'); await start('넷'); await title(); await want(['하나', '넷', '셋'], 'overwrite');
  });
  await step('in the game: copy, switch and leave', async () => {
    await page.click('#btn-load'); await sleep(200); await page.click('[data-slot="2"] .btn:not(.gold)'); await sleep(200); await page.click('.modal-wrap:last-of-type .btn.gold'); await sleep(200); await want(['하나', '넷', null], 'delete'); await page.click('[data-slot="0"] .btn.gold'); await sleep(300);
    await page.evaluate(() => { G.s.gold = 7; openMenu('sys'); }); await sleep(250); await shot('73_slots_sys'); await page.click('[data-slot="2"] .btn'); await sleep(250); await want(['하나', '넷', '하나'], 'copy');
    await page.evaluate(() => { G.s.gold = 8; }); await page.click('[data-slot="1"] .btn.gold'); await sleep(200); await page.click('.modal-wrap:last-of-type .btn.gold'); await sleep(350);
    const r = await page.evaluate(() => [G.s.cmd[0].name, SAVE.slot, UI.stack.length, JSON.parse(localStorage.getItem(saveKey(0))).gold, JSON.parse(localStorage.getItem(saveKey(2))).gold]); if (JSON.stringify(r) !== JSON.stringify(['넷', 1, 0, 8, 7])) throw new Error('switch ' + JSON.stringify(r));
    await page.evaluate(() => { dbgParty(10, ['inf', 'priest']);      // 이름이 라무로 바뀐다
      go('meadow'); fight(); }); await sleep(300); await page.evaluate(() => { loadSlot(0); }); await sleep(300); const b = await page.evaluate(() => [B.on, G.s.cmd[0].name, W.map.id]); if (b[0] || b[1] !== '하나') throw new Error('from battle ' + b);
    await page.evaluate(() => resetGame()); await sleep(200); await want([null, '라무', '하나'], 'reset keeps the others'); const n = await page.evaluate(() => ({ title: !document.getElementById('title').hidden, cont: !!document.getElementById('btn-continue') })); if (!n.title || !n.cont) throw new Error('title ' + JSON.stringify(n)); return r;
  });
  await T.done();
  const T2 = await open({ init: () => { try { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('dawn-commander.save.v2', JSON.stringify({ v: 6, savedAt: 5, name: '옛날', map: 'town', x: 5, y: 5, gold: 77, play: 60, cmd: [{ name: '옛날', cls: 'inf', lv: 9, exp: 3, tier: 2, sp: 0, st: { str: 9, dex: 9, int: 9, vit: 9 }, eq: {}, who: 'hero' }] })); } } catch (e) { } } });
  await T2.step('the save from before sits in slot one', async () => { const r = await T2.page.evaluate(() => [lastSlot(), slotSave(0) && slotSave(0).cmd[0].name, freeSlot()]); if (r.join() !== '0,옛날,1') throw new Error(r.join()); return r; });
  await T2.done();
})();
