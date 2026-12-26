// 한 프레임 그리는 데 걸리는 시간 (헤드리스·소프트웨어 렌더링 기준이라 실제 기기보다 느리다): 필드와, 효과가 한창인 전투
const { open } = require('./lib');
(async () => {
  const t = await open();
  const r = await t.page.evaluate(() => {
    const out = {}, g = R.cv.getContext('2d'), flush = () => g.getImageData(0, 0, 1, 1);      // 한 점을 읽어 실제로 그리게 한다
    const time = (n, fn) => { const a = performance.now(); for (let i = 0; i < n; i++) { fn(); flush(); } return +((performance.now() - a) / n).toFixed(2); };
    dbgParty(100, ['cav', 'priest', 'pike', 'mage'], { petActive: 0, pets: [{ kind: 'dew', lv: 14, exp: 0 }], flags: { s1: 1, s2: 1, s3: 1, s4: 1 } });
    for (const z of [['town', 15, 13], ['forest', 20, 20], ['mine', 8, 32], ['abyss']]) {
      go(z[0], z[1], z[2]); const b0 = performance.now(); render(); const first = performance.now() - b0;
      out['field:' + z[0]] = [time(30, () => { W.t += .016; R.time += .016; for (const u of W.units) u.anim += .016; render(); }), +first.toFixed(0), R.cv.width + 'x' + R.cv.height];
    }
    // 전투: 자동으로 싸우게 두고, 시뮬레이션 한 걸음 + 그리기를 번갈아 잰다
    W.auto = true; fight(); let up = 0, dr = 0, n = 0, worst = 0, parts = 0;
    for (let i = 0; i < 180 && B.on; i++) {
      const a = performance.now(); worldUpdate(0.0167); const b = performance.now(); R.time += .0167; R.dt = .0167; render(); flush(); const c = performance.now();
      up += b - a; dr += c - b; n++; worst = Math.max(worst, c - a); parts = Math.max(parts, W.parts.length);
    }
    out.battle = { frames: n, update: +(up / n).toFixed(2), draw: +(dr / n).toFixed(2), worst: +worst.toFixed(1), maxParticles: parts };
    const m = getMap('forest'); out.bakeForest = time(1, () => bakeGroundSoft(m));
    return out;
  });
  console.log(JSON.stringify(r));
  await t.done();
})();
