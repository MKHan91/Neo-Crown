// 한 프레임 그리는 데 걸리는 시간(헤드리스·소프트웨어 렌더링 기준이라 실제 기기보다 느리다). 두 그림체를 견준다.
const { open } = require('./lib');
(async () => {
  const t = await open();
  const r = await t.page.evaluate(async () => {
    const out = {};
    dbgParty(26, ['cav', 'priest', 'pike', 'mage'], { petActive: 0, pets: [{ kind: 'dew', lv: 14, exp: 0 }], flags: { s1: 1, s2: 1, s3: 1 } });
    for (const mode of ['soft', 'pixel']) {
      setGfx(mode, false);
      for (const z of [['forest', 20, 20], ['mine', 8, 32], ['town', 15, 13]]) {
        go(z[0], z[1], z[2]); const b0 = performance.now(); render(); const first = performance.now() - b0;
        toggleAuto(); sim(4); W.auto = false;
        const a = performance.now(); for (let i = 0; i < 40; i++) { W.t += .016; for (const u of W.units) u.anim += .016; render(); } const ms = (performance.now() - a) / 40;
        out[mode + ':' + z[0]] = [+ms.toFixed(2), +first.toFixed(0), R.cv.width + 'x' + R.cv.height];
      }
    }
    setGfx('soft', false);
    // 바닥을 새로 굽는 데 드는 시간
    const m = getMap('forest'); const a = performance.now(); bakeGroundSoft(m); out.bakeForestSoft = +(performance.now() - a).toFixed(0); out.groundPx = m.groundS.width + 'x' + m.groundS.height;
    return out;
  });
  console.log(JSON.stringify(r));
  await t.done();
})();
