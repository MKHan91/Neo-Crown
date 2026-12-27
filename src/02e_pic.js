/* ================= 02e pic · 그림 파일로 된 몬스터·마을 사람·건물·사물·바닥 =================
   art/ 의 b_<이야기 배경> p_<펫><단계> m_<몬스터> n_<주민> o_<사물> f_<지역>-<바닥>.webp 를 쓴다(만드는 도구는 tools/pic-sheet.py). 자리표는 전직 모습과 같은 ART_META.
   처음 쓰일 때 내려받고, 아직 안 왔거나 그림이 없는 것은 코드로 그린 것(02c·02d)이 그대로 나온다. */
function picOf(k) { if (!ART_META[k]) return null; artFetch(k); const a = ART[k]; return a.ok ? a : null; }
function picWrap(key, base, make) {      // 코드로 그린 몸(base)과 그림을 하나로 묶는다. 화면 코드는 어느 쪽인지 모른다
  if (!ART_META[key] || !base) return base; let sp = null; const now = () => { const a = picOf(key); return a ? sp || (sp = make(a)) : base; };
  return { rig: 1, mode: base.mode, big: base.big, fly: base.fly, bow: base.bow, get n() { return now().n; }, get h() { return now().h; }, get face() { return now().face; }, get fr() { return now().fr; }, get(st, i) { return now().get(st, i); }, drop() { if (sp) sp.drop(); if (base.drop) base.drop(); } };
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
/* 바닥: 8×8칸을 덮는 그림을 되풀이해 깐다. 배율이 다른 두 곳(지도, 전투 땅)에서 함께 쓴다 */
const PIC_FLOOR = { grass: 1, path: 1, water: 1, stone: 1, cave: 1, floor: 1, carpet: 1 };
function picFloor(g, theme, kind) { return PIC_FLOOR[kind] ? picTile(g, 'f_' + theme + '-' + kind) : null; }
function picTile(g, key, ox, oy) { const a = picOf(key); if (!a) return null; const p = g.createPattern(a.im, 'repeat'), k = a.u / a.im.width; p.setTransform(new DOMMatrix([k, 0, 0, k, ox || 0, oy || 0])); return p; }
function picFloors(theme) { return Object.keys(ART_META).filter(k => k.startsWith('f_' + theme + '-') || k === 'c_' + theme); }
function picPreload(m) {      // 지역에 들어설 때 그곳에 나올 그림을 미리 받는다
  const L = new Set(picFloors(m.def.theme)), meet = { forest: 'grove', mine: 'tunnel', marsh: 'snare', citadel: 'gate', abyss: 'hall' }[m.id]; if (meet) L.add('b_' + meet);      // 새 동료를 만나는 자리
  if (m.id === 'town') for (const k of ['n_kid', 'n_girl2', 'n_granpa', 'm_dog']) L.add(k); for (const row of m.objs) for (const o of row) L.add('o_' + o.k); for (const n of m.npcs) L.add(n.obj ? 'o_' + n.obj : 'n_' + n.id); for (const g of m.def.spawns || []) L.add('m_' + ((MON[g[0]] || {}).look || g[0])); L.forEach(artFetch);
}
function picReady(k) {      // 뒤늦게 온 그림: 구워 둔 옛 모습을 버린다
  if (k.startsWith('o_')) { const n = k.slice(2); if (G.spr.obj) { delete G.spr.obj[n]; for (const u of W.units || []) if (u.nobj === n) { const o = G.spr.obj[n], q = Array.isArray(o) ? o[0] : o; u.spr = { fr: [q], mode: 'one', h: q.h }; } } }
  else if (k.startsWith('b_')) { if (STY.on && STY.bg === k.slice(2)) storyBg(STY.bg, true); }
  else if (k.startsWith('p_')) { if (G.spr.pet) delete G.spr.pet[k.slice(2, -1)]; }
  else if (/^[fc]_/.test(k) && W.map) { const th = W.map.def.theme; if (picFloors(th).includes(k) && picFloors(th).every(n => !ART[n] || ART[n].ok)) { W.map.groundS = null; ISO.rect = null; ISO.rockOf = null; } }
}
