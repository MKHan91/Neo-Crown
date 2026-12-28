/* ================= 07 main · 소리, 저장, 입력, 루프 ================= */
/* ---------- 소리 (전부 합성음) ---------- */
const AU = { ctx: null, master: null, sfxG: null, bgmG: null, cur: null, want: null, timer: 0, step: 0, next: 0, noise: null };
function auInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') auState(true); return; }
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const a = new C(); auGraph(a);
    if (AU.want) bgmPlay(AU.want);
  } catch (e) { AU.ctx = null; }
}
function auGraph(a) {      // 소리가 지나는 길: 효과음·음악 → 마스터 → 출력
  {
    AU.ctx = a;
    AU.master = a.createGain(); AU.master.gain.value = 0.9; AU.master.connect(a.destination);
    AU.sfxG = a.createGain(); AU.sfxG.gain.value = 0.5; AU.sfxG.connect(AU.master);
    AU.bgmG = a.createGain(); AU.bgmG.gain.value = 0.15; AU.bgmG.connect(AU.master);
    { const d = a.createDelay(1), fb = a.createGain(), lp = a.createBiquadFilter(), wet = a.createGain();      // 음악에만 얹는 옅은 울림
      d.delayTime.value = 0.29; fb.gain.value = 0.3; lp.type = 'lowpass'; lp.frequency.value = 2200; wet.gain.value = 0.32;
      AU.bgmG.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(AU.master); }
    const len = (a.sampleRate * 0.5) | 0, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = buf;
  }
}
function auState(on) { try { const p = on ? AU.ctx.resume() : AU.ctx.suspend(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
function tone(f, dur, type, vol, slide, when, dest) {
  const a = AU.ctx; if (!a) return;
  const t = when || a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
  if (slide && slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || AU.sfxG); o.start(t); o.stop(t + dur + 0.03);
}
function noise(dur, vol, freq, when, dest, q) {
  const a = AU.ctx; if (!a || !AU.noise) return;
  const t = when || a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = AU.noise; f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || 0.8;
  g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest || AU.sfxG); s.start(t); s.stop(t + dur + 0.03);
}
const seq = (fs, step, dur, type, vol) => { const t0 = AU.ctx.currentTime; fs.forEach((f, i) => tone(f, dur, type, vol, 1, t0 + i * step)); };
const SFX = {
  ui() { tone(880, 0.04, 'square', 0.07); },
  deny() { tone(160, 0.12, 'sawtooth', 0.12, 0.7); },
  slash() { noise(0.09, 0.22, 2600, 0, null, 0.7); },
  hit() { noise(0.045, 0.3, 1900, 0, null, 1.2); noise(0.09, 0.2, 620); tone(140 + Math.random() * 36, 0.09, 'triangle', 0.27, 0.45); },      // 타격: '딱' + 묵직한 울림. 음높이를 조금씩 달리해 되풀이가 덜 들리게
  hitH() { noise(0.06, 0.34, 1500, 0, null, 1); noise(0.17, 0.3, 380, 0, null, 0.6); tone(92 + Math.random() * 14, 0.19, 'triangle', 0.36, 0.4); tone(48, 0.22, 'sine', 0.3, 0.6); },      // 묵직한 한 방
  crit() { noise(0.05, 0.34, 2600, 0, null, 1.4); noise(0.15, 0.3, 500); tone(110, 0.17, 'triangle', 0.34, 0.4); tone(1568, 0.12, 'square', 0.06, 1.5); tone(2093, 0.18, 'sine', 0.08, 1); },      // 치명타: 날카로운 쇳소리가 얹힌다
  hurt() { tone(110, 0.12, 'sawtooth', 0.15, 0.6); noise(0.06, 0.14, 500); },
  anvil() { tone(2350, 0.24, 'triangle', 0.035, 0.99); tone(3530, 0.18, 'sine', 0.022, 0.99); tone(1180, 0.07, 'triangle', 0.04, 0.8); noise(0.025, 0.07, 4200, 0, null, 1.2); },      // 마을 대장간: 멀리서 들리는 망치 소리라 작게
  kill() { seq([520, 260], 0.06, 0.1, 'square', 0.09); noise(0.12, 0.16, 900, 0, null, 0.5); },
  killB() { noise(0.4, 0.34, 260, 0, null, 0.5); tone(70, 0.45, 'triangle', 0.32, 0.4); seq([392, 294, 196, 147], 0.09, 0.16, 'sawtooth', 0.09); },
  ult() { const t = AU.ctx.currentTime; tone(147, 0.6, 'sawtooth', 0.07, 4, t); tone(294, 0.6, 'triangle', 0.1, 2.5, t); noise(0.6, 0.1, 3200, t, null, 0.4); [587, 740, 880].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, 1, t + 0.42 + i * 0.03)); },
  boomB() { noise(0.6, 0.42, 220, 0, null, 0.45); noise(0.2, 0.3, 1200); tone(55, 0.55, 'triangle', 0.4, 0.4); tone(38, 0.6, 'sine', 0.34, 0.7); },
  engage() { const t = AU.ctx.currentTime; tone(196, 0.16, 'sawtooth', 0.1, 1, t); tone(294, 0.3, 'sawtooth', 0.11, 1, t + 0.13); tone(98, 0.4, 'triangle', 0.16, 1, t); noise(0.12, 0.14, 2400, t); },
  win() { const t = AU.ctx.currentTime; [523, 659, 784].forEach((f, i) => tone(f, 0.13, 'square', 0.1, 1, t + i * 0.09)); [784, 1047, 1319].forEach(f => tone(f, 0.5, 'triangle', 0.09, 1, t + 0.3)); tone(196, 0.5, 'triangle', 0.14, 1, t + 0.3); },
  turnA() { seq([587, 880], 0.07, 0.13, 'triangle', 0.09); },
  turnE() { seq([330, 220], 0.08, 0.16, 'sawtooth', 0.07); },
  step() { noise(0.035, 0.1, 700, 0, null, 0.9); },
  shoot() { tone(900, 0.08, 'triangle', 0.14, 0.4); noise(0.04, 0.1, 3000); },
  magic() { tone(500, 0.14, 'sine', 0.16, 2.2); },
  skill() { seq([330, 495], 0.06, 0.09, 'square', 0.1); },
  cast() { tone(180, 0.3, 'sawtooth', 0.08, 1.8); },
  boom() { noise(0.28, 0.34, 300, 0, null, 0.5); tone(80, 0.25, 'triangle', 0.3, 0.4); },
  frost() { tone(1400, 0.2, 'sine', 0.1, 0.5); noise(0.15, 0.1, 5000); },
  heal() { seq([660, 990], 0.08, 0.13, 'sine', 0.13); },
  buff() { seq([440, 660, 880], 0.07, 0.1, 'triangle', 0.12); },
  coin() { seq([1320, 1760], 0.05, 0.08, 'square', 0.08); },
  level() { seq([523, 659, 784, 1047], 0.09, 0.14, 'square', 0.12); },
  quest() { seq([659, 784, 988, 1319], 0.1, 0.16, 'triangle', 0.14); },
  hatch() { seq([784, 988, 1175, 1568, 1976], 0.07, 0.1, 'sine', 0.12); },
  die() { seq([392, 330, 262, 196], 0.14, 0.2, 'sawtooth', 0.1); },
  boss() { tone(70, 0.6, 'sawtooth', 0.2, 0.7); tone(105, 0.6, 'sawtooth', 0.12, 0.7); },
  tele() { tone(300, 0.25, 'sine', 0.12, 3); },
  swap() { tone(600, 0.06, 'square', 0.08, 1.5); },
  pet() { tone(1000, 0.06, 'triangle', 0.07, 0.6); },
  evo1() { const t = AU.ctx.currentTime; tone(196, 1.15, 'sawtooth', 0.05, 4, t); tone(392, 1.15, 'triangle', 0.08, 2, t); for (let i = 0; i < 9; i++) tone(660 + i * 70, 0.07, 'sine', 0.05, 1.3, t + 0.05 + i * 0.12); },      // 전직: 빛이 모이는 소리
  evo2() { const t = AU.ctx.currentTime; noise(0.5, 0.22, 1800, t, null, 0.4); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, 1, t + i * 0.07)); [523, 659, 784, 1047].forEach(f => tone(f, 1.3, 'sine', 0.07, 1, t + 0.46)); tone(131, 1.2, 'triangle', 0.16, 1, t + 0.46); },      // 전직: 터지는 팡파르
};
const _sfxAt = {};
let _sfxFrame = -1, _sfxName = '';      // 마지막으로 소리를 낸 프레임(타격 연출이 같은 프레임에 묶였는지 테스트가 본다)
function sfx(n) {
  _sfxFrame = W.frame; _sfxName = n;
  const a = AU.ctx; if (!a || a.state !== 'running' || (G.s && !G.s.opt.sfx)) return;
  const now = a.currentTime; if (_sfxAt[n] && now - _sfxAt[n] < 0.045) return; _sfxAt[n] = now;
  const f = SFX[n]; if (f) { try { f(); } catch (e) { } }
}
/* ---------- 배경 음악: 이 게임을 위해 새로 지은 네 곡. 피리(선율)·현(화음)·하프(분산화음)·베이스를 합성한다 ---------- */
const NOTE = { C: 48, D: 50, E: 52, F: 53, G: 55, A: 57, Bb: 58, B: 59 };
const H = -1;      // 앞 음을 이어서 끈다
const TRACKS = {
  town: {      // 해오름 마을 · 바장조 3박 왈츠
    bpm: 104, spb: 6, harp: 'waltz', ch: ['F', 'F', 'Dm', 'Dm', 'Bb', 'C', 'F', 'C', 'F', 'Am', 'Bb', 'F', 'Gm', 'C', 'F', 'F'],
    mel: [69, H, 72, H, 77, H, 77, H, H, 76, 74, H, 74, H, 77, H, 74, H, 72, H, H, H, 69, H, 70, H, 74, H, 77, H, 76, H, H, 74, 72, H, 72, H, 69, H, 72, H, 67, H, H, H, 0, 0,
      69, H, 72, H, 77, H, 76, H, H, 77, 76, H, 74, H, 70, H, 74, H, 72, H, H, H, 69, H, 70, H, 74, H, 79, H, 76, H, H, 74, 72, H, 77, H, H, H, H, H, 0, 0, 0, 0, 72, H]
  },
  field: {      // 사냥터 · 라장조, 가볍게 걷는 4박
    bpm: 112, spb: 8, pad: 1, harp: 'arp', perc: 'light', ch: ['D', 'D', 'G', 'A', 'Bm', 'G', 'D', 'A', 'D', 'D', 'G', 'A', 'Bm', 'G', 'A', 'D'],
    mel: [74, H, 78, H, 81, H, H, 78, 79, H, 78, H, 76, H, 74, H, 71, H, 74, H, 79, H, H, H, 76, H, H, 73, 76, H, H, H, 78, H, 78, 76, 74, H, 71, H, 74, H, H, 71, 67, H, H, H, 69, H, 74, H, 78, H, 76, 74, 76, H, H, H, H, H, 0, 0,
      74, H, 78, H, 81, H, H, 83, 81, H, 78, H, 74, H, 78, H, 79, H, H, 78, 79, H, 83, H, 81, H, H, H, 76, H, 78, 79, 78, H, 74, H, 71, H, 74, H, 79, H, 78, H, 76, H, 74, H, 73, H, 76, H, 81, H, 79, 76, 74, H, H, H, H, H, 0, 0]
  },
  dark: {      // 폐광·습지·성채 · 가단조, 느리고 비어 있게
    bpm: 76, spb: 8, pad: 1, harp: 'sparkle', ch: ['Am', 'Am', 'F', 'F', 'Dm', 'Dm', 'E', 'E'],
    mel: [69, H, H, H, 72, H, 76, H, 74, H, H, H, H, H, 72, 71, 72, H, H, H, 69, H, H, H, 0, 0, 65, H, 69, H, 72, H, 74, H, H, H, 77, H, 76, 74, 72, H, H, H, H, H, 0, 0, 71, H, H, H, 76, H, H, H, 80, H, H, H, H, H, 76, H]
  },
  boss: {      // 보스전 · 라단조, 몰아치는 4박
    bpm: 148, spb: 8, harp: 'stab', perc: 'drive', lead: 'brass', ch: ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Bb', 'A', 'Gm', 'Gm', 'Dm', 'Dm', 'Bb', 'C', 'A', 'A'],
    mel: [74, H, 74, 77, 81, H, 79, 77, 76, H, 74, H, 69, H, H, H, 70, H, 74, H, 77, H, 82, H, 79, H, 76, H, 72, H, 76, H, 74, H, 74, 77, 81, H, 84, H, 86, H, H, 84, 81, H, 77, H, 82, H, 81, 79, 77, H, 74, H, 73, H, 76, H, 81, H, H, H,
      79, H, 79, 82, 86, H, 82, 79, 77, H, 79, H, 82, H, H, H, 81, H, 77, H, 74, H, 77, H, 81, H, H, H, 74, H, H, H, 82, H, 82, 81, 79, H, 77, H, 76, H, 79, H, 84, H, 79, H, 81, H, H, 85, 88, H, 85, 81, 81, H, H, H, 0, 0, 69, 73]
  },
};
function vEnv(g, t, vol, att, dur, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + Math.max(att + .01, dur)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel); }
function vFlute(f, t, dur, vol, brass) {      // 선율: 사인 + 옅은 배음, 느린 어택과 떨림. brass 면 걸러낸 톱니파를 겹친다
  const a = AU.ctx, o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), g2 = a.createGain(), lfo = a.createOscillator(), lg = a.createGain(), end = t + dur + .3;
  o.type = 'sine'; o.frequency.value = f; o2.type = brass ? 'sawtooth' : 'triangle'; o2.frequency.value = brass ? f : f * 2; g2.gain.value = brass ? .3 : .13;
  lfo.frequency.value = 5.3; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .006, t + Math.min(.3, dur * .7)); lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
  vEnv(g, t, vol, brass ? .02 : .05, dur * .92, .16);
  if (brass) { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; o2.connect(lp); lp.connect(g2); } else o2.connect(g2);
  o.connect(g); g2.connect(g); g.connect(AU.bgmG);
  for (const n of [o, o2, lfo]) { n.start(t); n.stop(end); }
}
function vHarp(f, t, vol, len, type) {      // 뜯는 현: 빠르게 울리고 길게 잦아든다
  const a = AU.ctx, o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), g2 = a.createGain();
  o.type = type || 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2.005; g2.gain.value = .22;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(AU.bgmG); o.start(t); o2.start(t); o.stop(t + len + .05); o2.stop(t + len + .05);
}
function vPad(fs, t, dur, vol) {      // 현악 화음: 살짝 어긋난 톱니파를 어둡게 걸러 깐다
  const a = AU.ctx, lp = a.createBiquadFilter(), g = a.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1000; lp.Q.value = .4;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .25); g.gain.setValueAtTime(vol, t + Math.max(.3, dur - .15)); g.gain.linearRampToValueAtTime(0.0001, t + dur + .3);
  for (const f of fs) for (const det of [-6, 6]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + .35); }
  lp.connect(g); g.connect(AU.bgmG);
}
function vBass(f, t, dur, vol) {
  const a = AU.ctx, o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), g2 = a.createGain();
  o.type = 'sine'; o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f * 2; g2.gain.value = .3;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(AU.bgmG); o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
}
function vKick(t, vol) { const a = AU.ctx, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + .13); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .2); o.connect(g); g.connect(AU.bgmG); o.start(t); o.stop(t + .25); }
function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function bgmStop() { if (AU.timer) clearInterval(AU.timer); AU.timer = 0; AU.cur = null; }
function bgmPlay(name) {
  AU.want = name || null; if (!AU.ctx) return;
  if (!name || (G.s && !G.s.opt.bgm)) { bgmStop(); return; }
  if (AU.cur === name && AU.timer) return;
  bgmStop(); AU.cur = name; AU.step = 0; AU.next = AU.ctx.currentTime + 0.12; AU.timer = setInterval(bgmTick, 60);
}
function bgmTick() {
  const a = AU.ctx, tr = TRACKS[AU.cur]; if (!a || !tr || a.state !== 'running') return;
  const sd = 60 / tr.bpm / 2, spb = tr.spb, nb = tr.ch.length;
  if (AU.next < a.currentTime - 0.3) AU.next = a.currentTime + 0.05;
  while (AU.next < a.currentTime + 0.25) { bgmStep(tr, AU.step, AU.next); AU.step++; AU.next += sd; }
}
function bgmStep(tr, step, t) {      // 여덟분음표 한 칸에 울릴 소리를 모두 예약한다
  const sd = 60 / tr.bpm / 2, spb = tr.spb, nb = tr.ch.length;
  {
    const i = step % (nb * spb), bar = Math.floor(i / spb), s = i % spb, cn = tr.ch[bar], minor = cn.slice(-1) === 'm';
    const root = NOTE[minor ? cn.slice(0, -1) : cn], third = minor ? 3 : 4, r4 = root + 12;
    if (s === 0) {
      if (tr.pad) vPad([mtof(r4), mtof(r4 + third), mtof(r4 + 7)], t, spb * sd, .05);
      vBass(mtof(root - 12), t, sd * (spb === 6 ? 2.8 : 3.4), .5);
    } else if (spb === 8 && s === 4 && tr.harp !== 'stab') vBass(mtof(root - 5), t, sd * 3, .34);
    if (tr.harp === 'waltz') { if (s === 2 || s === 4) { vHarp(mtof(r4 + third), t, .15, 1.1); vHarp(mtof(r4 + 7), t, .13, 1.1); } }
    else if (tr.harp === 'arp') vHarp(mtof([r4, r4 + 7, r4 + 12, r4 + 7, r4 + 12 + third, r4 + 7, r4 + 12, r4 + 7][s]), t, s % 2 ? .07 : .1, .8);
    else if (tr.harp === 'sparkle') { if (bar % 2 === 0 && (s === 4 || s === 6)) vHarp(mtof(r4 + 24 + (s === 4 ? third : 7)), t, .1, 2); }
    else if (tr.harp === 'stab') { vHarp(mtof(root + (s % 2 ? 0 : -12)), t, .3, .2, 'sawtooth'); if (s % 2 === 0) { vHarp(mtof(r4 + third), t, .07, .16, 'sawtooth'); vHarp(mtof(r4 + 7), t, .07, .16, 'sawtooth'); } }
    if (tr.perc === 'light') { if (s === 2 || s === 6) noise(0.06, 0.09, 2600, t, AU.bgmG, 1.1); }
    else if (tr.perc === 'drive') { if (s === 0 || s === 4 || (s === 3 && bar % 2)) vKick(t, .55); if (s === 2 || s === 6) noise(0.09, 0.2, 1900, t, AU.bgmG, .9); noise(0.025, 0.05, 7000, t, AU.bgmG, 1.5); }
    const m = tr.mel[i];
    if (m > 0) { let n = 1; while (n < 16 && tr.mel[(i + n) % tr.mel.length] === H && (i + n) < nb * spb) n++; vFlute(mtof(m), t, n * sd * .96, tr.lead === 'brass' ? .26 : .3, tr.lead === 'brass'); }
  }
}

/* ---------- 저장 ---------- */
/* 저장 칸 셋. slot 이 지금 하는 모험의 칸이고, 칸마다 이 기기(loc)와 계정(cld, refs)에 따로 남는다. 첫 칸은 칸이 하나이던 때의 자리 그대로라 예전 저장이 1번이 된다 */
const SAVES = 3, SAVE = { slot: 0, loc: [null, null, null], cld: [null, null, null], refs: [null, null, null], ready: false, blocked: false, writing: false, last: 0, dirty: false, localOk: true };
const saveKey = i => SAVE_KEY + (i ? '.s' + (i + 1) : '');
function oldGearId(id) { const p = String(id).split('_'); if ((p[0] === 'w' || p[0] === 'a') && p.length === 3) p[2] = [0, 1, 1, 2, 2][+p[2]] || 0; return p.join('_'); }      // 예전 5단 장비 → 12단 체계
function migrate(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.cmd)) return null;
  const d = freshSave('지휘관', 'inf'), old = (s.v | 0) < 2, two = (s.v | 0) < 3;      // two: 장비가 세 칸이고 성장을 교관에게서 하던 때
  if (old) { s.map = 'town'; s.x = d.x; s.y = d.y; s.tips = {}; }
  for (const k in d) if (s[k] === undefined || s[k] === null && k !== 'egg') s[k] = d[k];
  s.cmd = s.cmd.filter(c => c && CLASSES[c.cls]).slice(0, ROSTER); if (!s.cmd.length) return null;
  for (const c of s.cmd) {
    c.name = String(c.name || '지휘관').slice(0, 8); c.lv = clamp(c.lv | 0, 1, MAXLV); c.tier = Math.min(clamp(c.tier | 0, 1, NT), tierForLv(c.lv));
    c.exp = Math.max(0, +c.exp || 0); if ((s.v | 0) < 7) { const q = c.lv; c.exp = Math.floor(c.exp * (5.5 + q * .7 + q * q * .0055) / ((s.v | 0) < 5 ? 4.5 + q * .32 + q * q * .002 : 5.5 + q * .5 + q * q * .004)); }      // 필요한 경험치가 늘었다: 막대가 차 있던 만큼은 그대로
    c.sp = Math.max(0, c.sp | 0); c.ai = (c.ai | 0) % 3; c.auto = !two && !!c.auto; if (two && c.lv > 1) c.free = 1;      // 저절로 나뉘어 있던 포인트를 한 번은 공짜로 돌려받게
   
    for (const k of ['sl', 'alt']) { const o = {}; if (c[k] && typeof c[k] === 'object') for (const b of CLASSES[c.cls].skills) { const v = clamp(c[k][b.id] | 0, 0, k === 'sl' ? b.max : 1); if (v) o[b.id] = v; } c[k] = o; }
    if (skSpent(c) > c.lv) c.sl = {}; if (c.bench) c.bench = 1; else delete c.bench;
    if (!c.st || typeof c.st !== 'object') c.st = Object.assign({}, CLASSES[c.cls].base);
    for (const k of ['str', 'dex', 'int', 'vit']) c.st[k] = Math.max(1, c.st[k] | 0);
    if (!c.eq || typeof c.eq !== 'object') c.eq = {};
    if (old) for (const sl of ['w', 'a']) { const it = c.eq[sl]; if (it && it.id) it.id = oldGearId(it.id); }
    if (two) c.eq.l = c.eq.c;
    c.eq = Object.fromEntries(SLOTS.map(sl => { const it = normGear(c.eq[sl]); return [sl, it && fits(sl, gearInfo(it.id)) ? it : null]; }));
    if (two) { const t = gearInfo((c.eq.a || c.eq.w || { id: 'a_heavy_0' }).id).tier; for (const sl of ['w', 'o', 'h', 'a', 'g', 'b']) if (!c.eq[sl]) c.eq[sl] = { id: slotId(c.cls, sl, sl === 'w' ? 0 : t), plus: 0 }; }      // 새로 생긴 칸은 입던 갑옷과 같은 등급으로 채워 준다
    c.hp = Math.max(0, +c.hp || 0); c.mp = Math.max(0, +c.mp || 0);
  }
  if (old && Array.isArray(s.gear)) for (const it of s.gear) if (it && it.id) it.id = oldGearId(it.id);
  s.gear = (Array.isArray(s.gear) ? s.gear : []).map(normGear).filter(Boolean);
  s.pets = (Array.isArray(s.pets) ? s.pets : []).filter(p => p && PETS[p.kind]).map(p => ({ kind: p.kind, lv: clamp(p.lv | 0, 1, PET_MAXLV), exp: Math.max(0, p.exp | 0) }));
  s.petActive = s.pets.length ? clamp(s.petActive | 0, -1, s.pets.length - 1) : -1;
  if (s.egg && !PETS[s.egg.kind]) s.egg = null;
  if (!ZONES[s.map] || ZONES[s.map].scn) s.map = 'town';
  s.active = clamp(s.active | 0, 0, s.cmd.length - 1); s.gold = Math.max(0, Math.floor(+s.gold || 0)); s.play = Math.max(0, +s.play || 0); s.kills = Math.max(0, s.kills | 0);
  if (!s.q || typeof s.q.i !== 'number') s.q = { i: 0, n: 0 };
  s.cmd[0].who = 'hero'; s.cmd.forEach((c, i) => { if (!i) delete c.sex; else if (c.sex !== 'f' && c.sex !== 'm') c.sex = c.who === 'girl' ? 'f' : 'm'; });      // 고르기 전부터 함께한 동료는 보던 모습 그대로
  delete s.cmd[0].bench; { let n = 0; for (const c of s.cmd) if (!c.bench && ++n > CREW) c.bench = 1; } if (s.cmd[s.active].bench) s.active = 0;
  for (const k of ['opt', 'tips', 'asks', 'flags', 'seen', 'inv', 'eggs', 'story']) if (!s[k] || typeof s[k] !== 'object') s[k] = d[k];
  for (const k in d.opt) if (s.opt[k] === undefined) s.opt[k] = d.opt[k];
  if ((s.v | 0) < 4 && s.q.i >= 4) s.q.i = s.q.i >= 15 ? 16 : s.q.i + 1;      // 퀘스트 둘(초원의 폭군, 밤을 먹는 자)이 사이에 끼었다
  if ((s.v | 0) < 4 && (s.seen.forest || s.flags.s1)) { s.flags.s0 = 1; s.story.pre_s0 = s.story.post_s0 = 1; }      // 이미 숲에 다니던 사람은 초원 보스에게 막히지 않게
  if ((s.v | 0) < 4 && s.cmd.length > 2 + s.cmd.filter(c => c.who === 'kai').length) s.hired = 1;
  for (const c of s.cmd) { if (!Array.isArray(c.web)) c.web = []; webClean(c, s); }
  s.v = 7;
  return s;
}
function serialize() {
  const s = G.s; W.units.forEach(syncCmd);
  if (W.ctrl && W.mode !== 'scn' && W.map) { s.x = W.ctrl.x; s.y = W.ctrl.y; }
  if (B.on && !B.scn) s.cmd.forEach(c => { if (c.hp <= 0) c.hp = 1; });      // 전투 도중에 닫아도 다시 열면 필드에서 이어진다
  s.savedAt = Date.now(); return s;
}
function loadLocal(i) { try { const t = localStorage.getItem(saveKey(i)) || (i ? null : localStorage.getItem(SAVE_KEY_OLD)); return t ? migrate(JSON.parse(t)) : null; } catch (e) { return null; } }
function readSlots() { SAVE.loc = SAVE.loc.map((old, i) => loadLocal(i) || (SAVE.localOk ? null : old)); }
function saveGame(force, localOnly) {
  if (!G.s || !G.started) return;
  serialize();
  try { localStorage.setItem(saveKey(SAVE.slot), JSON.stringify(G.s)); SAVE.localOk = true; } catch (e) { SAVE.localOk = false; }
  G.dirty = false; if (localOnly) return;
  SAVE.dirty = true; cloudPush(!!force);
}
function slotSave(i) { const a = SAVE.loc[i], b = SAVE.cld[i]; return a && b ? ((b.savedAt || 0) > (a.savedAt || 0) ? b : a) : a || b || null; }
function lastSlot() { let k = -1, t = -1; for (let i = 0; i < SAVES; i++) { const s = slotSave(i); if (s && (s.savedAt || 0) > t) { t = s.savedAt || 0; k = i; } } return k; }      // 가장 나중에 하던 칸
const freeSlot = () => SAVE.loc.findIndex((_, i) => !slotSave(i) && !(G.started && i === SAVE.slot));
function putSlot(i, s) {      // 지금 하는 칸이 아닌 곳에 기록을 적는다
  const t = JSON.stringify(s); try { localStorage.setItem(saveKey(i), t); } catch (e) { SAVE.localOk = false; } SAVE.loc[i] = migrate(JSON.parse(t));
  if (SAVE.refs[i] && SAVE.ready) { try { Promise.resolve(SAVE.refs[i].set({ v: 1, at: s.savedAt, lv: s.cmd[0].lv, json: t })).catch(() => { }); } catch (e) { } }
}
function dropSlot(i) {
  try { localStorage.removeItem(saveKey(i)); if (!i) localStorage.removeItem(SAVE_KEY_OLD); } catch (e) { } SAVE.loc[i] = SAVE.cld[i] = null;
  if (SAVE.refs[i] && SAVE.ready) { try { Promise.resolve(SAVE.refs[i].delete()).catch(() => { }); } catch (e) { } }
}
function loadSlot(i) {      // 하던 모험은 제 칸에 저장해 두고 넘어간다
  if (G.started) { saveGame(true); if (SAVE.dirty) putSlot(SAVE.slot, G.s); } readSlots(); const sv = slotSave(i); if (!sv) return; SAVE.slot = i; SAVE.dirty = false; SAVE.last = 0; continueGame(sv);
}
function saveStatusText() {
  let t = SAVE.localOk ? '20초마다, 그리고 지역을 옮길 때 이 기기의 ' + (SAVE.slot + 1) + '번 칸에 자동 저장됩니다.' : '이 브라우저에서는 저장소를 쓸 수 없어, 창을 닫으면 기록이 사라질 수 있습니다.';
  if (SAVE.refs[SAVE.slot] && SAVE.ready && !SAVE.blocked) t += ' 계정에도 함께 저장되어 다른 기기에서 이어 할 수 있습니다.';
  return t;
}
function cloudPush(force) {
  const at = SAVE.slot, ref = SAVE.refs[at]; if (!ref || !SAVE.ready || SAVE.blocked || SAVE.writing || !SAVE.dirty || !G.s || !G.started) return;
  const now = Date.now(); if (now - SAVE.last < (force ? 8000 : 45000)) return;
  SAVE.writing = true; SAVE.dirty = false; SAVE.last = now;
  const s = G.s;
  let p; try { p = ref.set({ v: 1, at: s.savedAt, lv: s.cmd[0].lv, json: JSON.stringify(s) }); } catch (e) { SAVE.writing = false; SAVE.refs[at] = null; return; }
  Promise.resolve(p).then(() => { SAVE.writing = false; }, e => {
    SAVE.writing = false; const code = e && e.code;
    if (code === 'unavailable' || code === 'resource_exhausted') SAVE.dirty = true; else SAVE.refs[at] = null;
  });
}
function cloudArrived(L) {      // 칸마다 하나씩, 없으면 null
  SAVE.cld = L; SAVE.ready = true;
  if (!G.started) { if (L.some(Boolean)) buildTitleMenu(); return; }
  const sv = L[SAVE.slot], cur = G.s, newer = sv && ((sv.savedAt || 0) > (cur.savedAt || 0) + 3000 || G.fresh);
  G.fresh = false;
  if (!newer) { SAVE.dirty = true; cloudPush(true); return; }
  SAVE.blocked = true;
  readSlots(); const c = sv.cmd[0], free = freeSlot();
  openModal({
    title: '저장된 모험이 있습니다', cls: 'small', noClose: true, body: () => h('div', null,
      h('p', null, '계정에 더 앞선 기록이 남아 있습니다.'), h('div', { class: 'note' }, c.name + ' · Lv.' + c.lv + ' ' + CLASSES[c.cls].tiers[c.tier - 1] + ' · ' + fmtTime(sv.play || 0)),
      h('p', { class: 'small muted' }, free < 0 ? '지금 진행을 이어 가면, 계정의 기록은 지금 것으로 바뀝니다.' : '지금 진행을 이어 가면, 지금 것은 ' + (free + 1) + '번 칸으로 옮기고 계정의 기록도 그대로 둡니다.'),
      h('div', { class: 'm-foot' }, h('button', { class: 'btn', onclick: () => { closeModal(); SAVE.blocked = false; if (free >= 0) { const was = SAVE.slot; SAVE.slot = free; putSlot(was, sv); } saveGame(true); } }, '지금 진행 유지'),
        h('button', { class: 'btn gold', onclick: () => { closeModal(); SAVE.blocked = false; continueGame(sv); } }, '그 기록 불러오기')))
  });
}
async function cloudInit() {
  try {
    if (!window.claude || typeof window.claude.use !== 'function') return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return;
    const uid = await user.id(); if (!uid) return;
    const one = i => new Promise(got => {      // 칸 하나의 기록을 한 번 읽는다
      const ref = db.doc('data/users/' + uid + '/save' + (i ? i + 1 : '')); let done = false, unsub = null; SAVE.refs[i] = ref;
      const stop = () => { if (unsub) { try { unsub(); } catch (e) { } unsub = null; } };
      unsub = ref.onSnapshot(snap => {
        if (done || (snap.metadata && snap.metadata.fromCache)) return;
        done = true; stop(); let sv = null; if (snap.exists) { try { sv = migrate(JSON.parse(snap.data().json)); } catch (e) { sv = null; } } got(sv);
      }, () => { done = true; SAVE.refs[i] = null; got(null); });
      if (done) stop();
    });
    const L = await Promise.all([0, 1, 2].map(i => one(i).catch(() => { SAVE.refs[i] = null; return null; }))); if (!SAVE.refs.some(Boolean)) return;
    try { cloudArrived(L); } catch (e) { console.error(e); }
  } catch (e) { SAVE.refs = [null, null, null]; }
}

/* ---------- 게임 시작·종료 ---------- */
function startGame(isNew) {
  HUD.pre = crew().flatMap(skLoad);
  while (UI.stack.length) { const M = UI.stack.pop(); M.wrap.remove(); }
  storyHide();
  G.paused = 0; $('title').hidden = true; $('hud').hidden = false; G.started = true; G.saveT = 0; W.auto = false;
  resize(); enterMap(G.s.map || 'town', G.s.x, G.s.y); questCheck(); hudDirty();
  if (isNew) { W.grace = 0; storyCheck(); }
  saveGame(true, !isNew);
}
function newGame(name, cls, slot) { SAVE.slot = slot || 0; SAVE.dirty = false; SAVE.last = 0; G.s = freshSave(name, cls); G.fresh = !SAVE.ready; UI.cr = null; startGame(true); }
function continueGame(sv) { G.s = migrate(JSON.parse(JSON.stringify(sv))); G.fresh = false; if (B.on) { B.on = false; uiBattle(false); } W.scn = null; W.units = []; startGame(false); }
function resetGame() { dropSlot(SAVE.slot); toTitle(); }      // 지금 하는 칸만 지운다
function toTitle() {
  while (UI.stack.length) { const M = UI.stack.pop(); M.wrap.remove(); }
  if (B.on) { B.on = false; uiBattle(false); } W.scn = null; G.started = false; G.paused = 0; G.s = null; W.map = null; W.units = []; W.ctrl = null; bgmStop(); showTitle();
}
function cycleCmd() {
  if (B.on) { if (B.phase === 'player' && !W.auto && !battleBusy() && !B.q.length) { bSelectNext(); sfx('ui'); } return; }
  const s = G.s, cur = W.ctrl ? W.ctrl.ci : s.active;
  for (let k = 1; k < s.cmd.length; k++) { const i = (cur + k) % s.cmd.length; if (s.cmd[i].hp > 0 && !s.cmd[i].bench) { setLeader(i); return; } }
}
/* ---------- 입력 ---------- */
const IN = { down: false, id: -1, sx: 0, sy: 0, lx: 0, ly: 0, t0: 0, hold: false, holdT: 0, keys: {}, npcLock: false, drag: false, kt: 0 };
function pickUnitAt(tx, ty) {      // 필드: 눌린 자리에서 가장 가까운 몬스터·사람
  let best = null, bd = 0.85;
  for (const u of W.units) {
    if (u.dead || u === W.ctrl || u.kind === 'cmd') continue;
    const big = u.spr && u.spr.big, d = Math.hypot(tx - (u.fx + 0.5), (ty - (u.fy + (big ? -0.2 : 0.3))) * 0.9) / (big ? 1.9 : 1);
    if (d < bd) { bd = d; best = u; }
  }
  return best;
}
function onTap(cx, cy) {
  if (!G.started || G.paused || !W.map) return;
  const p = screenToTile(cx, cy); if (W.map.fine && !B.on) { townTap(p.x, p.y); return; } const u = B.on ? pickBattle(p.x, p.y) : pickUnitAt(p.x, p.y);
  if (u) cmdTapUnit(u); else cmdTapTile(Math.floor(p.x), Math.floor(p.y));
}
function fieldSpace() {      // Space: 옆 사람과 대화하거나, 가까운 몬스터에게 다가가 전투
  const u = W.ctrl; if (!u || u.dead || B.on) return;
  if (W.map.fine) { const n = townNear(3.4); if (n) W.intent = { type: 'npc', npc: n }; return; }
  const n = W.units.find(v => v.kind === 'npc' && cheb(v.x, v.y, u.x, u.y) <= 1); if (n) { uiNpc(n.nid); return; }
  let best = null, bd = 8; for (const m of W.units) if (m.kind === 'mon' && !m.dead) { const d = cheb(m.x, m.y, u.x, u.y); if (d < bd) { bd = d; best = m; } }
  if (best) cmdTapUnit(best);
}
function battleSpace() {      // Space: 자기·주변 스킬 확정, 아니면 닿는 적 가운데 가장 약한 쪽을 공격
  if (!B.on || B.phase !== 'player' || W.auto || battleBusy() || B.q.length) return;
  const u = B.sel; if (!u || u.done) return;
  if (B.mode === 'skill') { if (/self|around/.test(B.sk.tgt)) bCast(u, B.sk, null); else if (B.skT && B.skT.length) bCast(u, B.sk, B.skT.slice().sort((a, b) => a.hp - b.hp)[0]); return; }
  const hl = B.hl; if (!hl) return;
  const t = (hl.now.length ? hl.now : hl.move).slice().sort((a, b) => a.hp - b.hp)[0]; if (t) battleTapUnit(t);
}
function inputUpdate(dt) {
  const K = IN.keys; let dx = 0, dy = 0;
  if (K.ArrowLeft || K.a) dx = -1; else if (K.ArrowRight || K.d) dx = 1; else if (K.ArrowUp || K.w) dy = -1; else if (K.ArrowDown || K.s) dy = 1;
  if (B.on) { IN.kt -= dt; if ((dx || dy) && IN.kt <= 0) { IN.kt = 0.17; bMoveKey(dx, dy); } else if (!dx && !dy) IN.kt = 0; return; }
  const u = W.ctrl; if (!u || u.dead) return;
  if (IN.down && !IN.two && performance.now() - IN.t0 > 260) {
    IN.hold = true; IN.holdT -= dt;
    if (IN.holdT <= 0) {
      IN.holdT = 0.12; const p = screenToTile(IN.lx, IN.ly), tx = Math.floor(p.x), ty = Math.floor(p.y);
      if (W.map.fine) W.intent = { type: 'move', X: p.x * 16, Y: p.y * 16 };
      else if (inMap(tx, ty) && (tx !== u.x || ty !== u.y)) { W.intent = { type: 'move', x: tx, y: ty }; if (W.auto) { W.auto = false; hudDirty(); } }
    }
  }
  if (W.map.fine) { dx = (K.ArrowRight || K.d ? 1 : 0) - (K.ArrowLeft || K.a ? 1 : 0); dy = (K.ArrowDown || K.s ? 1 : 0) - (K.ArrowUp || K.w ? 1 : 0); if (dx || dy) townKeys(u, dx, dy, dt); else { IN.npcLock = false; u.keyGo = 0; } return; }
  if (!dx && !dy) { IN.npcLock = false; return; }
  if (u.mv) return;
  const nx = u.x + dx, ny = u.y + dy, o = unitAt(nx, ny);
  if (o && o.kind === 'mon') { if (!W.intent || W.intent.target !== o) cmdTapUnit(o); }
  else if (o && o.kind === 'npc') { if (!IN.npcLock) { IN.npcLock = true; uiNpc(o.nid); } }
  else if (!(W.intent && W.intent.type === 'move' && W.intent.x === nx && W.intent.y === ny)) { if (dx) u.face = dx; W.intent = { type: 'move', x: nx, y: ny }; if (W.auto) { W.auto = false; hudDirty(); } }
}
function bindInput() {
  const cv = R.cv;
  cv.addEventListener('pointerdown', e => {
    auInit(); if (!G.started) return;
    B.endLeft = B.endMax;      // 화면에 손을 대면 저절로 넘어가는 시간을 다시 센다
    if (IN.down && e.pointerId !== IN.id && W.map && W.map.fine && !B.on) { IN.two = { id: e.pointerId, x: e.clientX, y: e.clientY, d: Math.max(20, Math.hypot(e.clientX - IN.lx, e.clientY - IN.ly)), z: townZ() }; IN.hold = true; IN.drag = true; W.intent = null; if (W.ctrl) W.ctrl.way = null; e.preventDefault(); return; }      // 마을에서 두 손가락: 화면을 넓히고 좁힌다
    IN.down = true; IN.id = e.pointerId; IN.sx = IN.lx = e.clientX; IN.sy = IN.ly = e.clientY; IN.t0 = performance.now(); IN.hold = false; IN.holdT = 0; IN.drag = false;
    try { cv.setPointerCapture(e.pointerId); } catch (_) { }
    e.preventDefault();
  });
  cv.addEventListener('pointermove', e => {
    if (IN.two && IN.down) { if (e.pointerId === IN.two.id) { IN.two.x = e.clientX; IN.two.y = e.clientY; } else if (e.pointerId === IN.id) { IN.lx = e.clientX; IN.ly = e.clientY; } townZoom(IN.two.z * Math.hypot(IN.two.x - IN.lx, IN.two.y - IN.ly) / IN.two.d); return; }
    if (!IN.down || e.pointerId !== IN.id) return;
    if (B.on) {      // 전투 중 끌기: 전장이 화면보다 클 때 둘러본다
      if (!IN.drag && Math.hypot(e.clientX - IN.sx, e.clientY - IN.sy) > 12) IN.drag = true;
      if (IN.drag) { const k = R.dpr / R.S; ISO.pan.x -= (e.clientX - IN.lx) * k; ISO.pan.y -= (e.clientY - IN.ly) * k; B.focus = null; }
    }
    IN.lx = e.clientX; IN.ly = e.clientY;
  });
  cv.addEventListener('pointerup', e => { if (IN.two) { if (e.pointerId === IN.id || e.pointerId === IN.two.id) { IN.two = null; IN.down = IN.hold = IN.drag = false; } return; } if (!IN.down || e.pointerId !== IN.id) return; IN.down = false; if (!IN.hold && !IN.drag) onTap(e.clientX, e.clientY); IN.hold = false; IN.drag = false; });
  cv.addEventListener('pointercancel', () => { IN.down = false; IN.hold = false; IN.two = null; });
  cv.addEventListener('wheel', e => { if (!G.started || !W.map || !W.map.fine || B.on || UI.stack.length) return; e.preventDefault(); townZoom(townZ() * Math.exp(-e.deltaY * .0012)); }, { passive: false });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  $('evo').addEventListener('pointerdown', e => { evoClose(); e.preventDefault(); });
  $('story').addEventListener('click', e => { auInit(); if (e.target.id === 'st-skip') storyEnd(); else storyNext(); });
  window.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') { if (e.key === 'Enter') e.target.blur(); return; }
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; auInit();
    if (EVO.on) { if (k === 'Enter' || k === ' ' || k === 'Escape') evoClose(); e.preventDefault(); return; }      // 전직 연출 중에는 넘기기만 받는다
    if (STY.on && !UI.stack.length) { if (k === 'Enter' || k === ' ' || k === 'ArrowRight') { if (!e.repeat) storyNext(); } else if (k === 'Escape') storyEnd(); e.preventDefault(); return; }
    if (k === 'Escape') { if (UI.stack.length) { if (!UI.stack[UI.stack.length - 1].o.noClose) closeModal(); } else if (B.on && B.mode === 'skill') bCancel(); else if (G.started) openMenu('cmd'); e.preventDefault(); return; }
    if (!G.started || UI.stack.length) return;
    if (k.startsWith('Arrow') || k === ' ' || k === 'Tab') e.preventDefault();
    const was = IN.keys[k]; IN.keys[k] = true; if (was || e.repeat) return;
    const mk = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] }[k];
    if (mk && B.on) { bMoveKey(mk[0], mk[1]); IN.kt = 0.26; return; }      // 전투에서는 누르는 순간 한 칸, 누르고 있으면 이어서
    if (k === ' ') { if (B.on) battleSpace(); else fieldSpace(); }
    else if (k === 'Enter') { if (B.on) bEndTurn(); else fieldSpace(); }
    else if (W.map.fine && !B.on && k >= '1' && k <= '9') townVisit(townPlaces()[+k - 1]); else if (k >= '1' && k <= '9') bSkill(+k - 1); else if (k === '0') bBasic();
    else if (k === 'z') bUndo(); else if (k === 'x') bWait();
    else if (k === 'q') usePotion('hp'); else if (k === 'e') usePotion('mp'); else if (k === 'f') toggleAuto();
    else if (k === 'm' || k === 'c') openMenu('cmd'); else if (k === 'i') openMenu('bag'); else if (k === 'Tab') cycleCmd();
  });
  window.addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; IN.keys[k] = false; });
  window.addEventListener('blur', () => { IN.keys = {}; IN.down = false; IN.two = null; });
  window.addEventListener('resize', () => { resize(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { IN.keys = {}; IN.down = false; if (G.started) saveGame(true); if (AU.ctx) auState(false); }
    else { _last = 0; if (AU.ctx) auState(true); }
  });
  window.addEventListener('pagehide', () => { if (G.started) saveGame(true); });
}

/* ---------- 루프 ---------- */
let _last = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const now = ts || performance.now(), hold = held(), menu = UI.stack.length; if (now - _last < (hold ? 60 : (menu ? 30 : 10.5))) return;      // 120Hz 화면에서도 초당 60장까지만. 메뉴 뒤에서 싸우는 장면은 30장쯤, 멈춰 선 장면은 16장만 그린다
  let dt = _last ? (now - _last) / 1000 : 0.016; _last = now; if (!hold && !menu) quality(dt);
  if (!(dt > 0)) dt = 0.016; if (dt > 0.1) dt = 0.1;
  bannerTick(dt); R.dt = dt; R.time += dt;
  if (!G.started || !W.map) return;
  if (G.paused) IN.keys = {};
  if (!hold) {
    inputUpdate(dt);
    for (let i = 0, n = (G.speed || 1) * ((B.on || W.auto) && G.s.opt.fast ? 2 : 1); i < n; i++) worldUpdate(dt);
    G.s.play += dt; G.saveT += dt;
    if (G.saveT > 20) { G.saveT = 0; if (G.dirty) saveGame(); else cloudPush(false); }
    if (!G.paused && !growCheck()) storyCheck();
  }
  menuTick(dt); render(); hudUpdate(dt);
}
const QCAP = [2, 1.5, 1.25, 1], QKEY = 'neocrown_q';
function quality(dt) {      // 1초 평균이 세 번 이어서 초당 45장 아래면 해상도를 한 단계 낮추고, 셋째 단계부터는 흩날리는 조각도 줄인다
  if (dt > .25 || R.q >= QCAP.length - 1) { R.qn = R.qt = 0; return; }
  R.qn++; R.qt += dt; if (R.qt < 1) return;
  R.bad = R.qt / R.qn > 1 / 45 ? R.bad + 1 : 0; R.qn = R.qt = 0; if (R.bad > 2) { R.bad = 0; setQuality(R.q + 1); }
}
function setQuality(q) { R.q = q; R.cap = QCAP[q]; resize(); try { localStorage.setItem(QKEY, q); } catch (e) { } }

const FONT_SRC = [['jua', 400, 'Jua'], ['gowun-batang', 700, 'Gowun Batang']];      // 숫자·로고용 주아, 창 제목·단추용 고운바탕. 화면을 막지 않게 뒤늦게 붙이고, 없으면 기기 글꼴로 나온다
let _fontAsked = false;
function loadFont() {
  if (_fontAsked) return; _fontAsked = true;
  try {
    if (document.fonts) document.fonts.onloadingdone = () => _txt.clear();
    for (const [pkg, wt, name] of FONT_SRC) {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/npm/@fontsource/' + pkg + '@6.0.0/' + wt + '.css';
      l.onload = () => { try { const p = document.fonts.load(wt + ' 16px "' + name + '"', 'NeoCrown 전직 승리 0123456789'); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
      document.head.append(l);
    }
  } catch (e) { }
}
function boot(d) {
  R.cv = $('cv');
  document.documentElement.dataset.gfx = 'soft';
  try { FEEL.calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { }      // 움직임 줄이기를 켠 기기: 흔들림·멈춤·느린 화면 없이
  G.spr = buildSoftSprites();
  try { R.q = clamp((localStorage.getItem(QKEY) | 0) - 1, 0, QCAP.length - 1); } catch (e) { }      // 지난번보다 한 단계 좋은 화질로 시작해 본다: 한때 느렸다고 내내 흐려지지 않게
  R.cap = QCAP[R.q];
  R.keys = !!(window.matchMedia && window.matchMedia('(hover:hover)').matches); hudInit(); resize(); bindInput(); R.cv.addEventListener('contextrestored', resize);      // 그래픽 장치가 초기화된 뒤에도 이어서 그린다
  readSlots(); cloudInit();
  loadFont();
  let sv = null; try { if (d && d.save) sv = migrate(JSON.parse(d.save)); } catch (e) { sv = null; }
  if (sv) { G.s = sv; SAVE.slot = clamp(d.slot | 0, 0, SAVES - 1); startGame(false); } else showTitle();
  requestAnimationFrame(frame);
}
{
  const hot = window.claude && window.claude.hot;
  try { if (hot && hot.snapshot) hot.snapshot(() => ({ save: (G.started && G.s) ? JSON.stringify(serialize()) : null, slot: SAVE.slot })); } catch (e) { }
  const start = d => { let s = null; try { s = d && d.save ? JSON.parse(d.save) : (readSlots(), slotSave(Math.max(0, lastSlot()))); } catch (e) { } const art = artLoad(s); if (d && d.save) art.then(() => boot(d)); else boot(d); };      // 첫 화면은 기다리지 않고 바로, 하던 판으로 곧장 돌아갈 때만 그림을 기다린다
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
}
