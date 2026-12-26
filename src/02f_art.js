/* ================= 02f art · 그림 파일로 된 전직 모습 =================
   art/<병종><단>.webp 가 있으면 코드로 그린 인물 대신 그 그림을 쓴다. 없는 단은 예전처럼 코드로 그린다.
   그림은 단마다 한 자세뿐이라, 발을 땅에 붙인 채 몸을 기울이고 눌러 걷기·공격·시전·피격을 만든다. */
const ART = {};
function artLoad() {
  return Promise.all(Object.keys(ART_SRC).map(k => new Promise(ok => { const im = new Image(); im.onload = () => { ART[k] = Object.assign({ im }, ART_SRC[k]); ok(); }; im.onerror = ok; im.src = ART_SRC[k].src; })));
}
function artPose(st, i, wp) {      // dx·dy 옮김, lean 윗몸 기울기(+ 앞), rot 회전, sy 키 늘임. 맞는 순간은 0.6
  const P = { dx: 0, dy: 0, lean: 0, rot: 0, sy: 1, hit: 0, glow: 0 }, k = i / Math.max(1, RIG_N[st] - 1), w = Math.sin(i / RIG_N[st] * 6.2832);
  if (st === 'idle') P.sy = 1 + w * .012;
  else if (st === 'walk') { const s = Math.sin(i / RIG_N.walk * 12.566); P.dy = -Math.abs(w) * 1.5; P.rot = w * .035; P.lean = .06; P.sy = 1 - Math.max(0, s) * .02; }
  else if (st === 'atk' || st === 'cast') {
    const back = k < .45 ? k / .45 : Math.max(0, 1 - (k - .45) / .12), go = k < .45 ? 0 : (k < .6 ? (k - .45) / .15 : Math.pow(1 - (k - .6) / .4, 1.6)), far = st === 'cast' || wp === 'bow';
    P.lean = far ? -.08 * back - .05 * go : -.13 * back + .17 * go; P.rot = far ? 0 : -.05 * back + .09 * go; P.dx = far ? -1.2 * go : -1.6 * back + 4 * go; P.sy = 1 - .05 * back + .04 * go; if (st === 'cast') P.dy = -2.4 * back;
    P.hit = st === 'atk' && k >= .5 && k < .85 ? 1 - Math.abs(k - .62) / .26 : 0; P.glow = st === 'cast' ? Math.max(back, go) : 0;
  }
  else if (st === 'hurt') { P.lean = -.24; P.dx = -1.6; P.sy = .94; }
  else if (st === 'win') P.dy = -Math.abs(Math.sin(k * 3.1416)) * 3.4;
  else if (st === 'weak') { P.lean = .12; P.sy = .95 + w * .012; }
  return P;
}
function artDraw(g, a, P, wp, col) {
  if (P.glow > .05) sGlow(g, 0, -a.h * .5, a.h * .75 * P.glow, col || '#ffe9a0', .6);
  g.save(); g.translate(P.dx, P.dy); g.rotate(P.rot); g.transform(1 + (1 - P.sy) * .6, 0, -P.lean, P.sy, 0, 0); g.imageSmoothingQuality = 'high';
  g.drawImage(a.im, -a.ax / a.px, -a.ay / a.px, a.im.width / a.px, a.im.height / a.px); g.restore();
  if (P.hit > .05 && wp !== 'bow' && wp !== 'staff') {      // 휘두른 자국 / 찌른 자국
    g.save(); g.globalAlpha = Math.min(1, P.hit) * .8; const q = g.createLinearGradient(8, 0, 27, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.beginPath();
    if (wp === 'spear' || wp === 'lance') { g.moveTo(6, -a.h * .46); g.lineTo(32, -a.h * .4); g.lineTo(6, -a.h * .36); }
    else { g.arc(6, -a.h * .42, 20, -1.2, 1.05); g.arc(1, -a.h * .42, 19.5, .85, -1, true); }
    g.closePath(); g.fill(); g.restore();
  }
}
function artSprite(a, wp, rider, col) {      // rigSprite 와 같은 모양이라 화면 코드는 둘을 구별하지 않는다
  const cache = {}, sp = {
    rig: 1, n: RIG_N, mode: rider ? 'ride' : 'walk', big: false, h: a.h, face: a.face, bow: wp === 'bow',
    get(st, i) { const s = st === 'blink' ? 'idle' : st, key = s + i, w = s === 'idle' || s === 'walk'; return cache[key] || (cache[key] = sprS(w ? -27 : -36, -a.h - 12, w ? 27 : 36, 6, g => artDraw(g, a, artPose(s, i, wp), wp, col))); },
    drop() { for (const n in cache) delete cache[n]; }
  };
  Object.defineProperty(sp, 'fr', { get: () => [sp.get('idle', 0)] }); return sp;
}
