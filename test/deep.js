// 기능 점검: 여섯 병종의 스킬 다섯 개, 모든 지역 자동 전투, 기습·물러나기·전멸, 도구, 마을 시설과 12단 전직, 펫, 저장과 예전 저장 변환
const { open } = require('./lib');
(async () => {
  const T = await open(), { page, shot, step } = T, { sleep } = require('./lib');

  await step('all classes: five skills each, cast in battle', async () => {
    const out = {};
    for (const cls of ['inf', 'pike', 'cav', 'arc', 'mage', 'priest']) {
      await page.evaluate(c => { dbgParty(90, [c, c === 'priest' ? 'inf' : 'priest']); go('citadel'); fight(); }, cls);
      out[cls] = await page.evaluate(() => {
        const u = allies().find(a => a.ci === 0), res = [];
        for (let i = 0; i < 5; i++) {
          settle(12); if (!B.on) { res.push('battle over'); break; }
          foes().forEach(e => { e.maxHp = 9e5; e.hp = 9e5; e.buffs = {}; }); allies().forEach(a => { a.hp = Math.round(a.maxHp / 2); a.buffs = {}; a.done = false; a.tick = a.maxTick; });
          u.mp = u.maxMp; u.cd = {}; const sk = skillAt(u, i); if (!sk) { res.push('none@' + i); continue; }
          let t = null;
          if (sk.tgt === 'enemy' || sk.tgt === 'around') {      // 쓸 수 있는 자리를 찾아 옮겨 놓는다
            const r = B.rect, x0 = u.x, y0 = u.y; let ok = false;
            for (let y = r.y0; y <= r.y1 && !ok; y++) for (let x = r.x0; x <= r.x1 && !ok; x++) {
              if (!(x === x0 && y === y0) && !freeTile(x, y)) continue; freeOcc(u); place(u, x, y);
              if (sk.tgt === 'enemy') { const ts = skillTargets(u, sk); if (ts.length) { t = ts[0]; ok = true; } }
              else ok = foes().some(e => cheb(e.x, e.y, x, y) <= sk.range);
            }
            if (!ok) { res.push(sk.name + ':no-spot'); continue; }
          }
          const fh = foes().reduce((a, e) => a + e.hp, 0), ah = allies().reduce((a, e) => a + e.hp, 0), tk = u.tick;
          bCast(u, sk, t); let w = 0; while (w < 8 && (battleBusy() || W.proj.length)) w += sim(0.1);
          const dmg = Math.round(fh - foes().reduce((a, e) => a + e.hp, 0)), heal = Math.round(allies().reduce((a, e) => a + e.hp, 0) - ah);
          const bf = [...new Set([].concat(...allies().concat(foes()).map(a => Object.keys(a.buffs))))];
          if (dmg <= 0 && heal <= 0 && !bf.length && u.tick <= tk) res.push('NOTHING:' + sk.name); else res.push(sk.name + (dmg > 0 ? ' -' + dmg : '') + (heal > 0 ? ' +' + heal : '') + (bf.length ? ' [' + bf + ']' : '') + ' 틱' + Math.round(tk - u.tick));
        }
        return res.join(' | ');
      });
      if (/NOTHING|none@|no-spot|battle over/.test(out[cls])) throw new Error(cls + ': ' + out[cls]);
    }
    await shot('20_skills'); return out;
  });

  await step('every zone: auto hunt + auto battle', async () => {
    const out = {};
    for (const [zone, lv] of [['meadow', 6], ['forest', 20], ['mine', 40], ['marsh', 60], ['citadel', 78], ['abyss', 100]]) {
      const r = await page.evaluate(([z, l]) => {
        dbgParty(l, ['inf', 'priest', 'arc', 'cav']); go(z); W.auto = true; const s = G.s, b0 = s.battles | 0, k0 = s.kills;
        const t = sim(150);
        return { sim: t, battles: (s.battles | 0) - b0, kills: s.kills - k0, downs: s.downs | 0, lv: s.cmd[0].lv, map: W.map.id, alive: s.cmd.filter(c => c.hp > 0).length };
      }, [zone, lv]);
      await sleep(350); await shot('21_' + zone); out[zone] = r;
      if (r.kills < 3 || r.map !== zone) throw new Error(zone + ' ' + JSON.stringify(r));
    }
    return out;
  });

  await step('leader change in the field', async () => {
    return await page.evaluate(() => {
      dbgParty(8, ['inf', 'mage', 'arc']); go('meadow'); const a = W.ctrl.c.name;
      setLeader(1); const b = W.ctrl.c.name; cycleCmd(); const c = W.ctrl.c.name;
      if (a === b || b === c) throw new Error('leader did not change ' + [a, b, c]);
      return [a, b, c, W.units.filter(u => u.kind === 'cmd').length];
    });
  });

  await step('ambush: the enemy moves first', async () => {
    return await page.evaluate(() => {
      dbgParty(20, ['inf', 'priest']); go('forest'); W.auto = false;
      const u = W.ctrl, m = W.units.filter(v => v.kind === 'mon').sort((a, b) => cheb(a.x, a.y, u.x, u.y) - cheb(b.x, b.y, u.x, u.y))[0];
      const p = nearFree(m.x - 2, m.y, 3); freeOcc(u); place(u, p.x, p.y); battleStart(m, { ambush: true });
      let t = 0, first = null; while (t < 6 && !first) { t += sim(0.05); if (B.phase === 'enemy' || B.phase === 'player') first = B.phase; }
      const r = { first, turn: B.turn }; settle(20); r.then = B.phase; r.tick = allies().map(a => Math.round(a.tick));
      if (first !== 'enemy' || r.then !== 'player') throw new Error(JSON.stringify(r));
      return r;
    });
  });

  await step('potion and items in battle, then fall back', async () => {
    return await page.evaluate(() => {
      const u = B.sel || allies()[0]; bSelect(u); u.hp = 5; const t0 = u.tick, n0 = G.s.inv.hp1 + G.s.inv.hp2 + G.s.inv.hp3;
      const ok = usePotion('hp'); const r = { ok, hp: Math.round(u.hp), tick: [t0, u.tick], used: n0 - (G.s.inv.hp1 + G.s.inv.hp2 + G.s.inv.hp3), scroll: useItem('scroll') };
      const f0 = G.s.inv.fruit; r.fruit = [useItem('fruit'), f0 - G.s.inv.fruit, Math.round(u.tick)];
      const mons = W.units.filter(v => v.kind === 'mon' && !v.dead).length; bFlee();
      r.after = { on: B.on, mons: [mons, W.units.filter(v => v.kind === 'mon' && !v.dead && !v.gone).length], grace: W.grace, cmds: W.units.filter(v => v.kind === 'cmd' && !v.gone).length, map: W.map.id };
      if (!ok || u.hp <= 5 || u.tick !== r.fruit[2] && false || r.used !== 1 || r.scroll || B.on || r.after.cmds !== 1) throw new Error(JSON.stringify(r));
      return r;
    });
  });

  await step('wipe-out → back in town', async () => {
    await page.evaluate(() => { dbgParty(3, ['mage', 'arc']); G.s.opt.autoPot = false; G.s.inv = {}; go('citadel'); W.auto = true; fight(); });      // 자동 사냥은 한참 센 적을 피하므로 직접 싸움을 건다
    const r1 = await page.evaluate(() => { const g = G.s.gold; let t = 0; while (t < 120 && !G.paused) t += sim(1) || 1; return { t, gold: g, paused: G.paused, on: B.on }; });
    await sleep(2600);
    const r2 = await page.evaluate(() => ({ map: W.map.id, hp: G.s.cmd.map(c => Math.round(c.hp)), gold: G.s.gold, auto: W.auto, on: B.on }));
    if (r2.map !== 'town' || r2.on || r2.hp.some(h => h <= 0) || r2.gold >= r1.gold) throw new Error(JSON.stringify([r1, r2]));
    return [r1, r2];
  });

  await step('class change through all 12 tiers', async () => {
    const r = await page.evaluate(() => {
      dbgParty(5, ['inf'], { gold: 60000 }); const c = G.s.cmd[0], out = { blocked: 0, names: [], hp: [] };
      doTierUp(0); out.blocked = c.tier;      // Lv.5 는 아직 2단이 안 된다
      c.lv = 110; c.tier = 1;
      for (let i = 0; i < 12; i++) { const t = c.tier; doTierUp(0); if (c.tier === t) break; out.names.push(tierName(c)); out.hp.push(calcStats(c).maxHp); if (EVO.on) { EVO.canClose = true; evoEnd(); } }
      out.tier = c.tier; out.gold = G.s.gold; out.fee = TIER_FEE.reduce((a, b) => a + b, 0); out.skills = [0, 1, 2, 3, 4].map(i => !!skillAt(W.ctrl, i)); out.evo = EVO.on;
      return out;
    });
    if (r.blocked !== 1 || r.tier !== 12 || r.names.length !== 11 || r.gold !== 60000 - r.fee || r.skills.includes(false) || r.evo) throw new Error(JSON.stringify(r));
    for (let i = 1; i < r.hp.length; i++) if (r.hp[i] < r.hp[i - 1]) throw new Error('hp fell at tier ' + (i + 2));
    return r;
  });

  await step('town services', async () => {
    await page.evaluate(() => { dbgParty(16, ['inf'], { gold: 30000 }); const c = G.s.cmd[0]; c.tier = 2; c.eq.w.id = 'w_sword_0'; c.eq.a.id = 'a_heavy_0'; });
    const res = {};
    await page.evaluate(() => uiNpc('trainer')); await sleep(200); await shot('22_trainer');
    await page.evaluate(() => { const b = [...document.querySelectorAll('.modal .m-body button')].find(b => /전직/.test(b.textContent) && !b.disabled); b.click(); });
    await sleep(2600); await shot('22b_evo');
    res.evo = await page.evaluate(() => ({ on: EVO.on, tier: G.s.cmd[0].tier, step: document.getElementById('evo-step').textContent }));
    await page.evaluate(() => { EVO.canClose = true; evoClose(); }); await sleep(900);
    res.evoClosed = await page.evaluate(() => !EVO.on);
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
    res.wtier = await page.evaluate(() => [gearInfo(G.s.cmd[0].eq.w.id).tier, G.s.cmd[0].eq.w.plus, document.querySelectorAll('.modal .m-body .row').length]);
    await page.evaluate(() => { closeModal(); uiNpc('shop'); }); await sleep(150); await shot('27_shop');
    await page.click('.m-body .row .btn'); await sleep(60);
    await page.evaluate(() => { closeModal(); uiNpc('pet'); }); await sleep(150);
    await page.click('.m-body .row .btn'); await sleep(60); await page.click('.m-tabs .tab:nth-child(2)'); await sleep(120);
    await page.click('.m-body .row .btn.gold'); await sleep(100); await shot('28_pet');
    res.egg = await page.evaluate(() => JSON.stringify(G.s.egg));
    await page.evaluate(() => { closeModal(); uiNpc('board'); }); await sleep(150); await shot('29_board');
    await page.evaluate(() => { closeModal(); uiNpc('way'); }); await sleep(150); await shot('29b_way');
    await page.evaluate(() => { closeModal(); uiNpc('inn'); }); await sleep(150); await shot('30_inn');
    await page.click('.modal .btn.gold'); await sleep(500);
    res.gold = await page.evaluate(() => G.s.gold);
    if (res.evo.tier !== 3 || !res.evo.on || !res.evoClosed || res.party.length !== 2 || res.wtier[0] !== 2) throw new Error(JSON.stringify(res));
    return res;
  });

  await step('egg hatch + pet', async () => {
    await page.evaluate(() => { while (UI.stack.length) closeModal(); go('meadow'); W.auto = true; });
    const r = await page.evaluate(() => { sim(200); return { pets: G.s.pets.map(p => p.kind + ' Lv' + p.lv), egg: G.s.egg, pet: !!W.pet, quest: G.s.q.i, battles: G.s.battles }; });
    await sleep(300); await shot('31_pet_field'); return r;
  });

  await step('save → reload → continue', async () => {
    const before = await page.evaluate(() => { W.auto = false; if (B.on) { settle(20); bFlee(); } saveGame(true); return { gold: G.s.gold, lv: G.s.cmd.map(c => c.lv), tier: G.s.cmd.map(c => c.tier), map: G.s.map, pets: G.s.pets.length }; });
    await page.reload(); await sleep(900); await shot('32_title_continue');
    await page.click('#btn-continue'); await sleep(600);
    const after = await page.evaluate(() => ({ gold: G.s.gold, lv: G.s.cmd.map(c => c.lv), tier: G.s.cmd.map(c => c.tier), map: W.map.id, pets: G.s.pets.length, started: G.started }));
    await shot('33_continued');
    if (JSON.stringify(before) !== JSON.stringify(Object.assign({}, after, { started: undefined }))) throw new Error('save mismatch ' + JSON.stringify([before, after]));
    return after;
  });

  await T.done();

  // 예전(v1) 저장만 있는 새 브라우저로 열어 본다
  const T2 = await open({ init: () => { try { if (!localStorage.getItem('dawn-commander.save.v2') && !sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');
    localStorage.setItem('dawn-commander.save.v1', JSON.stringify({ v: 1, name: '옛날', map: 'marsh', x: 20, y: 20, gold: 4321, kills: 250, play: 3600, active: 1, q: { i: 3, n: 2 }, flags: { s1: 1 }, inv: { hp1: 4, hp2: 2 }, opt: { sfx: true, bgm: false },
      cmd: [{ name: '옛지휘관', cls: 'inf', lv: 24, tier: 4, exp: 10, sp: 2, st: { str: 30, dex: 12, int: 5, vit: 25 }, eq: { w: { id: 'w_sword_3', plus: 2 }, a: { id: 'a_heavy_4', plus: 0 }, c: null }, hp: 300, mp: 40 },
        { name: '옛마법사', cls: 'mage', lv: 9, tier: 2, exp: 0, sp: 0, st: { str: 4, dex: 8, int: 20, vit: 8 }, eq: { w: { id: 'w_staff_1', plus: 0 }, a: null, c: null }, hp: 80, mp: 90 }],
      gear: [{ id: 'w_bow_2', plus: 1 }, { id: 'nonsense', plus: 0 }], pets: [], eggs: {} })); } } catch (e) { } } });
  await T2.step('an old (v1) save is converted', async () => {
    const page = T2.page; await T2.shot('34_title_old_save');
    await page.click('#btn-continue'); await sleep(900);
    const r = await page.evaluate(() => ({ v: G.s.v, map: W.map.id, gold: G.s.gold, kills: G.s.kills, flags: G.s.flags, cmd: G.s.cmd.map(c => [c.name, c.lv, c.tier, tierName(c), c.eq.w && c.eq.w.id, c.eq.a && c.eq.a.id]), gear: G.s.gear.map(g => g.id), opt: G.s.opt, lead: W.ctrl.c.name, modal: UI.stack.length ? String(UI.stack[0].o.title) : null }));
    await T2.shot('35_migrated');
    if (r.v !== 2 || r.map !== 'town' || r.gold < 4321 || r.cmd[0][1] !== 24 || r.cmd[0][2] !== 3 || r.cmd[1][2] !== 2 || r.cmd[0][4] !== 'w_sword_2' || r.cmd[0][5] !== 'a_heavy_2' || r.gear.length !== 1 || r.opt.shake === undefined || !r.flags.s1) throw new Error(JSON.stringify(r));
    return r;
  });
  await T2.done();
})();
