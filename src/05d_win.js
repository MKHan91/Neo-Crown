/* ================= 05d win · 이겼을 때의 동작 =================
   전투에서 이기면 지휘관마다 제 병종의 동작을 하고 마지막 자세로 버틴다. 구워 둔 장을 넘기지 않고, 이긴 뒤 흐른 시간 t(초)로 매번 자세를 계산해 그린다.
   남는 상태가 없으므로 어디서 끊겨도 어긋나지 않는다. 그림이 아직 안 온 지휘관은 02a 의 뼈대 동작(win)으로 뛴다.
   pose  t 초의 자세(S 부드럽게 · O 튀어 나갔다 멎게 · J 포물선: 두 때 사이의 0~1). k 그림 · x, y 옮김 · turn 제자리 돌기 · flip 공중제비 · rot 발(px)을 축으로 기울기 · bend 허리 굽히기 · sq 키 · arm 칼 든 팔을 든 각. y 는 위가 +, 각은 앞쪽이 +
   end   마지막 자세가 되는 때 · tip 그때 무기 끝의 자리(그림에서 잰 것. a 그림, u 지휘관) · gh 잔상이 남는 때 · at [몇 초, 그 순간에 한 번 낼 효과, 소리(맨 앞사람만)]
   light 매번 그리는 빛. f 가 0 이면 몸 뒤, 1 이면 몸 앞 */
const WIN_T = 2.1, WIN_GAP = .07;      // 동작 전체의 길이, 한 사람씩 늦게 시작하는 차이(초)
const winS = (t, a, b) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };      // 0 → 1 부드럽게
const winO = (t, a, b) => 1 - Math.pow(1 - clamp((t - a) / (b - a), 0, 1), 3);      // 0 → 1 튀어 나갔다가 멎게
const winJ = (t, a, b) => { const q = clamp((t - a) / (b - a), 0, 1); return 4 * q * (1 - q); };      // 뛰어올랐다 내려오는 높이
const winRing = (u, r, col, k) => { V('shock', u.x, u.y, { dur: .5, r, col, u, under: 1 }); if (k) { dust(u.x, u.y, 7); addTrauma(k); } };
const winPetal = (u, n) => { vPart(u.x, u.y - 1, n, 'leaf', ['#ff9ad0', '#ffd0e8', '#ffffff'], { up: 1, out: 3.4, r: 1.8, dur: 1, g: 2.4, spread: 1.6 }); vPart(u.x, u.y - 2, Math.round(n / 4), 'heart', ['#ff6ab0', '#ff9ad0'], { up: 2, out: 2.6, r: 1.9, dur: .9 }); };
const WIN = {
  inf: {      // 오른쪽과 왼쪽으로 베고, 앞으로 공중제비를 돌아 내려앉으며 칼을 하늘로
    col: '#ffcf5a', end: 1.15, gh: [.55, 1], tip(a, u) { return a.arm ? [a.arm.x + 13.3, a.arm.y + 3.2] : winTop(a, u); },
    pose(t, S, O, J) {
      return {
        k: t < .42 ? 'hit' : 'idle', turn: 3.1416 * (S(.2, .28) + S(.42, .5)), x: 4.5 * O(0, .13) - 8 * O(.22, .34) + 3.5 * S(.46, .94), y: 15 * J(.54, .96), flip: 6.2832 * S(.56, .95),
        sq: 1 - .2 * (S(.42, .52) - S(.53, .6)) - .24 * (S(.93, .98) - S(1, 1.1)) + .05 * (S(1.06, 1.14) - S(1.16, 1.3)), rot: .06 * (O(0, .1) - S(.16, .22) + O(.24, .34) - S(.4, .44)),
        arm: -.5 * (S(.42, .5) - S(.52, .6)) + 1.3 * (S(.54, .62) - S(.94, 1.02)) - .35 * (S(.96, 1.04) - S(1.06, 1.1)) + 2.15 * S(1.06, 1.16) - .23 * S(1.18, 1.34), bend: -.1 * S(1.08, 1.2)
      };
    },
    at: [[0, null, 'slash'], [.22, null, 'slash'], [.54, u => dust(u.x, u.y, 4), 'slash'], [.96, u => winRing(u, 24, '#ffe9a0', .22), 'hitH'], [1.12, null, 'crit']],
    light(c, t, P, a, f) {
      if (!f) return; const S = (x, y) => winS(t, x, y), th = .86 - P.arm + P.flip;
      for (const [d, m] of [[0, 1], [.22, -1]]) if (t > d && t < d + .3) { c.save(); c.scale(m, 1); winArc(c, 2, -15, 21, -2.1 + 1.6 * S(d + .06, d + .28), -2.1 + 3 * winO(t, d, d + .13), 9, this.col, 1 - S(d + .13, d + .29)); c.restore(); }
      if (t > .56 && t < 1.02) winArc(c, P.x, -P.y - 14, 19, th - Math.min(2.6, P.flip), th, 8, this.col, 1 - S(.86, 1.02));
      if (a.arm && t > 1.05) winArc(c, P.x + a.arm.x + 3.5, -14.3, 15, .86 - P.arm + 2.3 * (1 - S(1.12, 1.3)), .86 - P.arm, 7, this.col, 1 - S(1.14, 1.32));
    }
  },
  pike: {      // 창을 끼고 풍차처럼 돌다가 길게 찌르고, 창끝을 하늘로
    col: '#8dffa0', end: 1.16, gh: [.77, .98], tip: a => (a.tip || [19, 15]).map(Math.abs),
    pose(t, S, O, J) {
      return {
        k: t < .62 ? 'mid' : (t < .78 ? 'up' : 'hit'), turn: 18.85 * S(0, .62), y: 3.5 * (S(.04, .2) - S(.46, .62)), x: -4 * S(.62, .74) + 11.5 * O(.77, .86) - 3.5 * S(1.02, 1.2),
        sq: 1 - .12 * (S(.62, .72) - S(.77, .82)), rot: -.07 * (S(.62, .74) - S(.77, .82)) + .07 * (S(.77, .82) - S(1, 1.1)), bend: -.85 * S(1.04, 1.17) + .1 * S(1.18, 1.34)
      };
    },
    at: [[0, u => { V('spin', u.x, u.y, { dur: .66, r: 25, col: '#8dffa0', u, turns: 3 }); dust(u.x, u.y, 5); }, 'cast'], [.3, u => dust(u.x, u.y, 5), 'slash'], [.78, u => { dust(u.x, u.y, 6); addTrauma(.2); }, 'hitH'], [1.12, u => winRing(u, 24, '#c8ffd0'), 'crit']],
    light(c, t, P, a, f) {
      if (!f) return; const S = (x, y) => winS(t, x, y), q = winO(t, .77, .92), al = 1 - S(.86, 1.06), [x, y] = winTip(a, P, this.tip(a));
      if (q > 0 && al > 0) { for (const [o, w, L] of [[0, 2.6, 26], [-3.4, 1, 17], [3.2, 1, 19]]) { c.globalAlpha = al * .85; c.fillStyle = o ? this.col : '#ffffff'; vPg(c, [x - 16, -y + o, x + L * q * .5, -y + o - w, x + L * q, -y + o, x + L * q * .5, -y + o + w]); } vEr(c, x + 6 * q, -y, 3.4 * q + 5 * (1 - al), 11 * q + 12 * (1 - al), this.col, 1.6, al); }
      if (t > 1.04) winArc(c, P.x, -9, 20, -.33 + P.bend + 1.2 * (1 - S(1.12, 1.28)), -.33 + P.bend, 7, this.col, 1 - S(1.14, 1.32));
    }
  },
  cav: {      // 오른쪽으로 내달렸다가 말 머리를 돌려 돌아오고, 앞발을 치켜든다
    col: '#ffb45a', end: 1.04, gh: [.1, .86], tip: a => (a.tip || [21, 24]).map(Math.abs),
    pose(t, S, O, J) {
      return {
        k: t < .8 ? (Math.floor(t * 12) % 2 ? 'w2' : 'w1') : 'hit', turn: 3.1416 * (S(.36, .46) + S(.7, .8)), x: -3 * S(0, .1) + 12 * O(.1, .36) - 17 * O(.42, .72) + 9 * S(.74, .98), px: -3,
        rot: -.62 * S(.78, 1) + .14 * S(1.02, 1.2) + .05 * Math.sin((t - 1.2) * 6) * S(1.2, 1.4), sq: 1 - .06 * (S(.36, .41) - S(.42, .47) + S(.7, .75) - S(.77, .82))
      };
    },
    at: [[.1, u => dust(u.x, u.y, 6), 'step'], [.22, u => dust(u.x, u.y, 5), 'step'], [.34, u => dust(u.x, u.y, 7), 'step'], [.46, u => dust(u.x, u.y, 5), 'step'], [.58, u => dust(u.x, u.y, 5), 'step'], [.72, u => dust(u.x, u.y, 7), 'step'], [.98, u => winRing(u, 28, '#ffdcae', .24), 'hitH'], [1.04, null, 'crit']],
    light(c, t, P, a, f) {
      if (!f) return; const m = t < .4 ? 1 : -1, al = m > 0 ? winS(t, .1, .16) - winS(t, .3, .4) : winS(t, .44, .5) - winS(t, .64, .78); if (al <= 0) return;
      for (let i = 0; i < 8; i++) { const y = 3 + i * 4.1, x = 11 + hr(i * 3) * 6; vLn(c, [P.x - m * x, -y, P.x - m * (x + 7 + hr(i) * 16), -y], i % 3 ? '#ffffff' : this.col, .8 + hr(i * 7) * .9, al * .75); }      // 뒤로 흐르는 줄
    }
  },
  arc: {      // 뒤로 공중제비를 넘고, 하늘로 빛의 화살을 쏜다
    col: '#9dff6a', end: 1.02, gh: [.12, .62], tip: () => [11, 17.7],
    pose(t, S, O, J) {
      return { k: t < .68 ? 'idle' : (t < 1 ? 'up' : 'hit'), x: -5 * S(.1, .58) + 3 * S(.7, .9), y: 15 * J(.1, .58), flip: -6.2832 * S(.12, .57), sq: 1 - .2 * (S(0, .08) - S(.1, .16)) - .2 * (S(.56, .6) - S(.62, .7)), bend: -.8 * S(.68, .84) + .25 * O(1, 1.1) };
    },
    at: [[.1, u => dust(u.x, u.y, 5), 'slash'], [.58, u => winRing(u, 20, '#e4ffc8', .12), 'step'], [.72, null, 'cast'], [1, null, 'shoot'], [1.15, null, 'boom']],
    light(c, t, P, a, f) {
      if (!f) return; const S = (x, y) => winS(t, x, y), [x, y] = winTip(a, Object.assign({}, P, { bend: -.8 }), [13.5, 17.7]);
      if (t > .72 && t < 1) { const q = S(.72, .98); gl(c, x, -y, 3 + 6 * q, this.col, q); for (let i = 0; i < 6; i++) { const k = (t * 3 + hr(i)) % 1, an = hr(i * 5) * 6.28, r = 15 * (1 - k); gl(c, x + Math.cos(an) * r, -y + Math.sin(an) * r, 2, '#ffffff', k * q); } }
      const q = winO(t, 1, 1.2), fly = k => [x + 24 * k - 9 * k * k, -y - 18 * k - 32 * k * k];      // 화살이 휘어 오르는 길: 다른 사람의 머리 위 하늘까지
      if (q > 0 && t < 1.36) { const p = [], al = 1 - S(1.16, 1.36); for (let i = 0; i <= 8; i++) p.push(...fly(Math.max(0, q - .45) + (q - Math.max(0, q - .45)) * i / 8)); vLn(c, p, this.col, 4.4, al * .8); vLn(c, p, '#ffffff', 1.6, al); gl(c, ...fly(q), 6, this.col, al); }
      for (const [d, ox, oy, r, col] of [[1.17, 0, 0, 22, this.col], [1.36, -17, 5, 14, '#ffe07a'], [1.5, 14, 8, 13, '#8fe8ff']]) winBloom(c, fly(1)[0] + ox, fly(1)[1] + oy, r, t - d, col);
    }
  },
  mage: {      // 지팡이로 원을 그리고, 떠올라 돌며 별을 부른다
    col: '#c88aff', end: .95, tip: (a, u) => winTop(a, u),
    pose(t, S, O, J) {
      return { k: t < .4 ? 'mid' : 'up', turn: 6.2832 * S(.24, .56), y: 9 * S(.26, .7) + .9 * Math.sin((t - .7) * 4) * S(.7, 1), bend: -.1 * S(.7, .9) };
    },
    at: [[0, u => V('circle', u.x, u.y, { dur: B.endT, r: 24, col: '#b06aff', u, under: 1, runes: 1 }), 'cast'], [.3, u => vPart(u.x, u.y, 12, 'glow', ['#e8c8ff', '#9a6aff'], { up: 2.4, out: .6, spread: 1.6 }), 'magic'], [.95, u => winRing(u, 32, '#d8a8ff'), 'crit']],
    light(c, t, P, a, f) {
      const g = winS(t, .2, .6), r = 17 + 7 * winO(t, .95, 1.2); if (!g) return;
      for (let i = 0; i < 7; i++) { const an = t * 5 + i * .8976, z = Math.sin(an); if ((z > 0) !== !!f) continue; const X = Math.cos(an) * r * g, Y = -(P.y + 13) + z * r * .34 * g - Math.sin(t * 3 + i) * 1.6; gl(c, X, Y, 5.5, i % 2 ? '#8ff0ff' : this.col, .9 * g); c.globalAlpha = g; c.fillStyle = '#ffffff'; softStar(c, X, Y, 2.1); }
    }
  },
  priest: {      // 두 바퀴 돌고 지팡이를 들어 빛을 부른다
    col: '#ffe9a0', end: .82, tip: (a, u) => winTop(a, u),
    pose(t, S, O, J) {
      return { k: t < .56 ? 'idle' : 'up', turn: 12.566 * S(0, .5), y: 3 * J(0, .5) + 8 * J(.58, .96), sq: 1 - .16 * (S(.46, .56) - S(.58, .64)) - .1 * (S(.94, .98) - S(1, 1.08)), bend: .07 * Math.sin((t - 1) * 5) * S(1, 1.2) };
    },
    at: [[0, null, 'magic'], [.62, u => { V('pillar', u.x, u.y, { dur: 1.1, h: 120, w: 12, col: '#ffffff', col2: '#ffe07a', u, soft: 1, under: 1 }); V('wings', u.x, u.y, { dur: 1.2, s: 1.5, col: '#ffe9a0', col2: '#ffffff', u, under: 1 }); }, 'heal'], [.96, u => { winRing(u, 28, '#fff0b0'); vPart(u.x, u.y - 2, 10, 'feather', ['#ffffff', '#fff0c0'], { up: -.4, out: 1.4, r: 2.4, dur: 1.1, spread: 2.2 }); }]],
    light(c, t, P, a, f) { if (t > .7) return; const al = Math.min(1, t * 8) * (1 - winS(t, .5, .7)); for (let i = 0; i < 26; i++) { const k = i / 26, an = t * 15 - k * 5.2, z = Math.sin(an); if ((z > 0) !== !!f) continue; gl(c, Math.cos(an) * (13 - 3 * k), -(P.y + 4 + (1 - k) * 25 * winS(t, 0, .45)) + z * 4, 2.5 * (1 - k) + .8, i % 2 ? '#ffffff' : this.col, al * (1 - k)); } }
  },
  girl: {      // 좌우로 깡충깡충 뛰다가 한 바퀴 돌며 높이
    col: '#ff9ad0', end: 1.06, gh: [.64, 1.04], tip: (a, u) => winTop(a, u),
    pose(t, S, O, J) {
      const w = J(0, .27) - J(.28, .55); return { k: 'up', x: 4 * S(0, .26) - 8 * S(.28, .54) + 4 * S(.62, 1), y: 6 * J(0, .27) + 6 * J(.28, .55) + 15 * J(.62, 1.04), turn: 6.2832 * S(.64, 1.02), rot: .1 * w, bend: .14 * w + .1 * Math.sin((t - 1.04) * 7) * S(1.04, 1.2), sq: 1 - .18 * (S(.53, .58) - S(.61, .67)) - .18 * (S(1.02, 1.06) - S(1.08, 1.16)) };
    },
    at: [[0, u => winPetal(u, 4), 'swap'], [.28, u => winPetal(u, 4), 'swap'], [.62, u => winPetal(u, 8), 'magic'], [1.04, u => { winPetal(u, 16); winRing(u, 28, '#ffc0e0', .08); }, 'heal']], light() { }
  }
};
/* 지팡이(12단 보병은 대검)를 치켜든 그림(up)에서 잰 끝의 자리. 단마다 x, y */
const WIN_TIP = {
  mage: [9.4, 35.1, 6.1, 34.3, 8.6, 35.8, -5.4, 30, 7.2, 34.4, 7.4, 33.8, 6.9, 32.4, 7.9, 33.8, 7.9, 33.8, -5.3, 28.2, -7.9, 27.9, 12.5, 39.4],
  magef: [8.6, 28.9, 6.1, 34.4, -8.5, 27.5, -5.6, 27.9, -5, 27.9, -5.3, 27.9, -6.4, 28.2, 6.9, 33.3, -6, 27.8, -5.7, 28.6, -8.5, 28.6, 13.1, 40],
  priest: [4.4, 34.2, -6, 27.8, -3.3, 28, -4.4, 27.8, -3.5, 27.8, 7.6, 33, -7.6, 28, -3.6, 28.5, -2.9, 27.5, -3.8, 27.9, 7.6, 30.3, -4.2, 33.3],
  priestf: [-5.7, 27.8, -5.6, 27.9, -5.1, 27.9, -4.7, 27.2, -5.6, 27.8, -6.5, 27.5, -5.3, 28.2, -4.4, 27.8, -5.3, 28.2, -4.7, 27.8, -4.9, 27.5, 8, 35.1],
  girlm: [12.9, 24.3, 9.4, 36.1, 13.3, 24.7, 8.5, 34.7, 11.4, 36.5, -8, 33.8, 7.9, 34.7, 8.8, 35.1, 8.6, 34.2, 11.1, 28.6, 8.8, 33.8, 13.7, 39],
  girl: [13.5, 25, -8, 28.2, -7.2, 29.3, 9, 36.5, 12, 35.8, 9.7, 34.4, -4.2, 28.3, 12.9, 27.2, 9.4, 35.1, -6.5, 27.9, 11.1, 28.6, -8.7, 31.9],
  inf: [13.3, 41.3], inff: [14.8, 40]
};
const winTop = (a, u) => WIN_TIP[artName(u.cls, '', u.who, u.sex)].slice(u.cls === 'inf' ? 0 : u.tier * 2 - 2).slice(0, 2);
const winKind = c => c.who === 'girl' && c.cls === 'priest' ? 'girl' : c.cls;
const winOn = u => u.kind === 'cmd' && !u.dead && B.on && B.win && !!u.spr.raw;      // 지금 이 동작을 하는 유닛인가. 시나리오는 결과 창이 떠 있는 동안에도 마지막 자세로 있다
const winAt = u => WIN_T - B.endT - allies().indexOf(u) * WIN_GAP;      // 이 유닛의 동작이 시작된 뒤 몇 초
function winPose(u, t) {
  const K = WIN[winKind(u.c)], P = Object.assign({ k: 'idle', x: 0, y: 0, turn: 0, flip: 0, rot: 0, px: 0, bend: 0, sq: 1, arm: 0 }, t > 0 ? K.pose(t, (a, b) => winS(t, a, b), (a, b) => winO(t, a, b), (a, b) => winJ(t, a, b)) : null);
  if (K === WIN.inf && u.c.tier > 11 && t > .54) P.k = 'up';      // 팔을 오리지 않는 12단은 칼을 치켜든 그림으로
  P.sq += .014 * winS(t, K.end + .1, K.end + .4) * Math.sin((t - K.end) * 6); return P;      // 버티는 동안의 숨
}
function winBeat(dt) {      // 전투 갱신 한 번 동안에 낼 효과와 소리. 그동안 둘레는 어두워지고 이긴 사람만 빛난다
  FEEL.night = Math.max(FEEL.night, clamp(B.endT * 3, 0, .5));
  allies().forEach((u, i) => {
    const K = WIN[winKind(u.c)], t = winAt(u), now = s => s >= t && s < t + dt; for (const [s, fn, snd] of K.at) if (now(s)) { if (fn) fn(u); if (snd && !i) sfx(snd); }
    if (now(K.end)) { const P = winPose(u, K.end + .2); V('sun', u.x, u.y, { dur: B.endT, col: K.col, u, dx: P.x, up: 15 + P.y, under: 1 }); }
  });
}

/* ---------- 빛 ---------- */
function winArc(c, x, y, r, a0, a1, w, col, al) {      // 무기가 지나간 자국: 꼬리(a0)에서 머리(a1)로 갈수록 굵다
  if (al <= 0 || Math.abs(a1 - a0) < .06) return;
  for (const [q, k, m] of [[1, col, .75], [.5, '#ffffff', .95]]) { const p = []; for (let i = 0; i <= 16; i++) { const a = a0 + (a1 - a0) * i / 16; p.push(x + Math.cos(a) * r, y + Math.sin(a) * r); } for (let i = 16; i >= 0; i--) { const e = i / 16, a = a0 + (a1 - a0) * e, s = r - w * q * e * (1 - Math.pow(e, 9)); p.push(x + Math.cos(a) * s, y + Math.sin(a) * s); } c.globalAlpha = al * m; c.fillStyle = k; vPg(c, p); }
}
function winBloom(c, x, y, r, t, col) {      // 하늘에서 터지는 불꽃
  const k = t / .7; if (k <= 0 || k >= 1) return; const g = eo(k * 1.5), a = 1 - k * k; gl(c, x, y, r * (.5 + .5 * g), col, a * .7); if (k < .2) gl(c, x, y, r * .6, '#ffffff', 1 - k * 5);
  for (let i = 0; i < 14; i++) { const an = i * .4488 + hr(i + r) * .3, d = r * g * (i % 2 ? 1 : .66), X = x + Math.cos(an) * d, Y = y + Math.sin(an) * d + 7 * k * k; vLn(c, [x + (X - x) * .62, y + (Y - y) * .62, X, Y], i % 3 ? col : '#ffffff', 1.1 * (1 - k * .5), a * .9); gl(c, X, Y, 2.2, '#ffffff', a); }
}
function winGlint(c, x, y, t, col) {      // 무기 끝의 번쩍임: 크게 터졌다가 잔잔히 반짝인다
  const s = t < .09 ? 1.4 * t / .09 : .6 + .8 * Math.exp(-(t - .09) * 12) + .1 * Math.sin(t * 11), L = 11 * s; gl(c, x, -y, 7.5 * s, col, .8); gl(c, x, -y, 3.4 * s, '#ffffff', 1);
  c.save(); c.translate(x, -y); c.rotate(t * .7); c.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) { c.rotate(.7854); c.globalAlpha = i % 2 ? .7 : .95; const l = i % 2 ? L * .45 : L; vPg(c, [0, -.9, l, 0, 0, .9]); } c.restore();
}

/* ---------- 몸 ---------- */
/* 보병: 서 있는 그림에서 칼 든 팔만 오려 돌린다. 남녀 열두 단의 몸과 팔 자리가 같아서 선 하나로 오려진다. 좌표는 팔 기준점에서 잰 게임 단위(위가 +)이고 at 은 어깨, 가로 기준은 얼굴 자리이고 여자는 거기서 f 만큼 오른쪽.
   망토가 있는 4단부터는 더 바짝(tight) 자른다. 12단은 서 있는 자세가 달라서 오리지 않고 칼을 치켜든 그림(up)을 쓴다. 보병을 새로 그리면 다시 잰다(test/art.js 가 알려 준다) */
const SWING_ARM = {
  at: [3.5, 14.3], f: .93,
  cut: [[2.9, 14.6], [2.95, 13.2], [3, 10.9], [3.1, 10.2], [3.45, 9.3], [3.72, 8.5], [3.87, 7.6], [3.87, 6.9], [16, -5.2], [22, -5.2], [22, 12.9], [5.6, 12.9], [4.9, 14], [4.3, 14.9]],
  tight: [[2.9, 14.6], [2.95, 13.2], [3, 10.9], [3.1, 10.2], [3.45, 9.75], [3.75, 9.1], [3.9, 8.5], [3.95, 7.6], [4.9, 7.2], [5.6, 6.95], [8.5, 4.15], [16, -3.3], [22, -3.3], [22, 12.9], [4.75, 12.9], [4.65, 13.6], [4.3, 14.9]]
};
function armOf(k) { const q = /^inf(f?)(\d+)$/.exec(k); return q && q[2] !== '12' ? { x: ART_META[k].face[0] + (q[1] ? SWING_ARM.f : 0), y: q[1] ? -.3 : 0, cut: q[2] > 3 ? SWING_ARM.tight : SWING_ARM.cut } : null; }
/* 창병과 궁병: 다리는 딛고 선 채 윗몸을 크게 젖힌다. 허리는 잘게 썰어 이어지게 굽히고, 그 바깥(무기, 망토, 머리)은 한 덩어리로 돌린다. 어디까지가 다리와 허리인지는 그림에서 잰다 */
const WAIST = [9, 14.5, 18];      // 굽는 허리의 아래와 위 높이, 써는 수
function winShape(f) {      // 발의 왼쪽 끝(l)과, 높이 13 부터 반 단위씩 6.5 까지 몸통과 활 사이의 자리(r). 그림을 읽을 수 없으면(file:// 로 열었을 때) 1단 그림의 값
  try {
    const W = f.c.width, q = W / f.w, d = f.c.getContext('2d').getImageData(0, 0, W, f.c.height).data, on = (x, y) => d[(Math.round((f.ay - y) * q) * W + x) * 4 + 3] > 60, r = []; let l = 0; while (l < W && !on(l, 1)) l++;
    for (let y = 13; y > 6; y -= .5) { let i = Math.round((f.ax + 1) * q), j; const e = i + 3 * q; while (i < e && !on(i, y)) i++; while (i < W && on(i, y)) i++; for (j = i; j < W && !on(j, y);) j++; r.push(i / q - f.ax + Math.min(.35, (j - i) / q / 2)); }
    r[13] = r[13] > r[12] + .9 ? r[12] - .35 : Math.max(r[12], r[13]); return { l: l / q - f.ax, r };      // 맨 아래에서 활 끝이 옷자락에 붙은 그림과 다리 사이가 갈라진 그림
  } catch (e) { return { l: -7.3, r: [3.4, 3.4, 3.4, 3.4, 3.4, 3.5, 3.9, 4.2, 4.5, 4.7, 5, 5.3, 5.4, 5.8] }; }
}
function winWaist(a, m) {      // 허리와 다리의 둘레: 다리 왼쪽 → 옆구리 → 무기 쪽
  const pike = a.cut === 'pike', l = m.l - (pike ? 1 : .5), h = Math.max(l, pike ? -5.5 : -4.7), e = m.r[13] + .35;
  return [[l, -2], [l, pike ? 3.4 : 1], [h, 8], [h - .7, 8], [h - .7, 14.2]].concat(pike ? [[7.8, 14.2], [7.8, 8.6], [99, 8.6]] : m.r.map((x, i) => [x, i ? 13 - i / 2 : 14.2]).concat([[e, 5.4], [e, 3], [99, 3]]));
}
function winCut(g, a, part, k, sp) {      // 그림에서 한 조각만 남긴다. 1 칼 든 팔 · 2 팔을 뺀 나머지 · 3 허리 바깥 · 4 허리와 다리
  const p = new Path2D(), poly = L => { L.forEach(([x, y], i) => i ? p.lineTo(x, -y) : p.moveTo(x, -y)); p.closePath(); };
  if (part < 3) poly(a.arm.cut.map(([x, y]) => [a.arm.x + x, a.arm.y + y]));
  else { const L = winWaist(a, winShape(sp.raw(k))); if (part === 4) { L[3][0] -= .4; L[4][0] -= .4; L[4][1] = L[5][1] = 15.3; } poly(L.concat([[99, -99], [L[0][0], -99]])); }      // 4 는 조금 넉넉히 오려 이음매를 덮는다
  if (part === 2 || part === 3) p.rect(-99, -99, 198, 198); g.clip(p, 'evenodd');
}
function winSpin(p, x, y, a) { const dx = p[0] - x, dy = p[1] - y, s = Math.sin(a), k = Math.cos(a); return [x + dx * k + dy * s, y - dx * s + dy * k]; }
function winTip(a, P, p) {      // 그림의 점 p 가 이 자세에서 놓이는 자리 (winBody 와 같은 순서로 옮긴다)
  if (a.arm && P.arm && P.k === 'idle') p = winSpin(p, a.arm.x + SWING_ARM.at[0], a.arm.y + SWING_ARM.at[1], -P.arm);
  if (P.bend) { const [H0, H1, N] = WAIST, d = (H1 - H0) / N; let x = 0, y = H0; for (let i = 1; i < N; i++) { x += d * Math.sin(P.bend * i / N); y += d * Math.cos(P.bend * i / N); } p = winSpin([p[0] + x, p[1] - H1 + d + y], x, y, P.bend); }
  p = winSpin(winSpin([p[0] * (Math.cos(P.turn) < 0 ? -1 : 1), p[1] * P.sq], P.px, 0, P.rot), 0, 14, P.flip); return [p[0] + P.x, p[1] + P.y];
}
function winBody(c, sp, P, how) {      // 자세대로 몸 하나. how: 없으면 그림 그대로, 'halo' 와 색이면 둘레의 빛, 색이면 단색(잔상)
  const a = sp.art, w = Math.cos(P.turn), [H0, H1, N] = WAIST, d = (H1 - H0) / N, halo = how && how[0] === 'h', pad = halo ? 5 : 0;
  const slice = (f, lo, hi) => {      // 발에서 잰 높이 lo~hi 만
    const im = !how ? f.c : (halo ? softHalo(f, how.slice(4)) : softWhite(f, how)), W = f.w + pad * 2, H = f.h + pad * 2, q = im.height / H, ay = f.ay + pad, y0 = Math.max(0, ay - hi), y1 = Math.min(H, ay - lo);
    if (y1 > y0) c.drawImage(im, 0, y0 * q, im.width, (y1 - y0) * q, -f.ax - pad, y0 - ay, W, y1 - y0);
  };
  const at = (n, draw) => { c.save(); c.translate(0, -H0); for (let i = 1; i <= n; i++) { c.rotate(P.bend / N); if (i < n) c.translate(0, -d); } c.translate(0, H0 + (n - 1) * d); draw(); c.restore(); };      // 허리의 n 번째 조각이 놓이는 자리
  c.save(); c.translate(P.x, -P.y - 14); c.rotate(P.flip); c.translate(P.px, 14); c.rotate(P.rot); c.translate(-P.px, 0); c.scale((w < 0 ? -1 : 1) * (.4 + .6 * Math.abs(w)) * (1.6 - P.sq * .6), P.sq);
  const swing = a.arm && P.k === 'idle' && P.arm, big = P.bend && a.cut, f = sp.raw(P.k, swing ? 2 : (big ? 4 : 0)), arm = () => at(N, () => { const X = a.arm.x + SWING_ARM.at[0], Y = -a.arm.y - SWING_ARM.at[1]; c.translate(X, Y); c.rotate(-P.arm); c.translate(-X, -Y); slice(sp.raw('idle', 1), -99, 99); });
  if (swing) arm();      // 어깨 이음매가 어깨받이에 가리게 팔을 먼저
  if (!P.bend) slice(f, -99, 99);
  else { if (big) at(N, () => slice(sp.raw(P.k, 3), -99, 99)); slice(f, -99, H0 + .4); for (let i = 1; i <= N; i++) at(i, () => slice(f, H0 + (i - 1) * d - .7, i < N ? H0 + i * d : 99)); }
  c.restore();
}
function winDraw(c, u, px, py, P) {      // 05 의 softUnit 이 부른다. (px, py) 는 발밑
  const K = WIN[winKind(u.c)], sp = u.spr, a = sp.art, t = winAt(u), e = t - K.end, glow = u.c.tier >= 12 ? champCol(u.c) : null;
  const lit = fn => { if (t <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; fn(); c.restore(); };
  c.save(); c.translate(px, py); if (u.face < 0) c.scale(-1, 1);
  lit(() => K.light(c, t, P, a, 0));
  if (K.gh && t > K.gh[0] && t < K.gh[1]) for (const [d, al] of [[.1, .16], [.05, .3]]) { c.globalAlpha = al; winBody(c, sp, winPose(u, t - d), K.col); }
  if (glow) { c.globalAlpha = .6 + .3 * Math.sin(R.time * 6); winBody(c, sp, P, 'halo' + glow); }
  c.globalAlpha = 1; winBody(c, sp, P);
  lit(() => { K.light(c, t, P, a, 1); if (e > 0) { const [x, y] = winTip(a, P, K.tip(a, u.c)); winGlint(c, x, y, e, K.col); } });
  c.restore();
}
