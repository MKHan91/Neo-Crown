/* ================= 01c gear · 직업별 장비 =================
   칸 여덟: w 무기 · o 보조(방패·화살통·마도서…) · h 머리 · a 몸 · g 손 · b 발 · l 왼팔 · r 오른팔
   아이템 하나 = { id, plus, q, op }. id 는 '칸_종류_등급'(팔 장신구는 c_능력_등급), q 는 희귀도, op 는 무작위 옵션 [[능력, 값]…]
   기본 성능은 gearInfo 의 s, 강화는 기본 성능에만 붙는다. 어느 직업이 무엇을 쓰는지는 CLASSES 의 wtype·otype·atype */
const SLOTS = ['w', 'o', 'h', 'a', 'g', 'b', 'l', 'r'];
const GEAR_PRE = ['낡은', '철', '강철', '은빛', '백은', '미스릴', '흑요', '용린', '성광', '여명의', '전설의', '기사단의'];
const GEAR_PRE2 = ['낡은', '여행자의', '단련된', '은실', '백은실', '미스릴실', '흑요', '용가죽', '성광', '여명의', '전설의', '기사단의'];      // 천·가죽으로 된 것
const NOUN = {
  w: { sword: '검', spear: '창', lance: '랜스', bow: '활', staff: '지팡이', mace: '홀' },
  o: { shield: '방패', buckler: '버클러', kite: '기사 방패', quiver: '화살통', tome: '마도서', scripture: '성서' },
  h: { heavy: '투구', light: '두건', robe: '서클릿' }, a: { heavy: '갑주', light: '경갑', robe: '로브' }, g: { heavy: '건틀릿', light: '사격 장갑', robe: '비단 장갑' }, b: { heavy: '철각반', light: '가죽 장화', robe: '비단신' }
};
const BRACE = { str: '힘', dex: '민첩', int: '지혜', vit: '생명' };
const SLOT_NAME = { w: '무기', h: '머리', a: '갑옷', g: '장갑', b: '신발', l: '왼팔 장신구', r: '오른팔 장신구' };
const T_ATK = TIER_LV.map(l => Math.round(5 + l * 2.2)), T_DEF = TIER_LV.map(l => Math.round(3 + l));
const T_PW = [60, 400, 1500, 3000, 5200, 8000, 12000, 17000, 23000, 30000, 38000, 48000], P_SLOT = { w: 1, o: .6, h: .5, a: .8, g: .35, b: .35, c: .5 };
function gearTierFor(lv) { let t = 0; while (t < NT - 1 && lv + 3 >= TIER_LV[t + 1]) t++; return t; }
const ACC = {      // 등급 없이 하나뿐인 팔 장신구
  c_str: { name: '힘의 완장', s: { str: 8 }, price: 900, icon: 'brace_str' }, c_dex: { name: '민첩의 완장', s: { dex: 8 }, price: 900, icon: 'brace_dex' },
  c_int: { name: '지혜의 완장', s: { int: 8 }, price: 900, icon: 'brace_int' }, c_vit: { name: '생명의 완장', s: { vit: 10 }, price: 900, icon: 'brace_vit' },
  c_crit: { name: '매의 깃털', s: { crit: .06 }, price: 2500, icon: 'feather' }, c_tick: { name: '태엽 팔찌', s: { tick: 8 }, price: 3500, icon: 'amulet' },
  c_dawn: { name: '여명의 문장', s: { str: 12, dex: 12, int: 12, vit: 12, tick: 6 }, price: 30000, icon: 'amulet' }
};
const MAX_PLUS = 7;
const PLUS_RATE = [1, 0.95, 0.9, 0.8, 0.7, 0.6, 0.5];

/* ---------- 희귀도와 옵션 ---------- */
const RARITY = ['일반', '마법', '희귀', '전설'], OPS = [[0, 0], [1, 2], [3, 4], [5, 5]];      // 옵션 개수
const AFX = {      // 옵션: 이름, 머리말, 등급 t 에서의 가장 큰 값
  atk: { n: '공격', p: '날카로운', v: t => T_ATK[t] * .06 }, matk: { n: '마공', p: '신비한', v: t => T_ATK[t] * .06 }, def: { n: '방어', p: '단단한', v: t => 1 + T_DEF[t] * .09 }, mdef: { n: '마방', p: '축복받은', v: t => 1 + T_DEF[t] * .09 },
  hp: { n: 'HP', p: '활기찬', v: t => 8 + TIER_LV[t] * 1.5 }, mp: { n: 'MP', p: '총명한', v: t => 5 + TIER_LV[t] }, str: { n: '힘', p: '힘센', v: t => 2 + t * .65 }, dex: { n: '민첩', p: '날랜', v: t => 2 + t * .65 }, int: { n: '지력', p: '슬기로운', v: t => 2 + t * .65 }, vit: { n: '체력', p: '끈질긴', v: t => 2 + t * .65 },
  crit: { n: '치명타', p: '매서운', v: t => .015 + t * .001 }, tick: { n: '틱', p: '재빠른', v: t => 1 + t * .2 }
};
const AFX_PHYS = ['atk', 'atk', 'str', 'dex', 'vit', 'hp', 'def', 'mdef', 'crit'], AFX_MAGIC = ['matk', 'matk', 'int', 'dex', 'vit', 'hp', 'mp', 'def', 'mdef', 'crit'];
const RARE_N = ['폭풍의', '새벽의', '용의', '그림자의', '서리의', '불꽃의', '망령의', '별의'], LEG_N = ['새벽을 가르는', '밤을 삼킨', '용이 잠든', '왕관이 고른', '시간을 멈춘', '별이 새긴'];
const isMagic = ty => /staff|mace|tome|scripture|robe|int/.test(ty);

const _gi = Object.create(null);
function gearInfo(id) {
  if (id in _gi) return _gi[id];
  let g = null; const [sl, ty, n] = String(id).split('_'), t = +n;
  if (Object.hasOwn(ACC, id)) g = Object.assign({ id, slot: 'c', type: 'one', tier: 2, lv: 1, noun: ACC[id].name }, ACC[id]);
  else if (n !== undefined && t >= 0 && t < NT && Number.isInteger(t)) {
    const A = T_ATK[t], D = T_DEF[t], base = noun => ({ id, slot: sl, type: ty, tier: t, noun, name: (sl !== 'w' && !/heavy|shield|buckler|kite/.test(ty) && sl !== 'c' ? GEAR_PRE2 : GEAR_PRE)[t] + ' ' + noun, lv: TIER_LV[t], price: Math.round(T_PW[t] * P_SLOT[sl] / 10) * 10, icon: sl + '_' + ty });
    if (sl === 'c' && Object.hasOwn(BRACE, ty)) g = Object.assign(base(BRACE[ty] + '의 팔찌'), { s: { [ty]: 3 + Math.round(t * 1.4) }, icon: 'brace_' + ty });
    else if (Object.hasOwn(NOUN, sl) && Object.hasOwn(NOUN[sl], ty)) {
      g = base(NOUN[sl][ty]); const mg = isMagic(ty), dm = { heavy: [1.25, .5], light: [1, .8], robe: [.7, 1.3] }[ty], df = k => ({ def: D * k * dm[0], mdef: D * k * dm[1] });
      g.cls = CLASS_ORDER.filter(k => CLASSES[k][{ w: 'wtype', o: 'otype' }[sl] || 'atype'] === ty);
      g.s = sl === 'w' ? (mg ? { matk: A, atk: A * .4 } : { atk: A })
        : sl === 'o' ? { shield: { def: D * .5, mdef: D * .25 }, buckler: { def: D * .3, atk: A * .09 }, kite: { def: D * .42, hp: 5 + TIER_LV[t] }, quiver: { atk: A * .13, crit: .01 + t * .002 }, tome: { matk: A * .13, mp: 5 + TIER_LV[t] }, scripture: { matk: A * .08, mdef: D * .4 } }[ty]
          : sl === 'h' ? Object.assign(df(.24), { hp: 6 + TIER_LV[t] * 1.1 }) : sl === 'a' ? df(.62) : sl === 'g' ? Object.assign(df(.13), { [mg ? 'matk' : 'atk']: A * .06 }) : Object.assign(df(.15), { tick: 1 + Math.floor(t / 4) });
      for (const k in g.s) if (k !== 'crit') g.s[k] = Math.max(1, Math.round(g.s[k]));
    }
  }
  _gi[id] = g; return g;
}
function normGear(it) {      // 저장에서 읽은 아이템을 믿을 수 있는 모양으로. 모르는 것이면 null
  if (!it || !gearInfo(it.id)) return null;
  const op = (Array.isArray(it.op) ? it.op : []).filter(o => Array.isArray(o) && Object.hasOwn(AFX, o[0]) && o[1] > 0 && o[1] < 1000).slice(0, 5).map(o => [o[0], +o[1]]);
  return Object.assign({ id: it.id, plus: clamp(it.plus | 0, 0, MAX_PLUS) }, op.length ? { q: clamp(it.q | 0, 1, 3), op } : null);
}
function gearVals(it) {      // 강화와 옵션까지 더한 성능
  const g = gearInfo(it.id), k = 1 + .1 * (it.plus || 0), o = {}; if (!g) return o;
  for (const s in g.s) o[s] = g.s[s] * k; for (const [s, v] of it.op || []) o[s] = (o[s] || 0) + v; return o;
}
function gearName(it) {
  const g = gearInfo(it.id); if (!g) return '?'; const q = it.q | 0, op = it.op || [], pick = L => L[Math.abs(op.reduce((a, [k, v]) => (a * 31 + Math.round(v * 1000) + k.charCodeAt(0)) | 0, 7)) % L.length];
  return (q === 3 ? pick(LEG_N) + ' ' + g.noun : (q === 2 ? pick(RARE_N) + ' ' : (q === 1 && op[0] ? AFX[op[0][0]].p + ' ' : '')) + g.name) + (it.plus ? ' +' + it.plus : '');
}
const statTxt = (k, v) => AFX[k].n + ' +' + (k === 'crit' ? +(v * 100).toFixed(1) + '%' : Math.round(v));
function gearStat(it) { const g = gearInfo(it.id), k = 1 + .1 * (it.plus || 0); return g ? Object.keys(g.s).map(s => statTxt(s, g.s[s] * k)).join(' · ') : ''; }
function gearOps(it) { return (it.op || []).map(([k, v]) => statTxt(k, v)).join(' · '); }
function gearWho(g) { return g.cls ? g.cls.map(c => CLASSES[c].name).join('·') : '공용'; }
function slotName(cls, sl) { const c = CLASSES[cls]; return sl === 'o' ? NOUN.o[c.otype] : (sl === 'h' ? NOUN.h[c.atype] : (sl === 'a' && c.atype === 'robe' ? '로브' : SLOT_NAME[sl])); }
function slotId(cls, sl, t) { const c = CLASSES[cls]; return sl + '_' + ({ w: c.wtype, o: c.otype }[sl] || c.atype) + '_' + t; }      // 팔 장신구 말고
function fits(sl, g) { return g.slot === sl || (g.slot === 'c' && (sl === 'l' || sl === 'r')); }
function canEquip(c, g) { return !!g && c.lv >= g.lv && (!g.cls || g.cls.includes(c.cls)); }
function plusCost(it) { const g = gearInfo(it.id); return Math.round(g.price * 0.22 * ((it.plus || 0) + 1)) + 40; }
function sellPrice(it) { const g = gearInfo(it.id); return Math.round(g.price * .1 * (1 + .5 * (it.plus || 0)) * [1, 1.8, 3.5, 7][it.q | 0]); }

/* ---------- 줍는 장비 ---------- */
function rollQ(k) { const r = Math.random(), w = [[.6, .3, .09, .01], [0, .52, .4, .08], [0, 0, .6, .4]][k]; let a = 0; for (let q = 0; q < 4; q++) { a += w[q]; if (r < a) return q; } return 0; }      // k: 0 보통 몬스터 · 1 강적 · 2 보스
function rollGear(id, q, magic) {      // magic: 팔 장신구에 어느 쪽 옵션을 붙일지
  const g = gearInfo(id), it = { id, plus: 0 }; if (!q) return it;
  const pool = (magic || isMagic(g.type) ? AFX_MAGIC : AFX_PHYS).concat(/[gbc]/.test(g.slot) ? ['tick'] : []), seen = {}, op = [];
  for (let n = ri(OPS[q][0], OPS[q][1]); n > 0;) { const k = pick(pool); if (seen[k]) continue; seen[k] = 1; n--; const v = AFX[k].v(g.tier) * (q === 3 ? .9 + Math.random() * .3 : .5 + Math.random() * .5); op.push([k, k === 'crit' ? Math.round(v * 1000) / 1000 : Math.max(1, Math.round(v))]); }
  return Object.assign(it, { q, op });
}
function dropGear(lv, k, cls) {      // 그 레벨에서 떨어질 만한 장비 하나
  const t = Math.min(NT - 1, gearTierFor(lv) + (k && chance(.5) ? 1 : 0)), sl = pick(SLOTS);
  return rollGear(/[lr]/.test(sl) ? 'c_' + (chance(.6) ? CLASSES[cls].main[ri(0, 1)] : pick(['str', 'dex', 'int', 'vit'])) + '_' + t : slotId(cls, sl, t), rollQ(k), CLASSES[cls].dtype !== 'phys');
}

/* ---------- 비교와 한꺼번에 장착 ---------- */
function cmdPower(c) {      // 전투력: 때리는 힘과 버티는 힘을 섞은 어림값. 장비를 견줄 때만 쓴다
  const s = calcStats(c), off = (CLASSES[c.cls].dtype === 'phys' ? s.atk : s.matk) * s.maxTick / 100 * (1 + s.crit * .6), hold = s.maxHp + (s.def + s.mdef) * 5;
  return Math.round(Math.pow(off, .62) * Math.pow(hold, .38) * 2);
}
function powerWith(c, sl, it) { return cmdPower(Object.assign({}, c, { eq: Object.assign({}, c.eq, { [sl]: it }) })); }
function putOn(c, sl, idx) { const L = G.s.gear, it = L.splice(idx, 1)[0], old = c.eq[sl]; c.eq[sl] = it; if (old) L.push(old); }
function wearBest(c) {      // 가방에서 전투력이 오르는 것을 골라 모두 갈아입는다. 바꾼 개수를 돌려준다
  let n = 0;
  for (let round = 0; round < 3; round++) for (const sl of SLOTS) {
    let best = -1, bp = cmdPower(c); G.s.gear.forEach((it, i) => { const g = gearInfo(it.id); if (g && fits(sl, g) && canEquip(c, g)) { const p = powerWith(c, sl, it); if (p > bp) { bp = p; best = i; } } });
    if (best >= 0) { putOn(c, sl, best); n++; }
  }
  return n;
}
const PHYS2MAGIC = { atk: 'matk', str: 'int' }, MAGIC2PHYS = { matk: 'atk', int: 'str', mp: 'hp' };
function reclassGear(it, cls) {      // 전직: 같은 등급·강화·희귀도의 새 직업 장비로 바꾼다. 쓸모없어지는 옵션도 짝이 되는 것으로
  const g = it && gearInfo(it.id); if (!g || g.slot === 'c') return it;
  const id = slotId(cls, g.slot, g.tier), was = isMagic(g.type), now = isMagic(gearInfo(id).type), out = { id, plus: it.plus | 0 }; if (!it.op) return out;
  const op = {}; for (const [k, v] of it.op) { const m = was === now ? k : ((now ? PHYS2MAGIC : MAGIC2PHYS)[k] || k); op[m] = Math.max(op[m] || 0, v); } return Object.assign(out, { q: it.q, op: Object.entries(op) });
}

/* ---------- 능력치 ---------- */
function calcStats(c) {
  const cl = CLASSES[c.cls], tb = c.tier - 1, e = { str: 0, dex: 0, int: 0, vit: 0, atk: 0, matk: 0, def: 0, mdef: 0, hp: 0, mp: 0, crit: 0, tick: 0 }, st = {};
  for (const sl of SLOTS) if (c.eq[sl]) { const v = gearVals(c.eq[sl]); for (const k in v) e[k] += v[k]; }
  const w = webSum(c), wp = k => 1 + (w[k] || 0) / 100;      // 별자리
  for (const k of ['str', 'dex', 'int', 'vit']) st[k] = Math.round(c.st[k] + tb * (cl.main.includes(k) ? 2 : 1) + e[k] + (w[k] || 0));      // 성장 한 번마다 모든 능력 +1, 직업 능력은 +2
  const ps = k => 1 + (skPas(c, k) + (w[k] || 0)) / 100;      // 88·90레벨 패시브
  const atk = (e.atk + (cl.dexAtk ? st.dex * 1.3 + st.str * 0.4 : st.str * 1.4 + st.dex * 0.3)) * wp('atk'), matk = (e.matk + st.int * 1.6) * wp('matk'), def = (e.def + st.vit * 0.7 + st.str * 0.1) * Math.max(.2, ps('def'));
  return {
    st,
    atk: atk + matk * (w.m2a || 0) / 100 + def * (w.d2a || 0) / 100,
    matk: matk + atk * (w.a2m || 0) / 100,
    def,
    mdef: (e.mdef + st.int * 0.5 + st.vit * 0.3) * ps('mdef'),
    maxHp: Math.round((cl.hpB + c.lv * cl.hpL + st.vit * 8 + e.hp) * ps('hp')),
    maxMp: Math.round((cl.mpB + c.lv * cl.mpL + st.int * 5 + e.mp) * ps('mp')),
    crit: w.noCrit ? 0 : Math.max(0, Math.min(0.5, 0.03 + st.dex * 0.0025 + e.crit) + (w.crit || 0) / 100),
    maxTick: Math.round(100 + (c.tier >= 6 ? 10 : 0) + (c.tier >= 11 ? 10 : 0) + Math.min(20, Math.floor(st.dex / 12)) + Math.min(24, e.tick) + (w.tick || 0))      // 턴마다 받는 틱. 장비로는 24 까지
  };
}
