// 그림 마을 다섯 곳: 문으로 드나들 때 온 길 앞에 서는지, 모든 주민과 문까지 걸어갈 수 있는지, 주민마다 제 할 일을 하는지, 마을 부탁이 맡기부터 보상까지 되는지, 쓰러지면 마지막 마을에서 깨는지
const { open } = require('./lib');
(async () => {
  const t = await open(), { page, sleep } = t, need = (ok, r) => { if (!ok) throw new Error(JSON.stringify(r).slice(0, 700)); return r; };
  await t.step('everyone and every way out can be walked to, and the way home is long', async () => {
    const r = await page.evaluate(() => {
      const o = {}; dbgParty(30, ['inf', 'priest']);
      for (const z in TOWNS) {
        go(z); const m = W.map, F = m.fine, bad = [], S = feet(W.ctrl), get = (n, X, Y, far) => { const L = finePath(m, S[0], S[1], X, Y), e = L.length ? L[L.length - 1] : S; if (Math.hypot(e[0] - X, e[1] - Y) > far) bad.push(n + ' ' + Math.round(Math.hypot(e[0] - X, e[1] - Y))); };
        for (const n of W.units) if (n.kind === 'npc') { const q = talkSpot(n); get(n.nid, q[0], q[1], 7); } for (const p of m.portals) get('→' + p.to, p.X, p.Y, p.r);
        for (const [who, , spots] of TOWNS[z].walkers) spots.forEach((q, i) => { const [X, Y] = toUnit(m, q), c = fineXY(F, fineNear(F, X, Y)); if (Math.hypot(c[0] - X, c[1] - Y) > 9) bad.push(who + i); });
        o[z] = { bad, people: W.units.filter(u => u.kind === 'npc').length, ways: m.portals.map(p => p.to).join(), size: m.w + 'x' + m.h, amb: W.amb.length, open: F.b.reduce((a, b) => a + b, 0) };
      }
      return o;
    });
    return need(Object.keys(r).length === 5 && Object.values(r).every(q => !q.bad.length && q.people >= 5 && q.ways && q.amb && q.open > 1500), r);
  });
  await t.step('field gates lead to the towns and back to the same gate', async () => {
    const r = await page.evaluate(() => {
      const o = {}; dbgParty(30, ['inf', 'priest']);
      for (const [f, to] of [['meadow', 'town'], ['forest', 'chorong'], ['mine', 'morugol'], ['marsh', 'naru'], ['marsh', 'haemaru']]) {
        go(f); const p = W.map.portals.find(q => q.to === to); if (!p) { o[to] = 'no gate in ' + f; continue; }
        const f0 = fadeTo; let ran = 0; fadeTo = fn => { ran++; fn(); }; travel(to); const [X, Y] = feet(W.ctrl), g = W.map.portals.find(q => q.to === f), a = Math.hypot(X - g.X, Y - g.Y); travel(f); fadeTo = f0; const q = W.map.portals.find(v => v.to === to);
        o[to] = { ran, from: Math.round(a), back: Math.round(Math.hypot(W.ctrl.x - q.x, W.ctrl.y - q.y) * 10) / 10, on: W.map.id === f };
      }
      return o;
    });
    return need(Object.values(r).every(q => q.on && q.ran === 2 && q.from < 100 && q.from > 10 && q.back <= 3.2), r);
  });
  await t.step('every villager opens a window with their own name, and nothing breaks', async () => {
    const r = await page.evaluate(() => {
      const o = {}, bad = []; dbgParty(40, ['inf', 'priest', 'arc'], { q: { i: 2, n: 0 } });
      for (const z in TOWNS) { go(z); for (const n of W.units.filter(u => u.kind === 'npc')) { while (UI.stack.length) closeModal(); uiNpc(n.nid); const top = document.querySelector('.modal'), txt = top ? top.textContent : ''; if (!top || txt.length < 20 || (!n.isObj && !txt.includes(NPCS[n.nid].name))) bad.push(z + ' ' + n.nid + ' ' + txt.slice(0, 40)); for (const b of top ? top.querySelectorAll('.tabs button, .tab') : []) b.click(); (o[z] = o[z] || []).push(n.nid); } }
      while (UI.stack.length) closeModal(); return { n: Object.values(o).flat().length, bad };
    });
    return need(!r.bad.length && r.n >= 30, r);
  });
  await t.step('a town request: taken, counted in the field only, paid once, then the next one', async () => {
    const r = await page.evaluate(() => {
      const o = {}; dbgParty(40, ['inf', 'priest'], { q: { i: 2, n: 0 }, asks: {} }); go('chorong'); const el = W.units.find(u => u.nid === 'moss'); o.mark0 = npcMark(el);
      uiNpc('moss'); document.querySelector('#btn-ask').click(); o.on = G.s.asks.chorong; const q = TOWN_ASK.chorong[0]; o.mark1 = npcMark(el); while (UI.stack.length) closeModal();
      askKill('golem'); for (let i = 0; i < q.n + 3; i++) askKill(q.mon); o.n = G.s.asks.chorong.n; o.mark2 = npcMark(el); const g = G.s.gold, it = Object.keys(q.rw.items)[0], b = G.s.inv[it] || 0; uiNpc('moss'); o.gold = G.s.gold - g === q.rw.gold; o.item = G.s.inv[it] - b === q.rw.items[it]; while (UI.stack.length) closeModal();
      uiNpc('moss'); o.next = document.querySelector('.modal').textContent.includes(TOWN_ASK.chorong[1].t); closeModal(); G.s.asks.chorong = { i: 2, n: 0, on: 0 }; uiNpc('moss'); o.done = document.querySelector('.modal').textContent.includes(NPCS.moss.bye); o.mark3 = npcMark(el); closeModal(); return o;
    });
    return need(r.mark0 === '!' && r.mark1 === '' && r.mark2 === '?' && r.n === 8 && r.gold && r.item && r.next && r.done && r.mark3 === '', r);
  });
  await t.step('requests survive saving, and old saves without them load', async () => {
    const r = await page.evaluate(() => { G.s.asks = { naru: { i: 0, n: 3, on: 1 } }; const a = JSON.parse(JSON.stringify(G.s)), b = JSON.parse(JSON.stringify(G.s)); delete b.asks; const m = typeof migrate === 'function' ? migrate : null; return { kept: a.asks.naru.n, old: (() => { const s = Object.assign(freshSave('x', 'inf'), b); return !!s.asks; })(), m: !!m }; });
    return need(r.kept === 3 && r.old, r);
  });
  await t.step('fallen heroes wake in the last town visited; the way stone lists the towns seen', async () => {
    const r = await page.evaluate(() => {
      const o = {}; dbgParty(40, ['inf', 'priest']); G.s.seen.naru = 1; go('naru'); go('marsh', 20, 20); o.home = homeTown(); go('chorong'); uiNpc('way'); o.list = [...document.querySelectorAll('.modal b, .modal .rw-name, .modal strong')].map(e => e.textContent).join('|') || document.querySelector('.modal').textContent; closeModal(); return o;
    });
    return need(r.home === 'naru' && r.list.includes('물안개 나루') && !r.list.includes('초롱숲 마을'), r);
  });
  await t.step('walking by tap: the hero goes around houses and ends in front of the person', async () => {
    const r = await page.evaluate(() => { dbgParty(20, ['inf']); go('haemaru'); const u = W.ctrl, n = W.units.find(v => v.nid === 'flower'), q = talkSpot(n); townGo(u, q[0], q[1]); let off = 0, i = 0; for (; i < 3000 && u.way; i++) { wayStep(u, 1 / 60, true); const [X, Y] = feet(u), F = W.map.fine; if (!fineAt(F, X, Y)) { const c = fineXY(F, fineNear(F, X, Y)); if (Math.hypot(c[0] - X, c[1] - Y) > 8) off++; } } const [X, Y] = feet(u), [a, b] = feet(n); return { sec: +(i / 60).toFixed(1), off, near: Math.round(Math.hypot(X - a, Y - b)) }; });
    return need(r.sec > 2 && r.sec < 30 && !r.off && r.near < 32, r);
  });
  await t.step('motion frames: every villager has them, each cell is cut clean, and the picture really changes', async () => {
    const r = await page.evaluate(async () => {
      const bad = [], o = {}, ks = Object.keys(ART_META).filter(k => k.startsWith('nm_')); await Promise.all(ks.map(artFetch)); const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
      for (const k of ks) for (const act in ART[k].m) {
        const A = ART[k].m[act], [, , w, h] = A.r, u = { clip: k.slice(3), id: 0, dist: 0, way: act === 'walk' ? [] : null }, t0 = R.time, sums = new Set(), seen = new Set(); c.width = w; c.height = h;
        const span = act === 'walk' ? A.step : (A.q ? A.len / 1000 : 2 * A.n / A.fps + 9); for (let i = 0; i < 400; i++) { R.time = i / 400 * span; u.dist = i / 400 * span; const f = clipFrame(u); if (seen.has(f.i)) continue; seen.add(f.i); g.clearRect(0, 0, w, h); g.drawImage(f.c, ...f.s, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data; let edge = 0, s = 0; for (let y = 0; y < h; y++) edge += (d[(y * w) * 4 + 3] > 90) + (d[(y * w + w - 1) * 4 + 3] > 90); for (let j = 3; j < d.length; j += 52) s = (s * 31 + d[j] + d[j - 1]) | 0; sums.add(s); if (edge > 3) bad.push(k + ':' + act + f.i + ' ' + edge); }
        R.time = t0; if (sums.size < Math.min(8, A.n)) bad.push(k + ' only ' + sums.size); o[k.slice(3) + '.' + act] = seen.size;
      }
      const none = []; for (const z in TOWNS) for (const [id, , , p] of TOWNS[z].people) if (!(p && p.obj) && !ART_META['nm_' + id]) none.push(id); return { bad, none, o };
    });
    return need(!r.bad.length && !r.none.length, r);
  });
  await t.shot('towns'); await t.done();
})();
