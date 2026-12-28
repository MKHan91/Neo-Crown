// 테스트 공용: 브라우저 띄우기 + 페이지 안 도우미 심기
const ENV = require('./env');
const { chromium } = ENV.playwright();
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const BUILD = process.env.BUILD_DIR || path.join(__dirname, '..', 'build'), TYPE = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.mp4': 'video/mp4' };
const serve = () => new Promise(ok => { const s = require('http').createServer((q, r) => { const f = path.join(BUILD, path.normalize(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!f.startsWith(BUILD) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const n = fs.statSync(f).size, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''), a = m ? +m[1] : 0, b = m && m[2] ? Math.min(+m[2], n - 1) : n - 1;      // 영상을 되감을 때 사파리는 파일의 일부만 달라고 한다
  r.writeHead(m ? 206 : 200, Object.assign({ 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'content-length': b - a + 1 }, m && { 'content-range': `bytes ${a}-${b}/${n}` })); fs.createReadStream(f, { start: a, end: b }).pipe(r); }).listen(0, '127.0.0.1', () => ok(s)); });      // 그림 파일을 읽으려면 file:// 로는 안 된다
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function open(opts) {
  opts = opts || {};
  const browser = await chromium.launch({ executablePath: ENV.chrome, headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, opts.ctx || {}));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  page.on('console', m => { if (m.type() === 'error') { const t = m.text(); if (!/ERR_|Failed to load resource/.test(t)) errors.push('CONSOLE ' + t); } });
  await page.route('https://cdn.jsdelivr.net/npm/@fontsource/**', r => {
    const [, pkg, file] = r.request().url().match(/@fontsource\/([^@]+)@6\.0\.0\/([^?]+)/), f = path.join(ENV.fonts, pkg, file);
    if (fs.existsSync(f)) r.fulfill({ path: f, headers: { 'access-control-allow-origin': '*' } }); else r.abort();
  });
  if (opts.init) await page.addInitScript(opts.init);      // 페이지가 뜨기 전에 돌릴 것 (예: 예전 저장 심기)
  const server = await serve(); await page.goto('http://127.0.0.1:' + server.address().port + '/'); await page.waitForFunction(() => document.querySelector('#btn-new, #btn-continue') || (window.G && G.started) || (typeof G !== 'undefined' && G.started), null, { timeout: 8000 }).catch(() => { }); await sleep(900);
  await page.evaluate((keepStory) => {
    // 화면을 그리지 않고 시뮬레이션만 빠르게 돌린다
    window.sim = (sec) => { const n = Math.round(sec / 0.05); let i = 0; for (; i < n; i++) { if (G.paused || !W.map || !G.started) break; worldUpdate(0.05); } return +(i * 0.05).toFixed(2); };
    window.seenAll = s => { s.story = Object.fromEntries(STORY.map(x => [x.id, 1])); return s; };
    if (!keepStory) { const f = freshSave; freshSave = (n, c) => seenAll(f(n, c)); }      // 이야기를 보는 테스트가 아니면 이미 본 것으로 친다
    window.dbgParty = (lv, classes, extra) => {
      const s = freshSave('한별', classes[0]);
      s.cmd = classes.map((c, i) => {
        const cm = freshCmd(['한별', '도윤', '서아', '지호'][i], c, lv); autoAlloc(cm); if (!(extra && extra.raw)) skAuto(cm);      // 스킬도 추천대로 찍은 부대
        const st = calcStats(cm); cm.hp = st.maxHp; cm.mp = st.maxMp; return cm;
      });
      s.gold = 50000; s.inv = { hp1: 30, hp2: 30, hp3: 30, mp1: 30, mp2: 30, scroll: 3, fruit: 3 };
      s.tips = { battle: 1, srpg: 1, auto: 1, meadow: 1, forest: 1, mine: 1, marsh: 1, citadel: 1, abyss: 1 };
      s.seen = { town: 1, meadow: 1, forest: 1, mine: 1, marsh: 1, citadel: 1, abyss: 1 };
      Object.assign(s, extra || {});
      G.s = s; W.units = []; startGame(false);
      return s.cmd.map(c => c.name + ':' + c.cls + ' Lv' + c.lv + ' T' + c.tier);
    };
    window.t2s = (x, y) => { const r = R.cv.getBoundingClientRect(); if (B.on) { camCalc(); const P = isoP(x + .5, y + .5, isoZ(Math.round(x), Math.round(y))); return [r.left + (P[0] - R.ox) * R.S / R.dpr, r.top + (P[1] - R.oy) * R.S / R.dpr]; } return [r.left + ((x + .5) * 16 - R.ox) * R.S / R.dpr, r.top + ((y + .5) * 16 - R.oy) * R.S / R.dpr]; };      // 타일 → 화면 좌표(CSS px)
    window.bstate = () => ({ on: B.on, phase: B.phase, turn: B.turn, sel: B.sel ? B.sel.c.name : null, tick: B.sel ? Math.round(B.sel.tick) : null, foes: foes().map(e => Math.round(e.hp)), allies: allies().map(a => a.c.name + ':' + Math.round(a.hp) + '/' + Math.round(a.tick)), mode: B.mode });
    // 가장 가까운 몬스터 곁에 선두를 세우고 전투를 건 뒤, 내 차례(기습이면 적 차례)가 올 때까지 돌린다
    window.fight = (o) => {
      const u = W.ctrl, m = W.units.filter(v => v.kind === 'mon' && !v.dead).sort((a, b) => cheb(a.x, a.y, u.x, u.y) - cheb(b.x, b.y, u.x, u.y))[0];
      const p = nearFree(m.x - 2, m.y, 3); freeOcc(u); place(u, p.x, p.y); battleStart(m, o || {});
      let t = 0; while (t < 12 && B.on && (B.phase === 'intro' || battleBusy())) { const d = sim(0.1); if (!d) break; t += d; }
      return m;
    };
    window.settle = (max) => { let t = 0; while (t < (max || 10) && B.on && (battleBusy() || B.phase !== 'player')) { const d = sim(0.1); if (!d) break; t += d; } return +t.toFixed(1); };
    window.go = (zone, x, y) => { W.units.forEach(syncCmd); enterMap(zone, x, y); return W.map.id; };
    window.snap = () => ({ map: W.map && W.map.id, mode: W.mode, lv: G.s.cmd.map(c => c.lv), hp: G.s.cmd.map(c => Math.round(c.hp)), ctrl: W.ctrl ? [W.ctrl.c.name, Math.round(W.ctrl.hp), W.ctrl.maxHp, Math.round(W.ctrl.tick)] : null, gold: G.s.gold, kills: G.s.kills, mons: W.units.filter(u => u.kind === 'mon' && !u.dead).length, paused: G.paused, modal: UI.stack.length ? UI.stack[UI.stack.length - 1].o.title : null });
  }, !!opts.story);
  const shot = async n => { await page.screenshot({ path: path.join(OUT, n + '.png') }); };
  const step = async (name, fn) => { try { const r = await fn(); console.log('ok  ', name, r === undefined ? '' : JSON.stringify(r)); } catch (e) { console.log('FAIL', name, '\n    ', String(e.message).split('\n')[0]); errors.push('STEP ' + name + ': ' + e.message); } };
  const done = async () => { console.log(errors.length ? '\nERRORS(' + errors.length + '):\n' + errors.slice(0, 12).join('\n') : '\nno errors'); if (errors.length) process.exitCode = 1; await browser.close(); server.close(); };
  return { browser, page, errors, shot, step, done, sleep };
}
module.exports = { open, sleep, OUT };
