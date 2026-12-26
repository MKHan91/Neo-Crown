// 차례가 저절로 넘어가는지, 손대면 기다리는지, 그리고 HP·MP가 저절로 차지 않는지
const { open } = require('./lib');
(async () => {
  const T = await open(), { page, step, shot, sleep } = T;
  const start = (lv, cls) => page.evaluate(([lv, cls]) => { dbgParty(lv, cls); go('meadow'); W.auto = false; fight(); settle(8); foes().forEach(e => { e.maxHp = e.hp = 9e4; }); return B.turn; }, [lv, cls]);
  await step('only leftover tick, no hit possible → the turn passes by itself', async () => {
    await start(12, ['inf']);
    const r = await page.evaluate(() => { const u = B.sel, out = { t0: u.t0 }; u.tick = 20; sim(.1); out.left = Math.round(u.tick); out.wait = B.endMax; out.turn = B.turn; sim(.2); hudUpdate(0); out.btn = document.getElementById('btn-end').textContent; let t = 0; while (t < 8 && B.phase === 'player') t += sim(.1); out.passed = +t.toFixed(1); out.phase = B.phase; return out; });
    if (!r.wait || r.passed > 4.3 || r.phase === 'player' || !/턴 종료 \d/.test(r.btn)) throw new Error(JSON.stringify(r)); return r;
  });
  await step('nobody has moved yet → it never passes', async () => {
    await start(12, ['inf', 'arc']); return page.evaluate(() => { const a = B.turn; sim(12); if (B.phase !== 'player' || B.turn !== a || B.endMax) throw new Error(JSON.stringify([B.phase, B.turn, B.endMax])); return 'stays'; });
  });
  await step('one of two is done → it waits for the other', async () => page.evaluate(() => { const u = B.sel, o = allies().find(a => a !== u); bWait(); sim(8); if (B.phase !== 'player' || B.sel !== o) throw new Error(B.phase); bWait(); let t = 0; while (t < 3 && B.phase === 'player') t += sim(.1); if (B.phase === 'player') throw new Error('did not pass'); return { passed: +t.toFixed(1) }; }));
  await step('after a move: 4 s to undo, and touching the screen restarts the wait', async () => {
    await start(12, ['cav']);
    await page.evaluate(() => { const u = B.sel; foes().forEach(e => { freeOcc(e); }); for (const e of foes().slice(1)) e.gone = true; const e = foes()[0], r = B.rect; place(e, r.x1, r.y1); u.tick = 30; u.t0 = 100; B.dirty = true; });
    await sleep(700); const a = await page.evaluate(() => ({ max: B.endMax, left: B.endLeft }));
    await page.touchscreen.tap(195, 400); const b = await page.evaluate(() => B.endLeft); await sleep(4600); const c = await page.evaluate(() => B.phase + B.turn);
    if (!a.max || !(b > a.left) || c === 'player1') throw new Error(JSON.stringify([a, b, c])); return [a, b, c];
  });
  await step('HP and MP never come back on their own', async () => page.evaluate(() => {
    const out = {}; dbgParty(20, ['inf', 'priest']); G.s.opt.autoPot = true; const s = G.s, set = () => { s.cmd.forEach(c => { c.hp = 50; c.mp = 7; }); W.ctrl.hp = 50; W.ctrl.mp = 7; }, get = () => { syncCmd(W.ctrl); return s.cmd.map(c => c.hp + '/' + c.mp).join(' '); };
    for (const z of ['town', 'meadow']) { go(z); W.units = W.units.filter(u => u.kind !== 'mon'); set(); sim(60); out[z] = get(); }
    const n0 = s.inv.hp1 + s.inv.hp2 + s.inv.hp3; go('forest'); set(); W.auto = true; sim(3); out.auto = W.auto; out.pots = n0 - s.inv.hp1 - s.inv.hp2 - s.inv.hp3;
    const c = s.cmd[1], m0 = calcStats(c).maxHp; c.hp = 50; addExp(c, expNeed(c.lv)); out.levelUp = [c.hp - 50, calcStats(c).maxHp - m0];
    scnBegin('s1'); out.scn = allies().map(a => Math.round(a.hp)); B.on = false; W.scn = null;
    go('town'); s.cmd[0].hp = 200; W.ctrl.hp = 200; s.cmd[1].hp = 20; usePotion('hp'); out.potion = s.cmd.map(c => Math.round(c.hp));
    if (out.town !== '50/7 50/7' || out.meadow !== '50/7 50/7' || out.auto || out.pots || out.levelUp[0] !== out.levelUp[1] || out.scn[0] > 60 || !(out.potion[1] > 20) || out.potion[0] !== 200) throw new Error(JSON.stringify(out)); return out;
  }));
  await T.done();
})();
