// 영상 장면: 컷이 저절로 흘러가고, 말마다 읽을 시간이 있고, 그림만 있거나 영상을 못 틀어도 이어지는지. 마지막 싸움의 고비(mid_s5)와 그 뒤로 얻는 능력 「한 번 더」도 본다
const { open } = require('./lib'), fs = require('fs'), path = require('path');
(async () => {
  const T = await open({ story: true }), { page, shot, step, sleep } = T;
  const ready = () => page.evaluate(() => { while (UI.stack.length) closeModal(); if (STY.on) storyHide(); G.paused = 0; dbgParty(60, ['inf', 'priest', 'pike', 'arc']); ['hero', 'girl', 'kai', 'fin'].forEach((w, i) => { G.s.cmd[i].who = w; if (i) { G.s.cmd[i].name = CAST[w].name; G.s.cmd[i].sex = i > 1 ? 'm' : 'f'; } }); for (const w of ['noa', 'leon', 'siel']) storyJoin(w, true); for (const x of STORY) G.s.story[x.id] = 1; G.s.opt.auto = 0; });
  const real = await page.evaluate(() => Object.keys(FILM_ART).length);
  await page.evaluate(() => {      // 그림 없는 빌드에서도 흐름을 본다: 컷마다 정지 그림이 있는 척만 한다
    for (const S of STORY) for (const l of S.lines) if (/^~\w/.test(l)) { const m = l.match(/^~(\w+)(?:\{\w+\?(\w*):(\w*)\})?[!*]*$/); if (!m) throw new Error('컷 이름 ' + l); if (!FILM_ART[m[1]]) FILM_ART[m[1]] = [0, 50]; }
  });
  await step('only the prologue, the meetings, the wedding and the last scene are films; every line has time to be read, the wedding stays long', async () => {
    await ready(); const r = await page.evaluate(() => {
      const o = {}, bad = [], cuts = new Set(); let all = 0; for (const S of STORY) { let film = false, sec = 0, n = 0, cut = 0; const stay = () => { if (cut) sec += Math.max(cut, S.slow ? 4.9 : 3.1); cut = 0; }; for (const l of S.lines.concat('@')) { if (/^[~@]/.test(l)) stay(); if (l[0] === '~') { film = l.length > 1; if (film) { n++; cut = .01; cuts.add(l.replace(/[!*]+$/, '')); } } else if (l[0] === '@') film = false; else if (film && l.includes('|') && l[0] !== '#') { const t = storyText(l.slice(l.indexOf('|') + 1)), d = filmTime(t) * (S.slow || 1); cut += d; if (t.length / d > 11 || t.length > 95) bad.push(S.id + ' ' + t.length + '자 ' + t.slice(0, 20)); } else if (film && l[0] === '+') cut += +l.slice(1); } if (n) o[S.id] = [n, Math.round(sec)]; all += sec; }
      return { wed: o.wed, scenes: Object.keys(o).join(), uses: Object.values(o).reduce((a, x) => a + x[0], 0), cuts: cuts.size, min: Math.round(all / 60), bad };
    });
    if (r.bad.length || r.wed[0] < 28 || r.wed[1] < 150 || r.cuts < 150 || r.scenes !== 'pro,arrive,blank,kai,march,fin,noa,leon,siel,night100,wed,evening') throw new Error(JSON.stringify(r)); return r;
  });
  await step('it runs by itself, a tap goes to the next words, skip ends it', async () => {
    await ready(); await page.evaluate(() => { delete G.s.story.wed; storyPlay(STORY.find(x => x.id === 'wed')); }); await sleep(500); const t0 = await page.evaluate(() => $('st-title').textContent); await page.touchscreen.tap(195, 300); await sleep(700);
    const a = await page.evaluate(() => ({ film: STY.film, box: getComputedStyle($('st-box')).visibility, sub: $('film-sub').textContent, bgm: AU.cur || AU.want, i: STY.i, cut: FILM.cur.k })); await shot('film-1');
    await page.evaluate(() => { STY.wait = 0; FILM.t = 9; }); await sleep(150); const b = await page.evaluate(() => STY.i); await page.touchscreen.tap(195, 300); await sleep(150); const c = await page.evaluate(() => STY.i); await page.keyboard.press('Enter'); await sleep(150); const d = await page.evaluate(() => STY.i);
    await sleep(700); await shot('film-2'); await page.click('#st-skip'); await sleep(150); const e = await page.evaluate(() => ({ on: STY.on && STY.sc.id, hid: $('film').hidden, seen: G.s.story.wed, paused: G.paused, cls: $('story').className }));
    if (!/에필로그.*큰 나무 아래에서/.test(t0) || !a.film || a.box !== 'hidden' || !a.sub || a.bgm !== 'wed' || !(a.i < b && b < c && c < d) || e.on || !e.hid || !e.seen || e.paused || /film|titled/.test(e.cls)) throw new Error(JSON.stringify([t0, a, b, c, d, e])); return [a, b, c, d];
  });
  await step('tapping through quickly fetches no clips; staying on a line fetches this one first, then the next, and hidden pictures wait', async () => {
    await ready(); const r = await page.evaluate(async () => {
      const K = Object.keys(FILM_ART).filter(k => FILM_ART[k][0]).slice(0, 10); if (K.length < 10) return 'no clips in this build'; storyPlay({ id: 'x', title: 'x', lines: K.flatMap(k => ['~' + k, '|' + k]) }, null, true); cancelAnimationFrame(STY.raf); titleOff();
      let now = performance.now(); const tick = n => { for (; n > 0; n--) { now += 50; STY.last = now - 50; storyTick(now); cancelAnimationFrame(STY.raf); } }, got = () => FILM.L.filter(e => e.v.getAttribute('src')).map(e => e.k).join();
      for (let i = 0; i < 6; i++) { storyNext(); tick(2); } const o = { fast: got() }, art = Object.keys(ART_META).find(k => !ART[k]); artFetch(art); await new Promise(k => setTimeout(k, 300)); o.hold = !ART[art].im.getAttribute('src'); tick(8); o.first = got() === K[6] && FILM.cur.k === K[6]; for (let i = 0; i < 40 && FILM.cur.v.readyState < 4; i++) await new Promise(k => setTimeout(k, 100)); tick(1); o.next = got().split(',').sort().join() === [K[6], K[7]].sort().join(); o.live = FILM.cur.el.classList.contains('live'); storyEnd(); o.after = !!ART[art].im.getAttribute('src'); return o;
    });
    if (typeof r === 'object' && (r.fast || !r.first || !r.next || !r.live || !r.hold || !r.after)) throw new Error(JSON.stringify(r)); return r;
  });
  await step('pictures and films also play out of a sheet and a joined film (the claude.ai page), and one that broke off is fetched again', async () => {
    await ready(); const k = await page.evaluate(() => Object.keys(FILM_ART).find(k => FILM_ART[k][0] > 4)); if (!k) return 'no clips in this build'; const n = {}, body = x => fs.readFileSync(path.join(process.env.BUILD_DIR || path.join(__dirname, '..', 'build'), 'film', k + '.' + x));
    if (!fs.existsSync(path.join(process.env.BUILD_DIR || path.join(__dirname, '..', 'build'), 'film', k + '.mp4'))) return 'bundled build'; for (const x of ['webp', 'mp4']) await page.route('**/pack/z0.' + x, r => (n[x] = (n[x] | 0) + 1) < 2 ? r.abort() : r.fulfill({ body: body(x), contentType: x === 'mp4' ? 'video/mp4' : 'image/webp' }));
    const r = await page.evaluate(async k => {
      const W = 'film/' + k + '.webp', V = 'film/' + k + '.mp4', wait = async f => { for (let i = 0; i < 200 && !f(); i++) { STY.wait = 9; FILM.t = 0; await new Promise(q => setTimeout(q, 50)); } }; PACK[W] = ['z0.webp', 100, 50, 640, 360]; PACK[V] = ['z0.mp4', 2, 1.5]; filmDrop();
      storyPlay({ id: 'x', title: 'x', lines: ['~' + k + '!', '|하나.', '|둘.'] }, null, true); titleOff(); G.s.opt.auto = 0; await wait(() => FILM.cur && FILM.cur.im.naturalWidth && FILM.cur.el.classList.contains('live')); const e = FILM.cur, v = e.v, o = { im: e.im.src.slice(0, 5) + e.im.naturalWidth, v: v.src.slice(0, 5), from: v.currentTime, live: e.el.classList.contains('live') };
      await wait(() => v.paused); o.to = v.currentTime; await new Promise(q => setTimeout(q, 300)); o.rest = v.paused && v.currentTime === o.to; storyEnd(); filmDrop(); delete PACK[W]; delete PACK[V]; return o;
    }, k); for (const x of ['webp', 'mp4']) await page.unroute('**/pack/z0.' + x);
    if (r.im !== 'blob:640' || r.v !== 'blob:' || !r.live || r.from < 2 || r.from > 3.6 || r.to < 3.3 || r.to > 3.6 || !r.rest || n.webp !== 2 || n.mp4 !== 2) throw new Error(JSON.stringify([r, n])); return r;
  });
  await step('with the story films switched off (or data saver on) only the pictures are fetched', async () => {
    await ready(); const r = await page.evaluate(async () => {
      const K = Object.keys(FILM_ART).filter(k => FILM_ART[k][0]).slice(20, 24), def = freshSave('가', 'inf').opt.film; G.s.opt.film = false; filmDrop(); storyPlay({ id: 'x', title: 'x', lines: K.flatMap(k => ['~' + k, '|' + k]) }, null, true); cancelAnimationFrame(STY.raf); titleOff();
      let now = performance.now(); for (let n = 0; n < 30; n++) { now += 50; STY.last = now - 50; storyTick(now); cancelAnimationFrame(STY.raf); } const o = { def, clips: FILM.L.filter(e => e.v.getAttribute('src') || e.v2.getAttribute('src')).length, still: FILM.cur.im.getAttribute('src') === 'film/' + K[0] + '.webp', busy: filmBusy() }; storyEnd(); G.s.opt.film = true; return o;
    });
    if (r.def !== true || r.clips || !r.still || r.busy) throw new Error(JSON.stringify(r)); return r;
  });
  await step('left alone, a film scene goes from its first words into the talk that follows', async () => {
    await ready(); const r = await page.evaluate(async () => {
      storyPlay({ id: 'x', title: '시험 · 흐름', lines: ['~s1door', '|하나.', 'hero.sad|둘.', '~p1win', '|셋.', '@temple', 'girl.calm|넷.', 'hero.calm|다섯.'] }, null, true); cancelAnimationFrame(STY.raf); titleOff(); const seen = []; let now = performance.now(), t = 0;
      while (t < 40 && STY.on && STY.i < 7) { now += 50; t += .05; STY.last = now - 50; storyTick(now); cancelAnimationFrame(STY.raf); if (seen[seen.length - 1] !== STY.txt) seen.push(STY.txt); }
      const stay = [STY.i, STY.film, $('st-box').hidden]; G.s.opt.auto = 1; for (let k = 0; k < 400 && STY.on; k++) { now += 50; STY.last = now - 50; storyTick(now); cancelAnimationFrame(STY.raf); } const end = STY.on; if (STY.on) storyHide(); G.paused = 0; G.s.opt.auto = 0; return { seen, stay, end, t: +t.toFixed(1) };
    });
    if (r.seen.join() !== '하나.,둘.,셋.,넷.' || r.stay.join() !== '6,false,false' || r.end) throw new Error(JSON.stringify(r)); return r;
  });
  await step('cuts follow a companion\'s gender, and fall back when the twin picture is missing', async () => {
    const r = await page.evaluate(() => { const l = STORY.flatMap(s => s.lines).find(l => /^~\w+\{kai\?/.test(l)); if (!l) return 'no such cut'; const raw = l.slice(1).replace(/[!*]+$/, ''), b = raw.replace(/\{.*$/, ''), kai = G.s.cmd.find(c => c.who === 'kai'), keep = FILM_ART[b + 'f'], o = {}; kai.sex = 'f'; o.name = storyText(raw); delete FILM_ART[o.name]; FILM_ART[b] = FILM_ART[b] || [0, 50]; o.back = filmKey(raw); FILM_ART[o.name] = [0, 50]; o.twin = filmKey(raw); if (keep) FILM_ART[o.name] = keep; else delete FILM_ART[o.name]; kai.sex = 'm'; return Object.assign(o, { base: b }); });
    if (r !== 'no such cut' && (r.back !== r.base || r.twin !== r.name || r.name === r.base)) throw new Error(JSON.stringify(r)); return r;
  });
  await step('a cut with several companions swaps only those whose gender differs from the picture', async () => {
    await ready(); const r = await page.evaluate(() => {
      const keep = [FILM_ART.s1door, FILM_ART.s1doorx], of = w => G.s.cmd.find(c => c.who === w), o = {}; filmDrop(); FILM_ART.s1door = [0, 30, { kai: ['m', [10, 10, 20, 40]], fin: ['m', [60, 10, 70, 40], [62, 40, 68, 60]] }]; FILM_ART.s1doorx = [0, 30];
      const at = (k, f) => { of('kai').sex = k; of('fin').sex = f; const n = filmKey('s1door'), e = filmLayer(n), m = decodeURIComponent(e.m); return [n, e.mx.hidden ? 'whole' : 'mixed', (m.match(/<rect /g) || []).length, (m.match(/x="(\d+)"/) || [])[1] || '', e.im.getAttribute('src'), e.mx.hidden ? '' : e.im2.getAttribute('src'), e.V.length].join(); };
      o.none = at('m', 'm'); o.all = at('f', 'f'); o.kai = at('f', 'm'); o.fin = at('m', 'f'); o.back = at('m', 'm'); o.layers = FILM.L.filter(e => e.k).length; delete FILM_ART.s1doorx; o.lost = at('f', 'm'); of('kai').sex = of('fin').sex = 'm'; [FILM_ART.s1door, FILM_ART.s1doorx] = keep; if (!keep[1]) delete FILM_ART.s1doorx; filmDrop(); return o;
    });
    const base = 's1door,whole,0,,film/s1door.webp,,1'; if (r.none !== base || r.back !== base || r.lost !== base || r.all !== 's1doorx,whole,0,,film/s1doorx.webp,,1' || r.kai !== 's1door,mixed,1,128,film/s1door.webp,film/s1doorx.webp,2' || r.fin !== 's1door,mixed,2,768,film/s1door.webp,film/s1doorx.webp,2' || r.layers !== 4) throw new Error(JSON.stringify(r)); return r;
  });
  await step('the picture stands still while a film plays: no zoom, no shake on a bang', async () => {
    await ready(); const r = await page.evaluate(async () => {
      G.s.opt.shake = 1; storyPlay({ id: 'x', title: 'x', lines: ['~p1win', '|하나.', '!boom', '~p2land', '|둘.'] }, null, true); titleOff(); const o = { moved: 0, flash: 0, n: 0 }, look = () => { const p = FILM.cur.el.querySelector('.pan'), a = p.getBoundingClientRect(), b = $('film').getBoundingClientRect(); return [a.left - b.left, a.top - b.top, a.width, a.height].map(v => v.toFixed(2)).join(); };
      const was = look(); for (let i = 0; i < 40; i++) { if (i === 12) storyNext(); STY.wait = 9; FILM.t = 0; o.n++; if (look() !== was) o.moved++; if (+getComputedStyle(FILM.cur.el.lastChild).opacity > .05) o.flash++; await new Promise(q => requestAnimationFrame(q)); } o.cut = FILM.cur.k; storyHide(); G.paused = 0; filmDrop(); return o;
    }); if (r.moved || !r.flash || r.cut !== 'p2land') throw new Error(JSON.stringify(r)); return r;
  });
  await step('on a tall screen a wide cut slides across so that everybody is seen once', async () => {
    await ready(); const r = await page.evaluate(() => {
      const keep = FILM_ART.s1door; filmDrop(); FILM_ART.s1door = [0, [0, 90, 3]]; storyPlay({ id: 'x', title: 'x', lines: ['~p1win', '|하나.', '~s1door', '|둘.', '~p1win', '|셋.'] }, null, true); titleOff(); const o = { plain: FILM.cur.el.className }; storyNext(); const el = FILM.cur.el, pan = el.querySelector('.pan'), a = pan.getAnimations()[0];
      const at = t => { a.currentTime = t; const p = pan.getBoundingClientRect(), f = el.getBoundingClientRect(); return [(p.width / f.width).toFixed(2), Math.round((f.left - p.left) / (p.width - f.width) * 100)].join(); }; a.pause(); o.cls = el.className; o.from = at(0); o.mid = at(1800); o.to = at(3300); o.tall = innerHeight > innerWidth; storyNext(); o.after = el.className; storyHide(); G.paused = 0; FILM_ART.s1door = keep; filmDrop(); return o;
    });
    if (/wide/.test(r.plain) || !/on go wide/.test(r.cls) || /\bon\b/.test(r.after) || !/wide/.test(r.after) || (r.tall && [r.from, r.mid, r.to].join('|') !== '1.78,0|1.78,45|1.78,90')) throw new Error(JSON.stringify(r)); return r;
  });
  /* 마지막 싸움의 고비 */
  const boss = seen => page.evaluate(seen => {      // s5 를 열고 고비 직전까지 만든다
    while (UI.stack.length) closeModal(); if (STY.on) storyHide(); G.paused = 0; B.on = false; dbgParty(108, ['inf', 'priest', 'pike', 'mage']); ['hero', 'girl', 'kai', 'noa'].forEach((w, i) => { G.s.cmd[i].who = w; }); for (const x of STORY) G.s.story[x.id] = 1; if (!seen) delete G.s.story.mid_s5; W.auto = false; scnBegin('s5'); settle(6); return { on: B.on, phase: B.phase, al: allies().length };
  }, seen);
  const mid = () => page.evaluate(() => ({ id: STY.on && STY.sc.id, phase: B.phase, paused: G.paused }));
  const rise = () => page.evaluate(() => { storyEnd(); const b = W.scn.boss, h = allies().find(a => a.ci === 0); return { phase: B.phase, al: allies().length, full: allies().every(a => a.hp === a.maxHp && a.mp === a.maxMp && a.tick > 0), boss: +(b.hp / b.maxHp).toFixed(2), dead: b.dead, awake: !!h.buffs.awake, ctrl: W.ctrl === h, bgm: AU.want, seen: G.s.story.mid_s5, paused: G.paused }; });
  const ok = (m, r) => m.id === 'mid_s5' && r.phase === 'player' && r.al === 4 && r.full && r.boss >= .5 && !r.dead && r.awake && r.ctrl && r.bgm === 'rise' && r.seen && !r.paused;
  await step('the last fight: at half the boss\'s health all fall, the scene plays, all rise', async () => {
    const a = await boss(), one = await page.evaluate(() => { const b = W.scn.boss; hit(allies()[0], b, { mult: 9999 }); return { hp: b.hp, dead: b.dead }; }); await page.evaluate(() => sim(.5)); const low = await page.evaluate(() => allies().map(x => x.hp).join()); await shot('mid-fall'); await page.evaluate(() => sim(3));
    const m = await mid(); await sleep(900); await shot('mid-film'); const r = await rise(); await page.evaluate(() => sim(.4)); await shot('mid-rise');
    const end = await page.evaluate(() => { const b = W.scn.boss; b.hp = b.maxHp * .3; settle(1); const again = STY.on || B.phase === 'mid'; b.hp = 1; hit(allies()[0], b, { mult: 9999 }); return { again, dead: b.dead, done: W.scn.done }; });
    if (!a.on || a.al !== 4 || one.dead || one.hp !== 1 || low !== '1,1,1,1' || !ok(m, r) || r.boss !== .5 || end.again || !end.dead || !end.done) throw new Error(JSON.stringify([a, one, low, m, r, end])); return [m, r, end];
  });
  await step('or when everybody is down: nobody loses, all rise', async () => {
    await boss(); await page.evaluate(() => { for (const u of allies().slice()) kill(u); sim(4); }); const m = await mid(), r = await rise(); if (!ok(m, r)) throw new Error(JSON.stringify([m, r])); return r;
  });
  await step('after that the hero has "once more": rises once a battle where he would fall, and the fight can be lost', async () => {
    await boss(true); const r = await page.evaluate(() => {
      const o = {}, h = allies().find(a => a.ci === 0); W.scn.boss.hp = W.scn.boss.maxHp * .4; settle(1); o.mid = STY.on || B.phase === 'mid'; h.hp = 0; kill(h); o.up = [h.dead, +(h.hp / h.maxHp).toFixed(2), !!h.buffs.awake]; const g = allies().find(a => a.ci === 1); g.hp = 0; kill(g); o.other = g.dead; h.hp = 0; kill(h); o.down = h.dead; for (const u of allies().slice()) kill(u); sim(3); o.end = [STY.on, B.win]; while (UI.stack.length) closeModal(); return o;
    });
    if (r.mid || r.up.join() !== 'false,0.35,true' || !r.other || !r.down || r.end.join() !== 'false,false') throw new Error(JSON.stringify(r)); return r;
  });
  await step('without having seen the scene the hero falls like anyone', async () => {
    const r = await page.evaluate(() => { while (UI.stack.length) closeModal(); if (STY.on) storyHide(); G.paused = 0; B.on = false; dbgParty(20, ['inf', 'priest', 'pike']); delete G.s.story.mid_s5; go('meadow'); fight(); settle(6); const h = allies().find(a => a.ci === 0); h.hp = 0; kill(h); const d = h.dead; if (B.on) bFlee(); return d; }); if (!r) throw new Error('rose'); return r;
  });
  if (real) {
    await step('every still and clip is there, small enough, and starts from its still', async () => {
      const r = await page.evaluate(async () => { const K = Object.keys(FILM_ART).filter(k => !(FILM_ART[k][0] === 0 && FILM_ART[k][1] === 50) || true), bad = [], big = []; let clip = 0, sum = 0; const get = async (k, x) => { const q = await fetch('film/' + k + x); if (!q.ok) { bad.push(k + x); return 0; } const n = (await q.blob()).size; sum += n; return n; }; await Promise.all(K.map(async k => { await get(k, '.webp'); if (FILM_ART[k][0]) { clip++; const n = await get(k, '.mp4'); if (n > 1.6e6 * (FILM_ART[k][3] ? 2 : 1)) big.push(k + ' ' + Math.round(n / 1e3) + 'KB'); } })); const q = await fetch('film/meta.json'), M = q.ok ? await q.json() : {}, old = Object.keys(M).filter(k => JSON.stringify(M[k]) !== JSON.stringify(FILM_ART[k])).length; return { stills: K.length, clip, mb: Math.round(sum / 1e6), big, bad, old }; });      // old: 영상을 넣은 뒤 build.sh 를 다시 하지 않아 게임이 옛 목록을 들고 있는 컷
      if (r.bad.length > (await page.evaluate(n => Object.keys(FILM_ART).length - n, real)) || r.big.length || r.old) throw new Error(JSON.stringify(r).slice(0, 600)); return r;
    });
    await step('a real clip plays, or its still stays when this browser cannot play it', async () => {
      await ready(); await page.evaluate(() => { storyPlay(STORY.find(x => x.id === 'pro'), null, true); titleOff(); }); await sleep(2600);
      const r = await page.evaluate(() => { const el = document.querySelector('.fl.on'), im = el.querySelector('img'), v = el.querySelector('video'); return { cut: FILM.cur.k, clip: FILM_ART[FILM.cur.k][0], im: im.naturalWidth, at: +v.currentTime.toFixed(1), live: el.classList.contains('live'), can: v.canPlayType('video/mp4; codecs="avc1.64001f"'), err: v.error && v.error.code }; }); await shot('film-real'); await page.evaluate(() => { storyHide(); G.paused = 0; });
      if (r.im < 600 || (r.can && r.clip && !r.live)) throw new Error(JSON.stringify(r)); return r;
    });
  }
  await step('a menu left open does not cover that scene, and the title screen comes up clean', async () => {
    await boss(); const r = await page.evaluate(() => { W.auto = true; openMenu('cmd'); const n = UI.stack.length, b = W.scn.boss; hit(allies()[0], b, { mult: 9999 }); for (let i = 0; i < 80 && !STY.on; i++) worldUpdate(.05); const o = [n, UI.stack.length, STY.on && STY.sc.id]; toTitle(); o.push(STY.on, $('story').hidden, $('title').hidden); return o; });
    if (r.join() !== '1,0,mid_s5,false,true,false') throw new Error(JSON.stringify(r)); return r;
  });
  await step('closing the page during that scene does not leave the party at 1 HP', async () => {
    await boss(); const r = await page.evaluate(() => { const b = W.scn.boss; hit(allies()[0], b, { mult: 9999 }); sim(4); const low = allies().map(a => a.hp).join(), s = migrate(JSON.parse(JSON.stringify(serialize()))); storyEnd(); return [low, s.cmd.every(c => c.hp === calcStats(c).maxHp && c.mp === calcStats(c).maxMp)]; });
    if (r.join('|') !== '1,1,1,1|true') throw new Error(JSON.stringify(r)); return r;
  });
  await step('"once more" keeps his turn when a burn is what brought him down', async () => {
    await boss(true); const r = await page.evaluate(() => { const u = allies().find(a => a.ci === 0); B.again = 0; u.hp = 5; u.buffs.burn = 3; u.dot.burn = 9999; turnStart(u); return [u.dead, u.done, u.hp > 5, u.tick > 0, !!u.buffs.burn]; });
    if (r.join() !== 'false,false,true,true,false') throw new Error(JSON.stringify(r)); return r;
  });
  await step('a clip the device has paused goes on by itself', async () => {
    const r = await page.evaluate(async () => { const k = Object.keys(FILM_ART).find(k => FILM_ART[k][0]); if (!k) return 'no clips in this build'; while (UI.stack.length) closeModal(); if (STY.on) storyHide(); G.paused = 0; storyPlay({ id: 'x', title: '시험 · 영상', lines: ['~' + k, '+30'] }, null, true); titleOff(); const v = FILM.cur.v, on = () => FILM.cur.el.classList.contains('live'); for (let i = 0; i < 40 && !on(); i++) await new Promise(ok => setTimeout(ok, 100)); if (!on()) { storyHide(); return 'this browser cannot play clips'; } v.pause(); const a = v.paused; await new Promise(ok => setTimeout(ok, 400)); const b = v.paused; storyHide(); G.paused = 0; return [a, b]; });
    if (Array.isArray(r) && r.join() !== 'true,false') throw new Error(JSON.stringify(r)); return r;
  });
  await step('words longer than the clip: it stays on its last picture, or goes on in the added part, and never jumps back to the start', async () => {
    const r = await page.evaluate(async () => {
      const K = Object.keys(FILM_ART).filter(k => FILM_ART[k][0] && !FILM_ART[k][2]), L = [K.find(k => !FILM_ART[k][3]), K.find(k => FILM_ART[k][3])].filter(Boolean), o = [], nap = t => new Promise(ok => setTimeout(ok, t)); if (!L.length) return 'no clips in this build'; while (UI.stack.length) closeModal();
      for (const k of L) {
        if (STY.on) storyHide(); G.paused = 0; storyPlay({ id: 'x', title: '시험 · 영상', lines: ['~' + k, '+30'] }, null, true); titleOff(); const e = FILM.cur, v = e.v, on = () => e.el.classList.contains('live'); for (let i = 0; i < 60 && !(on() && v.duration); i++) await nap(100); if (!on()) { storyHide(); return 'this browser cannot play clips'; }
        const from = e.loop, end = filmLen(v); v.currentTime = (v.at || 0) + end - .5; let min = 99, live = true, round = 0, was = 0; await nap(150); for (let i = 0; i < 45; i++) { const t = filmPos(v); min = Math.min(min, t); if (t < was - 1) round++; was = t; live = live && on(); await nap(60); } o.push({ k, from, end, min, live, round, at: was }); }
      storyHide(); G.paused = 0; return o;
    });
    if (Array.isArray(r)) for (const x of r) if (!x.live || (x.from ? x.min < x.from - .05 || x.round < 1 || x.end < x.from + 3 : x.round || x.at < x.end - .6)) throw new Error(JSON.stringify(r)); return r;
  });
  await step('a cut that must be seen to its end stays that long, also when the whole clip goes round', async () => {
    const r = await page.evaluate(async () => {
      const K = Object.keys(FILM_ART).filter(k => FILM_ART[k][0] && !FILM_ART[k][2]), L = [K.find(k => !FILM_ART[k][3]), K.find(k => FILM_ART[k][3] < 1), K.find(k => FILM_ART[k][3] > 1)].filter(Boolean), o = []; if (!L.length) return 'no clips in this build'; while (UI.stack.length) closeModal();
      for (const k of L) { if (STY.on) storyHide(); G.paused = 0; storyPlay({ id: 'x', title: '시험 · 영상', lines: ['~' + k + '!', '+30'] }, null, true); titleOff(); const v = FILM.cur.v; for (let i = 0; i < 60 && !v.duration; i++) await new Promise(ok => setTimeout(ok, 100)); if (!v.duration) { storyHide(); return 'this browser cannot play clips'; } const at = t => { FILM.t = t; return storyStay(); }; o.push([k, FILM.cur.loop, at(4), at(6)]); }
      storyHide(); G.paused = 0; return o;
    });
    if (Array.isArray(r)) for (const x of r) if (x[2] !== true || x[3] !== false) throw new Error(JSON.stringify(r)); return r;
  });
  await step('a cut that comes back in the same scene goes on from where it stopped; a new scene starts it afresh', async () => {
    const r = await page.evaluate(async () => {
      const K = Object.keys(FILM_ART).filter(k => FILM_ART[k][0] && !FILM_ART[k][2] && !FILM_ART[k][3]).slice(0, 2), nap = t => new Promise(ok => setTimeout(ok, t)), pos = () => +filmPos(FILM.cur.v).toFixed(2), live = () => FILM.cur.el.classList.contains('live'), play = async (a, b) => { if (STY.on) storyHide(); G.paused = 0; storyPlay({ id: 'x', title: '시험 · 영상', lines: ['~' + a, '+30', '~' + b, '+30', '~' + a, '+30', '~' + b + '!', '+30'] }, null, true); titleOff(); for (let i = 0; i < 60 && !live(); i++) await nap(100); return live(); }; if (K.length < 2) return 'no clips in this build'; while (UI.stack.length) closeModal();
      if (!await play(...K)) { storyHide(); return 'this browser cannot play clips'; } const o = {}; await nap(1500); const first = FILM.cur, left = pos(); storyNext(); for (let i = 0; i < 60 && !live(); i++) await nap(100); await nap(1300); o.rests = first.v.paused && filmPos(first.v) < left + 1.3; const kept = +filmPos(first.v).toFixed(2);
      storyNext(); o.same = FILM.cur === first && live(); await nap(300); o.on = !first.v.paused && pos() >= kept && pos() < kept + 1.2; first.v.currentTime = (first.v.at || 0) + filmLen(first.v) - .02; await nap(300); o.end = pos() > filmLen(first.v) - .6 && live(); storyNext(); await nap(250); o.once = pos() < 1; await play(...K); await nap(200); o.fresh = pos() < 1.5; storyHide(); G.paused = 0; return Object.assign(o, { left, kept });
    });
    if (typeof r === 'object') for (const k of ['rests', 'same', 'on', 'end', 'once', 'fresh']) if (r[k] !== true) throw new Error(k + ' ' + JSON.stringify(r)); return r;
  });
  await T.done();
})();
