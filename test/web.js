// 별자리판 점검: 별 그물의 모양, 효과 하나하나가 실제 전투에 들어가는지, 저장·되돌리기, 손으로 끌고 눌러 켜는 화면
const { open } = require('./lib');
(async () => {
  const T = await open(), { page, shot, step, sleep } = T;
  await step('the map is whole', async () => {
    const r = await page.evaluate(() => {
      const w = webMap(), bad = [], seen = new Set(['i.0']), q = ['i.0']; for (const k of q) for (const j of w.N[k].to) if (!seen.has(j)) { seen.add(j); q.push(j); }
      if (seen.size !== w.L.length) bad.push('cut off ' + (w.L.length - seen.size)); const nm = {};
      for (const o of w.L) { for (const k in o.e) if (!WK[k] || !isFinite(o.e[k])) bad.push(o.id + ' ' + k); if (o.ic && !SKG[o.ic]) bad.push('icon ' + o.ic); if (o.el && !EL[o.el]) bad.push('element ' + o.el); if (o.t === 'n' || o.t === 'k') { if (nm[o.name]) bad.push('same name ' + o.name); nm[o.name] = 1; } if (o.t !== 'o' && !webFmt(o.e).length) bad.push('empty ' + o.id); }
      const el = new Set(CLASS_ORDER.flatMap(k => CLASSES[k].skills.map(s => s.el).filter(Boolean))); for (const e of el) if (!WK[e]) bad.push('no star for ' + e);
      const ids = JSON.stringify(w.L.map(o => o.id)); return { n: w.L.length, big: Object.keys(nm).length, bad: [...new Set(bad)].slice(0, 12), ids: ids.length };
    });
    if (r.bad.length || r.n < 1200) throw new Error(JSON.stringify(r)); return r;
  });
  await step('stars change the numbers they name', async () => {
    const r = await page.evaluate(() => {
      const bad = [], N = webMap().N, c0 = k => { dbgParty(60, [k, k === 'priest' ? 'inf' : 'priest']); go('citadel'); fight(); settle(20); const u = allies().find(a => a.ci === 0); u.c.web = []; applyCmdStats(u); return u; };
      const wear = (u, e) => { const o = Object.assign({}, e); u.c.web = ['x']; _webE.set(u.c.web, o); applyCmdStats(u); };
      let u = c0('inf'); const b = { atk: u.atk, matk: u.matk, def: u.def, mdef: u.mdef, maxHp: u.maxHp, maxMp: u.maxMp, crit: u.crit, maxTick: u.maxTick, mvc: u.mvc, range: u.range, ac: u.ac }, up = (e, k, f) => { wear(u, e); if (!f(u[k], b[k])) bad.push(k + ' ' + b[k] + '→' + u[k]); };
      up({ atk: 50 }, 'atk', (n, o) => Math.abs(n / o - 1.5) < .02); up({ matk: 50 }, 'matk', (n, o) => n > o); up({ def: 50 }, 'def', (n, o) => n > o * 1.4); up({ mdef: 50 }, 'mdef', (n, o) => n > o * 1.2); up({ hp: 50 }, 'maxHp', (n, o) => n > o * 1.3); up({ mp: 50 }, 'maxMp', (n, o) => n > o * 1.3); up({ crit: 10 }, 'crit', (n, o) => Math.abs(n - o - .1) < .001); up({ noCrit: 1 }, 'crit', n => n === 0); up({ tick: 10 }, 'maxTick', (n, o) => n === o + 10); up({ mv: 30 }, 'mvc', (n, o) => n < o); up({ rng: 1 }, 'range', (n, o) => n === o + 1); up({ bfree: 25 }, 'ac', n => n === 30); up({ str: 40 }, 'atk', (n, o) => n > o); up({ d2a: 60 }, 'atk', (n, o) => n > o); up({ hp: -30 }, 'maxHp', (n, o) => n < o);
      // 때리는 피해: 우연을 멈추고 한 대씩 재 본다
      const R = Math.random; Math.random = () => .5; const e = foes()[0], hurt = (E, o, set, dst) => { wear(u, E); u.buffs = {}; u.hp = u.maxHp; u.crit = 0; const t = dst || e; t.dead = false; Object.assign(t, { hp: 5e5, maxHp: 1e6, buffs: {}, def: 0, mdef: 0, undead: false }); if (set) set(t, u); const h0 = t.hp; hit(u, t, Object.assign({ mult: 1 }, o)); return h0 - t.hp; };
      const sk = { sk: 1, el: 'fire' }, wide = { sk: 1, el: 'fire', wide: true };
      for (const [k, o, set] of [['basic', {}], ['skill', sk], ['fire', sk], ['one', sk], ['area', wide], ['first', {}, t => { t.hp = t.maxHp; }], ['exec', {}, t => { t.hp = t.maxHp * .2; }], ['low', {}, (t, a) => { a.hp = a.maxHp * .4; }], ['full', {}], ['und', {}, t => { t.undead = true; }], ['ill', {}, t => { t.buffs.slow = 2; }]]) { const a = hurt({}, o, set), z = hurt({ [k]: 100 }, o, set); if (Math.abs(z / a - 2) > .06) bad.push(k + ' ' + a + '→' + z); }
      if (Math.abs(hurt({ ice: 100 }, sk) / hurt({}, sk) - 1) > .03) bad.push('ice helps fire'); u.crit = 0; const x0 = e.x; e.x = u.x + 1; e.y = u.y; const plain = hurt({}, {}), n1 = hurt({ near: 100 }, {}), f1 = hurt({ far: 100 }, {}); e.x = u.x + 4; const away = hurt({}, {}), f2 = hurt({ far: 100 }, {}), n2 = hurt({ near: 100 }, {}); e.x = x0; if (n1 < plain * 1.9 || f2 < away * 1.9 || f1 > plain * 1.1 || n2 > away * 1.1) bad.push('far/near ' + [plain, n1, f1, away, f2, n2]);
      const take = E => { wear(u, E); u.hp = u.maxHp; u.mp = u.maxMp; u.buffs = {}; const h0 = u.hp; e.atk = 400; e.matk = 400; hit(e, u, { mult: 1 }); return [h0 - u.hp, u.maxMp - u.mp]; }, t0 = take({}), t1 = take({ take: 30 }), t2 = take({ mind: 40 }); if (!(t1[0] < t0[0] * .75)) bad.push('take ' + t0 + ' ' + t1); if (!(t2[1] > 0 && t2[0] < t0[0])) bad.push('mind ' + t2);
      Math.random = R; wear(u, { last: 1 }); u.lasted = 0; u.buffs = {}; u.hp = 5; e.atk = e.matk = 9e4; let i = 0; while (u.hp > 1 && i++ < 60) hit(e, u, { mult: 1 }); if (u.dead || u.hp !== 1) bad.push('last ' + u.hp);
      wear(u, { cost: 50, mpc: 50 }); const s0 = skLoad(u.c)[0]; if (skCost(u, s0) >= s0.cost || skMp(u, s0) >= s0.mp) bad.push('cost'); wear(u, { hpCast: 1 }); if (skMp(u, s0) !== 0 || !(skHp(u, s0) > 0)) bad.push('hpCast');
      wear(u, { leech: 50, ktick: 20, kheal: 5, burnC: 100, dot: 100 }); u.hp = 10; Object.assign(e, { hp: 1e5, maxHp: 1e5, dead: false, buffs: {}, dot: {} }); hit(u, e, { mult: 1 }); if (u.hp <= 10) bad.push('leech'); if (!e.buffs.burn && !e.d.boss) bad.push('burn chance'); return bad;
    });
    if (r.length) throw new Error(r.join(' | ')); return 'ok';
  });
  await step('paths, limits, giving back and saves', async () => {
    const r = await page.evaluate(() => {
      const bad = [], N = webMap().N; dbgParty(30, ['mage', 'inf']); G.s.flags = {}; const c = G.s.cmd[0]; c.web = []; if (webLeft(c) !== 29) bad.push('points ' + webLeft(c)); G.s.flags.s1 = 1; if (webLeft(c) !== 31) bad.push('boss points'); delete G.s.flags.s1;
      const goal = 'm.5.6', p = webPath(c, goal), n = webTake(c, goal); if (!n || n !== p.length || !c.web.includes(goal)) bad.push('take ' + n); if (webTake(c, 'i.k.0')) bad.push('took more than it had'); const mid = p[1], d = webDrops(c, mid); if (d.length !== c.web.length - 1) bad.push('drops ' + d.length + '/' + c.web.length);
      for (const k of CLASS_ORDER) for (const lv of [2, 20, 60, 110]) { const x = freshCmd('가', k, lv); G.s.cmd.push(x); webAuto(x); if (webLeft(x) !== 0) bad.push(k + lv + ' left ' + webLeft(x)); const was = x.web.length; webClean(x); if (x.web.length !== was) bad.push(k + lv + ' broken path ' + was + '→' + x.web.length); G.s.cmd.pop(); }
      const s = JSON.parse(JSON.stringify(G.s)); s.cmd[0].web = s.cmd[0].web.concat(['m.k.3', 'zzz', 'a.0']); const m = migrate(s); if (m.cmd[0].web.length !== c.web.length) bad.push('dirty save ' + m.cmd[0].web.length); const o = JSON.parse(JSON.stringify(G.s)); o.v = 5; for (const x of o.cmd) delete x.web; const y = migrate(o); if (y.v !== G.s.v || !Array.isArray(y.cmd[0].web)) bad.push('old save'); return bad;
    });
    if (r.length) throw new Error(r.join(' | ')); return 'ok';
  });
  await step('drag, pinch and tap', async () => {
    await page.evaluate(() => { while (UI.stack.length) closeModal(); dbgParty(60, ['inf', 'priest']); G.s.cmd[0].web = []; if (B.on) { B.on = false; } go('town'); openMenu('tree'); }); await sleep(300); await shot('63_web_button'); await page.click('#btn-web'); await sleep(500); await shot('64_web');
    const at = id => page.evaluate(id => { const o = webMap().N[id], r = document.querySelector('.web-cv').getBoundingClientRect(); return [(o.x - WV.x) * WV.z + r.left + r.width / 2, (o.y - WV.y) * WV.z + r.top + r.height / 2]; }, id);
    let p = await at('i.2.0'); await page.touchscreen.tap(p[0], p[1]); await sleep(250); if (await page.evaluate(() => WV.sel) !== 'i.2.0') throw new Error('tap picked ' + await page.evaluate(() => WV.sel)); await shot('65_web_path'); await page.click('#web-on'); await sleep(200);
    const on = await page.evaluate(() => G.s.cmd[0].web.length); if (on < 3) throw new Error('lit ' + on); await page.click('#web-auto'); await sleep(300); const left = await page.evaluate(() => [webLeft(G.s.cmd[0]), WV.x]); if (left[0]) throw new Error('left ' + left);
    const box = await page.evaluate(() => { const r = document.querySelector('.web-cv').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await page.mouse.move(box[0], box[1]); await page.mouse.down(); await page.mouse.move(box[0] - 90, box[1] + 30, { steps: 5 }); await page.mouse.up(); await sleep(200); if (Math.abs(await page.evaluate(() => WV.x) - left[1]) < 50) throw new Error('did not move');
    await page.evaluate(() => { WV.x = 0; WV.y = -1300; WV.z = .2; dispatchEvent(new Event('resize')); }); await sleep(400); await shot('66_web_far'); await page.evaluate(() => { WV.x = WV.y = 0; WV.z = .11; dispatchEvent(new Event('resize')); }); await sleep(400); await shot('67_web_all');
    const ms = await page.evaluate(async () => { const t = []; for (let i = 0; i < 12; i++) { const a = performance.now(); dispatchEvent(new Event('resize')); await new Promise(r => requestAnimationFrame(r)); t.push(performance.now() - a); } return Math.round(t.sort((a, b) => a - b)[6]); }); await page.setViewportSize({ width: 844, height: 390 }); await page.evaluate(() => { WV.y = -1000; WV.z = .5; }); await sleep(400); await shot('68_web_wide'); return { on, ms };
  });
  await step('turning every star off: too little gold says so, enough gold clears the map', async () => {
    const open = async gold => { await page.evaluate(g => { while (UI.stack.length) closeModal(); dbgParty(30, ['inf', 'priest']); G.s.gold = g; const c = G.s.cmd[0]; c.web = []; webAuto(c); webWin(0); }, gold); await sleep(200); await page.click('#web-clear'); await sleep(200); };
    const now = () => page.evaluate(() => ({ n: G.s.cmd[0].web.length, gold: G.s.gold, top: UI.stack[UI.stack.length - 1].o.title }));
    await open(100); let r = await now(); if (r.n !== 29 || r.gold !== 100 || r.top !== '골드가 부족합니다') throw new Error('poor ' + JSON.stringify(r)); await shot('67_web_poor');
    await open(1e6); await page.click('.modal.small .btn.gold'); await sleep(200); r = await now(); if (r.n || r.gold !== 1e6 - (920 * 29 >> 1)) throw new Error('rich ' + JSON.stringify(r));
    await page.click('#web-clear'); await sleep(250); const see = await page.evaluate(() => { const d = document.getElementById('deny'), b = d.getBoundingClientRect(); d.style.pointerEvents = 'auto'; const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); d.style.pointerEvents = ''; return [d.textContent, e === d, getComputedStyle(d).opacity]; });
    if (see[0] !== '켠 별이 없습니다' || !see[1] || +see[2] < .9) throw new Error('hidden message ' + JSON.stringify(see)); await shot('68_web_none');
    await page.evaluate(() => { while (UI.stack.length) closeModal(); uiDeny('시험'); }); if (!await page.evaluate(() => document.getElementById('deny').parentNode.id === 'hud')) throw new Error('message did not go back');
  });
  await T.done();
})();
