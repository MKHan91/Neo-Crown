// 헤드리스 크롬으로 실제 페이지를 띄워 끝까지 눌러 보는 스모크 테스트
const ENV = require('./env');
const { chromium } = ENV.playwright();
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const FONT = ENV.galmuri;
const URL = 'file://' + path.join(__dirname, '..', 'build', 'index.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ executablePath: ENV.chrome, headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  await page.route('https://cdn.jsdelivr.net/npm/@fontsource/jua@6.0.0/**', r => {
    const f = ENV.jua + r.request().url().split('/jua@6.0.0/')[1].split('?')[0];
    if (fs.existsSync(f)) r.fulfill({ path: f, headers: { 'access-control-allow-origin': '*' } }); else r.abort();
  });
  if (process.argv[2]) await page.addInitScript(m => { try { localStorage.setItem('dawn-commander.gfx', m); } catch (e) { } }, process.argv[2]);
  await page.route('https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/**', r => {
    const f = FONT + r.request().url().split('/dist/')[1].split('?')[0];
    if (fs.existsSync(f)) r.fulfill({ path: f, headers: { 'access-control-allow-origin': '*' } }); else r.abort();
  });
  const shot = async n => { await page.screenshot({ path: path.join(OUT, n + '.png') }); };
  const step = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n   ', String(e.message).split('\n')[0]); errors.push('STEP ' + name + ': ' + e.message); } };

  await page.goto(URL); await sleep(900);
  await step('title', async () => { await shot('01_title'); });
  await step('create', async () => { await page.click('#btn-new'); await sleep(250); await shot('02_create'); });
  await step('start', async () => {
    await page.fill('#cmd-name', '한명규'); await page.click('.card:nth-child(1)'); await page.click('#btn-start'); await sleep(500); await shot('03_intro');
    await page.click('.modal .btn.gold'); await sleep(300); await shot('04_town');
  });
  await step('npc chief', async () => { await page.evaluate(() => uiNpc('chief')); await sleep(200); await shot('05_chief'); await page.click('.modal .btn.gold'); await sleep(200); });
  await step('walk in town', async () => {
    await page.evaluate(() => cmdTapTile(20, 12)); await sleep(1500);
    const p = await page.evaluate(() => [W.ctrl.x, W.ctrl.y]); if (p[0] !== 20 || p[1] !== 12) throw new Error('did not arrive: ' + p);
  });
  await step('to meadow', async () => {
    await page.evaluate(() => travel('meadow')); await sleep(700); await shot('06_tips');
    await page.click('.modal .btn.gold'); await sleep(300); await shot('07_meadow');
    const st = await page.evaluate(() => ({ map: W.map.id, mons: W.units.filter(u => u.kind === 'mon').length, mode: W.mode }));
    console.log('     ', JSON.stringify(st)); if (st.mons < 20) throw new Error('few monsters');
  });
  await step('manual attack', async () => {
    await page.evaluate(() => { const t = nearestEnemy(W.ctrl, 40); cmdTapUnit(t); });
    await sleep(2500); await shot('08_fight');
  });
  await step('auto hunt x8 (40s real)', async () => {
    await page.evaluate(() => { G.speed = 8; toggleAuto(); });
    for (let i = 0; i < 8; i++) { await sleep(5000); const s = await page.evaluate(() => ({ lv: G.s.cmd[0].lv, hp: Math.round(W.ctrl ? W.ctrl.hp : -1), gold: G.s.gold, kills: G.s.kills, q: G.s.q.i, map: W.map.id, pots: G.s.inv.hp1, paused: G.paused, modals: UI.stack.length })); console.log('     ', JSON.stringify(s)); if (i === 2) await shot('09_auto'); }
    await page.evaluate(() => { G.speed = 1; }); await shot('10_after_auto');
  });
  await step('menu tabs', async () => {
    await page.evaluate(() => { W.auto = false; while (UI.stack.length) closeModal(); openMenu('cmd'); }); await sleep(250); await shot('11_menu_cmd');
    for (const [i, n] of [[2, 'bag'], [3, 'pet'], [4, 'quest'], [5, 'sys']]) { await page.click('.m-tabs .tab:nth-child(' + i + ')'); await sleep(200); await shot('12_menu_' + n); }
    await page.evaluate(() => closeModal());
  });
  console.log(errors.length ? '\nERRORS:\n' + errors.join('\n') : '\nno errors');
  await browser.close();
})();
