// 스킬 점검: 여섯 병종의 액티브 스킬 133개와 변환형을 하나씩 실제 전투에서 써서 표에 적힌 효과가 나는지, 상태 이상·보조 효과의 규칙, 스킬 레벨·포인트·아홉 칸 장착, 평타와 자동 전투 비율: node test/skills.js
const { open } = require('./lib');
(async () => {
  const T = await open(), { page, shot, step, sleep } = T;
  await page.evaluate(() => {      // 밀치기와 넓은 범위를 재려고 전장은 가장 넓은 9×9칸으로 두고, 넓힌 자리에 서 있던 구경꾼은 치운다
    window.arena = (cls, lv, mates) => { dbgParty(lv, [cls].concat(mates || [cls === 'priest' ? 'inf' : 'priest'])); go('citadel'); fight(); const q = B.rect; B.rect = arenaRect((q.x0 + q.x1 + 1) >> 1, (q.y0 + q.y1 + 1) >> 1, 9, 9); W.units.filter(e => e.kind === 'mon' && e.off).forEach(e => { freeOcc(e); e.gone = true; }); W.units = W.units.filter(e => !e.gone); settle(20); return allies().find(a => a.ci === 0); };
    // 적 넷만 남겨 넉넉한 체력으로 만들고, 시전자와 적을 빈 전장에 놓는다
    window.stage = (u, spots) => {
      const r = B.rect, m = W.map; W.casts.slice().forEach(endCast);
      foes().slice(spots.length).forEach(e => { freeOcc(e); e.gone = true; }); W.units = W.units.filter(x => !x.gone);
      while (foes().length < spots.length) { const p = nearFree(u.x, u.y, 8, r), e = monUnit('dkS' in MON ? 'dkS' : Object.keys(MON).find(k => !MON[k].boss && !MON[k].elite && !MON[k].fly), 78); place(e, p.x, p.y); e.ai.home = { x: p.x, y: p.y }; W.units.push(e); }
      const cx = r.x0 + 4, cy = r.y0 + 4; for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) { m.solid[y * m.w + x] = 0; if (m.reach) m.reach[y * m.w + x] = 1; }
      const all = [u].concat(foes(), allies().filter(a => a !== u)); all.forEach(freeOcc); place(u, cx, cy); foes().forEach((e, i) => place(e, cx + spots[i][0], cy + spots[i][1])); allies().filter(a => a !== u).forEach((a, i) => place(a, cx - 2, cy + i));
      foes().forEach(e => { Object.assign(e, { maxHp: 9e5, hp: 9e5, buffs: {}, dot: {}, tickLoss: 0, undead: false, fly: false, sleep: false }); }); allies().forEach(a => { Object.assign(a, { hp: Math.round(a.maxHp / 2), buffs: {}, done: false, tick: a.maxTick, chg: 0 }); });
      u.mp = u.maxMp; u.cd = {}; u.crit = 0; W.fx = []; bSelect(u);
    };
    window.cast = (u, sk, t) => { u.act = null; bCast(u, sk, t); let w = 0; while (w < 8 && battleBusy()) w += sim(0.05); };
    window.raw = id => CLASSES[Object.keys(CLASSES).find(k => CLASSES[k].skills.some(s => s.id === id))].skills.find(s => s.id === id); window.skill = id => skForm(raw(id), 1);
  });

  await step('every skill does what its table says', async () => {
    const out = {};
    for (const cls of ['inf', 'pike', 'cav', 'arc', 'mage', 'priest']) {
      const r = await page.evaluate(cls => {
        const u = arena(cls, 110), bad = [], ok = [];
        for (const sk of CLASSES[cls].skills.filter(b => b.br !== 'p').flatMap(b => [skForm(b, 1)].concat(b.alt ? [skForm(b, b.max, 1)] : []))) {
          stage(u, (sk.push && sk.tgt === 'enemy' && !sk.line ? [[1, 0], [1, 1]] : [[1, 0], [2, 0], [1, 1]]).concat(sk.back ? [] : [[-1, 0]])); const [a, b] = foes(), hp = foes().map(e => e.hp), ally = allies().reduce((s, x) => s + x.hp, 0), tk = u.tick, mp = u.mp, x = u.x, y = u.y;
          const t = sk.tgt === 'enemy' ? a : (sk.tgt === 'tile' ? { x: u.x - 3, y: u.y - 3 } : null), area = skillArea(u, sk, t).map(foeAt).filter(Boolean);
          const st0 = Math.random; if (sk.p) Math.random = () => .01 + st0() * .001; const h0 = afflict; const seen = {}; afflict = (d, k, n, m) => { (seen[k] = seen[k] || []).push(d); return h0(d, k, n, m); };
          let drawn = 0; const seenFx = new Set(), upd = worldUpdate; worldUpdate = d => { upd(d); W.fx.concat(W.proj).forEach(f => seenFx.add(f)); }; W.fx.forEach(f => seenFx.add(f)); cast(u, sk, t); worldUpdate = upd; drawn = seenFx.size; Math.random = st0; afflict = h0;
          const lost = foes().filter(e => e.hp < 9e5);
          if (tk - u.tick !== sk.cost && sk.id !== 'quick') bad.push(sk.name + ' tick ' + (tk - u.tick)); if (mp - u.mp !== sk.mp && sk.id !== 'h_sacrifice') bad.push(sk.name + ' mp ' + (mp - u.mp));
          if (sk.mult) {
            if (!area.length) bad.push(sk.name + ' covers nobody'); for (const e of area) if (e.hp >= 9e5) bad.push(sk.name + ' missed someone in its tiles');
            for (const e of lost) if (!area.includes(e) && !/^(skycharge|[cm]_chain|a_multi)$/.test(sk.id)) bad.push(sk.name + ' hit outside its tiles');
            for (const k in sk.st) if (!seen[k]) bad.push(sk.name + ' never gives ' + k);
          }
          if (sk.buff && !u.buffs[sk.buff]) bad.push(sk.name + ' gave no buff'); if (sk.buff && !ST[sk.buff]) bad.push(sk.name + ' unknown buff'); if (sk.chg && u.chg !== sk.chg) bad.push(sk.name + ' charge');
          if (/^(heal|cure|sanctuary)$/.test(sk.id) && allies().reduce((s, x) => s + x.hp, 0) <= ally) bad.push(sk.name + ' healed nobody');
          if (sk.id === 'quick' && u.tick !== tk) bad.push('quick tick ' + u.tick); if (sk.id === 'teleport' && (u.x !== t.x || u.y !== t.y || unitAt(x, y))) bad.push('teleport');
          if (sk.back && !(u.x < x)) bad.push(sk.name + ' did not step back'); if (sk.push && !(b.x > x + 2 || a.x > x + 1)) bad.push(sk.name + ' did not push'); if (sk.drain && a.tickLoss !== 50) bad.push(sk.name + ' drain ' + a.tickLoss); if (sk.pay && u.hp >= u.maxHp / 2) bad.push(sk.name + ' was free');
          if (!(sk.mv in ART_N)) bad.push(sk.name + ' motion'); if (/undefined|NaN/.test(sk.desc)) bad.push(sk.desc);
          if (drawn < 3) bad.push(sk.name + ' draws only ' + drawn); if (sk.buff && sk.buff !== 'clone' && !AURA[sk.buff]) bad.push(sk.name + ' shows nothing on the body');      // 분신은 05_render 가 따로 그린다
          ok.push(sk.id);
        }
        return { n: new Set(ok).size, bad };
      }, cls);
      if (r.bad.length || r.n !== (cls === 'priest' ? 23 : 22)) throw new Error(cls + ' ' + JSON.stringify(r)); out[cls] = r.n;
    }
    return out;
  });

  await step('status rules', async () => {
    const r = await page.evaluate(() => {
      const o = {}, turn = () => { bEndTurn(); let w = 0; const n = B.turn; while (w < 30 && B.turn === n && B.on) w += sim(.1); settle(20); };
      let u = arena('pike', 110, ['priest']); const real = Math.random, dull = () => { for (const e of foes()) e.atk = e.matk = 1; };
      // 화상은 세 번 더 아프고 사라진다
      stage(u, [[3, 3]]); dull(); let e = foes()[0]; afflict(e, 'burn', 3, 1000); o.dot = e.dot.burn; const h = []; for (let i = 0; i < 4; i++) { h.push(e.hp); turn(); } o.burn = h.map((x, i) => i ? h[i - 1] - x : 0).slice(1).concat(h[3] - e.hp);
      // 화상으로 쓰러져도 전투가 끝난다
      stage(u, [[3, 3]]); dull(); e = foes()[0]; e.hp = 5; afflict(e, 'poison', 2, 1000); bEndTurn(); let w = 0; while (w < 30 && B.on) w += sim(.1); o.dotKillEnds = !B.on && e.dead;
      // 감전: 걷지 못한다 · 틱을 잃으면 때리지 못한다
      u = arena('pike', 110, ['priest']); stage(u, [[3, 3]]); dull(); e = foes()[0]; const at = e.x + ',' + e.y; addBuff(e, 'shock', 1); turn(); o.shock = e.x + ',' + e.y === at; turn(); o.shockEnds = e.x + ',' + e.y !== at;
      stage(u, [[1, 0]]); e = foes()[0]; e.tickLoss = 100; let hp = u.hp; turn(); o.drained = u.hp === hp;
      // 혼란: 제 편을 친다
      stage(u, [[3, 3], [3, 4]]); const [a, b] = foes(); a.atk = 500; b.atk = 1; addBuff(a, 'confuse', 1); hp = b.hp; turn(); o.confuse = b.hp < hp;
      // 카운터 · 분신 · 약화
      stage(u, [[1, 0]]); e = foes()[0]; addBuff(u, 'counter', 3); hp = e.hp; turn(); o.counter = e.hp < hp;
      Math.random = () => .5; const dmg = (f, g) => { stage(u, [[1, 0]]); const t = foes()[0]; t.def = 0; f && f(t); const q = t.hp; hit(u, t, { mult: 1 }); let k = 0; while (k < 3 && battleBusy()) k += sim(.05); return q - t.hp; }, base = dmg();
      const rel = f => +(dmg(f) / base).toFixed(2); o.sunder = rel(t => addBuff(t, 'sunder', 1)); o.clone = rel(() => addBuff(u, 'clone', 1)); o.rage = rel(() => addBuff(u, 'rage', 1)); o.chg = rel(() => { u.chg = 4; }); o.sure = rel(() => addBuff(u, 'sure', 1)); o.awake = rel(() => addBuff(u, 'awake', 1));
      const took = f => { stage(u, [[1, 0]]); const t = foes()[0]; t.atk = t.matk = 400; t.crit = 0; u.def = u.mdef = 0; u.hp = u.maxHp; f && f(t); const q = u.hp; hit(t, u, { mult: 1, type: f === mg ? 'magic' : 'phys', kind: 'x' }); return q - u.hp; }, mg = () => addBuff(u, 'mguard', 1), tb = took();
      const trel = f => +(took(f) / tb).toFixed(2); o.weak = trel(t => addBuff(t, 'weak', 1)); o.guard = trel(() => addBuff(u, 'guard', 1)); o.mguard = trel(mg); const mp = u.mp; o.mana = trel(() => addBuff(u, 'mana', 1)); o.manaPaid = u.mp < u.maxMp;
      Math.random = () => .2; o.evade = took(() => addBuff(u, 'evade', 1)); o.blind = took(t => addBuff(t, 'blind', 1)); Math.random = real; applyCmdStats(u);
      // 보스는 기절·혼란을 버틴다
      stage(u, [[1, 0]]); e = foes()[0]; const d = e.d; e.d = Object.assign({}, d, { boss: 1 }); afflict(e, 'stun', 1); afflict(e, 'confuse', 1); afflict(e, 'stun', 1); afflict(e, 'stun', 1); o.boss = [Object.keys(e.buffs).length, e.tickLoss]; e.d = d;
      return o;
    });
    const want = { dot: 180, dotKillEnds: true, shock: true, shockEnds: true, drained: true, confuse: true, counter: true, sunder: 1.3, clone: 1.35, rage: 1.4, chg: 1.48, sure: 1.6, awake: 1.25, weak: .5, guard: .55, mguard: .5, mana: .35, manaPaid: true, evade: 0, blind: 0 };
    for (const k in want) if (typeof want[k] === 'number' ? Math.abs(r[k] - want[k]) > .02 : r[k] !== want[k]) throw new Error(k + ' ' + JSON.stringify(r));
    if (r.burn.join() !== '180,180,180,0' || r.boss.join() !== '0,60') throw new Error(JSON.stringify(r)); return r;
  });

  await step('chain, sniper mode, cure', async () => {
    const r = await page.evaluate(() => {
      const o = {}; let u = arena('mage', 110); stage(u, [[3, 0]]); u.buffs.chain = 3; const mp = u.mp, tk = u.tick; cast(u, skill('missile'), foes()[0]); o.chain = [tk - u.tick, mp - u.mp];
      u = arena('arc', 110); stage(u, [[4, 4]]); const mc = moveCost(u); cast(u, skill('sniper'), null); o.range = [u.range, moveCost(u) > mc]; for (let i = 0; i < 4; i++) turnEnd(u); o.back = u.range;
      u = arena('priest', 110, ['inf']); stage(u, [[4, 4]]); const a = allies().find(x => x !== u); addBuff(a, 'stun', 1); addBuff(a, 'guard', 2); a.tick = 0; a.done = true; cast(u, skill('cure'), null); o.cure = [!!a.buffs.stun, !!a.buffs.guard, a.done, a.tick > 50]; return o;
    });
    if (JSON.stringify(r) !== JSON.stringify({ chain: [31, 8], range: [6, true], back: 4, cure: [false, true, false, true] })) throw new Error(JSON.stringify(r)); return r;
  });

  await step('levels, points, conversion, passives, nine slots, save', async () => {
    const r = await page.evaluate(() => {
      const o = {}; dbgParty(40, ['inf'], { raw: 1 }); const c = G.s.cmd[0], b = raw('smash'), n = raw('i_blow'), late = raw('i_storm'); o.pts = [skPts(c), skLv(c, b), skLv(c, n), skLv(c, late)];      // 라피스 계열은 저절로 1레벨, 구 계열은 0, 아직 안 열린 것은 0
      const m1 = skOf(c, b).mult; for (let i = 0; i < 9; i++) skRaise(c, b); o.up = [skLv(c, b), skPts(c), +(skOf(c, b).mult / m1).toFixed(2), skRaise(c, late), skRaise(c, n), skPts(c)];
      const P = freshCmd('창', 'pike', 40), tw = raw('twin'); P.tier = 5; P.sl = { twin: tw.max }; P.alt = { twin: 1 }; o.alt = [skOf(P, tw).name, skOf(P, tw).line]; P.sl.twin = 2; o.early = skOf(P, tw).name;
      dbgParty(90, ['inf'], { raw: 1 }); const d = G.s.cmd[0], hp = calcStats(d).maxHp; d.sl = { [CLASSES.inf.skills.find(x => x.pas === 'hp').id]: 5 }; o.pas = calcStats(d).maxHp > hp * 1.05;
      const old = JSON.parse(JSON.stringify(serialize())); Object.assign(old.cmd[0], { sl: { smash: 99, nope: 3, guard: 'x', i_storm: 2 }, alt: { nope: 1 } }); const q = migrate(old).cmd[0]; o.junk = [skLv(q, raw('smash')), skLv(q, raw('guard')), 'nope' in q.sl, 'nope' in (q.alt || {})];
      const ids = c => skLoad(c).map(s => s.id); d.sk = ['i_storm', 'smash']; d.sl = { i_storm: 1 }; const a = ids(d), t = ids(migrate(JSON.parse(JSON.stringify(serialize()))).cmd[0]); d.sk = ['nope', 5, null, 'smash', 'smash']; const e = ids(d); d.sk = 'junk'; o.slots = [a.length, a[0], a[1], a.join() === t.join(), e[0], new Set(e).size === e.length, skLoad(d).length]; delete d.sk;
      go('town'); UI.sel = 0; openMenu('tree'); o.nodes = document.querySelectorAll('.modal .node').length; return o;
    });
    await sleep(200); await shot('60_skill_tree'); const p0 = await page.evaluate(() => { const c = G.s.cmd[0], p = skPts(c); document.querySelector('.node[data-id=smash]').click(); return p; }); await sleep(200); await shot('61_skill_detail'); await page.click('#btn-raise'); await sleep(100);
    r.tap = await page.evaluate(p0 => { const c = G.s.cmd[0], o = [p0 - skPts(c), skLv(c, raw('smash'))]; while (UI.stack.length) closeModal(); return o; }, p0);
    const want = { pts: [40, 1, 0, 0], up: [6, 35, 1.35, false, true, 34], alt: ['삼단 찌르기', 3], early: '이단 찌르기', pas: true, junk: [6, 1, false, false], slots: [9, 'i_storm', 'smash', true, 'smash', true, 9], nodes: 24, tap: [1, 2] };
    if (JSON.stringify(r) !== JSON.stringify(want)) throw new Error(JSON.stringify(r)); return r;
  });

  await step('basic attack leads for weapon classes; the auto rate is kept', async () => {
    const r = await page.evaluate(() => {
      const o = { def: CLASS_ORDER.map(k => autoPct(freshCmd('x', k, 1))) }, share = (cls, ar) => {      // 회복·보조까지 포함한 스킬 비율: 넉넉한 마력으로 오래 때리게 한다
        dbgParty(60, [cls, cls === 'priest' ? 'inf' : 'priest']); if (ar) G.s.cmd[0].ar = ar; go('citadel'); fight(); settle(20); let sk = 0, at = 0; const c0 = castSkill, b0 = basicAttack, me = u => u.side === 'ally' && u.ci === 0;
        castSkill = (u, s, t) => { if (me(u) && s.mult) sk++; return c0(u, s, t); }; basicAttack = (u, t) => { if (me(u)) at++; return b0(u, t); }; W.auto = true;
        for (let i = 0; i < 900 && B.on; i++) { for (const e of foes()) { e.hp = e.maxHp = 9e5; e.atk = e.matk = 1; } for (const a of allies()) { a.hp = a.maxHp; a.mp = a.maxMp; a.cd = {}; for (const k in a.buffs) a.buffs[k] = Math.max(a.buffs[k], 3); } sim(.2); }
        castSkill = c0; basicAttack = b0; W.auto = false; bFlee(); return Math.round(sk / Math.max(1, sk + at) * 100);
      };
      o.inf = [10, 20, 30, 40, 50].map(v => share('inf', v)); o.mage = share('mage'); return o;
    });
    if (r.def.join() !== '20,20,20,20,50,50' || r.inf.some((v, i) => Math.abs(v - (i + 1) * 10) > 9) || Math.abs(r.mage - 50) > 10) throw new Error(JSON.stringify(r)); return r;
  });

  await step('teleport by touch', async () => {
    await page.evaluate(() => { const u = arena('mage', 110); G.s.cmd[0].sk = ['teleport']; stage(u, [[4, 4]]); B.focus = { x: u.x + .5, y: u.y + .5 }; hudDirty(); }); await sleep(500);
    await page.evaluate(() => bSkill(skLoad(B.sel.c).findIndex(x => x.id === 'teleport'))); await sleep(250); await shot('62_teleport'); const p = await page.evaluate(() => { const u = B.sel, [x, y] = [[-2, -1], [-1, -2], [-2, -2], [0, -2], [1, -2], [2, -1], [2, 0], [2, 1], [1, 2], [0, 2], [-1, 1]].map(([a, b]) => [u.x + a, u.y + b]).find(([x, y]) => W.map.tiles[y * W.map.w + x] !== T_WALL && freeTile(x, y) && isoZ(x + 1, y) <= isoZ(x, y) && isoZ(x, y + 1) <= isoZ(x, y)); return t2s(x, y).concat(x, y); });      // 벽이나 앞 칸이 솟아 반쯤 가린 칸은 한가운데가 경계라 옆 칸이 눌린다
    await page.touchscreen.tap(p[0], p[1]); await sleep(1100); const at = await page.evaluate(() => { const u = allies().find(a => a.ci === 0); return [u.x, u.y]; });
    if (at[0] !== p[2] || at[1] !== p[3]) throw new Error(JSON.stringify([p, at]));
    const hid = await page.evaluate(() => {      // 바로 앞에 선 동료의 몸이 빈칸을 가려도 동료가 아니라 칸이 눌린다
      const u = arena('mage', 110), a = allies().find(x => x !== u); G.s.cmd[0].sk = ['teleport']; stage(u, [[4, 4]]); freeOcc(a); place(a, u.x - 1, u.y - 1); a.fx = a.x; a.fy = a.y; const x = a.x - 1, y = a.y - 1, sp = a.spr; a.spr = { h: 60 }; bSelect(u);
      bSkill(skLoad(u.c).findIndex(q => q.id === 'teleport')); screenToTile(...t2s(x, y)); const on = pickBattle(x + .5, y + .5); bCancel(); const off = pickBattle(x + .5, y + .5); a.spr = sp; return [on && on.name, off === a];
    });
    if (hid[0] || !hid[1]) throw new Error('hidden tile ' + JSON.stringify(hid)); return at;
  });
  await T.done();
})();
