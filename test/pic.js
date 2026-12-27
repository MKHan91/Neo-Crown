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
  await step('every story place has its picture, and a meeting shows it behind the talk', async () => {
    const r = await page.evaluate(async () => { const ids = [...new Set(STORY.flatMap(s => s.lines.filter(l => /^@\w/.test(l)).map(l => l.slice(1))))], pics = ids.filter(k => ART_META['b_' + k]); pics.forEach(k => artFetch('b_' + k)); for (let i = 0; i < 100 && pics.some(k => !ART['b_' + k].ok); i++) await new Promise(r => setTimeout(r, 100)); return { ids, miss: pics.length ? ids.filter(k => !pics.includes(k)) : [], none: !pics.length }; });
    for (const [id, map] of [['kai', 'forest'], ['fin', 'mine'], ['noa', 'marsh'], ['leon', 'citadel'], ['siel', 'abyss']]) {
      const s = await page.evaluate(([id, map]) => { while (UI.stack.length) closeModal(); if (B.on) B.on = false; dbgParty(60, ['inf', 'priest', 'pike']); G.s.cmd[1].who = 'girl'; go(map); storyPlay(Object.assign({}, STORY.find(x => x.id === id), { after: null })); storyNext(); storyNext(); storyNext(); return { map: document.getElementById('story').classList.contains('map'), hid: document.getElementById('st-bg').hidden }; }, [id, map]);
      if (s.map !== r.none || s.hid !== r.none) throw new Error(id + JSON.stringify([s, r])); await sleep(500); await shot('8_meet_' + id); await page.evaluate(() => storyEnd());
    }
    if (r.miss.length) throw new Error('no picture ' + r.miss); return r;
  });
  await step('the story has a large portrait for every face it asks for', async () => {
    const r = await page.evaluate(async () => {
      const need = new Set(), miss = []; for (const sc of STORY) { let uni = false; for (const l of sc.lines) { if (l[0] === '%') uni = l === '%uni'; const m = l.match(/^(\w+)\.(\w+)\??\|/); if (m) for (const n of m[1] === 'hero' && uni ? ['uni'] : CAST[m[1]] ? [talkName(m[1], 'f'), talkName(m[1], 'm')] : [m[1]]) need.add(n + '-' + m[2]); } }      // 동료는 두 성별 모두
      const have = Object.keys(TALK_ART).flatMap(n => TALK_ART[n].map(x => n + '-' + x)); have.forEach(talkFetch); for (let i = 0; i < 100 && have.some(k => !TALK[k].ok); i++) await new Promise(r => setTimeout(r, 100));
      if (have.length) for (const k of need) if (!have.includes(k)) miss.push(k); return { need: need.size, have: have.length, miss, bad: have.filter(k => !TALK[k].ok) };
    });
    if (r.miss.length || r.bad.length) throw new Error(JSON.stringify(r)); return r;      // 그림을 하나도 넣지 않은 빌드에서는 작은 인물이 대신 선다
  });
  await T.done();
})();
