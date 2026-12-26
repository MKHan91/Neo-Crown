// 전투 장면 훑어보기: 스킬 컷인, 범위 기술, 적의 예고 칸, 보스 시나리오, 가로·데스크톱 배치를 찍는다. node test/show.js [land|desk]
const { open } = require('./lib');
const mode = process.argv[2] || '';
const CTX = mode === 'land' ? { viewport: { width: 760, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : (mode === 'desk' ? { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, isMobile: false, hasTouch: false } : undefined);
(async () => {
  const t = await open(CTX ? { ctx: CTX } : {}), { page, step, shot, sleep } = t, tag = mode ? mode + '-' : '';
  const waitFor = async (fn, ms, what) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn)) return; await sleep(60); } throw new Error('timeout: ' + what); };
  await step('party Lv92 (9~10단)', () => page.evaluate(() => dbgParty(92, ['inf', 'cav', 'mage', 'priest'])));
  await step('citadel battle', async () => {
    await page.evaluate(() => { go('citadel'); const u = W.ctrl, m = W.units.filter(v => v.kind === 'mon').sort((a, b) => cheb(a.x, a.y, u.x, u.y) - cheb(b.x, b.y, u.x, u.y))[0]; const p = nearFree(m.x, m.y + 2, 3); freeOcc(u); place(u, p.x, p.y); battleStart(m, {}); });
    await sleep(500); await shot('s-' + tag + '1-intro');
    await waitFor(() => B.phase === 'player' && !!B.sel && !battleBusy(), 5000, 'my turn'); await sleep(1100); await shot('s-' + tag + '2-turn');
  });
  await step('ult cut-in (메테오)', async () => {
    await page.evaluate(() => { const u = allies().find(a => a.c.cls === 'mage'); bSelect(u); const e = foes().sort((a, b) => cheb(a.x, a.y, u.x, u.y) - cheb(b.x, b.y, u.x, u.y))[0]; freeOcc(e); const p = nearFree(u.x, u.y - 3, 3, B.rect); place(e, p.x, p.y); bSkill(skLoad(u.c).findIndex(s => s.id === 'meteor')); });
    await sleep(250); await shot('s-' + tag + '3-target');
    await page.evaluate(() => { const u = B.sel; bCast(u, B.sk, B.skT[0]); });
    await sleep(430); await shot('s-' + tag + '4-cutin'); await sleep(620); await shot('s-' + tag + '5-impact'); await sleep(160); await shot('s-' + tag + '6-after');
    await waitFor(() => !battleBusy(), 5000, 'settle');
  });
  await step('enemy telegraph', async () => {
    await page.evaluate(() => { const m = foes()[0]; if (!m) return; const a = allies()[0]; startCast(m, { k: 'around', r: 2, mult: 1.5, wind: 1, cd: 6, name: '대지 강타' }, 0, a); bSelect(allies()[0]); });
    await sleep(500); await shot('s-' + tag + '7-telegraph');
  });
  await step('scenario s4 start', async () => {
    await page.evaluate(() => { for (const c of W.casts.slice()) endCast(c); B.on = false; uiBattle(false); scnBegin('s4'); });
    await sleep(600); await shot('s-' + tag + '8-scn-intro');
    await waitFor(() => B.phase === 'player' && !!B.sel && !battleBusy(), 5000, 'my turn'); await sleep(1100); await shot('s-' + tag + '9-scn-turn');
  });
  await t.done();
})();
