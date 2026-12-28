// 장비와 성장 점검: 직업별 칸, 상점, 드랍, 저장 정리와 변환, 한꺼번에 장착, 전직 때의 장비, 직접 나누는 능력치, 점점 힘들어지는 레벨업: node test/gear.js
const { open } = require('./lib');
(async () => {
  const T = await open(), { page, step, shot, sleep } = T, tap = re => page.evaluate(re => { const m = [...document.querySelectorAll('.modal')].pop(), b = [...m.querySelectorAll('button')].find(x => new RegExp(re).test((x.getAttribute('aria-label') || '') + '|' + x.textContent) && !x.disabled); if (!b) throw new Error('no button ' + re); b.click(); }, re);

  await step('every class has its own eight slots at every grade', async () => {
    const r = await page.evaluate(() => {
      const bad = [], names = {}; for (const cls of CLASS_ORDER) { names[cls] = SLOTS.map(sl => slotName(cls, sl)).join(' '); const c = freshCmd('x', cls, 110);
        for (let t = 0; t < NT; t++) for (const sl of SLOTS) { const id = /[lr]/.test(sl) ? 'c_' + CLASSES[cls].main[0] + '_' + t : slotId(cls, sl, t), g = gearInfo(id); if (!g || !fits(sl, g) || !canEquip(c, g) || !(g.price > 0) || /undefined|NaN/.test(gearName({ id }) + gearStat({ id }))) bad.push(id); }
        for (const o of CLASS_ORDER) if (o !== cls && canEquip(c, gearInfo(slotId(o, 'w', 0)))) bad.push(cls + ' can hold ' + o); }
      return { bad, names };
    });
    if (r.bad.length || new Set(Object.values(r.names)).size !== 6) throw new Error(JSON.stringify(r)); return r.names;
  });

  await step('every item has its own picture, and grades look different', async () => {
    const r = await page.evaluate(async () => {
      const im = {}, bad = [], seen = {}, load = f => im[f] = im[f] || new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = f; });
      const look = async (id, el) => {      // 화면에 놓일 그림 칸을 그대로 오려 본다
        const st = el.style, n = parseFloat(st.backgroundSize) / 100, k = Math.round(parseFloat(st.backgroundPosition) / 100 * (n - 1)), f = st.backgroundImage.slice(5, -2), i = await load(f); if (!i) return bad.push(id + ' no file ' + f);
        const c = document.createElement('canvas'), h = i.naturalHeight; c.width = c.height = 32; if (i.naturalWidth !== h * n || !(k >= 0 && k < n)) return bad.push(id + ' cell ' + [k, n, i.naturalWidth, h]);
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, k * h, 0, h, h, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; let ink = 0, key = ''; for (let q = 0; q < d.length; q += 4) { if (d[q + 3] > 128) ink++; key += d[q + 3] < 99 ? '.' : String.fromCharCode(65 + (d[q] >> 5), 65 + (d[q + 1] >> 5), 65 + (d[q + 2] >> 5)); }
        if (ink < 90) bad.push(id + ' empty ' + ink); if (seen[key]) bad.push(id + ' same as ' + seen[key]); seen[key] = id;
      };
      for (const sl in NOUN) for (const ty in NOUN[sl]) for (let t = 0; t < NT; t++) await look(sl + '_' + ty + '_' + t, gearIcon(gearInfo(sl + '_' + ty + '_' + t)));
      for (const b in BRACE) for (let t = 0; t < NT; t++) await look('c_' + b + '_' + t, gearIcon(gearInfo('c_' + b + '_' + t))); for (const a in ACC) await look(a, gearIcon(gearInfo(a)));
      for (const i in ITEMS) await look(i, useIcon(ITEMS[i].icon)); for (const k in PETS) await look('egg ' + k, useIcon('egg_' + k)); return { bad, n: Object.keys(seen).length };
    });
    if (r.bad.length) throw new Error(r.bad.slice(0, 12).join(' | ')); return r.n;
  });

  await step('drops: grades by monster, mostly for our classes, options stay in range', async () => {
    const r = await page.evaluate(() => {
      const q = [0, 1, 2].map(k => { const n = [0, 0, 0, 0]; for (let i = 0; i < 3000; i++) n[dropGear(50, k, 'mage').q | 0]++; return n.map(x => +(x / 3000).toFixed(2)); }), bad = [], seen = {};
      for (let i = 0; i < 3000; i++) { const cls = CLASS_ORDER[i % 6], it = dropGear(1 + i % 110, i % 3, cls), g = gearInfo(it.id); seen[g.slot] = 1; if (g.cls && !g.cls.includes(cls)) bad.push('class ' + it.id); const n = (it.op || []).length; if (n < OPS[it.q | 0][0] || n > OPS[it.q | 0][1] || new Set((it.op || []).map(o => o[0])).size !== n) bad.push('ops ' + JSON.stringify(it)); if (JSON.stringify(normGear(it)) !== JSON.stringify(it.q ? it : { id: it.id, plus: 0 })) bad.push('norm ' + JSON.stringify(it) + JSON.stringify(normGear(it))); if (/undefined|NaN/.test(gearName(it) + gearOps(it))) bad.push('name'); }
      dbgParty(40, ['inf', 'priest', 'arc', 'mage']); go('mine'); G.s.gear = []; const m = monUnit('golem', 40); Math.r0 = Math.random; let n = 0; for (let i = 0; i < 400; i++) { dropLoot(Object.assign(m, { x: 5, y: 5 })); } n = G.s.gear.length; const el = monUnit('cgolem', 48); G.s.gear = []; dropLoot(Object.assign(el, { x: 5, y: 5 })); const many = G.s.gear.length; G.s.gear = [];
      for (let i = 0; i < 120; i++) addGear({ id: 'w_sword_0', plus: 0 }, true); addGear({ id: 'w_sword_9', plus: 0, q: 3, op: [['str', 9]] }, true); for (let i = 0; i < 120; i++) addGear({ id: 'w_sword_0', plus: 0 }, true); return { q, bad: bad.slice(0, 3), slots: Object.keys(seen).sort().join(''), n, many, bag: G.s.gear.length, kept: G.s.gear.some(x => x.q === 3) };
    });
    if (r.bad.length || r.slots !== 'abcghow' || r.q[0][3] > .03 || r.q[1][0] || r.q[2][0] || r.q[2][1] || r.n < 20 || r.many < 1 || r.bag !== 80 || !r.kept) throw new Error(JSON.stringify(r)); return r;
  });

  await step('saves: junk is dropped, an old three-slot save is filled in', async () => {
    const r = await page.evaluate(() => {
      const junk = [null, 5, {}, { id: 'w_sword_99' }, { id: 'w_toString_1' }, { id: 'constructor' }, { id: 'o_shield_2', plus: 99, q: 9, op: [['atk', 1e9], ['nope', 3], ['str', 4], 'x', ['constructor', 2]] }].map(normGear);
      const s = freshSave('옛', 'mage'); s.v = 2; const c = s.cmd[0]; c.lv = 30; c.tier = 3; c.auto = true; c.eq = { w: { id: 'w_staff_4', plus: 3 }, a: { id: 'a_robe_3', plus: 1 }, c: { id: 'c_tick', plus: 0 } }; s.gear = [{ id: 'c_str', plus: 0 }, { id: 'zzz' }]; const m = migrate(JSON.parse(JSON.stringify(s))), k = m.cmd[0], again = migrate(JSON.parse(JSON.stringify(m)));
      return { junk: junk.filter(Boolean), eq: Object.entries(k.eq).map(([a, b]) => a + ':' + (b ? b.id + '+' + b.plus : '-')).join(' '), auto: k.auto, free: k.free, gear: m.gear.length, same: JSON.stringify(again.cmd) === JSON.stringify(m.cmd) };
    });
    if (JSON.stringify(r.junk) !== JSON.stringify([{ id: 'o_shield_2', plus: 7, q: 3, op: [['str', 4]] }]) || r.eq !== 'w:w_staff_4+3 o:o_tome_3+0 h:h_robe_3+0 a:a_robe_3+1 g:g_robe_3+0 b:b_robe_3+0 l:c_tick+0 r:-' || r.auto || r.free !== 1 || r.gear !== 1 || !r.same) throw new Error(JSON.stringify(r)); return r;
  });

  await step('by hand: take off, put on, best of the bag, buy, upgrade, sell all', async () => {
    await page.evaluate(() => { dbgParty(38, ['inf', 'mage'], { gold: 90000 }); G.s.gear = [{ id: 'h_heavy_4', plus: 0, q: 2, op: [['hp', 60], ['str', 4], ['vit', 4]] }, { id: 'h_robe_4', plus: 0 }, { id: 'c_str_4', plus: 0 }, { id: 'c_vit_4', plus: 0 }, { id: 'w_sword_1', plus: 0 }, { id: 'h_heavy_6', plus: 0 }]; go('town'); openMenu('cmd'); });
    await sleep(150); const at = () => page.evaluate(() => { const c = G.s.cmd[0]; return { eq: SLOTS.map(sl => c.eq[sl] ? c.eq[sl].id + (c.eq[sl].q ? '*' : '') : '-').join(' '), bag: G.s.gear.length, p: cmdPower(c), gold: G.s.gold, atk: Math.round(W.ctrl.atk) }; }), a = await at();
    await tap('^투구 '); await sleep(100); await shot('70_pick'); const rows = await page.evaluate(() => [...[...document.querySelectorAll('.modal')].pop().querySelectorAll('.row')].map(x => x.textContent)); await tap('벗기'); await sleep(100); const b = await at();
    await tap('가장 좋은 것으로'); await sleep(100); const c = await at(); await shot('71_doll'); await page.evaluate(() => { closeModal(); uiNpc('smith'); }); await sleep(100); await shot('72_smith');
    const shop = await page.evaluate(() => [...document.querySelectorAll('.modal .row .nm')].map(x => x.textContent)); await page.evaluate(() => document.querySelectorAll('.m-tabs .tab')[1].click()); await sleep(80); await tap('^\\|[\\d,]+G$'); await sleep(80); const d = await at();
    await page.evaluate(() => document.querySelectorAll('.m-tabs .tab')[2].click()); await sleep(80); await tap('일반 모두 팔기'); await sleep(80); await tap('판다'); await sleep(80); const e = await at(); await page.evaluate(() => { while (UI.stack.length) closeModal(); });
    if (rows.some(t => /서클릿/.test(t)) || !rows.some(t => /Lv\.56부터/.test(t)) || b.eq.split(' ')[2] !== '-' || b.p >= a.p || c.eq.split(' ')[2] !== 'h_heavy_4*' || c.eq.split(' ')[6] === '-' || c.eq.split(' ')[7] === '-' || c.p <= a.p || c.atk <= a.atk || shop.length !== 16 || d.gold >= c.gold || e.bag !== 0 || e.gold <= d.gold) throw new Error(JSON.stringify([rows, a, b, c, shop, d, e])); return [a, c, e];
  });

  await step('job change keeps grade, plus and rarity; story companions stay as they are', async () => {
    const r = await page.evaluate(() => {
      dbgParty(40, ['inf', 'priest'], { gold: 90000 }); const c = G.s.cmd[0]; G.s.cmd[1].who = 'girl'; c.eq.w = { id: 'w_sword_4', plus: 5, q: 2, op: [['atk', 5], ['str', 4], ['crit', .02]] }; c.eq.l = { id: 'c_str_4', plus: 1 }; const lv = c.lv, t = c.tier; changeClass(0, 'mage'); EVO.wait = false; if (EVO.on) evoEnd();
      const o = { cls: c.cls, w: JSON.stringify(c.eq.w), wear: SLOTS.every(sl => !c.eq[sl] || canEquip(c, gearInfo(c.eq[sl].id))), l: c.eq.l.id, sp: c.sp, base: JSON.stringify(c.st) === JSON.stringify(CLASSES.mage.base), same: c.lv === lv && c.tier === t, sk: skLoad(c).every(s => CLASSES.mage.skills.some(b => b.id === s.id)), unit: W.ctrl.range }; go('town'); UI.sel = 1; uiNpc('trainer'); o.girl = !document.querySelector('.modal .cards'); closeModal(); UI.sel = 0; return o;
    });
    if (r.cls !== 'mage' || r.w !== '{"id":"w_staff_4","plus":5,"q":2,"op":[["matk",5],["int",4],["crit",0.02]]}' || !r.wear || r.l !== 'c_str_4' || r.sp !== 117 || !r.base || !r.same || !r.sk || r.unit !== 4 || !r.girl) throw new Error(JSON.stringify(r)); return r;
  });

  await step('points are mine to spend, and each level takes more', async () => {
    const r = await page.evaluate(() => {
      const c = freshSave('나', 'inf').cmd[0]; G.s = seenAll(freshSave('나', 'inf')); W.units = []; startGame(false); const me = G.s.cmd[0], st = JSON.stringify(me.st); go('meadow'); addExp(me, expNeed(1) + expNeed(2)); hudRebuild();
      const kills = []; for (let l = 1; l < 110; l++) kills.push(expNeed(l) / monExp(l)); return { auto: c.auto, lv: me.lv, sp: me.sp, same: JSON.stringify(me.st) === st, dot: $('btn-menu').classList.contains('pt'), up: kills.every((k, i) => !i || k > kills[i - 1] - .06), at: [1, 10, 30, 60, 100].map(l => Math.round(kills[l - 1])) };
    });
    if (r.auto || r.lv !== 3 || r.sp !== 6 || !r.same || !r.dot || !r.up) throw new Error(JSON.stringify(r)); return r;
  });

  await step('level reached in battle: the new look comes right after it', async () => {
    const r = await page.evaluate(() => { dbgParty(5, ['inf', 'priest']); go('meadow'); G.s.cmd.forEach(c => { c.exp = expNeed(5) - 1; }); fight(); settle(20); foes().forEach(e => { e.hp = 1; }); const u = B.sel || allies()[0], t0 = G.s.cmd[0].tier; for (const e of foes()) hit(u, e, { mult: 9 }); const mid = [G.s.cmd[0].lv, G.s.cmd[0].tier, B.on]; let w = 0; while (B.on && w < 20) w += sim(.1); return { t0, mid }; });
    await sleep(2600); const s = await page.evaluate(() => ({ on: EVO.on, title: $('evo-title').textContent, gain: $('evo-gain').textContent, tier: G.s.cmd.map(c => c.tier) })); await shot('73_grow'); await page.evaluate(() => { EVO.canClose = true; evoClose(); }); await sleep(3000); const s2 = await page.evaluate(() => [EVO.on, G.s.cmd.map(c => c.tier).join()]);
    if (r.t0 !== 1 || r.mid.join() !== '6,1,true' || !s.on || s.title !== '성장!' || !/모든 능력 \+1/.test(s.gain) || !s2[0] || s2[1] !== '2,2') throw new Error(JSON.stringify([r, s, s2])); return [r, s, s2];
  });
  await T.done();
})();
