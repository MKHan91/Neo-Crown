// 사선 시점 시험판 확인: sh proto/iso/build.sh && node proto/iso/test.js   (환경 변수는 test/lib.js 와 같다)
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..', 'build', 'iso');
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(root, q.url === '/' ? 'index.html' : path.normalize(q.url.split('?')[0])), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': q.url.endsWith('.webp') ? 'image/webp' : 'text/html; charset=utf-8' }); r.end(d); })).listen(0);
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] }), p = await b.newPage({ viewport: { width: 390, height: 844 } }); let bad = 0; const ok = (n, v) => { console.log(v ? 'ok  ' : 'FAIL', n); if (!v) bad++; };
  p.on('pageerror', e => ok('페이지 오류 ' + e.message, false)); await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.waitForFunction(() => B.on && B.phase === 'player' && !battleBusy(), null, { timeout: 60000 }); await p.waitForTimeout(1500);
  ok('칸을 누르면 그 칸이 잡힌다(앞의 높은 칸에 가린 둘까지 봐준다)', await p.evaluate(() => { let n = 0; const q = R.cv.getBoundingClientRect(); for (let y = 6; y <= 14; y++) for (let x = 6; x <= 14; x++) { const [X, Y] = isoP(x + .5, y + .5, isoZ(x, y)), r = screenToTile(q.left + (X - R.ox) * R.S / R.dpr, q.top + (Y - R.oy) * R.S / R.dpr); if (Math.floor(r.x) === x && Math.floor(r.y) === y) n++; } return n >= 79; }));
  ok('그리고 나면 유닛 좌표가 그대로다', await p.evaluate(() => { const f = () => JSON.stringify(W.units.map(u => [u.x, u.y, u.fx, u.fy, u.face, u.kx, u.ky])), a = f(); render(); return a === f(); }));
  ok('이웃 칸의 층 차이는 한 층까지', await p.evaluate(() => { for (let y = 6; y < 14; y++) for (let x = 6; x < 14; x++) if (Math.abs(isoZ(x, y) - isoZ(x + 1, y)) > 1 || Math.abs(isoZ(x, y) - isoZ(x, y + 1)) > 1) return false; return true; }));
  await p.evaluate(() => toggleAuto()); await p.waitForFunction(() => B.phase === 'done', null, { timeout: 120000 }); ok('자동 전투로 끝까지 간다', true);
  await p.waitForFunction(() => B.on && B.phase === 'player' && B.turn === 1, null, { timeout: 20000 }); ok('끝나면 새 전투가 열린다', await p.evaluate(() => foes().length === 4 && allies().length === 4));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
