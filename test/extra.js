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
    // 가까운 몬스터 곁으로 가서 화면에 보이는 그 몬스터를 누르면, 걸어가 닿는 순간 전투가 벌어진다
    const pos = await page.evaluate(() => { const u = W.ctrl, t = W.units.filter(v => v.kind === 'mon').sort((a, b) => cheb(a.x, a.y, u.x, u.y) - cheb(b.x, b.y, u.x, u.y))[0]; const p = nearFree(t.x - 3, t.y, 3); freeOcc(u); place(u, p.x, p.y); camSnap(); t.ai.wt = 99; const q = t2s(t.x, t.y); return { x: q[0], y: q[1], name: t.name }; });
    await sleep(200); await page.touchscreen.tap(pos.x, pos.y); await sleep(2600); await shot('41_touch_fight');
    const b1 = await page.evaluate(() => ({ on: B.on, phase: B.phase, foes: foes().length }));
    if (!b1.on) throw new Error('battle did not start ' + JSON.stringify(b1));
    await page.evaluate(() => bFlee());
    return { p0, p1, pos: [Math.round(pos.x), Math.round(pos.y), pos.name], b1 };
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

  await step('keyboard in battle: move, undo, skill, cancel, attack, end turn', async () => {
    await page.evaluate(() => { dbgParty(12, ['inf', 'arc']); go('meadow'); W.auto = false; fight(); settle(8); bSelect(allies().find(a => a.ci === 0)); });
    const st = () => page.evaluate(() => ({ sel: B.sel && B.sel.c.name, pos: B.sel && [B.sel.x, B.sel.y], tick: B.sel && B.sel.tick, turn: B.turn, phase: B.phase, mode: B.mode, undo: !!B.undo, foeHp: foes().reduce((a, e) => a + e.hp, 0), modal: UI.stack.length }));
    const a = await st();
    const key = await page.evaluate(() => { const u = B.sel; for (const [k, dx, dy] of [['ArrowLeft', -1, 0], ['ArrowUp', 0, -1], ['ArrowDown', 0, 1], ['ArrowRight', 1, 0]]) { const x = u.x + dx, y = u.y + dy; if (B.reach.d[y * B.reach.w + x] === 1 && !unitAt(x, y)) return k; } });
    await page.keyboard.press(key); await sleep(450); const b = await st();
    await page.keyboard.press('z'); await sleep(300); const c = await st();
    await page.keyboard.press(await page.evaluate(() => String(skLoad(B.sel.c).findIndex(s => s.id === 'guard') + 1))); await sleep(150); const d = await st();      // 내 몸에 거는 스킬은 적이 멀어도 켜진다
    await page.keyboard.press('Escape'); await sleep(150); const e = await st();
    await page.keyboard.press(' '); await sleep(2200); const f = await st();      // 닿는 적 가운데 가장 약한 쪽으로 걸어가 친다
    await page.keyboard.press('Enter'); await sleep(300); const g = await st();
    if (b.tick !== a.tick - 15 || (b.pos[0] === a.pos[0] && b.pos[1] === a.pos[1]) || !b.undo) throw new Error('arrow ' + JSON.stringify([a, b]));
    if (c.tick !== a.tick || c.pos[0] !== a.pos[0] || c.pos[1] !== a.pos[1]) throw new Error('undo ' + JSON.stringify([a, c]));
    if (d.mode !== 'skill') throw new Error('skill key ' + JSON.stringify(d));
    if (e.mode === 'skill' || e.modal) throw new Error('escape ' + JSON.stringify(e));
    if (!(f.foeHp < a.foeHp)) throw new Error('space attack ' + JSON.stringify([a, f]));
    if (g.phase === 'player' && g.turn === a.turn) throw new Error('enter did not end the turn ' + JSON.stringify(g));
    await page.evaluate(() => { settle(15); if (B.on) bFlee(); });
    return { key, moved: b.pos, afterUndo: c.pos, skillMode: d.mode, afterEsc: e.mode, dmg: Math.round(a.foeHp - f.foeHp), phase: g.phase };
  });

  await step('pets in battle: dew heals, pebble guards, ember shoots; fruit and scroll', async () => {
    return await page.evaluate(() => {
      const out = {};
      dbgParty(40, ['inf', 'arc'], { pets: [{ kind: 'dew', lv: 7, exp: 0 }, { kind: 'pebble', lv: 12, exp: 0 }, { kind: 'ember', lv: 6, exp: 0 }], petActive: 0 }); go('mine'); W.auto = false;
      fight(); settle(8); const u = allies().find(a => a.ci === 0); u.hp = Math.round(u.maxHp * .4); const h0 = u.hp; foes().forEach(e => { e.atk = 1; });
      bEndTurn(); settle(25); out.dew = [petName(W.pet.p), h0, Math.round(u.hp)];      // 다음 아군 턴이 시작되면 물결이가 채워 준다
      const f0 = G.s.inv.fruit, t0 = u.tick; bSelect(u); out.fruitInBattle = [useItem('fruit'), f0 - G.s.inv.fruit, u.tick - t0];
      bFlee(); const d1 = W.ctrl.def; G.s.petActive = 1; setupPet(); out.pebble = [petName(W.pet.p), Math.round(d1), Math.round(W.ctrl.def)];
      G.s.petActive = 2; setupPet(); W.grace = 0; fight(); settle(8); foes().forEach(e => { e.maxHp = e.hp = 9e5; }); const fh = foes().reduce((a, e) => a + e.hp, 0);
      bEndTurn(); let w = 0; while (w < 3 && !W.proj.length) w += sim(0.05); settle(25); out.ember = [petName(W.pet.p), Math.round(fh - foes().reduce((a, e) => a + e.hp, 0))];
      bFlee(); const f1 = G.s.inv.fruit; out.fruitInField = [useItem('fruit'), f1 - G.s.inv.fruit];
      out.scroll0 = G.s.inv.scroll; useItem('scroll');
      if (!(out.dew[2] > out.dew[1] - 1) || out.fruitInBattle[1] !== 1 || !(out.pebble[2] > out.pebble[1]) || !(out.ember[1] > 0)) throw new Error(JSON.stringify(out));
      return out;
    }).then(async o => { await sleep(700); o.afterScroll = await page.evaluate(() => [W.map.id, G.s.inv.scroll]); if (o.afterScroll[0] !== 'town' || o.afterScroll[1] !== o.scroll0 - 1) throw new Error('scroll ' + JSON.stringify(o)); return o; });
  });

  await step('locked portal -> scenario prompt -> fight -> result -> town', async () => {
    await page.evaluate(() => { dbgParty(32, ['inf', 'priest', 'arc', 'mage'], { flags: { s0: 1 } }); go('forest', 43, 7); });
    await sleep(200);
    await page.evaluate(() => cmdTapTile(44, 6)); await sleep(900); await shot('42_scn_prompt');
    const title = await page.evaluate(() => UI.stack.length ? UI.stack[0].o.title : null);
    await page.click('#btn-sortie'); await sleep(700);
    await page.evaluate(() => { W.auto = true; sim(8); }); await sleep(400); await shot('43_scn_fight');
    const r = await page.evaluate(() => { let t = 0; while (t < 900 && !W.scn.done) t += sim(1); sim(4); return { t, turn: B.turn, modal: UI.stack.length ? UI.stack[0].o.title : null, flags: G.s.flags }; });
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
  await step('the map: smooth, up to date, shows where the hero stands, opens large in every field and dungeon, and leads to its gates', async () => {
    const at = (box, pin) => page.evaluate(([box, pin]) => { const b = document.querySelector(box).getBoundingClientRect(), p = document.querySelector(pin).getBoundingClientRect(), [X, Y] = feet(W.ctrl); return Math.hypot(p.x - b.x - X / W.map.w / 16 * b.width, p.y - b.y - Y / W.map.h / 16 * b.height); }, [box, pin]), out = {};
    for (const [z, x, y] of [['meadow', 24, 20], ['forest', 31, 24], ['mine', 26, 20], ['marsh', 22, 21], ['citadel', 20, 18], ['abyss', 20, 6]]) {
      await page.evaluate(([z, x, y]) => { while (UI.stack.length) closeModal(); dbgParty(30, ['inf']); Object.assign(G.s.flags, { s0: 1, s1: 1, s2: 1, s3: 1, s4: 1 }); go(z, x, y); W.grace = 99; }, [z, x, y]); await sleep(1500); const o = out[z] = {};
      Object.assign(o, await page.evaluate(() => { const c = document.querySelector('#mini'), sig = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.reduce((a, v) => (a * 31 + v) | 0, 7), a = sig(W.map.mini); W.map.mini = null; return { sharp: c.width >= c.clientWidth * devicePixelRatio - 1 && getComputedStyle(c).imageRendering === 'auto', fresh: a === sig(mapBase(W.map)) }; }));
      o.off = [await at('#mini', '#mini-me .me-pin')]; await page.touchscreen.tap(...await page.evaluate(() => { const b = document.querySelector('#mini').getBoundingClientRect(); return [b.x + 20, b.y + 20]; })); await sleep(250);
      if (z === 'meadow') await shot('44_map'); o.off.push(await at('.tm-pic', '.tm-pic .me-pin')); o.pins = await page.evaluate(() => document.querySelectorAll('.tm-pin').length === W.map.portals.length);
      o.to = await page.evaluate(z => { const f0 = fadeTo, L = W.map.portals, N = L.length, seen = []; fadeTo = fn => fn(); for (let i = 0; i < N; i++) { if (!UI.stack.length) openMap(); document.querySelectorAll('.tm-row')[i].click(); W.units = W.units.filter(u => u.kind !== 'mon'); W.occ.fill(null); for (let t = 0; t < 40 && W.map.id === z && !UI.stack.length; t++) sim(1); /* 닿으면 멈춘다: 문 너머의 몬스터에게 전멸하면 마을로 실려 간다 */ seen.push(W.map.id !== z ? W.map.id : (document.querySelector('.modal h2') || {}).textContent); while (UI.stack.length) closeModal(); if (W.map.id !== z) go(z); } fadeTo = f0; return seen; }, z);
      o.want = await page.evaluate(() => W.map.portals.map(p => p.to || '')); if (!o.sharp || !o.fresh || !o.pins || o.off.some(d => d > 1.2) || o.to.length !== o.want.length || o.to.some((v, i) => !v || (o.want[i] && v !== o.want[i]))) throw new Error(z + ' ' + JSON.stringify(o));
    }
    return Object.fromEntries(Object.entries(out).map(([k, o]) => [k, o.to.join()]));
  });

  await step('party strip: labels, and faces that stay put', async () => {
    const r = await page.evaluate(() => {
      dbgParty(18, ['inf', 'priest', 'pike']); G.s.cmd[1].exp = Math.round(expNeed(18) * .48); go('forest', 20, 20); hudRebuild(); const pic = () => [...document.querySelectorAll('.pm canvas')], a = pic(), o = { txt: [...document.querySelectorAll('.pmw small')].map(e => [...e.children].map(x => x.textContent).join(' ')) };
      setLeader(1); hudRebuild(); const b = pic(); o.kept = a.length === 3 && a.every((c, i) => c === b[i]); o.on = [...document.querySelectorAll('.pm')].findIndex(e => e.classList.contains('on'));
      G.s.cmd[2].bench = 1; hudRebuild(); o.away = pic().length; G.s.cmd[2].bench = 0; hudRebuild(); o.back = pic().length; return o;
    });
    if (r.txt.join('|') !== 'Lv.18 Exp 0%|Lv.18 Exp 48%|Lv.18 Exp 0%' || !r.kept || r.on !== 1 || r.away !== 2 || r.back !== 3) throw new Error(JSON.stringify(r)); return r;
  });
  await step('baked pictures sit in ordinary memory, under a limit', async () => {      // 그래픽 메모리에 두면 장치가 초기화될 때 지워져 캐릭터가 사라진다
    const r = await page.evaluate(() => {
      dbgParty(60, ['inf', 'priest', 'mage', 'cav']); go('marsh', 8, 20); fight(); settle(20); render(); hudRebuild();
      const safe = c => c.getContext('2d').getContextAttributes().willReadFrequently === true, L = [W.map.groundS || (bakeGroundSoft(W.map), W.map.groundS), ...W.units.map(u => unitFrame(u).c), ...document.querySelectorAll('.pm canvas, .sk canvas')], o = { n: L.length > 15, safe: L.every(safe), main: safe(R.cv) }, max = FRM.max;
      const u = W.ctrl, a = unitFrame(u); FRM.max = 6e6; for (const st in ART_N) for (let i = 0; i < ART_N[st]; i++) u.spr.get(st, i); o.kept = FRM.n <= 6e6 && FRM.m.size > 3; o.again = u.spr.get('idle', 0).c.width > 50; FRM.max = max; bFlee(); return o;
    });
    if (JSON.stringify(r) !== '{"n":true,"safe":true,"main":false,"kept":true,"again":true}') throw new Error(JSON.stringify(r)); return r;
  });
  await step('slow phones: picture quality steps down only when it stays slow, and is kept', async () => {
    const r = await page.evaluate(() => {
      const o = {}, run = (dt, sec) => { for (let t = 0; t < sec; t += dt) quality(dt); return R.q; }, f = frame; frame = () => { };
      setQuality(0); R.bad = R.qn = R.qt = 0; o.good = run(1 / 60, 10); o.hitch = [run(.05, 1.6), run(1 / 60, 3)]; o.slow = run(1 / 30, 4.5); o.cap = [R.cap, R.cv.width / R.w]; o.floor = run(.05, 60); o.saved = localStorage.getItem(QKEY); setQuality(0);
      const n = _txt.size; for (let i = 0; i < 400; i++) softText(R.ctx, 't' + i, 9, 9, '#ffffff', 12); o.txt = _txt.size <= 151; _txt.clear(); frame = f; return o;
    });
    if (r.good || r.hitch.join() !== '0,0' || r.slow !== 1 || r.cap.join() !== '1.5,1.5' || r.floor !== 3 || r.saved !== '3' || !r.txt) throw new Error(JSON.stringify(r)); return r;
  });
  await T.done();

  // ---- hot reload 복원 + 클라우드 저장 모의 ----
  const mk = async (init, vp) => {
    const ENV = require('./env'), { chromium } = ENV.playwright();
    const browser = await chromium.launch({ executablePath: ENV.chrome, headless: true, args: ['--no-sandbox'] });
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, vp || {}));
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
    await pg.route('https://cdn.jsdelivr.net/npm/@fontsource/**', r => r.abort());      // 웹 글꼴 없이도 뜨는지 함께 본다
    if (init) await pg.addInitScript(init);
    await pg.goto('file://' + path.join(process.env.BUILD_DIR || path.join(__dirname, '..', 'build'), 'index.html')); await sleep(800);
    return { browser, pg, errs };
  };
  // 저장 문자열 하나 만들기
  let saveJson;
  { const a = await mk(); saveJson = await a.pg.evaluate(() => { const s = freshSave('구름', 'mage'); s.cmd[0] = freshCmd('구름', 'mage', 9); s.gold = 777; s.savedAt = Date.now() - 60000; return JSON.stringify(s); }); await a.browser.close(); }

  { // hot.data 로 바로 복원
    const a = await mk(`window.claude = { hot: { data: { save: ${JSON.stringify(saveJson)} }, snapshot(fn) { window.__snap = fn; } } };`);
    const r = await a.pg.evaluate(() => ({ started: G.started, name: G.s && G.s.cmd[0].name, lv: G.s && G.s.cmd[0].lv, title: !document.getElementById('title').hidden, snap: typeof window.__snap === 'function' ? JSON.parse(window.__snap().save).gold : null }));
    if (a.errs.length) process.exitCode = 1; console.log(a.errs.length ? 'FAIL hot ' + a.errs.join('|') : 'ok   hot restore', JSON.stringify(r)); await a.browser.close();
  }
  const fakeCloud = (docJson, delay) => `
    window.__cloud = { docs: {}, sets: 0, dels: 0, get doc() { return this.docs['data/users/u_test/save'] || null; } }; ${docJson ? "__cloud.docs['data/users/u_test/save'] = " + JSON.stringify({ v: 1, json: docJson }) + ';' : ''}
    window.claude = { use(n) { return Promise.resolve(n === 'user' ? { id: () => Promise.resolve('u_test') } : n === 'db' ? { doc(p) { const D = window.__cloud.docs; return {
      onSnapshot(next, err) { const t = setTimeout(() => next({ exists: !!D[p], data: () => D[p], metadata: { fromCache: false } }), ${delay}); return () => clearTimeout(t); },
      set(b) { D[p] = b; window.__cloud.sets++; window.__cloud.path = p; return Promise.resolve(); }, delete() { delete D[p]; window.__cloud.dels++; return Promise.resolve(); } }; } } : null); } };`;
  { // 클라우드에만 저장이 있을 때: 타이틀에 이어하기가 뜬다
    const a = await mk(fakeCloud(saveJson, 150));
    const has = await a.pg.evaluate(() => !!document.getElementById('btn-continue'));
    await a.pg.click('#btn-continue'); await sleep(600);
    const r = await a.pg.evaluate(() => ({ started: G.started, name: G.s.cmd[0].name, gold: G.s.gold, path: window.__cloud.path, ready: SAVE.ready }));
    await a.pg.evaluate(() => { G.s.gold += 5; SAVE.last = 0; saveGame(true); }); await sleep(200);
    const sets = await a.pg.evaluate(() => [window.__cloud.sets, JSON.parse(window.__cloud.doc.json).gold]);
    if (a.errs.length) process.exitCode = 1; console.log(a.errs.length ? 'FAIL cloud-continue ' + a.errs.join('|') : 'ok   cloud continue', JSON.stringify({ has, r, sets })); await a.browser.close();
  }
  { // 새 게임을 먼저 시작했는데 뒤늦게 클라우드 기록이 도착: 물어본다
    const a = await mk(fakeCloud(saveJson, 7000));
    await a.pg.click('#btn-new'); await sleep(200); await a.pg.click('#btn-start'); await sleep(500);
    await a.pg.evaluate(() => { while (UI.stack.length) closeModal(); }); await a.pg.waitForFunction(() => UI.stack.length, null, { timeout: 15000 });      // 시작하는 데 오래 걸려도 기록이 그보다 늦게 오게 넉넉히 미뤘다
    const t = await a.pg.evaluate(() => ({ modal: UI.stack.length ? UI.stack[0].o.title : null, blocked: SAVE.blocked, sets: window.__cloud.sets }));
    await a.pg.screenshot({ path: path.join(__dirname, 'out', '47_cloud_prompt.png') });
    await a.pg.click('.modal .btn.gold'); await sleep(600);
    const r = await a.pg.evaluate(() => ({ name: G.s.cmd[0].name, lv: G.s.cmd[0].lv, blocked: SAVE.blocked }));
    if (a.errs.length) process.exitCode = 1; console.log(a.errs.length ? 'FAIL cloud-late ' + a.errs.join('|') : 'ok   cloud late arrival', JSON.stringify({ t, r })); await a.browser.close();
  }
  { // 클라우드에 아무것도 없을 때: 새 게임 저장이 올라간다
    const a = await mk(fakeCloud(null, 100));
    await a.pg.click('#btn-new'); await sleep(200); await a.pg.click('#btn-start'); await sleep(600);
    await a.pg.evaluate(() => { SAVE.last = 0; G.s.gold += 1; saveGame(true); }); await sleep(200);
    const r = await a.pg.evaluate(() => ({ sets: window.__cloud.sets, has: !!window.__cloud.doc, text: saveStatusText() }));
    if (a.errs.length) process.exitCode = 1; console.log(a.errs.length ? 'FAIL cloud-empty ' + a.errs.join('|') : 'ok   cloud empty', JSON.stringify(r)); await a.browser.close();
  }
  // ---- 가로 폰 / 데스크톱 화면 ----
  for (const [name, vp] of [['48_landscape', { viewport: { width: 800, height: 370 }, deviceScaleFactor: 2 }], ['49_desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false }]]) {
    const a = await mk(null, vp);
    await a.pg.screenshot({ path: path.join(__dirname, 'out', name + '_title.png') });
    await a.pg.evaluate(() => { const s = freshSave('라무', 'inf'); s.cmd = ['inf', 'mage', 'arc', 'cav'].map((c, i) => freshCmd(['라무', '도윤', '서아', '지호'][i], c, 9)); s.tips = { battle: 1, srpg: 1, auto: 1, forest: 1 }; s.seen = { town: 1, forest: 1 }; G.s = s; startGame(false); enterMap('forest'); const u = W.ctrl, m = W.units.filter(v => v.kind === 'mon').sort((a, b) => cheb(a.x, a.y, u.x, u.y) - cheb(b.x, b.y, u.x, u.y))[0], p = nearFree(m.x - 2, m.y, 3); freeOcc(u); place(u, p.x, p.y); camSnap(); battleStart(m, {}); });
    await sleep(2800); await a.pg.screenshot({ path: path.join(__dirname, 'out', name + '_play.png') });
    if (a.errs.length) process.exitCode = 1; console.log(a.errs.length ? 'FAIL ' + name + ' ' + a.errs.join('|') : 'ok   ' + name); await a.browser.close();
  }
})();
