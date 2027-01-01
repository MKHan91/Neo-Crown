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
  await t.step('victory: every kind moves in its own way, without a jump cut, and ends upright on its spot', async () => {
    const r = await t.page.evaluate(async () => {
      const bad = [], sig = {}, N = Math.round(WIN_T * 60), D = { x: 6, y: 2.6, rot: .3, bend: .35, arm: .6, sq: .12, turn: 1.1, flip: .6 };
      for (const kind in WIN) for (const sex of ['m', 'f']) for (let n = 1; n <= NT; n++) {
        const c = { cls: kind === 'girl' ? 'priest' : kind, who: kind === 'girl' ? 'girl' : '', sex, tier: n }, k = artName(c.cls, n, c.who, sex); await artFetch(k); const a = ART[k], P = Array.from({ length: N + 1 }, (_, i) => winPose({ c }, i / 60)), z = P[N], tip = WIN[kind].tip(a, c);
        if (P.some(p => !a.f[p.k] || Object.values(p).some(v => v !== v))) bad.push(k + ' picture'); for (const q in D) if (P.some((p, i) => i > 1 && Math.abs(p[q] - P[i - 1][q]) > D[q])) bad.push(k + ' jumps in ' + q);
        if (Math.cos(z.turn) < .99 || Math.cos(z.flip) < .99 || Math.abs(z.x) > 6 || (kind !== 'mage' && Math.abs(z.y) > .1) || WIN[kind].end > 1.3 || !tip.every(Number.isFinite)) bad.push(k + ' end'); if (n === 5) sig[kind] = P.filter((_, i) => i % 6 === 0).map(p => p.k + Math.round(p.y) + Math.round(p.turn * 2) + Math.round(p.flip * 2)).join(); if (Math.max(...P.map(p => p.y)) < 3 && Math.max(...P.map(p => Math.abs(p.x))) < 8) bad.push(k + ' hardly moves');
      }
      if (new Set(Object.values(sig)).size !== 7) bad.push('two kinds move alike'); return { bad, kinds: Object.keys(sig).length };
    });
    if (r.bad.length) throw new Error(JSON.stringify(r).slice(0, 500)); return r;
  });
  await t.step('victory: the pieces cut from a picture fit back together', async () => {
    const r = await t.page.evaluate(async () => {
      const bad = [], c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); let worst = 0;
      for (const s of ['inf', 'inff']) for (let q = 1; q <= NT; q++) {      // 팔을 오리는 선이 그림과 맞는지: 몸·팔·손·칼이 제자리에 있고 팔 밖은 비어 있다. 보병을 새로 그려 걸리면 05d_win.js 의 SWING_ARM 을 다시 잰다
        await artFetch(s + q); const a = ART[s + q], [x, y, w, h, ax, ay, px] = a.f.idle; if (!a.arm) { if (q !== NT || winPose({ c: { cls: 'inf', sex: s === 'inff' ? 'f' : 'm', tier: q } }, WIN_T).k !== 'up') bad.push(s + q + ' does not raise the sword'); continue; }      // 12단은 칼을 치켜든 그림을 쓴다
        c.width = w; c.height = h; g.drawImage(a.im, x, y, w, h, 0, 0, w, h); const on = (u, v) => g.getImageData(Math.round(ax + (a.arm.x + u) * px), Math.round(ay - (a.arm.y + v) * px), 1, 1).data[3] > 128;
        if (![[1.7, 12], [3.8, 12.2], [4.5, 9.4]].every(p => on(...p)) || on(6.2, 12.3) || ![5.8, 6.5, 7.2, 8].every(u => [12.8, 13.4, 14, 14.6].some(v => on(u, v - u)))) bad.push(s + q + ' arm is elsewhere');
      }
      c.width = 240; c.height = 220; const shot = draw => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 240, 220); g.setTransform(4, 0, 0, 4, 120, 180); draw(); return g.getImageData(0, 0, 240, 220).data; };
      for (const [cls, k] of [['inf', 'idle'], ['pike', 'hit'], ['arc', 'up'], ['arc', 'hit']]) for (const sex of ['m', 'f']) for (let n = 1; n <= NT; n++) {      // 거의 굽히지 않은 자세는 오리지 않은 그림과 같아야 한다
        await artFetch(artName(cls, n, '', sex)); const sp = cmdSprite(cls, n, '', sex), f = sp.raw(k), P = Object.assign(winPose({ c: { cls, sex, tier: n } }, -1), { k }, cls === 'inf' ? { arm: 1e-6 } : { bend: 1e-6 });
        const a = shot(() => g.drawImage(f.c, -f.ax, -f.ay, f.w, f.h)).slice(), b = shot(() => winBody(g, sp, P)); let d = 0, all = 0; for (let i = 3; i < a.length; i += 4) { all += a[i]; d += Math.abs(a[i] - b[i]); } worst = Math.max(worst, d / all); if (d / all > .025) bad.push(cls + sex + n + ' ' + k);
      }
      return { bad, worst: +worst.toFixed(3) };
    });
    if (r.bad.length) throw new Error(JSON.stringify(r).slice(0, 500)); return r;
  });
  await t.step('victory: in a real battle it plays through, statuses are gone, and nothing is left behind', async () => {
    const r = await t.page.evaluate(async () => {
      const bad = [], ok = (n, v) => { if (!v) bad.push(n); }; dbgParty(40, ['inf', 'cav', 'arc', 'mage']); await Promise.all(artParty(G.s).map(artFetch)); go('meadow', 8, 18); fight(); settle(20); isoCam(true); const z0 = R.Z, A = allies(); A[1].buffs = { stun: 2, freeze: 2 }; B.fallen = []; const d = A[3]; d.hp = 0; kill(d); foes().forEach(e => { freeOcc(e); e.gone = true; }); W.units = W.units.filter(u => !u.gone); let i = 0;
      while (B.phase !== 'end' && i++ < 400) worldUpdate(1 / 60); ok('win', B.win && allies().length === 3 && allies().every(u => winOn(u) && !Object.keys(u.buffs).length) && winAt(allies()[0]) === 0 && Math.abs(winAt(allies()[2]) + 2 * WIN_GAP) < 1e-6);
      const seen = new Set(); let n = 0, out = 0, z = 0; while (B.on && n++ < 400) { render(); z = R.Z; if (n > 60) for (const u of allies()) { const [X, Y] = isoUnitAt(u), x = (X - R.ox) * R.S, y = (Y - R.oy) * R.S; if (x < 9 * R.S || x > R.cv.width - 9 * R.S || y < 34 * R.S || y > R.cv.height) out++; } worldUpdate(1 / 60); W.fx.forEach(f => seen.add(f.type)); } ok('everyone on screen ' + out, !out && z > z0); ok('time ' + n, Math.abs(n / 60 - WIN_T) < .06); ok('effects ' + [...seen], ['vsun', 'vshock'].every(q => seen.has(q))); ok('left ' + W.fx.map(f => f.type), !W.fx.some(f => /^v/.test(f.type)) && FEEL.night < .5); render(); ok('field', !winOn(W.ctrl) && W.units.every(u => u.kind !== 'cmd' || u === W.ctrl)); return { bad, frames: n, zoom: [z0.toFixed(2), z.toFixed(2)] };
    });
    if (r.bad.length) throw new Error(JSON.stringify(r).slice(0, 500)); return r;
  });
  await t.step('victory: the boss of a scenario falls, the party poses, then the result window opens over the pose', async () => {
    const r = await t.page.evaluate(async () => {
      const bad = [], ok = (n, v) => { if (!v) bad.push(n); }; dbgParty(40, ['inf', 'priest', 'pike']); const s = G.s; scnBegin('s1'); await Promise.all(artParty(s).map(artFetch)); settle(20); W.auto = false; const d = allies()[1], lead = allies()[0]; d.hp = 0; kill(d); lead.hp = 3; s.cmd.forEach(c => { c.exp = 0; }); W.scn.boss.hp = 0; kill(W.scn.boss); const lv = s.cmd[0].lv; let n = 0, posed = 0; while (!UI.stack.length && n++ < 600) { s.cmd.forEach(c => { if (c.lv === lv) c.exp = expNeed(c.lv) - 1; }); worldUpdate(1 / 60); if (allies().every(winOn)) posed++; }
      ok('posed ' + posed, posed / 60 > WIN_T - .06 && posed / 60 < WIN_T + .4);      // 마지막 한 방의 느린 화면이 앞에 겹치면 조금 길다
       ok('window', UI.stack.length && UI.stack[0].o.title === '승리!' && G.paused && B.on && winOn(lead) && s.flags.s1); render(); ok('level fills', s.cmd.every(c => c.lv > lv && c.hp === calcStats(c).maxHp && c.mp === calcStats(c).maxMp)); document.getElementById('btn-scn-ok').click(); return { bad, posed };
    });
    await t.sleep(1200); const after = await t.page.evaluate(() => [W.map.id, B.on, !!W.scn, G.paused, W.ctrl.hp === W.ctrl.maxHp].join()); if (r.bad.length || after !== 'town,false,false,0,true') throw new Error(JSON.stringify([r, after])); return r;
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
