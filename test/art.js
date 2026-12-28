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
      for (const cls of Object.keys(CLASSES)) for (const sex of ['f', 'm']) see(cls + sex, softCmd(cls, 1, '', sex)); see('girlm', softCmd('priest', 1, 'girl', 'm'));
      for (const id in G.spr.mon) see(id, G.spr.mon[id]);
      for (const id in SNPC) see('npc ' + id, softNpc(id));
      return { frames, bad, same };
    });
    if (r.bad.length || r.same.length || r.frames < 1000) throw new Error(JSON.stringify(r).slice(0, 400)); return { frames: r.frames };
  });
  await t.step('every class and tier has a picture on screen; motion frames come as a full set of four', async () => {
    const r = await t.page.evaluate(async () => {
      const bad = []; let moves = 0, other = 0; await Promise.all(Object.keys(ART_META).map(artFetch));      // other: 반대 성별 그림. 하나라도 넣었으면 모두 있어야 한다
      for (const [cls, who, sex] of CLASS_ORDER.map(k => [k, 'hero']).concat([['priest', 'girl']], CLASS_ORDER.map(k => [k, '', 'f']), [['priest', 'girl', 'm']])) for (let tier = 1; tier <= NT; tier++) {
        const k = artName(cls, tier, who, sex), a = ART[k]; if (!a || !a.ok) { if (!sex) bad.push(k + ' missing'); else if (a || ART_META[k]) bad.push(k + ' broken'); continue; } if (sex) other++;
        if (a.f.up) moves++; for (const f of ['idle'].concat(a.f.up ? ['w1', 'w2', 'up', 'hit'] : [])) { const q = a.f[f]; if (!q) bad.push(k + ' ' + f); else if (q[0] + q[2] > a.im.width || q[1] + q[3] > a.im.height || q[4] < 0 || q[4] > q[2]) bad.push(k + ' ' + f + ' out of the file'); }
        if (artOf(cls, tier, who, sex) !== a || !softCmd(cls, tier, who, sex).rig) bad.push(k + ' not used');
      }
      if (other && other < 7 * NT) bad.push('only ' + other + ' of the other gender'); return { files: Object.keys(ART_META).length, moves, other, bad };
    });
    if (r.bad.length) throw new Error(JSON.stringify(r).slice(0, 500)); return r;
  });
  await t.step('every skill has its own fitting motion', async () => {
    const r = await t.page.evaluate(async () => {
      await artFetch('inf10'); const a = ART.inf10, bad = [], used = {}, ks = m => Array.from({ length: ART_N[m] }, (_, i) => artPose(m, i, a).k);
      for (const c of CLASS_ORDER) for (const s of CLASSES[c].skills.filter(b => b.br !== 'p')) { const m = s.mv; if (!(m in ART_N)) bad.push(s.id); else { used[m] = 1; if (s.tgt === 'self' && ks(m).includes('hit')) bad.push(s.id + ' swings at nobody'); if (!/self|tile/.test(s.tgt) && c !== 'mage' && m !== 'raise' && !ks(m).includes('hit')) bad.push(s.id + ' never strikes'); } }
      dbgParty(100, ['inf', 'priest'], { flags: { s1: 1, s2: 1, s3: 1, s4: 1 } }); await Promise.all(artParty(G.s).map(artFetch)); go('meadow', 8, 18); fight(); settle(20); const u = B.sel || W.ctrl; u.tick = 100; u.mp = u.maxMp; castSkill(u, CLASSES.inf.skills.find(s => s.id === 'guard'), null); u.act.t = u.act.hitAt; const g = unitFrame(u) === u.spr.get('guard', 6); return { bad, moves: Object.keys(used).length, guardOnScreen: g };
    });
    if (r.bad.length || !r.guardOnScreen || r.moves < 8) throw new Error(JSON.stringify(r)); return r;
  });
  await t.step('victory: one leap from the moment the battle is won, weapon up, and the pose is held', async () => {
    const r = await t.page.evaluate(async () => {
      const bad = [], c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), n = WIN_AT.length;
      for (const cls of CLASS_ORDER) for (const sex of ['m', 'f']) {
        const k = artName(cls, 5, '', sex); await artFetch(k); softCmd(cls, 5, '', sex); const P = WIN_AT.map((_, i) => artPose('win', i, ART[k])), y = P.map(p => -p.dy), top = y.indexOf(Math.max(...y)), last = P[n - 1];
        if (P[0].k !== 'idle' || y[0] || Math.abs(y[n - 1]) > .1 || y.some((v, i) => i && (i <= top ? v < y[i - 1] - 1e-6 : v > y[i - 1] + 1e-6)) || y[top] < 1.5) bad.push(k + ' does not leap once'); if (cls === 'inf' ? !(last.arm > 1.8) : /mage|priest/.test(cls) ? last.k !== 'up' : cls === 'cav' ? !P.some(p => p.k === 'w1' && p.rot < -.25) : P.some(p => p.k !== 'idle')) bad.push(k + ' pose');
      }
      for (const s of ['inf', 'inff']) for (let q = 1; q <= NT; q++) {      // 팔을 오리는 선이 그림과 맞는지: 몸·팔·손·칼이 제자리에 있고 팔 밖은 비어 있다. 보병을 새로 그려 걸리면 02f_art.js 의 SWING_ARM 을 다시 잰다
        await artFetch(s + q); const a = ART[s + q], [x, y, w, h, ax, ay, px] = a.f.idle; c.width = w; c.height = h; g.drawImage(a.im, x, y, w, h, 0, 0, w, h); const on = (u, v) => g.getImageData(Math.round(ax + (a.arm.x + u) * px), Math.round(ay - (a.arm.y + v) * px), 1, 1).data[3] > 128;
        if (![[2, 12], [3.8, 12.2], [4.5, 9.4]].every(p => on(...p)) || on(6.2, 12.3) || ![5.8, 6.5, 7.2, 8].every(u => [12.8, 13.4, 14, 14.6].some(v => on(u, v - u)))) bad.push(s + q + ' arm is elsewhere');
      }
      dbgParty(20, ['inf', 'mage']); await Promise.all(artParty(G.s).map(artFetch)); go('meadow', 8, 18); fight(); settle(20); foes().forEach(e => { freeOcc(e); e.gone = true; }); W.units = W.units.filter(u => !u.gone); let i = 0; while (B.phase !== 'end' && i++ < 400) worldUpdate(1 / 60);
      const u = W.ctrl, seen = []; while (B.on && i++ < 900) { const f = unitFrame(u); if (B.phase === 'end') seen.push(WIN_AT.findIndex((_, q) => u.spr.get('win', q) === f)); worldUpdate(1 / 60); } if (seen[0] !== 0 || seen[seen.length - 1] !== n - 1 || seen.some((v, q) => q && v < seen[q - 1])) bad.push('in battle ' + seen.join()); return { bad, frames: seen.length };
    });
    if (r.bad.length) throw new Error(JSON.stringify(r).slice(0, 500)); return r;
  });
  await t.step('until a picture arrives the drawn look stands in, then swaps by itself', async () => {
    const r = await t.page.evaluate(async () => {
      dbgParty(20, ['inf', 'priest']); const k = artName('inf', G.s.cmd[0].tier, G.s.cmd[0].who), a = ART[k]; delete ART[k]; for (const n in _cmdSprS) delete _cmdSprS[n]; applyCmdStats(W.ctrl); const before = W.ctrl.spr.h; await ART[k].wait; return { k, before, after: W.ctrl.spr.h, want: a.h };
    });
    if (r.after !== r.want || r.before === r.want) throw new Error(JSON.stringify(r)); return r;
  });
  await t.step('the look-picking window swaps too when its picture arrives', async () => {
    const r = await t.page.evaluate(async () => {
      dbgParty(20, ['inf', 'mage']); const c = G.s.cmd[1], k = artName('mage', c.tier, c.who, 'f'), pic = () => document.querySelector('[data-sex=f] canvas').toDataURL(); delete ART[k]; for (const n in _cmdSprS) delete _cmdSprS[n]; sexWin(c, null); const before = pic(); await ART[k].wait; const after = pic(); closeModal(); return { k, meta: !!ART_META[k], swapped: before !== after };
    });
    if (!r.meta || !r.swapped) throw new Error(JSON.stringify(r)); return r;
  });
  await t.step('villagers wander on open tiles only, and leave with the town', async () => {
    const r = await t.page.evaluate(() => {
      dbgParty(20, ['inf', 'priest']); go('town', 15, 13); const n = W.amb.length, seen = W.amb.map(() => new Set()); let wall = 0;
      for (let i = 0; i < 6000; i++) { ambUpdate(1 / 60); W.amb.forEach((u, k) => { seen[k].add(u.x + ',' + u.y); const [X, Y] = feet(u), F = W.map.fine; if (F ? !fineAt(F, X, Y) && Math.hypot(...fineXY(F, fineNear(F, X, Y)).map((v, i) => v - [X, Y][i])) > FINE * 2 : W.map.solid[u.y * W.map.w + u.x]) wall++; }); }
      const tiles = seen.map(s => s.size); go('meadow', 5, 18); return { n, wall, tiles, left: W.amb.length };
    });
    if (r.n !== 4 || r.wall || r.left || r.tiles.some(x => x < 8)) throw new Error(JSON.stringify(r)); return r;
  });
  await t.done();
})();
