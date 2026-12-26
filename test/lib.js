// 테스트 공용: 브라우저 띄우기 + 페이지 안 도우미 심기
const ENV = require('./env');
const { chromium } = ENV.playwright();
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const FONT = ENV.galmuri;
const URL = 'file://' + path.join(__dirname, '..', 'build', 'index.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function open(opts) {
  opts = opts || {};
  const browser = await chromium.launch({ executablePath: ENV.chrome, headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, opts.ctx || {}));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  page.on('console', m => { if (m.type() === 'error') { const t = m.text(); if (!/ERR_|Failed to load resource/.test(t)) errors.push('CONSOLE ' + t); } });
  await page.route('https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/**', r => {
    const f = FONT + r.request().url().split('/dist/')[1].split('?')[0];
    if (fs.existsSync(f)) r.fulfill({ path: f, headers: { 'access-control-allow-origin': '*' } }); else r.abort();
  });
  await page.route('https://cdn.jsdelivr.net/npm/@fontsource/jua@6.0.0/**', r => {
    const f = ENV.jua + r.request().url().split('/jua@6.0.0/')[1].split('?')[0];
    if (fs.existsSync(f)) r.fulfill({ path: f, headers: { 'access-control-allow-origin': '*' } }); else r.abort();
  });
  const gfx = opts.gfx || process.env.GFX;      // 그림체를 정해서 열기: GFX=pixel node test/…
  if (gfx) await page.addInitScript(m => { try { if (!sessionStorage.getItem('gfx-set')) { localStorage.setItem('dawn-commander.gfx', m); sessionStorage.setItem('gfx-set', '1'); } } catch (e) { } }, gfx);
  await page.goto(URL); await sleep(900);
  await page.evaluate(() => {
    // 화면을 그리지 않고 시뮬레이션만 빠르게 돌린다
    window.sim = (sec) => { const n = Math.round(sec / 0.05); let i = 0; for (; i < n; i++) { if (G.paused || !W.map || !G.started) break; worldUpdate(0.05); } return +(i * 0.05).toFixed(2); };
    window.dbgParty = (lv, classes, extra) => {
      const s = freshSave('한별', classes[0]);
      s.cmd = classes.map((c, i) => {
        const cm = freshCmd(['한별', '도윤', '서아', '지호'][i], c, lv), t = Math.min(3, cm.tier - 1), cl = CLASSES[c];
        cm.eq.w = { id: 'w_' + cl.wtype + '_' + t, plus: 0 }; cm.eq.a = { id: 'a_' + cl.atype + '_' + t, plus: 0 };
        const st = calcStats(cm); cm.hp = st.maxHp; cm.mp = st.maxMp; return cm;
      });
      s.gold = 50000; s.inv = { hp1: 30, hp2: 30, hp3: 30, mp1: 30, mp2: 30, scroll: 3, fruit: 3 };
      s.tips = { battle: 1, auto: 1, meadow: 1, forest: 1, mine: 1, marsh: 1, citadel: 1 };
      s.seen = { town: 1, meadow: 1, forest: 1, mine: 1, marsh: 1, citadel: 1 };
      Object.assign(s, extra || {});
      G.s = s; W.units = []; startGame(false);
      return s.cmd.map(c => c.name + ':' + c.cls + ' Lv' + c.lv + ' T' + c.tier);
    };
    window.go = (zone, x, y) => { W.units.forEach(syncCmd); enterMap(zone, x, y); return W.map.id; };
    window.snap = () => ({ map: W.map && W.map.id, mode: W.mode, lv: G.s.cmd.map(c => c.lv), hp: G.s.cmd.map(c => Math.round(c.hp)), ctrl: W.ctrl ? [W.ctrl.c.name, Math.round(W.ctrl.hp), W.ctrl.maxHp, Math.round(W.ctrl.tick)] : null, gold: G.s.gold, kills: G.s.kills, mons: W.units.filter(u => u.kind === 'mon' && !u.dead).length, paused: G.paused, modal: UI.stack.length ? UI.stack[UI.stack.length - 1].o.title : null });
  });
  const shot = async n => { await page.screenshot({ path: path.join(OUT, n + '.png') }); };
  const step = async (name, fn) => { try { const r = await fn(); console.log('ok  ', name, r === undefined ? '' : JSON.stringify(r)); } catch (e) { console.log('FAIL', name, '\n    ', String(e.message).split('\n')[0]); errors.push('STEP ' + name + ': ' + e.message); } };
  const done = async () => { console.log(errors.length ? '\nERRORS(' + errors.length + '):\n' + errors.slice(0, 12).join('\n') : '\nno errors'); await browser.close(); };
  return { browser, page, errors, shot, step, done, sleep };
}
module.exports = { open, sleep, OUT };
