// 처음부터 끝까지 '자동 사냥으로만' 플레이하는 봇. 성장 속도와 난이도를 잰다.
const { open } = require('./lib');
const CLS = process.argv[2] || 'inf', MAXT = +(process.argv[3] || 7200);
(async () => {
  const T = await open(), { page } = T;
  await page.evaluate((cls) => {
    G.s = freshSave('봇', cls); G.s.tips = { battle: 1, auto: 1 }; W.units = []; startGame(false);
    while (UI.stack.length) closeModal();
    questEvent('talk', 'chief');
    window.BOT = { t: 0, defeats: 0, log: [], potsUsed: 0, lastLv: 1, scnTries: {}, lvTime: {} };
    const zoneFor = lv => lv < 6 ? 'meadow' : lv < 12 ? 'forest' : (lv < 18 && G.s.flags.s1) ? 'mine' : (lv < 24 && G.s.flags.s2 && G.s.flags.s1) ? 'marsh' : (G.s.flags.s3 ? 'citadel' : (G.s.flags.s2 ? 'marsh' : (G.s.flags.s1 ? 'mine' : 'forest')));
    const potFor = lv => lv < 8 ? 'hp1' : lv < 18 ? 'hp2' : 'hp3';
    window.botTown = () => {
      const s = G.s; W.units.forEach(syncCmd); if (W.map.id !== 'town') enterMap('town');
      // 여관
      const cost = s.gold < 100 ? 0 : Math.min(s.cmd.reduce((a, c) => a + c.lv, 0) * 4, s.gold); s.gold -= cost;
      s.cmd.forEach(c => { const st = calcStats(c); c.hp = st.maxHp; c.mp = st.maxMp; }); W.units.forEach(u => { if (u.kind === 'cmd') { u.hp = u.maxHp; u.mp = u.maxMp; } });
      // 전직
      s.cmd.forEach((c, i) => { while (c.tier < 5 && c.lv >= TIER_LV[c.tier] && s.gold >= TIER_FEE[c.tier]) doTierUp(i); });
      // 영입
      const order = ['priest', 'arc', 'cav', 'mage', 'pike', 'inf'];
      while (s.cmd.length < 4 && s.cmd[0].lv >= RECRUIT_LV[s.cmd.length] && s.gold >= RECRUIT_FEE[s.cmd.length] + 300) { const k = order.find(o => !s.cmd.some(c => c.cls === o)); s.gold -= RECRUIT_FEE[s.cmd.length]; s.cmd.push(freshCmd('부관' + s.cmd.length, k, Math.max(1, s.cmd[0].lv - 2))); }
      // 장비 (주지휘관 먼저)
      for (const c of s.cmd) for (const slot of ['w', 'a']) { const cl = CLASSES[c.cls]; for (let t = 3; t >= 0; t--) { const id = slot + '_' + (slot === 'w' ? cl.wtype : cl.atype) + '_' + t, g = gearInfo(id), cur = gearInfo(c.eq[slot].id); if (cur.tier >= t) break; if (c.lv >= g.lv && s.gold >= g.price + 400) { s.gold -= g.price; c.eq[slot] = { id, plus: 0 }; break; } } }
      // 물약
      const pid = potFor(s.cmd[0].lv), want = 25; while ((s.inv[pid] || 0) < want && s.gold >= ITEMS[pid].price + 100) { s.gold -= ITEMS[pid].price; s.inv[pid] = (s.inv[pid] || 0) + 1; }
      // 알
      if (!s.egg) { const k = PET_ORDER.find(k => (s.eggs[k] || 0) > 0); if (k) { s.eggs[k]--; s.egg = { kind: k, warm: 0 }; } }
      if (s.petActive < 0 && s.pets.length) s.petActive = 0;
      refreshCmdUnits(); questCheck(); while (UI.stack.length) closeModal();
    };
    window.botTick = (chunk) => {
      const s = G.s, B = window.BOT; while (UI.stack.length) closeModal();
      if (G.paused) return 'paused';
      if (W.mode === 'scn') { const t = sim(chunk); B.t += t; return 'scn'; }
      const pots = (s.inv.hp1 || 0) + (s.inv.hp2 || 0) + (s.inv.hp3 || 0), lv = s.cmd[0].lv;
      const canBuy = s.gold >= ITEMS[potFor(lv)].price * 6 + 100; const needTown = W.map.id === 'town' || (pots < 3 && canBuy) || (lv !== B.lastLv && (lv % 3 === 0 || lv === 4 || lv === 6)) || zoneFor(lv) !== W.map.id;
      if (needTown) {
        B.lastLv = lv; botTown(); B.t += 40;
        // 시나리오 도전
        const next = SCN_ORDER.find(id => !s.flags[id]);
        if (next) { const avg = s.cmd.reduce((a, c) => a + c.lv, 0) / s.cmd.length; const tries = B.scnTries[next] || 0; if (avg >= SCN[next].rec + tries * 1 && s.cmd[0].lv >= SCN[next].rec + tries) { B.scnTries[next] = tries + 1; B.log.push(Math.round(B.t) + 's try ' + next + ' avg' + avg.toFixed(1)); W.units.forEach(syncCmd); enterMap(SCN[next].map); /* startScenario 의 본문을 그대로 */ 
              const sc = SCN[next]; const put = (mid, x, y, pack) => { const p = nearFree(x, y, 4); if (!p) return null; const u = monUnit(mid); place(u, p.x, p.y); u.ai.home = { x: p.x, y: p.y }; u.pack = pack; u.ai.aggro = Math.max(u.ai.aggro, 5); W.units.push(u); return u; };
              const spots = [[5, 9], [15, 9]]; sc.packs.forEach((pk, pi) => { let k = 0; pk.forEach(([mid, n]) => { for (let i = 0; i < n; i++) { put(mid, spots[pi][0] + (k % 3) - 1, spots[pi][1] + Math.floor(k / 3), pi); k++; } }); });
              let k = 0; sc.guards.forEach(([mid, n]) => { for (let i = 0; i < n; i++) { put(mid, k % 2 ? 12 + (k >> 1) : 8 - (k >> 1), 5, 2); k++; } });
              const boss = put(sc.boss, 10, 3, 2); W.scn = { id: next, sc, boss, done: false, t: 0 }; W.auto = true; B.scnStart = B.t; return 'scn-start'; } }
        const z = zoneFor(s.cmd[0].lv); W.units.forEach(syncCmd); enterMap(z); W.auto = true; return 'go ' + z;
      }
      if (!W.auto) W.auto = true;
      const t = sim(chunk); B.t += t;
      for (const c of [s.cmd[0]]) if (!B.lvTime[c.lv]) B.lvTime[c.lv] = Math.round(B.t);
      return 'hunt';
    };
  }, CLS);
  const t0 = Date.now(); let last = '', lastPrint = 0;
  for (let i = 0; i < 4000; i++) {
    const r = await page.evaluate(() => {
      const B = window.BOT; let st = botTick(20);
      // 시나리오 결과 모달 처리
      if (UI.stack.length) { const M = UI.stack[UI.stack.length - 1]; const title = M.o.title; if (/승리|패배/.test(title)) { B.log.push(Math.round(B.t) + 's ' + title + ' (' + Math.round(B.t - (B.scnStart || 0)) + 's)'); while (UI.stack.length) { const m = UI.stack.pop(); m.wrap.remove(); } G.paused = 0; const s = G.s; s.cmd.forEach(c => { const stt = calcStats(c); c.hp = Math.max(c.hp, Math.round(stt.maxHp * 0.5)); }); W.units = []; W.scn = null; enterMap('town'); st = 'scn-end'; } }
      return { st, t: Math.round(B.t), lv: G.s.cmd.map(c => c.lv), gold: G.s.gold, map: W.map.id, paused: G.paused, flags: Object.keys(G.s.flags), q: G.s.q.i, kills: G.s.kills, pets: G.s.pets.map(p => p.kind[0] + p.lv).join(','), pots: (G.s.inv.hp1 || 0) + '/' + (G.s.inv.hp2 || 0) + '/' + (G.s.inv.hp3 || 0) };
    });
    if (r.paused && r.st === 'paused') { await T.sleep(2200); await page.evaluate(() => { window.BOT.defeats++; window.BOT.log.push(Math.round(window.BOT.t) + 's DEFEAT in field'); }); }
    if (r.t - lastPrint >= 600 || r.st.startsWith('scn-')) { lastPrint = r.t; console.log(JSON.stringify(r)); }
    if (r.t >= MAXT || r.flags.includes('s4')) { console.log('END', JSON.stringify(r)); break; }
    if (Date.now() - t0 > 150000) { console.log('TIMEOUT(real)', JSON.stringify(r)); break; }
  }
  const B = await page.evaluate(() => ({ lvTime: BOT.lvTime, log: BOT.log, defeats: BOT.defeats, play: Math.round(BOT.t) }));
  console.log('levels@sec', JSON.stringify(B.lvTime)); console.log('log', B.log.join(' | ')); console.log('defeats', B.defeats, 'simT', B.play, 'real', Math.round((Date.now() - t0) / 1000) + 's');
  await T.done();
})();
