// 차례가 저절로 넘어가는지, 손대면 기다리는지, 그리고 HP·MP가 저절로 차지 않고 레벨이 오를 때만 가득 차는지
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
    set();
    scnBegin('s1'); out.scn = allies().map(a => Math.round(a.hp)); B.on = false; W.scn = null;
    go('town'); s.cmd[0].hp = 200; W.ctrl.hp = 200; s.cmd[1].hp = 20; usePotion('hp'); out.potion = s.cmd.map(c => Math.round(c.hp));
    if (out.town !== '50/7 50/7' || out.meadow !== '50/7 50/7' || out.auto || out.pots || out.scn[0] > 60 || !(out.potion[1] > 20) || out.potion[0] !== 200) throw new Error(JSON.stringify(out)); return out;
  }));
  await step('a level fills HP and MP; the fallen stay down until they get up again', async () => page.evaluate(() => {
    dbgParty(20, ['inf', 'priest', 'arc', 'mage']); go('meadow'); fight(); settle(8); const s = G.s, U = i => W.units.find(u => u.ci === i && !u.dead), up = i => addExp(s.cmd[i], expNeed(s.cmd[i].lv)), full = c => { const st = calcStats(c); return c.hp === st.maxHp && c.mp === st.maxMp; }, bad = [], ok = (n, v) => { if (!v) bad.push(n); };
    const a = U(0); a.hp = 5; a.mp = 0; up(0); ok('alive', a.hp === a.maxHp && a.mp === a.maxMp && a.maxHp === calcStats(s.cmd[0]).maxHp);
    for (const i of [1, 2, 3]) { const u = U(i); u.hp = 0; kill(u); } up(1); up(2); ok('down', [1, 2].every(i => !U(i) && s.cmd[i].hp === 0) && allies().length === 1);
    SKILL_FN.sanctuary(a, a, null, skForm(CLASSES.priest.skills.find(k => k.id === 'sanctuary'), 1)); ok('revived', U(1).hp === U(1).maxHp && U(1).mp === U(1).maxMp && U(3).hp < U(3).maxHp);
    const d = U(2); d.hp = 0; kill(d); up(2); foes().forEach(e => { e.hp = 0; kill(e); }); for (let t = 0; t < 12 && B.on;) t += sim(.1); ok('over', !B.on); ok('after', full(s.cmd[2]) && full(s.cmd[1]));
    addExp(s.cmd[3], 1); ok('no level, no heal', !full(s.cmd[3])); if (bad.length) throw new Error(bad.join(', ')); return 'full';
  }));
  await step('auto battle keeps going behind the menu; dialogs that wait for an answer still stop it', async () => {
    await page.evaluate(() => { while (UI.stack.length) closeModal(); G.paused = 0; dbgParty(30, ['inf', 'priest', 'pike'], { flags: { s0: 1 } }); go('meadow'); W.auto = true; W.grace = 0; });
    const st = () => page.evaluate(() => ({ play: G.s.play, kills: G.s.kills, exp: G.s.cmd[0].exp + G.s.cmd[0].lv * 1e7, txt: ([...document.querySelectorAll('.m-run')].pop() || {}).textContent }));
    const run = async sec => { const a = await st(); await sleep(sec * 1000); const b = await st(); return { t: +(b.play - a.play).toFixed(1), kills: b.kills - a.kills, exp: b.exp > a.exp, txt: b.txt }; }, o = {};
    await page.click('#btn-menu'); o.menu = await run(9); await shot('auto_menu');
    o.shown = await page.evaluate(() => { const c = G.s.cmd[UI.sel]; return document.querySelector('.modal .xbar b').textContent.includes(expPct(c, 2) + '%') || Math.abs(parseFloat(document.querySelector('.modal .xbar b').textContent.slice(4)) - expPct(c, 2)) < 9; });
    await page.evaluate(() => { UI.stack[0].o.tab = 'tree'; UI.stack[0].refresh(); document.querySelector('.node[data-id=smash]').click(); }); o.nested = (await run(1.5)).t > .8;
    o.key = await page.evaluate(() => { IN.keys.d = 1; frame(performance.now() + 500); return Object.keys(IN.keys).length; });
    await page.evaluate(() => uiConfirm('묻기', '멈춰야 한다', '예', () => { })); o.ask = (await run(1)).t; await page.evaluate(() => closeModal());
    await page.evaluate(() => { W.auto = false; }); const off = await run(1); o.off = [off.t, off.txt]; await page.evaluate(() => { while (UI.stack.length) closeModal(); }); o.paused = await page.evaluate(() => G.paused);
    o.after = await page.evaluate(() => { const r = {}; W.auto = true; openMenu('bag'); equipPicker(0, 'w', UI.stack[0]); defeat(); r.closed = UI.stack.length; return r; }); await sleep(2600); o.after.map = await page.evaluate(() => W.map.id + G.paused);
    if (!(o.menu.t > 6) || !o.menu.kills || !o.menu.exp || o.menu.txt !== '자동 전투 진행 중' || !o.shown || !o.nested || o.key || o.ask || o.off[0] || !/멈췄/.test(o.off[1]) || o.paused || o.after.closed || o.after.map !== 'town0') throw new Error(JSON.stringify(o)); return o;
  });
  await step('the bag changing behind an open list never equips the wrong thing', async () => page.evaluate(() => {
    dbgParty(30, ['inf']); go('meadow'); const s = G.s, c = s.cmd[0], o = [], open = () => { c.eq.h = null; s.gear = [0, 1, 2].map(n => ({ id: 'h_heavy_' + n, plus: 0 })); openMenu('cmd'); equipPicker(0, 'h', UI.stack[0]); return document.querySelector('.modal.small .btn.gold'); };      // 맨 위가 가장 좋은 h_heavy_2
    let b = open(); s.gear.splice(0, 1); b.click(); o.push(c.eq.h && c.eq.h.id, s.gear.length); while (UI.stack.length) closeModal();      // 가방이 넘쳐 값싼 것이 팔려 나가면 순서가 당겨진다
    b = open(); s.gear.splice(2, 1); b.click(); o.push(c.eq.h, s.gear.length); while (UI.stack.length) closeModal();
    if (JSON.stringify(o) !== '["h_heavy_2",1,null,2]') throw new Error(JSON.stringify(o)); return o;
  }));
  await T.done();
})();
