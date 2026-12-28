/* ================= 02e pic · 그림 파일로 된 몬스터·마을 사람·건물·사물·바닥 =================
   art/ 의 b_<이야기 배경> p_<펫><단계> m_<몬스터> n_<주민> o_<사물> f_<지역>-<바닥>.webp 를 쓴다(만드는 도구는 tools/pic-sheet.py). 자리표는 전직 모습과 같은 ART_META.
   처음 쓰일 때 내려받고, 아직 안 왔거나 그림이 없는 것은 코드로 그린 것(02c·02d)이 그대로 나온다. */
function picOf(k) { if (!ART_META[k]) return null; artFetch(k); const a = ART[k]; return a.ok ? a : null; }
function picWrap(key, base, make) {      // 코드로 그린 몸(base)과 그림을 하나로 묶는다. 화면 코드는 어느 쪽인지 모른다
  if (!ART_META[key] || !base) return base; let sp = null; const now = () => { const a = picOf(key); return a ? sp || (sp = make(a)) : base; };
  return { rig: 1, mode: base.mode, big: base.big, fly: base.fly, bow: base.bow, get n() { return now().n; }, get h() { return now().h; }, get top() { return now().top; }, get face() { return now().face; }, get fr() { return now().fr; }, get(st, i) { return now().get(st, i); }, drop() { if (sp) sp.drop(); if (base.drop) base.drop(); } };
}
/* 짐승·새·덩어리: 한 장을 통째로 누르고 기울여 움직이고, 덤비는 동안에는 공격 그림으로 바꾼다 */
function picBeast(a, base) {
  const cache = {}, h = a.h || base.h, sp = {
    rig: 1, n: RIG_N, h, get(st, i) {
      return frameOf(cache, st + i, () => {
        const A = beastPose(st, i), hit = a.f.hit && (st === 'atk' || st === 'cast') && A.k >= .5 && A.k < .9, [x, y, w, hh, ax, ay, px] = a.f[hit ? 'hit' : 'idle'], q = h / 15, air = base.fly ? Math.sin(A.f) * .9 : 0, hop = A.run && !base.fly ? A.hop * (base.mode === 'ride' ? 1.5 : 2.6) : 0, tilt = A.run ? Math.sin(A.f) * (base.mode === 'ride' ? .05 : .035) : 0;
        const L = Math.max(ax, w - ax) / px * 1.2 + 7 * q, U = ay / px * 1.2 + 6 * q; return sprS(-L, -U, L, Math.max(5, (hh - ay) / px + 5), g => {
          if (A.glow > .1) sGlow(g, 0, -h * .5, h * A.glow, '#ffe9a0', .4); g.translate(A.dx * q * .6, (A.y - hop + air) * Math.min(q, 2)); g.rotate(A.rot * .7 + tilt); g.scale(1 - A.sq * .7, 1 + A.sq + (base.fly && !hit ? .03 * Math.cos(A.f) : 0)); g.imageSmoothingQuality = 'high'; g.drawImage(a.im, x, y, w, hh, -ax / px, -ay / px, w / px, hh / px);
        });
      });
    }, drop() { for (const n in cache) delete cache[n]; }
  };
  Object.defineProperty(sp, 'fr', { get: () => [sp.get('idle', 0)] }); return sp;
}
const PIC_ORB = { gobM: '#ff6ad5', witch: '#9cff6a', dkH: '#ff4a8a' };
function picMon(id, base) { const L = SLOOK[id]; return picWrap('m_' + id, base, a => L ? artSprite(a, L[0] ? 'lance' : ({ dagger: 'sword', club: 'sword', gsword: 'sword' }[L[1].weapon] || L[1].weapon), !!L[0], PIC_ORB[id]) : picBeast(a, base)); }
function picNpc(id, base) { return picWrap('n_' + id, base, a => artSprite(a, 'none')); }
/* 건물·사물: 한 번 구워 두고 쓴다 */
const PIC_GLOW = { lamp: [0, -21, 9, '#ffd98a'], brazier: [0, -14, 11, '#ff9a4a'], portal: [0, -11, 15, '#7ad7ff'], portalR: [0, -11, 15, '#ff6a5a'], crystal: [0, -7, 10, '#8ad8ff'], crystalV: [0, -7, 10, '#c79aff'] };
function picObj(k) {      // 그림이 왔으면 구운 것, 아니면 null
  const a = picOf('o_' + k); if (!a) return null; const [x, y, w, h, ax, ay, px] = a.f.idle, G0 = PIC_GLOW[k], q = G0 || [0, 0, 0], one = f => sprS(Math.min(-ax / px, q[0] - q[2]) - 1, Math.min(-ay / px, q[1] - q[2]) - 1, Math.max((w - ax) / px, q[0] + q[2]) + 1, Math.max((h - ay) / px, G0 ? q[1] + q[2] : 0) + 1, g => { g.imageSmoothingQuality = 'high'; if (G0 && f) { g.globalAlpha = .5 + .25 * f; sGlow(g, G0[0], G0[1], G0[2], G0[3], .5); g.globalAlpha = 1; } g.drawImage(a.im, x, y, w, h, -ax / px, -ay / px, w / px, h / px); if (G0 && f) { g.globalCompositeOperation = 'lighter'; sGlow(g, G0[0], G0[1], G0[2] * .6, G0[3], .1 * f); g.globalCompositeOperation = 'source-over'; } });
  return /^(brazier|portalR?)$/.test(k) ? [0, 1, 2].map(one) : one(0);
}
function picStill(key) { const a = picOf(key); if (!a) return null; const [x, y, w, h, ax, ay, px] = a.f.idle; return sprS(-ax / px - .5, -ay / px - .5, (w - ax) / px + .5, (h - ay) / px + .5, g => { g.imageSmoothingQuality = 'high'; g.drawImage(a.im, x, y, w, h, -ax / px, -ay / px, w / px, h / px); }); }
/* 바닥: 지역마다 한 장으로 된 그림 art/g_<지역>.webp(만드는 도구는 tools/ground.py). 들판은 그대로 펴고, 전투는 칸마다 잘라 비스듬히 눕힌다 */
function picTile(g, key) { const a = picOf(key); if (!a) return null; const p = g.createPattern(a.im, 'repeat'), k = a.u / a.im.width; p.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0])); return p; }
function tinyPic(m, b64) { if (!m.tiny) { m.tiny = new Image(); m.tiny.src = 'data:image/webp;base64,' + b64; } return m.tiny.complete && m.tiny.naturalWidth ? m.tiny : null; }      // 그림이 오기 전에 늘려 깔아 둘 작은 그림
function groundOf(m) {      // { c: 그림, k: 한 단위의 px, pic }. 그림이 없는 지도는 코드로 칠한다
  const key = 'g_' + m.id, a = picOf(key); if (a) return m.gp || (m.gp = { c: a.im, k: a.im.naturalWidth / (m.w * 16), pic: 1 });
  if (ART_META[key]) { const t = tinyPic(m, ART_META[key].tiny); return t && { c: t, k: t.naturalWidth / (m.w * 16), pic: 1 }; }
  if (!m.groundS) bakeGroundSoft(m); return { c: m.groundS, k: GS };
}
const MAP_K = 20;      // 지도 그림에서 한 칸의 px
function mapBase(m) {      // 지도 그림: 바닥 그림을 줄이고, 나무와 바위를 들판에 보이는 모습 그대로 작게 얹는다. 새 그림이 오면 m.mini 를 비워 다시 만든다
  if (m.mini) return m.mini; const key = m.pic || 'g_' + m.id, a = picOf(key), q = ART_META[key], im = a ? a.im : q ? tinyPic(m, q.tiny) : groundOf(m).c; if (!im) return null;
  const c = m.mini = mkCanvas(m.w * MAP_K, m.h * MAP_K), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); g.scale(MAP_K / 16, MAP_K / 16);
  for (let y = 0; y < m.h; y++) for (const o of m.objs[y]) { let p = o.k !== m.wallKey && G.spr.obj[o.k]; if (!p) continue; if (p.length) p = p[o.v || 0]; g.drawImage(p.c, o.x * 16 + 8 - p.ax, y * 16 + 16 - p.ay, p.w, p.h); }
  return c;
}
function picPreload(m) {      // 지역에 들어설 때 그곳에 나올 그림을 미리 받는다
  const L = new Set(['c_' + m.def.theme, 'g_' + m.id]), meet = { forest: 'grove', mine: 'tunnel', marsh: 'snare', citadel: 'gate', abyss: 'hall' }[m.id]; if (meet) L.add('b_' + meet);      // 새 동료를 만나는 자리
  const T = TOWNS[m.id]; if (m.pic) { L.add(m.pic); for (const [k] of T.walkers || []) { L.add(k === 'dog' ? 'm_dog' : 'n_' + k); L.add('nm_' + k); } for (const n of m.npcs) L.add('nm_' + n.id); } else if (m.id === 'town') for (const k of ['n_kid', 'n_girl2', 'n_granpa', 'm_dog']) L.add(k); for (const p of m.portals) if (townPic(p.to)) L.add('t_' + p.to);      // 곧 갈 수 있는 마을 그림도 미리
  for (const row of m.objs) for (const o of row) L.add('o_' + o.k); for (const n of m.npcs) L.add(n.obj ? 'o_' + n.obj : 'n_' + n.id); for (const g of m.def.spawns || []) L.add('m_' + ((MON[g[0]] || {}).look || g[0])); L.forEach(artFetch);
}
function picReady(k) {      // 뒤늦게 온 그림: 구워 둔 옛 모습을 버린다
  if (k.startsWith('o_')) { const n = k.slice(2); if (G.spr.obj) { delete G.spr.obj[n]; for (const u of W.units || []) if (u.nobj === n) { const o = G.spr.obj[n], q = Array.isArray(o) ? o[0] : o; u.spr = { fr: [q], mode: 'one', h: q.h }; } if (W.map) { W.map.mini = null; HUD.miniT = .5; } } }      // 사물 그림은 줄줄이 오니 모아서 한 번에 지도를 고친다
  else if (k.startsWith('b_')) { if (STY.on && STY.bg === k.slice(2)) storyBg(STY.bg, true); }
  else if (k.startsWith('p_')) { if (G.spr.pet) delete G.spr.pet[k.slice(2, -1)]; }
  else if (/^[gct]_/.test(k) && W.map) { const m = W.map, big = k === 'g_' + m.id || k === m.pic; if (big) m.mini = null; if (big || k === 'c_' + m.def.theme) { ISO.rect = null; ISO.rockOf = null; } }
}
