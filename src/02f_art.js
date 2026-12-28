/* ================= 02f art · 그림 파일로 된 전직 모습 =================
   art/<이름><단>.webp 한 장에 기본 자세(idle)와 동작 네 장(w1·w2 걷기, up 치켜들기, hit 휘두르기)이 가로로 이어져 있고, 자리는 ART_META 에 있다.
   필요한 단만 그때그때 내려받고, 아직 안 온 동안에는 코드로 그린 인물이 대신 나온다. */
const ART = {};
const artName = (cls, tier, who, sex) => (who === 'girl' && cls === 'priest' ? 'girl' + (sex === 'm' ? 'm' : '') : cls + (sex === 'f' ? 'f' : '')) + tier;      // 그림은 직업마다 남자, 이름 끝이 f 면 여자. 리에나는 girl(여자)·girlm(남자)
function artFetch(k) {
  if (!ART_META[k]) return Promise.resolve(); if (ART[k]) return ART[k].wait;
  const a = ART[k] = Object.assign({ im: new Image(), ok: false, arm: armOf(k) }, ART_META[k]); return a.wait = new Promise(done => { a.im.onload = () => { a.ok = true; done(); artReady(k); }; a.im.onerror = done; a.im.src = 'art/' + k + '.webp'; });
}
function artOf(cls, tier, who, sex) { const k = artName(cls, tier, who, sex); artFetch(k); return ART[k] && ART[k].ok ? ART[k] : null; }
function artReady(k) {      // 뒤늦게 온 그림: 이미 서 있는 사람과 얼굴 칸도 새 그림으로
  if (k[1] === '_') { picReady(k); return; }
  for (const n in _cmdSprS) if (n.startsWith(k + '|')) delete _cmdSprS[n];
  for (const u of W.units || []) if (u.c) u.spr = cmdSprite(u.c.cls, u.c.tier, u.c.who, u.c.sex); HUD.pk = ''; if (HUD.faceKey) { HUD.faceKey = null; hudDirty(); }
  if (!G.started && R.cv) { if (ART_TITLE.includes(k) && !$('title').classList.contains('key')) paintTitleBg(); }
  const top = UI.stack[UI.stack.length - 1]; if (top && (!G.started || top.body.querySelector('[data-sex]')) && !/INPUT/.test((document.activeElement || {}).tagName)) top.refresh();      // 첫 화면의 창과 모습 고르는 창. 이름을 적는 중이면 건드리지 않는다
  if (k === 'uni' && STY.on && STY.uni && !$('st-l').hidden) storyWho('l', 'hero', STY.ex || 'calm');
}
function artParty(s) { const L = []; for (const c of (s && s.cmd) || []) for (const t of [c.tier, c.tier + 1]) L.push(artName(c.cls, t, c.who, c.sex)); return L; }
const ART_TITLE = ['pike5', 'girl8', 'inf9'];      // 풍경을 못 받았을 때 코드로 그리는 첫 화면의 세 사람
function artLoad(s) {      // 부대와 1단 그림을 받는다. 약속은 다 왔을 때, 늦어도 1.5초 뒤에 풀린다. 더 늦게 온 그림은 artReady 가 바꿔 끼운다
  return Promise.race([Promise.all(artParty(s).concat(CLASS_ORDER.map(k => k + 1), 'girl1', 'uni').map(artFetch)), new Promise(ok => setTimeout(ok, 1500))]);
}
/* 이겼을 때는 한 번만 움직인다: 웅크렸다가 뛰어오르며 무기를 들고, 내려앉아 그대로 버틴다. WIN_AT 은 장마다 이긴 뒤 몇 초의 모습인지(빠른 데는 촘촘히)다.
   보병은 서 있는 그림에서 칼 든 팔만 돌린다. 남녀 열두 단의 몸과 팔 자리가 같아서 선 하나로 오려진다. SWING_ARM 의 좌표는 팔 기준점에서 잰 게임 단위(위가 +)이고 at 은 어깨, f 는 여자 그림의 기준점(남자는 얼굴 자리).
   망토나 날개가 팔 뒤에 있는 4·6·12단은 더 바짝(tight) 자른다. 보병을 새로 그리면 다시 잰다(test/art.js 가 알려 준다) */
const WIN_T = 1.2, WIN_AT = [0, .08, .16, .2, .24, .28, .32, .36, .4, .44, .48, .52, .57, .63, .7, .8, .95, 1.1], winAt = t => Math.max(0, WIN_AT.filter(q => q <= t).length - 1);
const SWING_ARM = {
  at: [3.5, 14.3], f: [.13, 0, .09, .1, -3.92, -1.8, -1.87, -2.93, -4.58, -4.45, -1.45, -1.6],
  cut: [[2.9, 14.6], [2.95, 13.2], [3, 10.9], [3.1, 10.2], [3.45, 9.3], [3.72, 8.5], [3.87, 7.6], [3.87, 6.9], [16, -5.2], [22, -5.2], [22, 12.9], [5.6, 12.9], [4.9, 14], [4.3, 14.9]],
  tight: [[2.9, 14.6], [2.95, 13.2], [3, 10.9], [3.1, 10.2], [3.45, 9.75], [3.75, 9.1], [3.9, 8.5], [3.95, 7.6], [4.9, 7.2], [5.6, 6.95], [8.5, 4.15], [16, -3.3], [22, -3.3], [22, 12.9], [4.75, 12.9], [4.65, 13.6], [4.3, 14.9]]
};
function armOf(k) { const q = /^inf(f?)(\d+)$/.exec(k); return q && { x: q[1] ? SWING_ARM.f[q[2] - 1] : ART_META[k].face[0], y: q[1] ? -.3 : 0, cut: /^(4|6|12)$/.test(q[2]) ? SWING_ARM.tight : SWING_ARM.cut, front: q[2] === '12' }; }
function artWin(P, t, a) {
  const up = (x, y) => { const q = clamp((t - x) / (y - x), 0, 1); return q * q * (3 - 2 * q); }, air = clamp((t - .16) / .4, 0, 1);
  if (a.ride) { const r = -.3 * (up(.12, .42) - up(.78, 1.02)); P.sy = 1 - .05 * (up(0, .1) - up(.1, .2) + up(1, 1.06)); if (r < -.02) { if (a.f.w1) P.k = 'w1'; P.rot = r; P.dx = 7 * (Math.cos(r) - 1); P.dy = 7 * Math.sin(r); } return; }      // 말은 뒷발(-7, 0)을 딛고 앞발을 든다
  P.sy = 1 - .08 * (up(0, .14) - up(.14, .22)) - .06 * (up(.52, .58) - up(.6, .8)); P.dy = -16 * air * (1 - air);
  if (a.arm) P.arm = -.14 * (up(0, .14) - up(.14, .2)) + 2.17 * up(.16, .42) - .14 * up(.42, .62) + .03 * Math.sin(Math.max(0, t - .62) * 6); else if (a.staff && a.f.up && t > .17) P.k = 'up'; else P.rot = -.24 * air * (1 - air);
}
/* 스킬마다 어울리는 몸짓(01b_skills 의 mv). slam 뛰어올라 내려치기 · spin 돌며 베기 · dash 길게 파고들기 · flurry 잇달아 찌르기 · back 물러나며 쏘기 · guard 웅크려 막기 · raise 무기를 높이 들기 · double 두 번 쏘기 · sky 하늘로 쏘기 · snipe 오래 겨누기 */
const ART_N = Object.assign({ slam: 11, spin: 11, dash: 11, guard: 11, raise: 11, double: 11, sky: 11, snipe: 11, flurry: 11, back: 11 }, RIG_N, { win: WIN_AT.length });
function artSkill(P, st, k) {      // k 0.6 이 맞는 순간
  const up = Math.min(1, k / .35), go = k < .5 ? 0 : (k < .62 ? (k - .5) / .12 : Math.pow(1 - (k - .62) / .38, 1.4)), end = k > .9; P.k = k < .5 ? 'up' : (end ? 'idle' : 'hit');
  if (st === 'slam') { P.dy = k < .5 ? -8 * Math.sin(up * 1.571) : -8 * Math.max(0, 1 - (k - .5) / .08); P.dx = k < .5 ? -1 : 4.5 * go; P.sy = k < .5 ? 1.05 : 1 - .09 * go; P.rot = k < .5 ? -.08 : .06 * go; P.hit = go; }
  else if (st === 'spin') { const t = Math.floor((k - .5) / .1); P.flip = k >= .5 && !end && t % 2 === 1; P.dx = k < .5 ? -1 : 0; P.dy = k < .5 ? 0 : -1.6 * go; P.sy = k < .5 ? .95 : 1; P.hit = k >= .5 && !end ? 1 : 0; }
  else if (st === 'dash') { P.dx = k < .5 ? -3.4 * up : 8.5 * go; P.lean = k < .5 ? -.1 * up : .16 * go; P.sy = 1 - .05 * (k < .5 ? up : go); P.hit = go; }
  else if (st === 'guard') { const q = Math.min(1, k / .3) * (end ? .4 : 1); P.k = 'idle'; P.sy = 1 - .09 * q; P.lean = -.1 * q; P.dx = -1.2 * q; P.glow = q; }
  else if (st === 'raise') { const q = Math.min(1, k / .3) * (end ? .3 : 1); P.k = end ? 'idle' : 'up'; P.dy = -2.6 * q; P.sy = 1 + .04 * q; P.glow = q; }
  else if (st === 'double') { const t = k < .3 ? 0 : (k < .55 ? 1 : (k < .7 ? 2 : 3)), shot = t % 2; P.k = end ? 'idle' : (shot ? 'hit' : 'up'); P.dx = shot ? -1.8 : 0; P.lean = shot ? -.1 : .03; }
  else if (st === 'flurry') { const t = k < .3 ? 0 : Math.floor((k - .3) / .1), on = k >= .3 && !end && t % 2 === 1; P.k = end ? 'idle' : (on ? 'hit' : 'up'); P.dx = on ? 6.5 : (end ? 0 : -1.4); P.lean = on ? .12 : -.05; P.hit = on ? 1 : 0; }
  else if (st === 'back') { const q = Math.sin(Math.min(1, Math.max(0, k - .5) / .4) * 3.1416); P.dy = -6 * q; P.dx = -2 * q; P.lean = k < .5 ? .04 : -.16 * (1 - go * .4); }
  else if (st === 'sky') { const q = Math.min(1, k / .3) * (end ? .3 : 1); P.rot = -.42 * q; P.dx = -1.5 * q; P.dy = k > .55 && !end ? 1.2 : 0; P.glow = q * .6; }
  else { P.k = k < .55 ? 'up' : (end ? 'idle' : 'hit'); P.lean = k < .55 ? .05 : -.2 * go; P.dx = k < .55 ? 0 : -4 * go; P.sy = k < .55 ? .97 : 1; P.glow = k < .55 ? up * .7 : 0; }
  return P;
}
function artPose(st, i, a) {      // k: 어느 그림, dx·dy 옮김, lean 윗몸 기울기(+ 앞), rot 회전, sy 키. 맞는 순간은 0.6
  const P = { k: 'idle', dx: 0, dy: 0, lean: 0, rot: 0, sy: 1, hit: 0, glow: 0, step: null, flip: false }, k = i / Math.max(1, ART_N[st] - 1), w = Math.sin(i / ART_N[st] * 6.2832), mv = !!a.f.up;
  if (!(st in RIG_N)) { artSkill(P, st, k); if (P.k === 'hit' && k < .6 && a.f.mid && /slam|spin|dash/.test(st)) P.k = 'mid'; return P; }
  if (st === 'idle') P.sy = 1 + w * .012;
  else if (st === 'walk') { if (mv) { P.k = i % 4 < 2 ? 'w1' : 'w2'; P.dy = P.k === 'w2' ? -.9 : 0; P.sy = i % 2 ? 1 : .99; } else { P.dy = -Math.abs(w) * 1.1; P.rot = w * .03; P.lean = .07; P.step = i / RIG_N.walk * 6.2832; } }
  else if (st === 'atk' || st === 'cast') {
    const back = k < .5 ? Math.min(1, k / .3) : 0, go = k < .5 ? 0 : (k < .62 ? (k - .5) / .12 : Math.pow(1 - (k - .62) / .38, 1.5));
    if (mv) { P.k = k < .5 ? 'up' : (k < .6 && a.f.mid ? 'mid' : (k < .92 ? 'hit' : 'idle')); P.dx = k < .5 ? -1.6 * back : 3 * go; P.lean = -.06 * back + .05 * go; } else { if (a.f.hit && k >= .5 && k < .92) P.k = 'hit'; P.lean = -.12 * back + .16 * go; P.rot = -.07 * back + .1 * go; P.dx = -2.2 * back + 6 * go; P.dy = -1.2 * back; }
    P.hit = st === 'atk' && k >= .5 && k < .85 ? 1 - Math.abs(k - .62) / .26 : 0; P.glow = st === 'cast' ? Math.max(back, go) : 0;
  }
  else if (st === 'hurt') { if (a.f.hurt) { P.k = 'hurt'; P.lean = -.06; } else { P.lean = -.24; P.sy = .94; } P.dx = -1.6; }
  else if (st === 'win') artWin(P, WIN_AT[i], a);
  else if (st === 'weak') { P.lean = .12; P.sy = .95 + w * .012; }
  return P;
}
function artDraw(g, a, P, wp, col) {
  const [x, y, w, h, ax, ay, px] = a.f[P.k] || a.f.idle; if (P.glow > .05) sGlow(g, 0, -a.h * .5, a.h * .75 * P.glow, col || '#ffe9a0', .6);
  g.save(); if (P.flip) g.scale(-1, 1); g.save(); g.translate(P.dx, P.dy); g.rotate(P.rot); g.transform(1 + (1 - P.sy) * .6, 0, -P.lean, P.sy, 0, 0); g.imageSmoothingQuality = 'high';
  const whole = () => g.drawImage(a.im, x, y, w, h, -ax / px, -ay / px, w / px, h / px);
  if (P.arm) {      // 팔을 먼저 그려 어깨 이음매가 어깨받이에 가리게 한다. 날개가 있으면(front) 칼이 날개에 가리지 않게 나중에
    const { x: u, y: v, cut, front } = a.arm, X = u + SWING_ARM.at[0], Y = -v - SWING_ARM.at[1], line = new Path2D(), rest = new Path2D(); cut.forEach(([p, q], i) => i ? line.lineTo(u + p, -v - q) : line.moveTo(u + p, -v - q)); line.closePath(); rest.addPath(line); rest.rect(-99, -99, 198, 198);
    for (const arm of front ? [0, 1] : [1, 0]) { g.save(); if (arm) { g.translate(X, Y); g.rotate(-P.arm); g.translate(-X, -Y); g.clip(line); } else g.clip(rest, 'evenodd'); whole(); g.restore(); }
  }
  else if (P.step === null) whole();
  else {      // 걷기 그림이 없는 단: 허리 위는 그대로 두고, 다리는 세로로 잘게 나눠 좌우를 번갈아 들어 올린다
    const hip = Math.round(ay - a.h * px * (a.ride ? .34 : .27)), n = Math.max(2, Math.round(px * .8)); g.drawImage(a.im, x, y, w, hip + 1, -ax / px, -ay / px, w / px, (hip + 1) / px);
    for (let c = 0; c < w; c += n) { const q = Math.min(n, w - c), s = Math.tanh((c + q / 2 - ax) / px / 1.6), up = Math.max(0, Math.sin(P.step + (s < 0 ? 0 : 3.1416))) * Math.abs(s) * (a.ride ? 2.6 : 2.2) * Math.max(1, a.h / 32); g.drawImage(a.im, x + c, y + hip, q, h - hip, (c - ax) / px, (hip - ay) / px, (q + .6) / px, (h - hip) / px - up); }
  }
  g.restore();
  if (P.hit > .05 && wp !== 'bow' && wp !== 'staff' && (wp !== 'spear' && wp !== 'lance' || (a.f.up && P.k !== 'mid'))) {      // 휘두른 자국 / 찌른 자국
    g.save(); g.globalAlpha = Math.min(1, P.hit) * .8; const q = g.createLinearGradient(8, 0, 30, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.beginPath();
    if (wp === 'spear' || wp === 'lance') { const [tx, ty] = a.tip || [30, -a.h * .4]; g.moveTo(8, ty - a.h * .06); g.lineTo(tx + 9, ty); g.lineTo(8, ty + a.h * .04); }
    else { g.arc(6, -a.h * .46, 23, -1.35, .75); g.arc(1, -a.h * .46, 22.5, .6, -1.1, true); }
    g.closePath(); g.fill(); g.restore();
  }
  g.restore();
}
function artBox(a, k) { const [, , w, h, ax, ay, px] = a.f[k] || a.f.idle; return [-ax / px - 9, -Math.max(ay / px, a.h) - 8, Math.max((w - ax) / px + 9, 16), Math.max(6, (h - ay) / px + 3)]; }
function artSprite(a, wp, rider, col) {      // rigSprite 와 같은 모양이라 화면 코드는 둘을 구별하지 않는다
  a.ride = !!rider; if (rider) wp = 'lance'; a.staff = wp === 'staff' || wp === 'mace'; const cache = {}, sp = {
    rig: 1, n: ART_N, mode: rider ? 'ride' : 'walk', big: false, h: a.h, top: a.top || a.h, face: a.face, bow: wp === 'bow',
    get(st, i) { const s = st === 'blink' ? 'idle' : st; return frameOf(cache, s + i, () => { const P = artPose(s, i, a), b = artBox(a, P.k); if (P.hit > .05) b[2] = Math.max(b[2], 40, a.tip ? a.tip[0] + 11 : 0); if (P.arm) { const L = Math.hypot(b[2] - 9 - a.arm.x - SWING_ARM.at[0], SWING_ARM.at[1] + a.arm.y) + 2; b[1] = Math.min(b[1], -SWING_ARM.at[1] - L); b[2] = Math.max(b[2], a.arm.x + SWING_ARM.at[0] + L); } if (P.flip) [b[0], b[2]] = [-b[2], -b[0]]; if (P.rot < -.2 || P.dx > 7 || P.dy < -5) { b[0] -= 10; b[1] -= 14; b[2] += 10; b[3] += 6; } if (P.glow > .05) { b[0] = Math.min(b[0], -a.h * .8); b[2] = Math.max(b[2], a.h * .8); } return sprS(b[0], b[1], b[2], b[3], g => artDraw(g, a, P, wp, col)); }); },
    drop() { for (const n in cache) delete cache[n]; }
  };
  Object.defineProperty(sp, 'fr', { get: () => [sp.get('idle', 0)] }); return sp;
}
function artBig(a, res, k) { const b = artBox(a, k || 'idle'); return sprS(b[0], b[1], b[2], b[3], g => artDraw(g, a, Object.assign(artPose('idle', 0, a), k ? { k } : null)), 1, res); }      // k: 다른 자세나 표정 (교복 그림 uni)
