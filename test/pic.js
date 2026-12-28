// 그림 파일 점검: ART_META 에 적힌 몬스터·주민·사물·바닥 그림이 모두 내려받아지고, 몬스터의 모든 동작이 빈 그림 없이 그려지는지. 그림이 없는 빌드에서는 코드 그림으로 같은 것을 본다
const { open } = require('./lib');
(async () => {
  const T = await open(), { page, shot, step, sleep } = T;
  await step('every picture arrives', async () => {
    const r = await page.evaluate(async () => { const L = Object.keys(ART_META); L.forEach(artFetch); for (let i = 0; i < 150 && L.some(k => !ART[k].ok); i++) await new Promise(r => setTimeout(r, 100)); const n = {}; for (const k of L) { const t = k[1] === '_' ? k[0] : 'char'; n[t] = (n[t] || 0) + 1; } return { bad: L.filter(k => !ART[k].ok), n }; });
    if (r.bad.length) throw new Error('missing ' + r.bad.slice(0, 9)); return r.n;
  });
  await step('every monster and villager moves', async () => {
    const r = await page.evaluate(() => {
      const bad = [], ink = o => { const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(o.c, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n; };
      const ids = [...new Set(Object.keys(MON).map(k => MON[k].look || k))], see = (k, s) => { if (!s) { bad.push(k + ' none'); return; } for (const st in RIG_N) for (const i of [0, Math.floor(RIG_N[st] / 2), RIG_N[st] - 1]) { const f = s.get(st, i); if (!f || ink(f) < 12) bad.push(k + ' ' + st + i); if (f && (f.w > 260 || f.h > 200)) bad.push(k + ' too big ' + [f.w | 0, f.h | 0]); } if (!(s.h > 5 && s.h < 90)) bad.push(k + ' h ' + s.h); if (!s.fr[0]) bad.push(k + ' fr'); s.drop(); };
      for (const id of ids) see(id, G.spr.mon[id]); for (const id in SNPC) see(id, G.spr.npc[id]); return { bad: bad.slice(0, 12), n: ids.length + Object.keys(SNPC).length };
    });
    if (r.bad.length) throw new Error(r.bad.join(' | ')); return r.n;
  });
  await step('every area draws with its pictures', async () => {
    for (const z of ['town', 'meadow', 'forest', 'mine', 'marsh', 'citadel', 'abyss']) { await page.evaluate(z => { while (UI.stack.length) closeModal(); if (B.on) B.on = false; dbgParty(40, ['inf', 'priest', 'arc', 'mage']); G.s.tips = { battle: 1, srpg: 1, auto: 1 }; go(z); sim(.3); }, z); await sleep(500); await shot('7_' + z); if (z !== 'town') { await page.evaluate(() => fight({})); await sleep(1500); await shot('7_' + z + '_b'); } }
    return 'ok';
  });
  await step('every story picture arrives: places, large portraits, moving faces', async () => {
    const r = await page.evaluate(async () => {
      const L = [...new Set(STORY.flatMap(s => s.lines.filter(l => /^@\w/.test(l)).map(l => 'art/b_' + l.slice(1) + '.webp')))].filter(f => ART_META[f.slice(4, -5)]), n = [L.length];
      for (const k in TALK_ART) for (const x of TALK_ART[k]) L.push('art/talk/' + k + '-' + x + '.webp'); n.push(L.length - n[0]); for (const k in TALK_FACE) L.push('art/face/' + k + '.webp');
      const im = L.map(picGet); for (let i = 0; i < 200 && im.some(x => !x.ok); i++) await new Promise(r => setTimeout(r, 100)); const bad = L.filter((_, i) => !im[i].ok);
      for (const k in TALK_FACE) for (const x in TALK_FACE[k]) { const a = picGet('art/face/' + k + '.webp'), t = picGet('art/talk/' + k + '-' + x + '.webp'); if (!(TALK_ART[k] || []).includes(x)) bad.push('face without portrait ' + k + '-' + x); else for (const q of Object.values(TALK_FACE[k][x])) if (q[0] + q[2] > a.width || q[1] + q[3] > a.height || q[4] < 0 || q[5] < 0 || q[4] + q[2] > t.width || q[5] + q[3] > t.height * .75) bad.push('piece outside ' + k + '-' + x); }
      return { places: n[0], portraits: n[1], faces: Object.values(TALK_FACE).reduce((a, f) => a + Object.keys(f).length, 0), bad };
    });
    if (r.bad.length) throw new Error(JSON.stringify(r).slice(0, 500)); return r;
  });
  await step('a portrait blinks, speaks, and changes its face softly', async () => {
    const r = await page.evaluate(async () => {
      if (!TALK_ART.hero) return 'no pictures'; while (UI.stack.length) closeModal(); if (B.on) B.on = false; dbgParty(20, ['inf', 'priest']); G.s.cmd[1].who = 'girl'; const wait = ms => new Promise(r => setTimeout(r, ms));
      storyPlay({ id: 'x', title: 'x', lines: ['@temple', 'hero.calm|가나다라마바사아자차카타파하 가나다라마바사아자차카타파하 가나다라마바사.', 'hero.sad|가.', 'girl.smile|나.'] }, null, true); STY.tt = 0; $('st-title').hidden = true; await wait(900);
      const cv = $('st-l'), g = cv.getContext('2d'), sum = () => { const d = g.getImageData(0, 0, cv.width, Math.round(cv.height * .6)).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + d[i + 1]) | 0; return h; }, o = { size: cv.width }, F = TALK_FACE.hero && TALK_FACE.hero.calm;
      const b = BUST.l; cancelAnimationFrame(STY.raf); STY.on = false; b.shut = b.open = 0; bustPaint('l'); const base = sum(); b.shut = 1; bustPaint('l'); o.blink = sum() !== base; b.shut = 0; b.open = 1; bustPaint('l'); o.mouth = sum() !== base; b.open = 0; o.need = !!F; STY.on = true; STY.last = performance.now(); STY.raf = requestAnimationFrame(storyTick);
      let open = 0, n = 0; STY.n = 0; STY.t0 = STY.t; for (let i = 0; i < 40; i++) { await wait(25); n++; if (BUST.l.open) open++; } o.talk = open > 4 && open < 36; storyNext(); if (STY.i < 2) storyNext(); o.fade = BUST.l.f < 1; await wait(400); o.done = BUST.l.f === 1 && BUST.l.ex === 'sad'; storyNext(); if (STY.i < 3) storyNext(); await wait(400); o.two = !$('st-r').hidden && $('st-r').classList.contains('on') && !$('st-l').classList.contains('on'); storyHide(); G.paused = 0; return o;
    });
    if (r !== 'no pictures' && (r.need && !(r.blink && r.mouth && r.talk) || !r.fade || !r.done || !r.two)) throw new Error(JSON.stringify(r)); return r;
  });
  await T.done();
})();
