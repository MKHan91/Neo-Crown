/* ================= 02 sprites · 픽셀 아트는 전부 코드로 그린다 ================= */
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function shade(hex, f) {
  if (f == null) f = 0.72;
  const n = parseInt(hex.slice(1, 7), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (f <= 1) { r = r * f | 0; g = g * f | 0; b = b * f | 0; }
  else { const k = f - 1; r = r + (255 - r) * k | 0; g = g + (255 - g) * k | 0; b = b + (255 - b) * k | 0; }
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
const OUTLINE = '#1b1526';
class Pix {
  constructor() { this.m = new Map(); }
  set(x, y, c) { if (c) this.m.set((x + 512) * 4096 + (y + 512), c); return this; }
  del(x, y) { this.m.delete((x + 512) * 4096 + (y + 512)); return this; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  stamp(rows, pal, ox, oy) {
    ox = ox || 0; oy = oy || 0;
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.' || ch === ' ') continue;
        if (ch === '_') { this.del(ox + c, oy + r); continue; }
        const col = pal[ch]; if (col) this.set(ox + c, oy + r, col);
      }
    }
    return this;
  }
  bake(ax, ay, outline) {
    if (outline === undefined) outline = OUTLINE;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const pts = [];
    for (const [k, c] of this.m) {
      const x = Math.floor(k / 4096) - 512, y = (k % 4096) - 512; pts.push([x, y, c]);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (!pts.length) { x0 = y0 = x1 = y1 = 0; }
    const pad = outline ? 1 : 0, w = x1 - x0 + 1 + pad * 2, h = y1 - y0 + 1 + pad * 2;
    const c = mkCanvas(w, h), g = c.getContext('2d');
    if (outline) { g.fillStyle = outline; for (const [x, y] of pts) { g.fillRect(x - x0 + pad - 1, y - y0 + pad, 3, 1); g.fillRect(x - x0 + pad, y - y0 + pad - 1, 1, 3); } }
    for (const [x, y, col] of pts) { g.clearRect(x - x0 + pad, y - y0 + pad, 1, 1); g.fillStyle = col; g.fillRect(x - x0 + pad, y - y0 + pad, 1, 1); }
    return { c, w, h, ax: ax - x0 + pad, ay: ay - y0 + pad };
  }
}
function sprFlip(s) {
  if (!s.f) { const c = mkCanvas(s.w, s.h), g = c.getContext('2d'); g.translate(s.w, 0); g.scale(-1, 1); g.drawImage(s.c, 0, 0); s.f = { c, w: s.w, h: s.h, ax: s.w - s.ax, ay: s.ay }; s.f.f = s; }
  return s.f;
}
function sprWhite(s) {
  if (!s.wh) { const c = mkCanvas(s.w, s.h), g = c.getContext('2d'); g.drawImage(s.c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, s.w, s.h); s.wh = { c, w: s.w, h: s.h, ax: s.ax, ay: s.ay }; }
  return s.wh;
}
function sprScale(s, k) {
  const c = mkCanvas(s.w * k, s.h * k), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s.c, 0, 0, s.w * k, s.h * k);
  return { c, w: s.w * k, h: s.h * k, ax: s.ax * k, ay: s.ay * k };
}
function blit(ctx, s, x, y) { ctx.drawImage(s.c, Math.round(x - s.ax), Math.round(y - s.ay)); }
function S(rows, pal, ax, ay, outline) {
  return new Pix().stamp(rows, pal, 0, 0).bake(ax == null ? Math.floor(rows[0].length / 2) : ax, ay == null ? rows.length : ay, outline);
}
function specTwo(rows, pal, extra) {      // 숨쉬는 2프레임
  const ax = Math.floor(rows[0].length / 2);
  const a = new Pix().stamp(rows, pal, 0, 0); if (extra) extra(a);
  const b = new Pix().stamp(rows.slice(1), pal, 0, 1); if (extra) extra(b);
  return { fr: [a.bake(ax, rows.length), b.bake(ax, rows.length)], mode: 'two', h: rows.length + 2 };
}
function specScale(sp, k) { return { fr: sp.fr.map(f => sprScale(f, k)), mode: sp.mode, h: sp.h * k, fly: sp.fly, big: true }; }

/* ---------- 사람형 (정면 치비) ---------- */
const HB = [
  '....hhhhhh....',
  '..hhhhhhhhhh..',
  '.hhhhhhhhhhhh.',
  '.hhhhhhhhhhhh.',
  '.hhhhsssshhhh.',
  '.hhsesssseshh.',
  '.hhsesssseshh.',
  '..hssssssssh..',
  '...sSSSSSSs...',
  '...aaaaaaaa...',
  '..aaaaaaaaaa..',
  '..sabbbbbbas..',
  '...aaaaaaaa...',
  '...AAAAAAAA...',
];
const LEGS = [
  ['....ll..ll....', '....LL..LL....'],
  ['....ll..ll....', '....LL........'],
  ['....ll..ll....', '........LL....'],
];
const ROBE = ['..aaaaaaaaaa..', '..AAAAAAAAAA..'];
const HEAD = {
  helm: { y: -1, rows: ['......pp......', '....mmmmmm....', '..mmmWWmmmmm..', '.mmmWmmmmmmmm.', '.mmmmmmmmmmmm.', '.MMMMssssMMMM.', '.mm........mm.', '.mm........mm.', '..m........m..'] },
  full: { y: -2, rows: ['......pp......', '.....pppp.....', '....mmmmmm....', '..mmmWWmmmmm..', '.mmmWmmmmmmmm.', '.mmmmmmmmmmmm.', '.MMMMMMMMMMMM.', '.mmkkkmmkkkmm.', '.mmmmmmmmmmmm.', '..mmmMMMMmmm..', '...mmmmmmmm...'] },
  hood: { y: 0, rows: ['....cccccc....', '..cccccccccc..', '.cccccccccccc.', '.ccCCCCCCCCcc.', '.ccC......Ccc.', '.cc........cc.', '.cc........cc.', '..c........c..', '..cc......cc..'] },
  hat: { y: -6, rows: ['........tt....', '.......ttt....', '......tttt....', '.....ttttt....', '....tttttt....', '...tttttttt...', '...bbbbbbbb...', 'tttttttttttttt', '.TTTTTTTTTTTT.'] },
  mitre: { y: -4, rows: ['......ww......', '.....wwww.....', '....wwggww....', '....wggggw....', '...wwwggwww...', '...wwwggwww...', '..gggggggggg..'] },
  circlet: { y: 2, rows: ['.gggggjjggggg.'] },
  band: { y: 3, rows: ['.rrrrrrrrrrrr.'] },
  horns: { y: -3, rows: ['o............o', 'oo..........oo', '.oo........oo.', '..o........o..'] },
  crown: { y: -3, rows: ['...r..gg..r...', '...g.gggg.g...', '...gggggggg...'] },
  ears: { y: 4, rows: ['s............s', 'ss..........ss', '.s..........s.'] },
  skull: { y: 5, rows: ['....kk..kk....', '....kk..kk....', '......kk......', '...sksksksk...'] },
};
const SPEAR_ROWS = ['.w.', 'wwv', 'wwv', '.w.', 'rx.'].concat(new Array(16).fill('.x.'));
const WPN = {
  sword: { x: 11, y: 0, rows: ['.w..', '.wv.', '.wv.', '.wv.', '.wv.', '.wv.', '.wv.', '.wv.', '.wv.', 'gggg', '.xx.', '.x..'] },
  gsword: { x: 10, y: -5, rows: ['..w..', '.wwv.', '.wwv.', '.wwv.', '.wwv.', '.wwv.', '.wwv.', '.wwv.', '.wwv.', '.wwv.', '.wwv.', '.wwv.', '.wwv.', '.wwv.', 'ggggg', '..x..', '..x..'] },
  dagger: { x: 11, y: 5, rows: ['.w..', '.wv.', '.wv.', '.wv.', 'gggg', '.x..', '.x..'] },
  spear: { x: 12, y: -5, rows: SPEAR_ROWS },
  bow: { x: 12, y: 2, rows: ['.x..', 'w.x.', 'w..x', 'w..x', 'w..x', 'w..x', 'w..x', 'w..x', 'w..x', 'w..x', 'w.x.', '.x..'] },
  staff: { x: 12, y: -1, rows: ['.q.', 'qQq', '.q.', 'gxg'].concat(new Array(13).fill('.x.')) },
  mace: { x: 12, y: 0, rows: ['.g.', 'gwg', 'ggg', '.g.'].concat(new Array(12).fill('.y.')) },
  club: { x: 11, y: 2, rows: ['.xxx', 'xxxx', 'xkxx', 'xxxx', '.xx.', '.xx.', '.x..', '.x..', '.x..'] },
};
const SHIELD = ['.mmm.', 'mcccm', 'mcwcm', 'mcccm', '.mcm.', '..m..'];
function humanPal(o) {
  const metal = o.metal || '#aeb9c9', hood = o.hood || o.cloth, hat = o.hat || '#5a3f8f', skin = o.skin || '#f6cfa3';
  return {
    h: o.hair || skin, H: shade(o.hair || skin, .74), s: skin, S: shade(skin, .84), e: o.eye || '#2b2036',
    a: o.cloth, A: shade(o.cloth, .74), b: o.trim || shade(o.cloth, .6), l: o.legs || '#4a4458', L: o.boots || '#352a26',
    m: metal, M: shade(metal, .72), W: shade(metal, 1.45), p: o.plume || '#e5484d', c: hood, C: shade(hood, .68), t: hat, T: shade(hat, .7),
    w: '#eef3fa', v: '#9fb0c8', g: '#f0b541', j: o.gem || '#59d0ff', o: o.horn || '#e9dfc4', k: o.dark || '#241b2e', r: '#e5484d',
    y: '#d9b26a', q: o.orb || '#7ad7ff', Q: '#ffffff', x: o.wood || '#7a5230'
  };
}
// p 에 사람을 그린다. upper=true 면 상반신(0~12행)만.
function drawHuman(p, o, ox, oy, leg, upper) {
  const P = humanPal(o);
  if (o.cape && !upper) {
    const cc = o.cape, cs = shade(cc, .72);
    for (let y = 9; y <= 14; y++) { p.set(ox + 1, oy + y, y > 12 ? cs : cc); p.set(ox + 12, oy + y, y > 12 ? cs : cc); }
    p.set(ox + 2, oy + 13, cc); p.set(ox + 11, oy + 13, cc); p.set(ox + 2, oy + 14, cs); p.set(ox + 11, oy + 14, cs);
  }
  p.stamp(upper ? HB.slice(0, 13) : HB, P, ox, oy);
  if (!upper) p.stamp(o.robe ? ROBE : LEGS[leg || 0], P, ox, oy + 14);
  if (o.pauldron) [[2, 9], [3, 9], [10, 9], [11, 9]].forEach(([x, y]) => p.set(ox + x, oy + y, P.b));
  const hs = o.hairStyle;
  if (hs === 'long') [[1, 7], [12, 7], [1, 8], [2, 8], [11, 8], [12, 8], [1, 9], [12, 9], [1, 10], [12, 10]].forEach(([x, y]) => p.set(ox + x, oy + y, y > 8 ? P.H : P.h));
  else if (hs === 'spiky') [[5, -1], [8, -1], [3, 0], [10, 0], [2, 1], [11, 1]].forEach(([x, y]) => p.set(ox + x, oy + y, P.h));
  else if (hs === 'pony') [[13, 2], [13, 3], [13, 4], [13, 5], [12, 6], [13, 6]].forEach(([x, y]) => p.set(ox + x, oy + y, P.h));
  else if (hs === 'knot') p.rect(ox + 6, oy - 2, 2, 2, P.h);
  if (o.beard) { p.stamp(['...bbbbbbbb...', '....bbbbbb....'], { b: o.beard }, ox, oy + 8); }
  if (o.tail && !upper) [[11, 13], [12, 13], [13, 12], [13, 11]].forEach(([x, y]) => p.set(ox + x, oy + y, P.s));
  (o.face || []).forEach(k => p.stamp(HEAD[k].rows, P, ox, oy + HEAD[k].y));
  (o.head || []).forEach(k => p.stamp(HEAD[k].rows, P, ox, oy + HEAD[k].y));
  if (o.shield && !upper) p.stamp(SHIELD, Object.assign({}, P, { c: o.shield }), ox - 2, oy + 9);
  if (o.weapon && !upper) { const wp = WPN[o.weapon]; p.stamp(wp.rows, P, ox + wp.x, oy + wp.y); }
}
function humanoid(o) {
  const fr = [], n = o.robe ? 1 : 3;
  for (let f = 0; f < n; f++) { const p = new Pix(); drawHuman(p, o, 0, 0, f, false); fr.push(p.bake(7, 16)); }
  return { fr, mode: o.robe ? 'one' : 'walk', h: 20 + (o.head && (o.head.includes('hat') || o.head.includes('mitre')) ? 5 : 0) };
}
/* ---------- 기수 (옆모습 말 + 정면 상반신) ---------- */
const HORSE = [
  '................mm....',
  '...............mccc...',
  '..............mccecc..',
  '.............mmcccccc.',
  '..mccccccccccccccc....',
  '.mmcccccccccccccc.....',
  'mm.cccccccccccccc.....',
  'm..cccccccccccccc.....',
  'm..CCCCCCCCCCCCCC.....',
];
const HORSE_LEGS = [
  ['...cc..cc....cc.cc....', '...cc..cc....cc.cc....', '...kk..kk....kk.kk....'],
  ['..cc....cc..cc...cc...', '.cc.....cc...cc..cc...', '.kk.....kk...kk..kk...'],
];
function rider(o) {
  const fr = [];
  for (let f = 0; f < 2; f++) {
    const p = new Pix();
    const hp = { c: o.coat, C: shade(o.coat, .74), m: o.mane, e: o.heye || '#241b2e', k: '#2a2230' };
    p.stamp(HORSE, hp, 0, 0); p.stamp(HORSE_LEGS[f], hp, 0, 9);
    // 안장
    const sd = o.saddle || '#8a2a3a';
    p.rect(5, 5, 8, 1, sd); p.rect(6, 6, 6, 1, shade(sd, .75));
    drawHuman(p, o, 1, -8, 0, true);
    const P = humanPal(o);
    p.set(8, 5, P.l); p.set(8, 6, P.l); p.set(9, 6, P.l); p.rect(8, 7, 3, 1, P.L);
    // 랜스 + 깃발
    for (let y = -12; y <= 3; y++) p.set(13, y, P.x);
    p.set(13, -15, P.w); p.rect(12, -14, 3, 1, P.w); p.set(13, -13, P.v);
    const pn = o.pennant || '#e5484d';
    p.rect(14, -12, 3, 1, pn); p.rect(14, -11, 2, 1, pn); p.set(14, -10, shade(pn, .75));
    fr.push(p.bake(10, 12));
  }
  return { fr, mode: 'ride', h: 28 };
}

/* ---------- 지휘관 외형 (직업 × 전직 단계) ---------- */
function cmdLook(cls, tier) {
  const t = tier - 1;
  if (cls === 'inf') return {
    hair: '#7a4a2b', hairStyle: 'spiky', weapon: 'sword',
    cloth: ['#4f78b8', '#4f78b8', '#8794a8', '#c3cfe0', '#f3e2a0'][t], trim: ['#e9d8a6', '#e9d8a6', '#f0b541', '#4f78b8', '#e5484d'][t],
    shield: ['#b33a3a', '#b33a3a', '#3f5fa8', '#3f5fa8', '#f0b541'][t], head: t >= 1 ? ['helm'] : [],
    metal: ['#9aa7b8', '#9aa7b8', '#aeb9c9', '#d5deeb', '#f0c75a'][t], plume: ['#e5484d', '#e5484d', '#e5484d', '#4c8dff', '#ffffff'][t],
    pauldron: t >= 2, cape: [null, null, null, '#3f5fa8', '#c7343f'][t], legs: t >= 2 ? '#5a6478' : '#4a4458'
  };
  if (cls === 'pike') return {
    hair: '#2f5d50', weapon: 'spear',
    cloth: ['#4e9a63', '#4e9a63', '#7f9a86', '#b9d3c0', '#e6f2d5'][t], trim: ['#e9d8a6', '#e9d8a6', '#f0b541', '#2f7d54', '#f0b541'][t],
    head: t >= 1 ? ['helm'] : ['band'], metal: ['#a8b3a0', '#a8b3a0', '#b4c2b0', '#d8e6d8', '#f0c75a'][t], plume: ['#4e9a63', '#4e9a63', '#4e9a63', '#1f9d74', '#7ce38b'][t],
    pauldron: t >= 2, cape: [null, null, null, '#2f7d54', '#1f9d74'][t], legs: t >= 2 ? '#56685a' : '#4a4458'
  };
  if (cls === 'cav') return {
    hair: '#c8553d', hairStyle: 'spiky',
    cloth: ['#c96a3a', '#c96a3a', '#8794a8', '#c3cfe0', '#f3e2a0'][t], trim: ['#e9d8a6', '#e9d8a6', '#f0b541', '#c96a3a', '#e5484d'][t],
    head: t >= 1 ? ['helm'] : [], metal: ['#9aa7b8', '#9aa7b8', '#aeb9c9', '#d5deeb', '#f0c75a'][t], plume: ['#f08a3c', '#f08a3c', '#f08a3c', '#e5484d', '#ffffff'][t],
    pauldron: t >= 2, coat: ['#b88a5a', '#b88a5a', '#8d6b4a', '#e8e4da', '#f4f0e6'][t], mane: ['#5a3d24', '#5a3d24', '#3a2a1a', '#a8a39a', '#f0b541'][t],
    pennant: ['#f08a3c', '#f08a3c', '#e5484d', '#4c8dff', '#f0b541'][t], saddle: ['#8a2a3a', '#8a2a3a', '#3f5fa8', '#3f5fa8', '#c7343f'][t], rider: 1
  };
  if (cls === 'arc') return {
    hair: '#e3c15a', hairStyle: 'pony', weapon: 'bow',
    cloth: ['#8a6a3f', '#8a6a3f', '#3f7d48', '#5aa88a', '#e8f0c8'][t], trim: ['#4e9a63', '#4e9a63', '#e9d8a6', '#f0b541', '#f0b541'][t],
    head: t >= 1 ? ['hood'] : [], hood: ['#4e8a50', '#4e8a50', '#2f6b3a', '#2c7a6a', '#d9b84a'][t],
    cape: [null, null, '#2f6b3a', '#2c7a6a', '#d9b84a'][t], legs: '#5a4a3a'
  };
  if (cls === 'mage') return {
    hair: '#8c5bd6', hairStyle: 'long', weapon: 'staff', robe: 1,
    cloth: ['#6a4fb0', '#6a4fb0', '#3f5fc0', '#a8324a', '#f1e9ff'][t], trim: ['#f0b541', '#f0b541', '#ffd23f', '#f0b541', '#f0b541'][t],
    head: t >= 1 ? ['hat'] : [], hat: ['#4a3690', '#4a3690', '#2f4aa0', '#7a2238', '#5a3fb0'][t], orb: ['#7ad7ff', '#7ad7ff', '#ffd23f', '#ff8a3c', '#ffffff'][t]
  };
  return {
    hair: '#dfe6f0', hairStyle: 'long', weapon: 'mace', robe: 1,
    cloth: ['#f2efe6', '#f2efe6', '#f2efe6', '#fdf6d8', '#ffffff'][t], trim: ['#59a7d9', '#59a7d9', '#f0b541', '#e5484d', '#f0b541'][t],
    head: [[], ['circlet'], ['mitre'], ['mitre'], ['mitre']][t], cape: [null, null, null, '#e5484d', '#f0b541'][t]
  };
}
const _cmdSpr = {};
function cmdSprite(cls, tier) {
  if (G.gfx === 'soft') return softCmd(cls, tier);
  const k = cls + tier;
  if (!_cmdSpr[k]) { const o = cmdLook(cls, tier); _cmdSpr[k] = o.rider ? rider(o) : humanoid(o); }
  return _cmdSpr[k];
}

/* ---------- 몬스터 도트 ---------- */
const ART = {
  blob: ['....bbbbbb....', '..bbBBBBBBbb..', '.bbBwBBBBBBbb.', '.bBBBBBBBBBBb.', 'bbBBBBBBBBBBbb', 'bbbebbbbbbebbb', 'bbbebbbbbbebbb', 'bbbbbbmmbbbbbb', 'dbbbbbbbbbbbbd', '.ddbbbbbbbbdd.', '..dddddddddd..'],
  rabbit: ['..ww....ww..', '..wp....pw..', '..wp.yy.pw..', '..ww.yy.ww..', '..wwwwwwww..', '.wwwwwwwwww.', '.wwewwwweww.', '.wwewwwweww.', '.wwwwppwwww.', '..wwwwwwww..', '.wwwwwwwwww.', '.wWwwwwwwWw.', '.wwWW..WWww.', '..ww....ww..'],
  acorn: ['.....kk.....', '...CCCCCC...', '..CcCcCcCC..', '.CCcCcCcCcC.', '.CCCCCCCCCC.', '.nnnnnnnnnn.', '.nnennnnenn.', '.nnennnnenn.', '.nnnnnnnnnn.', '..nnnNNnnn..', '...nnnnnn...', '...k....k...'],
  beeBody: ['....k....k....', '.....k..k.....', '....yyyyyy....', '...yeyyyyey...', '...yeyyyyey...', '...kkkkkkkk...', '...yyyyyyyy...', '...kkkkkkkk...', '....yyyyyy....', '.....kkkk.....', '......kk......'],
  wingA: ['qq..........qq', 'qqq........qqq', '.qq........qq.'],
  wingB: ['.qq........qq.', 'qqq........qqq', 'qq..........qq'],
  batA: ['pp............pp', 'ppp..p....p..ppp', 'pppp.pp..pp.pppp', 'PppppppppppppppP', '.PpppprpprppppP.', '..PPppppppppPP..', '....ppwppwpp....', '.....pppppp.....', '......p..p......'],
  batB: ['................', '.....p....p.....', '.....pp..pp.....', '..pppppppppppp..', '.ppppprpprppppp.', 'pppPppppppppPppp', 'ppP.ppwppwpp.Ppp', 'pP...pppppp...Pp', 'p.....p..p.....p'],
  shroom: ['....rrrrrr....', '..rrwwrrrrrr..', '.rrrwwrrrwwrr.', '.rrrrrrrrwwrr.', 'rrwwrrrrrrrrrr', 'rrwwrrrrrrwwrr', 'RRRRRRRRRRRRRR', '...cccccccc...', '...ceccccec...', '...ceccccec...', '...cccmmccc...', '...cccccccc...', '..cCccccccCc..', '...CC....CC...'],
  wolf: ['..............g.g.', '.............ggggg', 'g...........gggegg', 'gg.........gggggww', '.gg..gggggggggggwk', '.gggggggggggggggw.', '..ggggggggggggggg.', '..gGGGGGGGGGgggg..'],
  wolfLegs: [['..gg.gg....gg.gg..', '..gg.gg....gg.gg..', '..kk.kk....kk.kk..'], ['..gg..gg..gg..gg..', '.gg...gg...gg.gg..', '.kk...kk...kk.kk..']],
  golem: ['.....gggggg.....', '....gGGGGGGg....', '....gyGGGGyg....', '....gGGGGGGg....', '..gggggggggggg..', '.gGGgGGGGGGgGGg.', 'gGGGgGGmmGGgGGGg', 'gGGGgGGGGGGgGGGg', 'gGGg.gGGGGg.gGGg', 'gGGg.gGGGGg.gGGg', 'gGGg.gGGGGg.gGGg', '.gg..gGGGGg..gg.', '.....gGggGg.....', '....gGGg.gGGg...', '....gGGg.gGGg...', '....gggg.gggg...'],
  wisp: ['....c.....', '...cc.....', '...cCc....', '..cCCcc...', '.cCCWCCc..', '.cCWWWCc..', 'cCCeWeCCc.', 'cCCWWWCCc.', '.cCCCCCc..', '..ccccc...'],
  toad: ['..ggg......ggg..', '.gwkg......gkwg.', '.gggggggggggggg.', 'gggggggggggggggg', 'gGggggggggggggGg', 'ggmmmmmmmmmmmmgg', 'ggyyyyyyyyyyyygg', '.gyyyyyyyyyyyyg.', 'ggg.yyyyyyyy.ggg', 'gggg........gggg', 'GGG..........GGG'],
  // 펫
  ember1: ['...o....', '..oO....', '..oOo...', '.oOOOo..', 'oOeOeOo.', 'oOOWOOo.', '.oOOOo..', '..ooo...'],
  ember2: ['..o....o..', '..oo..oo..', '.oOo..oOo.', '.oOOooOOo.', 'oOOOOOOOOo', 'oOeOOOOeOo', 'oOeOWWOeOo', 'oOOWWWWOOo', '.oOOOOOOo.', '..oooooo..'],
  ember3: ['..r......r..', '..ro....or..', '.roOo..oOor.', '.rOOOooOOOr.', 'rOOOOOOOOOOr', 'rOeeOOOOeeOr', 'rOeeOWWOeeOr', 'rOOOWWWWOOOr', 'rOOWWWWWWOOr', '.rOOOOOOOOr.', '..rOOOOOOr..', '...rrrrrr...'],
  dew1: ['...b....', '..bBb...', '..bBb...', '.bBBBb..', 'bBeBeBb.', 'bBBBBBb.', 'bBBWBBb.', '.bbbbb..'],
  dew2: ['....gg....', '...g.b....', '...bBBb...', '..bBBBBb..', '.bBBBBBBb.', 'bBBeBBeBBb', 'bBBeBBeBBb', 'bBBBWWBBBb', '.bBBBBBBb.', '..bbbbbb..'],
  dew3: ['...y.yy.y...', '...yyyyyy...', '....bBBb....', '...bBBBBb...', '..bBBBBBBb..', '.bBBBBBBBBb.', 'bBBeeBBeeBBb', 'bBBeeBBeeBBb', 'bBBBBWWBBBBb', 'bBBBWWWWBBBb', '.bBBBBBBBBb.', '..bbbbbbbb..'],
  peb1: ['..ssss..', '.sLLsss.', 'sLssssSs', 'ssesseSs', 'ssesseSs', 'sSssssSs', '.SSSSSS.'],
  peb2: ['...ssss...', '..sLLsss..', '.sLssssSs.', '.ssessesS.', 'sssessesSs', 'sSssssssSs', 'sSsmmmmsSs', '.sSssssSs.', '.SS....SS.'],
  peb3: ['.....cc.....', '....cQQc....', '...sscQss...', '..sLLssssS..', '.sLssssssSs.', '.sseessees..', 'ssseesseesSs', 'sSssssssssSs', 'sSssmmmmssSs', 'sSssssssssSs', '.sSSssssSSs.', '.SSS....SSS.'],
};
function flyer(body, pal, wingsA, wingsB, wy) {
  const mk = (wings, dy) => { const p = new Pix(); p.stamp(wings, pal, 0, wy + dy); p.stamp(body, pal, 0, 0); return p.bake(Math.floor(body[0].length / 2), body.length + 4); };
  return { fr: [mk(wingsA, 0), mk(wingsB, 3)], mode: 'fly', fly: true, h: body.length + 6 };
}
function quad(pal, k) {      // 늑대류
  const mk = f => new Pix().stamp(ART.wolf, pal, 0, 0).stamp(ART.wolfLegs[f], pal, 0, 8).bake(9, 11);
  const sp = { fr: [mk(0), mk(1)], mode: 'ride', h: 14 };
  return k ? specScale(sp, k) : sp;
}
function buildMonsterSprites() {
  const M = {};
  const blobPal = { b: '#5fc46a', B: '#8fe08f', d: '#3f9a52', e: '#1b1526', w: '#f0fff0', m: '#2f6b3a' };
  M.blob = specTwo(ART.blob, blobPal);
  M.kingblob = specScale(specTwo(ART.blob, { b: '#f2c14e', B: '#ffe08a', d: '#c98f2a', e: '#1b1526', w: '#fffbe0', m: '#8a5a1a' },
    p => p.stamp(HEAD.crown.rows, { r: '#e5484d', g: '#fff1a8' }, 0, -3)), 2);
  M.rabbit = specTwo(ART.rabbit, { w: '#f4efe6', W: '#d2c8b8', p: '#f29bb0', e: '#1b1526', y: '#f0b541' });
  M.acorn = specTwo(ART.acorn, { k: '#3a2a1a', C: '#6b4423', c: '#8f5f33', n: '#e2b877', N: '#c9995a', e: '#1b1526' },
    p => { for (let y = -2; y <= 10; y++) p.set(12, y, '#7a5230'); p.set(12, -4, '#eef3fa'); p.set(12, -3, '#eef3fa'); p.set(11, -3, '#9fb0c8'); p.set(13, -3, '#9fb0c8'); });
  M.bee = flyer(ART.beeBody, { y: '#f7d046', k: '#2a2230', e: '#1b1526', q: '#e6f6ffd0' }, ART.wingA, ART.wingB, 1);
  const batPal = { p: '#7a5a9a', P: '#52386e', r: '#ff5a5a', w: '#ffffff' };
  M.bat = { fr: [S(ART.batA, batPal, 8, 13), S(ART.batB, batPal, 8, 13)], mode: 'fly', fly: true, h: 15 };
  M.cbat = { fr: [S(ART.batA, { p: '#5a6a8a', P: '#3a4660', r: '#ffd23f', w: '#fff' }, 8, 13), S(ART.batB, { p: '#5a6a8a', P: '#3a4660', r: '#ffd23f', w: '#fff' }, 8, 13)], mode: 'fly', fly: true, h: 15 };
  const mothPal = { p: '#c9a36a', P: '#a8548a', r: '#7cff8a', w: '#fff' };
  M.moth = { fr: [S(ART.batA, mothPal, 8, 13), S(ART.batB, mothPal, 8, 13)], mode: 'fly', fly: true, h: 15 };
  const gargPal = { p: '#7d8597', P: '#4f5668', r: '#ff3a3a', w: '#fff' };
  M.garg = specScale({ fr: [S(ART.batA, gargPal, 8, 12), S(ART.batB, gargPal, 8, 12)], mode: 'fly', fly: true, h: 13 }, 2);
  M.shroom = specTwo(ART.shroom, { r: '#d9463e', R: '#9c2f2a', w: '#fff4e0', c: '#f2e6c9', C: '#cdbf9c', e: '#1b1526', m: '#7a3b2a' });
  M.wolf = quad({ g: '#7d8597', G: '#596072', w: '#e4e8f0', e: '#ffd23f', k: '#241b2e' });
  M.wolfking = quad({ g: '#dfe6f0', G: '#a9b4c6', w: '#ffffff', e: '#59d0ff', k: '#241b2e' }, 2);
  M.golem = specTwo(ART.golem, { g: '#5c5766', G: '#8b8696', y: '#ffd23f', m: '#5fa55a' });
  M.cgolem = specScale(specTwo(ART.golem, { g: '#3f5a7a', G: '#6fa8d0', y: '#ffffff', m: '#bff0ff' }), 2);
  M.wisp = { fr: [S(ART.wisp, { c: '#3fa7d6', C: '#7fd4f5', W: '#ffffff', e: '#1b3a5a' }, 5, 14), S(ART.wisp, { c: '#4fb7e6', C: '#9fe4ff', W: '#ffffff', e: '#1b3a5a' }, 5, 15)], mode: 'fly', fly: true, h: 14 };
  const toadPal = { g: '#5e8f4a', G: '#44703a', w: '#ffffff', k: '#1b1526', m: '#2f4a2a', y: '#d9d28a' };
  M.toad = specTwo(ART.toad, toadPal);
  M.gtoad = specScale(specTwo(ART.toad, { g: '#7a6a9a', G: '#5a4a78', w: '#fff', k: '#1b1526', m: '#3a2a4a', y: '#e0c8e8' }), 2);
  M.marshlord = specScale(specTwo(ART.toad, { g: '#3f7a6a', G: '#2a5a50', w: '#ffe14a', k: '#1b1526', m: '#1f3a34', y: '#c8e0a0' },
    p => p.stamp(['..r..gg..r..', '..g.gggg.g..', '..gggggggg..'], { r: '#e5484d', g: '#f0b541' }, 2, -3)), 3);
  // 사람형 몬스터
  const gob = { skin: '#7fb35a', face: ['ears'], cloth: '#8a5a3a', trim: '#5a3a22', legs: '#5a4a3a' };
  M.leafsw = humanoid({ skin: '#cfe8b0', hair: '#3f8a47', hairStyle: 'spiky', cloth: '#5fa55a', trim: '#8a5a2f', legs: '#3f7a45', weapon: 'sword' });
  M.gobS = humanoid(Object.assign({}, gob, { weapon: 'dagger', shield: '#6a4a2a' }));
  M.gobP = humanoid(Object.assign({}, gob, { weapon: 'spear', head: ['band'] }));
  M.gobM = humanoid(Object.assign({}, gob, { weapon: 'staff', orb: '#ff6ad5', robe: 1, cloth: '#5a357a', head: ['hood'], hood: '#6a3f8f' }));
  M.gobchief = specScale(humanoid({ skin: '#6da24a', face: ['ears'], head: ['horns'], cloth: '#7a3a2a', trim: '#f0b541', pauldron: 1, cape: '#8a2a2a', weapon: 'club', legs: '#4a3a2a' }), 2);
  const skel = { skin: '#e9e2cf', face: ['skull'], cloth: '#5a5568', trim: '#3a3548', legs: '#d8d0b8', boots: '#b8b09a' };
  M.skelS = humanoid(Object.assign({}, skel, { weapon: 'sword' }));
  M.skelP = humanoid(Object.assign({}, skel, { weapon: 'spear' }));
  M.skelR = rider(Object.assign({}, skel, { coat: '#d8d0b8', mane: '#5a5568', pennant: '#5a5568', saddle: '#3a3548', heye: '#e5484d' }));
  const liz = { skin: '#4fae8a', hair: '#2f7d6a', hairStyle: 'spiky', eye: '#ffe14a', tail: 1, cloth: '#8a6a3f', trim: '#5a4428', legs: '#3f8a6f', boots: '#2f6a55' };
  M.lizP = humanoid(Object.assign({}, liz, { weapon: 'spear' }));
  M.lizS = humanoid(Object.assign({}, liz, { weapon: 'sword', shield: '#b88a3a', head: ['helm'], metal: '#b08a4a', plume: '#e5484d' }));
  M.lizR = rider(Object.assign({}, liz, { coat: '#6a9a4a', mane: '#3f6a2f', pennant: '#ffe14a', saddle: '#5a4428', heye: '#ffe14a' }));
  M.witch = humanoid({ skin: '#cfe0c0', hair: '#3a2a4a', hairStyle: 'long', head: ['hat'], hat: '#3a5a4a', cloth: '#2f4a3f', trim: '#9cff6a', robe: 1, weapon: 'staff', orb: '#9cff6a' });
  const dk = { skin: '#b8b0c0', cloth: '#3a3648', trim: '#8a2a3a', legs: '#2a2636', boots: '#1f1b2a', metal: '#4a4658', plume: '#8a2a3a', dark: '#ff5a5a', pauldron: 1 };
  M.dkS = humanoid(Object.assign({}, dk, { head: ['full'], weapon: 'sword', shield: '#5a2a3a' }));
  M.dkP = humanoid(Object.assign({}, dk, { head: ['full'], weapon: 'spear' }));
  M.dkA = humanoid(Object.assign({}, dk, { head: ['hood'], hood: '#2a2638', weapon: 'bow', pauldron: 0, dark: '#241b2e', eye: '#ff5a5a' }));
  M.dkH = humanoid(Object.assign({}, dk, { head: ['hood'], hood: '#4a1f3a', cloth: '#3a1830', robe: 1, weapon: 'staff', orb: '#ff4a8a', pauldron: 0, dark: '#241b2e', eye: '#ff5a5a' }));
  M.dkR = rider(Object.assign({}, dk, { head: ['full'], coat: '#2f2a3a', mane: '#8a2a3a', pennant: '#8a2a3a', saddle: '#5a2a3a', heye: '#ff5a5a' }));
  M.dkcap = humanoid(Object.assign({}, dk, { head: ['full'], metal: '#6a657a', plume: '#f0b541', trim: '#f0b541', cape: '#8a2a3a', weapon: 'sword', shield: '#f0b541' }));
  M.dkcap.elite = 1;
  M.wraith = specScale(rider({ skin: '#b8d8f0', cloth: '#3a4a6a', trim: '#59d0ff', head: ['full'], metal: '#4a5a7a', plume: '#59d0ff', dark: '#9ff0ff', pauldron: 1, coat: '#7fa8c8', mane: '#cfe8ff', pennant: '#59d0ff', saddle: '#2a3a5a', heye: '#9ff0ff' }), 2);
  M.darklord = specScale(humanoid({ skin: '#b8b0c0', cloth: '#241f30', trim: '#c7343f', legs: '#1a1624', boots: '#120f1a', head: ['full', 'horns'], metal: '#2e293c', plume: '#c7343f', dark: '#ff3a3a', horn: '#c7343f', pauldron: 1, cape: '#7a1f2a', weapon: 'gsword' }), 2);
  return M;
}
function buildPetSprites() {
  const e = { o: '#ff8a3c', O: '#ffd23f', W: '#fff7d6', e: '#3a1a10', r: '#e5484d' };
  const d = { b: '#5ab8f0', B: '#a8e0ff', W: '#ffffff', e: '#1b3a5a', g: '#5fc46a', y: '#f0b541' };
  const s = { s: '#9a94a8', S: '#6e6880', L: '#c4bfd0', e: '#1b1526', m: '#5fa55a', c: '#59d0ff', Q: '#dff6ff' };
  const mk = (rows, pal) => S(rows, pal, Math.floor(rows[0].length / 2), rows.length);
  return {
    ember: [mk(ART.ember1, e), mk(ART.ember2, e), mk(ART.ember3, e)],
    dew: [mk(ART.dew1, d), mk(ART.dew2, d), mk(ART.dew3, d)],
    pebble: [mk(ART.peb1, s), mk(ART.peb2, s), mk(ART.peb3, s)],
  };
}
function buildNpcSprites() {
  return {
    chief: humanoid({ hair: '#f1f1f1', hairStyle: 'knot', beard: '#f1f1f1', cloth: '#7a4a8a', trim: '#f0b541', robe: 1 }),
    shop: humanoid({ hair: '#c8553d', cloth: '#3f8a6a', trim: '#f0b541', legs: '#5a4a3a', head: ['band'] }),
    smith: humanoid({ skin: '#d9a070', beard: '#5a3d24', cloth: '#6a4a3a', trim: '#2a2230', legs: '#3a3648', weapon: 'club', wood: '#6a6778' }),
    trainer: humanoid({ hair: '#2b2036', hairStyle: 'spiky', cloth: '#a83a3a', trim: '#f0b541', pauldron: 1, cape: '#3a3648', weapon: 'sword', legs: '#3a3648' }),
    pet: humanoid({ hair: '#ffb3c7', hairStyle: 'long', cloth: '#f7e7a0', trim: '#ff8aa8', robe: 1 }),
    inn: humanoid({ hair: '#8a5a2f', hairStyle: 'pony', cloth: '#e9d8c0', trim: '#a85a3a', robe: 1 }),
  };
}

/* ---------- 배경 오브젝트 ---------- */
const OART = {
  tree: ['....gggggggg....', '..ggGGGGGGgggg..', '.gGGGGGGGGGGggg.', '.gGGGLGGGGGGGgg.', 'gGGLLGGGGGGGGGgg', 'gGGLGGGGGGGGGGgg', 'gGGGGGGGGGGGGGgg', 'gGGGGGGGGGGGGGGg', 'gGGGGLGGGGGGGGgg', 'gGGGLLGGGGGGGGgg', 'gGGGGGGGGGGGGGgg', 'gGGGGGGGGLGGGGgg', 'ggGGGGGGLLGGGggg', '.gGGGGGGGGGGGgg.', '.ggGGGGGGGGgggg.', '..gggGGGGggggg..', '....ggggggg.....', '......tTtt......', '......tTtt......', '......tTtt......', '.....ttTttt.....'],
  pine: ['......gg......', '.....gGGg.....', '.....gGGg.....', '....gGGLGg....', '....gGGGGg....', '...gGGGGGGg...', '..gGGLGGGGGg..', '...gGGGGGGg...', '...gGGGGGGg...', '..gGGGGGLGGg..', '.gGGGGGGGGGGg.', '..gGGGGGGGGg..', '..gGGLGGGGGg..', '.gGGGGGGGGGGg.', 'gGGGGGGGGGGGGg', '.gggGGGGGGggg.', '...gggggggg...', '......tT......', '......tT......', '......tT......'],
  bush: ['...gggggggg...', '.ggGGGGGGGGgg.', 'gGGLGGGGGGrGGg', 'gGLLGGGrGGGGGg', 'gGGGGGGGGGGGGg', 'gGGrGGGGGLGGGg', '.gGGGGGGGGGGg.', '..gggggggggg..'],
  rock: ['...ssss.....', '..sLLsss....', '.sLLssssss..', '.sLsssssSss.', 'sssssssSSSss', 'ssssssSSSSSs', 'sSSsssSSSSSs', '.SSSSSSSSSS.'],
  stump: ['..rrrrrr..', '.rrtrrtrr.', '.rrrrrrrr.', '.TrrrrrrT.', '.TttttttT.', '.TttTtttT.', 'TTttttttTT'],
  fence: ['..ww......ww....', '..ww......ww....', 'wwwwwwwwwwwwwwww', 'WWwwWWWWWWwwWWWW', '..ww......ww....', '..ww......ww....', 'wwwwwwwwwwwwwwww', 'WWwwWWWWWWwwWWWW', '..ww......ww....', '..WW......WW....'],
  lamp: ['..kkkk..', '.kyyyyk.', '.kyYYyk.', '.kyYYyk.', '.kyyyyk.', '..kkkk..'].concat(new Array(13).fill('...kk...'), ['..kkkk..', '.kkkkkk.']),
  well: ['....rrrrrrrr....', '...rrrrrrrrrr...', '..RRRRRRRRRRRR..', '....x......x....', '....x......x....', '....x......x....', '...ssssssssss...', '..sLLssssssSSs..', '..sbbbbbbbbbbs..', '..sbBbbbbbBbbs..', '..ssssssssssss..', '..sSsssSsssSss..', '..SSSSSSSSSSSS..'],
  crate: ['wwwwwwwwwwww', 'wWWWWWWWWWWw', 'wWwWWWWWWwWw', 'wWWwWWWWwWWw', 'wWWWwWWwWWWw', 'wWWWWwwWWWWw', 'wWWWWwwWWWWw', 'wWWWwWWwWWWw', 'wWWwWWWWwWWw', 'wWwWWWWWWwWw', 'wWWWWWWWWWWw', 'wwwwwwwwwwww'],
  board: ['..xxxxxxxxxx..', '.xXXXXXXXXXXx.', '.xXppXXpppXXx.', '.xXppXXprpXXx.', '.xXXXXXpppXXx.', '.xXpppXXXXXXx.', '.xXprpXXppXXx.', '.xXXXXXXppXXx.', '.xXXXXXXXXXXx.', '..xxxxxxxxxx..', '...x......x...', '...x......x...', '...x......x...', '...x......x...'],
  way: ['....cc....', '...cCCc...', '...cCCd...', '..cCCcdd..', '..cCCcdd..', '..cCCcdd..', '..cCCcdd..', '..cCCcdd..', '..cCCcdd..', '..cCccdd..', '..ccccdd..', '...ccdd...', '...ccdd...', '..ssssss..', '.sSSssSSs.', 'ssssssssss'],
  crystal: ['.....c......', '....cCc.....', '....cCc..c..', '.c..cCc.cCc.', 'cCc.cCd.cCd.', 'cCc.cCd.cCd.', 'cCd.cCdccCd.', 'cCdccCddcCd.', 'cCddcCddcdd.', '.cddcdddddd.', '..ssssssss..'],
  stal: ['...s....', '...s....', '..sLs...', '..sLs...', '..sLS...', '.sLsS...', '.sLsSS..', '.sssSS..', 'sLssSSS.', 'ssssSSSS'],
  dead: ['..t.....t...t...', '..tt...tt..tt...', '...t...t..tt....', '...tt.tt.tt.....', '....ttTttt......', '.....tTtt.......', '.t...tTt........', '.tt..tTt...t....', '..tttTTt..tt....', '....tTTtttt.....', '.....tTt........', '.....tTt........', '.....tTt........', '.....tTtt.......', '....ttTttt......'],
  reed: ['.r...r..', '.r..rr..', 'gr..rg..', 'gg.gg...', '.g.g.g..', '.g.g.g..', '.ggg.g..', '..g..g..', '..g.gg..', '..ggg...'],
  brazier: ['..kkkkkk..', '.kkkkkkkk.', '..kkkkkk..', '...kkkk...', '....kk....', '....kk....', '....kk....', '...kkkk...', '..kkkkkk..'],
  flameA: ['....y.....', '...yo.....', '...oYo....', '..oYYo.y..', '..oYWYoo..', '.oYWWYYo..', '.oYYWYYo..'],
  flameB: ['.....y....', '....oy....', '...oYo....', '.y.oYYo...', '..ooYWYo..', '..oYYWWYo.', '..oYYWYYo.'],
  pillar: ['.ssssssssss.', 'sLLLLLLLLLLS', '.sLLssssSSs.', '..sLssssSs..', '..sLssssSs..', '..sLssssSs..', '..sLssssSs..', '..sLssssSs..', '..sLssssSs..', '..sLssssSs..', '..sLssssSs..', '..sLssssSs..', '..sLssssSs..', '..sLssssSs..', '..sLssssSs..', '..sLssssSs..', '..sLssssSs..', '.sLLssssSSs.', 'sLLLLLLLLLLS', 'sSSSSSSSSSSS'],
  dummy: ['....ssss....', '...sssses...', '...ssssss...', '....ssss....', '.xxxxxxxxxx.', '....ssss....', '...ssrrss...', '...ssrrss...', '....ssss....', '.....xx.....', '.....xx.....', '.....xx.....', '.....xx.....', '....xxxx....'],
  nest: ['..............', '..yy..ee..bb..', '.yyyyeeeebbbb.', 'nnyynneennbbnn', 'nNnnnnNnnnnNnn', '.nnNnnnnnNnnn.', '..nnnnnnnnnn..'],
  bones: ['.w....w.', 'wwwwwwww', '.w....w.', '....ww..', '...wwww.'],
  mush: ['.rrrr.', 'rwrrwr', 'rrrrrr', '..cc..', '..cc..'],
  lily: ['..gggg..', '.gGGGgg.', 'gGGGg...', 'gGGGGgg.', '.gggpg..'],
  shadow: ['..kkkkkk..', 'kkkkkkkkkk', 'kkkkkkkkkk', '..kkkkkk..'],
  ring: ['...rrrrrrrr...', '.rr........rr.', 'r............r', 'r............r', '.rr........rr.', '...rrrrrrrr...'],
  arrowDn: ['ggggg', '.ggg.', '..g..'],
};
function wallBlock(top, front, seed, banner) {
  const p = new Pix(), r = mulberry32(seed);
  const t2 = shade(top, 1.18), t3 = shade(top, .82), f2 = shade(front, .72), f3 = shade(front, 1.2);
  p.rect(0, 0, 16, 14, top); p.rect(0, 0, 16, 1, t2); p.rect(0, 13, 16, 1, t3);
  for (let i = 0; i < 9; i++) p.set(Math.floor(r() * 16), 1 + Math.floor(r() * 12), r() < .5 ? t2 : t3);
  p.rect(0, 14, 16, 10, front); p.rect(0, 14, 16, 1, f3);
  for (let y = 17; y < 24; y += 3) p.rect(0, y, 16, 1, f2);
  for (let y = 14, k = 0; y < 24; y += 3, k++) for (let x = (k % 2) * 4 + 3; x < 16; x += 8) p.rect(x, y + 1, 1, 2, f2);
  if (banner) { p.rect(5, 14, 6, 8, banner); p.rect(5, 14, 6, 1, '#f0b541'); p.set(5, 22, banner); p.set(10, 22, banner); p.rect(7, 17, 2, 2, '#f0b541'); }
  return p.bake(8, 24, null);
}
function houseSprite(roof, wall, sign) {
  const p = new Pix(), R2 = shade(roof, .78), R3 = shade(roof, 1.22), W2 = shade(wall, .84), tim = '#5a3d24', tim2 = '#3f2a18';
  for (let y = 0; y < 20; y++) {
    const inset = Math.max(0, 6 - y);
    for (let x = inset; x < 48 - inset; x++) {
      let c = roof;
      if (y % 4 === 3) c = R2; else if ((x + (y >> 2) * 4) % 8 === 0) c = R2;
      if (y < 2) c = R3;
      p.set(x, y, c);
    }
  }
  p.rect(2, 20, 44, 1, tim2);
  p.rect(3, 21, 42, 24, wall); p.rect(3, 42, 42, 3, W2);
  p.rect(3, 21, 2, 24, tim); p.rect(43, 21, 2, 24, tim); p.rect(3, 21, 42, 1, tim); p.rect(22, 21, 2, 24, tim);
  // 창문
  p.rect(8, 26, 10, 9, tim); p.rect(9, 27, 8, 7, '#6fb6e8'); p.rect(9, 27, 3, 2, '#c9ecff'); p.rect(12, 27, 1, 7, tim); p.rect(9, 30, 8, 1, tim);
  p.rect(8, 35, 10, 2, tim2); [[9, '#e5484d'], [11, '#ffd23f'], [13, '#e5484d'], [15, '#ffd23f']].forEach(([x, c]) => { p.set(x, 34, c); p.set(x + 1, 35, '#5fc46a'); });
  // 문
  p.rect(28, 27, 12, 18, tim2); p.rect(29, 28, 10, 17, '#8a5a2f'); p.rect(29, 28, 10, 1, '#a8703a'); p.rect(33, 29, 1, 16, '#6a4423'); p.rect(37, 36, 1, 2, '#f0b541');
  // 굴뚝
  p.rect(36, -4, 5, 6, '#8d8a99'); p.rect(35, -5, 7, 2, '#6a6778');
  // 간판
  if (sign) {
    p.rect(24, 23, 1, 2, tim2); p.rect(20, 24, 8, 8, '#e9d8a6'); p.rect(20, 24, 8, 1, tim); p.rect(20, 31, 8, 1, tim); p.rect(20, 24, 1, 8, tim); p.rect(27, 24, 1, 8, tim);
    const g = { shop: ['..rr', '.rrr', 'rrr.', 'rr..'], smith: ['kkkk', '.kk.', '.kk.', 'kkkk'], trainer: ['...k', '..k.', 'yk..', 'yy..'], inn: ['.yy.', 'yy..', 'yy..', '.yy.'], chief: ['.yy.', 'yyyy', 'yyyy', '.yy.'] }[sign];
    if (g) p.stamp(g, { r: '#e5484d', k: '#4a4658', y: '#f0b541' }, 22, 26);
  }
  return p.bake(24, 45);
}
function portalSprite(frame, cols) {
  const p = new Pix(), s = '#8d8a99', S2 = '#6a6778', L = '#b4b1c0';
  for (let y = 3; y < 18; y++) for (let x = 3; x < 13; x++) {
    if ((y === 3 || y === 4) && (x < 5 || x > 10)) continue;
    const k = (x * 3 + y * 5 + frame * 3 + ((x * y) % 3)) % 7;
    p.set(x, y, cols[k % cols.length]);
  }
  const arch = ['....ssssssss....', '..ssLLLLLLLLss..', '.sLLssssssssSSs.', '.sLs........sSs.'];
  p.stamp(arch, { s, S: S2, L }, 0, 0);
  for (let y = 4; y < 17; y++) { p.stamp(['sLs..........sSs'], { s, S: S2, L }, 0, y); }
  p.stamp(['ssss........ssss'], { s, S: S2, L }, 0, 17);
  return p.bake(8, 18);
}

function iconSprite(rows, pal) { return S(rows, pal, 0, 0); }
const IART = {
  pot: ['...xxxx...', '...wwww...', '....ww....', '...wwww...', '..wrrrrw..', '.wrrRrrrw.', '.wrRrrrrw.', '.wrrrrrrw.', '.wrrrrrrw.', '..wwwwww..'],
  fruit: ['....gg....', '...g.x....', '..yyyxyy..', '.yyYYyyyy.', '.yYYyyyyy.', '.yyyyyyoy.', '.yyyyyooy.', '..yyyooy..', '...yyyy...'],
  scroll: ['.pppppppp.', 'pPPPPPPPPp', '.pppppppp.', '.pkkkkpkp.', '.pppppppp.', '.pkkpkkkp.', '.ppppprrp.', '.pppppppp.', 'pPPPPPPPPp', '.pppppppp.'],
  ring: ['..jjj...', '..jJj...', '.ggggg..', 'gg...gg.', 'g.....g.', 'gg...gg.', '.ggggg..'],
  amulet: ['.g....g.', '.g....g.', '..g..g..', '..gggg..', '.gjjjjg.', '.gjJjjg.', '.gjjjjg.', '..gggg..'],
  feather: ['......ww', '....wwWw', '...wwWw.', '..wwWww.', '.wwWww..', '.wWww...', 'xww.....', 'x.......'],
  egg: ['...eeee...', '..eeEEee..', '.eeEEeeee.', '.eeeeeeee.', 'eeeesseeee', 'eeeesseeee', 'eesseeeese', 'eeeeeeeeee', '.eeeeeeee.', '.eeeeseee.', '..eeeeee..'],
  armor: ['.aa......aa.', 'aaaa.aa.aaaa', 'aaaaaaaaaaaa', '.aaAaaaaAaa.', '..aAaaaaAa..', '..aaaaaaaa..', '..aabbbbaa..', '..aaaaaaaa..', '..AAAAAAAA..'],
  coin: ['.gggg.', 'gGggyg', 'gGgggg', 'gggggg', 'ggggyg', '.gggg.'],
};
function buildIcons() {
  const I = {};
  const pot = (liq, cork) => iconSprite(IART.pot, { x: cork, w: '#dfe9f5', r: liq, R: shade(liq, 1.5) });
  I.potR = pot('#e5484d', '#8a5a2f'); I.potR2 = pot('#c7343f', '#f0b541'); I.potR3 = pot('#ff7a9a', '#f0b541');
  I.potB = pot('#4c8dff', '#8a5a2f'); I.potB2 = pot('#3f5fc0', '#f0b541');
  I.fruit = iconSprite(IART.fruit, { g: '#5fc46a', x: '#7a5230', y: '#ffd23f', Y: '#fff1a8', o: '#f08a3c' });
  I.scroll = iconSprite(IART.scroll, { p: '#f4ead2', P: '#c9b98f', k: '#6a6778', r: '#e5484d' });
  I.ring = iconSprite(IART.ring, { g: '#f0b541', j: '#59d0ff', J: '#ffffff' });
  I.amulet = iconSprite(IART.amulet, { g: '#f0b541', j: '#e5484d', J: '#ffb3b3' });
  I.feather = iconSprite(IART.feather, { w: '#f4ead2', W: '#c9b98f', x: '#7a5230' });
  I.egg_ember = iconSprite(IART.egg, { e: '#ffb38a', E: '#ffe0cc', s: '#e5484d' });
  I.egg_dew = iconSprite(IART.egg, { e: '#a8d8ff', E: '#e6f6ff', s: '#4c8dff' });
  I.egg_pebble = iconSprite(IART.egg, { e: '#c4bfd0', E: '#eeeaf5', s: '#6e6880' });
  I.coin = iconSprite(IART.coin, { g: '#f0b541', G: '#fff1a8', y: '#b0762a' });
  const P = humanPal({ cloth: '#888' });
  for (const k of ['sword', 'spear', 'bow', 'staff', 'mace']) { const p = new Pix(); p.stamp(k === 'spear' ? WPN.spear.rows.slice(0, 14) : WPN[k].rows, P, 0, 0); I['w_' + k] = p.bake(0, 0); }
  { const p = new Pix(); for (let y = 2; y <= 13; y++) p.set(2, y, P.x); p.set(2, 0, P.w); p.rect(1, 1, 3, 1, P.w); p.rect(3, 3, 3, 1, '#e5484d'); p.rect(3, 4, 2, 1, '#e5484d'); I.w_lance = p.bake(0, 0); }
  I.a_heavy = iconSprite(IART.armor, { a: '#aeb9c9', A: '#7d8799', b: '#f0b541' });
  I.a_light = iconSprite(IART.armor, { a: '#8a6a3f', A: '#6a4f2c', b: '#4e9a63' });
  I.a_robe = iconSprite(IART.armor, { a: '#6a4fb0', A: '#4a3690', b: '#f0b541' });
  return I;
}

function buildSprites() {      // 도트 그림 한 벌
  const sp = G.sprP = {};
  sp.mon = buildMonsterSprites(); sp.pet = buildPetSprites(); sp.npc = buildNpcSprites(); sp.icon = buildIcons();
  const O = sp.obj = {};
  const leaf = { g: '#2f6b3a', G: '#3f8a47', L: '#63b25e', t: '#5a3d24', T: '#7a5430', r: '#e5484d' };
  const leafD = { g: '#24553a', G: '#2f7048', L: '#4a8f5e', t: '#4a3220', T: '#6a4828', r: '#ffd23f' };
  O.tree = S(OART.tree, leaf, 8, 21); O.tree2 = S(OART.tree, { g: '#3a7a35', G: '#52a046', L: '#86c962', t: '#5a3d24', T: '#7a5430' }, 8, 21);
  O.treeD = S(OART.tree, leafD, 8, 21); O.pine = S(OART.pine, leafD, 7, 20); O.pine2 = S(OART.pine, leaf, 7, 20);
  O.bush = S(OART.bush, leaf, 7, 8); O.bushD = S(OART.bush, leafD, 7, 8);
  const stone = { s: '#8d8a99', S: '#6a6778', L: '#b4b1c0' };
  O.rock = S(OART.rock, stone, 6, 8); O.rockD = S(OART.rock, { s: '#5c5766', S: '#423e4e', L: '#77728a' }, 6, 8);
  O.stump = S(OART.stump, { r: '#c9a06a', t: '#7a5430', T: '#5a3d24' }, 5, 7);
  O.fence = S(OART.fence, { w: '#b08a5a', W: '#8a6a40' }, 8, 10);
  O.lamp = S(OART.lamp, { k: '#3a3648', y: '#ffe9a0', Y: '#ffd23f' }, 4, 21);
  O.well = S(OART.well, { r: '#b0563e', R: '#8a3f2c', x: '#5a3d24', s: '#8d8a99', S: '#6a6778', L: '#b4b1c0', b: '#3d7fd6', B: '#74aef2' }, 8, 13);
  O.crate = S(OART.crate, { w: '#6a4a2a', W: '#a8783f' }, 6, 12);
  O.board = S(OART.board, { x: '#5a3d24', X: '#a8783f', p: '#f4ead2', r: '#e5484d' }, 7, 14);
  O.way = S(OART.way, { c: '#59d0ff', C: '#c9f3ff', d: '#2a8fc0', s: '#8d8a99', S: '#6a6778' }, 5, 16);
  O.crystal = S(OART.crystal, { c: '#59d0ff', C: '#c9f3ff', d: '#2a8fc0', s: '#4b4658' }, 6, 11);
  O.crystalV = S(OART.crystal, { c: '#b07aff', C: '#e6d4ff', d: '#6a3fb0', s: '#4b4658' }, 6, 11);
  O.stal = S(OART.stal, { s: '#5c5766', S: '#423e4e', L: '#77728a' }, 4, 10);
  O.dead = S(OART.dead, { t: '#4a4452', T: '#665f70' }, 7, 15);
  O.reed = S(OART.reed, { r: '#8a5a2f', g: '#6f9a5a' }, 3, 10);
  O.pillar = S(OART.pillar, { s: '#565a72', S: '#3a3d52', L: '#7a7f9a' }, 6, 20);
  O.dummy = S(OART.dummy, { s: '#d9c08a', e: '#3a2a1a', x: '#7a5230', r: '#e5484d' }, 6, 14);
  O.nest = S(OART.nest, { n: '#b89a5a', N: '#8a6f3a', y: '#ffb38a', e: '#a8d8ff', b: '#c4bfd0' }, 7, 7);
  O.bones = S(OART.bones, { w: '#d8d0b8' }, 4, 5);
  O.mush = S(OART.mush, { r: '#d9463e', w: '#fff4e0', c: '#f2e6c9' }, 3, 5);
  O.shadow = S(OART.shadow, { k: '#0b081466' }, 5, 2, null);
  O.ringR = S(OART.ring, { r: '#ff5a5a' }, 7, 4, null); O.ringG = S(OART.ring, { r: '#ffd23f' }, 7, 4, null);
  O.arrowDn = S(OART.arrowDn, { g: '#ffd23f' }, 2, 3);
  const bz = (fl) => { const p = new Pix(); p.stamp(OART.brazier, { k: '#4a4658' }, 0, 7); p.stamp(fl, { y: '#ffd23f', o: '#f08a3c', Y: '#fff1a8', W: '#ffffff' }, 0, 0); return p.bake(5, 16); };
  O.brazier = [bz(OART.flameA), bz(OART.flameB)];
  O.portal = [portalSprite(0, ['#59d0ff', '#7a8cff', '#b07aff', '#c9f3ff']), portalSprite(1, ['#59d0ff', '#7a8cff', '#b07aff', '#c9f3ff']), portalSprite(2, ['#59d0ff', '#7a8cff', '#b07aff', '#c9f3ff'])];
  O.portalR = [portalSprite(0, ['#ff5a5a', '#c7343f', '#ff9a6a', '#7a1f2a']), portalSprite(1, ['#ff5a5a', '#c7343f', '#ff9a6a', '#7a1f2a']), portalSprite(2, ['#ff5a5a', '#c7343f', '#ff9a6a', '#7a1f2a'])];
  O.cwall = [wallBlock('#5a5468', '#3a3648', 11), wallBlock('#5a5468', '#3a3648', 23), wallBlock('#5f586e', '#3a3648', 37)];
  O.kwall = [wallBlock('#565a72', '#34374a', 51), wallBlock('#565a72', '#34374a', 67), wallBlock('#565a72', '#34374a', 71, '#8a2a3a')];
  O.house_shop = houseSprite('#c7563f', '#efe3c8', 'shop'); O.house_smith = houseSprite('#5a6478', '#e2d6bc', 'smith');
  O.house_inn = houseSprite('#4e8a6a', '#efe3c8', 'inn'); O.house_trainer = houseSprite('#8a3a3a', '#e2d6bc', 'trainer');
  O.house_chief = houseSprite('#6a4f9a', '#f4ead2', 'chief');
}
