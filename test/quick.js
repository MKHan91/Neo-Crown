// 빠른 점검: 부대를 만들어 초원에서 전투를 걸고, 자동 전투로 끝까지 돌려 본다
const { open } = require('./lib');
(async () => {
  const t = await open({});
  const { page, step, shot, sleep } = t;
  await step('party', () => page.evaluate(() => dbgParty(8, ['inf', 'arc', 'mage', 'priest'])));
  await step('meadow', () => page.evaluate(() => go('meadow')));
  await step('battle start', () => page.evaluate(() => { const m = W.units.filter(u => u.kind === 'mon').sort((a, b) => cheb(a.x, a.y, W.ctrl.x, W.ctrl.y) - cheb(b.x, b.y, W.ctrl.x, W.ctrl.y))[0]; const p = nearFree(m.x + 1, m.y, 3); freeOcc(W.ctrl); place(W.ctrl, p.x, p.y); battleStart(m, {}); return { on: B.on, rect: B.rect, foes: foes().length, allies: allies().length }; }));
  await sleep(1300); await shot('q1-battle-start');
  await step('player phase', () => page.evaluate(() => { sim(1.2); return { phase: B.phase, sel: B.sel && B.sel.c.name, reach: B.reach && B.reach.list.length, hl: B.hl && [B.hl.now.length, B.hl.move.length] }; }));
  await sleep(500); await shot('q2-player-phase');
  await step('auto to end', () => page.evaluate(() => { W.auto = true; let n = 0; while (B.on && n < 4000) { worldUpdate(0.05); n++; } W.auto = false; return { on: B.on, n, turn: B.turn, lv: G.s.cmd.map(c => c.lv), hp: G.s.cmd.map(c => Math.round(c.hp)), gold: G.s.gold, units: W.units.filter(u => u.kind === 'cmd').length }; }));
  await sleep(600); await shot('q3-after');
  await t.done();
})();
