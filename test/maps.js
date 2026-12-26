// 모든 맵: 포탈·입구·스폰 구역이 서로 이어져 있는지, 실제 터치로 몬스터가 잡히는지
const { open } = require('./lib');
(async () => {
  const T = await open(), { page, step } = T;
  await step('map connectivity', async () => await page.evaluate(() => {
    dbgParty(10, ['inf']); const out = {};
    for (const id of Object.keys(ZONES)) {
      const m = getMap(id), bad = [];
      for (const p of m.portals) if (!m.reach[p.y * m.w + p.x]) bad.push('portal ' + p.label);
      for (const n of m.npcs) { let ok = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (m.reach[(n.y + dy) * m.w + n.x + dx]) ok = true; if (!ok) bad.push('npc ' + n.id); }
      const sp = (m.def.spawns || []).map(g => { let c = 0; for (let y = g[3]; y <= g[5]; y++) for (let x = g[2]; x <= g[4]; x++) if (m.reach[y * m.w + x] && !m.solid[y * m.w + x]) c++; if (c < g[1] * 6) bad.push('spawn ' + g[0] + ' only ' + c); return c; });
      // 도착 지점
      for (const p of m.portals) if (p.to) { const d = getMap(p.to), e = p.tx == null ? ZONE_ENTRY[p.to] : [p.tx, p.ty]; if (d.solid[e[1] * d.w + e[0]] || !d.reach[e[1] * d.w + e[0]]) bad.push('arrive ' + p.to + ' ' + e); getMap(id); }
      let reach = 0; for (let i = 0; i < m.reach.length; i++) reach += m.reach[i];
      out[id] = (bad.length ? 'BAD ' + bad.join(',') : 'ok') + ' reach=' + Math.round(reach / (m.w * m.h) * 100) + '% objs=' + m.objs.reduce((a, r) => a + r.length, 0) + ' spawnTiles=' + sp.join('/');
    }
    return out;
  }));
  await step('touch a monster on screen', async () => {
    await page.evaluate(() => { dbgParty(8, ['arc']); go('meadow'); const u = W.ctrl; W.units.filter(m => m.kind === 'mon').forEach(kill0 => 0); const m = spawnMon('golem', 1, nearFree(u.x + 2, u.y - 2, 3)); window.__m = m; });
    await T.sleep(250);
    const pos = await page.evaluate(() => { const t = window.__m, r = R.cv.getBoundingClientRect(); return { x: ((t.fx + 0.5) * 16 - R.ox) * R.S / R.dpr + r.left, y: ((t.fy + 0.4) * 16 - R.oy) * R.S / R.dpr + r.top }; });
    await page.touchscreen.tap(pos.x, pos.y); await T.sleep(300);
    await T.sleep(2600);      // 걸어가서 닿으면 전투가 벌어진다
    const r1 = await page.evaluate(() => ({ on: B.on, same: foes().includes(window.__m), foes: foes().length }));
    const r2 = await page.evaluate(() => { bFlee(); return { on: B.on, alive: !window.__m.dead }; });      // 물러나서 다시 필드로
    // 길게 눌러 이동
    const a = await page.evaluate(() => [W.ctrl.x, W.ctrl.y]);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 330, y: 380 }] }); await T.sleep(1200);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await T.sleep(300);
    const b = await page.evaluate(() => [W.ctrl.x, W.ctrl.y]);
    if (!r1.on || !r1.same || r2.on) throw new Error('touching the monster did not start a battle ' + JSON.stringify([r1, r2]));
    return { pos, r1, r2, hold: [a, b] };
  });
  await T.done();
})();
