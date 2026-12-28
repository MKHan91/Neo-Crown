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
  await t.step('people keep one size and one walking speed, from the back of a town to its front', async () => {
    const r = await page.evaluate(() => {
      const o = {}, f0 = softUnit; dbgParty(30, ['inf']);
      for (const z in TOWNS) {
        go(z); const u = W.ctrl, F = W.map.fine, L = []; for (let i = 0; i < F.b.length; i++) if (F.b[i]) L.push(fineXY(F, i));
        o[z] = [L[0], L[L.length - 1]].map(([X, Y]) => { let k = 0; townPut(u, (X - 8) / 16, (Y - 14) / 16); camSnap(); softUnit = (c, v) => { if (v === u) k = c.getTransform().d / R.S; f0(c, v); }; render(); u.way = [[X + 900, Y]]; wayStep(u, .1); u.way = null; return [k, feet(u)[0] - X].map(v => +v.toFixed(2)).join(); });
      }
      softUnit = f0; return o;
    });
    const L = Object.values(r).flat(); return need(L.length === 10 && L.every(v => v === L[0]) && parseFloat(L[0]) > 0, r);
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
  await t.step('pictures remade on the server were fitted to the hero again (tools/npc_sd.py, tools/town_fit.py)', async () => {
    const fs = require('fs'), R = __dirname + '/../', read = f => fs.readFileSync(R + f, 'utf8'), M = JSON.parse(read('art/meta.json')), who = [...read('tools/npc_sd.py').split('HOLD =')[0].matchAll(/'(\w+)': \(/g)].map(m => m[1]);
    const bad = who.flatMap(w => ['n_' + w, 'nm_' + w]).filter(k => !M[k].sd).concat(fs.readdirSync(R + 'tools/towns').map(f => f.slice(0, -5)).filter(z => JSON.parse(read('tools/towns/' + z + '.json')).fit && !M['t_' + z].fit)); return need(who.length && !bad.length, { people: who.length, bad });
  });
  await t.step('town map: every row makes the hero run there and opens the right window; choosing it again on the way stands there at once', async () => {
    const r = await page.evaluate(() => {
      const f0 = fadeTo, bad = [], o = { n: 0, sec: 0, slow: 0 }; fadeTo = fn => fn(); dbgParty(40, ['inf', 'priest'], { q: { i: 2, n: 0 }, asks: {} }); Object.assign(G.s.flags, { s1: 1, s2: 1, s3: 1, s4: 1 });
      const open = q => { const top = document.querySelector('.modal'); return q.p ? W.map.id === q.p.to || !!top : !!top && (q.n.isObj || top.textContent.includes(NPCS[q.id].name)); }, press = i => { openMap(); document.querySelectorAll('.tm-row')[i].click(); };
      for (const z in TOWNS) for (const twice of [0, 1]) {
        go(z); for (let i = 0, N = townPlaces().length; i < N; i++) {
          while (UI.stack.length) closeModal(); if (W.map.id !== z) go(z); const q = townPlaces()[i], spot = q.n ? talkSpot(q.n) : [q.p.X, q.p.Y]; o.n++;
          press(i); let s = 0; const step = () => { townCtl(W.ctrl, 1 / 30); if (W.ctrl.way) { wayStep(W.ctrl, 1 / 30, true); onArrive(W.ctrl); } s += 1 / 30; }; step(); if (twice && W.ctrl.way) { press(i); const [X, Y] = feet(W.ctrl); if (q.n && Math.hypot(X - spot[0], Y - spot[1]) > 9) bad.push(z + ' ' + q.id + ' not there'); }
          while (!open(q) && s < 12) step(); if (!open(q)) bad.push(z + ' ' + q.id + (twice ? ' twice' : ' once') + ' no window'); if (twice) o.slow = Math.max(o.slow, s); else o.sec = Math.max(o.sec, s);
        }
      }
      while (UI.stack.length) closeModal(); fadeTo = f0; return { bad, ...o };
    });
    return need(!r.bad.length && r.n >= 70 && r.sec < 5 && r.slow < .3, r);
  });
  await t.step('the town screen keeps the same buttons as the field', async () => {
    const see = z => page.evaluate(z => { go(z); hudRebuild(); return ['#tick', '#btn-auto', '#btn-hp', '#btn-mp', '.pmw small', '#mini', '#btn-menu'].map(k => !!document.querySelector(k).offsetWidth).join() + ' ' + document.querySelector('#hud').className; }, z); await page.evaluate(() => { dbgParty(20, ['inf', 'priest']); }); const a = await see('town'), b = await see('meadow');
    return need(a === b && !/false/.test(a), [a, b]);
  });
  await t.step('town map: opens from the small map, lists every place, and a row takes the hero there', async () => {
    await page.evaluate(() => { dbgParty(40, ['inf', 'priest'], { q: { i: 2, n: 0 } }); go('haemaru'); hudRebuild(); }); await page.click('#mini'); await sleep(200);
    const r = await page.evaluate(() => { const L = townPlaces(), o = { pins: document.querySelectorAll('.tm-pin').length, rows: document.querySelectorAll('.tm-row').length, n: L.length, me: !!document.querySelector('.tm-pic .me-pin'), out: [...document.querySelectorAll('.tm-pin')].filter(e => { const a = e.getBoundingClientRect(), b = e.parentNode.getBoundingClientRect(); return a.left + 11 < b.left || a.right - 11 > b.right || a.top + 11 < b.top || a.bottom - 11 > b.bottom + 1; }).length }; document.querySelectorAll('.tm-row')[2].click(); o.closed = !UI.stack.length; o.go = W.intent && W.intent.q === L[2].id; return o; });
    return need(r.pins === r.n && r.rows === r.n && r.me && !r.out && r.closed && r.go, r);
  });
  await t.step('wheel and two fingers widen the view, never past the edge of the picture; fields and battles keep their size', async () => {
    const r = await page.evaluate(() => {
      const o = {}, cv = R.cv, ev = (type, id, x, y) => cv.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'touch' })); dbgParty(20, ['inf']); go('town'); W.intent = null; const z0 = townZ();
      for (let i = 0; i < 40; i++) cv.dispatchEvent(new WheelEvent('wheel', { deltaY: 400, cancelable: true })); camSnap(); o.all = [cv.width / R.S / 16 / W.map.w, cv.height / R.S / 16 / W.map.h].map(v => +v.toFixed(3)); for (let i = 0; i < 40; i++) cv.dispatchEvent(new WheelEvent('wheel', { deltaY: -400, cancelable: true })); o.near = townZ(); G.s.opt.tz = z0;
      ev('pointerdown', 1, 100, 300); ev('pointerdown', 2, 200, 300); ev('pointermove', 2, 230, 300); o.pinch = +(townZ() / z0).toFixed(2); ev('pointerup', 2, 230, 300); ev('pointerup', 1, 100, 300); o.idle = !W.intent && !IN.down && !IN.two; go('meadow'); hudRebuild(); camSnap(); o.field = R.S === R.S0; return o;
    });
    return need(Math.max(...r.all) <= 1.002 && Math.max(...r.all) > .97 && r.near === 1.5 && Math.abs(r.pinch - 1.3) < .03 && r.idle && r.field, r);
  });
  await t.step('arrow keys: with open ground ahead the hero never gets stuck, and seldom crawls', async () => {
    const r = await page.evaluate(() => {
      dbgParty(30, ['inf'], { q: { i: 2, n: 0 } }); const o = {}, rnd = mulberry32(7), oa = onArrive; onArrive = () => { };
      for (const z in TOWNS) {
        go(z); const u = W.ctrl, m = W.map, F = m.fine, open = []; for (let i = 0; i < F.b.length; i++) if (F.b[i]) open.push(i); let n = 0, stuck = 0, slow = 0;
        for (let k = 0; k < 200; k++) {
          const [X, Y] = fineXY(F, open[Math.floor(rnd() * open.length)]), a = Math.floor(rnd() * 8), dx = [1, 1, 0, -1, -1, -1, 0, 1][a], dy = [0, 1, 1, 1, 0, -1, -1, -1][a], s = TOWN_K, L = Math.hypot(dx, dy * .82), base = Math.atan2(dy * .82, dx);
          if (![0, .3, -.3, .6, -.6, .95, -.95].some(w => { const q = [X + Math.cos(base + w) * 14 * s, Y + Math.sin(base + w) * 14 * s]; return fineAt(F, q[0], q[1]) && fineClear(F, [X, Y], q); })) continue;
          townPut(u, (X - 8) / 16, (Y - 14) / 16); u.keyGo = 0; IN.npcLock = true; const p0 = feet(u); for (let i = 0; i < 30; i++) townKeys(u, dx, dy, 1 / 60); const p1 = feet(u), d = ((p1[0] - p0[0]) * dx + (p1[1] - p0[1]) * dy * .82) / L, full = TOWN_V * s * .5; n++; if (d < full * .1) stuck++; else if (d < full * .5) slow++;
        }
        o[z] = [stuck / n, slow / n, n];
      }
      onArrive = oa; IN.npcLock = false; return o;
    });
    return need(Object.values(r).every(q => q[0] < .02 && q[1] < .28 && q[2] > 120), r);
  });
  await t.shot('towns'); await t.done();
})();
