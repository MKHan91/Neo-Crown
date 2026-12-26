// 남은 경로 점검: 실제 터치/키 입력, 펫 3종, 아이템, 시나리오 흐름, hot·클라우드 저장, 가로·데스크톱 화면
const { open, sleep } = require('./lib');
const path = require('path');
(async () => {
  let T = await open(), { page, shot, step } = T;

  await step('title after layout fix', async () => { await shot('40_title'); });

  await step('real touch: tap to move, tap monster, hold to move', async () => {
    await page.evaluate(() => { dbgParty(5, ['arc']); go('meadow'); });
    await sleep(300);
    const p0 = await page.evaluate(() => [W.ctrl.x, W.ctrl.y]);
    await page.touchscreen.tap(195 + 86, 380);          // 오른쪽으로 두 칸쯤
    await sleep(900);
    const p1 = await page.evaluate(() => [W.ctrl.x, W.ctrl.y]);
    // 몬스터 화면 위치를 구해서 누른다
    const pos = await page.evaluate(() => { const t = nearestEnemy(W.ctrl, 6) || nearestEnemy(W.ctrl, 60); const r = R.cv.getBoundingClientRect(); return { x: ((t.fx + 0.5) * 16 - R.ox) * R.S / R.dpr + r.left, y: ((t.fy + 0.4) * 16 - R.oy) * R.S / R.dpr + r.top, name: t.name, on: true }; });
    let tgt = null;
    if (pos.x > 0 && pos.x < 390 && pos.y > 0 && pos.y < 760) { await page.touchscreen.tap(pos.x, pos.y); await sleep(200); tgt = await page.evaluate(() => W.target && W.target.name); }
    await sleep(1500); await shot('41_touch_fight');
    return { p0, p1, pos: [Math.round(pos.x), Math.round(pos.y), pos.name], tgt };
  });

  await step('keyboard', async () => {
    await page.evaluate(() => { dbgParty(5, ['inf']); });
    const a = await page.evaluate(() => [W.ctrl.x, W.ctrl.y]);
    await page.keyboard.down('ArrowRight'); await sleep(700); await page.keyboard.up('ArrowRight');
    await page.keyboard.down('s'); await sleep(500); await page.keyboard.up('s'); await sleep(300);
    const b = await page.evaluate(() => [W.ctrl.x, W.ctrl.y]);
    await page.keyboard.press('m'); await sleep(200); const m1 = await page.evaluate(() => UI.stack.length);
    await page.keyboard.press('Escape'); await sleep(200); const m2 = await page.evaluate(() => UI.stack.length);
    if (a[0] === b[0] && a[1] === b[1]) throw new Error('no key movement');
    return { a, b, m1, m2 };
  });

  await step('pets: dew + pebble, items', async () => {
    return await page.evaluate(() => {
      const out = {};
      dbgParty(14, ['inf'], { pets: [{ kind: 'dew', lv: 7, exp: 0 }, { kind: 'pebble', lv: 12, exp: 0 }], petActive: 0 }); go('mine'); W.auto = true;
      W.ctrl.hp = W.ctrl.maxHp * 0.5; sim(30); out.dew = [petName(W.pet.p), Math.round(W.ctrl.hp)];
      G.s.petActive = 1; setupPet(); const d0 = Math.round(W.ctrl.def); sim(40); out.pebble = [petName(W.pet.p), d0, G.s.kills];
      const f0 = G.s.inv.fruit; useItem('fruit'); out.fruit = [f0, G.s.inv.fruit, !!W.ctrl.buffs.fruit];
      W.auto = false; out.scroll0 = G.s.inv.scroll; useItem('scroll');
      return out;
    }).then(async o => { await sleep(600); o.afterScroll = await page.evaluate(() => [W.map.id, G.s.inv.scroll]); return o; });
  });

  await step('locked portal -> scenario prompt -> fight -> result -> town', async () => {
    await page.evaluate(() => { dbgParty(12, ['inf', 'priest', 'arc']); go('forest', 43, 7); });
    await sleep(200);
    await page.evaluate(() => cmdTapTile(44, 6)); await sleep(900); await shot('42_scn_prompt');
    const title = await page.evaluate(() => UI.stack.length ? UI.stack[0].o.title : null);
    await page.click('#btn-sortie'); await sleep(700);
    await page.evaluate(() => { W.auto = true; sim(14); }); await sleep(400); await shot('43_scn_fight');
    const r = await page.evaluate(() => { let t = 0; while (t < 300 && !W.scn.done) t += sim(1); sim(3); return { t, modal: UI.stack.length ? UI.stack[0].o.title : null, flags: G.s.flags }; });
    await sleep(300); await shot('44_scn_result');
    await page.click('#btn-scn-ok'); await sleep(900);
    const end = await page.evaluate(() => ({ map: W.map.id, hp: G.s.cmd.map(c => c.hp), q: G.s.q.i }));
    // 이제 문이 열렸는지
    await page.evaluate(() => { go('forest', 43, 7); cmdTapTile(44, 6); }); await sleep(1500);
    const mine = await page.evaluate(() => W.map.id);
    await shot('45_mine_entry');
    return { title, r, end, mine };
  });

  await step('equip picker + reset', async () => {
    await page.evaluate(() => { dbgParty(8, ['inf']); G.s.gear.push({ id: 'w_sword_1', plus: 2 }, { id: 'c_str', plus: 0 }); openMenu('cmd'); });
    await sleep(200);
    await page.evaluate(() => equipPicker(0, 'w', UI.stack[0])); await sleep(200); await shot('46_equip');
    await page.click('.modal.small .btn.gold'); await sleep(200);
    const w = await page.evaluate(() => gearName(G.s.cmd[0].eq.w));
    await page.evaluate(() => { closeModal(); resetGame(); }); await sleep(300);
    const st = await page.evaluate(() => ({ started: G.started, title: !document.getElementById('title').hidden, saved: localStorage.getItem(SAVE_KEY) }));
    return { w, st };
  });
  await T.done();

  // ---- hot reload 복원 + 클라우드 저장 모의 ----
  const mk = async (init, vp) => {
    const ENV = require('./env'), { chromium } = ENV.playwright();
    const browser = await chromium.launch({ executablePath: ENV.chrome, headless: true, args: ['--no-sandbox'] });
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, vp || {}));
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
    await pg.route('https://cdn.jsdelivr.net/npm/@fontsource/**', r => r.abort()); await pg.route('https://cdn.jsdelivr.net/npm/galmuri**', r => { const f = ENV.galmuri + r.request().url().split('/dist/')[1]; require('fs').existsSync(f) ? r.fulfill({ path: f }) : r.abort(); });
    if (init) await pg.addInitScript(init);
    await pg.goto('file://' + path.join(__dirname, '..', 'build', 'index.html')); await sleep(800);
    return { browser, pg, errs };
  };
  // 저장 문자열 하나 만들기
  let saveJson;
  { const a = await mk(); saveJson = await a.pg.evaluate(() => { const s = freshSave('구름', 'mage'); s.cmd[0] = freshCmd('구름', 'mage', 9); s.gold = 777; s.savedAt = Date.now() - 60000; return JSON.stringify(s); }); await a.browser.close(); }

  { // hot.data 로 바로 복원
    const a = await mk(`window.claude = { hot: { data: { save: ${JSON.stringify(saveJson)} }, snapshot(fn) { window.__snap = fn; } } };`);
    const r = await a.pg.evaluate(() => ({ started: G.started, name: G.s && G.s.cmd[0].name, lv: G.s && G.s.cmd[0].lv, title: !document.getElementById('title').hidden, snap: typeof window.__snap === 'function' ? JSON.parse(window.__snap().save).gold : null }));
    console.log(a.errs.length ? 'FAIL hot ' + a.errs.join('|') : 'ok   hot restore', JSON.stringify(r)); await a.browser.close();
  }
  const fakeCloud = (docJson, delay) => `
    window.__cloud = { doc: ${docJson ? JSON.stringify({ v: 1, json: docJson }) : 'null'}, sets: 0, dels: 0 };
    window.claude = { use(n) { return Promise.resolve(n === 'user' ? { id: () => Promise.resolve('u_test') } : n === 'db' ? { doc(p) { window.__cloud.path = p; return {
      onSnapshot(next, err) { const t = setTimeout(() => next({ exists: !!window.__cloud.doc, data: () => window.__cloud.doc, metadata: { fromCache: false } }), ${delay}); return () => clearTimeout(t); },
      set(b) { window.__cloud.doc = b; window.__cloud.sets++; return Promise.resolve(); }, delete() { window.__cloud.doc = null; window.__cloud.dels++; return Promise.resolve(); } }; } } : null); } };`;
  { // 클라우드에만 저장이 있을 때: 타이틀에 이어하기가 뜬다
    const a = await mk(fakeCloud(saveJson, 150));
    const has = await a.pg.evaluate(() => !!document.getElementById('btn-continue'));
    await a.pg.click('#btn-continue'); await sleep(600);
    const r = await a.pg.evaluate(() => ({ started: G.started, name: G.s.cmd[0].name, gold: G.s.gold, path: window.__cloud.path, ready: SAVE.ready }));
    await a.pg.evaluate(() => { G.s.gold += 5; SAVE.last = 0; saveGame(true); }); await sleep(200);
    const sets = await a.pg.evaluate(() => [window.__cloud.sets, JSON.parse(window.__cloud.doc.json).gold]);
    console.log(a.errs.length ? 'FAIL cloud-continue ' + a.errs.join('|') : 'ok   cloud continue', JSON.stringify({ has, r, sets })); await a.browser.close();
  }
  { // 새 게임을 먼저 시작했는데 뒤늦게 클라우드 기록이 도착: 물어본다
    const a = await mk(fakeCloud(saveJson, 2500));
    await a.pg.click('#btn-new'); await sleep(200); await a.pg.click('#btn-start'); await sleep(500);
    await a.pg.evaluate(() => { while (UI.stack.length) closeModal(); }); await sleep(2400);
    const t = await a.pg.evaluate(() => ({ modal: UI.stack.length ? UI.stack[0].o.title : null, blocked: SAVE.blocked, sets: window.__cloud.sets }));
    await a.pg.screenshot({ path: path.join(__dirname, 'out', '47_cloud_prompt.png') });
    await a.pg.click('.modal .btn.gold'); await sleep(600);
    const r = await a.pg.evaluate(() => ({ name: G.s.cmd[0].name, lv: G.s.cmd[0].lv, blocked: SAVE.blocked }));
    console.log(a.errs.length ? 'FAIL cloud-late ' + a.errs.join('|') : 'ok   cloud late arrival', JSON.stringify({ t, r })); await a.browser.close();
  }
  { // 클라우드에 아무것도 없을 때: 새 게임 저장이 올라간다
    const a = await mk(fakeCloud(null, 100));
    await a.pg.click('#btn-new'); await sleep(200); await a.pg.click('#btn-start'); await sleep(600);
    await a.pg.evaluate(() => { SAVE.last = 0; G.s.gold += 1; saveGame(true); }); await sleep(200);
    const r = await a.pg.evaluate(() => ({ sets: window.__cloud.sets, has: !!window.__cloud.doc, text: saveStatusText() }));
    console.log(a.errs.length ? 'FAIL cloud-empty ' + a.errs.join('|') : 'ok   cloud empty', JSON.stringify(r)); await a.browser.close();
  }
  // ---- 가로 폰 / 데스크톱 화면 ----
  for (const [name, vp] of [['48_landscape', { viewport: { width: 800, height: 370 }, deviceScaleFactor: 2 }], ['49_desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false }]]) {
    const a = await mk(null, vp);
    await a.pg.screenshot({ path: path.join(__dirname, 'out', name + '_title.png') });
    await a.pg.evaluate(() => { const s = freshSave('한별', 'inf'); s.cmd = ['inf', 'mage', 'arc', 'cav'].map((c, i) => freshCmd(['한별', '도윤', '서아', '지호'][i], c, 9)); s.tips = { battle: 1, auto: 1, forest: 1 }; G.s = s; startGame(false); enterMap('forest'); const t = nearestEnemy(W.ctrl, 60); cmdTapUnit(t); G.speed = 3; });
    await sleep(2500); await a.pg.screenshot({ path: path.join(__dirname, 'out', name + '_play.png') });
    console.log(a.errs.length ? 'FAIL ' + name + ' ' + a.errs.join('|') : 'ok   ' + name); await a.browser.close();
  }
})();
