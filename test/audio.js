// 새 배경 음악을 소리 없이 렌더링해서 크기와 음높이를 잰다 (귀로 듣는 것을 대신하지는 못한다)
const { open } = require('./lib');
(async () => {
  const t = await open();
  const res = await t.page.evaluate(async () => {
    const out = {};
    const goertzel = (d, sr, f, i0, n) => { const w = 2 * Math.PI * f / sr, c = 2 * Math.cos(w); let s1 = 0, s2 = 0; for (let i = 0; i < n; i++) { const s0 = d[i0 + i] + c * s1 - s2; s2 = s1; s1 = s0; } return Math.sqrt(s1 * s1 + s2 * s2 - c * s1 * s2) / n; };
    for (const name of Object.keys(TRACKS)) {
      const tr = TRACKS[name], sd = 60 / tr.bpm / 2, total = tr.ch.length * tr.spb, secs = Math.min(40, total * sd + 1), sr = 44100;
      const oac = new OfflineAudioContext(1, Math.ceil(secs * sr), sr); auGraph(oac);
      const steps = Math.min(total, Math.floor((secs - .6) / sd)); for (let i = 0; i < steps; i++) bgmStep(tr, i, .05 + i * sd);
      const buf = await oac.startRendering(), d = buf.getChannelData(0);
      let peak = 0, sum = 0, nan = 0; for (let i = 0; i < d.length; i++) { const v = d[i]; if (v !== v) nan++; const a = Math.abs(v); if (a > peak) peak = a; sum += v * v; }
      // 선율이 실제로 그 음높이로 울리는지: 처음 몇 음의 주파수 성분이 반음 위보다 뚜렷이 큰가
      const checks = []; let seen = 0;
      for (let i = 0; i < total && seen < 6; i++) { const m = tr.mel[i]; if (m > 0) { let n = 1; while (tr.mel[i + n] === -1) n++; const i0 = Math.floor((.05 + i * sd + .06) * sr), len = Math.floor(Math.max(.12, n * sd * .7) * sr); const on = goertzel(d, sr, mtof(m), i0, len), off = goertzel(d, sr, mtof(m + 1.5), i0, len); checks.push(+(on / (off + 1e-9)).toFixed(1)); seen++; } }
      out[name] = { secs: +secs.toFixed(1), peak: +peak.toFixed(3), rmsDb: +(10 * Math.log10(sum / d.length)).toFixed(1), nan, melodyRatio: checks };
    }
    // 효과음 크기와 견준다
    for (const fx of ['hit', 'level', 'coin']) { const oac = new OfflineAudioContext(1, 44100, 44100); auGraph(oac); SFX[fx](); const b = await oac.startRendering(), d = b.getChannelData(0); let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); out['sfx_' + fx] = +peak.toFixed(3); }
    AU.ctx = null;
    return out;
  });
  console.log(JSON.stringify(res, null, 1));
  await t.done();
})();
