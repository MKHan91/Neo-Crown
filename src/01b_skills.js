/* ================= 01b skills · 직업별 스킬 트리 =================
   가지 셋: a 라피스 계열(단이 오르면 저절로 1레벨) · b 네오다크세이버 계열(스킬 포인트로 배운다) · p 패시브(배우면 늘 켜져 있다)
   스킬마다 레벨이 있고(대개 6, 12단 4, 패시브 5) 레벨업마다 받는 스킬 포인트 1점으로 하나 올린다. 전투 코드는 표의 원본이 아니라 skForm 이 레벨을 반영해 만든 것을 쓴다.
   tgt: enemy 적 하나를 겨눔 · around 내 둘레 · self 나와 아군 · tile 빈칸
   line 일직선 칸 수 · area 대상 둘레 반지름 · shape dia 마름모 / x 둘레+대각선 · hs 타격마다 다른 배율 · waves 같은 칸을 여러 번 · alt 마스터하면 바꿀 수 있는 변환형
   el 속성(색) · ic 아이콘 · mv 몸짓(02f_art) · 눈에 보이는 효과는 04a_vfx 의 VX[id] */
const ST = {      // 상태. hard 는 보스가 버티고 강적은 절반을 버틴다, dot 는 턴마다 맞은 피해의 일부가 더 들어간다, good 은 아군이 거는 이로운 효과
  stun: { n: '기절', col: '#ffd23f', hard: 1 }, freeze: { n: '빙결', col: '#a8e4ff', hard: 1 }, confuse: { n: '혼란', col: '#ff9ad5', hard: 1 }, shock: { n: '감전', col: '#ffe066', hard: 1 },
  slow: { n: '둔화', col: '#7a8cff' }, blind: { n: '명중 저하', col: '#9a93b8' }, weak: { n: '공격 약화', col: '#c08a5a' }, sunder: { n: '방어 약화', col: '#d06a4a' }, msunder: { n: '마방 약화', col: '#b07aff' }, mweak: { n: '마법 약화', col: '#8a7ac0', matk: .7 },
  burn: { n: '화상', col: '#ff8a3c', dot: 1 }, bleed: { n: '출혈', col: '#ef5a5f', dot: 1 }, poison: { n: '중독', col: '#8fd65a', dot: 1 },
  guard: { n: '베리어', col: '#8fb8ff', good: 1 }, rage: { n: '버서커', col: '#ff6a4a', good: 1 }, focus: { n: '명경지수', col: '#bff0ff', good: 1 }, counter: { n: '카운터', col: '#ffb347', good: 1 }, clone: { n: '분신', col: '#cfe8ff', good: 1 },
  thunder: { n: '썬더 스피어', col: '#ffe066', good: 1 }, sure: { n: '필살', col: '#ff5a8a', good: 1 }, evade: { n: '회피', col: '#9ff0c8', good: 1 }, snipe: { n: '스나이퍼', col: '#d2a56e', good: 1 },
  mana: { n: '정령수호', col: '#7ad7ff', good: 1 }, chain: { n: '연속 마법', col: '#c9a2ff', good: 1 }, bless: { n: '홀리 세이버', col: '#fff2a8', good: 1 }, mguard: { n: '매직 프로텍션', col: '#ffe07a', good: 1 }, awake: { n: '어웨이크', col: '#ffd23f', good: 1 },
  // 아래는 숫자만으로 움직이는 것: atk·matk·def·mdef 곱하기, take 받는 피해, takeM 받는 마법 피해, eva 회피, crit·tick 더하기, thorn 때린 적에게 돌려주는 상태
  stone: { n: '돌 같은 피부', col: '#c9b08a', good: 1, def: 1.8 }, frenzy: { n: '광폭', col: '#ff5a3a', good: 1, atk: 1.3, take: 1.15 }, blood: { n: '피의 대가', col: '#e03a4a', good: 1, atk: 1.5 }, order: { n: '전투 명령', col: '#ffb84a', good: 1, atk: 1.12, matk: 1.12, tick: 10 }, resist: { n: '마력 저항', col: '#a88aff', good: 1, takeM: .6 },
  haste: { n: '가속', col: '#8ffff0', good: 1, tick: 25 }, lethal: { n: '결정타', col: '#ff7ad0', good: 1, crit: .4 }, hpower: { n: '성스러운 힘', col: '#ffe9a0', good: 1, atk: 1.15, matk: 1.15 }, harmor: { n: '성스러운 갑옷', col: '#d8f0ff', good: 1, takeM: .75, eva: .15 },
  icearm: { n: '얼음갑옷', col: '#a8e4ff', good: 1, def: 1.6, mdef: 1.3, thorn: 'slow' }, firearm: { n: '불의갑옷', col: '#ff9a4a', good: 1, take: .8, thorn: 'burn' }, surge: { n: '마력 폭주', col: '#ff8aff', good: 1, matk: 1.4 }, mnull: { n: '신성 방어', col: '#ffffff', good: 1, takeM: .1 }
};
const DOT = .18;      // 화상·출혈·중독이 턴마다 넣는 피해 = 맞은 피해의 18%
const SK_SLOT = 9, CHG_MAX = 4;
const EL = {      // 속성: [밝은 색, 짙은 색]
  steel: ['#e6f0ff', '#8fb0ff'], fire: ['#ffd27a', '#ff6a2a'], ice: ['#e6fbff', '#6fc8ff'], bolt: ['#fffbd0', '#ffd83a'], holy: ['#fffbe6', '#ffe07a'], dark: ['#e0b8ff', '#8a3cff'], poison: ['#dcff9a', '#5fbf3a'],
  wind: ['#e6fff6', '#6fe0c0'], earth: ['#ffe0a8', '#c9823a'], arc: ['#ffe0ff', '#c07aff'], blood: ['#ffb0a0', '#e03a3a'], heart: ['#ffd6ec', '#ff6ab0']
};
const SKILLS = {
  inf: [
    { id: 'smash', name: '파워 스매시', el: 'fire', ic: 'sword', cost: 55, mp: 5, range: 1, tgt: 'enemy', lunge: 1, heavy: 1, mult: 1.9, st: { burn: 2 }, p: .25, mv: 'slam', desc: '온 힘을 실어 내려친다. 하늘에서 불기둥이 함께 떨어진다.' },
    { id: 'guard', name: '베리어', el: 'steel', ic: 'shield', cost: 45, mp: 10, range: 0, tgt: 'self', buff: 'guard', n: 3, mv: 'guard', desc: '검기를 몸에 둘러 받는 피해가 45% 줄어든다.' },
    { id: 'kiai', name: '기합', el: 'steel', ic: 'burst', cost: 40, mp: 10, range: 2, tgt: 'around', shape: 'dia', mult: .55, st: { stun: 1 }, cd: 2, mv: 'slam', desc: '기를 터뜨려 둘레 12칸의 적을 옴짝달싹 못 하게 한다.' },
    { id: 'berserk', name: '버서커', el: 'blood', ic: 'skull', cost: 30, mp: 12, range: 0, tgt: 'self', buff: 'rage', n: 3, mv: 'raise', desc: '공격이 40% 오르지만 받는 피해도 25% 늘어난다.' },
    { id: 'laststand', name: '비장의 일격', el: 'fire', ic: 'blast', cost: 70, mp: 14, range: 5, tgt: 'enemy', line: 5, heavy: 1, mult: 1.6, desp: 1, st: { burn: 2 }, p: .5, mv: 'slam', desc: '일직선 5칸이 잇달아 폭발한다. 잃은 체력만큼 세져서, 쓰러지기 직전이면 두 배가 된다.' },
    { id: 'whirl', name: '휠윈드 어택', el: 'wind', ic: 'spin', cost: 70, mp: 14, range: 1, tgt: 'around', mult: 1.6, mv: 'spin', desc: '검을 크게 돌려 둘레 8칸을 벤다.' },
    { id: 'sonic', name: '소닉 블레이드', el: 'steel', ic: 'wave', cost: 60, mp: 16, range: 4, tgt: 'enemy', line: 4, mult: 1.7, st: { bleed: 3 }, p: .4, mv: 'dash', desc: '초승달 검기를 날려 일직선 4칸을 가른다.' },
    { id: 'ram', name: '돌격', el: 'wind', ic: 'dash', cost: 65, mp: 16, range: 5, tgt: 'enemy', rush: 1, heavy: 1, mult: 2.1, st: { stun: 1 }, mv: 'dash', desc: '5칸 안의 적에게 파고들어 들이받는다.' },
    { id: 'soulcrash', name: '소울 크래쉬', el: 'fire', ic: 'swords', cost: 85, mp: 30, range: 2, tgt: 'around', heavy: 1, mult: 2.2, st: { burn: 3 }, cd: 3, mv: 'slam', desc: '하늘에서 불타는 검이 쏟아져 둘레 5×5칸의 땅을 가른다.' },
    { id: 'dawnblade', name: '소닉 붐', el: 'wind', ic: 'boom', tier: 11, cost: 85, mp: 38, range: 6, tgt: 'enemy', line: 6, heavy: 1, mult: 3.1, st: { stun: 1 }, cd: 3, mv: 'dash', desc: '공기를 터뜨리는 일격이 일직선 6칸을 뚫는다.' },
    { id: 'thunderblade', name: '뇌격극섬', el: 'bolt', ic: 'bolt', tier: 12, cost: 90, mp: 46, range: 3, tgt: 'around', shape: 'dia', heavy: 1, mult: 2.9, st: { stun: 1 }, p: .5, cd: 3, mv: 'spin', desc: '번개를 두른 회전 참격이 둘레의 땅을 가른다.' },
    { br: 'b', id: 'i_blow', name: '강한 일격', el: 'steel', ic: 'sword', cost: 50, mp: 4, range: 1, tgt: 'enemy', lunge: 1, heavy: 1, mult: 1.55, st: { stun: 1 }, p: .3, mv: 'slam', desc: '힘을 모아 휘두른다. 가끔 상대가 기절한다.' },
    { br: 'b', id: 'i_twin', name: '연속 베기', el: 'steel', ic: 'slash2', cost: 50, mp: 6, range: 1, tgt: 'enemy', lunge: 1, mult: 1.35, hs: [1, .34], mv: 'flurry', desc: '한 번 베고 이어서 한 번 더 벤다. 두 번째는 3분의 1만큼 들어간다.' },
    { br: 'b', id: 'i_stone', name: '돌 같은 피부', el: 'earth', ic: 'rock', cost: 35, mp: 10, range: 0, tgt: 'self', buff: 'stone', n: 3, mv: 'guard', desc: '살갗이 바위처럼 굳어 방어가 80% 오른다.' },
    { br: 'b', id: 'i_frenzy', name: '광폭', el: 'blood', ic: 'skull', cost: 30, mp: 14, range: 0, tgt: 'self', buff: 'frenzy', n: 3, heal: .15, mv: 'raise', desc: '공격이 30% 오르고 체력이 15% 차지만, 받는 피해가 15% 늘어난다.' },
    { br: 'b', id: 'i_blood', name: '피의 대가', el: 'blood', ic: 'drop', cost: 25, mp: 0, range: 0, tgt: 'self', buff: 'blood', n: 2, pay: .2, mv: 'raise', desc: '내 체력 20%를 바쳐 공격을 50% 올린다.' },
    { br: 'b', id: 'i_order', name: '전투 명령', el: 'holy', ic: 'flag', cost: 45, mp: 18, range: 5, tgt: 'self', buff: 'order', n: 3, mv: 'raise', desc: '5칸 안 아군의 공격과 마법 공격이 12% 오르고 턴마다 틱을 10 더 받는다.' },
    { br: 'b', id: 'i_stun', name: '스턴', el: 'bolt', ic: 'star', cost: 50, mp: 16, range: 1, tgt: 'enemy', lunge: 1, mult: 1.1, st: { stun: 1 }, cd: 2, mv: 'slam', desc: '급소를 쳐서 반드시 기절시킨다. (보스는 틱만 잃는다)' },
    { br: 'b', id: 'i_bash', name: '배쉬', el: 'earth', ic: 'dash', cost: 60, mp: 16, range: 1, tgt: 'enemy', lunge: 1, heavy: 1, mult: 2.1, push: 3, mv: 'slam', desc: '방패째 밀어붙여 3칸까지 날려 보낸다.' },
    { br: 'b', id: 'i_resist', name: '마력 저항', el: 'dark', ic: 'shield', cost: 35, mp: 16, range: 0, tgt: 'self', buff: 'resist', n: 3, mv: 'guard', desc: '받는 마법 피해가 40% 줄어든다.' },
    { br: 'b', id: 'i_storm', name: '폭풍베기', el: 'wind', ic: 'spin', cost: 85, mp: 32, range: 2, tgt: 'around', heavy: 1, mult: 1.25, waves: 2, cd: 2, mv: 'spin', desc: '폭풍 같은 칼바람이 둘레 5×5칸을 두 번 휩쓴다.' }],
  pike: [
    { id: 'twin', name: '이단 찌르기', el: 'ice', ic: 'spear', cost: 55, mp: 5, range: 2, tgt: 'enemy', line: 2, lunge: 1, mult: .9, hits: 2, st: { bleed: 2 }, p: .25, mv: 'flurry', desc: '일직선 2칸을 두 번 찌른다.', alt: { name: '삼단 찌르기', range: 3, line: 3, k: .7, desc: '3칸까지 닿는 대신 피해가 30% 줄어든다.' } },
    { id: 'feint', name: '페이크', el: 'dark', ic: 'mask', cost: 50, mp: 8, range: 3, tgt: 'enemy', line: 3, mult: .5, drain: 50, mv: 'dash', desc: '속임수로 일직선 3칸의 적을 흔들어 다음 턴의 틱을 50 없앤다. (보스는 30)' },
    { id: 'storm', name: '스피어 스톰', el: 'wind', ic: 'spin', cost: 65, mp: 10, range: 2, tgt: 'around', shape: 'dia', mult: 1.15, push: 1, mv: 'spin', desc: '창 회오리로 둘레 12칸을 휩쓸고 한 칸 밀어낸다.' },
    { id: 'clearmind', name: '명경지수', el: 'ice', ic: 'eye', cost: 35, mp: 10, range: 0, tgt: 'self', buff: 'focus', n: 3, cure: 1, mv: 'raise', desc: '마음을 비워 치명타가 25% 늘고, 걸려 있던 해로운 효과가 사라진다.' },
    { id: 'disarm', name: '웨폰 넉다운', el: 'steel', ic: 'broken', cost: 50, mp: 12, range: 2, tgt: 'enemy', lunge: 1, mult: 1, st: { weak: 2 }, mv: 'slam', desc: '무기를 쳐 내 물리 공격력을 절반으로 낮춘다. (보스는 25%)' },
    { id: 'counter', name: '카운터 모드', el: 'fire', ic: 'counter', cost: 40, mp: 14, range: 0, tgt: 'self', buff: 'counter', n: 3, mv: 'guard', desc: '2칸 안의 적에게 맞으면 곧바로 되받아친다.' },
    { id: 'armorbreak', name: '아머 넉다운', el: 'blood', ic: 'armor', cost: 50, mp: 14, range: 2, tgt: 'enemy', lunge: 1, mult: 1.2, st: { sunder: 3 }, mv: 'slam', desc: '갑옷을 부숴 받는 물리 피해를 30% 늘린다. (보스는 15%)' },
    { id: 'clone', name: '실체 분신', el: 'steel', ic: 'clone', cost: 45, mp: 24, range: 0, tgt: 'self', buff: 'clone', n: 3, cd: 4, mv: 'raise', desc: '분신들이 함께 싸운다. 모든 공격에 35% 추가타가 붙고, 받는 피해가 35% 줄어든다.' },
    { id: 'xspear', name: '베르세르크', el: 'blood', ic: 'xmark', cost: 85, mp: 30, range: 3, tgt: 'around', shape: 'x', heavy: 1, mult: 2.2, st: { bleed: 3 }, cd: 3, mv: 'spin', desc: '분신들이 둘레 8칸과 대각선 3칸으로 내달린다.' },
    { id: 'buster', name: '버스터 스피어', el: 'wind', ic: 'tornado', tier: 11, cost: 90, mp: 40, range: 3, tgt: 'around', shape: 'dia', heavy: 1, mult: 2.6, cd: 3, mv: 'spin', desc: '거대한 창 회오리가 둘레 24칸을 집어삼킨다.' },
    { id: 'flamespear', name: '폭열 스피어', el: 'fire', ic: 'flame', tier: 12, cost: 90, mp: 46, range: 5, tgt: 'enemy', area: 2, shape: 'dia', heavy: 1, mult: 3.1, st: { burn: 3 }, cd: 3, mv: 'dash', desc: '불타는 창을 던져 둘레를 태운다.' },
    { br: 'b', id: 'p_swift', name: '신속한 창술', el: 'steel', ic: 'spears', cost: 50, mp: 5, range: 2, tgt: 'enemy', lunge: 1, mult: 1, hs: [1, .5, .25, .12], mv: 'flurry', desc: '잇달아 네 번 찌른다. 찌를 때마다 피해가 절반으로 준다.' },
    { br: 'b', id: 'p_shock', name: '갑작스런 충격', el: 'bolt', ic: 'burst', cost: 55, mp: 8, range: 2, tgt: 'enemy', lunge: 1, heavy: 1, mult: 1.75, crit: .25, mv: 'dash', desc: '힘을 모아 약점을 찌른다. 치명타 확률이 25% 높다.' },
    { br: 'b', id: 'p_haste', name: '속도 향상', el: 'wind', ic: 'wing', cost: 30, mp: 12, range: 0, tgt: 'self', buff: 'haste', n: 3, mv: 'raise', desc: '몸이 가벼워져 턴마다 틱을 25 더 받는다.' },
    { br: 'b', id: 'p_lethal', name: '결정타', el: 'heart', ic: 'scope', cost: 35, mp: 12, range: 0, tgt: 'self', buff: 'lethal', n: 2, mv: 'raise', desc: '빈틈이 보인다. 치명타 확률이 40% 오른다.' },
    { br: 'b', id: 'p_whirl', name: '창의 회오리', el: 'wind', ic: 'spin', cost: 60, mp: 12, range: 1, tgt: 'around', mult: 1.55, mv: 'spin', desc: '창을 돌려 둘레 8칸을 후려친다.' },
    { br: 'b', id: 'p_boil', name: '끓어오르는 피', el: 'blood', ic: 'drop', cost: 35, mp: 30, range: 0, tgt: 'self', heal: .35, mv: 'raise', desc: '마력을 피로 바꿔 체력을 35% 되찾는다.' },
    { br: 'b', id: 'p_javelin', name: '포이즌 자벨린', el: 'poison', ic: 'snake', cost: 55, mp: 16, range: 4, tgt: 'enemy', mult: 1.35, st: { poison: 3 }, thr: 1, mv: 'dash', desc: '독을 바른 창을 던진다.' },
    { br: 'b', id: 'p_venom', name: '맹독 투창', el: 'poison', ic: 'snake', cost: 65, mp: 22, range: 5, tgt: 'enemy', heavy: 1, mult: 2.05, st: { poison: 4 }, thr: 1, mv: 'dash', desc: '더 짙은 독을 바른 창을 던진다.' },
    { br: 'b', id: 'p_pierce', name: '피어싱', el: 'ice', ic: 'spear', cost: 75, mp: 26, range: 5, tgt: 'enemy', line: 5, heavy: 1, mult: 2, pen: .5, mv: 'dash', desc: '창이 일직선 5칸을 꿰뚫는다. 방어를 절반 무시한다.' },
    { br: 'b', id: 'p_halberd', name: '그랜드 할버트', el: 'earth', ic: 'axe', cost: 90, mp: 38, range: 2, tgt: 'enemy', area: 1, heavy: 1, mult: 2.8, st: { stun: 1 }, p: .4, cd: 2, mv: 'slam', desc: '거대한 도끼창을 떨어뜨려 3×3칸을 부순다.' }],
  cav: [
    { id: 'gallop', name: '질풍노도', el: 'bolt', ic: 'horse', cost: 50, mp: 5, range: 3, tgt: 'enemy', line: 3, lunge: 1, mult: 1.35, st: { shock: 1 }, mv: 'dash', desc: '일직선 3칸을 꿰뚫는다. 감전된 적은 걷지 못한다.' },
    { id: 'lcharge', name: '랜스 차징', el: 'bolt', ic: 'lance', cost: 20, mp: 6, range: 0, tgt: 'self', chg: 1, mv: 'raise', desc: '창에 기를 모은다. 모을 때마다 이 전투 동안 물리 공격이 12% 오른다. (최대 4번)' },
    { id: 'thunderspear', name: '썬더 스피어', el: 'bolt', ic: 'boltspear', cost: 40, mp: 12, range: 0, tgt: 'self', buff: 'thunder', n: 3, mv: 'raise', desc: '창에 번개가 실려 피해가 20% 늘고, 30% 확률로 감전시킨다.' },
    { id: 'hundred', name: '백렬창법', el: 'steel', ic: 'spears', cost: 80, mp: 14, range: 2, tgt: 'enemy', lunge: 1, mult: .56, hits: 5, mv: 'flurry', desc: '2칸 안의 적 하나를 쉴 새 없이 찌른다.' },
    { id: 'sure', name: '필살의 확신', el: 'heart', ic: 'scope', cost: 25, mp: 10, range: 0, tgt: 'self', buff: 'sure', n: 3, chg: 1, mv: 'raise', desc: '다음 한 번의 타격이 반드시 치명타가 되고, 창에 기도 한 번 모인다.' },
    { id: 'calm', name: '정신집중', el: 'wind', ic: 'eye', cost: 45, mp: 16, range: 0, tgt: 'self', buff: 'evade', n: 3, chg: 2, mv: 'guard', desc: '공격을 40% 확률로 피하고, 창에 기가 두 번 모인다.' },
    { id: 'tbreak', name: '썬더 브레이크', el: 'bolt', ic: 'bolt', cost: 75, mp: 20, range: 6, tgt: 'enemy', line: 6, mult: 1.9, st: { shock: 1 }, cd: 2, mv: 'dash', desc: '번개가 일직선 6칸을 꿰뚫는다.', alt: { name: '썬더 브레이크 · 방전', tgt: 'around', line: 0, range: 3, shape: 'dia', k: .7, mv: 'slam', desc: '둘레 24칸으로 번개를 터뜨리는 대신 피해가 30% 줄어든다.' } },
    { id: 'strike', name: '스트라이크', el: 'fire', ic: 'dash', cost: 70, mp: 20, range: 6, tgt: 'enemy', rush: 1, heavy: 1, mult: 2.5, st: { stun: 1 }, p: .9, mv: 'dash', desc: '6칸 밖에서 내달려 들이받는다.' },
    { id: 'skycharge', name: '레전드 스피어', el: 'holy', ic: 'horse', cost: 85, mp: 30, range: 6, tgt: 'enemy', line: 6, heavy: 1, mult: 2.5, st: { shock: 1 }, cd: 3, mv: 'dash', desc: '일직선 6칸을 뚫고 달리며 길 옆의 적까지 친다.' },
    { id: 'lancerain', name: '랜스 스트라이크', el: 'bolt', ic: 'spears', tier: 11, cost: 85, mp: 40, range: 2, tgt: 'around', heavy: 1, mult: 2.6, st: { shock: 1 }, cd: 3, mv: 'slam', desc: '둘레 5×5칸에 금빛 창이 쏟아진다.' },
    { id: 'pegasus', name: '페가수스 차징', el: 'holy', ic: 'wing', tier: 12, cost: 90, mp: 46, range: 3, tgt: 'around', shape: 'dia', heavy: 1, mult: 2.9, st: { msunder: 3 }, cd: 3, mv: 'slam', desc: '빛의 날개를 펴고 둘레에 번개를 쏟아 낸다. 받는 마법 피해도 30% 늘린다. (보스는 15%)' },
    { br: 'b', id: 'c_break', name: '번개같은 돌파', el: 'bolt', ic: 'dash', cost: 50, mp: 6, range: 3, tgt: 'enemy', line: 3, through: 1, mult: 1.3, mv: 'dash', desc: '적을 뚫고 지나가 뒤쪽에 선다.' },
    { br: 'b', id: 'c_spark', name: '번개불', el: 'bolt', ic: 'bolt', cost: 45, mp: 7, range: 4, tgt: 'enemy', mult: 1.35, mv: 'raise', desc: '4칸 안의 적 하나에게 벼락을 떨어뜨린다.' },
    { br: 'b', id: 'c_storm', name: '번개 폭풍', el: 'bolt', ic: 'cloud', cost: 65, mp: 14, range: 4, tgt: 'enemy', area: 1, mult: 1.35, mv: 'raise', desc: '3×3칸에 벼락이 몰아친다.' },
    { br: 'b', id: 'c_cloud', name: '번개 구름', el: 'dark', ic: 'cloud', cost: 75, mp: 18, range: 4, tgt: 'enemy', area: 2, shape: 'dia', mult: .55, waves: 3, mv: 'raise', desc: '먹구름을 불러 13칸에 세 번 벼락을 내린다.' },
    { br: 'b', id: 'c_twin', name: '연속 찌르기', el: 'steel', ic: 'spears', cost: 55, mp: 12, range: 2, tgt: 'enemy', lunge: 1, mult: 1.05, hits: 2, mv: 'flurry', desc: '창으로 두 번 찌른다.' },
    { br: 'b', id: 'c_chain', name: '체인 라이트닝', el: 'bolt', ic: 'chain', cost: 70, mp: 20, range: 5, tgt: 'enemy', mult: 2, edge: .6, jump: 4, mv: 'raise', desc: '번개가 가까운 적 넷까지 옮겨 붙는다. 옮을 때마다 60%로 약해진다.' },
    { br: 'b', id: 'c_field', name: '공전력장', el: 'bolt', ic: 'ring', cost: 75, mp: 22, range: 2, tgt: 'around', mult: 1.6, st: { shock: 1 }, cd: 2, mv: 'slam', desc: '전기장을 펼쳐 둘레 5×5칸을 감전시킨다.' },
    { br: 'b', id: 'c_gust', name: '번개 돌풍', el: 'wind', ic: 'tornado', cost: 75, mp: 24, range: 5, tgt: 'enemy', line: 5, mult: 2.05, push: 1, mv: 'dash', desc: '번개를 품은 돌풍이 일직선 5칸을 밀어낸다.' },
    { br: 'b', id: 'c_blink', name: '순간이동', el: 'arc', ic: 'portal', cost: 25, mp: 20, range: 6, tgt: 'tile', cd: 2, mv: 'guard', desc: '6칸 안의 빈칸으로 순간이동한다.' },
    { br: 'b', id: 'c_spear', name: '번개창', el: 'bolt', ic: 'boltspear', cost: 80, mp: 34, range: 6, tgt: 'enemy', heavy: 1, mult: 3.1, pen: .3, thr: 1, cd: 2, mv: 'dash', desc: '번개로 빚은 창을 던진다. 방어를 30% 무시한다.' }],
  arc: [
    { id: 'double', name: '연속발사', el: 'wind', ic: 'arrows', cost: 50, mp: 5, range: 4, tgt: 'enemy', mult: .7, hits: 3, shot: 'arrow', mv: 'double', desc: '화살 세 발을 연달아 쏜다.', alt: { name: '멀티플 샷', shot: 0, hits: 1, area: 1, k: 1.5, desc: '3×3칸을 한꺼번에 쏘는 대신 한 명에게는 절반만 들어간다.' } },
    { id: 'sniper', name: '스나이퍼 모드', el: 'earth', ic: 'scope', cost: 35, mp: 10, range: 0, tgt: 'self', buff: 'snipe', n: 3, mv: 'raise', desc: '활의 사거리가 2칸, 치명타가 20% 늘지만 걸음이 무거워진다.' },
    { id: 'web', name: '천라지망', el: 'poison', ic: 'net', cost: 55, mp: 10, range: 5, tgt: 'enemy', area: 2, shape: 'dia', mult: .5, st: { slow: 2, blind: 2 }, mv: 'sky', desc: '화살 그물로 13칸을 덮는다. 걸린 적은 느려지고 공격이 30% 빗나간다.', alt: { name: '천라지망 · 봉마', st: { slow: 2, mweak: 2 }, desc: '명중 대신 마법 공격을 30% 낮춘다.' } },
    { id: 'piercing', name: '피어싱 애로우', el: 'holy', ic: 'arrow', cost: 60, mp: 12, range: 6, tgt: 'enemy', line: 6, mult: 1.5, vsUndead: 1.6, mv: 'snipe', desc: '일직선 6칸을 꿰뚫는 화살. 언데드에게는 피해가 60% 더 들어간다.' },
    { id: 'backstep', name: '백스텝', el: 'wind', ic: 'boot', cost: 40, mp: 10, range: 4, tgt: 'enemy', mult: 1.4, shot: 'arrow', back: 3, mv: 'back', desc: '쏘면서 뒤로 3칸까지 물러난다.' },
    { id: 'heartbreak', name: '하트 브레이크', el: 'heart', ic: 'heart', cost: 55, mp: 16, range: 5, tgt: 'enemy', mult: .8, st: { confuse: 1 }, shot: 'arrow', cd: 2, mv: 'snipe', desc: '마음을 흔들어 제 편을 공격하게 만든다.', alt: { name: '하트 브레이크 · 유혹', shot: 0, area: 2, shape: 'dia', k: .3, desc: '13칸을 한꺼번에 흔드는 대신 피해가 70% 줄어든다.' } },
    { id: 'soulbreak', name: '소울 브레이크', el: 'dark', ic: 'soul', cost: 65, mp: 18, range: 5, tgt: 'enemy', heavy: 1, mult: 2.1, combo: 'confuse', cut: 1, shot: 'arrow', mv: 'snipe', desc: '기력까지 꿰뚫어 준비하던 스킬을 끊는다(보스 제외). 혼란에 빠진 적에게는 피해가 1.5배.' },
    { id: 'rain', name: '레이닝 애로우', el: 'wind', ic: 'rain', cost: 80, mp: 24, range: 5, tgt: 'enemy', area: 2, mult: 1.5, mv: 'sky', desc: '5×5칸에 화살을 퍼붓는다.' },
    { id: 'snake', name: '스네이크 애로우', el: 'poison', ic: 'snake', cost: 75, mp: 26, range: 6, tgt: 'enemy', heavy: 1, mult: 2.9, st: { poison: 3 }, cd: 2, mv: 'snipe', desc: '뱀처럼 휘어 드는 독화살.', alt: { name: '스네이크 애로우 · 산개', area: 1, k: .5, desc: '3×3칸으로 갈라지는 대신 피해가 절반이 된다.' } },
    { id: 'frostarrow', name: '프리즈 애로우', el: 'ice', ic: 'snow', tier: 11, cost: 85, mp: 40, range: 6, tgt: 'enemy', area: 2, heavy: 1, mult: 2, st: { freeze: 1 }, cd: 3, mv: 'sky', desc: '얼음 화살이 5×5칸을 얼린다.' },
    { id: 'blastarrow', name: '폭열 애로우', el: 'fire', ic: 'blast', tier: 12, cost: 90, mp: 46, range: 6, tgt: 'enemy', area: 1, heavy: 1, mult: 2.7, st: { slow: 2 }, cd: 3, mv: 'sky', desc: '터지는 화살이 목표와 그 둘레를 뒤엎는다.' },
    { br: 'b', id: 'a_rapid', name: '연발', el: 'steel', ic: 'arrows', cost: 45, mp: 5, range: 4, tgt: 'enemy', mult: 1, hs: [1, .5, .33, .25], shot: 'arrow', mv: 'double', desc: '한 명에게 네 발. 뒤로 갈수록 피해가 줄어든다.' },
    { br: 'b', id: 'a_fire', name: '불화살', el: 'fire', ic: 'flame', cost: 50, mp: 8, range: 5, tgt: 'enemy', mult: 1.45, st: { burn: 3 }, shot: 'fire', mv: 'snipe', desc: '불붙은 화살을 쏜다.' },
    { br: 'b', id: 'a_ice', name: '얼음화살', el: 'ice', ic: 'snow', cost: 50, mp: 10, range: 5, tgt: 'enemy', mult: 1.4, st: { slow: 2 }, shot: 'ice', mv: 'snipe', desc: '맞은 적의 걸음이 얼어붙는다.' },
    { br: 'b', id: 'a_scatter', name: '산탄화살', el: 'earth', ic: 'arrows', cost: 60, mp: 12, range: 4, tgt: 'enemy', line: 4, mult: .8, waves: 2, mv: 'double', desc: '일직선 4칸의 적을 차례로 두 번 쏜다.' },
    { br: 'b', id: 'a_magic', name: '마법화살', el: 'arc', ic: 'orb', cost: 55, mp: 14, range: 6, tgt: 'enemy', mult: 1.75, asM: 1, shot: 'bolt', mv: 'snipe', desc: '마력으로 빚은 화살. 물리 방어 대신 마법 방어로 막아야 한다.' },
    { br: 'b', id: 'a_through', name: '관통하는 화살', el: 'steel', ic: 'arrow', cost: 70, mp: 18, range: 7, tgt: 'enemy', line: 7, mult: 1.75, pen: .3, mv: 'snipe', desc: '일직선 7칸을 모두 꿰뚫는다. 방어를 30% 무시한다.' },
    { br: 'b', id: 'a_multi', name: '멀티풀샷', el: 'wind', ic: 'rain', cost: 75, mp: 20, range: 5, tgt: 'enemy', area: 3, mult: 1.35, pickN: 5, mv: 'double', desc: '겨눈 적과 가까운 적까지 다섯에게 한 발씩 쏜다.' },
    { br: 'b', id: 'a_immol', name: '이몰레이션 애로우', el: 'fire', ic: 'blast', cost: 75, mp: 24, range: 6, tgt: 'enemy', area: 1, mult: 1.8, st: { burn: 3 }, mv: 'snipe', desc: '3×3칸이 불길에 휩싸인다.' },
    { br: 'b', id: 'a_prism', name: '프리즘 애로우', el: 'ice', ic: 'gem', cost: 80, mp: 28, range: 6, tgt: 'enemy', area: 1, mult: 1.7, st: { freeze: 1 }, cd: 2, mv: 'snipe', desc: '얼음 수정이 터지며 3×3칸을 얼린다.' },
    { br: 'b', id: 'a_storm', name: '폭풍 화살비', el: 'bolt', ic: 'rain', cost: 90, mp: 36, range: 6, tgt: 'enemy', area: 2, heavy: 1, mult: .8, waves: 3, cd: 2, mv: 'sky', desc: '5×5칸에 화살이 세 차례 쏟아진다.' }],
  mage: [
    { id: 'missile', name: '매직 미사일', el: 'wind', ic: 'orb', cost: 45, mp: 5, range: 4, tgt: 'enemy', mult: 1.55, shot: 'bolt', mv: 'cast', desc: '곧게 날아가는 마력탄.' },
    { id: 'fire', name: '파이어 볼', el: 'fire', ic: 'flame', cost: 55, mp: 9, range: 4, tgt: 'enemy', area: 1, mult: 1.6, edge: .56, st: { burn: 2 }, mv: 'cast', desc: '3×3칸에 터지는 불덩이. 가장자리는 피해가 절반쯤이다.' },
    { id: 'spirit', name: '정령수호', el: 'arc', ic: 'spirit', cost: 45, mp: 16, range: 0, tgt: 'self', buff: 'mana', n: 3, mv: 'guard', desc: '땅·물·불·바람의 정령이 몸을 돈다. 받는 물리 피해가 절반이 되고, 남은 피해의 30%는 마력이 대신 받는다.' },
    { id: 'frost', name: '아이스 스톰', el: 'ice', ic: 'snow', cost: 70, mp: 16, range: 4, tgt: 'enemy', area: 2, shape: 'dia', mult: 1, st: { freeze: 1 }, cd: 2, mv: 'cast', desc: '눈보라가 13칸을 얼린다.' },
    { id: 'gravity', name: '리버스 그라비티', el: 'dark', ic: 'swirl', cost: 75, mp: 22, range: 2, tgt: 'around', mult: 1.4, st: { confuse: 1 }, cd: 2, mv: 'raise', desc: '둘레 5×5칸의 위아래를 뒤집어 제 편을 못 알아보게 한다.' },
    { id: 'meteor', name: '메테오', el: 'fire', ic: 'meteor', cost: 80, mp: 28, range: 5, tgt: 'enemy', area: 1, heavy: 1, mult: 2.4, cd: 2, mv: 'raise', desc: '불타는 별이 3×3칸에 떨어진다.' },
    { id: 'teleport', name: '텔레포트', el: 'arc', ic: 'portal', cost: 25, mp: 20, range: 7, tgt: 'tile', cd: 2, mv: 'guard', desc: '7칸 안의 빈칸으로 순간이동한다.' },
    { id: 'chain', name: '연속마법모드', el: 'arc', ic: 'rune', cost: 40, mp: 30, range: 0, tgt: 'self', buff: 'chain', n: 3, cd: 4, mv: 'raise', desc: '스킬에 드는 틱이 30% 줄지만 마력은 1.5배 든다.' },
    { id: 'icebreak', name: '아이스 브레이커', el: 'ice', ic: 'gem', cost: 85, mp: 40, range: 5, tgt: 'enemy', area: 2, heavy: 1, mult: 1.9, st: { freeze: 1, slow: 2 }, cd: 3, mv: 'raise', desc: '5×5칸을 얼렸다가 산산조각 낸다.', alt: { name: '아이스 스웜', area: 0, range: 7, k: 1.5, strip: 1, desc: '7칸 밖의 한 명에게 1.5배로 몰아친다. 상대의 이로운 효과를 벗긴다.' } },
    { id: 'hellfire', name: '헬파이어', el: 'fire', ic: 'hell', tier: 11, cost: 90, mp: 56, range: 5, tgt: 'enemy', area: 2, heavy: 1, mult: 2.5, st: { burn: 3 }, cd: 3, mv: 'raise', desc: '지옥불이 5×5칸을 집어삼킨다.' },
    { id: 'aurora', name: '극성뇌격', el: 'bolt', ic: 'bolt', tier: 12, cost: 90, mp: 64, range: 5, tgt: 'enemy', area: 2, shape: 'dia', heavy: 1, mult: 3, st: { stun: 1 }, p: .3, cd: 3, mv: 'raise', desc: '북쪽 하늘 끝에서 내려온 번개가 둘레를 꿰뚫는다.' },
    { br: 'b', id: 'm_fbolt', name: '화이어볼트', el: 'fire', ic: 'flame', cost: 45, mp: 5, range: 4, tgt: 'enemy', mult: 1.5, st: { burn: 2 }, p: .4, shot: 'fire', mv: 'cast', desc: '작은 불꽃을 쏜다.' },
    { br: 'b', id: 'm_ibolt', name: '아이스볼트', el: 'ice', ic: 'snow', cost: 45, mp: 7, range: 4, tgt: 'enemy', mult: 1.5, st: { slow: 2 }, p: .5, shot: 'ice', mv: 'cast', desc: '얼음 송곳을 쏜다.' },
    { br: 'b', id: 'm_iarmor', name: '얼음갑옷', el: 'ice', ic: 'shield', cost: 40, mp: 14, range: 0, tgt: 'self', buff: 'icearm', n: 3, mv: 'guard', desc: '방어가 60%, 마법 방어가 30% 오르고, 붙어서 때린 적은 느려진다.' },
    { br: 'b', id: 'm_farmor', name: '불의갑옷', el: 'fire', ic: 'shield', cost: 40, mp: 16, range: 0, tgt: 'self', buff: 'firearm', n: 3, mv: 'guard', desc: '받는 피해가 20% 줄고, 붙어서 때린 적은 불에 덴다.' },
    { br: 'b', id: 'm_istorm', name: '얼음폭풍', el: 'ice', ic: 'tornado', cost: 75, mp: 20, range: 5, tgt: 'enemy', area: 1, mult: .8, waves: 2, st: { slow: 2 }, mv: 'raise', desc: '얼음 회오리가 3×3칸을 두 번 할퀸다.' },
    { br: 'b', id: 'm_fstorm', name: '화염폭풍', el: 'fire', ic: 'tornado', cost: 80, mp: 26, range: 5, tgt: 'enemy', area: 1, mult: .95, waves: 2, st: { burn: 2 }, mv: 'raise', desc: '불 회오리가 3×3칸을 두 번 할퀸다.' },
    { br: 'b', id: 'm_chain', name: '연쇄 번개', el: 'bolt', ic: 'chain', cost: 75, mp: 26, range: 5, tgt: 'enemy', mult: 2, edge: .65, jump: 5, mv: 'cast', desc: '번개가 가까운 적 다섯까지 옮겨 붙는다. 옮을 때마다 65%로 약해진다.' },
    { br: 'b', id: 'm_surge', name: '마력 폭주', el: 'arc', ic: 'rune', cost: 40, mp: 30, range: 0, tgt: 'self', buff: 'surge', n: 2, cd: 4, mv: 'raise', desc: '마법 공격이 40% 오른다.' },
    { br: 'b', id: 'm_prison', name: '얼음 감옥', el: 'ice', ic: 'gem', cost: 70, mp: 30, range: 6, tgt: 'enemy', mult: 2.6, st: { freeze: 1 }, cd: 2, mv: 'cast', desc: '한 명을 얼음 기둥에 가둔다.' },
    { br: 'b', id: 'm_stars', name: '유성우', el: 'fire', ic: 'meteor', cost: 90, mp: 48, range: 6, tgt: 'enemy', area: 2, heavy: 1, mult: .85, waves: 3, cd: 3, mv: 'raise', desc: '작은 별들이 5×5칸에 세 차례 떨어진다.' }],
  priest: [
    { id: 'heal', name: '힐링', el: 'holy', ic: 'plus', cost: 50, mp: 8, range: 5, tgt: 'self', hp: 1, mv: 'raise', desc: '5칸 안에서 체력이 가장 낮은 아군을 회복시킨다.' },
    { id: 'bless', name: '홀리 세이버', el: 'holy', ic: 'holysword', cost: 60, mp: 14, range: 6, tgt: 'self', buff: 'bless', n: 3, mv: 'raise', desc: '6칸 안 아군의 무기에 빛이 깃든다. 공격과 방어가 20%, 언데드에게 주는 피해가 30% 오른다.' },
    { id: 'cure', name: '큐어', el: 'wind', ic: 'leaf', cost: 40, mp: 10, range: 5, tgt: 'self', hp: 1, mv: 'raise', desc: '5칸 안 모든 아군의 해로운 효과를 씻고 체력을 12% 회복시킨다. 기절한 아군은 바로 움직인다.' },
    { id: 'quake', name: '어스퀘이크', el: 'earth', ic: 'crack', cost: 65, mp: 14, range: 2, tgt: 'around', mult: 1.2, st: { stun: 1 }, p: .25, mv: 'slam', desc: '땅을 내리쳐 둘레 5×5칸을 흔든다.' },
    { id: 'smite', name: '악즉참', el: 'holy', ic: 'bolt', cost: 55, mp: 12, range: 4, tgt: 'enemy', heavy: 1, mult: 2, vsUndead: 1.4, mv: 'cast', desc: '신성한 벼락으로 악한 것을 벤다. 언데드에게 40% 더 아프다.' },
    { id: 'mguard', name: '매직 프로텍션', el: 'holy', ic: 'gem', cost: 55, mp: 18, range: 6, tgt: 'self', buff: 'mguard', n: 3, mv: 'raise', desc: '금빛 수정이 6칸 안 아군을 감싸 받는 마법 피해가 절반이 된다.' },
    { id: 'fist', name: '홀리 피스트', el: 'earth', ic: 'fist', cost: 80, mp: 22, range: 3, tgt: 'enemy', area: 1, heavy: 1, mult: 1.9, mv: 'slam', desc: '거대한 돌주먹이 3×3칸을 내리찍는다.' },
    { id: 'quick', name: '퀵 타임', el: 'bolt', ic: 'clock', cost: 30, mp: 25, range: 2, tgt: 'self', cd: 4, mv: 'raise', desc: '나와 2칸 안 아군의 틱을 30 채운다.' },
    { id: 'ragnarok', name: '라그나로크', el: 'holy', ic: 'hell', cost: 90, mp: 36, range: 3, tgt: 'around', shape: 'dia', heavy: 1, mult: 2.7, st: { sunder: 2 }, pay: .25, cd: 3, mv: 'slam', desc: '내 체력 25%를 태워 둘레 24칸에 종말의 빛을 내린다.' },
    { id: 'hlight', name: '홀리 라이트닝', el: 'holy', ic: 'chain', tier: 11, cost: 85, mp: 40, range: 5, tgt: 'enemy', area: 1, heavy: 1, mult: 2.9, cd: 2, mv: 'cast', desc: '빛의 번개가 3×3칸에 쏟아진다.' },
    { id: 'impact', name: '임펙트닝', el: 'holy', ic: 'burst', tier: 12, cost: 90, mp: 48, range: 4, tgt: 'enemy', area: 1, heavy: 1, mult: 2.8, st: { sunder: 2 }, cd: 3, mv: 'slam', desc: '빛의 충격파가 목표와 그 둘레를 짓누른다.' },
    { id: 'sanctuary', name: '성역', el: 'holy', ic: 'temple', tier: 9, cost: 90, mp: 40, range: 0, tgt: 'self', hp: 1, cd: 4, mv: 'raise', desc: '모든 아군의 체력을 60% 회복하고, 쓰러진 아군을 일으킨다.' },
    { br: 'b', id: 'h_ray', name: '성스러운 빛', el: 'holy', ic: 'star', cost: 45, mp: 5, range: 4, tgt: 'enemy', mult: 1.45, shot: 'holy', mv: 'cast', desc: '손끝에서 빛을 쏜다.' },
    { br: 'b', id: 'h_power', name: '성스러운 힘', el: 'holy', ic: 'sword', cost: 45, mp: 10, range: 4, tgt: 'self', buff: 'hpower', n: 3, mv: 'raise', desc: '4칸 안 아군의 공격과 마법 공격이 15% 오른다.' },
    { br: 'b', id: 'h_armor', name: '성스러운 갑옷', el: 'steel', ic: 'shield', cost: 45, mp: 12, range: 4, tgt: 'self', buff: 'harmor', n: 3, mv: 'raise', desc: '4칸 안 아군이 받는 마법 피해가 25% 줄고, 공격을 15% 확률로 피한다.' },
    { br: 'b', id: 'h_sacrifice', name: '희생', el: 'blood', ic: 'drop', cost: 60, mp: 0, range: 6, tgt: 'self', cd: 3, mv: 'raise', desc: '내 체력과 마력을 거의 다 바치고, 그 절반만큼 6칸 안 아군 모두를 회복시킨다.' },
    { br: 'b', id: 'h_pray', name: '기도', el: 'holy', ic: 'pray', cost: 40, mp: 14, range: 4, tgt: 'self', mv: 'raise', n: 3, desc: '4칸 안 아군에게 공격·방어·마법 저항·마법 공격 가운데 하나가 내린다.' },
    { br: 'b', id: 'h_quick', name: '퀵', el: 'wind', ic: 'wing', cost: 45, mp: 20, range: 3, tgt: 'self', buff: 'haste', n: 2, cd: 3, mv: 'raise', desc: '3칸 안 아군이 턴마다 틱을 25 더 받는다.' },
    { br: 'b', id: 'h_blade', name: '빛의 검', el: 'holy', ic: 'holysword', cost: 65, mp: 20, range: 4, tgt: 'enemy', heavy: 1, mult: 2.4, mv: 'cast', desc: '빛으로 빚은 거대한 검을 떨어뜨린다.' },
    { br: 'b', id: 'h_angel', name: '천사의 축복', el: 'holy', ic: 'wing', cost: 70, mp: 28, range: 5, tgt: 'self', hp: 1, cd: 2, mv: 'raise', desc: '깃털이 내려와 5칸 안 모든 아군을 회복시킨다.' },
    { br: 'b', id: 'h_null', name: '신성 방어', el: 'holy', ic: 'shield', cost: 60, mp: 30, range: 5, tgt: 'self', buff: 'mnull', n: 1, cd: 3, mv: 'raise', desc: '5칸 안 아군이 받는 마법 피해를 90% 막는다.' },
    { br: 'b', id: 'h_strike', name: '홀리 스트라이크', el: 'holy', ic: 'cross', cost: 80, mp: 36, range: 5, tgt: 'enemy', heavy: 1, mult: 3.2, vsUndead: 1.3, cd: 2, mv: 'slam', desc: '거룩한 힘이 십자로 터져 한 명을 무너뜨린다. 언데드에게 30% 더 아프다.' }]
};
const SK_AWAKE = { id: 'awake', name: '어웨이크', el: 'bolt', ic: 'star', tier: 10, cost: 25, mp: 24, range: 0, tgt: 'self', buff: 'awake', n: 5, cd: 5, mv: 'raise', desc: '공격이 25%, 방어가 15%, 치명타가 10% 오른다. (모든 직업 공용)' };
const PASSIVE = {      // 88·90레벨에 배우는 패시브. pv 는 레벨별 값
  hp: { id: 'v_hp', name: '바이탈 워시', lv: 88, el: 'blood', ic: 'heart', pas: 'hp', pv: [18, 20, 22, 24, 26], desc: '최대 HP가 {v}% 늘어난다.' },
  mdef: { id: 'v_mdef', name: '디바인 프로텍터', lv: 90, el: 'holy', ic: 'shield', pas: 'mdef', pv: [27, 30, 33, 36, 40], desc: '마법 방어가 {v}% 늘어난다.' },
  regen: { id: 'v_regen', name: '생명의 근원', lv: 88, el: 'wind', ic: 'leaf', pas: 'regen', pv: [3, 5, 7, 9, 11], desc: '전투에서 내 차례마다 HP가 {v}% 찬다.' },
  meva: { id: 'v_meva', name: '신수의 가호', lv: 90, el: 'arc', ic: 'horse', pas: 'meva', pv: [18, 20, 22, 24, 26], desc: '마법 공격을 {v}% 확률로 피한다.' },
  mp: { id: 'v_mp', name: '마나 컴프레셔', lv: 88, el: 'ice', ic: 'orb', pas: 'mp', pv: [17, 19, 21, 23, 25], desc: '최대 MP가 {v}% 늘어난다.' },
  def: { id: 'v_def', name: '천상의 멜로디', lv: 90, el: 'holy', ic: 'note', pas: 'def', pv: [12, 14, 16, 18, 20], desc: '방어가 {v}% 늘어난다.' }
};
const PAS_OF = { inf: ['hp', 'mdef'], pike: ['hp', 'mdef'], cav: ['regen', 'meva'], arc: ['hp', 'mdef'], mage: ['mp', 'def'], priest: ['hp', 'mdef'] };
/* 직접 고르지 않았을 때 들고 나가는 순서이자, 스킬 포인트를 '추천대로' 찍는 순서. 여기 없는 것은 단이 높은 순서로 뒤에 붙는다 */
const SK_REC = {
  inf: ['awake', 'thunderblade', 'dawnblade', 'soulcrash', 'guard', 'laststand', 'sonic', 'ram', 'whirl', 'smash', 'i_storm', 'berserk', 'kiai'],
  pike: ['awake', 'flamespear', 'buster', 'clone', 'xspear', 'twin', 'armorbreak', 'storm', 'p_halberd', 'p_pierce', 'disarm', 'feint', 'clearmind', 'counter'],
  cav: ['awake', 'pegasus', 'strike', 'skycharge', 'lancerain', 'tbreak', 'gallop', 'hundred', 'c_field', 'c_spear', 'thunderspear', 'sure', 'lcharge', 'calm'],
  arc: ['awake', 'snake', 'blastarrow', 'rain', 'frostarrow', 'soulbreak', 'double', 'piercing', 'a_storm', 'a_immol', 'backstep', 'web', 'heartbreak', 'sniper'],
  mage: ['awake', 'aurora', 'hellfire', 'meteor', 'fire', 'icebreak', 'frost', 'missile', 'm_stars', 'chain', 'gravity', 'spirit', 'teleport'],
  priest: ['heal', 'sanctuary', 'bless', 'quick', 'impact', 'hlight', 'h_ray', 'cure', 'smite', 'h_angel', 'fist', 'mguard', 'ragnarok', 'quake', 'awake']
};
for (const k in CLASSES) {      // 단을 채우고 가지를 합친다: 목록의 차례가 곧 단이다
  const n = { a: 0, b: 0 }, L = SKILLS[k].map(s => { const br = s.br || 'a'; n[br]++; return Object.assign({ br, tier: n[br] }, s, { max: s.tier === 12 ? 4 : 6 }); });
  L.splice(L.findIndex(s => s.tier === 11), 0, Object.assign({ br: 'a', max: 6 }, SK_AWAKE));
  PAS_OF[k].forEach(p => L.push(Object.assign({ br: 'p', max: 5, tier: 10 }, PASSIVE[p])));
  CLASSES[k].skills = L; SK_REC[k] = SK_REC[k].concat(L.filter(s => s.br !== 'p' && !SK_REC[k].includes(s.id)).sort((a, b) => b.tier - a.tier).map(s => s.id));
}
function skNums(s) {      // 설명 끝에 붙는 숫자
  const out = [], pc = v => Math.round(v * 100) + '%';
  if (s.mult) out.push('피해 ' + (s.hs ? s.hs.map(h => pc(s.mult * h)).join('+') : pc(s.mult) + (s.hits > 1 ? ' × ' + s.hits : '')) + (s.waves ? ' × ' + s.waves + '번' : ''));
  for (const k in s.st) out.push((s.p ? pc(s.p) + ' 확률로 ' : '') + ST[k].n + ' ' + s.st[k] + '턴');
  if (s.n) out.push(s.n + '턴 동안'); return out.join(' · ');
}
/* 레벨 l(1부터)의 스킬. 원본은 건드리지 않고, 같은 요청에는 늘 같은 물건을 돌려준다(화면이 === 로 견준다) */
const _skf = new Map();
function skForm(b, l, alt) {
  l = clamp(l | 0, 1, b.max); alt = !!(alt && b.alt && l >= b.max); const key = b.id + '|' + l + (alt ? 'a' : ''); if (_skf.has(key)) return _skf.get(key);
  const s = Object.assign({}, b, alt ? b.alt : null, { lv: l, base: b, alted: alt }), g = l - 1, top = l >= b.max;
  if (s.pas) { s.v = s.pv[g]; s.desc = s.desc.replace('{v}', s.v); _skf.set(key, s); return s; }
  if (s.mult) s.mult = +(s.mult * (s.k || 1) * (1 + (b.max === 4 ? .1 : .07) * g)).toFixed(3);
  s.up = 1 + .08 * g;      // 회복량
  if (s.heal) s.heal = +(s.heal * s.up).toFixed(3); if (s.p) s.p = Math.min(1, +(s.p * (1 + .1 * g)).toFixed(3));
  if (s.n) s.n += Math.floor(l / 3); s.mp = Math.round(s.mp * (1 + .06 * g));
  if (s.st && top) { s.st = Object.assign({}, s.st); for (const k in s.st) if (!ST[k].hard) s.st[k]++; }      // 마스터: 출혈·약화 따위가 한 턴 더
  if (b.max === 4 && top) s[s.area ? 'area' : 'range']++;      // 12단은 마스터하면 한 칸 넓어진다
  s.info = skNums(s); _skf.set(key, s); return s;
}
const skAll = c => CLASSES[c.cls].skills;
function skOpen(c, b) { return b.br === 'p' ? c.lv >= b.lv : c.tier >= b.tier; }      // 배울 수 있는 때가 되었나
function skLv(c, b) { return skOpen(c, b) ? Math.min(b.max, Math.max(b.br === 'a' ? 1 : 0, (c.sl && c.sl[b.id]) | 0)) : 0; }      // 라피스 계열은 단이 되면 저절로 1레벨
function skOf(c, b) { return skForm(b, skLv(c, b), c.alt && c.alt[b.id]); }
function skSpent(c) { let n = 0; for (const b of skAll(c)) { const l = Math.min(b.max, (c.sl && c.sl[b.id]) | 0); n += Math.max(0, l - (b.br === 'a' ? 1 : 0)); } return n; }
const skPts = c => Math.max(0, c.lv - skSpent(c));      // 스킬 포인트: 레벨마다 1점
function skRaise(c, b) { if (skPts(c) < 1 || !skOpen(c, b) || skLv(c, b) >= b.max) return false; (c.sl = c.sl || {})[b.id] = skLv(c, b) + 1; return true; }
function skAuto(c) {      // 추천대로: 들고 나가는 순서대로 하나씩 마스터한다
  let n = 0; const L = SK_REC[c.cls].map(id => skAll(c).find(b => b.id === id)), P = skAll(c).filter(b => b.br === 'p');
  for (const b of P.concat(L.filter(b => b.mult || b.hp), L)) while (skRaise(c, b)) n++; return n;
}
function skLoad(c) {      // 전투에 들고 나갈 것. c.sk 는 사람이 고른 순서이고, 빈 자리는 추천 순서로 채운다
  const mine = Array.isArray(c.sk), all = skAll(c).filter(b => b.br !== 'p' && skLv(c, b) > 0);
  const L = (mine ? c.sk : []).concat(SK_REC[c.cls]).map(id => all.find(s => s.id === id)).filter((s, i, a) => s && a.indexOf(s) === i).slice(0, SK_SLOT).map(b => skOf(c, b));
  return mine ? L : L.sort((a, b) => a.tier - b.tier);
}
function skSlots(c) { const L = skLoad(c); return L.concat(skAll(c).filter(s => s.br === 'a' && s.tier > c.tier).map(b => skForm(b, 1))).slice(0, SK_SLOT); }      // 단추 칸: 모자라면 다음에 배울 것을 잠근 채로
function skPas(c, k) { for (const b of skAll(c)) if (b.pas === k) { const l = skLv(c, b); return l ? b.pv[l - 1] : 0; } return 0; }
function skHits(s) { return (s.hs ? s.hs.reduce((a, b) => a + b, 0) : s.hits || 1) * (s.waves || 1); }      // 한 명이 다 맞았을 때의 타격 수
function tierGain(cls, tier) {      // 그 단으로 성장하면 얻는 것
  const m = CLASSES[cls].main.map(k => STAT_NAME[k]).join('·'), of = br => CLASSES[cls].skills.filter(s => s.tier === tier && s.br === br).map(s => s.name).join(' · '), b = of('b');
  return '모든 능력 +1 (' + m + ' +2)\n새 스킬 · ' + of('a') + (b ? '\n배울 수 있는 스킬 · ' + b : '') + (tier === 6 || tier === 11 ? '\n틱 한도 +10' : '');
}
