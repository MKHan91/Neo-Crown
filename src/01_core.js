'use strict';
/* ================= NeoCrown · 01 core + data ================= */
// 저장 키의 dawn-commander 는 예전 이름이다. 바꾸면 이미 저장된 기록을 못 찾으므로 그대로 둔다
const TILE = 16, MAXLV = 110, ATK_COST = 40, SAVE_KEY = 'dawn-commander.save.v2', SAVE_KEY_OLD = 'dawn-commander.save.v1';
const G = { s: null, spr: {}, gfx: 'soft', started: false, paused: 0, speed: 1, dirty: false, playT: 0 };

const $ = id => document.getElementById(id);
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(3)) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function chance(p) { return Math.random() < p; }
function cheb(ax, ay, bx, by) { return Math.max(Math.abs(ax - bx), Math.abs(ay - by)); }
function sgn(v) { return v > 0 ? 1 : (v < 0 ? -1 : 0); }
function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function fmtTime(sec) { const m = Math.floor(sec / 60); return m >= 60 ? Math.floor(m / 60) + '시간 ' + (m % 60) + '분' : m + '분'; }

/* ---------- 병종 상성 ---------- */
const ARM = { S: '검', P: '창', R: '기', A: '궁', M: '마', H: '성', N: '무' };
const ARM_FULL = { S: '검병형', P: '창병형', R: '기병형', A: '궁병형', M: '마법형', H: '신성형', N: '무속성' };
const TRI = { S: 'P', P: 'R', R: 'S' };           // key 가 value 에게 강하다
function monExp(lv) { return 8 + lv * 5 + lv * lv * 0.3; }      // 같은 레벨 몬스터 한 마리의 경험치
function expNeed(lv) { return Math.round(monExp(lv) * (4.5 + Math.min(7.5, lv * 0.5))); }      // 레벨업까지: 처음엔 대여섯 마리, 나중엔 열두 마리쯤(전투 서너 판)

/* ---------- 직업 ---------- */
const CLASSES = {
  inf: {
    name: '보병', arm: 'S', wtype: 'sword', atype: 'heavy', range: 1, mv: 15, dtype: 'phys', bm: 1.12,
    base: { str: 8, dex: 4, int: 2, vit: 7 }, rec: ['str', 'str', 'vit'], hpB: 70, hpL: 13, mpB: 20, mpL: 2,
    tiers: ['훈련병', '검병', '중검병', '검기사', '수호기사', '성검사', '수호대장', '검성', '여명의 검제'],
    desc: '검과 방패를 든 균형 잡힌 근접 병종. 튼튼해서 처음 하기 좋다.', tip: '창병형에 강함 · 기병형에 약함',
    skills: [
      { id: 'smash', name: '강타', cost: 55, mp: 6, range: 1, tgt: 'enemy', lunge: 1, heavy: 1, desc: '적 하나를 강하게 내려친다. (피해 190%)' },
      { id: 'whirl', name: '회전베기', cost: 70, mp: 10, range: 1, tgt: 'around', desc: '주변 8칸의 모든 적을 벤다. (피해 135%)' },
      { id: 'guard', name: '철벽', cost: 45, mp: 12, range: 0, tgt: 'self', desc: '3턴 동안 받는 피해가 45% 줄어든다.' },
      { id: 'dawnblade', name: '여명참', cost: 80, mp: 30, range: 4, tgt: 'enemy', line: 4, lunge: 1, heavy: 1, cd: 3, ult: 1, desc: '빛의 검기가 일직선 4칸을 가른다. (피해 320% · 1턴 기절)' }]
  },
  pike: {
    name: '창병', arm: 'P', wtype: 'spear', atype: 'heavy', range: 2, mv: 15, dtype: 'phys', bm: 1,
    base: { str: 8, dex: 5, int: 2, vit: 6 }, rec: ['str', 'str', 'dex'], hpB: 62, hpL: 12, mpB: 20, mpL: 2,
    tiers: ['창잡이', '장창병', '미늘창병', '창기사', '철벽기사', '용창사', '철벽대장', '창성', '여명의 창제'],
    desc: '긴 창으로 2칸 밖에서 찌르는 병종. 거리를 두고 싸운다.', tip: '기병형에 강함 · 검병형에 약함',
    skills: [
      { id: 'pierce', name: '꿰뚫기', cost: 55, mp: 6, range: 3, tgt: 'enemy', line: 3, lunge: 1, desc: '대상 방향 일직선 3칸의 적을 모두 꿰뚫는다. (피해 160%)' },
      { id: 'sweep', name: '휩쓸기', cost: 70, mp: 10, range: 2, tgt: 'around', desc: '2칸 안의 모든 적을 베고 2턴 동안 둔화시킨다. (피해 115%)' },
      { id: 'thrust', name: '혼신일격', cost: 90, mp: 14, range: 2, tgt: 'enemy', lunge: 1, heavy: 1, desc: '온 힘을 실은 일격. (피해 290%)' },
      { id: 'dragonfang', name: '용아섬', cost: 85, mp: 30, range: 5, tgt: 'enemy', line: 5, lunge: 1, heavy: 1, cd: 3, ult: 1, desc: '용의 이빨 같은 창격이 일직선 5칸을 꿰뚫는다. (피해 260% · 2턴 둔화)' }]
  },
  cav: {
    name: '기병', arm: 'R', wtype: 'lance', atype: 'heavy', range: 1, mv: 8, dtype: 'phys', bm: 1.05,
    base: { str: 7, dex: 6, int: 2, vit: 6 }, rec: ['str', 'dex', 'vit'], hpB: 66, hpL: 12, mpB: 20, mpL: 2,
    tiers: ['견습 기수', '경기병', '창기병', '중기병', '철기병', '용기병', '돌격대장', '기성', '여명의 기사왕'],
    desc: '말을 타고 전장을 누비는 병종. 이동에 드는 틱이 절반이다.', tip: '검병형에 강함 · 창병형에 약함',
    skills: [
      { id: 'charge', name: '돌격', cost: 50, mp: 6, range: 5, tgt: 'enemy', heavy: 1, desc: '5칸 안의 적에게 돌진해 180% 피해를 주고 1턴 기절시킨다.' },
      { id: 'trample', name: '짓밟기', cost: 65, mp: 10, range: 1, tgt: 'around', desc: '주변의 모든 적에게 125% 피해를 주고 1턴 기절시킨다.' },
      { id: 'gale', name: '질풍', cost: 10, mp: 12, range: 0, tgt: 'self', cd: 3, desc: '틱을 50 되찾는다. (3턴마다)' },
      { id: 'skycharge', name: '천마돌격', cost: 85, mp: 30, range: 6, tgt: 'enemy', line: 6, heavy: 1, cd: 3, ult: 1, desc: '일직선 6칸을 꿰뚫고 달리며 길 위의 모든 적을 친다. (피해 240% · 1턴 기절)' }]
  },
  arc: {
    name: '궁병', arm: 'A', wtype: 'bow', atype: 'light', range: 4, mv: 15, dtype: 'phys', bm: 1, dexAtk: true,
    base: { str: 4, dex: 9, int: 3, vit: 4 }, rec: ['dex', 'dex', 'vit'], hpB: 50, hpL: 9, mpB: 24, mpL: 3,
    tiers: ['사냥꾼', '궁병', '장궁병', '저격수', '명사수', '바람궁수', '명궁', '궁성', '여명의 신궁'],
    desc: '4칸 밖에서 활을 쏘는 병종. 민첩이 높아 턴마다 받는 틱이 많다.', tip: '비행형에 특효 · 몸이 약함',
    skills: [
      { id: 'double', name: '연속사격', cost: 50, mp: 5, range: 4, tgt: 'enemy', desc: '화살 두 발을 연달아 쏜다. (피해 105% × 2)' },
      { id: 'rain', name: '화살비', cost: 70, mp: 10, range: 5, tgt: 'enemy', area: 1, desc: '대상 주변 3×3칸에 화살을 퍼붓는다. (피해 120%)' },
      { id: 'snipe', name: '저격', cost: 90, mp: 14, range: 7, tgt: 'enemy', heavy: 1, desc: '7칸 밖까지 닿는 필살의 한 발. (피해 300%)' },
      { id: 'starfall', name: '유성시', cost: 85, mp: 30, range: 6, tgt: 'enemy', area: 2, heavy: 1, cd: 3, ult: 1, desc: '별빛 화살이 5×5칸에 쏟아진다. (피해 190%)' }]
  },
  mage: {
    name: '마법사', arm: 'M', wtype: 'staff', atype: 'robe', range: 4, mv: 20, dtype: 'magic', bm: 1,
    base: { str: 2, dex: 4, int: 10, vit: 4 }, rec: ['int', 'int', 'vit'], hpB: 44, hpL: 8, mpB: 50, mpL: 6,
    tiers: ['견습 마법사', '마법사', '원소술사', '대마법사', '마도사', '대마도사', '현자', '대현자', '여명의 마도왕'],
    desc: '넓은 범위를 휩쓰는 마법 병종. 단단한 적도 마법에는 약하다.', tip: '마법 방어만 적용 · 몸이 약하고 걸음이 느림',
    skills: [
      { id: 'fire', name: '화염구', cost: 55, mp: 8, range: 4, tgt: 'enemy', area: 1, desc: '폭발하는 불덩이. 대상 160%, 주변 8칸 90% 피해.' },
      { id: 'frost', name: '빙결', cost: 65, mp: 12, range: 4, tgt: 'enemy', area: 1, desc: '3×3칸을 얼려 100% 피해를 주고 1턴 동안 묶는다.' },
      { id: 'bolt', name: '낙뢰', cost: 85, mp: 18, range: 5, tgt: 'enemy', heavy: 1, desc: '번개가 대상(220%)에서 주변 적 셋(130%)으로 튄다.' },
      { id: 'meteor', name: '메테오', cost: 90, mp: 40, range: 6, tgt: 'enemy', area: 2, heavy: 1, cd: 3, ult: 1, desc: '불타는 별이 5×5칸에 떨어진다. (피해 240%)' }]
  },
  priest: {
    name: '신관', arm: 'H', wtype: 'mace', atype: 'robe', range: 3, mv: 15, dtype: 'holy', bm: 0.9,
    base: { str: 3, dex: 4, int: 8, vit: 6 }, rec: ['int', 'vit', 'int'], hpB: 54, hpL: 10, mpB: 44, mpL: 5,
    tiers: ['수습 신관', '신관', '사제', '대사제', '주교', '대주교', '성자', '대성자', '여명의 사도'],
    desc: '아군을 치유하고 축복하는 병종. 언데드를 정화한다.', tip: '언데드에 특효 · 치유와 강화',
    skills: [
      { id: 'heal', name: '치유', cost: 50, mp: 8, range: 5, tgt: 'self', desc: '5칸 안에서 체력이 가장 낮은 아군을 회복시킨다.' },
      { id: 'smite', name: '심판', cost: 55, mp: 10, range: 4, tgt: 'enemy', heavy: 1, desc: '빛의 일격. (피해 190%, 언데드에게 특효)' },
      { id: 'bless', name: '축복', cost: 60, mp: 16, range: 6, tgt: 'self', desc: '3턴 동안 6칸 안 아군의 공격과 방어가 20% 오른다.' },
      { id: 'sanctuary', name: '성역', cost: 90, mp: 40, range: 0, tgt: 'self', cd: 4, ult: 1, desc: '모든 아군의 체력을 60% 회복하고, 쓰러진 아군을 일으킨다.' }]
  },
};
const CLASS_ORDER = ['inf', 'pike', 'cav', 'arc', 'mage', 'priest'];
const STAT_NAME = { str: '힘', dex: '민첩', int: '지력', vit: '체력' };
/* ---------- 전직 12단 ---------- */
const NT = 12;
const TIER_LV = [1, 6, 16, 26, 36, 46, 56, 66, 76, 86, 96, 106];
const TIER_FEE = [0, 200, 800, 1500, 2200, 3000, 3800, 4600, 5500, 6500, 8000, 10000];
const TIER_COMMON = ['그랜드마스터', '레전드마스터', '챌린저기사단'];      // 10~12단은 모든 병종이 같은 이름
for (const k in CLASSES) CLASSES[k].tiers = CLASSES[k].tiers.concat(TIER_COMMON);
const SK_TIER = [1, 2, 3, 9, 10];      // n번째 스킬이 열리는 단
const SK_GRAND = { id: 'grand', name: '마스터의 기백', cost: 30, mp: 25, range: 2, tgt: 'self', cd: 4, common: 1, desc: '2칸 안 아군 모두 틱 +30, 2턴 동안 공격 25% 상승. (모든 병종 공용)' };
for (const k in CLASSES) CLASSES[k].skills.push(SK_GRAND);
function tierForLv(lv) { let t = 1; while (t < NT && lv >= TIER_LV[t]) t++; return t; }
function tierName(c) { return CLASSES[c.cls].tiers[c.tier - 1]; }
function tierGain(cls, tier) {      // 그 단에 오르면 얻는 것 (전직 화면과 연출에 쓴다)
  const cl = CLASSES[cls], i = SK_TIER.indexOf(tier);
  if (i >= 0) return (tier === 10 ? '공용 스킬 · ' : (tier === 9 ? '고유 스킬 · ' : '새 스킬 · ')) + cl.skills[i].name;
  if (tier === 11) return '틱 한도 +10 · 금빛 기운';
  if (tier === 12) return '기사단 예복 · 빛의 날개';
  return tier === 6 ? '틱 한도 +10 · 스킬 위력 상승' : '스킬 위력 상승';
}
const RECRUIT_LV = [1, 4, 10, 18];          // n번째 지휘관을 영입할 수 있는 주지휘관 레벨
const RECRUIT_FEE = [0, 200, 1200, 4000];

/* ---------- 아이템 ---------- */
const ITEMS = {
  hp1: { name: '빨간 물약', desc: 'HP 80 또는 25% 회복', price: 25, hp: 80, pct: .25, icon: 'potR' },
  hp2: { name: '큰 빨간 물약', desc: 'HP 260 또는 45% 회복', price: 90, hp: 260, pct: .45, icon: 'potR2' },
  hp3: { name: '특제 빨간 물약', desc: 'HP 700 또는 70% 회복', price: 320, hp: 700, pct: .7, icon: 'potR3' },
  mp1: { name: '파란 물약', desc: 'MP 50 또는 30% 회복', price: 30, mp: 50, pct: .3, icon: 'potB' },
  mp2: { name: '큰 파란 물약', desc: 'MP 160 또는 60% 회복', price: 110, mp: 160, pct: .6, icon: 'potB2' },
  fruit: { name: '태엽 열매', desc: '틱을 50 되찾는다 (전투 중)', price: 160, buff: 'fruit', icon: 'fruit' },
  scroll: { name: '귀환 주문서', desc: '마을로 즉시 돌아간다', price: 60, icon: 'scroll' },
};
const ITEM_ORDER = ['hp1', 'hp2', 'hp3', 'mp1', 'mp2', 'fruit', 'scroll'];
const ITEM_TICK = 20;      // 전투 중 물약 한 병에 드는 틱

const GEAR_PRE = ['낡은', '철', '강철', '은빛', '백은', '미스릴', '흑요', '용린', '성광', '여명의', '전설의', '기사단의'];
const WNOUN = { sword: '검', spear: '창', lance: '랜스', bow: '활', staff: '지팡이', mace: '홀' };
const ANOUN = { heavy: '갑주', light: '경갑', robe: '로브' };
const WCLS = { sword: 'inf', spear: 'pike', lance: 'cav', bow: 'arc', staff: 'mage', mace: 'priest' };
const ACLS = { heavy: ['inf', 'pike', 'cav'], light: ['arc'], robe: ['mage', 'priest'] };
const T_ATK = TIER_LV.map(l => Math.round(5 + l * 2.2)), T_DEF = TIER_LV.map(l => Math.round(3 + l));
const T_PW = [60, 400, 1800, 3200, 4800, 6400, 8200, 10000, 12000, 14500, 17000, 20000], T_PA = T_PW.map(p => Math.round(p * .8 / 10) * 10);
function gearTierFor(lv) { let t = 0; while (t < NT - 1 && lv + 3 >= TIER_LV[t + 1]) t++; return t; }
const ACC = {
  c_str: { name: '힘의 반지', st: { str: 8 }, price: 900, icon: 'ring', info: '힘 +8' },
  c_dex: { name: '민첩의 반지', st: { dex: 8 }, price: 900, icon: 'ring', info: '민첩 +8' },
  c_int: { name: '지혜의 반지', st: { int: 8 }, price: 900, icon: 'ring', info: '지력 +8' },
  c_vit: { name: '생명의 목걸이', st: { vit: 10 }, price: 900, icon: 'amulet', info: '체력 +10' },
  c_crit: { name: '매의 깃털', crit: 0.06, price: 2500, icon: 'feather', info: '치명타 +6%' },
  c_tick: { name: '태엽 부적', tick: 8, price: 3500, icon: 'amulet', info: '틱 한도 +8' },
  c_dawn: { name: '여명의 문장', st: { str: 12, dex: 12, int: 12, vit: 12 }, tick: 6, price: 30000, icon: 'amulet', info: '모든 능력 +12 · 틱 한도 +6', rare: 1 },
};
const MAX_PLUS = 7;
const PLUS_RATE = [1, 0.95, 0.9, 0.8, 0.7, 0.6, 0.5];
const _gi = {};
function gearInfo(id) {
  if (id in _gi) return _gi[id];
  let g = null; const p = String(id).split('_');
  if (p[0] === 'w' && WNOUN[p[1]] && +p[2] >= 0 && +p[2] < NT) {
    const ty = p[1], t = +p[2], magic = (ty === 'staff' || ty === 'mace');
    g = { id, slot: 'w', type: ty, tier: t, name: GEAR_PRE[t] + ' ' + WNOUN[ty], lv: TIER_LV[t], price: T_PW[t], cls: [WCLS[ty]], icon: 'w_' + ty };
    if (magic) { g.matk = T_ATK[t]; g.atk = Math.round(T_ATK[t] * 0.4); } else g.atk = T_ATK[t];
  } else if (p[0] === 'a' && ANOUN[p[1]] && +p[2] >= 0 && +p[2] < NT) {
    const ty = p[1], t = +p[2], dm = { heavy: [1.25, 0.5], light: [1, 0.8], robe: [0.7, 1.3] }[ty];
    g = { id, slot: 'a', type: ty, tier: t, name: GEAR_PRE[t] + ' ' + ANOUN[ty], lv: TIER_LV[t], price: T_PA[t], cls: ACLS[ty], icon: 'a_' + ty, def: Math.round(T_DEF[t] * dm[0]), mdef: Math.round(T_DEF[t] * dm[1]) };
  } else if (ACC[id]) {
    g = Object.assign({ id, slot: 'c', lv: 1, tier: 2 }, ACC[id]);
  }
  _gi[id] = g; return g;
}
function gearName(it) { const g = gearInfo(it.id); return g ? (g.name + (it.plus ? ' +' + it.plus : '')) : '?'; }
function gearStat(it) {
  const g = gearInfo(it.id); if (!g) return '';
  const k = 1 + 0.1 * (it.plus || 0), a = [];
  if (g.slot === 'w') { if (g.matk) a.push('마공 ' + Math.round(g.matk * k)); else a.push('공격 ' + Math.round(g.atk * k)); }
  if (g.slot === 'a') a.push('방어 ' + Math.round(g.def * k) + ' · 마방 ' + Math.round(g.mdef * k));
  if (g.info) a.push(g.info);
  return a.join(' · ');
}
function gearWho(g) { return g.cls ? g.cls.map(c => CLASSES[c].name).join('·') : '공용'; }
function canEquip(c, g) { return !!g && c.lv >= g.lv && (!g.cls || g.cls.includes(c.cls)); }
function plusCost(it) { const g = gearInfo(it.id); return Math.round(g.price * 0.22 * ((it.plus || 0) + 1)) + 40; }

function calcStats(c) {
  const cl = CLASSES[c.cls];
  const st = { str: c.st.str, dex: c.st.dex, int: c.st.int, vit: c.st.vit };
  const tb = c.tier - 1;
  st.str += tb * 2; st.dex += tb * 2; st.int += tb * 2; st.vit += tb * 2; st[cl.rec[0]] += tb * 4;
  let wAtk = 0, wMatk = 0, aDef = 0, aMdef = 0, crit = 0, tick = 0;
  for (const slot of ['w', 'a', 'c']) {
    const it = c.eq[slot]; if (!it) continue;
    const g = gearInfo(it.id); if (!g) continue;
    const k = 1 + 0.1 * (it.plus || 0);
    if (g.atk) wAtk += g.atk * k; if (g.matk) wMatk += g.matk * k;
    if (g.def) aDef += g.def * k; if (g.mdef) aMdef += g.mdef * k;
    if (g.st) for (const s in g.st) st[s] += g.st[s];
    if (g.crit) crit += g.crit; if (g.tick) tick += g.tick;
  }
  return {
    st,
    atk: wAtk + (cl.dexAtk ? st.dex * 1.3 + st.str * 0.4 : st.str * 1.4 + st.dex * 0.3),
    matk: wMatk + st.int * 1.6,
    def: aDef + st.vit * 0.7 + st.str * 0.1,
    mdef: aMdef + st.int * 0.5 + st.vit * 0.3,
    maxHp: Math.round(cl.hpB + c.lv * cl.hpL + st.vit * 8),
    maxMp: Math.round(cl.mpB + c.lv * cl.mpL + st.int * 5),
    crit: Math.min(0.45, 0.03 + st.dex * 0.0025 + crit),
    maxTick: 100 + (c.tier >= 6 ? 10 : 0) + (c.tier >= 11 ? 10 : 0) + Math.min(20, Math.floor(st.dex / 12)) + tick,      // 턴마다 받는 틱
  };
}
function skillPower(c) { return 1 + Math.max(0, c.tier - 3) * 0.07; }
function autoAlloc(c) {
  const rec = CLASSES[c.cls].rec;
  while (c.sp > 0) { c.st[rec[(c.ai || 0) % 3]]++; c.ai = ((c.ai || 0) + 1) % 3; c.sp--; }
}
function freshCmd(name, cls, lv) {
  const cl = CLASSES[cls];
  const c = { name, cls, lv: 1, exp: 0, sp: 0, tier: 1, ai: 0, auto: true, st: Object.assign({}, cl.base), hp: 1, mp: 1,
    eq: { w: { id: 'w_' + cl.wtype + '_0', plus: 0 }, a: { id: 'a_' + cl.atype + '_0', plus: 0 }, c: null } };
  for (let i = 1; i < lv; i++) { c.lv++; c.sp += 3; }
  if (lv > 1) { const t = gearTierFor(lv - 3); c.eq.w.id = 'w_' + cl.wtype + '_' + t; c.eq.a.id = 'a_' + cl.atype + '_' + t; }
  c.tier = tierForLv(c.lv);
  autoAlloc(c);
  const s = calcStats(c); c.hp = s.maxHp; c.mp = s.maxMp;
  return c;
}
function freshSave(name, cls) {
  return {
    v: 2, savedAt: Date.now(), play: 0, gold: 120, inv: { hp1: 5, mp1: 2 }, gear: [], cmd: [Object.assign(freshCmd(name, cls, 1), { who: 'hero' })], active: 0, story: {},
    pets: [], petActive: -1, egg: null, eggs: {}, q: { i: 0, n: 0 }, flags: {}, seen: { town: 1 }, kills: 0, map: 'town', x: 15, y: 13,
    opt: { sfx: true, bgm: true, shake: true, flash: true, fast: false }, tips: {}
  };
}

/* ---------- 몬스터 ---------- */
const SK_CHARGE = (len, mult, cd, name) => ({ k: 'charge', len, mult, wind: 0.7, cd, name: name || '돌진' });
const MON = {
  // 이슬 초원
  blob: { name: '말랑이', lv: 1, arm: 'N', hp: .8, atk: .8, spd: .5, int: 2.4 },
  rabbit: { name: '뿔토끼', lv: 3, arm: 'R', hp: .9, spd: .26, int: 2.0 },
  acorn: { name: '도토리 창병', lv: 5, arm: 'P', range: 2, spd: .4, int: 2.3 },
  leafsw: { name: '풀잎 검사', lv: 7, arm: 'S', spd: .34, int: 2.1, aggro: 3 },
  bee: { name: '꿀벌', lv: 9, arm: 'N', fly: 1, hp: .7, spd: .24, int: 1.7, aggro: 4 },
  kingblob: { name: '왕말랑이', lv: 11, arm: 'N', elite: 1, spd: .42, int: 2.2, aggro: 5, skills: [{ k: 'around', r: 1, mult: 1.7, wind: 1.0, cd: 6, name: '내려찍기' }] },
  // 속삭임 숲
  shroom: { name: '독버섯', lv: 12, arm: 'N', hp: 1.1, spd: .5, int: 2.4, skills: [{ k: 'around', r: 1, mult: 1.3, type: 'magic', wind: 1.1, cd: 7, name: '포자 폭발', slow: 2 }] },
  wolf: { name: '숲늑대', lv: 15, arm: 'R', spd: .24, int: 1.9, aggro: 5, skills: [SK_CHARGE(3, 1.4, 8)] },
  gobS: { name: '고블린 검병', lv: 18, arm: 'S', spd: .32, int: 2.0, aggro: 4, fam: 'gob' },
  gobP: { name: '고블린 창병', lv: 21, arm: 'P', range: 2, spd: .34, int: 2.2, aggro: 4, fam: 'gob' },
  bat: { name: '숲박쥐', lv: 24, arm: 'N', fly: 1, hp: .75, spd: .22, int: 1.6, aggro: 5 },
  gobM: { name: '고블린 주술사', lv: 27, arm: 'M', range: 4, dtype: 'magic', proj: 'dark', hp: .8, spd: .36, int: 2.3, aggro: 5, fam: 'gob', skills: [{ k: 'blast', range: 5, mult: 1.4, type: 'magic', wind: 1.1, cd: 7, name: '불꽃 주술' }] },
  wolfking: { name: '은빛 늑대왕', lv: 29, arm: 'R', elite: 1, spd: .22, int: 1.8, aggro: 6, skills: [SK_CHARGE(4, 1.6, 6, '맹습'), { k: 'around', r: 1, mult: 1.4, wind: .9, cd: 8, name: '할퀴기' }] },
  gobchief: {
    name: '고블린 족장', lv: 30, arm: 'S', boss: 1, bossHp: 11, spd: .34, int: 2.0, aggro: 7, skills: [
      { k: 'summon', mon: 'gobS', n: 2, hpBelow: .7, once: 'a', wind: 1, name: '부하 소집' },
      { k: 'summon', mon: 'gobP', n: 2, hpBelow: .35, once: 'b', wind: 1, name: '부하 소집' },
      { k: 'around', r: 2, mult: 1.6, wind: 1.2, cd: 8, name: '대지 강타' },
      { k: 'line', len: 4, mult: 1.8, wind: .9, cd: 5, name: '내려치기' }]
  },
  // 잿빛 폐광
  cbat: { name: '동굴박쥐', lv: 31, arm: 'N', fly: 1, hp: .75, spd: .22, int: 1.6, aggro: 5 },
  skelS: { name: '해골 광부', lv: 34, arm: 'S', undead: 1, spd: .36, int: 2.1, aggro: 4, fam: 'skel' },
  skelP: { name: '해골 창병', lv: 37, arm: 'P', undead: 1, range: 2, spd: .36, int: 2.2, aggro: 4, fam: 'skel' },
  golem: { name: '돌 골렘', lv: 40, arm: 'N', hp: 1.5, def: 2.4, mdef: .4, spd: .55, int: 2.8, aggro: 3, skills: [{ k: 'around', r: 1, mult: 1.5, wind: 1.1, cd: 7, name: '지진', stun: .8 }] },
  wisp: { name: '떠도는 혼불', lv: 43, arm: 'M', fly: 1, range: 4, dtype: 'magic', proj: 'wisp', hp: .7, def: .6, spd: .3, int: 2.2, aggro: 5, skills: [{ k: 'blast', range: 5, mult: 1.3, type: 'magic', wind: 1.0, cd: 8, name: '혼불 낙하' }] },
  skelR: { name: '해골 기수', lv: 46, arm: 'R', undead: 1, spd: .22, int: 1.9, aggro: 6, fam: 'skel', skills: [SK_CHARGE(4, 1.5, 7, '돌격')] },
  cgolem: { name: '수정 골렘', lv: 48, arm: 'N', elite: 1, def: 2.0, mdef: .6, spd: .5, int: 2.6, aggro: 5, skills: [{ k: 'around', r: 2, mult: 1.6, wind: 1.2, cd: 7, name: '수정 파동', stun: .8 }, { k: 'line', len: 4, mult: 1.7, wind: .9, cd: 6, name: '내려치기' }] },
  wraith: {
    name: '망령 기사', lv: 50, arm: 'R', undead: 1, boss: 1, bossHp: 13, spd: .26, int: 1.9, aggro: 7, skills: [
      { k: 'summon', mon: 'skelS', n: 2, hpBelow: .75, once: 'a', wind: 1, name: '망자의 부름' },
      { k: 'summon', mon: 'skelR', n: 2, hpBelow: .4, once: 'b', wind: 1, name: '망자의 부름' },
      { k: 'charge', len: 6, mult: 1.8, wind: .8, cd: 6, name: '망령 돌격' },
      { k: 'cross', r: 4, mult: 1.7, type: 'magic', wind: 1.2, cd: 8, name: '원혼의 십자' }]
  },
  // 안개 습지
  lizP: { name: '리자드 창병', lv: 51, arm: 'P', range: 2, spd: .32, int: 2.1, aggro: 5, fam: 'liz' },
  toad: { name: '늪두꺼비', lv: 54, arm: 'N', hp: 1.3, range: 2, spd: .45, int: 2.4, aggro: 4, skills: [{ k: 'blast', range: 4, mult: 1.35, wind: 1.0, cd: 7, name: '독침 뱉기' }] },
  lizR: { name: '리자드 기수', lv: 57, arm: 'R', spd: .22, int: 1.9, aggro: 6, fam: 'liz', skills: [SK_CHARGE(4, 1.5, 7, '돌격')] },
  moth: { name: '독나방', lv: 60, arm: 'N', fly: 1, hp: .8, spd: .24, int: 1.7, aggro: 5, skills: [{ k: 'around', r: 1, mult: 1.2, type: 'magic', wind: .9, cd: 6, name: '독가루', slow: 2.5 }] },
  lizS: { name: '리자드 검투사', lv: 63, arm: 'S', hp: 1.1, spd: .3, int: 1.9, aggro: 5, fam: 'liz' },
  witch: { name: '습지 마녀', lv: 65, arm: 'M', range: 4, dtype: 'magic', proj: 'dark', hp: .8, spd: .36, int: 2.2, aggro: 6, skills: [{ k: 'blast', range: 5, mult: 1.5, type: 'magic', wind: 1.1, cd: 5.5, name: '늪의 저주' }] },
  gtoad: { name: '늪 거인두꺼비', lv: 67, arm: 'N', elite: 1, range: 2, spd: .42, int: 2.3, aggro: 5, skills: [{ k: 'blast', range: 5, mult: 1.5, wind: 1.0, cd: 5, name: '독침 뱉기' }, { k: 'around', r: 2, mult: 1.6, wind: 1.2, cd: 8, name: '짓누르기', stun: .8 }] },
  marshlord: {
    name: '늪의 군주', lv: 68, arm: 'N', boss: 1, bossHp: 13, range: 2, spd: .4, int: 2.1, aggro: 7, skills: [
      { k: 'summon', mon: 'toad', n: 3, hpBelow: .7, once: 'a', wind: 1, name: '늪의 부름' },
      { k: 'summon', mon: 'lizS', n: 2, hpBelow: .35, once: 'b', wind: 1, name: '늪의 부름' },
      { k: 'around', r: 2, mult: 1.7, wind: 1.2, cd: 8, name: '지축 흔들기', stun: 1 },
      { k: 'multi', n: 3, range: 9, mult: 1.5, type: 'magic', wind: 1.3, cd: 6, name: '독비' }]
  },
  // 검은 성채
  dkS: { name: '흑철 검병', lv: 69, arm: 'S', hp: 1.1, spd: .3, int: 1.9, aggro: 4, fam: 'dk' },
  dkP: { name: '흑철 창병', lv: 72, arm: 'P', range: 2, hp: 1.1, spd: .32, int: 2.1, aggro: 4, fam: 'dk' },
  dkR: { name: '흑철 기병', lv: 75, arm: 'R', hp: 1.1, spd: .2, int: 1.8, aggro: 5, fam: 'dk', skills: [SK_CHARGE(4, 1.5, 7, '돌격')] },
  dkA: { name: '흑철 궁병', lv: 78, arm: 'A', range: 5, proj: 'arrow', hp: .85, spd: .34, int: 2.0, aggro: 5, fam: 'dk', skills: [{ k: 'blast', range: 6, mult: 1.4, wind: 1.0, cd: 7, name: '화살 세례' }] },
  dkH: { name: '암흑 사제', lv: 81, arm: 'M', range: 4, dtype: 'magic', proj: 'dark', hp: .9, spd: .36, int: 2.3, aggro: 5, fam: 'dk', skills: [{ k: 'heal', pct: .25, wind: 1.0, cd: 7, name: '암흑 치유' }] },
  garg: { name: '가고일', lv: 84, arm: 'N', fly: 1, hp: 1.2, def: 1.2, spd: .24, int: 1.9, aggro: 5, skills: [SK_CHARGE(4, 1.5, 7, '급강하')] },
  dkcap: { name: '흑철 근위대장', lv: 86, arm: 'S', elite: 1, spd: .28, int: 1.8, aggro: 6, skills: [{ k: 'around', r: 1, mult: 1.6, wind: .9, cd: 6, name: '회전 참격' }, { k: 'line', len: 3, mult: 1.8, wind: .8, cd: 5, name: '가르기' }] },
  darklord: {
    name: '칠흑의 군주', lv: 88, arm: 'S', boss: 1, bossHp: 24, atk: 1.25, spd: .3, int: 1.8, aggro: 8, skills: [
      { k: 'summon', mon: 'dkS', n: 2, hpBelow: .8, once: 'a', wind: 1, name: '근위 소집' },
      { k: 'summon', mon: 'dkR', n: 2, hpBelow: .55, once: 'b', wind: 1, name: '근위 소집' },
      { k: 'summon', mon: 'dkH', n: 2, hpBelow: .3, once: 'c', wind: 1, name: '근위 소집' },
      { k: 'ring', r0: 2, r1: 3, mult: 1.6, type: 'magic', wind: 1.2, cd: 9, name: '멈춘 시간', drain: 1 },
      { k: 'cross', r: 5, mult: 1.8, wind: 1.2, cd: 8, name: '칠흑의 십자' },
      { k: 'line', len: 5, mult: 2.0, wind: .8, cd: 5, name: '대검 가르기' },
      { k: 'multi', n: 3, range: 9, mult: 1.5, type: 'magic', wind: 1.3, cd: 7, name: '밤의 낙인' }]
  },
  // 심연의 회랑 (전직 11·12단 구간)
  abS: { name: '심연 검병', lv: 90, arm: 'S', hp: 1.1, spd: .3, int: 1.9, aggro: 4, fam: 'ab', look: 'dkS', tint: '#8a6cff' },
  abP: { name: '심연 창병', lv: 93, arm: 'P', range: 2, hp: 1.1, spd: .32, int: 2.1, aggro: 4, fam: 'ab', look: 'dkP', tint: '#8a6cff' },
  abR: { name: '심연 기병', lv: 96, arm: 'R', hp: 1.1, spd: .2, int: 1.8, aggro: 5, fam: 'ab', look: 'dkR', tint: '#8a6cff', skills: [SK_CHARGE(4, 1.5, 7, '돌격')] },
  abA: { name: '심연 궁병', lv: 99, arm: 'A', range: 5, proj: 'arrow', hp: .85, spd: .34, int: 2.0, aggro: 5, fam: 'ab', look: 'dkA', tint: '#8a6cff', skills: [{ k: 'blast', range: 6, mult: 1.4, wind: 1.0, cd: 7, name: '화살 세례' }] },
  abH: { name: '심연 사제', lv: 102, arm: 'M', range: 4, dtype: 'magic', proj: 'dark', hp: .9, spd: .36, int: 2.3, aggro: 5, fam: 'ab', look: 'dkH', tint: '#8a6cff', skills: [{ k: 'heal', pct: .25, wind: 1.0, cd: 7, name: '심연의 치유' }] },
  abG: { name: '심연 가고일', lv: 105, arm: 'N', fly: 1, hp: 1.2, def: 1.2, spd: .24, int: 1.9, aggro: 5, look: 'garg', tint: '#8a6cff', skills: [SK_CHARGE(4, 1.5, 7, '급강하')] },
  abcap: { name: '심연 근위대장', lv: 108, arm: 'S', elite: 1, spd: .28, int: 1.8, aggro: 6, look: 'dkcap', tint: '#8a6cff', skills: [{ k: 'around', r: 1, mult: 1.6, wind: .9, cd: 6, name: '회전 참격' }, { k: 'cross', r: 4, mult: 1.7, type: 'magic', wind: 1.2, cd: 8, name: '심연의 십자' }] },
};
function monStats(d, lv) {      // 턴제 기준: 같은 레벨이면 대여섯 번 때려야 쓰러지고, 한 대에 앞줄 체력의 1할쯤을 깎는다
  lv = lv || d.lv;
  let hp = (28 + lv * 31) * (d.hp || 1), atk = (15 + lv * 4.1) * (d.atk || 1);
  if (d.elite) { hp *= 3.2; atk *= 1.2; }
  if (d.boss) { hp *= d.bossHp || 12; atk *= 1.35; }
  return {
    hp: Math.round(hp), atk, def: (2 + lv * 1.3) * (d.def || 1), mdef: (2 + lv * 1.3) * (d.mdef || 1),
    exp: d.boss ? 0 : Math.round(monExp(lv) * (d.elite ? 5 : 1)),
    gold: d.boss ? 0 : Math.round((6 + lv * 4 + lv * lv * 0.03) * (d.elite ? 6 : 1)),
  };
}

/* ---------- 지역 ---------- */
const ZONES = {
  town: { name: '해오름 마을', theme: 'town', w: 30, h: 24, safe: 1, bgm: 'town', seed: 707 },
  meadow: {
    name: '이슬 초원', theme: 'meadow', w: 46, h: 36, lv: '1~11', bgm: 'field', seed: 1101, elite: 'kingblob', gearTier: 0,
    spawns: [['blob', 9, 3, 4, 15, 31], ['rabbit', 8, 10, 4, 23, 31], ['acorn', 8, 18, 4, 31, 31], ['leafsw', 8, 26, 4, 39, 31], ['bee', 7, 31, 4, 42, 31]]
  },
  forest: {
    name: '속삭임 숲', theme: 'forest', w: 48, h: 40, lv: '12~29', bgm: 'field', seed: 2202, elite: 'wolfking', gearTier: 1,
    spawns: [['shroom', 8, 4, 4, 15, 35], ['wolf', 8, 9, 4, 25, 35], ['gobS', 8, 16, 4, 33, 35], ['gobP', 8, 23, 4, 40, 35], ['bat', 7, 27, 4, 44, 35], ['gobM', 6, 31, 3, 44, 20]]
  },
  mine: {
    name: '잿빛 폐광', theme: 'mine', w: 46, h: 38, lv: '31~48', bgm: 'dark', seed: 3303, elite: 'cgolem', gearTier: 2, dark: 1,
    spawns: [['cbat', 8, 2, 20, 20, 35], ['skelS', 8, 6, 14, 26, 33], ['skelP', 8, 12, 10, 32, 29], ['golem', 6, 18, 6, 38, 25], ['wisp', 7, 24, 2, 43, 21], ['skelR', 6, 27, 2, 43, 15]]
  },
  marsh: {
    name: '안개 습지', theme: 'marsh', w: 48, h: 40, lv: '51~67', bgm: 'dark', seed: 4404, elite: 'gtoad', gearTier: 3,
    spawns: [['lizP', 7, 4, 4, 15, 35], ['toad', 7, 9, 4, 23, 35], ['lizR', 7, 15, 4, 29, 35], ['moth', 7, 21, 4, 35, 35], ['lizS', 7, 27, 4, 41, 35], ['witch', 6, 33, 4, 44, 35]]
  },
  citadel: {
    name: '검은 성채', theme: 'citadel', w: 40, h: 36, lv: '69~86', bgm: 'dark', seed: 5505, elite: 'dkcap', gearTier: 3, dark: 1,
    spawns: [['dkS', 7, 3, 24, 36, 32], ['dkP', 7, 3, 19, 36, 29], ['dkR', 6, 3, 14, 36, 25], ['dkA', 6, 3, 10, 36, 21], ['dkH', 6, 3, 6, 36, 17], ['garg', 6, 3, 3, 36, 13]]
  },
  abyss: {
    name: '심연의 회랑', theme: 'abyss', w: 40, h: 36, lv: '90~108', bgm: 'dark', seed: 6606, elite: 'abcap', dark: 1,
    spawns: [['abS', 7, 3, 24, 36, 32], ['abP', 7, 3, 19, 36, 29], ['abR', 6, 3, 14, 36, 25], ['abA', 6, 3, 10, 36, 21], ['abH', 6, 3, 6, 36, 17], ['abG', 6, 3, 3, 36, 13]]
  },
  scn1: { name: '족장의 공터', theme: 'forest', w: 21, h: 19, scn: 1, bgm: 'boss', seed: 6101 },
  scn2: { name: '망령의 갱도', theme: 'mine', w: 21, h: 19, scn: 1, bgm: 'boss', seed: 6202, dark: 1 },
  scn3: { name: '군주의 늪', theme: 'marsh', w: 21, h: 19, scn: 1, bgm: 'boss', seed: 6303 },
  scn4: { name: '멈춘 시간의 옥좌', theme: 'citadel', w: 21, h: 19, scn: 1, bgm: 'boss', seed: 6404, dark: 1 },
};
const FIELD_ORDER = ['meadow', 'forest', 'mine', 'marsh', 'citadel', 'abyss'];
// 지역 사이 연결: [from, x, y] -> [to, 도착 x, y], need = 선행 시나리오
const ZONE_ENTRY = { town: [15, 13], meadow: [4, 18], forest: [4, 20], mine: [5, 33], marsh: [4, 20], citadel: [20, 31], abyss: [20, 31] };

const SCN = {
  s1: {
    name: '숲의 족장', map: 'scn1', rec: 28, boss: 'gobchief',
    intro: '고블린 족장이 폐광으로 가는 길목을 틀어막고 있다. 부하들을 뚫고 족장을 쓰러뜨려라.',
    packs: [[['gobS', 2], ['gobP', 1]], [['gobS', 1], ['gobP', 1], ['gobM', 1]]], guards: [['gobS', 1], ['gobP', 1]],
    reward: { gold: 3000, expK: 2, gear: 'c_str' }, open: '잿빛 폐광으로 가는 길이 열렸습니다.'
  },
  s2: {
    name: '망령 기사', map: 'scn2', rec: 48, boss: 'wraith',
    intro: '폐광 깊은 곳, 죽어서도 갱도를 지키는 기사가 있다. 언데드에게는 신관의 빛이 특효다.',
    packs: [[['skelS', 2], ['skelP', 2]], [['skelP', 1], ['wisp', 2], ['skelS', 1]]], guards: [['skelR', 2], ['golem', 1]],
    reward: { gold: 8000, expK: 2, gear: 'c_crit' }, open: '안개 습지로 가는 길이 열렸습니다.'
  },
  s3: {
    name: '늪의 군주', map: 'scn3', rec: 66, boss: 'marshlord',
    intro: '습지의 주인이 성채로 가는 둑길을 삼켜 버렸다. 붉게 물든 칸은 다음 적 턴에 터진다. 그 전에 벗어나라.',
    packs: [[['lizP', 2], ['lizS', 2]], [['lizR', 2], ['witch', 2]]], guards: [['toad', 2], ['lizS', 1]],
    reward: { gold: 16000, expK: 2, gear: 'c_tick' }, open: '검은 성채로 가는 길이 열렸습니다.'
  },
  s4: {
    name: '칠흑의 군주', map: 'scn4', rec: 86, boss: 'darklord',
    intro: '백 년의 밤을 붙든 자가 옥좌에서 기다린다. 틱의 맥박을 믿고, 새벽을 되찾아라.',
    packs: [[['dkS', 2], ['dkP', 2], ['dkA', 1]], [['dkR', 2], ['dkH', 2], ['dkA', 1]]], guards: [['dkS', 2], ['dkH', 1]],
    reward: { gold: 40000, expK: 2, gear: 'c_dawn' }, open: '긴 밤이 끝나고, 대륙에 새벽이 찾아옵니다.'
  },
};
const SCN_ORDER = ['s1', 's2', 's3', 's4'];

/* ---------- 퀘스트 ---------- */
const QUESTS = [
  { t: '촌장에게 인사', d: '해오름 마을 북쪽의 촌장 마루와 대화하기', type: 'talk', npc: 'chief', rw: { gold: 60, items: { hp1: 5 } } },
  { t: '초원 정리', d: '동쪽 문 너머 이슬 초원에서 몬스터 처치', type: 'kill', zone: 'meadow', n: 6, rw: { gold: 150, items: { hp1: 5 }, egg: 'ember' } },
  { t: '알 품기', d: '메뉴 ▸ 펫에서 알을 품고 전투로 부화시키기', type: 'pet', rw: { gold: 120, items: { mp1: 3 } } },
  { t: '첫 전직', d: '레벨 6이 되면 교관 한울에게서 전직', type: 'tier', n: 2, rw: { gold: 400, items: { hp1: 5, mp1: 3 } } },
  { t: '숲의 비명', d: '초원 동쪽 속삭임 숲에서 들려온 소리 따라가기', type: 'recruit', n: 3, rw: { gold: 200, items: { hp2: 3 } } },
  { t: '숲의 위협', d: '초원 동쪽 속삭임 숲에서 몬스터 처치', type: 'kill', zone: 'forest', n: 15, rw: { gold: 700, items: { hp2: 5, fruit: 1 } } },
  { t: '족장 토벌', d: '시나리오 「숲의 족장」 클리어 (마을 게시판)', type: 'scn', id: 's1', rw: { gold: 800, items: { hp2: 5 } } },
  { t: '폐광 조사', d: '숲 북동쪽 잿빛 폐광에서 몬스터 처치', type: 'kill', zone: 'mine', n: 20, rw: { gold: 1800, items: { hp2: 8, mp2: 3 } } },
  { t: '망령 기사', d: '시나리오 「망령 기사」 클리어', type: 'scn', id: 's2', rw: { gold: 2500, items: { hp3: 3 } } },
  { t: '습지 원정', d: '폐광 너머 안개 습지에서 몬스터 처치', type: 'kill', zone: 'marsh', n: 25, rw: { gold: 4000, items: { hp3: 5, mp2: 5 } } },
  { t: '늪의 군주', d: '시나리오 「늪의 군주」 클리어', type: 'scn', id: 's3', rw: { gold: 6000, items: { hp3: 5, fruit: 2 } } },
  { t: '성채 진입', d: '습지 동쪽 검은 성채에서 몬스터 처치', type: 'kill', zone: 'citadel', n: 30, rw: { gold: 9000, items: { hp3: 8, mp2: 8 } } },
  { t: '새벽을 되찾아라', d: '시나리오 「칠흑의 군주」 클리어', type: 'scn', id: 's4', rw: { gold: 20000 } },
  { t: '그랜드마스터', d: '레벨 86이 되면 교관 한울에게서 10단 전직', type: 'tier', n: 10, rw: { gold: 20000, items: { hp3: 10, mp2: 10 } } },
  { t: '심연의 회랑', d: '검은 성채 북동쪽 문 너머 심연의 회랑에서 몬스터 처치', type: 'kill', zone: 'abyss', n: 40, rw: { gold: 30000, items: { hp3: 10, fruit: 3 } } },
  { t: '챌린저기사단', d: '레벨 106이 되면 교관 한울에게서 12단 전직', type: 'tier', n: 12, rw: { gold: 100000 } },
];

/* ---------- 펫 ---------- */
const PETS = {
  ember: { names: ['불씨', '모닥이', '화염령'], egg: '붉은 알', desc: '아군 턴이 끝날 때 가까운 적에게 불꽃을 쏜다.', price: 1500, col: '#ff8a3c' },
  dew: { names: ['이슬방울', '물결이', '샘의 정령'], egg: '푸른 알', desc: '아군 턴마다 가장 지친 아군의 체력을 채워 준다.', price: 1500, col: '#5ab8f0' },
  pebble: { names: ['조약돌', '바위돌이', '거암 수호자'], egg: '잿빛 알', desc: '선두의 방어력을 높인다. 자라면 곁의 적을 기절시킨다.', price: 1500, col: '#9a94a8' },
};
const PET_ORDER = ['ember', 'dew', 'pebble'];
const PET_MAXLV = 15, EGG_NEED = 12;
function petStage(p) { return p.lv >= 12 ? 3 : (p.lv >= 6 ? 2 : 1); }
function petNeed(lv) { return 6 + lv * 5; }
function petName(p) { return PETS[p.kind].names[petStage(p) - 1]; }

/* ---------- NPC ---------- */
const NPCS = {
  chief: { name: '촌장 마루', role: '퀘스트' },
  shop: { name: '잡화상 도란', role: '물약·도구' },
  smith: { name: '대장장이 무쇠', role: '장비·강화' },
  trainer: { name: '교관 한울', role: '전직·영입' },
  pet: { name: '펫지기 솜이', role: '펫·알' },
  inn: { name: '여관 주인 다래', role: '휴식' },
  board: { name: '토벌 게시판', role: '시나리오' },
  way: { name: '이동 비석', role: '지역 이동' },
};
