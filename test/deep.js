// 기능 점검: 모든 직업 스킬, 모든 지역, 상점·전직·영입·펫, 교대, 패배, 저장
const { open } = require('./lib');
(async () => {
  const T = await open(), { page, shot, step, sleep } = T;

  await step('all classes: skills in forest', async () => {
    const out = {};
    for (const cls of ['inf', 'pike', 'cav', 'arc', 'mage', 'priest']) {
      await page.evaluate(c => { dbgParty(13, [c]); go('forest'); }, cls);
      const r = await page.evaluate(() => {
        const u = W.ctrl, res = [];
        for (let i = 0; i < 3; i++) {
          u.tick = 100; u.mp = u.maxMp; let t = nearestEnemy(u, 60); if (!t) { res.push('no-enemy'); continue; }
          // 적 바로 옆(또는 사거리 안)으로 옮겨 놓고 쓴다
          const sk = skillAt(u, i), p = nearFree(t.x + (sk.range > 1 ? 2 : 1), t.y, 3); freeOcc(u); place(u, p.x, p.y);
          const hp0 = W.units.filter(m => m.kind === 'mon').reduce((a, m) => a + m.hp, 0);
          setTarget(t); useSkill(i); sim(1.2);
          const hp1 = W.units.filter(m => m.kind === 'mon').reduce((a, m) => a + m.hp, 0);
          res.push(sk.name + ':' + Math.round(hp0 - hp1) + (Object.keys(u.buffs).length ? '[' + Object.keys(u.buffs) + ']' : ''));
        }
        sim(6);
        return res.join(' ');
      });
      out[cls] = r;
    }
    await shot('20_forest'); return out;
  });

  await step('zones render + auto hunt', async () => {
    const out = {};
    for (const [zone, lv] of [['forest', 9], ['mine', 15], ['marsh', 21], ['citadel', 27]]) {
      await page.evaluate(([z, l]) => { dbgParty(l, ['inf', 'priest', 'arc', 'cav']); go(z); W.auto = true; }, [zone, lv]);
      const k0 = await page.evaluate(() => G.s.kills);
      const t = await page.evaluate(() => sim(120));
      await sleep(400); await shot('21_' + zone);
      out[zone] = await page.evaluate(k => ({ kills: G.s.kills - k, hp: W.ctrl ? Math.round(W.ctrl.hp) + '/' + W.ctrl.maxHp : 'dead', who: W.ctrl && W.ctrl.c.name, map: W.map.id, pots: [G.s.inv.hp1, G.s.inv.hp2, G.s.inv.hp3] }), k0);
      out[zone].sim = t;
    }
    return out;
  });

  await step('field swap + tab', async () => {
    return await page.evaluate(() => {
      dbgParty(8, ['inf', 'mage', 'arc']); go('meadow'); const a = W.ctrl.c.name;
      W.swapCd = 0; fieldSwap(1, false); const b = W.ctrl.c.name; W.swapCd = 0; cycleCmd(); const c = W.ctrl.c.name;
      return [a, b, c, W.units.filter(u => u.kind === 'cmd').length];
    });
  });

  await step('death -> auto swap -> defeat -> town', async () => {
    await page.evaluate(() => { dbgParty(3, ['mage', 'arc']); G.s.opt.autoPot = false; G.s.inv = {}; go('citadel'); W.auto = true; });
    const r1 = await page.evaluate(() => { const t = sim(40); return [t, snap()]; });
    await sleep(2300);
    const r2 = await page.evaluate(() => snap());
    return [r1, r2];
  });

  await step('town services', async () => {
    await page.evaluate(() => { dbgParty(12, ['inf'], { gold: 30000 }); });
    const res = {};
    res.tier = await page.evaluate(() => { uiNpc('trainer'); doTierUp(0); UI.stack[UI.stack.length - 1].refresh(); return G.s.cmd[0].tier; });
    await sleep(150); await shot('22_trainer');
    await page.click('.m-tabs .tab:nth-child(2)'); await sleep(150);
    await page.click('.cards .card:nth-child(5)'); await page.fill('#rec-name', '루나'); await sleep(100); await shot('23_recruit');
    await page.click('.m-foot .btn.gold'); await sleep(150);
    res.party = await page.evaluate(() => G.s.cmd.map(c => c.name + '/' + c.cls + '/Lv' + c.lv + '/T' + c.tier));
    await page.click('.m-tabs .tab:nth-child(3)'); await sleep(120); await shot('24_reset');
    await page.evaluate(() => closeModal());
    await page.evaluate(() => uiNpc('smith')); await sleep(150); await shot('25_smith');
    await page.click('.m-body .row .btn.gold'); await sleep(100);
    await page.click('.m-tabs .tab:nth-child(3)'); await sleep(120);
    for (let i = 0; i < 4; i++) { await page.click('.m-body .row .btn'); await sleep(40); }
    await shot('26_plus');
    res.eq = await page.evaluate(() => G.s.cmd.map(c => gearName(c.eq.w) + ' | ' + gearName(c.eq.a)));
    await page.evaluate(() => { closeModal(); uiNpc('shop'); }); await sleep(150); await shot('27_shop');
    await page.click('.m-body .row .btn'); await sleep(60);
    await page.evaluate(() => { closeModal(); uiNpc('pet'); }); await sleep(150);
    await page.click('.m-body .row .btn'); await sleep(60); await page.click('.m-tabs .tab:nth-child(2)'); await sleep(120);
    await page.click('.m-body .row .btn.gold'); await sleep(100); await shot('28_pet');
    res.egg = await page.evaluate(() => JSON.stringify(G.s.egg));
    await page.evaluate(() => { closeModal(); uiNpc('board'); }); await sleep(150); await shot('29_board');
    await page.evaluate(() => { closeModal(); uiNpc('way'); }); await sleep(150);
    await page.evaluate(() => { closeModal(); uiNpc('inn'); }); await sleep(150); await shot('30_inn');
    await page.click('.modal .btn.gold'); await sleep(500);
    res.gold = await page.evaluate(() => G.s.gold);
    return res;
  });

  await step('egg hatch + pet', async () => {
    await page.evaluate(() => { go('meadow'); W.auto = true; });
    const r = await page.evaluate(() => { sim(150); return { pets: G.s.pets.map(p => p.kind + ' Lv' + p.lv), egg: G.s.egg, pet: !!W.pet, quest: G.s.q.i }; });
    await sleep(300); await shot('31_pet_field'); return r;
  });

  await step('save -> reload -> continue', async () => {
    const before = await page.evaluate(() => { saveGame(true); return { gold: G.s.gold, lv: G.s.cmd.map(c => c.lv), map: G.s.map, pets: G.s.pets.length }; });
    await page.reload(); await sleep(900); await shot('32_title_continue');
    await page.click('#btn-continue'); await sleep(600);
    const after = await page.evaluate(() => ({ gold: G.s.gold, lv: G.s.cmd.map(c => c.lv), map: W.map.id, pets: G.s.pets.length, started: G.started }));
    await shot('33_continued');
    if (before.gold !== after.gold || before.map !== after.map) throw new Error('save mismatch ' + JSON.stringify([before, after]));
    return [before, after];
  });
  await T.done();
})();
