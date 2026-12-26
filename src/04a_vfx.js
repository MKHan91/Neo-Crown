/* ================= 04a vfx · 스킬이 눈에 보이는 모습 =================
   여기서는 "무엇을 언제 어디에" 만 정한다. 실제로 그리는 것은 05b_vfxdraw 의 VD[이름].
   vxCast 시전 · vxSelf 나와 아군에게 거는 것 · vxHit 적에게 닿는 것(닿기까지의 초를 돌려준다) · vxLand 날아간 것이 맞은 자리 · vxFoe 적이 예고한 기술 */
const V = (type, x, y, o) => fx('v' + type, x, y, o);
const rnd = (a, b) => a + Math.random() * (b - a);
function vFlash(col, a, dur) { if (flashOn()) FEEL.tint = { col, a, t: 0, dur: dur || .24 }; }      // 화면 전체의 번쩍임. '타격 때 번쩍임'을 끄면 나오지 않는다
function vHold(t) { addTimer(t, () => { }); }      // 효과가 끝날 때까지 다음 행동을 기다리게 한다
function vPart(x, y, n, kind, cols, o) {      // 흩날리는 조각. o: up 위로 · out 바깥으로 · spread 흩어진 너비(칸)
  o = Object.assign({ up: 1, out: 1, spread: .8, r: 1.4, dur: .7, g: 0 }, o); cols = [].concat(cols);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = rnd(.3, 1) * o.out; part({ x: x + .5 + rnd(-.5, .5) * o.spread, y: y + .4 + rnd(-.5, .5) * o.spread * .7, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - rnd(.5, 1.6) * o.up, g: o.g, r: o.r * rnd(.7, 1.3), dur: o.dur * rnd(.7, 1.3), col: cols[i % cols.length], kind, rot: Math.random() * 6.28 }); }
}
function vBoom(x, y, el, s, delay) {      // 속성에 맞는 폭발. s 는 크기(1 = 한 칸 남짓)
  const E = EL[el], o = { delay: delay || 0 }, d = delay || 0;
  if (el === 'ice') { V('ice', x, y, { ...o, dur: .85, s }); V('star', x, y, { ...o, dur: .34, r: 17 * s, n: 12, col: E[1] }); }
  else if (el === 'fire') { V('boom', x, y, { ...o, dur: .62, r: 15 * s, col: E[0], col2: E[1], smoke: 1 }); V('crack', x, y, { ...o, dur: 1.5, r: 13 * s, col: E[1], under: 1 }); }
  else if (el === 'bolt') { V('bolt', x, y, { ...o, dur: .34, h: 110, w: 1 + s * .5, col: E[1] }); V('star', x, y, { ...o, dur: .3, r: 15 * s, n: 11, col: E[1] }); }
  else if (el === 'holy') { V('pillar', x, y, { ...o, dur: .6, h: 100, w: 6 * s, col: '#ffffff', col2: E[1] }); V('star', x, y, { ...o, dur: .4, r: 17 * s, n: 8, col: E[1] }); }
  else if (el === 'earth') { V('crack', x, y, { ...o, dur: 1.5, r: 16 * s, col: '#d05a2a', under: 1 }); V('rocks', x, y, { ...o, dur: .7, r: 13 * s, col: '#a08a70' }); }
  else if (el === 'heart') V('sigil', x, y, { ...o, dur: .8, g: 'heart', s: 1.2 * s, el });
  else V('star', x, y, { ...o, dur: .36, r: 17 * s, n: 13, col: E[1] });
  V('shock', x, y, { ...o, dur: .42, r: 17 * s, col: E[1] });
  if (d) addTimer(d, () => vBits(x, y, el, Math.round(6 * s))); else vBits(x, y, el, Math.round(6 * s));
}
function vBits(x, y, el, n) {
  const E = EL[el];
  if (el === 'fire') vPart(x, y, n, 'ember', E, { up: 2.4, out: 1.6, dur: .9 }); else if (el === 'ice') vPart(x, y, n, 'flake', ['#ffffff', E[1]], { up: .6, out: 2.4, r: 1.7 });
  else if (el === 'heart') vPart(x, y, n, 'heart', E, { up: 1.6, out: 1.4, r: 2.2, dur: 1 }); else if (el === 'wind' || el === 'steel') vPart(x, y, n, 'glow', E, { up: .8, out: 3 });
  else if (el === 'poison') vPart(x, y, n, 'bub', E, { up: 1.6, out: 1, r: 2, dur: 1 }); else if (el === 'earth') { dust(x, y, n); vPart(x, y, n, 'shard', '#b59a78', { up: 4, out: 2, g: 14, r: 1.4 }); }
  else if (el === 'holy') vPart(x, y, n, 'feather', ['#ffffff', E[1]], { up: .5, out: 1.8, r: 2.2, dur: 1.2, g: 1 }); else vPart(x, y, n, 'glow', E, { up: 1.2, out: 2 });
}
const vEach = (ts, p, f) => { const L = ts.filter(() => Math.random() < p); (L.length ? L : ts.slice(0, 1)).forEach(f); };
function vEnd(u, ts) { return ts[ts.length - 1] || { x: u.x + u.face, y: u.y }; }

/* ---------- 시전: 발밑의 마법진과 모여드는 기운 ---------- */
function vxCast(u, sk, big) {
  const E = EL[sk.el], magic = u.dtype !== 'phys' || sk.tgt === 'self' || sk.tgt === 'tile', d = big ? .8 : .5;
  V('circle', u.x, u.y, { dur: d + .25, r: big ? 30 : (magic ? 19 : 14), col: E[1], u, under: 1, runes: magic || big });
  fx('gather', u.x, u.y, { dur: big ? .66 : .36, u, col: E[0] }); vPart(u.x, u.y, big ? 16 : 8, 'glow', E, { up: 2.2, out: .5, spread: big ? 2.4 : 1.4 });
  if (big) { FEEL.night = .85; V('rays', u.x, u.y, { dur: .75, r: 46, col: E[1], u }); addTrauma(.12); }
}
/* ---------- 나와 아군에게 ---------- */
const BUFF_FX = {      // 걸리는 순간의 모습. 걸려 있는 동안 몸에 남는 것은 05b 의 AURA
  guard: a => { V('dome', a.x, a.y, { dur: .55, r: 22, col: '#8fb8ff', u: a }); V('star', a.x, a.y, { dur: .4, r: 24, n: 10, col: '#8fb8ff', u: a }); },
  rage: a => { V('wings', a.x, a.y, { dur: .95, s: 1.5, col: '#ff5a2a', col2: '#ffd27a', u: a, fire: 1 }); V('star', a.x, a.y, { dur: .5, r: 30, n: 14, col: '#ff5a2a', u: a }); vPart(a.x, a.y, 14, 'ember', ['#ffd27a', '#ff5a2a'], { up: 3.4, out: 2 }); },
  mguard: a => { V('gem', a.x, a.y, { dur: .7, s: 1.7, col: '#ffd83a', u: a }); V('star', a.x, a.y, { dur: .45, r: 24, n: 8, col: '#ffe07a', u: a }); },
  awake: a => { V('wings', a.x, a.y, { dur: 1.1, s: 1.7, col: '#ffd83a', col2: '#ffffff', u: a }); V('pillar', a.x, a.y, { dur: .8, h: 110, w: 11, col: '#fffbe0', col2: '#ffc83a', u: a }); V('shock', a.x, a.y, { dur: .6, r: 40, col: '#ffd83a' }); },
  clone: a => { for (const q of [-1, 1]) V('ghost', a.x, a.y, { dur: .55, u: a, x2: a.x + q * 1.1, y2: a.y - .2, col: '#cfe8ff' }); },
  bless: a => { V('fall', a.x, a.y, { dur: .9, shape: 'sword', s: 1.3, h: 60, col: '#fff2a8', u: a }); V('pillar', a.x, a.y, { dur: .6, h: 90, w: 6, col: '#ffffff', col2: '#ffe07a', u: a }); },
  thunder: a => { for (let i = 0; i < 3; i++) V('bolt', a.x, a.y, { dur: .28, delay: i * .1, h: 90, w: 1.3, col: '#ffd83a', u: a }); },
  mana: a => { ['#ff8a3c', '#6fc8ff', '#c9823a', '#8fffd0'].forEach((c, i) => V('orbit', a.x, a.y, { dur: .8, col: c, u: a, a0: i * 1.571 })); },
  haste: a => { V('wings', a.x, a.y, { dur: .8, s: 1.1, col: '#8ffff0', col2: '#ffffff', u: a }); },
  stone: a => { V('rocks', a.x, a.y, { dur: .6, r: 16, col: '#b59a78', u: a, inn: 1 }); }, icearm: a => { V('ice', a.x, a.y, { dur: .7, s: 1.1, u: a }); }, firearm: a => { V('pillar', a.x, a.y, { dur: .6, h: 46, w: 11, col: '#ffd27a', col2: '#ff6a2a', flame: 1, u: a }); },
  mnull: a => { V('dome', a.x, a.y, { dur: .7, r: 24, col: '#ffffff', u: a }); V('gem', a.x, a.y, { dur: .6, s: 1.5, col: '#ffffff', u: a }); }
};
function vxSelf(u, who, sk) {
  const E = EL[sk.el];
  for (const a of who) {
    if (sk.hp || sk.id === 'h_sacrifice') {      // 회복: 빛기둥과 떠오르는 십자
      V('pillar', a.x, a.y, { dur: .85, h: 84, w: 10, col: '#ffffff', col2: sk.id === 'cure' ? '#8fffc0' : '#fff0a0', u: a, soft: 1 }); V('circle', a.x, a.y, { dur: .9, r: 15, col: '#fff0a0', u: a, under: 1 });
      vPart(a.x, a.y, 9, 'plus', ['#a8ffb8', '#ffffff'], { up: 1.8, out: .5, r: 1.8, dur: 1 }); if (/angel|sanct/.test(sk.id)) { vPart(a.x, a.y - 2, 8, 'feather', '#ffffff', { up: -.6, out: 1, r: 2.6, dur: 1.4 }); V('wings', a.x, a.y, { dur: .9, s: 1.1, col: '#ffffff', col2: '#ffe9a0', u: a }); }
      if (sk.id === 'cure') vPart(a.x, a.y, 7, 'leaf', ['#8fffc0', '#d8ffb0'], { up: 1.2, out: 1.6, r: 2.2, dur: 1.1 }); continue;
    }
    if (sk.tgt === 'tile') { V('pillar', a.x, a.y, { dur: .5, h: 90, w: 8, col: '#ffffff', col2: E[1] }); V('circle', a.x, a.y, { dur: .6, r: 17, col: E[1], under: 1, runes: 1 }); V('star', a.x, a.y, { dur: .35, r: 20, n: 10, col: E[1] }); continue; }
    if (sk.id === 'quick') { V('clock', a.x, a.y, { dur: .9, r: 21, col: '#ffd83a', u: a }); vPart(a.x, a.y, 8, 'glow', E, { up: 2 }); continue; }
    if (BUFF_FX[sk.buff]) BUFF_FX[sk.buff](a); else { V('pillar', a.x, a.y, { dur: .6, h: 70, w: 8, col: E[0], col2: E[1], u: a, soft: 1 }); V('shock', a.x, a.y, { dur: .5, r: 24, col: E[1] }); }
    if (sk.chg) for (let i = 0; i < 5; i++) V('bolt', a.x + rnd(-2, 2), a.y - rnd(1, 3), { dur: .3, delay: i * .05, x2: a.x, y2: a.y - .4, w: .9, col: '#ffd83a' });
    if (sk.id === 'i_blood' || sk.id === 'p_boil') vPart(a.x, a.y, 14, 'ember', ['#ff7a7a', '#c01a2a'], { up: 2.6, out: 1.4, r: 1.8 });
    V('sigil', a.x, a.y - 1.2, { dur: 1, g: sk.ic, s: 1, el: sk.el, u: a });
  }
  if (sk.tier >= 9 || who.length > 1) { V('shock', u.x, u.y, { dur: .7, r: 22 + 16 * (sk.range || 2), col: E[1] }); vFlash(E[0], .22, .3); }
  if (sk.id === 'sanctuary') V('circle', u.x, u.y, { dur: 1.2, r: 74, col: '#ffe07a', under: 1, runes: 1 });
  FEEL.night = Math.max(FEEL.night, .75); sfx('buff'); vHold(.4);
}
/* ---------- 적에게: 스킬마다 하나씩 ---------- */
function vThrow(u, t, shape, el, s) { const d = Math.max(.14, Math.hypot(t.x - u.x, t.y - u.y) * .05); V('throw', u.x, u.y, { dur: d, x2: t.x, y2: t.y, shape, s: s || 1, col: EL[el][1], col2: EL[el][0] }); return d; }
function vStabs(u, t, n, el, gap) { for (let h = 0; h < n; h++) { V('streak', u.x, u.y, { dur: .2, delay: h * gap, x2: t.x, y2: t.y, j: h, col: EL[el][1] }); V('star', t.x + rnd(-.25, .25), t.y + rnd(-.35, .1), { dur: .26, delay: h * gap + .05, r: rnd(11, 16), n: 9, col: EL[el][1] }); } return .06; }
function vFalls(ts, p, shape, el, s, spread, blast) { vEach(ts, p, q => { const d = Math.random() * spread, w = shape === 'arrow' ? .42 : .12; V('fall', q.x + rnd(-w, w), q.y + rnd(-w, w), { dur: shape === 'arrow' ? .6 : .95, delay: d, shape, s, h: 90, col: EL[el][1], col2: EL[el][0] }); if (blast) vBoom(q.x, q.y, el, blast, d + .24); }); return .26 + spread * .5; }
function vSlash(t, u, el, s, two) { V('slash', t.x, t.y, { dur: .34, r: 17 * s, col: EL[el][1], a: u.face > 0 ? -.5 : 3.64, dir: u.face }); if (two) V('slash', t.x, t.y, { dur: .34, delay: .14, r: 17 * s, col: EL[el][1], a: u.face > 0 ? .7 : 2.44, dir: -u.face }); }
function vBolts(ts, n, el, span, s) { for (let i = 0; i < n; i++) { const q = ts[Math.floor(Math.random() * ts.length)]; if (!q) return; V('bolt', q.x, q.y, { dur: .3, delay: Math.random() * span, h: 120, w: s || 1.2, col: EL[el][1] }); V('star', q.x, q.y, { dur: .26, delay: Math.random() * span, r: 13, n: 9, col: EL[el][1] }); } }
const VX = {
  // 보병
  smash(u, t) { V('pillar', t.x, t.y, { dur: .55, h: 120, w: 10, col: '#ffe08a', col2: '#ff5a1a', flame: 1, drop: 1 }); vBoom(t.x, t.y, 'fire', 1.25, .15); vSlash(t, u, 'fire', 1.1); vFlash('#ffb060', .22); return .17; },
  kiai(u) { for (let i = 0; i < 4; i++) V('shock', u.x, u.y, { dur: .5, delay: i * .08, r: 46, col: i % 2 ? '#ffffff' : '#8fb8ff', w: 3 }); V('star', u.x, u.y, { dur: .5, r: 46, n: 16, col: '#8fb8ff' }); vPart(u.x, u.y, 12, 'shard', '#d9d2c4', { up: 4, out: 5, g: 12 }); return .1; },
  laststand(u, t, sk, ts) { ts.forEach((p, i) => { V('pillar', p.x, p.y, { dur: .5, delay: .035 * i, h: 58, w: 9, col: '#ffe08a', col2: '#ff4a1a', flame: 1 }); vBoom(p.x, p.y, 'fire', 1.05, .035 * i + .04); }); vFlash('#ff8a4a', .3); return .06; },
  whirl(u, t, sk) { V('spin', u.x, u.y, { dur: .7, r: 26, col: '#8ff0ff', u, turns: 2.6 }); V('shock', u.x, u.y, { dur: .5, r: 32, col: '#8ff0ff' }); vPart(u.x, u.y, 14, 'glow', EL.wind, { out: 5, up: 1 }); return .14; },
  sonic(u, t, sk, ts) { const e = vEnd(u, ts); vSlash(u, u, 'steel', 1.2); for (let i = 0; i < 2; i++) V('wave', u.x, u.y, { dur: .035 * ts.length + .16, delay: i * .07, x2: e.x, y2: e.y, s: 1.5 - i * .4, col: '#8fb8ff' }); return .05; },
  ram(u, t) { V('cone', u.x, u.y, { dur: .34, x2: t.x, y2: t.y, col: '#bff0ff' }); vBoom(t.x, t.y, 'steel', 1.5, .1); dust(t.x, t.y, 8); return .12; },
  soulcrash(u, t, sk, ts) { FEEL.night = .8; vFalls(ts, .6, 'sword', 'fire', 1.25, .26, .8); V('fall', u.x, u.y, { dur: 1.1, shape: 'sword', s: 2, h: 120, col: '#ff6a2a', col2: '#ffe08a' }); V('crack', u.x, u.y, { dur: 1.8, r: 46, col: '#ff5a1a', under: 1 }); V('shock', u.x, u.y, { dur: .6, delay: .26, r: 48, col: '#ff8a3c' }); vFlash('#ff9a4a', .35, .4); return .34; },
  dawnblade(u, t, sk, ts) { const e = vEnd(u, ts); V('beam', u.x, u.y, { dur: .5, x2: e.x, y2: e.y, w: 15, col: '#8ff0e0' }); ts.forEach((p, i) => { V('hoop', p.x, p.y, { dur: .4, delay: .035 * i, r: 15, col: '#e6fff6', ang: Math.atan2(e.y - u.y, e.x - u.x) }); if (i % 2) V('star', p.x, p.y, { dur: .34, delay: .035 * i, r: 18, n: 11, col: '#6fe0c0' }); }); vFlash('#d8fff4', .3); return .08; },
  thunderblade(u, t, sk, ts) { FEEL.night = .85; V('spin', u.x, u.y, { dur: .85, r: 52, col: '#ffd83a', u, turns: 3 }); V('spin', u.x, u.y, { dur: .85, r: 34, col: '#ffffff', u, turns: -2.4 }); vBolts(ts, 14, 'bolt', .45, 1.5); V('crack', u.x, u.y, { dur: 1.7, r: 52, col: '#ffd83a', under: 1 }); V('shock', u.x, u.y, { dur: .6, r: 62, col: '#ffe98a' }); vFlash('#fff6c0', .4, .4); return .24; },
  i_blow(u, t) { vSlash(t, u, 'steel', 1.3); vBoom(t.x, t.y, 'steel', 1.1, .05); return .06; },
  i_twin(u, t) { vSlash(t, u, 'steel', 1.15, 1); return .05; },
  i_stun(u, t) { vSlash(t, u, 'bolt', 1.1); V('star', t.x, t.y, { dur: .45, r: 24, n: 12, col: '#ffd83a' }); V('sigil', t.x, t.y - 1, { dur: .9, delay: .1, g: 'star', s: 1, el: 'bolt' }); return .06; },
  i_bash(u, t) { V('cone', u.x, u.y, { dur: .3, x2: t.x, y2: t.y, col: '#ffe0a8' }); vBoom(t.x, t.y, 'earth', 1.2, .06); return .07; },
  i_storm(u, t, sk) { for (let i = 0; i < 4; i++) V('tornado', u.x, u.y, { dur: .85, delay: .05 * i, h: 50, w: 13, col: '#8ff0d8', x2: u.x + Math.cos(i * 1.571 + .6) * 2.1, y2: u.y + Math.sin(i * 1.571 + .6) * 1.7 }); V('spin', u.x, u.y, { dur: .9, r: 42, col: '#6fe0c0', u, turns: 3.4 }); return .16; },
  // 창병
  twin(u, t, sk, ts) { const e = vEnd(u, ts); return vStabs(u, e, sk.hits * 2, 'ice', .09); },
  feint(u, t, sk, ts) { const e = vEnd(u, ts); for (let i = 0; i < 3; i++) V('ghost', u.x, u.y, { dur: .5, delay: i * .05, u, x2: u.x + (e.x - u.x) * (.4 + i * .3), y2: u.y + (e.y - u.y) * (.4 + i * .3), col: '#c08aff' }); V('streak', u.x, u.y, { dur: .3, x2: e.x, y2: e.y, j: 1, col: '#a05aff' }); ts.forEach((p, i) => V('star', p.x, p.y, { dur: .3, delay: .035 * i, r: 14, n: 9, col: '#a05aff' })); return .08; },
  storm(u) { V('spin', u.x, u.y, { dur: .75, r: 38, col: '#8ff0c0', u, turns: 2.8 }); V('tornado', u.x, u.y, { dur: .75, h: 60, w: 20, col: '#b8ffe0' }); V('shock', u.x, u.y, { dur: .5, r: 44, col: '#8ff0c0' }); dust(u.x, u.y, 10); return .14; },
  disarm(u, t) { vStabs(u, t, 1, 'steel', .1); vSlash(t, u, 'steel', 1.1); V('sigil', t.x, t.y - 1, { dur: 1, delay: .1, g: 'broken', s: 1.1, el: 'steel' }); vPart(t.x, t.y, 9, 'shard', ['#dfe6f0', '#8a93a8'], { up: 4, out: 3, g: 14 }); return .08; },
  armorbreak(u, t) { vStabs(u, t, 1, 'blood', .1); vBoom(t.x, t.y, 'blood', 1.15, .06); V('sigil', t.x, t.y - 1, { dur: 1, delay: .1, g: 'armor', s: 1.1, el: 'blood' }); vPart(t.x, t.y, 11, 'shard', ['#e6c0a0', '#b0563a'], { up: 4, out: 3.4, g: 14 }); return .08; },
  xspear(u) { FEEL.night = .7; for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { V('ghost', u.x, u.y, { dur: .62, u, x2: u.x + dx * 3, y2: u.y + dy * 3, col: '#ff9a9a', fast: 1 }); V('streak', u.x, u.y, { dur: .4, delay: .06, x2: u.x + dx * 3.3, y2: u.y + dy * 3.3, j: 0, big: 1, col: '#ff4a4a' }); } V('star', u.x, u.y, { dur: .5, delay: .1, r: 46, n: 16, col: '#ff5a5a' }); vFlash('#ff8a8a', .3); return .16; },
  buster(u) { FEEL.night = .75; V('tornado', u.x, u.y, { dur: 1.1, h: 130, w: 52, col: '#8fffd0' });  V('spin', u.x, u.y, { dur: 1, r: 56, col: '#6fe0c0', u, turns: 4 }); V('shock', u.x, u.y, { dur: .6, r: 64, col: '#b8ffe8' }); vPart(u.x, u.y, 24, 'shard', ['#cfe8d8', '#8a9a80'], { up: 7, out: 5, g: 8, spread: 5, dur: 1 }); return .26; },
  flamespear(u, t, sk, ts) { FEEL.night = .75; const d = vThrow(u, t, 'spear', 'fire', 1.7); vEach(ts, .7, p => V('pillar', p.x, p.y, { dur: .7, delay: d + rnd(0, .2), h: 60, w: 9, col: '#ffe08a', col2: '#ff4a1a', flame: 1 })); vBoom(t.x, t.y, 'fire', 2.6, d); addTimer(d, () => vFlash('#ffb060', .45, .4)); return d + .04; },
  p_swift(u, t) { return vStabs(u, t, 5, 'steel', .1); },
  p_shock(u, t) { V('cone', u.x, u.y, { dur: .26, x2: t.x, y2: t.y, col: '#fff6b0' }); V('star', t.x, t.y, { dur: .5, delay: .05, r: 30, n: 14, col: '#ffd83a' }); V('shock', t.x, t.y, { dur: .4, delay: .05, r: 26, col: '#ffe98a' }); return .07; },
  p_whirl(u) { V('spin', u.x, u.y, { dur: .65, r: 27, col: '#b8ffe0', u, turns: 2.4 }); V('shock', u.x, u.y, { dur: .45, r: 30, col: '#8ff0c0' }); return .12; },
  p_javelin(u, t) { const d = vThrow(u, t, 'spear', 'poison', 1.1); addTimer(d, () => { vBoom(t.x, t.y, 'poison', 1); V('cloud', t.x, t.y, { dur: .9, r: 13, col: '#7ac04a', low: 1 }); }); return d; },
  p_venom(u, t) { const d = vThrow(u, t, 'spear', 'poison', 1.6); addTimer(d, () => { vBoom(t.x, t.y, 'poison', 1.6); V('cloud', t.x, t.y, { dur: 1.2, r: 22, col: '#5fa03a', low: 1 }); vBits(t.x, t.y, 'poison', 12); }); return d; },
  p_pierce(u, t, sk, ts) { const e = vEnd(u, ts); V('beam', u.x, u.y, { dur: .4, x2: e.x, y2: e.y, w: 8, col: '#6fc8ff' }); vThrow(u, e, 'spear', 'ice', 1.8); ts.forEach((p, i) => V('star', p.x, p.y, { dur: .32, delay: .035 * i, r: 19, n: 13, col: '#6fc8ff' })); return .06; },
  p_halberd(u, t) { V('fall', t.x, t.y, { dur: 1.1, shape: 'axe', s: 2.2, h: 110, col: '#ffb060', col2: '#ffe0a8' }); vBoom(t.x, t.y, 'earth', 2, .26); addTimer(.26, () => { vFlash('#ffe0a8', .3); dust(t.x, t.y, 14); }); return .28; },
  // 기병
  gallop(u, t, sk, ts) { const e = vEnd(u, ts); V('cone', u.x, u.y, { dur: .34, x2: e.x, y2: e.y, col: '#ffe98a' }); for (let i = 0; i < 2; i++) V('bolt', u.x, u.y - .3, { dur: .3, delay: i * .06, x2: e.x, y2: e.y - .3, w: 1.2, col: '#ffd83a' }); ts.forEach((p, i) => V('star', p.x, p.y, { dur: .3, delay: .035 * i, r: 15, n: 9, col: '#ffd83a' })); dust(u.x, u.y, 8); return .05; },
  hundred(u, t) { V('star', t.x, t.y, { dur: .5, delay: .4, r: 30, n: 16, col: '#8fb0ff' }); return vStabs(u, t, 10, 'steel', .045); },
  tbreak(u, t, sk, ts) {
    if (sk.tgt === 'around') { vBolts(ts, 14, 'bolt', .3, 1.3); V('dome', u.x, u.y, { dur: .5, r: 54, col: '#ffe066' }); V('shock', u.x, u.y, { dur: .5, r: 60, col: '#ffe066' }); vFlash('#fff6c0', .3); return .16; }
    const e = vEnd(u, ts); V('beam', u.x, u.y, { dur: .42, x2: e.x, y2: e.y, w: 9, col: '#ffd83a' }); for (let i = 0; i < 4; i++) V('bolt', u.x, u.y - .2, { dur: .34, delay: i * .05, x2: e.x, y2: e.y - .2, w: 1.7, amp: 7, col: '#ffd83a' }); ts.forEach((p, i) => V('star', p.x, p.y, { dur: .3, delay: .035 * i, r: 17, n: 10, col: '#ffe066' })); vFlash('#fff6c0', .25); return .06;
  },
  strike(u, t) { V('cone', u.x, u.y, { dur: .36, x2: t.x, y2: t.y, col: '#ffb060' }); vBoom(t.x, t.y, 'fire', 1.7, .1); V('star', t.x, t.y, { dur: .45, delay: .1, r: 34, n: 15, col: '#ffb060' }); dust(t.x, t.y, 10); vFlash('#ffd0a0', .25); return .12; },
  skycharge(u, t, sk, ts) { const e = vEnd(u, ts); FEEL.night = .75; V('wings', u.x, u.y, { dur: .9, s: 2, col: '#ffe98a', col2: '#ffffff', u }); V('beam', u.x, u.y, { dur: .55, x2: e.x, y2: e.y, w: 17, col: '#ffe07a' }); ts.forEach((p, i) => { V('star', p.x, p.y, { dur: .4, delay: .04 * i, r: 26, n: 12, col: '#ffe07a' }); V('shock', p.x, p.y, { dur: .4, delay: .04 * i, r: 28, col: '#ffffff' }); }); addTrauma(.35); sfx('boomB'); vFlash('#fff6d0', .35); return 0; },
  lancerain(u, t, sk, ts) { FEEL.night = .8; vFalls(ts.concat(ts), .55, 'spear', 'bolt', 1.5, .34, 0); vEach(ts, .5, p => V('star', p.x, p.y, { dur: .34, delay: rnd(.2, .5), r: 18, n: 10, col: '#ffd83a' })); V('shock', u.x, u.y, { dur: .6, delay: .24, r: 50, col: '#ffe066' }); addTimer(.24, () => vFlash('#fff6c0', .35, .4)); return .34; },
  pegasus(u, t, sk, ts) { FEEL.night = .85; V('wings', u.x, u.y, { dur: 1.3, s: 3.2, col: '#fff3b0', col2: '#ffffff', u }); V('dome', u.x, u.y, { dur: .7, delay: .1, r: 62, col: '#fff0a0' }); vBolts(ts, 16, 'bolt', .5, 1.6); V('shock', u.x, u.y, { dur: .7, delay: .1, r: 70, col: '#ffe98a' }); vPart(u.x, u.y, 22, 'feather', ['#ffffff', '#fff0b0'], { up: 1, out: 4, spread: 4, r: 3, dur: 1.6, g: 1.4 }); vFlash('#ffffff', .45, .45); return .28; },
  c_break(u, t, sk, ts) { const e = vEnd(u, ts); V('ghost', u.x, u.y, { dur: .4, u, x2: e.x, y2: e.y, col: '#ffe98a', fast: 1 }); return VX.gallop(u, t, sk, ts); },
  c_spark(u, t) { vBoom(t.x, t.y, 'bolt', 1.2, .04); vFlash('#fff6c0', .16); return .06; },
  c_storm(u, t, sk, ts) { vBolts(ts, 9, 'bolt', .3, 1.2); V('shock', t.x, t.y, { dur: .5, r: 34, col: '#ffe066' }); vFlash('#fff6c0', .2); return .12; },
  c_cloud(u, t, sk, ts) { V('cloud', t.x, t.y, { dur: 1.5, r: 34, col: '#4a4468' }); for (let w = 0; w < sk.waves; w++) addTimer(.14 + .32 * w, () => { vBolts(ts, 5, 'bolt', .1, 1.2); vFlash('#e8e0ff', .16); sfx('boom'); }); return .24; },
  c_field(u, t, sk, ts) { V('dome', u.x, u.y, { dur: .75, r: 44, col: '#ffe066' }); for (let i = 0; i < 9; i++) { const a = i * .7, r = 2.4; V('bolt', u.x, u.y - .3, { dur: .5, delay: i * .03, x2: u.x + Math.cos(a) * r, y2: u.y + Math.sin(a) * r * .8, w: 1.1, amp: 6, col: '#ffd83a' }); } V('shock', u.x, u.y, { dur: .55, r: 48, col: '#ffe98a' }); return .14; },
  c_twin(u, t) { return vStabs(u, t, 5, 'steel', .07); },
  c_gust(u, t, sk, ts) { const e = vEnd(u, ts); for (let i = 0; i < 2; i++) V('tornado', u.x, u.y, { dur: .7, delay: i * .1, h: 62, w: 17, col: i ? '#ffffff' : '#8ff0d8', x2: e.x, y2: e.y }); for (let i = 0; i < 3; i++) V('bolt', u.x, u.y - .4, { dur: .3, delay: i * .1, x2: e.x, y2: e.y - .4, w: 1, amp: 8, col: '#ffd83a' }); return .1; },
  c_spear(u, t) { const d = vThrow(u, t, 'spear', 'bolt', 1.9); vBoom(t.x, t.y, 'bolt', 1.9, d); V('star', t.x, t.y, { dur: .5, delay: d, r: 38, n: 16, col: '#ffd83a' }); addTimer(d, () => vFlash('#fff6c0', .35)); return d + .02; },
  // 궁병
  double(u, t, sk, ts) { vFalls(ts, 1, 'arrow', 'wind', 1.1, .1, 0); ts.forEach(p => V('star', p.x, p.y, { dur: .3, delay: .3, r: 13, n: 8, col: '#6fe0c0' })); return .3; },
  web(u, t) { V('net', t.x, t.y, { dur: 1.1, r: 42, col: '#b8ff8a' }); V('shock', t.x, t.y, { dur: .5, delay: .2, r: 40, col: '#b8ff8a' }); return .24; },
  piercing(u, t, sk, ts) { const e = vEnd(u, ts); V('beam', u.x, u.y, { dur: .4, x2: e.x, y2: e.y, w: 8, col: '#ffe07a' }); vThrow(u, e, 'arrow', 'holy', 2); ts.forEach((p, i) => V('hoop', p.x, p.y, { dur: .3, delay: .035 * i, r: 9, col: '#fffbe6', ang: Math.atan2(e.y - u.y, e.x - u.x) })); return .05; },
  heartbreak(u, t, sk, ts) { ts.forEach(p => V('sigil', p.x, p.y - .3, { dur: .9, delay: rnd(0, .2), g: 'heart', s: .8, el: 'heart' })); vBits(t.x, t.y, 'heart', 16); V('dome', t.x, t.y, { dur: .6, r: 40, col: '#ff8ac0' }); return .2; },
  rain(u, t, sk, ts) { vFalls(ts.concat(ts, ts), .8, 'arrow', 'wind', 1.2, .4, 0); V('circle', t.x, t.y, { dur: .9, r: 44, col: '#6fe0c0', under: 1 }); return .36; },
  snake(u, t, sk, ts) { const d = .4; ts.forEach((p, i) => { V('snake', u.x, u.y, { dur: d, x2: p.x, y2: p.y, j: i, s: i ? .7 : 1.2, col: '#7ae04a' }); }); vBoom(t.x, t.y, 'poison', 1.6, d); V('cloud', t.x, t.y, { dur: .9, delay: d, r: 17, col: '#6fb83a', low: 1 }); return d; },
  frostarrow(u, t, sk, ts) { FEEL.night = .7; vFalls(ts.concat(ts), .6, 'arrow', 'ice', 1.6, .26, 0); vEach(ts, .7, p => V('ice', p.x, p.y, { dur: 1, delay: rnd(.24, .5), s: rnd(.8, 1.3) })); V('ice', t.x, t.y, { dur: 1.1, delay: .26, s: 2 }); V('frost', t.x, t.y, { dur: 1.2, delay: .2, r: 44, under: 1 }); addTimer(.3, () => { vFlash('#d8f4ff', .35); vBits(t.x, t.y, 'ice', 18); }); return .34; },
  blastarrow(u, t, sk, ts) { FEEL.night = .7; const d = vThrow(u, t, 'arrow', 'fire', 2); vBoom(t.x, t.y, 'fire', 2.7, d); ts.forEach(p => vBoom(p.x, p.y, 'fire', .9, d + rnd(.04, .22))); addTimer(d, () => vFlash('#ffb060', .45, .4)); return d + .03; },
  a_scatter(u, t, sk, ts) { const e = vEnd(u, ts); for (let i = 0; i < 6; i++) V('throw', u.x, u.y, { dur: .16, delay: i * .06 + (i > 2 ? .14 : 0), x2: e.x + rnd(-.4, .4), y2: e.y + rnd(-.4, .4), shape: 'arrow', s: 1.3, col: '#ffb060', col2: '#ffe0a8' }); ts.forEach((p, i) => { V('star', p.x, p.y, { dur: .3, delay: .035 * i, r: 14, n: 9, col: '#ffb060' }); V('star', p.x, p.y, { dur: .3, delay: .32 + .035 * i, r: 14, n: 9, col: '#ffb060' }); }); return .06; },
  a_through(u, t, sk, ts) { const e = vEnd(u, ts); V('beam', u.x, u.y, { dur: .4, x2: e.x, y2: e.y, w: 6, col: '#8fb0ff' }); vThrow(u, e, 'arrow', 'steel', 2); ts.forEach((p, i) => V('star', p.x, p.y, { dur: .28, delay: .035 * i, r: 14, n: 8, col: '#8fb0ff' })); return .05; },
  a_immol(u, t, sk, ts) { const d = vThrow(u, t, 'arrow', 'fire', 1.6); ts.forEach(p => V('pillar', p.x, p.y, { dur: .8, delay: d + rnd(0, .14), h: 56, w: 9, col: '#ffe08a', col2: '#ff4a1a', flame: 1 })); vBoom(t.x, t.y, 'fire', 1.6, d); return d + .04; },
  a_prism(u, t, sk, ts) { const d = vThrow(u, t, 'arrow', 'ice', 1.6); V('gem', t.x, t.y, { dur: .5, delay: d, s: 2.2, col: '#a8e4ff' }); ts.forEach(p => V('ice', p.x, p.y, { dur: .9, delay: d + rnd(.05, .2), s: 1.1 })); ['#ff8a8a', '#ffe066', '#8fffb0', '#8fb8ff'].forEach((c, i) => V('star', t.x, t.y, { dur: .5, delay: d + .05 * i, r: 34 - i * 5, n: 9, col: c })); return d + .06; },
  a_storm(u, t, sk, ts) { FEEL.night = .75; for (let w = 0; w < sk.waves; w++) addTimer(.32 * w, () => { vFalls(ts.concat(ts), .6, 'arrow', 'bolt', 1.4, .14, 0); vBolts(ts, 3, 'bolt', .2, 1); addTimer(.26, () => { vFlash('#fff6c0', .14); sfx('boom'); }); }); return .32; },
  // 마법사
  frost(u, t, sk, ts) { V('frost', t.x, t.y, { dur: 1.1, r: 42, under: 1 }); ts.forEach(p => V('ice', p.x, p.y, { dur: .95, delay: rnd(.04, .24), s: rnd(.8, 1.25) })); V('tornado', t.x, t.y, { dur: .8, h: 60, w: 34, col: '#c8f0ff' }); vBits(t.x, t.y, 'ice', 18); return .2; },
  gravity(u, t, sk, ts) { FEEL.night = .85; V('orb', u.x, u.y, { dur: 1.1, r: 24, col: '#a05aff', up: 34 }); V('shock', u.x, u.y, { dur: .8, r: 52, col: '#a05aff', inn: 1 }); V('circle', u.x, u.y, { dur: 1, r: 48, col: '#a05aff', under: 1, runes: 1 }); vEach(ts, .35, p => V('rocks', p.x, p.y, { dur: .9, delay: rnd(0, .2), r: 7, col: '#8a7aa8', rise: 1 })); return .3; },
  meteor(u, t, sk, ts) { FEEL.night = .8; V('meteor', t.x, t.y, { dur: .5, s: 2 }); vBoom(t.x, t.y, 'fire', 2.6, .46); V('crack', t.x, t.y, { dur: 2, delay: .46, r: 40, col: '#ff5a1a', under: 1 }); addTimer(.46, () => { vFlash('#ffd0a0', .5, .45); addTrauma(.4); dust(t.x, t.y, 14); }); return .48; },
  icebreak(u, t, sk, ts) {
    if (sk.alted) { for (let i = 0; i < 12; i++) V('throw', u.x + rnd(-1, 1), u.y - rnd(.5, 2.4), { dur: .2, delay: i * .035, x2: t.x + rnd(-.3, .3), y2: t.y + rnd(-.4, .2), shape: 'shard', s: rnd(.9, 1.5), col: '#6fc8ff', col2: '#ffffff' }); vBoom(t.x, t.y, 'ice', 2, .4); return .42; }
    FEEL.night = .75; V('frost', t.x, t.y, { dur: 1.3, r: 48, under: 1 }); ts.forEach(p => V('ice', p.x, p.y, { dur: .8, delay: rnd(0, .14), s: rnd(1, 1.6) })); V('ice', t.x, t.y, { dur: .85, s: 2.4 }); addTimer(.5, () => { vFlash('#e6fbff', .45); V('star', t.x, t.y, { dur: .5, r: 60, n: 22, col: '#6fc8ff' }); for (const p of ts) vPart(p.x, p.y, 2, 'flake', ['#ffffff', '#a8e4ff'], { out: 5, up: 3, g: 9, r: 2.2 }); sfx('frost'); }); return .5;
  },
  hellfire(u, t, sk, ts) { FEEL.night = .9; V('circle', t.x, t.y, { dur: 1.2, r: 50, col: '#ff3a1a', under: 1, runes: 1 }); ts.forEach(p => V('pillar', p.x, p.y, { dur: .95, delay: rnd(.05, .4), h: rnd(56, 96), w: 10, col: '#ffcf6a', col2: '#ff2a10', flame: 1 })); vBoom(t.x, t.y, 'fire', 2.8, .3); V('crack', t.x, t.y, { dur: 2, r: 50, col: '#ff3a1a', under: 1 }); addTimer(.3, () => { vFlash('#ff6a3a', .45, .5); vPart(t.x, t.y, 26, 'ember', ['#ffd27a', '#ff4a1a'], { up: 4, out: 3, spread: 4.5, r: 2, dur: 1.3 }); }); return .34; },
  aurora(u, t, sk, ts) { FEEL.night = .95; V('curtain', t.x, t.y, { dur: 1.3, w: 62, h: 104 }); vBolts(ts, 18, 'bolt', .6, 1.7); for (let i = 0; i < 3; i++) V('bolt', t.x, t.y, { dur: .4, delay: .2 + i * .12, h: 150, w: 2.6, col: '#bff6ff' }); V('star', t.x, t.y, { dur: .6, delay: .25, r: 58, n: 20, col: '#9ff0ff' }); addTimer(.28, () => vFlash('#e6ffff', .55, .5)); return .34; },
  m_istorm(u, t, sk, ts) { V('tornado', t.x, t.y, { dur: 1.1, h: 84, w: 30, col: '#a8e4ff' }); ts.forEach(p => V('ice', p.x, p.y, { dur: .9, delay: rnd(.1, .4), s: .9 })); vBits(t.x, t.y, 'ice', 16); return .2; },
  m_fstorm(u, t, sk, ts) { V('tornado', t.x, t.y, { dur: 1.1, h: 90, w: 32, col: '#ff8a3c' }); V('tornado', t.x, t.y, { dur: 1, h: 70, w: 16, col: '#ffe08a' }); ts.forEach(p => V('pillar', p.x, p.y, { dur: .7, delay: rnd(.1, .4), h: 38, w: 8, col: '#ffe08a', col2: '#ff4a1a', flame: 1 })); vPart(t.x, t.y, 18, 'ember', EL.fire, { up: 4, out: 3, spread: 2.4 }); return .2; },
  m_prison(u, t) { V('ice', t.x, t.y, { dur: 1.2, s: 2.6 }); V('frost', t.x, t.y, { dur: 1.2, r: 20, under: 1 }); V('star', t.x, t.y, { dur: .5, delay: .1, r: 34, n: 14, col: '#6fc8ff' }); addTimer(.1, () => vFlash('#e6fbff', .25)); return .14; },
  m_stars(u, t, sk, ts) { FEEL.night = .85; for (let w = 0; w < sk.waves; w++) addTimer(.32 * w, () => { for (let i = 0; i < 4; i++) { const p = pick(ts), d = rnd(0, .16); V('meteor', p.x, p.y, { dur: .34, delay: d, s: .9 }); vBoom(p.x, p.y, 'fire', 1.1, d + .32); } }); addTimer(.36, () => vFlash('#ffb060', .3)); return .38; },
  // 신관
  quake(u, t, sk, ts) { V('crack', u.x, u.y, { dur: 1.8, r: 50, col: '#d03a1a', under: 1 }); ts.forEach(p => { if (chance(.4)) V('rocks', p.x, p.y, { dur: .7, delay: rnd(0, .22), r: 9, col: '#b59a78' }); if (chance(.6)) dust(p.x, p.y, 3); }); for (let i = 0; i < 3; i++) V('shock', u.x, u.y, { dur: .55, delay: i * .1, r: 50, col: '#ffe0a8' }); addTrauma(.45); return .12; },
  smite(u, t) { V('cross', t.x, t.y, { dur: .7, s: 1.2, col: '#ffe07a' }); vBoom(t.x, t.y, 'holy', 1.3, .08); for (let i = 0; i < 2; i++) V('bolt', t.x, t.y, { dur: .32, delay: .06 + i * .07, h: 130, w: 1.9, col: '#ffe98a' }); vFlash('#fffbe6', .3); return .12; },
  fist(u, t) { V('fall', t.x, t.y, { dur: .75, shape: 'fist', s: 2.1, h: 110, col: '#ffe07a', col2: '#c9b8a0' }); vBoom(t.x, t.y, 'earth', 2.1, .26); V('shock', t.x, t.y, { dur: .55, delay: .26, r: 42, col: '#ffe9a0' }); addTimer(.26, () => { vFlash('#fff0c0', .3); dust(t.x, t.y, 14); }); return .28; },
  ragnarok(u, t, sk, ts) { FEEL.night = 1; V('circle', u.x, u.y, { dur: 1.4, r: 66, col: '#ff7a4a', under: 1, runes: 1 }); vEach(ts, .32, p => V('pillar', p.x, p.y, { dur: .8, delay: rnd(.05, .4), h: 130, w: 7, col: '#fff0d0', col2: '#ff9a3a' })); V('dome', u.x, u.y, { dur: .8, delay: .2, r: 66, col: '#ffd27a' }); V('crack', u.x, u.y, { dur: 2, r: 60, col: '#ff6a2a', under: 1 }); V('star', u.x, u.y, { dur: .7, delay: .24, r: 72, n: 24, col: '#ffb84a' }); addTimer(.28, () => vFlash('#fff0c0', .6, .55)); return .34; },
  hlight(u, t, sk, ts) { FEEL.night = .8; ts.forEach(p => { V('bolt', p.x, p.y, { dur: .36, delay: rnd(.05, .4), h: 140, w: 1.9, col: '#ffe98a' }); V('pillar', p.x, p.y, { dur: .55, delay: rnd(.05, .4), h: 110, w: 5, col: '#ffffff', col2: '#ffe07a' }); }); V('cross', t.x, t.y, { dur: 1, delay: .16, s: 2, col: '#ffe98a' }); addTimer(.22, () => vFlash('#ffffff', .45, .4)); return .28; },
  impact(u, t, sk, ts) { FEEL.night = .85; V('dome', t.x, t.y, { dur: .75, r: 48, col: '#ffffff' }); for (let i = 0; i < 4; i++) V('shock', t.x, t.y, { dur: .6, delay: .1 + i * .09, r: 58, col: i % 2 ? '#ffffff' : '#ffe07a', w: 3.4 }); V('star', t.x, t.y, { dur: .7, delay: .12, r: 62, n: 20, col: '#ffe98a' }); V('crack', t.x, t.y, { dur: 1.6, delay: .1, r: 40, col: '#ffd86a', under: 1 }); addTimer(.14, () => { vFlash('#ffffff', .6, .5); addTrauma(.5); }); return .18; },
  h_blade(u, t) { V('fall', t.x, t.y, { dur: 1.1, shape: 'sword', s: 2.8, h: 130, col: '#ffe07a', col2: '#ffffff' }); vBoom(t.x, t.y, 'holy', 1.7, .28); addTimer(.28, () => vFlash('#fffbe6', .4)); return .3; },
  h_strike(u, t) { FEEL.night = .7; V('cross', t.x, t.y, { dur: 1, s: 2.8, col: '#ffe07a' }); vBoom(t.x, t.y, 'holy', 2.2, .16); V('star', t.x, t.y, { dur: .6, delay: .16, r: 52, n: 16, col: '#fff0a0' }); addTimer(.16, () => { vFlash('#ffffff', .5, .45); vPart(t.x, t.y, 16, 'feather', '#ffffff', { up: 1, out: 4, r: 3, dur: 1.4, g: 1.4 }); }); return .2; }
};
function vxHit(u, t, sk, ts) {      // 돌려주는 값: 맞을 때까지의 초
  const f = VX[sk.id], big = sk.tier >= 9, c = sk.tgt === 'around' ? u : t; let d;
  if (f) d = f(u, t, sk, ts); else { ts.forEach(p => vBoom(p.x, p.y, sk.el, 1)); d = .06; }
  FEEL.night = Math.max(FEEL.night, big ? 1 : .8);
  addTimer(d, () => { addTrauma(big ? .5 : (sk.heavy ? .34 : .18)); sfx(big ? 'boomB' : (sk.el === 'ice' ? 'frost' : (sk.heavy || ts.length > 3 ? 'boom' : 'slash'))); if (sk.heavy) FEEL.punch = Math.max(FEEL.punch, big ? 1.4 : .8); });
  vHold(d + (big ? .6 : .3)); return d;
}
function vxLand(sk, p) {      // 날아간 화살·마력탄이 닿은 자리
  const s = sk.heavy ? 1.5 : (sk.id === 'fire' ? 1.8 : .85);
  if (sk.id === 'heartbreak') { V('sigil', p.x, p.y - .5, { dur: 1.1, g: 'heart', s: 1.5, el: 'heart' }); vBits(p.x, p.y, 'heart', 12); V('dome', p.x, p.y, { dur: .5, r: 20, col: '#ff8ac0' }); }
  else if (sk.id === 'soulbreak') { V('ghost2', p.x, p.y, { dur: .9, col: '#c08aff' }); V('star', p.x, p.y, { dur: .5, r: 32, n: 14, col: '#a05aff' }); V('shock', p.x, p.y, { dur: .5, r: 28, col: '#c08aff', inn: 1 }); }
  else if (sk.el === 'wind' || sk.el === 'steel') { V('star', p.x, p.y, { dur: .28, r: 14 * s, n: 9, col: EL[sk.el][1] }); }
  else vBoom(p.x, p.y, sk.el, s);
  if (sk.id === 'fire') { sfx('boom'); addTrauma(.25); vFlash('#ffb060', .2); }
}
function vxArc(a, e, sk, i) { for (let k = 0; k < 2; k++) V('bolt', a.x, a.y - .4, { dur: .34, delay: k * .05, x2: e.x, y2: e.y - .4, w: 2 - i * .15, amp: 7, col: '#ffd83a' }); V('star', e.x, e.y, { dur: .34, r: 24 - i * 2, n: 11, col: '#ffe066' }); vFlash('#fff6c0', .14); sfx('boom'); addTrauma(.2); }
function vxFoe(m, sk, ts, type) {      // 적의 예고 기술이 터진다
  const el = type === 'magic' ? 'dark' : (/dk|ab|dark|wraith/.test(m.mid) ? 'blood' : 'earth'), boss = m.d.boss, c = ts[Math.floor(ts.length / 2)];
  if (boss) { FEEL.night = .7; vFlash(EL[el][0], .25); }
  if (sk.k === 'line' || sk.k === 'charge') ts.forEach((p, i) => { V('star', p.x, p.y, { dur: .34, delay: .03 * i, r: 18, n: 10, col: EL[el][1] }); V('crack', p.x, p.y, { dur: 1.3, delay: .03 * i, r: 13, col: EL[el][1], under: 1 }); });
  else ts.forEach(p => { if (type === 'magic') { if (chance(.7)) V('pillar', p.x, p.y, { dur: .6, delay: rnd(0, .14), h: boss ? 84 : 50, w: 8, col: '#ffd0ff', col2: '#8a3cff', flame: 1 }); } else if (chance(.7)) { V('rocks', p.x, p.y, { dur: .7, delay: rnd(0, .12), r: 10, col: '#b59a78' }); V('crack', p.x, p.y, { dur: 1.3, r: 12, col: EL[el][1], under: 1 }); } });
  if (sk.k === 'around' || sk.k === 'ring') V('shock', m.x, m.y, { dur: .6, r: 20 + 17 * (sk.r || sk.r1), col: EL[el][1], w: 3 }); else if (c && sk.k !== 'line' && sk.k !== 'charge') V('shock', c.x, c.y, { dur: .5, r: 34, col: EL[el][1] });
}
