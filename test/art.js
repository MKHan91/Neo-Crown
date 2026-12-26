// 새 그림: 모든 인물·몬스터의 모든 동작 프레임이 빈칸 없이 그려지는지, 동작마다 그림이 실제로 달라지는지, 마을 주민이 걸을 수 있는 칸으로만 다니는지
const { open } = require('./lib');
(async () => {
  const t = await open();
  await t.step('every frame of every look', async () => {
    const r = await t.page.evaluate(() => {
      const bad = [], same = []; let frames = 0;
      const sum = f => { const d = f.c.getContext('2d').getImageData(0, 0, f.c.width, f.c.height).data; let n = 0, h = 0; for (let i = 3; i < d.length; i += 28) if (d[i]) { n++; h = (h * 31 + i + d[i] + d[i - 1]) | 0; } return [n, h]; };
      const see = (id, sp) => {
        const first = {}; for (const st in sp.n) for (let i = 0; i < sp.n[st]; i++) { const [n, h] = sum(sp.get(st, i)); frames++; if (n < 40) bad.push(id + ':' + st + i); if (i === (st === 'atk' ? 5 : 0)) first[st] = h; }
        if (new Set([first.idle, first.atk, first.hurt]).size < 3) same.push(id); sp.drop();
      };
      for (const cls of Object.keys(CLASSES)) for (const tier of [1, 4, 8, 12]) see(cls + tier, softCmd(cls, tier));
      for (const id in G.spr.mon) see(id, G.spr.mon[id]);
      for (const id in SNPC) see('npc ' + id, softNpc(id));
      return { frames, bad, same };
    });
    if (r.bad.length || r.same.length || r.frames < 1000) throw new Error(JSON.stringify(r).slice(0, 400)); return { frames: r.frames };
  });
  await t.step('a picture in a slot replaces that tier only', async () => {
    const r = await t.page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 200; c.height = 360; const g = c.getContext('2d'); g.fillStyle = '#ff2020'; g.fillRect(0, 0, 200, 360); delete _cmdSprS.inf5;
      ART.inf5 = { im: c, ax: 100, ay: 360, px: 12, h: 30, face: [0, -25, 5.7] }; const red = f => { const d = f.c.getContext('2d').getImageData(f.ax / f.w * f.c.width | 0, (f.ay - 12) / f.h * f.c.height | 0, 1, 1).data; return d[0] > 240 && d[1] < 60 && d[3] > 250; };
      const sp = softCmd('inf', 5), out = { on: red(sp.get('idle', 0)), next: !red(softCmd('inf', 6).get('idle', 0)), big: red(rigBig(cmdLook('inf', 5), 14)), same: Object.keys(sp).sort().join() === Object.keys(softCmd('inf', 6)).sort().join() }, bad = [];
      for (const st in sp.n) for (let i = 0; i < sp.n[st]; i++) if (!red(sp.get(st, i))) bad.push(st + i); delete ART.inf5; delete _cmdSprS.inf5; out.back = !red(softCmd('inf', 5).get('idle', 0)); out.bad = bad; return out;
    });
    if (!r.on || !r.next || !r.big || !r.same || !r.back || r.bad.length) throw new Error(JSON.stringify(r)); return r;
  });
  await t.step('villagers wander on open tiles only, and leave with the town', async () => {
    const r = await t.page.evaluate(() => {
      dbgParty(20, ['inf', 'priest']); go('town', 15, 13); const n = W.amb.length, seen = W.amb.map(() => new Set()); let wall = 0;
      for (let i = 0; i < 6000; i++) { ambUpdate(1 / 60); W.amb.forEach((u, k) => { seen[k].add(u.x + ',' + u.y); if (W.map.solid[u.y * W.map.w + u.x]) wall++; }); }
      const tiles = seen.map(s => s.size); go('meadow', 5, 18); return { n, wall, tiles, left: W.amb.length };
    });
    if (r.n !== 4 || r.wall || r.left || r.tiles.some(x => x < 8)) throw new Error(JSON.stringify(r)); return r;
  });
  await t.done();
})();
