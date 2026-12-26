// 이야기: 모든 장면을 끝까지 넘겨 보고(그림·이름·받침), 새 게임의 흐름과 합류, 예전 저장에서 밀린 장면이 이어지는지 본다. SHOTS=1 이면 장면마다 찍는다
const { open } = require('./lib');
(async () => {
  const T = await open({ story: true }), { page, shot, step, sleep } = T;
  const next = async () => { await page.evaluate(() => { storyNext(); if (STY.on && STY.n < STY.txt.length) storyNext(); }); };
  await step('new game: prologue plays, the girl joins', async () => {
    await page.click('#btn-new'); await sleep(200); await shot('st-create'); await page.fill('#cmd-name', '명규'); await page.click('.card:nth-child(1)'); await page.click('#btn-start'); await sleep(400);
    const a = await page.evaluate(() => ({ on: STY.on, id: STY.sc && STY.sc.id, paused: G.paused, shown: !document.getElementById('story').hidden }));
    if (!a.on || a.id !== 'pro' || !a.shown) throw new Error(JSON.stringify(a));
    await page.touchscreen.tap(195, 660); await sleep(60); await page.touchscreen.tap(195, 660); await sleep(120);      // 한 번은 글자를 마저, 한 번은 다음 줄
    if (await page.evaluate(() => STY.i) < 3) throw new Error('tap did not advance');
    let n = 0; while (await page.evaluate(() => STY.on) && n++ < 60) await next();
    return page.evaluate(() => { const r = { cmd: G.s.cmd.map(c => c.name + '/' + c.cls + '/' + c.who), paused: G.paused, seen: Object.keys(G.s.story) }; if (r.cmd.length !== 2 || r.paused) throw new Error(JSON.stringify(r)); return r; });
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
  await step('boss scene opens inside the arena, before the fight', async () => {
    await page.evaluate(() => { dbgParty(30, ['inf', 'priest', 'pike']); G.s.cmd[1].who = 'girl'; G.s.cmd[2].who = 'kai'; startScenario('s1'); }); await sleep(700);
    const a = await page.evaluate(() => ({ id: STY.on && STY.sc.id, B: B.on, phase: B.phase })); await shot('st-boss'); await page.keyboard.press('Escape'); await sleep(1500);
    const b = await page.evaluate(() => ({ on: STY.on, phase: B.phase, turn: B.turn })); if (a.id !== 'pre_s1' || a.phase !== 'intro' || b.on || b.phase !== 'player') throw new Error(JSON.stringify([a, b])); return [a, b];
  });
  await step('a save from before the story catches up in order', async () => {
    await page.evaluate(() => { const s = freshSave('예전', 'cav'); s.cmd[0] = freshCmd('예전', 'cav', 32); delete s.story; s.v = 2; s.flags = { s1: 1 }; s.seen = { town: 1, meadow: 1, forest: 1 }; s.tips = { battle: 1, srpg: 1 }; s.kills = 90; s.q = { i: 7, n: 0 }; continueGame(s); });
    const seen = []; for (let k = 0; k < 40; k++) { await sleep(150); const id = await page.evaluate(() => { if (!STY.on) return null; const i = STY.sc.id; storyEnd(); return i; }); if (id) seen.push(id); }
    const r = await page.evaluate(() => ({ cmd: G.s.cmd.map(c => c.name + '/' + c.cls + '/Lv' + c.lv), who: G.s.cmd[0].who }));
    if (seen.join() !== 'pro,first,win1,tier2,kai,pre_s1,post_s1' || r.cmd.length !== 3 || r.who !== 'hero') throw new Error(JSON.stringify([seen, r])); return [seen, r];
  });
  await T.done();
})();
