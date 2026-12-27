// 이야기: 모든 장면을 끝까지 넘겨 보고(그림·이름·받침), 새 게임의 흐름과 합류, 예전 저장에서 밀린 장면이 이어지는지 본다. SHOTS=1 이면 장면마다 찍는다
const { open } = require('./lib');
(async () => {
  const T = await open({ story: true }), { page, shot, step, sleep } = T;
  const next = async () => { await page.evaluate(() => { storyNext(); if (STY.on && STY.n < STY.txt.length) storyNext(); }); };
  await step('new game: prologue plays, the girl joins', async () => {
    await page.click('#btn-new'); await sleep(200); await shot('st-create'); await page.fill('#cmd-name', '명규'); await page.click('.card:nth-child(1)'); await page.click('#btn-start'); await sleep(400);
    const a = await page.evaluate(() => ({ on: STY.on, id: STY.sc && STY.sc.id, paused: G.paused, shown: !document.getElementById('story').hidden }));
    if (!a.on || a.id !== 'pro' || !a.shown || a.paused !== 1) throw new Error(JSON.stringify(a));
    await page.touchscreen.tap(195, 660); await sleep(60); await page.touchscreen.tap(195, 660); await sleep(120);      // 한 번은 글자를 마저, 한 번은 다음 줄
    if (await page.evaluate(() => STY.i) < 3) throw new Error('tap did not advance');
    let n = 0; while (await page.evaluate(() => STY.on) && n++ < 60) await next();
    await sleep(300); await shot('st-sex'); const spr = () => page.evaluate(() => [G.s.cmd[1].sex, artName('priest', 1, 'girl', G.s.cmd[1].sex), JSON.parse(localStorage.getItem(saveKey(0))).cmd[1].sex, UI.stack.length]);
    const s0 = await spr(); if (!(await page.textContent('.modal h2')).startsWith('리에나가 동료가')) throw new Error('title'); await page.click('.modal [data-sex="m"]'); await sleep(150); await shot('st-sex-m'); await page.click('#btn-sex-ok'); await sleep(150); const s1 = await spr(); if (s0.join() !== 'f,girl1,f,1' || s1.join() !== 'm,girlm1,m,0') throw new Error(JSON.stringify([s0, s1]));      // 합류는 이미 저장돼 있고, 고른 모습이 남는다
    await page.evaluate(() => { openMenu('cmd'); UI.sel = 1; UI.stack[0].refresh(); }); await page.click('#btn-sex'); await sleep(100); await page.click('.modal [data-sex="f"]'); await page.click('#btn-sex-ok'); await sleep(100); await shot('st-sex-menu'); await page.evaluate(() => closeModal()); if ((await spr())[0] !== 'f') throw new Error('menu');
    return page.evaluate(() => { const r = { cmd: G.s.cmd.map(c => c.name + '/' + c.cls + '/' + c.who), paused: G.paused, seen: Object.keys(G.s.story) }; if (r.cmd.length !== 2 || r.paused || G.s.cmd[0].sex) throw new Error(JSON.stringify(r)); return r; });
  });
  await step('meadow: talk first, then the how-to', async () => {
    await page.evaluate(() => travel('meadow')); await sleep(1900);
    const a = await page.evaluate(() => ({ id: STY.on && STY.sc.id, modal: UI.stack.length })); await shot('st-first');
    await page.click('#st-skip'); await sleep(200);
    const b = await page.evaluate(() => ({ on: STY.on, modal: UI.stack.length && UI.stack[0].o.title })); if (a.id !== 'first' || a.modal || b.on || b.modal !== '전투 안내') throw new Error(JSON.stringify([a, b]));
    await page.evaluate(() => closeModal()); return [a, b];
  });
  await step('every scene, every line', async () => {
    const ids = await page.evaluate(() => { dbgParty(60, ['inf', 'arc']); G.s.cmd[1].who = 'kai'; return STORY.map(x => x.id); }), out = {};
    for (const id of ids) {
      await page.evaluate(id => { const sc = Object.assign({}, STORY.find(x => x.id === id), { after: null }); storyPlay(sc); }, id);
      let n = 0; const bad = [];
      while (n++ < 60) {
        const s = await page.evaluate(() => { if (!STY.on) return null; STY.n = STY.txt.length; storyType(); const bx = document.getElementById('st-box').getBoundingClientRect(); return { i: STY.i, t: STY.txt, name: document.getElementById('st-name').textContent, top: bx.top, bottom: bx.bottom, h: innerHeight }; });
        if (!s) break; if (/[{}|]|undefined/.test(s.t + s.name) || s.bottom > s.h || s.top < s.h * .45) bad.push(s);
        if (process.env.SHOTS && (n % 3 === 1)) { await sleep(190); await shot('scene-' + id + '-' + String(n).padStart(2, '0')); }
        await page.evaluate(() => storyNext());
      }
      if (bad.length) throw new Error(id + ' ' + JSON.stringify(bad)); out[id] = n - 1;
    }
    return out;
  });
  await step('first meetings follow the class, later talks follow the choice', async () => {
    const r = await page.evaluate(() => { const o = {}; for (const hero of CLASS_ORDER) { while (UI.stack.length) closeModal(); G.s = freshSave('한별', hero); o[hero] = Object.keys(CAST).map(w => storySex(w)).join(''); }
      G.s = freshSave('한별', 'inf'); const say = () => storyText('{siel?소녀가:소년이}'), a = say(); storyJoin('siel').sex = 'm'; const old = JSON.parse(JSON.stringify(G.s)); old.cmd[1].sex = undefined; old.cmd.push(Object.assign(freshCmd('리에나', 'priest', 1), { who: 'girl' })); const m = migrate(old); o.say = [a, say(), talkName('siel', 'f'), m.cmd.map(c => c.sex || '-').join('')]; return o; });
    if (r.inf !== 'fmmfmf' || r.mage !== 'fmmmmf' || r.priest !== 'fmmfmm' || r.say.join() !== '소녀가,소년이,sielf,-mf') throw new Error(JSON.stringify(r)); return r;
  });
  await step('boss scene opens inside the arena, before the fight', async () => {
    await page.evaluate(() => { dbgParty(30, ['inf', 'priest', 'pike']); G.s.cmd[1].who = 'girl'; G.s.cmd[2].who = 'kai'; startScenario('s1'); }); await sleep(700);
    const a = await page.evaluate(() => ({ id: STY.on && STY.sc.id, B: B.on, phase: B.phase })); await shot('st-boss'); await page.keyboard.press('Escape'); await sleep(1500);
    const b = await page.evaluate(() => ({ on: STY.on, phase: B.phase, turn: B.turn })); if (a.id !== 'pre_s1' || a.phase !== 'intro' || b.on || b.phase !== 'player') throw new Error(JSON.stringify([a, b])); return [a, b];
  });
  await step('a save from before the story catches up in order', async () => {
    await page.evaluate(() => { const s = freshSave('예전', 'cav'); s.cmd[0] = freshCmd('예전', 'cav', 32); delete s.story; s.v = 2; s.flags = { s1: 1 }; s.seen = { town: 1, meadow: 1, forest: 1 }; s.tips = { battle: 1, srpg: 1 }; s.kills = 90; s.q = { i: 7, n: 0 }; continueGame(s); });
    const seen = []; for (let k = 0; k < 40; k++) { await sleep(150); const id = await page.evaluate(() => { while (UI.stack.length) closeModal(); if (!STY.on) return null; const i = STY.sc.id; storyEnd(); return i; }); if (id) seen.push(id); }
    const r = await page.evaluate(() => ({ cmd: G.s.cmd.map(c => c.name + '/' + c.cls + '/Lv' + c.lv), who: G.s.cmd[0].who }));
    if (seen.join() !== 'pro,first,win1,tier2,kai,pre_s1,post_s1' || r.cmd.length !== 3 || r.who !== 'hero') throw new Error(JSON.stringify([seen, r])); return [seen, r];
  });
  await step('companions: level 1, four go out, the bench earns nothing, EXP % and catching up', async () => {
    const r = await page.evaluate(() => {
      while (UI.stack.length) closeModal(); storyHide(); G.paused = 0; if (B.on) bFlee(); const s = G.s = freshSave('한별', 'inf'); s.story = Object.fromEntries(STORY.map(x => [x.id, 1])); s.cmd[0].lv = 60; s.cmd[0].tier = 7; autoAlloc(s.cmd[0]); W.units = []; startGame(false);
      const o = {}; for (const w of ['girl', 'kai', 'fin', 'noa', 'leon', 'siel']) storyJoin(w); o.lv = s.cmd.slice(1).map(c => c.lv).join(''); o.cls = s.cmd.map(c => c.cls).join(); o.out = crew().map(c => c.who).join();
      o.full = setBench(4, false); o.hero = setBench(0, true); o.swap = [setBench(3, true), setBench(4, false), crew().map(c => c.who).join()]; o.exp = [expPct({ lv: 1, exp: expNeed(1) * .999 }), expPct({ lv: 5, exp: expNeed(5) * .17254 }, 2), expPct({ lv: MAXLV, exp: 0 })];
      go('marsh', 6, 20); const b0 = s.cmd[5].exp; let n = 0; while (s.cmd[1].lv < 35 && n < 70) { if (crew().some(c => c.hp <= 0)) { crew().forEach(c => { c.hp = calcStats(c).maxHp; }); go('marsh', 6, 20); } fight(); settle(8); foes().forEach(e => { e.hp = 1; }); W.auto = true; allies().forEach(a => { a.hp = a.maxHp = 9e6; }); let t = 0; while (B.on && t < 90) { t += sim(1) || 90; if (EVO.on) evoEnd(); EVO.wait = false; } while (UI.stack.length) closeModal(); if (EVO.on) evoEnd(); W.auto = false; W.grace = 0; G.paused = 0; s.gear = []; n++; if (!W.units.some(u => u.kind === 'mon' && !u.dead)) go('marsh', 6, 20); }
      o.bench = s.cmd[5].exp === b0 && s.cmd[5].lv === 1; o.catchUp = [n, s.cmd[1].lv]; return o;
    });
    if (r.lv !== '111111' || r.out !== 'hero,girl,kai,fin' || r.full || r.hero || r.swap.join() !== 'true,true,hero,girl,kai,noa' || r.exp.join() !== '99,17.25,100' || !r.bench || r.catchUp[1] < 30) throw new Error(JSON.stringify(r)); return r;
  });
  await T.done();
})();
