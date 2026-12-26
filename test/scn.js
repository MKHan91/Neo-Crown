// 시나리오를 권장 레벨 부대로 여러 번 자동 전투시켜 승률과 소요 시간을 잰다
const { open } = require('./lib');
(async () => {
  const T = await open(), { page } = T;
  const comps = [['inf', 'priest', 'arc', 'cav'], ['pike', 'mage', 'priest', 'inf'], ['cav', 'arc', 'mage', 'pike']];
  const cases = [['s1', 10, 2], ['s1', 11, 3], ['s2', 17, 4], ['s3', 23, 4], ['s4', 29, 4], ['s4', 30, 4]];
  for (const [id, lv, n] of cases) {
    const out = [];
    for (const comp of comps) {
      let win = 0, tsum = 0, alive = 0, bossLeft = 0; const N = 6;
      for (let k = 0; k < N; k++) {
        const r = await page.evaluate(([id, lv, comp]) => {
          dbgParty(lv, comp); const cl = G.s.cmd.map((c, i) => i ? freshCmd(c.name, c.cls, Math.max(1, lv - 3)) : c); cl.forEach(c => { const t = Math.min(3, c.tier - 1), k = CLASSES[c.cls]; c.eq.w = { id: 'w_' + k.wtype + '_' + t, plus: 0 }; c.eq.a = { id: 'a_' + k.atype + '_' + t, plus: 0 }; }); G.s.cmd = cl;
          const sc = SCN[id]; enterMap(sc.map);
          const put = (mid, x, y, pack) => { const p = nearFree(x, y, 4); if (!p) return null; const u = monUnit(mid); place(u, p.x, p.y); u.ai.home = { x: p.x, y: p.y }; u.pack = pack; u.ai.aggro = Math.max(u.ai.aggro, 5); W.units.push(u); return u; };
          const spots = [[5, 9], [15, 9]]; sc.packs.forEach((pk, pi) => { let k = 0; pk.forEach(([mid, n]) => { for (let i = 0; i < n; i++) { put(mid, spots[pi][0] + (k % 3) - 1, spots[pi][1] + Math.floor(k / 3), pi); k++; } }); });
          let kk = 0; sc.guards.forEach(([mid, n]) => { for (let i = 0; i < n; i++) { put(mid, kk % 2 ? 12 + (kk >> 1) : 8 - (kk >> 1), 5, 2); kk++; } });
          const boss = put(sc.boss, 10, 3, 2); W.scn = { id, sc, boss, done: false, t: 0 }; W.auto = true;
          let t = 0; while (t < 400 && !W.scn.done) { t += sim(1); }
          const res = { win: boss.dead, t: Math.round(t), alive: W.units.filter(u => u.kind === 'cmd' && !u.dead).length, boss: Math.round(boss.hp / boss.maxHp * 100) };
          while (UI.stack.length) { const m = UI.stack.pop(); m.wrap.remove(); } G.paused = 0; W.units = []; W.scn = null; W.timers = [];
          return res;
        }, [id, lv, comp.slice(0, n)]);
        if (r.win) { win++; tsum += r.t; alive += r.alive; } else bossLeft += r.boss;
      }
      out.push(comp.slice(0, n).join('+') + ': ' + win + '/' + N + (win ? ' t=' + Math.round(tsum / win) + 's alive=' + (alive / win).toFixed(1) : '') + (win < N ? ' bossLeft=' + Math.round(bossLeft / (N - win)) + '%' : ''));
    }
    console.log(id, 'Lv' + lv, '|', out.join(' | '));
  }
  await T.done();
})();
