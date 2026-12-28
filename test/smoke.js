// 실제 페이지를 띄워 처음부터 눌러 보는 스모크 테스트: 타이틀 → 지휘관 만들기 → 마을 → 초원 → 손으로 치르는 전투 → 메뉴
const { open } = require('./lib');
(async () => {
  const t = await open({ story: true });
  const { page, step, shot, sleep, errors } = t;
  const tap = async (x, y) => {      // 화면이 멈춘 뒤에 누른다: 바쁜 컴퓨터에서는 아직 움직이는 중이라 옆 칸을 누를 수 있다. 화면이 새로 그려진 뒤에 재야 멈춘 줄 착각하지 않는다
    let p, q; for (let i = 0, still = 0; i < 60 && still < 2; i++) { q = p; p = await page.evaluate(([x, y]) => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(t2s(x, y))))), [x, y]); still = q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 1 ? still + 1 : 0; await sleep(40); } await page.touchscreen.tap(p[0], p[1]);
  };
  const waitFor = async (fn, ms, what, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return; await sleep(120); } throw new Error('timeout: ' + what); };
  const skip = async () => { for (let i = 0; i < 12 && await page.evaluate(() => STY.on); i++) { await page.click('#st-skip'); await sleep(430); } };      // 이어지는 장면까지 모두 건너뛴다
  await step('title', async () => {
    const t = await page.evaluate(() => ({ key: $('title').classList.contains('key'), pic: $('t-key').querySelector('img').naturalWidth, old: $('title-bg').width !== 320 }));      // 풍경이 있으면 예전 배경은 한 번도 그리지 않는다
    if (!t.key || !t.pic || t.old) throw new Error(JSON.stringify(t)); await shot('01_title');
  });
  await step('create', async () => { await page.click('#btn-new'); await sleep(250); await shot('02_create'); });
  await step('start', async () => {
    await page.fill('#cmd-name', '한명규'); await page.click('.card:nth-child(1)'); await page.click('#btn-start'); await sleep(500); await shot('03_intro');
    await skip(); await sleep(300); await shot('04_town');
  });
  await step('npc chief', async () => { await page.evaluate(() => uiNpc('chief')); await sleep(200); await page.click('.modal .btn.gold'); await sleep(200); });
  await step('walk in town (touch)', async () => {
    const to = await page.evaluate(() => { const u = W.ctrl; for (const [dx, dy] of [[3, -1], [2, 2], [-3, 1], [2, -2]]) if (freeTile(u.x + dx, u.y + dy)) return [u.x + dx, u.y + dy]; });
    await tap(to[0], to[1]); await waitFor(([x, y]) => W.ctrl.x === x && W.ctrl.y === y && !W.ctrl.mv, 4000, 'arrive', to);
  });
  await step('to meadow', async () => {
    await page.evaluate(() => travel('meadow')); await page.waitForFunction(() => W.map.id === 'meadow' && STY.on, null, { timeout: 20000 }); await sleep(400); await skip(); await sleep(250); await shot('05_tips');
    await page.click('.modal .btn.gold'); await sleep(300); await shot('06_meadow');
    const st = await page.evaluate(() => ({ map: W.map.id, mons: W.units.filter(u => u.kind === 'mon').length, mode: W.mode }));
    if (st.mons < 20) throw new Error('few monsters ' + JSON.stringify(st));
  });
  await step('touch a monster → battle starts', async () => {
    const m = await page.evaluate(() => {      // 가장 가까운 약한 몬스터의 세 칸 옆으로 가서, 화면에 보이는 그 몬스터를 손으로 누른다
      const u = W.ctrl, m = W.units.filter(v => v.kind === 'mon' && v.lv < 4).sort((a, b) => cheb(a.x, a.y, u.x, u.y) - cheb(b.x, b.y, u.x, u.y))[0];
      const p = nearFree(m.x - 3, m.y, 3); freeOcc(u); place(u, p.x, p.y); camSnap(); m.ai.wt = 99; return [m.x, m.y];
    });
    await sleep(200); await tap(m[0], m[1]);
    await waitFor(() => B.on, 9000, 'battle on'); await sleep(350); await shot('07_battle_intro');
    await waitFor(() => B.phase === 'player' && !!B.sel && !battleBusy(), 5000, 'player phase'); await sleep(950); await shot('08_my_turn');
  });
  await step('move by touching a blue tile', async () => {
    const r = await page.evaluate(() => { const u = B.sel, R1 = B.reach, w = R1.w; let best = null; for (const i of R1.list) { if (R1.d[i] !== 1) continue; const x = i % w, y = (i / w) | 0, p = t2s(x, y); if ([-6, 0, 6].some(d => { const q = screenToTile(p[0] + d, p[1]); return Math.floor(q.x) !== x || Math.floor(q.y) !== y; })) continue; if (!foes().some(e => cheb(e.x, e.y, x, y) <= 1) && !allies().some(v => v !== u && cheb(v.x, v.y, x, y) <= 1)) { best = [x, y]; break; } } return { from: [u.x, u.y], to: best, tick: u.tick }; });
    if (!r.to) return;
    await tap(r.to[0], r.to[1]); await waitFor(() => !battleBusy() && B.sel && B.sel.x === (window._tx = B.sel.x), 3000, 'moved');
    const a = await page.evaluate(() => ({ pos: [B.sel.x, B.sel.y], tick: B.sel.tick, undo: !!B.undo }));
    if (a.pos[0] !== r.to[0] || a.pos[1] !== r.to[1] || a.tick !== r.tick - 15 || !a.undo) throw new Error('move ' + JSON.stringify([r, a]));
    await page.click('#btn-undo'); await sleep(200);
    const b = await page.evaluate(() => ({ pos: [B.sel.x, B.sel.y], tick: B.sel.tick }));
    if (b.pos[0] !== r.from[0] || b.tick !== r.tick) throw new Error('undo ' + JSON.stringify(b));
  });
  await step('attack by touching an enemy: every hit cue starts on the same frame', async () => {
    const e = await page.evaluate(() => { const e = B.hl.now[0] || B.hl.move[0] || foes()[0]; window._hp0 = e.hp; window._n0 = FEEL.n; return [e.x, e.y]; });
    await tap(e[0], e[1]);
    await waitFor(() => FEEL.n > window._n0, 5000, 'hit'); await shot('09_hit');
    const L = await page.evaluate(() => Object.assign({ hp: foes().length ? foes()[0].hp : 0, hp0: window._hp0 }, FEEL.log));
    console.log('     ', JSON.stringify(L));
    if (!(L.stop > 0 && L.flash > 0 && L.trauma > 0 && L.kb > 0 && L.stag > 0 && L.ghost > 0 && L.text > 0 && L.parts > 0 && L.sfx === L.frame)) throw new Error('hit cues not together: ' + JSON.stringify(L));
    await waitFor(() => !battleBusy(), 4000, 'settle');
  });
  await step('end turn → enemy turn → my turn again', async () => {
    await page.click('#btn-end'); await waitFor(() => B.phase === 'enemy' || !B.on, 3000, 'enemy phase'); await sleep(500); await shot('10_enemy_turn');
    await waitFor(() => !B.on || (B.phase === 'player' && B.turn >= 2), 15000, 'turn 2');
  });
  await step('auto battle to the end', async () => {
    await page.evaluate(() => { if (B.on) toggleAuto(); G.speed = 3; });
    await waitFor(() => { if (B.on) return false; W.auto = false; W.intent = null; return true; }, 60000, 'battle end'); await sleep(400); await shot('11_victory');
    const s = await page.evaluate(() => { G.speed = 1; W.auto = false; return { cmds: W.units.filter(u => u.kind === 'cmd').length, kills: G.s.kills, lv: G.s.cmd[0].lv, hud: document.getElementById('hud').className, paused: G.paused }; });
    console.log('     ', JSON.stringify(s)); if (s.cmds !== 1 || s.kills < 1 || /battle/.test(s.hud)) throw new Error('after battle ' + JSON.stringify(s));
  });
  await step('a scene follows the first win', async () => { await waitFor(() => STY.on && STY.sc.id === 'win1', 5000, 'win1'); await skip(); });
  await step('menu tabs', async () => {
    await page.evaluate(() => { W.auto = false; W.intent = null; while (UI.stack.length) closeModal(); openMenu('cmd'); }); await sleep(250); await shot('12_menu_cmd');
    for (const [i, n] of [[2, 'bag'], [3, 'pet'], [4, 'quest'], [5, 'sys']]) { await page.click('.m-tabs .tab:nth-child(' + i + ')'); await sleep(200); await shot('12_menu_' + n); }
    await page.evaluate(() => closeModal());
  });
  await t.done();
})();
