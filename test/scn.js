// 시나리오(보스전)를 권장 레벨 언저리의 부대로 여러 번 자동 전투시켜 승률과 걸린 턴 수를 잰다
const { open } = require('./lib');
(async () => {
  const T = await open(), { page } = T;
  const comps = [['inf', 'priest', 'arc', 'cav'], ['pike', 'mage', 'priest', 'inf'], ['cav', 'arc', 'mage', 'pike']];
  const SCNS = ['s0', 's1', 's2', 's3', 's4', 's5'];
  const N = +process.argv[2] || 4;
  for (const id of (process.argv[3] ? process.argv[3].split(',') : SCNS)) for (const d of [-4, 0]) {
    const out = [];
    for (const comp of comps) {
      let win = 0, turns = 0, alive = 0, bossLeft = 0;
      for (let k = 0; k < N; k++) {
        const r = await page.evaluate(([id, d, comp, rate]) => {
          const lv = SCN[id].rec + d; dbgParty(lv, comp); if (rate) G.s.cmd.forEach(c => { c.ar = rate; }); scnBegin(id); W.auto = true;
          const boss = W.scn.boss; let t = 0; while (t < 900 && B.on && !W.scn.done) t += sim(1);      // 이기면 결과 창이 떠서 시간이 멈춘다
          const res = { win: boss.dead, turn: B.turn, alive: allies().length, boss: Math.round(boss.hp / boss.maxHp * 100) };
          while (UI.stack.length) { const m = UI.stack.pop(); m.wrap.remove(); } G.paused = 0; W.units = []; W.scn = null; W.timers = []; B.on = false; W.auto = false;
          return res;
        }, [id, d, comp, +process.env.RATE || 0]);
        if (r.win) { win++; turns += r.turn; alive += r.alive; } else bossLeft += r.boss;
      }
      out.push(comp.join('+') + ': ' + win + '/' + N + (win ? ' ' + Math.round(turns / win) + '턴 생존 ' + (alive / win).toFixed(1) : '') + (win < N ? ' 보스 남은 체력 ' + Math.round(bossLeft / (N - win)) + '%' : ''));
    }
    console.log(id, '권장' + (d ? d : '') + ' |', out.join(' | '));
  }
  await T.done();
})();
