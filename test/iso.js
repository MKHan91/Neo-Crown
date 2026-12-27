// 사선 시점 전투: 지역마다 높낮이의 약속, 칸 누르기, 끌기, 그리고 나서 좌표가 그대로인지, 필드로 돌아온 뒤의 시점
const { open } = require('./lib.js');
(async () => {
  const { page, step, shot, done, sleep } = await open({ ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true } });
  for (const [z, lv] of [['meadow', 8], ['forest', 20], ['mine', 38], ['marsh', 58], ['citadel', 76], ['abyss', 98]]) await step('사선 전투 ' + z, async () => {
    const r = await page.evaluate(([z, lv]) => {
      dbgParty(lv, ['inf', 'pike', 'arc', 'mage']); go(z); fight(); settle(20); render(); const q = B.rect, m = W.map, bad = []; let see = 0, all = 0, hit = 0;
      const land = (x, y) => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1 && m.tiles[y * m.w + x] !== T_WATER && m.tiles[y * m.w + x] !== T_WALL;
      for (let y = q.y0; y <= q.y1; y++) for (let x = q.x0; x <= q.x1; x++) {
        if (!land(x, y)) continue; const h = isoZ(x, y);
        for (const [dx, dy] of [[1, 0], [0, 1]]) if (land(x + dx, y + dy) && Math.abs(h - isoZ(x + dx, y + dy)) > 1) bad.push('층 차이 ' + [x, y]); if (land(x + 1, y + 1) && isoZ(x + 1, y + 1) > h) bad.push('앞이 더 높음 ' + [x, y]);
        const p = t2s(x, y), g = screenToTile(p[0], p[1]); all++; if (Math.floor(g.x) === x && Math.floor(g.y) === y) hit++;
      }
      const u = W.units.filter(v => !v.off && !v.dead); for (const v of u) { const p = t2s(v.x, v.y), g = screenToTile(p[0], p[1]); if (pickBattle(g.x, g.y) === v) see++; }
      const f = () => JSON.stringify([W.units.map(v => [v.x, v.y, v.fx, v.fy, v.face, v.kx, v.ky]), W.pet && [W.pet.x, W.pet.y]]), a = f(); render(); if (a !== f()) bad.push('좌표가 바뀜');
      return { bad, hit: hit / all, see: see / u.length };
    }, [z, lv]);
    if (r.bad.length || r.hit < .85 || r.see < .85) throw new Error(JSON.stringify(r)); await sleep(500); await shot('90_iso_' + z); return r;
  });
  await step('높은 칸으로 오를 때 뛰어오른다', () => page.evaluate(() => { const r = B.rect; for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x < r.x1; x++) if (isoZ(x, y) === isoZ(x + 1, y) + 1) { const top = isoLift({ x, y, mv: { fx: x + 1, fy: y, t: .5, dur: 1 } }); if (!(top > isoZ(x, y))) throw new Error('낮게 뜸 ' + top); return top - isoZ(x, y); } return '이 전장에는 층이 없음'; }));
  await step('끌면 둘러보고, 전투가 끝나면 위에서 보는 필드로', async () => {
    const a = await page.evaluate(() => { B.focus = null; ISO.pan.x = 0; render(); return R.ox; }); await page.mouse.move(220, 420); await page.mouse.down(); await page.mouse.move(170, 420, { steps: 4 }); await page.mouse.up(); await sleep(100);
    const b = await page.evaluate(() => { const o = R.ox; battleEnd(false, true); render(); const u = W.ctrl, p = t2s(u.x, u.y), g = screenToTile(p[0], p[1]); return { o, on: B.on, iso: R.iso, back: Math.floor(g.x) === u.x && Math.floor(g.y) === u.y }; });
    if (!(b.o > a) || b.on || b.iso || !b.back) throw new Error(JSON.stringify([a, b]));
  });
  await done();
})();
