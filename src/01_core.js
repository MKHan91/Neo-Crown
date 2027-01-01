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
function expNeed(lv) { return Math.round(monExp(lv) * (5.5 + lv * .7 + lv * lv * .0055)); }      // 레벨업까지 잡아야 하는 같은 레벨 몬스터: 1레벨 여섯 → 10레벨 열셋 → 30레벨 서른하나 → 60레벨 예순일곱 → 100레벨 백서른. 별자리판이 싸움을 줄여 주는 만큼 더했다(test/bot.js 와 NOWEB=1 로 견줌)

/* ---------- 직업 ---------- */
const CLASSES = {
  inf: {
    name: '보병', arm: 'S', wtype: 'sword', otype: 'shield', main: ['str', 'vit'], atype: 'heavy', range: 1, mv: 15, dtype: 'phys', bm: 1.12,
    base: { str: 8, dex: 4, int: 2, vit: 7 }, rec: ['str', 'str', 'vit'], hpB: 70, hpL: 13, mpB: 20, mpL: 2,
    tiers: ['훈련병', '검병', '중검병', '검기사', '수호기사', '성검사', '수호대장', '검성', '여명의 검제'],
    desc: '검과 방패를 든 균형 잡힌 근접 병종. 튼튼해서 처음 하기 좋다.', tip: '창병형에 강함 · 기병형에 약함'
  },
  pike: {
    name: '창병', arm: 'P', wtype: 'spear', otype: 'buckler', main: ['str', 'dex'], atype: 'heavy', range: 2, mv: 15, dtype: 'phys', bm: 1,
    base: { str: 8, dex: 5, int: 2, vit: 6 }, rec: ['str', 'str', 'dex'], hpB: 62, hpL: 12, mpB: 20, mpL: 2,
    tiers: ['창잡이', '장창병', '미늘창병', '창기사', '철벽기사', '용창사', '철벽대장', '창성', '여명의 창제'],
    desc: '긴 창으로 2칸 밖에서 찌르는 병종. 거리를 두고 싸운다.', tip: '기병형에 강함 · 검병형에 약함'
  },
  cav: {
    name: '기병', arm: 'R', wtype: 'lance', otype: 'kite', main: ['str', 'dex'], atype: 'heavy', range: 1, mv: 8, dtype: 'phys', bm: 1.05,
    base: { str: 7, dex: 6, int: 2, vit: 6 }, rec: ['str', 'dex', 'vit'], hpB: 66, hpL: 12, mpB: 20, mpL: 2,
    tiers: ['견습 기수', '경기병', '창기병', '중기병', '철기병', '용기병', '돌격대장', '기성', '여명의 기사왕'],
    desc: '말을 타고 전장을 누비는 병종. 이동에 드는 틱이 절반이다.', tip: '검병형에 강함 · 창병형에 약함'
  },
  arc: {
    name: '궁병', arm: 'A', wtype: 'bow', otype: 'quiver', main: ['dex', 'str'], atype: 'light', range: 4, mv: 15, dtype: 'phys', bm: 1, dexAtk: true,
    base: { str: 4, dex: 9, int: 3, vit: 4 }, rec: ['dex', 'dex', 'vit'], hpB: 50, hpL: 9, mpB: 24, mpL: 3,
    tiers: ['사냥꾼', '궁병', '장궁병', '저격수', '명사수', '바람궁수', '명궁', '궁성', '여명의 신궁'],
    desc: '4칸 밖에서 활을 쏘는 병종. 민첩이 높아 턴마다 받는 틱이 많다.', tip: '비행형에 특효 · 몸이 약함'
  },
  mage: {
    name: '마법사', arm: 'M', wtype: 'staff', otype: 'tome', main: ['int', 'dex'], atype: 'robe', range: 4, mv: 20, dtype: 'magic', bm: 1,
    base: { str: 2, dex: 4, int: 10, vit: 4 }, rec: ['int', 'int', 'vit'], hpB: 44, hpL: 8, mpB: 50, mpL: 6,
    tiers: ['견습 마법사', '마법사', '원소술사', '대마법사', '마도사', '대마도사', '현자', '대현자', '여명의 마도왕'],
    desc: '넓은 범위를 휩쓰는 마법 병종. 단단한 적도 마법에는 약하다.', tip: '마법 방어만 적용 · 몸이 약하고 걸음이 느림'
  },
  priest: {
    name: '신관', arm: 'H', wtype: 'mace', otype: 'scripture', main: ['int', 'vit'], atype: 'robe', range: 3, mv: 15, dtype: 'holy', bm: 0.9,
    base: { str: 3, dex: 4, int: 8, vit: 6 }, rec: ['int', 'vit', 'int'], hpB: 54, hpL: 10, mpB: 44, mpL: 5,
    tiers: ['수습 신관', '신관', '사제', '대사제', '주교', '대주교', '성자', '대성자', '여명의 사도'],
    desc: '아군을 치유하고 축복하는 병종. 언데드를 정화한다.', tip: '언데드에 특효 · 치유와 강화'
  },
};
const CLASS_ORDER = ['inf', 'pike', 'cav', 'arc', 'mage', 'priest'];
const STAT_NAME = { str: '힘', dex: '민첩', int: '지력', vit: '체력' }, STAT_DO = { str: '물리 공격', dex: '치명타 · 틱 · 활 공격', int: '마법 공격 · MP', vit: 'HP · 방어' };
/* ---------- 성장 12단 ---------- */
const NT = 12;
const TIER_LV = [1, 6, 16, 26, 36, 46, 56, 66, 76, 86, 96, 106];
const TIER_COMMON = ['그랜드마스터', '레전드마스터', '챌린저기사단'];      // 10~12단은 모든 병종이 같은 이름
for (const k in CLASSES) CLASSES[k].tiers = CLASSES[k].tiers.concat(TIER_COMMON);
function tierForLv(lv) { let t = 1; while (t < NT && lv >= TIER_LV[t]) t++; return t; }
function tierName(c) { return CLASSES[c.cls].tiers[c.tier - 1]; }
const CREW = 4, ROSTER = 10, HIRE_LV = 10, HIRE_FEE = 1200;      // 함께 싸우는 수, 데리고 있을 수 있는 수, 직접 골라 영입하는 조건
const crew = () => G.s.cmd.filter(c => !c.bench);      // 출전하는 사람들. 나머지는 마을에서 기다린다(경험치도 받지 않는다)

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

function skillPower(c) { return 1 + Math.max(0, c.tier - 3) * 0.045; }      // 단이 주는 몫. 나머지는 스킬 레벨이 맡는다
function autoAlloc(c) {
  const rec = CLASSES[c.cls].rec;
  while (c.sp > 0) { c.st[rec[(c.ai || 0) % 3]]++; c.ai = ((c.ai || 0) + 1) % 3; c.sp--; }
}
function freshCmd(name, cls, lv) {      // 능력 포인트는 나눠 두지 않는다. 나누는 것은 사람 몫
  const c = { name, cls, lv: 1, exp: 0, sp: 0, tier: 1, ai: 0, auto: false, st: Object.assign({}, CLASSES[cls].base), hp: 1, mp: 1, eq: {}, web: [] };
  for (let i = 1; i < lv; i++) { c.lv++; c.sp += 3; }
  c.tier = tierForLv(c.lv); const t = lv > 1 ? gearTierFor(lv - 3) : 0;
  for (const sl of SLOTS) c.eq[sl] = sl === 'l' || sl === 'r' || (lv === 1 && /[hgb]/.test(sl)) ? null : { id: slotId(cls, sl, t), plus: 0 };
  const s = calcStats(c); c.hp = s.maxHp; c.mp = s.maxMp;
  return c;
}
function freshSave(name, cls) {
  return {
    v: 9, savedAt: Date.now(), play: 0, gold: 120, inv: { hp1: 5, mp1: 2 }, gear: [], cmd: [Object.assign(freshCmd(name, cls, 1), { who: 'hero' })], active: 0, story: {},
    pets: [], petActive: -1, egg: null, eggs: {}, q: { i: 0, n: 0 }, flags: {}, asks: {}, seen: { town: 1 }, kills: 0, map: 'town', x: 15, y: 13,
    opt: { sfx: true, bgm: true, shake: true, flash: true, fast: false, film: !(navigator.connection || {}).saveData }, tips: {}      // 데이터 절약 모드를 켠 기기는 이야기 영상 대신 그림만 받는다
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
  slimelord: {
    name: '대왕 말랑이', lv: 11, arm: 'N', boss: 1, bossHp: 7, atk: .8, spd: .42, int: 2.2, aggro: 6, skills: [
      { k: 'summon', mon: 'blob', n: 3, hpBelow: .7, once: 'a', wind: 1, name: '말랑이 부르기' },
      { k: 'summon', mon: 'leafsw', n: 1, hpBelow: .35, once: 'b', wind: 1, name: '초원의 부름' },
      { k: 'around', r: 2, mult: 1.4, wind: 1.1, cd: 8, name: '짓뭉개기' },
      { k: 'charge', len: 4, mult: 1.4, wind: .9, cd: 7, name: '데굴데굴' }]
  },
  // 속삭임 숲
  shroom: { name: '독버섯', lv: 12, arm: 'N', hp: 1.1, spd: .5, int: 2.4, skills: [{ k: 'around', r: 1, mult: 1.3, type: 'magic', wind: 1.1, cd: 7, name: '포자 폭발', slow: 2 }] },
  wolf: { name: '숲늑대', lv: 15, arm: 'R', spd: .24, int: 1.9, aggro: 5, skills: [SK_CHARGE(3, 1.4, 8)] },
  gobS: { name: '고블린 검병', lv: 18, arm: 'S', spd: .32, int: 2.0, aggro: 4, fam: 'gob' },
  gobP: { name: '고블린 창병', lv: 21, arm: 'P', range: 2, spd: .34, int: 2.2, aggro: 4, fam: 'gob' },
  bat: { name: '숲박쥐', lv: 24, arm: 'N', fly: 1, hp: .75, spd: .22, int: 1.6, aggro: 5 },
  gobM: { name: '고블린 주술사', lv: 27, arm: 'M', range: 4, dtype: 'magic', proj: 'dark', hp: .8, spd: .36, int: 2.3, aggro: 5, fam: 'gob', skills: [{ k: 'blast', range: 5, mult: 1.4, type: 'magic', wind: 1.1, cd: 7, name: '불꽃 주술' }] },
  wolfking: { name: '은빛 늑대왕', lv: 29, arm: 'R', elite: 1, spd: .22, int: 1.8, aggro: 6, skills: [SK_CHARGE(4, 1.6, 6, '맹습'), { k: 'around', r: 1, mult: 1.4, wind: .9, cd: 8, name: '할퀴기' }] },
  rival: { name: '더사이더', lv: 24, arm: 'P', range: 2, elite: 1, duel: 1, hp: .8, spd: .3, int: 2.0, aggro: 7, skills: [SK_CHARGE(4, 1.5, 6, '기사의 돌진'), { k: 'around', r: 1, mult: 1.4, wind: .9, cd: 7, name: '창 휘두르기' }] },      // 제2장의 맞수. 혼자 덤비고, 레벨은 그때의 부대에 맞춘다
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
    name: '검은 갑옷의 왕', lv: 88, arm: 'S', boss: 1, bossHp: 24, atk: 1.25, spd: .3, int: 1.8, aggro: 8, skills: [
      { k: 'summon', mon: 'dkS', n: 2, hpBelow: .8, once: 'a', wind: 1, name: '근위 소집' },
      { k: 'summon', mon: 'dkR', n: 2, hpBelow: .55, once: 'b', wind: 1, name: '근위 소집' },
      { k: 'summon', mon: 'dkH', n: 2, hpBelow: .3, once: 'c', wind: 1, name: '근위 소집' },
      { k: 'ring', r0: 2, r1: 3, mult: 1.6, type: 'magic', wind: 1.2, cd: 9, name: '빼앗는 어둠', drain: 1 },
      { k: 'cross', r: 5, mult: 1.8, wind: 1.2, cd: 8, name: '검은 십자' },
      { k: 'line', len: 5, mult: 2.0, wind: .8, cd: 5, name: '대검 가르기' },
      { k: 'multi', n: 3, range: 9, mult: 1.5, type: 'magic', wind: 1.3, cd: 7, name: '마왕의 낙인' }]
  },
  // 심연의 회랑 (전직 11·12단 구간)
  abS: { name: '심연 검병', lv: 90, arm: 'S', hp: 1.1, spd: .3, int: 1.9, aggro: 4, fam: 'ab', look: 'dkS', tint: '#8a6cff' },
  abP: { name: '심연 창병', lv: 93, arm: 'P', range: 2, hp: 1.1, spd: .32, int: 2.1, aggro: 4, fam: 'ab', look: 'dkP', tint: '#8a6cff' },
  abR: { name: '심연 기병', lv: 96, arm: 'R', hp: 1.1, spd: .2, int: 1.8, aggro: 5, fam: 'ab', look: 'dkR', tint: '#8a6cff', skills: [SK_CHARGE(4, 1.5, 7, '돌격')] },
  abA: { name: '심연 궁병', lv: 99, arm: 'A', range: 5, proj: 'arrow', hp: .85, spd: .34, int: 2.0, aggro: 5, fam: 'ab', look: 'dkA', tint: '#8a6cff', skills: [{ k: 'blast', range: 6, mult: 1.4, wind: 1.0, cd: 7, name: '화살 세례' }] },
  abH: { name: '심연 사제', lv: 102, arm: 'M', range: 4, dtype: 'magic', proj: 'dark', hp: .9, spd: .36, int: 2.3, aggro: 5, fam: 'ab', look: 'dkH', tint: '#8a6cff', skills: [{ k: 'heal', pct: .25, wind: 1.0, cd: 7, name: '심연의 치유' }] },
  abG: { name: '심연 가고일', lv: 105, arm: 'N', fly: 1, hp: 1.2, def: 1.2, spd: .24, int: 1.9, aggro: 5, look: 'garg', tint: '#8a6cff', skills: [SK_CHARGE(4, 1.5, 7, '급강하')] },
  nox: {
    name: '마왕', lv: 109, arm: 'M', boss: 1, bossHp: 24, atk: 1.2, fly: 1, range: 3, dtype: 'magic', proj: 'dark', spd: .34, int: 1.9, aggro: 8, skills: [
      { k: 'summon', mon: 'abS', n: 2, hpBelow: .8, once: 'a', wind: 1, name: '마왕족의 행렬' },
      { k: 'summon', mon: 'abH', n: 2, hpBelow: .5, once: 'b', wind: 1, name: '마왕족의 행렬' },
      { k: 'summon', mon: 'abG', n: 2, hpBelow: .25, once: 'c', wind: 1, name: '마왕족의 행렬' },
      { k: 'multi', n: 4, range: 9, mult: 1.5, type: 'magic', wind: 1.3, cd: 6, name: '절망의 비' },
      { k: 'ring', r0: 2, r1: 4, mult: 1.6, type: 'magic', wind: 1.2, cd: 9, name: '빛이 꺼지는 고리', drain: 1 },
      { k: 'cross', r: 5, mult: 1.8, type: 'magic', wind: 1.2, cd: 7, name: '절망의 십자' }]
  },
  abcap: { name: '심연 근위대장', lv: 108, arm: 'S', elite: 1, spd: .28, int: 1.8, aggro: 6, look: 'dkcap', tint: '#8a6cff', skills: [{ k: 'around', r: 1, mult: 1.6, wind: .9, cd: 6, name: '회전 참격' }, { k: 'cross', r: 4, mult: 1.7, type: 'magic', wind: 1.2, cd: 8, name: '심연의 십자' }] },
};
MON.rivalf = Object.assign({}, MON.rival);      // 더사이더가 여자일 때의 모습
function monStats(d, lv) {      // 턴제 기준: 같은 레벨이면 대여섯 번 때려야 쓰러지고, 한 대에 앞줄 체력의 1할쯤을 깎는다
  lv = lv || d.lv;
  const late = 1 + clamp((lv - 30) / 80, 0, 1) * .14;      // 뒤로 갈수록 주운 장비가 좋아지는 만큼 몬스터도 조금 더 세다
  let hp = (28 + lv * 31) * late * (d.hp || 1), atk = (15 + lv * 4.1) * late * (d.atk || 1);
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
  chorong: { name: '초롱숲 마을', theme: 'town', safe: 1, bgm: 'town', seed: 708 }, morugol: { name: '모루골', theme: 'town', safe: 1, bgm: 'town', seed: 709 }, naru: { name: '물안개 나루', theme: 'town', safe: 1, bgm: 'stars', seed: 710 }, haemaru: { name: '왕도 해마루', theme: 'town', safe: 1, bgm: 'royal', seed: 711 },      // 그림으로 된 마을들(03b). 크기는 그림 자리표에 있다
  meadow: {
    name: '이슬 초원', theme: 'meadow', w: 46, h: 36, lv: '1~11', bgm: 'field', seed: 1101, elite: 'kingblob', gearTier: 0,
    spawns: [['blob', 9, 3, 4, 15, 31], ['rabbit', 8, 10, 4, 23, 31], ['acorn', 8, 18, 4, 31, 31], ['leafsw', 8, 26, 4, 39, 31], ['bee', 7, 31, 4, 42, 31]]
  },
  forest: {
    name: '속삭임 숲', theme: 'forest', w: 48, h: 40, lv: '12~29', bgm: 'field', seed: 2202, elite: 'wolfking', gearTier: 1,
    spawns: [['shroom', 8, 4, 4, 15, 35], ['wolf', 8, 9, 4, 25, 35], ['gobS', 8, 16, 4, 33, 35], ['gobP', 8, 23, 4, 40, 35], ['bat', 7, 27, 4, 44, 35], ['gobM', 6, 31, 3, 44, 20]]
  },
  mine: {
    name: '잿빛 폐광', theme: 'mine', w: 46, h: 38, lv: '31~48', bgm: 'mine', seed: 3303, elite: 'cgolem', gearTier: 2, dark: 1,
    spawns: [['cbat', 8, 2, 20, 20, 35], ['skelS', 8, 6, 14, 26, 33], ['skelP', 8, 12, 10, 32, 29], ['golem', 6, 18, 6, 38, 25], ['wisp', 7, 24, 2, 43, 21], ['skelR', 6, 27, 2, 43, 15]]
  },
  marsh: {
    name: '안개 습지', theme: 'marsh', w: 48, h: 40, lv: '51~67', bgm: 'swamp', seed: 4404, elite: 'gtoad', gearTier: 3,
    spawns: [['lizP', 7, 4, 4, 15, 35], ['toad', 7, 9, 4, 23, 35], ['lizR', 7, 15, 4, 29, 35], ['moth', 7, 21, 4, 35, 35], ['lizS', 7, 27, 4, 41, 35], ['witch', 6, 33, 4, 44, 35]]
  },
  citadel: {
    name: '검은 성채', theme: 'citadel', w: 40, h: 36, lv: '69~86', bgm: 'fort', seed: 5505, elite: 'dkcap', gearTier: 3, dark: 1,
    spawns: [['dkS', 7, 3, 24, 36, 32], ['dkP', 7, 3, 19, 36, 29], ['dkR', 6, 3, 14, 36, 25], ['dkA', 6, 3, 10, 36, 21], ['dkH', 6, 3, 6, 36, 17], ['garg', 6, 3, 3, 36, 13]]
  },
  abyss: {
    name: '심연의 회랑', theme: 'abyss', w: 40, h: 36, lv: '90~108', bgm: 'abyss', seed: 6606, elite: 'abcap', dark: 1,
    spawns: [['abS', 7, 3, 24, 36, 32], ['abP', 7, 3, 19, 36, 29], ['abR', 6, 3, 14, 36, 25], ['abA', 6, 3, 10, 36, 21], ['abH', 6, 3, 6, 36, 17], ['abG', 6, 3, 3, 36, 13]]
  },
  scn0: { name: '말랑이 둥지', theme: 'meadow', w: 21, h: 19, scn: 1, bgm: 'boss', seed: 6011 },
  scn1: { name: '족장의 공터', theme: 'forest', w: 21, h: 19, scn: 1, bgm: 'boss', seed: 6101 },
  scn2: { name: '망령의 갱도', theme: 'mine', w: 21, h: 19, scn: 1, bgm: 'boss', seed: 6202, dark: 1 },
  scn3: { name: '군주의 늪', theme: 'marsh', w: 21, h: 19, scn: 1, bgm: 'boss', seed: 6303 },
  scn4: { name: '검은 옥좌', theme: 'citadel', w: 21, h: 19, scn: 1, bgm: 'boss', seed: 6404, dark: 1 },
  scn5: { name: '돌문 안쪽', theme: 'abyss', w: 21, h: 19, scn: 1, bgm: 'boss', seed: 6505, dark: 1 },
};
const FIELD_ORDER = ['meadow', 'forest', 'mine', 'marsh', 'citadel', 'abyss'];
// 지역 사이 연결: [from, x, y] -> [to, 도착 x, y], need = 선행 시나리오
const ZONE_ENTRY = { town: [15, 13], meadow: [4, 18], forest: [4, 20], mine: [5, 33], marsh: [4, 20], citadel: [20, 31], abyss: [20, 31] };

/* packs 의 앞 무리에는 그 지역의 강적이 중간 보스로 섞여 있다. 마지막 guards 는 보스 곁을 지킨다 */
const SCN = {
  s0: {
    name: '초원의 폭군', ch: 1, map: 'scn0', rec: 10, boss: 'slimelord',
    intro: '숲으로 가는 길목에 말랑이들이 둥지를 틀었다. 집채만 한 대장이 길을 막고 굴러다닌다.',
    packs: [[['blob', 2], ['rabbit', 1]], [['kingblob', 1], ['acorn', 1]]], guards: [['leafsw', 1]],
    reward: { gold: 900, expK: 2, gear: 'c_vit_1' }, open: '속삭임 숲으로 가는 길이 열렸습니다.'
  },
  s1: {
    name: '숲의 족장', ch: 2, map: 'scn1', rec: 28, boss: 'gobchief',
    intro: '고블린 족장이 폐광으로 가는 길목을 틀어막고 있다. 부하들을 뚫고 족장을 쓰러뜨려라.',
    packs: [[['gobS', 2], ['gobP', 1]], [['wolfking', 1], ['gobM', 1]]], guards: [['gobS', 1], ['gobP', 1]],
    reward: { gold: 3000, expK: 2, gear: 'c_str' }, open: '잿빛 폐광으로 가는 길이 열렸습니다.'
  },
  s2: {
    name: '망령 기사', ch: 3, map: 'scn2', rec: 48, boss: 'wraith',
    intro: '폐광 깊은 곳, 죽어서도 갱도를 지키는 기사가 있다. 언데드에게는 신관의 빛이 특효다.',
    packs: [[['skelS', 2], ['skelP', 2]], [['cgolem', 1], ['wisp', 2]]], guards: [['skelR', 2], ['golem', 1]],
    reward: { gold: 8000, expK: 2, gear: 'c_crit' }, open: '안개 습지로 가는 길이 열렸습니다.'
  },
  s3: {
    name: '늪의 군주', ch: 4, map: 'scn3', rec: 66, boss: 'marshlord',
    intro: '습지의 주인이 성채로 가는 둑길을 삼켜 버렸다. 붉게 물든 칸은 다음 적 턴에 터진다. 그 전에 벗어나라.',
    packs: [[['lizP', 2], ['lizS', 2]], [['gtoad', 1], ['witch', 2]]], guards: [['toad', 2], ['lizS', 1]],
    reward: { gold: 16000, expK: 2, gear: 'c_tick' }, open: '검은 성채로 가는 길이 열렸습니다.'
  },
  s4: {
    name: '검은 갑옷의 왕', ch: 5, map: 'scn4', rec: 86, boss: 'darklord',
    intro: '성채의 가장 높은 방에, 검은 갑옷을 입은 사람이 등을 돌리고 서 있다. 그가 부리는 검은 병사들도 만만치 않다.',
    packs: [[['dkS', 2], ['dkP', 2], ['dkA', 1]], [['dkcap', 1], ['dkH', 1], ['dkA', 1]]], guards: [['dkS', 2], ['dkH', 1]],
    reward: { gold: 40000, expK: 2, gear: 'c_dawn' }, open: '검은 성벽이 하얗게 돌아왔습니다. 성채 북동쪽에, 심연으로 내려가는 길이 열렸습니다.'
  },
  s5: {
    name: '마왕', ch: 6, map: 'scn5', rec: 106, boss: 'nox',
    intro: '백 년 동안 닫혀 있던 돌문 안에, 마왕이 있다. 몇 번을 쓰러지더라도, 한 번 더 일어나면 된다.',
    packs: [[['abS', 2], ['abP', 2], ['abA', 1]], [['abcap', 1], ['abH', 1], ['abR', 1]]], guards: [['abG', 2]],
    reward: { gold: 90000, expK: 1, gear: 'c_str_11' }, open: '심연에 백 년 만의 아침이 왔습니다. 왕도 해마루로 돌아가 보세요.'
  },
};
const SCN_ORDER = ['s0', 's1', 's2', 's3', 's4', 's5'];
const scnMid = id => SCN[id].packs.flat().map(p => p[0]).find(m => MON[m].elite);      // 중간 보스

/* ---------- 퀘스트 ---------- */
const QUESTS = [
  { t: '촌장에게 인사', d: '해오름 마을 북쪽의 촌장 마루와 대화하기', type: 'talk', npc: 'chief', rw: { gold: 60, items: { hp1: 5 } } },
  { t: '초원 정리', d: '마을 아래쪽 길 너머 이슬 초원에서 몬스터 처치', type: 'kill', zone: 'meadow', n: 6, rw: { gold: 150, items: { hp1: 5 }, egg: 'ember' } },
  { t: '알 품기', d: '메뉴 ▸ 펫에서 알을 품고 전투로 부화시키기', type: 'pet', rw: { gold: 120, items: { mp1: 3 } } },
  { t: '첫 성장', d: '레벨 6이 되면 모습이 바뀌며 2단으로 성장합니다', type: 'tier', n: 2, rw: { gold: 400, items: { hp1: 5, mp1: 3 } } },
  { t: '초원의 폭군', d: '시나리오 「초원의 폭군」 클리어 (초원 동쪽 끝 또는 마을 게시판)', type: 'scn', id: 's0', rw: { gold: 300, items: { hp1: 5, mp1: 3 } } },
  { t: '숲의 비명', d: '초원 동쪽 속삭임 숲에서 들려온 소리 따라가기', type: 'recruit', n: 3, rw: { gold: 200, items: { hp2: 3 } } },
  { t: '숲의 위협', d: '초원 동쪽 속삭임 숲에서 몬스터 처치', type: 'kill', zone: 'forest', n: 15, rw: { gold: 700, items: { hp2: 5, fruit: 1 } } },
  { t: '족장 토벌', d: '시나리오 「숲의 족장」 클리어 (마을 게시판)', type: 'scn', id: 's1', rw: { gold: 800, items: { hp2: 5 } } },
  { t: '폐광 조사', d: '숲 북동쪽 잿빛 폐광에서 몬스터 처치', type: 'kill', zone: 'mine', n: 20, rw: { gold: 1800, items: { hp2: 8, mp2: 3 } } },
  { t: '망령 기사', d: '시나리오 「망령 기사」 클리어', type: 'scn', id: 's2', rw: { gold: 2500, items: { hp3: 3 } } },
  { t: '습지 원정', d: '폐광 너머 안개 습지에서 몬스터 처치', type: 'kill', zone: 'marsh', n: 25, rw: { gold: 4000, items: { hp3: 5, mp2: 5 } } },
  { t: '늪의 군주', d: '시나리오 「늪의 군주」 클리어', type: 'scn', id: 's3', rw: { gold: 6000, items: { hp3: 5, fruit: 2 } } },
  { t: '왕도의 부름', d: '안개 습지 북쪽, 왕도 해마루로 가서 국왕을 만나기', type: 'tale', id: 'crown', rw: { gold: 6000, items: { hp3: 5, mp2: 5 } } },
  { t: '성채 진입', d: '습지 동쪽 검은 성채에서 몬스터 처치', type: 'kill', zone: 'citadel', n: 30, rw: { gold: 9000, items: { hp3: 8, mp2: 8 } } },
  { t: '검은 갑옷의 왕', d: '시나리오 「검은 갑옷의 왕」 클리어 (검은 성채 북쪽 끝)', type: 'scn', id: 's4', rw: { gold: 20000 } },
  { t: '그랜드마스터', d: '레벨 86에 10단으로 성장하기', type: 'tier', n: 10, rw: { gold: 20000, items: { hp3: 10, mp2: 10 } } },
  { t: '심연의 회랑', d: '검은 성채 북동쪽 문 너머 심연의 회랑에서 몬스터 처치', type: 'kill', zone: 'abyss', n: 40, rw: { gold: 30000, items: { hp3: 10, fruit: 3 } } },
  { t: '돌문 앞에서', d: '시나리오 「마왕」 클리어 (심연의 회랑 북쪽 끝)', type: 'scn', id: 's5', rw: { gold: 60000 } },
  { t: '새로운 군주', d: '왕도 해마루로 돌아가기', type: 'tale', id: 'evening', rw: { gold: 60000 } },
  { t: '챌린저기사단', d: '레벨 106에 12단으로 성장하기', type: 'tier', n: 12, rw: { gold: 100000 } },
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
const NPCS = {      // do: 하는 일(06_ui 의 uiNpc. 없으면 이름과 같다) · hi: 다가가면 건네는 말 · stock: 파는 물건 · bed: 여관의 말
  chief: { name: '촌장 마루', role: '퀘스트', hi: '오늘도 해가 곱구먼.' },
  shop: { name: '잡화상 도란', role: '물약·도구', hi: '없는 것 빼고 다 있어!' },
  smith: { name: '대장장이 무쇠', role: '장비·강화', hi: '쇠는 뜨거울 때 치는 거야!' },
  trainer: { name: '교관 한울', role: '전직·영입', hi: '백 번 휘두르면 한 번이 남는다.' },
  pet: { name: '펫지기 솜이', role: '펫·알', hi: '쉿, 방금 잠들었어요.' },
  inn: { name: '여관 주인 다래', role: '휴식', hi: '따끈한 국 있어요!', bed: '따뜻한 국과 잠자리가 있어요.' },
  board: { name: '토벌 게시판', role: '시나리오' },
  way: { name: '이동 비석', role: '지역 이동' },
  // 초롱숲 마을
  moss: { name: '숲지기 이끼', role: '마을 부탁', do: 'ask', hi: '나무도 인사를 한단다.', bye: '오늘은 숲이 조용하구나. 등불이 하나도 떨지 않아.' },
  glow: { name: '여관 주인 반디', role: '휴식', do: 'inn', hi: '오늘은 버섯 수프요!', bed: '나무 속 방이 제일 포근하지요. 버섯 수프도 한 그릇 드시고요.' },
  berry: { name: '약초꾼 머루', role: '물약', do: 'shop', hi: '이 잎은 쓰지만 잘 들어요.', stock: ['hp1', 'hp2', 'hp3', 'mp1', 'mp2'] },
  // 모루골
  miner: { name: '광부 반장 바우', role: '마을 부탁', do: 'ask', hi: '망치 소리가 들리면 모루골이지!', bye: '덕분에 다들 마음 놓고 곡괭이를 든다네!' },
  forgem: { name: '명장 담금', role: '장비·강화', do: 'smith', hi: '좋은 쇠는 기다릴 줄 알지.' },
  gem: { name: '보석상 은방울', role: '장신구', do: 'gem', hi: '이 빛, 보이니?' },
  coal: { name: '여관 주인 숯불', role: '휴식', do: 'inn', hi: '불 앞에선 다 배고프지!', bed: '화덕 옆자리는 밤새 따뜻합니다. 구운 고기도 두 점 얹어 드리죠!' },
  // 물안개 나루
  ferry: { name: '뱃사공 노을', role: '지역 이동', do: 'way', hi: '어디까지 가?', bed: '물길은 어디로든 이어져 있어. 가 본 곳이면 데려다줄게.' },
  fisher: { name: '어부 갈매', role: '마을 부탁', do: 'ask', hi: '쉿, 물었다…!', bye: '허허, 그물이 묵직하구먼. 물이 다시 맑아졌어.' },
  pedlar: { name: '보부상 방울', role: '물약·도구', do: 'shop', hi: '먼 데서 온 물건이에요!' },
  lake: { name: '여관 주인 물결', role: '휴식', do: 'inn', hi: '물소리 들으면 잠이 잘 와요.', bed: '물소리를 들으며 자면 꿈도 잔잔하답니다. 차를 한 잔 드릴게요.' },
  // 왕도 해마루
  page: { name: '시종장 서리', role: '마을 부탁', do: 'ask', hi: '왕도에 잘 오셨습니다.', bye: '폐하께서도 기뻐하십니다. 광장의 별이 오늘따라 밝군요.' },
  guard: { name: '근위대장 해솔', role: '전직·영입', do: 'trainer', hi: '좋은 눈을 하고 있군.' },
  bishop: { name: '대신관 하늬', role: '휴식', do: 'inn', hi: '무거운 건 내려놓고 가렴.', bed: '신전의 문은 누구에게나 열려 있단다. 눈을 붙이고 가렴.' },
  book: { name: '책방지기 글샘', role: '도구', do: 'shop', hi: '앗, 책이… 무너진다!', stock: ['scroll', 'fruit', 'mp2'] },
  flower: { name: '꽃집 다솜', role: '말동무', do: 'talk', hi: '꽃 한 송이 어때요?', say: ['이 꽃은 해가 뜨는 쪽으로만 고개를 돌려요. 그래서 이름이 해마루꽃이에요.', '성벽 안쪽에서 결혼식이 있으면 제가 꽃을 꾸며요. 아직은 상상만 하지만요!', '울적한 날에는 노란 꽃, 화해하고 싶은 날에는 하얀 꽃이에요. 외워 두면 꼭 쓸 데가 있어요.'] },
};
/* 마을 부탁: 마을마다 하나씩 차례로. 저장은 G.s.asks[마을] = { i: 몇째, n: 잡은 수, on: 맡았나 } */
const TOWN_ASK = {
  chorong: [{ t: '버섯 소동', say: '걸어 다니는 버섯들이 등불을 자꾸 떨어뜨리는구나. 조금만 쫓아 주겠니?', mon: 'shroom', n: 8, rw: { gold: 700, items: { hp2: 5 } } }, { t: '늑대 길목', say: '길목에 늑대가 늘어서 아이들이 냇가에 못 간단다. 길을 열어 다오.', mon: 'wolf', n: 10, rw: { gold: 1200, items: { mp1: 5, fruit: 1 } } }],
  morugol: [{ t: '갱도의 박쥐', say: '동굴 박쥐 때문에 촛불이 남아나질 않아. 갱도가 캄캄하다고!', mon: 'cbat', n: 10, rw: { gold: 2400, items: { hp2: 8 } } }, { t: '걸어 다니는 바위', say: '광석인 줄 알고 곡괭이를 댔더니 벌떡 일어나더라니까! 골렘을 좀 치워 주게.', mon: 'golem', n: 6, rw: { gold: 3200, items: { mp2: 4, fruit: 1 } } }],
  naru: [{ t: '두꺼비 합창', say: '두꺼비 떼가 밤새 울어 대서 물고기가 다 달아났어. 좀 조용히 시켜 주게.', mon: 'toad', n: 10, rw: { gold: 5000, items: { hp3: 4 } } }, { t: '안개 나방', say: '나방 가루가 날리면 배가 길을 잃는다네. 등대 불이 보이게 해 주게.', mon: 'moth', n: 10, rw: { gold: 6500, items: { mp2: 6, fruit: 1 } } }],
  haemaru: [{ t: '성문 앞의 갑옷', say: '검은 성채의 병사들이 왕도 길목까지 내려옵니다. 백성들이 안심하고 다니게 해 주십시오.', mon: 'dkS', n: 12, rw: { gold: 11000, items: { hp3: 8 } } }, { t: '활 소리', say: '궁수들이 전령의 길을 노린다고 합니다. 부디 전령을 지켜 주십시오.', mon: 'dkA', n: 10, rw: { gold: 14000, items: { mp2: 8, fruit: 2 } } }],
};
