// 이야기: 대본의 모든 줄(글·이름·받침·표정·배경·영상 컷·몸짓)을 확인하고, 새 게임의 첫 장면, 장면이 나오는 차례, 합류, 예전 저장, 다시 보기를 본다. SHOTS=1 이면 장면마다 찍는다
const { open } = require('./lib');
(async () => {
  const T = await open({ story: true }), { page, shot, step, sleep } = T;
  await step('the reading copy of the script (docs/story/script.md) says the same words', async () => String(require('child_process').execFileSync(process.execPath, [require('path').join(__dirname, '..', 'tools', 'script.js'), '--check'])).trim());
  await step('new game: the prologue plays by itself, a tap goes on, the girl joins at the end', async () => {
    await page.click('#btn-new'); await sleep(200); await shot('st-create'); await page.fill('#cmd-name', '명규'); await page.click('.card:nth-child(1)'); await page.click('#btn-start'); await sleep(400);
    const a = await page.evaluate(() => ({ on: STY.on, id: STY.sc && STY.sc.id, paused: G.paused, shown: !$('story').hidden, title: $('st-title').textContent })); await shot('st-title');
    if (!a.on || a.id !== 'pro' || !a.shown || a.paused !== 1 || !/프롤로그.*밤 열 시/.test(a.title)) throw new Error(JSON.stringify(a));
    await page.touchscreen.tap(195, 660); await sleep(120); const i0 = await page.evaluate(() => [STY.i, STY.tt]); await page.touchscreen.tap(195, 660); await sleep(60); await page.touchscreen.tap(195, 660); await sleep(120); const i1 = await page.evaluate(() => STY.i);
    if (i0[1] > 0 || i1 <= i0[0]) throw new Error('tap ' + JSON.stringify([i0, i1])); await sleep(500); await shot('st-pro');
    const ids = []; for (let n = 0; n < 300; n++) { const id = await page.evaluate(() => { if (!STY.on) return ''; for (let k = 0; k < 30 && STY.on; k++) storyNext(); return STY.on ? STY.sc.id : 'end'; }); if (!id || id === 'end') break; if (ids[ids.length - 1] !== id) ids.push(id); }
    await sleep(200); return page.evaluate(() => { const r = { cmd: G.s.cmd.map(c => c.name + '/' + c.cls + '/' + c.who + '/' + (c.sex || '-')), paused: G.paused, seen: Object.keys(G.s.story), modal: UI.stack.length, gone: $('story').hidden }; if (r.cmd.join() !== '명규/inf/hero/-,레이나/priest/girl/f' || r.paused || r.modal || !r.gone || r.seen.join() !== 'pro,arrive,blank') throw new Error(JSON.stringify(r)); return r; });
  });
  await step('meadow: the scene first, then the how-to', async () => {
    await page.evaluate(() => travel('meadow')); await page.waitForFunction(() => W.map.id === 'meadow' && STY.on, null, { timeout: 20000 }); await sleep(400);
    const a = await page.evaluate(() => ({ id: STY.on && STY.sc.id, modal: UI.stack.length })); await shot('st-first');
    await page.click('#st-skip'); await sleep(200);
    const b = await page.evaluate(() => ({ on: STY.on, modal: UI.stack.length && UI.stack[0].o.title })); if (a.id !== 'first' || a.modal || b.on || b.modal !== '전투 안내') throw new Error(JSON.stringify([a, b]));
    await page.evaluate(() => closeModal()); return [a, b];
  });
  /* 그림이 든 빌드에서는 표정·배경·영상 컷이 빠짐없이 있는지도 본다 */
  for (const [sex, w, h] of [['f', 390, 760], ['m', 844, 390]]) await step('every line of every scene, companions ' + sex + ', ' + w + '×' + h, async () => {
    await page.setViewportSize({ width: w, height: h }); const ids = await page.evaluate(sex => { while (UI.stack.length) closeModal(); dbgParty(60, ['inf', 'priest', 'pike', 'arc']); const s = G.s; s.cmd.slice(1).forEach((c, i) => { c.who = ['girl', 'kai', 'fin'][i]; c.name = CAST[c.who].name; c.sex = i ? sex : 'f'; }); for (const w of ['noa', 'leon', 'siel']) storyJoin(w, true).sex = sex; s.opt.auto = 0; for (const x of STORY) s.story[x.id] = 1; return STORY.map(x => x.id); }, sex), out = {}, bad = [];
    for (const id of ids) {
      const r = await page.evaluate(async id => {
        const sc = STORY.find(x => x.id === id), bad = [], L = sc.lines, art = Object.keys(TALK_ART).length, film = Object.keys(FILM_ART).length; let f = 0; const inFilm = L.map(l => (l[0] === '~' ? f = l.length > 1 : l[0] === '@' ? f = 0 : 0, f)); storyPlay(sc, null, true); let n = 0, words = 0, last = -1;
        for (const l of L) {
          if (l[0] === '^') for (const p of l.slice(1).split(',')) { const k = ACT.q.length; stageRun(p); if (ACT.q.length !== k + 1) bad.push('몸짓 ' + p); ACT.q.length = k; }
          if (l[0] === '~' && l[1] && film && !filmKey(l.slice(1).replace(/[!*]+$/, ''))) bad.push('컷 없음 ' + l); if (l[0] === '@' && l[1] && ART_META.b_temple && !ART_META['b_' + l.slice(1)]) bad.push('배경 없음 ' + l);
          if (l[0] === '$' && l[1] && !TRACKS[l.slice(1)]) bad.push('음악 없음 ' + l); if (!/^([|~@^&+#!$%*=\/]|\w+\.\w+)/.test(l)) bad.push('모르는 줄 ' + l);
        }
        while (STY.on && STY.sc === sc && n++ < 400) {
          if (STY.tt > 0 && !STY.sub) titleOff(); if (STY.i === last) { bad.push('안 넘어감 ' + STY.i); break; } last = STY.i; if (STY.txt && !STY.film) { STY.n = STY.txt.length; storyType(); }
          if (!STY.film) for (let k = 0; k < (ACT.L.length + ACT.q.length ? 60 : 1); k++) sceneTick(.1); bustTick(.1); filmTick(.1);      // 그려 보기까지 한다
          const l = L[STY.i] || '', m = saidBy(l), all = STY.txt + '|' + STY.name + '|' + $('st-card').textContent + '|' + $('st-title').textContent; words += STY.txt.length; if (/[{}]|undefined|null|NaN/.test(all)) bad.push('글 ' + all); if (m && !STY.name) bad.push('이름 없음 ' + l);
          if (m && art && !STY.film && !inFilm[STY.i]) { const k = bustKey(m.bust, m[2]); if (k.split('-')[1] !== m[2]) bad.push('표정 없음 ' + bustName(m.bust) + '-' + m[2]); }
          for (const q of ['st-box', 'film-sub', 'st-card']) { const e = $(q); if (e.hidden || getComputedStyle(e).visibility === 'hidden') continue; e.getAnimations({ subtree: true }).forEach(a => { try { a.finish(); } catch (x) { } }); if (q === 'st-card' && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)') bad.push('카드 둘레가 화면을 덮음 ' + e.className); const b = (e.firstElementChild && q === 'st-card' ? e.firstElementChild : e).getBoundingClientRect(); if (b.width && (b.bottom > innerHeight + 1 || b.left < -1 || b.right > innerWidth + 1 || b.top < (q === 'st-card' ? -1 : innerHeight * .3) || e.scrollWidth > e.clientWidth + 2)) bad.push(q + ' 화면 밖 ' + STY.txt.slice(0, 20) + ' ' + [b.top, b.bottom].map(Math.round)); }
          const t = $('st-text'); if (!$('st-box').hidden && t.scrollHeight > t.clientHeight + 2 && getComputedStyle(t).overflowY !== 'auto') bad.push('글이 넘침 ' + STY.txt.slice(0, 24)); storyNext();
        }
        if (STY.on) { storyHide(); G.paused = 0; bad.push('안 끝남 ' + id); } while (UI.stack.length) closeModal(); return { n, words, bad };
      }, id);
      out[id] = r.n; if (r.bad.length) bad.push(id + ': ' + r.bad.slice(0, 4).join(' / '));
    }
    if (bad.length) throw new Error(bad.length + '개 장면 ' + bad.slice(0, 8).join(' || ')); return out;
  });
  await page.setViewportSize({ width: 390, height: 760 });
  if (process.env.SHOTS) for (const id of await page.evaluate(() => STORY.map(x => x.id))) { await page.evaluate(id => storyPlay(STORY.find(x => x.id === id), null, true), id); for (let k = 0; k < 4; k++) { await page.evaluate(k => { for (let i = 0; i < (k ? 9 : 1) && STY.on; i++) storyNext(); }, k); await sleep(700); if (await page.evaluate(() => STY.on)) await shot('scene-' + id + '-' + k); } await page.evaluate(() => { if (STY.on) { storyHide(); G.paused = 0; } while (UI.stack.length) closeModal(); }); }
  await step('the whole story comes in order: walking, fighting and boss wins bring the next scene', async () => {
    const r = await page.evaluate(() => {
      while (UI.stack.length) closeModal(); if (STY.on) storyHide(); G.paused = 0; B.on = false; const s = G.s = freshSave('라무', 'inf'); s.story = {}; s.cmd[0].lv = 100; s.cmd[0].tier = tierForLv(100); s.tips = { battle: 1, srpg: 1, auto: 1, meadow: 1, forest: 1, mine: 1, marsh: 1, citadel: 1, abyss: 1 }; autoAlloc(s.cmd[0]); W.units = []; startGame(false); if (EVO.on) evoEnd(); const seen = [], joined = {}, duels = [];
      const flow = () => { for (let i = 0; i < 40; i++) { while (UI.stack.length) closeModal(); W.grace = 0; if (B.on && B.sym && B.sym.d.duel) { duels.push(STORY.find(x => !s.story[x.id]).id + (scnWait('s1') ? ' 잠김' : '')); B.phase = 'done'; battleEnd(true); continue; } if (!STY.on) storyCheck(); if (!STY.on) return; const id = STY.sc.id; seen.push(id); storyEnd(); joined[id] = s.cmd.length; } seen.push('끝나지 않음'); };
      const kill = n => { s.kills += n; flow(); }, boss = id => { const p = 'pre_' + id, m = 'mid_' + id; if (scnWait(id)) seen.push('못 감 ' + id + ' ' + scnWait(id)); for (const k of [p, m]) if (STORY.find(x => x.id === k)) { seen.push(k); s.story[k] = Math.max(1, s.kills); } s.flags[id] = 1; go('town'); flow(); };
      const locked = ['s0', 's1'].map(scnOpen); flow(); go('meadow'); flow(); kill(1); boss('s0'); go('meadow'); flow(); const early = scnOpen('s1'); go('forest'); flow(); const mid = scnOpen('s1'); kill(1); kill(1); boss('s1'); go('mine'); flow(); kill(2); boss('s2'); go('marsh'); flow(); kill(2); boss('s3'); go('marsh'); flow();
      const P = getMap('marsh').portals.find(p => p.to === 'citadel'); usePortal(P); const gate = [UI.stack.length && UI.stack[0].o.title, W.map.id]; closeModal(); go('haemaru'); flow(); const palace = !!s.story.crown; go('marsh'); flow(); go('citadel'); flow(); boss('s4'); kill(1); go('abyss'); flow(); boss('s5'); go('haemaru'); flow();
      return { seen, duels, order: STORY.map(x => x.id), joined: s.cmd.map(c => c.who).join(), locked, early, mid, gate, palace, left: STORY.filter(x => !s.story[x.id]).map(x => x.id) };
    });
    if (r.seen.join() !== r.order.join() || r.left.length || r.joined !== 'hero,girl,kai,fin,noa,leon,siel' || r.locked.join() !== 'false,false' || r.early || r.mid || r.gate.join() !== '검은 성채,marsh' || !r.palace || r.duels.join() !== 'duel 잠김') throw new Error(JSON.stringify(r)); return [r.seen.length, r.gate];
  });
  await step('the duel in the forest: he fights alone, waits again after a flight or a defeat, and steps back when beaten', async () => {
    const r = await page.evaluate(() => {
      while (UI.stack.length) closeModal(); if (STY.on) storyHide(); G.paused = 0; B.on = false; dbgParty(16, ['inf', 'priest', 'pike']); const s = G.s, at = STORY.findIndex(x => x.id === 'march'), o = {}; s.story = Object.fromEntries(STORY.slice(0, at).map(x => [x.id, 1])); s.seen.forest = 1; s.flags = { s0: 1 }; go('forest'); const rival = () => foes().filter(u => u.d.duel).length; o.before = rival();
      storyPlay(STORY[at], null, false); storyEnd(); o.start = [B.on, B.sym && B.sym.d.duel, foes().filter(u => !u.off).length, B.sym && B.sym.lv, !!scnWait('s1')]; settle(6); bFlee(); o.fled = [B.on, rival(), !!s.flags.duel]; go('town'); go('forest'); o.again = [rival(), rival() && foes().find(u => u.d.duel).lv];
      W.grace = 0; const u = foes().find(u => u.d.duel); battleStart(u); settle(6); o.pic = !!u.spr; u.hp = 1; W.auto = true; let t = 0; while (B.on && t < 60) { t += sim(1) || 60; if (EVO.on) evoEnd(); EVO.wait = false; } W.auto = false; while (UI.stack.length) closeModal(); o.won = [B.on, rival(), s.flags.duel]; W.grace = 0; storyCheck(); o.next = STY.on && STY.sc.id; if (STY.on) storyEnd(); o.open = scnWait('s1'); go('town'); go('forest'); o.gone = rival(); return o;
    });
    if (r.before || r.start.join() !== 'true,1,1,16,true' || r.fled.join() !== 'false,1,false' || r.again.join() !== '1,16' || !r.pic || r.won.join() !== 'false,0,1' || r.next !== 'duel' || r.open || r.gone) throw new Error(JSON.stringify(r)); return r;
  });
  await step('looks and words follow the companion\'s gender; the girl is always a girl', async () => {
    const r = await page.evaluate(() => { const o = {}; for (const hero of CLASS_ORDER) { while (UI.stack.length) closeModal(); G.s = freshSave('라무', hero); o[hero] = Object.keys(CAST).map(w => storySex(w)).join(''); }
      G.s = freshSave('라무', 'inf'); const say = () => storyText('{siel?소녀가:소년이} {n은} {n아} {n이에요}'), a = say(); storyJoin('siel', true).sex = 'm'; const old = JSON.parse(JSON.stringify(G.s)); old.cmd[1].sex = undefined; old.v = 6; old.cmd.push(Object.assign(freshCmd('리에나', 'priest', 1), { who: 'girl', sex: 'm' })); const m = migrate(old); o.say = [a, say()]; o.pic = [talkName('siel', 'f', 2), talkName('kai', 'm', 1), talkName('kai', 'f', 2), talkName('girl', 'f', 2), talkName('leon', 'm', 1), talkName('leon', 'f', 2)].join(); o.old = m.cmd.map(c => c.name + (c.sex || '-')).join(); G.s = freshSave('명길', 'inf'); o.jong = storyText('{n은} {n이} {n아} {n이에요}'); return o; });
    if (r.inf !== 'fmmfmf' || r.say.join() !== '소녀가 라무는 라무야 라무예요,소년이 라무는 라무야 라무예요' || r.pic !== 'sielf2,kai,kaif2,girl2,leonb,leonf2' || r.old !== '라무-,시엘m,레이나f' || r.jong !== '명길은 명길이 명길아 명길이에요') throw new Error(JSON.stringify(r)); return r;
  });
  await step('the one who listens is dimmed softly, and no CSS filter is animated (it can crash WebKit)', async () => {
    const at = async () => { await sleep(600); return page.evaluate(() => { const c = ['st-l', 'st-r'].map(q => getComputedStyle($(q))); return [BUST.l.dim, BUST.r.dim, c.some(x => x.filter !== 'none' || /filter|all/.test(x.transitionProperty))].join(); }); };
    await page.evaluate(() => { while (UI.stack.length) closeModal(); if (STY.on) storyEnd(); storyPlay({ id: 'x', title: 'x', lines: ['@temple', 'hero.calm|하나', 'girl.calm|둘', 'hero.calm|셋'] }, null, true); titleOff(); STY.n = 99; storyNext(); }); const a = await at();
    await page.evaluate(() => { STY.n = 99; storyNext(); }); const b = await at(); await page.evaluate(() => storyEnd()); if (a !== '1,0,false' || b !== '0,1,false') throw new Error(JSON.stringify([a, b])); return [a, b];
  });
  await step('two people in a talk look at each other, whichever way their pictures face', async () => {
    const side = async lines => { await page.evaluate(L => { while (UI.stack.length) closeModal(); if (STY.on) storyEnd(); storyPlay({ id: 'x', title: 'x', lines: L }, null, true); titleOff(); STY.n = 99; storyNext(); }, lines); await sleep(700); return page.evaluate(() => { const o = ['l', 'r'].map(q => {
      const b = BUST[q], cv = $('st-' + q), w = cv.width, h = cv.height, al = f => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g); return g.getImageData(0, 0, w, h).data; }, now = al(g => g.drawImage(cv, 0, 0)), off = flip => { const d = al(g => { if (flip) g.setTransform(-1, 0, 0, 1, w, 0); g.drawImage(b.im, 0, 0); }); let n = 0; for (let i = 3; i < d.length; i += 4) n += Math.abs(d[i] - now[i]) > 60; return n; };
      return bustName(b.who) + (off(false) < off(true) ? '' : ' flipped'); }); storyEnd(); return o.join(); }); };
    const r = [await side(['@temple', 'hero.calm|하나', 'girl.calm|둘', '|셋']), await side(['@temple', 'hero.calm|하나', 'chief.calm|둘', '|셋'])]; if (r.join(' / ') !== 'hero,girl / hero,chief flipped') throw new Error(JSON.stringify(r)); return r;
  });
  await step('boss scene opens inside the arena, before the fight', async () => {
    await page.evaluate(() => { dbgParty(30, ['inf', 'priest', 'pike']); G.s.cmd[1].who = 'girl'; G.s.cmd[2].who = 'kai'; startScenario('s1'); }); await sleep(700);
    const a = await page.evaluate(() => ({ id: STY.on && STY.sc.id, B: B.on, phase: B.phase })); await shot('st-boss'); await page.keyboard.press('Escape'); await sleep(3200);
    const b = await page.evaluate(() => ({ on: STY.on && STY.sc.id, phase: B.phase, turn: B.turn, modal: UI.stack.length && String(UI.stack[0].o.title) })); if (a.id !== 'pre_s1' || a.phase !== 'intro' || b.on || b.phase !== 'player') throw new Error(JSON.stringify([a, b])); return [a, b];
  });
  await step('an older save keeps its place: passed scenes go to the replay list, the next one plays', async () => {
    await page.evaluate(() => { const s = freshSave('예전', 'cav'); s.cmd[0] = freshCmd('예전', 'cav', 32); s.v = 7; s.story = { pro: 1, first: 1, win1: 1, kai: 1, pre_s1: 1 }; s.flags = { s0: 1, s1: 1 }; s.seen = { town: 1, meadow: 1, forest: 1 }; s.tips = { battle: 1, srpg: 1 }; s.kills = 90; s.q = { i: 7, n: 0 }; continueGame(s); }); await sleep(1300);
    const a = await page.evaluate(() => ({ note: UI.stack.length && UI.stack[0].o.title, on: STY.on, cmd: G.s.cmd.map(c => c.name + '/' + c.cls + '/' + (c.sex || '-') + c.lv).join(), seen: Object.keys(G.s.story).length })); await shot('st-old');
    const b = await page.evaluate(() => { while (UI.stack.length) closeModal(); storyList(); const n = [...document.querySelectorAll('.modal .row button')], r = { rows: n.length, on: n.filter(x => !x.disabled).length }; n[0].click(); r.play = STY.on && STY.sc.id + STY.replay; const k = JSON.stringify(G.s.story); storyEnd(); r.same = JSON.stringify(G.s.story) === k; r.back = UI.stack.length && UI.stack[0].o.title; r.stop = STY.on; while (UI.stack.length) closeModal(); return r; }); await shot('st-list');
    const c = await page.evaluate(() => { go('mine'); W.grace = 0; storyCheck(); const id = STY.on && STY.sc.id; if (STY.on) storyEnd(); while (UI.stack.length) closeModal(); return id; });
    if (a.note !== '이야기가 새로 쓰였습니다' || a.on || a.cmd !== '예전/cav/-32,레이나/priest/f1,카이/pike/m1' || a.seen !== 13 || b.rows !== 43 || b.on !== 13 || b.play !== 'protrue' || !b.same || b.back !== '이야기 다시 보기' || b.stop || c !== 'fin') throw new Error(JSON.stringify([a, b, c])); return [a, b, c];
  });
  await step('companions: level 1, four go out, the bench earns nothing, EXP % and catching up', async () => {
    const r = await page.evaluate(() => {
      while (UI.stack.length) closeModal(); storyHide(); G.paused = 0; if (B.on) bFlee(); const s = G.s = freshSave('라무', 'inf'); s.story = Object.fromEntries(STORY.map(x => [x.id, 1])); s.cmd[0].lv = 60; s.cmd[0].tier = 7; autoAlloc(s.cmd[0]); W.units = []; startGame(false);
      const o = {}; for (const w of ['girl', 'kai', 'fin', 'noa', 'leon', 'siel']) storyJoin(w); o.lv = s.cmd.slice(1).map(c => c.lv).join(''); o.cls = s.cmd.map(c => c.cls).join(); o.out = crew().map(c => c.who).join();
      o.full = setBench(4, false); o.hero = setBench(0, true); o.swap = [setBench(3, true), setBench(4, false), crew().map(c => c.who).join()]; o.exp = [expPct({ lv: 1, exp: expNeed(1) * .999 }), expPct({ lv: 5, exp: expNeed(5) * .17254 }, 2), expPct({ lv: MAXLV, exp: 0 })];
      go('marsh', 6, 20); const b0 = s.cmd[5].exp; let n = 0; while (s.cmd[1].lv < 35 && n < 70) { if (crew().some(c => c.hp <= 0)) { crew().forEach(c => { c.hp = calcStats(c).maxHp; }); go('marsh', 6, 20); } fight(); settle(8); foes().forEach(e => { e.hp = 1; }); W.auto = true; allies().forEach(a => { a.hp = a.maxHp = 9e6; }); let t = 0; while (B.on && t < 90) { t += sim(1) || 90; if (EVO.on) evoEnd(); EVO.wait = false; } while (UI.stack.length) closeModal(); if (EVO.on) evoEnd(); W.auto = false; W.grace = 0; G.paused = 0; s.gear = []; n++; if (!W.units.some(u => u.kind === 'mon' && !u.dead)) go('marsh', 6, 20); }
      o.bench = s.cmd[5].exp === b0 && s.cmd[5].lv === 1; o.catchUp = [n, s.cmd[1].lv]; return o;
    });
    if (r.lv !== '111111' || r.out !== 'hero,girl,kai,fin' || r.full || r.hero || r.swap.join() !== 'true,true,hero,girl,kai,noa' || r.exp.join() !== '99,17.25,100' || !r.bench || r.catchUp[1] < 30) throw new Error(JSON.stringify(r)); return r;
  });
  await step('an early visit to the capital tells nothing; chapter four still comes in order', async () => {
    const r = await page.evaluate(() => {
      while (UI.stack.length) closeModal(); if (STY.on) storyHide(); G.paused = 0; B.on = false; const s = G.s = freshSave('라무', 'inf'), at = STORY.findIndex(x => x.id === 'noa'); s.story = Object.fromEntries(STORY.slice(0, at + 1).map(x => [x.id, 1])); s.flags = { s0: 1, s1: 1, s2: 1 }; for (const k of ['town', 'meadow', 'forest', 'mine', 'marsh']) s.seen[k] = 1; W.units = []; startGame(false);
      const next = () => { while (UI.stack.length) closeModal(); W.grace = 0; storyCheck(); const id = STY.on && STY.sc.id; if (STY.on) storyHide(); G.paused = 0; return id; }; go('haemaru'); const early = next(); for (const id of ['quarrel', 'rain', 'pre_s3', 'post_s3', 'name']) s.story[id] = 1; s.flags.s3 = 1; const now = next(); return [early, now];
    });
    if (r.join() !== 'false,square') throw new Error(JSON.stringify(r)); return r;
  });
  await step('a hasty second tap or a held key does not run into the next scene or window', async () => {
    const start = () => page.evaluate(() => { while (UI.stack.length) closeModal(); if (EVO.on) evoEnd(); EVO.wait = false; if (STY.on) storyHide(); G.paused = 0; B.on = false; G.s = freshSave('라무', 'inf'); G.s.story = {}; W.units = []; startGame(true); }), now = () => page.evaluate(() => [STY.on && STY.sc.id, UI.stack.length, STY.tt > 0].join());
    await start(); await sleep(500); const p = await page.evaluate(() => { const b = $('st-skip').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await page.touchscreen.tap(...p); await sleep(130); await page.touchscreen.tap(...p); await sleep(60); const tap = await now(); await sleep(420); await page.touchscreen.tap(...p); await sleep(60); const later = await now();
    await start(); await sleep(1000); for (let i = 0; i < 24; i++) { await page.keyboard.down('Escape'); await sleep(40); } await page.keyboard.up('Escape'); const held = await now(); if (await page.evaluate(() => STY.on)) await page.evaluate(() => { storyHide(); G.paused = 0; });
    if (tap !== 'arrive,0,true' || later !== 'blank,0,true' || held !== 'arrive,0,true') throw new Error(JSON.stringify([tap, later, held])); return [tap, later, held];
  });
  await step('a picture that failed to arrive is asked for again', async () => {
    const n = {}, cut = r => { const f = r.request().url().split('/').pop(); n[f] = (n[f] | 0) + 1; if (n[f] < 2) r.abort(); else r.continue(); }; await page.route(/webp\?again/, cut);      // 처음 한 번은 끊는다
    const r = await page.evaluate(async () => {
      if (!TALK_ART.girl || !ART_META.b_mural) return 'no pictures in this build'; const id = 'mural.webp?again'; ART_META['b_' + id] = [1]; storyPlay({ id: 'x', title: '시험 · 그림', lines: ['@' + id, '+30'] }, null, true); titleOff(); const im = picGet('art/talk/girl-calm.webp?again'), bg = [...$('st-bg').children].find(x => x.classList.contains('on')); await new Promise(ok => setTimeout(ok, 2400));
      const o = [im.ok === true, bg.naturalWidth > 0]; storyHide(); G.paused = 0; delete ART_META['b_' + id]; return o;
    }); await page.unroute(/webp\?again/, cut); if (Array.isArray(r) && (r.join() !== 'true,true' || Object.values(n).join() !== '2,2')) throw new Error(JSON.stringify([r, n])); return r;
  });
  await step('a small figure that failed to arrive is fetched again, and an open menu shows it', async () => {
    let n = 0; const re = /art\/pike10\.webp/, cut = r => ++n < 2 ? r.abort() : r.continue(); await page.route(re, cut);
    const r = await page.evaluate(async () => { if (!ART_META.pike10) return 'no pictures in this build'; delete ART.pike10; dbgParty(86, ['inf', 'pike']); UI.sel = 1; openMenu('cmd'); const pic = () => document.querySelector('.modal .hero canvas, .modal .hero i'), a = pic(), q = [ART.pike10 && ART.pike10.ok]; await new Promise(ok => setTimeout(ok, 2600)); q.push(!!(ART.pike10 && ART.pike10.ok), pic() !== a); UI.sel = 0; while (UI.stack.length) closeModal(); return q; }).catch(e => String(e));
    await page.unroute(re, cut); if (Array.isArray(r) && r.join() !== 'false,true,true') throw new Error(JSON.stringify([r, n])); return r;
  });
  await step('a clip that broke off leaves its picture, and is fetched again the next time', async () => {
    const k = await page.evaluate(() => Object.keys(FILM_ART).find(k => FILM_ART[k][0])); if (!k) return 'no clips in this build'; let n = 0; const re = new RegExp('film/' + k + '\\.mp4'), cut = r => ++n < 2 ? r.abort() : r.continue(); await page.route(re, cut);
    const r = await page.evaluate(async k => { while (UI.stack.length) closeModal(); if (STY.on) storyHide(); FILM.L.forEach(x => { x.k = ''; }); storyPlay({ id: 'x', title: '시험 · 영상', lines: ['~' + k, '+30'] }, null, true); titleOff(); const live = () => FILM.cur.el.classList.contains('live'), wait = async (f, s) => { for (let i = 0; i < s * 10 && !f(); i++) await new Promise(ok => setTimeout(ok, 100)); return f(); };
      const broke = await wait(() => !!FILM.cur.v.error, 5), still = [live(), FILM.cur.im.naturalWidth > 0]; filmPlay(FILM.cur); const again = await wait(live, 6); storyHide(); G.paused = 0; return [broke, ...still, again]; }, k);
    await page.unroute(re, cut); if (r.join() !== 'true,false,true,true') throw new Error(JSON.stringify([r, n])); return r;
  });
  await step('a scene never opens over the backdrop of the one before', async () => {
    const r = await page.evaluate(() => { while (UI.stack.length) closeModal(); storyPlay({ id: 'x', title: '시험 · 하나', lines: ['@temple', 'girl.calm|하나.'] }, null, true); titleOff(); const a = $('st-bg').querySelectorAll('.on').length; storyPlay({ id: 'y', title: '시험 · 둘', lines: ['+9'] }, null, true); const b = $('st-bg').querySelectorAll('.on').length; storyHide(); G.paused = 0; return [ART_META.b_temple ? a : 1, b]; });
    if (r.join() !== '1,0') throw new Error(JSON.stringify(r)); return r;
  });
  await step('long noises (rain, wind) sound for their whole length', async () => {
    const r = await page.evaluate(() => { auInit(); if (!AU.ctx) return 'no sound here'; const f = AU.ctx.createBufferSource.bind(AU.ctx); let n = null; AU.ctx.createBufferSource = () => n = f(); noise(2, .01); delete AU.ctx.createBufferSource; return [n.loop, n.buffer.duration]; }); if (r[0] === false) throw new Error(JSON.stringify(r)); return r;
  });
  await step('the road to the citadel stays marked as shut until the king has been met', async () => {
    const r = await page.evaluate(() => { const P = getMap('marsh').portals.find(p => p.to === 'citadel'), k = G.s; G.s = freshSave('라무', 'inf'); G.s.story = {}; G.s.flags = { s0: 1, s1: 1, s2: 1, s3: 1 }; const a = gateShut(P); G.s.story.crown = 1; const b = gateShut(P); G.s = k; return [a, b]; }); if (r.join() !== 'true,false') throw new Error(JSON.stringify(r)); return r;
  });
  await step('no word is cut in two at the end of a line', async () => {
    await page.setViewportSize({ width: 360, height: 740 }); const r = await page.evaluate(async () => {
      while (UI.stack.length) closeModal(); if (STY.on) storyHide(); dbgParty(90, ['inf', 'priest', 'pike', 'arc']); const bad = [], q = document.createRange(), scan = k => { const w = document.createTreeWalker($('modal-root'), NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()) { const t = n.data; let py = null; for (let i = 0; i < t.length; i++) { q.setStart(n, i); q.setEnd(n, i + 1); const b = q.getClientRects()[0]; if (!b || !t[i].trim()) continue; const y = b.top + b.height / 2; if (py != null && y > py + 6 && /[가-힣]/.test(t[i]) && /[가-힣A-Za-z0-9]/.test(t[i - 1])) bad.push(k + ' ' + t.slice(Math.max(0, i - 6), i) + '/' + t.slice(i, i + 4)); py = y; } } };
      for (const k of ['cmd', 'tree', 'bag', 'pet', 'quest', 'sys']) { openMenu(k); await new Promise(requestAnimationFrame); scan(k); while (UI.stack.length) closeModal(); } return bad;
    }); await page.setViewportSize({ width: 390, height: 760 }); if (r.length) throw new Error(r.slice(0, 8).join(' · '));
  });
  await step('a notice moves up out of the way of an open window', async () => {
    const r = await page.evaluate(() => { while (UI.stack.length) closeModal(); const el = $('banner'), top = () => { HUD.banners = [['시험', '알림']]; HUD.bannerT = 0; bannerTick(.01); const r = Math.round(el.getBoundingClientRect().top / innerHeight * 100); HUD.bannerT = 0; el.hidden = true; return r; }, a = top(); openMenu('quest'); const b = top(); closeModal(); return [a, b]; }); if (!(r[0] > 15 && r[1] < 8)) throw new Error(JSON.stringify(r)); return r;
  });
  await step('switching the music off quiets the notes already on their way', async () => {
    const r = await page.evaluate(async () => { auInit(); if (!AU.ctx || AU.ctx.state !== 'running') return 'no sound here'; G.paused++; bgmPlay('town'); await new Promise(ok => setTimeout(ok, 300)); const a = AU.bgmG.gain.value; bgmPlay(null); await new Promise(ok => setTimeout(ok, 800)); const b = AU.bgmG.gain.value; bgmPlay('town'); await new Promise(ok => setTimeout(ok, 200)); const c = AU.bgmG.gain.value; bgmPlay(null); G.paused--; return [a, b, c].map(v => +v.toFixed(3)); }); if (Array.isArray(r) && !(r[0] > .05 && r[1] < .01 && r[2] > .05)) throw new Error(JSON.stringify(r)); return r;
  });
  await step('the next touch brings the sound back after the phone has cut it off', async () => {
    const r = await page.evaluate(() => { auInit(); const c = AU.ctx; if (!c) return 'no sound here'; let n = 0; const at = st => { Object.defineProperty(c, 'state', { configurable: true, get: () => st }); auInit(); }; c.resume = () => { n++; return Promise.resolve(); }; at('running'); const a = n; at('interrupted'); const b = n; at('suspended'); delete c.state; delete c.resume; return [a, b, n]; });
    if (Array.isArray(r) && r.join() !== '0,1,2') throw new Error(JSON.stringify(r)); return r;
  });
  await step('a boss battle shows the boss first, then comes back to the party', async () => {
    const r = await page.evaluate(() => {
      while (UI.stack.length) closeModal(); if (STY.on) storyHide(); G.paused = 0; B.on = false; dbgParty(108, ['inf', 'priest', 'pike', 'arc']); for (const x of STORY) G.s.story[x.id] = 1; W.auto = false; const o = [], see = u => { isoCam(true); const P = isoP(u.x + .5, u.y + .5, isoZ(u.x, u.y)), x = (P[0] - R.ox) * R.S / R.dpr, y = (P[1] - R.oy) * R.S / R.dpr; return x > 24 && x < innerWidth - 24 && y > 60 && y < innerHeight - 60; };
      for (const id of ['s0', 's1', 's2', 's3', 's4', 's5']) { B.on = false; scnBegin(id); for (let i = 0; i < 12; i++) worldUpdate(.05); const a = see(W.scn.boss); settle(8); o.push([a, B.phase, see(B.sel || W.ctrl)].join()); } B.on = false; uiBattle(false); W.scn = null; go('town'); return o;
    }); if (r.some(x => x !== 'true,player,true')) throw new Error(JSON.stringify(r)); return r.length;
  });
  await T.done();
})();
