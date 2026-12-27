// 처음부터 '자동'으로만 플레이하는 봇. 성장 속도·전투 수·골드 흐름을 잰다: node test/bot.js [병종] [게임 시간 초] [실제 시간 제한 초]
const { open } = require('./lib');
const CLS = process.argv[2] || 'inf', MAXT = +(process.argv[3] || 30000), REAL = +(process.argv[4] || 240);
(async () => {
  const T = await open(), { page } = T;
  await page.evaluate(([cls, rate, noWeb]) => {
    G.s = freshSave('봇', cls); G.s.tips = { battle: 1, srpg: 1, auto: 1 }; W.units = []; startGame(false);
    while (UI.stack.length) closeModal();
    storyJoin('girl'); questEvent('talk', 'chief');
    window.noWeb = noWeb; const RATE = +(rate); if (RATE) setInterval(() => G.s && G.s.cmd.forEach(c => { c.ar = RATE; }), 50);
    window.BOT = { drops: 0, bought: 0, t: 0, defeats: 0, log: [], lastLv: 1, scnTries: {}, lvTime: {}, lvBattle: {}, turns: 0, bt: 0, spent: 0, pots: 0, lvGold: {} };
    const F = () => G.s.flags;
    const zoneFor = lv => (lv < 12 || !F().s0) ? 'meadow' : (lv < 31 || !F().s1) ? 'forest' : (lv < 51 || !F().s2) ? 'mine' : (lv < 69 || !F().s3) ? 'marsh' : (lv < 89 || !F().s4) ? 'citadel' : 'abyss';
    const potFor = lv => lv < 14 ? 'hp1' : lv < 40 ? 'hp2' : 'hp3';
    window.botGrow = () => { G.s.cmd.forEach((c, i) => { autoAlloc(c); skAuto(c); if (!window.noWeb) webAuto(c); while (c.tier < tierForLv(c.lv) && !B.on) { doTierUp(i); if (EVO.on) evoEnd(); } }); };
    window.botTown = () => {
      const s = G.s; W.units.forEach(syncCmd); if (W.map.id !== 'town') enterMap('town');
      const cost = s.gold < 100 ? 0 : Math.min(s.cmd.reduce((a, c) => a + c.lv, 0) * 4, s.gold); s.gold -= cost;
      s.cmd.forEach(c => { const st = calcStats(c); c.hp = st.maxHp; c.mp = st.maxMp; }); W.units.forEach(u => { if (u.kind === 'cmd') { u.hp = u.maxHp; u.mp = u.maxMp; } });
      const g0 = s.gold; for (const [z, w] of [['forest', 'kai'], ['mine', 'fin'], ['marsh', 'noa'], ['citadel', 'leon'], ['abyss', 'siel']]) if (s.seen[z]) storyJoin(w);
      botGrow();
      if (!s.hired && s.cmd[0].lv >= HIRE_LV && s.gold >= HIRE_FEE + 300) { s.gold -= HIRE_FEE; s.hired = 1; joinParty(freshCmd('부관', ['mage', 'arc', 'cav'].find(k => k !== s.cmd[0].cls), 1)); botGrow(); }
      // 주운 것 가운데 좋은 것을 끼고, 남는 것은 팔고, 돈이 되는 대로 값에 견줘 가장 이득인 칸부터 산다
      crew().forEach(wearBest); BOT.drops += s.gear.length; for (const it of s.gear.splice(0)) s.gold += sellPrice(it);
      for (let n = 0; n < 40; n++) {
        let best = null; for (const c of crew()) { const p0 = cmdPower(c); let t = 0; while (t < NT - 1 && c.lv >= TIER_LV[t + 1]) t++;
          for (const sl of SLOTS) for (const id of /[lr]/.test(sl) ? ['str', 'dex', 'int', 'vit'].map(k => 'c_' + k + '_' + t) : [slotId(c.cls, sl, t)]) { const g = gearInfo(id), d = powerWith(c, sl, { id, plus: 0 }) - p0; if (d > 0 && s.gold >= g.price + 300 && (!best || d / g.price > best.v)) best = { v: d / g.price, c, sl, id, price: g.price }; } }
        if (!best) break; s.gold -= best.price; best.c.eq[best.sl] = { id: best.id, plus: 0 }; BOT.bought++;
      }
      const pid = potFor(s.cmd[0].lv), want = 20; while ((s.inv[pid] || 0) < want && s.gold >= ITEMS[pid].price + 100) { s.gold -= ITEMS[pid].price; s.inv[pid] = (s.inv[pid] || 0) + 1; BOT.pots++; }
      while ((s.inv.mp2 || 0) + (s.inv.mp1 || 0) < 8 && s.gold >= 400) { const m = s.cmd[0].lv < 25 ? 'mp1' : 'mp2'; s.gold -= ITEMS[m].price; s.inv[m] = (s.inv[m] || 0) + 1; BOT.pots++; }
      BOT.spent += g0 - s.gold;
      if (!s.egg) { const k = PET_ORDER.find(k => (s.eggs[k] || 0) > 0); if (k) { s.eggs[k]--; s.egg = { kind: k, warm: 0 }; } }
      if (s.petActive < 0 && s.pets.length) s.petActive = 0;
      refreshCmdUnits(); questCheck(); while (UI.stack.length) closeModal();
    };
    window.botTick = (chunk) => {
      const s = G.s, Bo = window.BOT; if (EVO.on) evoEnd();
      if (UI.stack.length) { const M = UI.stack[UI.stack.length - 1], title = String(M.o.title);
        if (/승리|패배/.test(title)) { Bo.log.push(Math.round(Bo.t) + 's ' + title + ' ' + (W.scn ? W.scn.id : '') + ' ' + B.turn + '턴'); while (UI.stack.length) { const m = UI.stack.pop(); m.wrap.remove(); } G.paused = 0; s.cmd.forEach(c => { const st = calcStats(c); c.hp = Math.max(c.hp, 1); }); W.units = []; W.scn = null; B.on = false; enterMap('town'); return 'scn-end'; }
        while (UI.stack.length) closeModal(); }
      if (G.paused) return 'paused';
      if (B.on) { const t = sim(chunk); Bo.t += t; Bo.bt += t; if (B.on) Bo.cur = B.turn; else { Bo.turns += Math.max(Bo.cur || 1, B.turn); Bo.cur = 0; } return W.scn ? 'scn' : 'battle'; }
      if (W.mode !== 'scn') { botGrow(); if (s.gear.length) crew().forEach(wearBest); }
      if (W.mode === 'scn') { const t = sim(chunk); Bo.t += t; return 'scn'; }
      const pots = (s.inv.hp1 || 0) + (s.inv.hp2 || 0) + (s.inv.hp3 || 0), lv = s.cmd[0].lv;
      const canBuy = s.gold >= ITEMS[potFor(lv)].price * 6 + 100;
      const needTown = W.map.id === 'town' || (pots < 3 && canBuy) || (lv !== Bo.lastLv && (lv % 5 === 1 || lv === 4 || lv === 10 || lv === 18)) || zoneFor(lv) !== W.map.id;
      if (needTown) {
        Bo.lastLv = lv; botTown(); Bo.t += 40;
        const next = SCN_ORDER.find(id => !s.flags[id]);
        if (next) { const avg = crew().reduce((a, c) => a + c.lv, 0) / crew().length, tries = Bo.scnTries[next] || 0; if (avg >= SCN[next].rec - 1 + tries * 2) { Bo.scnTries[next] = tries + 1; Bo.log.push(Math.round(Bo.t) + 's try ' + next + ' avg' + avg.toFixed(1)); scnBegin(next); W.auto = true; return 'scn-start'; } }
        const z = zoneFor(s.cmd[0].lv); W.units.forEach(syncCmd); enterMap(z); W.auto = true; return 'go ' + z;
      }
      // 저절로 낫지 않으므로 사람처럼: 싸움 사이에 물약을 쓰고, 물약이 떨어지면 마을 여관으로 간다
      W.units.forEach(syncCmd); const frac = k => Math.min(...crew().map(c => c[k] / calcStats(c)[k === 'hp' ? 'maxHp' : 'maxMp']));
      for (let i = 0; i < 12 && frac('hp') < .6; i++) { W.potionCd = 0; if (!usePotion('hp')) break; Bo.used = (Bo.used || 0) + 1; }
      for (let i = 0; i < 6 && frac('mp') < .25; i++) { W.potionCd = 0; if (!usePotion('mp')) break; Bo.usedM = (Bo.usedM || 0) + 1; }
      if (frac('hp') < .45) { Bo.inn = (Bo.inn || 0) + 1; botTown(); Bo.t += 40; W.units.forEach(syncCmd); enterMap(zoneFor(lv)); }
      if (!W.auto) W.auto = true;
      const t = sim(chunk); Bo.t += t;
      if (!Bo.lvTime[lv]) { Bo.lvTime[lv] = Math.round(Bo.t); Bo.lvBattle[lv] = s.battles | 0; Bo.lvGold[lv] = Math.round((s.gold + Bo.spent) / 1000) + 'k/' + Math.round(s.gold / 1000) + 'k'; }
      return 'hunt';
    };
  }, [CLS, process.env.RATE || 0, !!process.env.NOWEB]);
  const t0 = Date.now(); let lastPrint = -1e9;
  for (let i = 0; i < 200000; i++) {
    const r = await page.evaluate(() => {
      let st = ''; for (let k = 0; k < 40; k++) { st = botTick(3); if (st === 'paused' || st.startsWith('scn-')) break; }
      const s = G.s;
      return { st, t: Math.round(BOT.t), lv: s.cmd.map(c => c.lv), tier: s.cmd.map(c => c.tier), gold: s.gold, map: W.map.id, paused: G.paused, flags: Object.keys(s.flags).join(''), q: s.q.i, kills: s.kills, battles: s.battles | 0, pets: s.pets.map(p => p.kind[0] + p.lv).join(','), pots: (s.inv.hp1 || 0) + '/' + (s.inv.hp2 || 0) + '/' + (s.inv.hp3 || 0) };
    });
    if (r.paused && r.st === 'paused') { await T.sleep(2100); await page.evaluate(() => { window.BOT.defeats++; window.BOT.log.push(Math.round(window.BOT.t) + 's DEFEAT ' + W.map.id + ' Lv' + G.s.cmd[0].lv); }); }
    if (r.t - lastPrint >= (+process.env.EVERY || 3600)) { lastPrint = r.t; r.pets = r.pets.split(',').length; console.log(JSON.stringify(r)); }
    if (r.t >= MAXT || r.lv[0] >= 108) { console.log('END', JSON.stringify(r)); break; }
    if (Date.now() - t0 > REAL * 1000) { console.log('TIMEOUT(real)', JSON.stringify(r)); break; }
  }
  const Bq = await page.evaluate(() => ({ lvGold: BOT.lvGold, downs: G.s.downs | 0, turnSum: G.s.turnSum | 0, potsBought: BOT.pots, spent: BOT.spent, gear: G.s.cmd.map(c => SLOTS.map(sl => c.eq[sl] ? gearInfo(c.eq[sl].id).tier + 'nmrl'[c.eq[sl].q | 0] : '-').join('')).join(' '), drops: BOT.drops, bought: BOT.bought, power: G.s.cmd.map(cmdPower), used: BOT.used | 0, usedM: BOT.usedM | 0, inn: BOT.inn | 0, lvTime: BOT.lvTime, lvBattle: BOT.lvBattle, log: BOT.log, defeats: BOT.defeats, play: Math.round(BOT.t), turns: BOT.turns, bt: Math.round(BOT.bt), battles: G.s.battles | 0 }));
  const pick = o => Object.keys(o).filter(k => k % 5 === 1 || k == 6).map(k => k + ':' + o[k]).join(' ');
  console.log('level@sec   ', pick(Bq.lvTime)); console.log('level@battle', pick(Bq.lvBattle));
  console.log('gold earned/held', pick(Bq.lvGold)); console.log('downs', Bq.downs, 'pots bought', Bq.potsBought, 'spent', Bq.spent, 'gear tiers', Bq.gear, 'avg turns(true)', (Bq.turnSum / Math.max(1, Bq.battles)).toFixed(2));
  console.log('sold drops', Bq.drops, 'bought', Bq.bought, 'power', Bq.power.join(' ')); console.log('log', Bq.log.slice(0, 40).join(' | ')); console.log('potions used', Bq.used, 'mp', Bq.usedM, 'inn trips', Bq.inn, 'defeats', Bq.defeats, 'simT', Bq.play, 'battles', Bq.battles, 'avg turns', (Bq.turns / Math.max(1, Bq.battles)).toFixed(2), 'avg battle sec', (Bq.bt / Math.max(1, Bq.battles)).toFixed(1), 'real', Math.round((Date.now() - t0) / 1000) + 's');
  await T.done();
})();
