/* ================= 01b skills · 병종별 12단 스킬 =================
   단마다 하나씩 배우고(신관만 9단에 둘), 배운 것 가운데 다섯을 골라 전투에 들고 나간다.
   피해·상태 이상·턴 수는 여기 숫자가 전부다. 설명 끝의 괄호는 skNums 가 이 숫자로 만들어 붙인다.
   tgt: enemy 적 하나를 겨눔 · around 내 둘레 · self 나와 아군 · tile 빈칸
   line 일직선 칸 수 · area 대상 둘레 반지름 · shape dia 마름모 / x 둘레+대각선 · mv 몸짓(02f_art) · look 칸마다 그리는 효과(04_engine) */
const ST = {      // 상태. hard 는 보스가 버티고 강적은 절반을 버틴다, dot 는 턴마다 맞은 피해의 일부가 더 들어간다, good 은 아군이 거는 이로운 효과
  stun: { n: '기절', col: '#ffd23f', hard: 1 }, freeze: { n: '빙결', col: '#a8e4ff', hard: 1 }, confuse: { n: '혼란', col: '#ff9ad5', hard: 1 }, shock: { n: '감전', col: '#ffe066', hard: 1 },
  slow: { n: '둔화', col: '#7a8cff' }, blind: { n: '명중 저하', col: '#9a93b8' }, weak: { n: '공격 약화', col: '#c08a5a' }, sunder: { n: '방어 약화', col: '#d06a4a' }, msunder: { n: '마방 약화', col: '#b07aff' },
  burn: { n: '화상', col: '#ff8a3c', dot: 1 }, bleed: { n: '출혈', col: '#ef5a5f', dot: 1 }, poison: { n: '중독', col: '#8fd65a', dot: 1 },
  guard: { n: '베리어', col: '#8fb8ff', good: 1 }, rage: { n: '버서커', col: '#ff6a4a', good: 1 }, focus: { n: '명경지수', col: '#bff0ff', good: 1 }, counter: { n: '카운터', col: '#ffb347', good: 1 }, clone: { n: '분신', col: '#cfe8ff', good: 1 },
  thunder: { n: '썬더 스피어', col: '#ffe066', good: 1 }, sure: { n: '필살', col: '#ff5a8a', good: 1 }, evade: { n: '회피', col: '#9ff0c8', good: 1 }, snipe: { n: '스나이퍼', col: '#d2a56e', good: 1 },
  mana: { n: '정령수호', col: '#7ad7ff', good: 1 }, chain: { n: '연속 마법', col: '#c9a2ff', good: 1 }, bless: { n: '홀리 세이버', col: '#fff2a8', good: 1 }, mguard: { n: '매직 프로텍션', col: '#e6c8ff', good: 1 }, awake: { n: '어웨이크', col: '#ffd23f', good: 1 }
};
const DOT = .18;      // 화상·출혈·중독이 턴마다 넣는 피해 = 맞은 피해의 18%
const SK_SLOT = 5, CHG_MAX = 4;
const SKILLS = {
  inf: [
    { id: 'smash', name: '파워 스매시', cost: 55, mp: 5, range: 1, tgt: 'enemy', lunge: 1, heavy: 1, mult: 1.9, st: { burn: 2 }, p: .25, mv: 'slam', desc: '적 하나를 온 힘으로 내려친다.' },
    { id: 'guard', name: '베리어', cost: 45, mp: 10, range: 0, tgt: 'self', buff: 'guard', n: 3, mv: 'guard', col: '#8fb8ff', desc: '검기를 둘러 3턴 동안 받는 피해가 45% 줄어든다.' },
    { id: 'kiai', name: '기합', cost: 40, mp: 10, range: 1, tgt: 'around', mult: .6, st: { stun: 1 }, cd: 2, mv: 'slam', desc: '기를 터뜨려 둘레 8칸의 적을 옴짝달싹 못 하게 한다.' },
    { id: 'berserk', name: '버서커', cost: 30, mp: 12, range: 0, tgt: 'self', buff: 'rage', n: 3, mv: 'raise', col: '#ff6a4a', desc: '3턴 동안 공격이 40% 오르지만 받는 피해도 25% 늘어난다.' },
    { id: 'laststand', name: '비장의 일격', cost: 70, mp: 14, range: 1, tgt: 'enemy', lunge: 1, heavy: 1, mult: 2, desp: 1, mv: 'slam', desc: '잃은 체력만큼 세지는 일격. 숨이 끊어지기 직전이면 두 배가 된다.' },
    { id: 'whirl', name: '휠윈드', cost: 70, mp: 14, range: 1, tgt: 'around', mult: 1.6, mv: 'spin', desc: '크게 돌며 둘레 8칸을 벤다.' },
    { id: 'sonic', name: '소닉 블레이드', cost: 60, mp: 16, range: 4, tgt: 'enemy', line: 4, mult: 1.7, st: { bleed: 3 }, p: .4, mv: 'dash', col: '#cfe8ff', desc: '검기를 날려 일직선 4칸을 가른다.' },
    { id: 'ram', name: '돌격', cost: 65, mp: 16, range: 4, tgt: 'enemy', rush: 1, heavy: 1, mult: 2.1, st: { stun: 1 }, mv: 'dash', desc: '4칸 안의 적에게 파고들어 들이받는다.' },
    { id: 'soulcrash', name: '소울 크래쉬', cost: 85, mp: 30, range: 2, tgt: 'around', heavy: 1, mult: 2.2, st: { burn: 3 }, cd: 3, mv: 'slam', look: 'quake', col: '#ff8a3c', desc: '땅에 혼을 불어넣어 둘레 5×5칸을 터뜨린다.' },
    { id: 'dawnblade', name: '여명참', cost: 85, mp: 38, range: 5, tgt: 'enemy', line: 5, heavy: 1, mult: 3.1, st: { stun: 1 }, cd: 3, mv: 'dash', col: '#ffe9a0', desc: '새벽빛 검기가 일직선 5칸을 가른다.' },
    { id: 'thunderblade', name: '뇌광참', cost: 90, mp: 46, range: 3, tgt: 'enemy', area: 2, heavy: 1, mult: 2.9, st: { stun: 1 }, p: .5, cd: 3, mv: 'slam', look: 'bolt', col: '#cfe8ff', desc: '번개를 실은 일격으로 5×5칸의 땅을 가른다.' }],
  pike: [
    { id: 'twin', name: '이단 찌르기', cost: 55, mp: 5, range: 2, tgt: 'enemy', line: 2, lunge: 1, mult: .9, hits: 2, st: { bleed: 2 }, p: .25, mv: 'flurry', desc: '일직선 2칸을 두 번 찌른다.' },
    { id: 'feint', name: '페이크', cost: 50, mp: 8, range: 3, tgt: 'enemy', line: 3, mult: .5, drain: 50, mv: 'dash', desc: '속임수로 일직선 3칸의 적을 흔들어 다음 턴의 틱을 50 없앤다. (보스는 30)' },
    { id: 'storm', name: '스피어 스톰', cost: 65, mp: 10, range: 2, tgt: 'around', shape: 'dia', mult: 1.15, push: 1, mv: 'spin', col: '#b9d3c0', desc: '창 회오리로 둘레 12칸을 휩쓸고 한 칸 밀어낸다.' },
    { id: 'clearmind', name: '명경지수', cost: 35, mp: 10, range: 0, tgt: 'self', buff: 'focus', n: 3, cure: 1, mv: 'raise', col: '#bff0ff', desc: '마음을 비워 3턴 동안 치명타가 25% 늘고, 걸려 있던 해로운 효과가 사라진다.' },
    { id: 'disarm', name: '웨폰 넉다운', cost: 50, mp: 12, range: 2, tgt: 'enemy', lunge: 1, mult: 1, st: { weak: 2 }, mv: 'slam', desc: '무기를 쳐 내 물리 공격력을 절반으로 낮춘다. (보스는 25%)' },
    { id: 'counter', name: '카운터', cost: 40, mp: 14, range: 0, tgt: 'self', buff: 'counter', n: 3, mv: 'guard', col: '#ffb347', desc: '3턴 동안 2칸 안의 적에게 맞으면 곧바로 되받아친다.' },
    { id: 'armorbreak', name: '아머 넉다운', cost: 50, mp: 14, range: 2, tgt: 'enemy', lunge: 1, mult: 1.2, st: { sunder: 3 }, mv: 'slam', desc: '갑옷을 부숴 받는 물리 피해를 30% 늘린다. (보스는 15%)' },
    { id: 'clone', name: '분신', cost: 45, mp: 24, range: 0, tgt: 'self', buff: 'clone', n: 3, cd: 4, mv: 'raise', col: '#cfe8ff', desc: '분신들이 3턴 동안 함께 싸운다. 모든 공격에 35% 추가타가 붙고, 받는 피해가 35% 줄어든다.' },
    { id: 'xspear', name: '베르세르크', cost: 85, mp: 30, range: 3, tgt: 'around', shape: 'x', heavy: 1, mult: 2.2, st: { bleed: 3 }, cd: 3, mv: 'spin', col: '#ff8a8a', desc: '분신들이 둘레 8칸과 대각선 3칸으로 내달린다.' },
    { id: 'buster', name: '버스터 스피어', cost: 90, mp: 40, range: 3, tgt: 'around', shape: 'dia', heavy: 1, mult: 2.6, cd: 3, mv: 'spin', col: '#9ff0c8', desc: '거대한 창 회오리가 둘레 24칸을 집어삼킨다.' },
    { id: 'flamespear', name: '폭열 스피어', cost: 90, mp: 46, range: 5, tgt: 'enemy', area: 2, shape: 'dia', heavy: 1, mult: 3.1, st: { burn: 3 }, cd: 3, mv: 'dash', look: 'fire', col: '#ff8a3c', desc: '불타는 창을 던져 13칸을 태운다.' }],
  cav: [
    { id: 'gallop', name: '질풍노도', cost: 50, mp: 5, range: 3, tgt: 'enemy', line: 3, lunge: 1, mult: 1.35, st: { shock: 1 }, mv: 'dash', desc: '일직선 3칸을 꿰뚫는다. 감전된 적은 걷지 못한다.' },
    { id: 'lcharge', name: '랜스 차징', cost: 20, mp: 6, range: 0, tgt: 'self', chg: 1, mv: 'raise', col: '#ffe066', desc: '창에 기를 모은다. 모을 때마다 이 전투 동안 물리 공격이 12% 오른다. (최대 4번)' },
    { id: 'thunderspear', name: '썬더 스피어', cost: 40, mp: 12, range: 0, tgt: 'self', buff: 'thunder', n: 3, mv: 'raise', col: '#ffe066', desc: '3턴 동안 창에 번개가 실려 피해가 20% 늘고, 30% 확률로 감전시킨다.' },
    { id: 'hundred', name: '연환창', cost: 80, mp: 14, range: 2, tgt: 'enemy', lunge: 1, mult: .56, hits: 5, mv: 'flurry', desc: '2칸 안의 적 하나를 쉴 새 없이 찌른다.' },
    { id: 'sure', name: '필살의 확신', cost: 25, mp: 10, range: 0, tgt: 'self', buff: 'sure', n: 3, chg: 1, mv: 'raise', col: '#ff5a8a', desc: '다음 한 번의 타격이 반드시 치명타가 되고, 창에 기도 한 번 모인다.' },
    { id: 'calm', name: '정신집중', cost: 45, mp: 16, range: 0, tgt: 'self', buff: 'evade', n: 3, chg: 2, mv: 'guard', col: '#9ff0c8', desc: '3턴 동안 공격을 40% 확률로 피하고, 창에 기가 두 번 모인다.' },
    { id: 'tbreak', name: '썬더 브레이크', cost: 75, mp: 20, range: 6, tgt: 'enemy', line: 6, mult: 1.9, st: { shock: 1 }, cd: 2, mv: 'dash', col: '#ffe066', desc: '번개가 일직선 6칸을 꿰뚫는다.' },
    { id: 'strike', name: '스트라이크', cost: 70, mp: 20, range: 6, tgt: 'enemy', rush: 1, heavy: 1, mult: 2.5, st: { stun: 1 }, p: .9, mv: 'dash', desc: '6칸 밖에서 내달려 들이받는다.' },
    { id: 'skycharge', name: '천마돌격', cost: 85, mp: 30, range: 6, tgt: 'enemy', line: 6, heavy: 1, mult: 2.5, st: { shock: 1 }, cd: 3, mv: 'dash', desc: '일직선 6칸을 뚫고 달리며 길 옆의 적까지 친다.' },
    { id: 'lancerain', name: '뇌창 강림', cost: 85, mp: 40, range: 2, tgt: 'around', heavy: 1, mult: 2.6, st: { shock: 1 }, cd: 3, mv: 'slam', look: 'bolt', col: '#ffe066', desc: '둘레 5×5칸에 번개 창이 쏟아진다.' },
    { id: 'pegasus', name: '천마의 뇌명', cost: 90, mp: 46, range: 3, tgt: 'around', shape: 'dia', heavy: 1, mult: 2.9, st: { msunder: 3 }, cd: 3, mv: 'slam', look: 'bolt', col: '#cfe8ff', desc: '하늘말의 울음이 둘레 24칸을 때리고, 받는 마법 피해를 30% 늘린다. (보스는 15%)' }],
  arc: [
    { id: 'double', name: '연속사격', cost: 50, mp: 5, range: 4, tgt: 'enemy', mult: .7, hits: 3, shot: 'arrow', mv: 'double', desc: '화살 세 발을 연달아 쏜다.' },
    { id: 'sniper', name: '스나이퍼 모드', cost: 35, mp: 10, range: 0, tgt: 'self', buff: 'snipe', n: 3, mv: 'raise', col: '#d2a56e', desc: '3턴 동안 활의 사거리가 2칸, 치명타가 20% 늘지만 걸음이 무거워진다.' },
    { id: 'web', name: '천라지망', cost: 55, mp: 10, range: 5, tgt: 'enemy', area: 2, shape: 'dia', mult: .5, st: { slow: 2, blind: 2 }, mv: 'sky', look: 'arrow', desc: '화살 그물로 13칸을 덮는다. 걸린 적은 느려지고 공격이 30% 빗나간다.' },
    { id: 'piercing', name: '피어싱 애로우', cost: 60, mp: 12, range: 6, tgt: 'enemy', line: 6, mult: 1.5, vsUndead: 1.6, mv: 'snipe', col: '#f4ead2', desc: '일직선 6칸을 꿰뚫는 화살. 언데드에게는 피해가 60% 더 들어간다.' },
    { id: 'backstep', name: '백스텝', cost: 40, mp: 10, range: 4, tgt: 'enemy', mult: 1.4, shot: 'arrow', back: 3, mv: 'back', desc: '쏘면서 뒤로 3칸까지 물러난다.' },
    { id: 'heartbreak', name: '하트 브레이크', cost: 55, mp: 16, range: 5, tgt: 'enemy', mult: .8, st: { confuse: 1 }, shot: 'arrow', cd: 2, mv: 'snipe', desc: '마음을 흔들어 제 편을 공격하게 만든다.' },
    { id: 'soulbreak', name: '소울 브레이크', cost: 65, mp: 18, range: 5, tgt: 'enemy', heavy: 1, mult: 2.1, combo: 'confuse', cut: 1, shot: 'arrow', mv: 'snipe', desc: '기력까지 꿰뚫어 준비하던 스킬을 끊는다(보스 제외). 혼란에 빠진 적에게는 피해가 1.5배.' },
    { id: 'rain', name: '화살비', cost: 80, mp: 24, range: 5, tgt: 'enemy', area: 2, mult: 1.5, mv: 'sky', look: 'arrow', desc: '5×5칸에 화살을 퍼붓는다.' },
    { id: 'snake', name: '독사 화살', cost: 75, mp: 26, range: 6, tgt: 'enemy', heavy: 1, mult: 2.9, st: { poison: 3 }, shot: 'arrow', cd: 2, mv: 'snipe', desc: '뱀처럼 휘어 드는 독화살.' },
    { id: 'frostarrow', name: '프리즈 애로우', cost: 85, mp: 40, range: 6, tgt: 'enemy', area: 2, heavy: 1, mult: 2, st: { freeze: 1 }, cd: 3, mv: 'sky', look: 'ice', col: '#a8e4ff', desc: '얼음 화살이 5×5칸을 얼린다.' },
    { id: 'blastarrow', name: '폭열 애로우', cost: 90, mp: 46, range: 6, tgt: 'enemy', area: 2, heavy: 1, mult: 2.7, st: { slow: 2 }, cd: 3, mv: 'sky', look: 'fire', col: '#ff8a3c', desc: '터지는 화살이 5×5칸을 뒤엎는다.' }],
  mage: [
    { id: 'missile', name: '매직 미사일', cost: 45, mp: 5, range: 4, tgt: 'enemy', mult: 1.55, shot: 'bolt', mv: 'cast', desc: '곧게 날아가는 마력탄.' },
    { id: 'fire', name: '파이어 볼', cost: 55, mp: 9, range: 4, tgt: 'enemy', area: 1, mult: 1.6, edge: .56, st: { burn: 2 }, mv: 'cast', desc: '3×3칸에 터지는 불덩이. 가장자리는 피해가 절반쯤이다.' },
    { id: 'spirit', name: '정령수호', cost: 45, mp: 16, range: 0, tgt: 'self', buff: 'mana', n: 3, mv: 'guard', col: '#7ad7ff', desc: '3턴 동안 받는 물리 피해가 절반이 되고, 남은 피해의 30%는 마력이 대신 받는다.' },
    { id: 'frost', name: '아이스 스톰', cost: 70, mp: 16, range: 4, tgt: 'enemy', area: 2, shape: 'dia', mult: 1, st: { freeze: 1 }, cd: 2, mv: 'cast', look: 'ice', col: '#a8e4ff', desc: '눈보라가 13칸을 얼린다.' },
    { id: 'gravity', name: '리버스 그라비티', cost: 75, mp: 22, range: 2, tgt: 'around', mult: 1.4, st: { confuse: 1 }, cd: 2, mv: 'raise', look: 'quake', col: '#c9a2ff', desc: '둘레 5×5칸의 위아래를 뒤집어 제 편을 못 알아보게 한다.' },
    { id: 'meteor', name: '메테오', cost: 80, mp: 28, range: 5, tgt: 'enemy', area: 1, heavy: 1, mult: 2.4, cd: 2, mv: 'raise', look: 'meteor', col: '#ff6a2a', desc: '불타는 별이 3×3칸에 떨어진다.' },
    { id: 'teleport', name: '텔레포트', cost: 25, mp: 20, range: 7, tgt: 'tile', cd: 2, mv: 'guard', col: '#c9a2ff', desc: '7칸 안의 빈칸으로 순간이동한다.' },
    { id: 'chain', name: '연속 마법', cost: 40, mp: 30, range: 0, tgt: 'self', buff: 'chain', n: 3, cd: 4, mv: 'raise', col: '#c9a2ff', desc: '3턴 동안 스킬에 드는 틱이 30% 줄지만 마력은 1.5배 든다.' },
    { id: 'icebreak', name: '아이스 브레이커', cost: 85, mp: 40, range: 5, tgt: 'enemy', area: 2, heavy: 1, mult: 1.9, st: { freeze: 1, slow: 2 }, cd: 3, mv: 'raise', look: 'ice', col: '#a8e4ff', desc: '5×5칸을 얼렸다가 산산조각 낸다.' },
    { id: 'hellfire', name: '헬파이어', cost: 90, mp: 56, range: 5, tgt: 'enemy', area: 2, heavy: 1, mult: 2.5, st: { burn: 3 }, cd: 3, mv: 'raise', look: 'fire', col: '#ff5a2a', desc: '지옥불이 5×5칸을 집어삼킨다.' },
    { id: 'aurora', name: '극광뇌', cost: 90, mp: 64, range: 5, tgt: 'enemy', area: 2, heavy: 1, mult: 3, st: { stun: 1 }, p: .3, cd: 3, mv: 'raise', look: 'bolt', col: '#9ff0ff', desc: '북쪽 하늘의 번개가 5×5칸에 내리꽂힌다.' }],
  priest: [
    { id: 'heal', name: '힐링', cost: 50, mp: 8, range: 5, tgt: 'self', mv: 'raise', desc: '5칸 안에서 체력이 가장 낮은 아군을 회복시킨다.' },
    { id: 'bless', name: '홀리 세이버', cost: 60, mp: 14, range: 6, tgt: 'self', buff: 'bless', n: 3, mv: 'raise', col: '#fff2a8', desc: '3턴 동안 6칸 안 아군의 무기에 빛이 깃든다. 공격과 방어가 20%, 언데드에게 주는 피해가 30% 오른다.' },
    { id: 'cure', name: '큐어', cost: 40, mp: 10, range: 5, tgt: 'self', mv: 'raise', desc: '5칸 안 모든 아군의 해로운 효과를 씻고 체력을 12% 회복시킨다. 기절한 아군은 바로 움직인다.' },
    { id: 'quake', name: '어스퀘이크', cost: 65, mp: 14, range: 2, tgt: 'around', mult: 1.2, st: { stun: 1 }, p: .25, mv: 'slam', look: 'quake', col: '#e0b070', desc: '땅을 내리쳐 둘레 5×5칸을 흔든다.' },
    { id: 'smite', name: '심판', cost: 55, mp: 12, range: 4, tgt: 'enemy', heavy: 1, mult: 2, mv: 'cast', look: 'holy', desc: '하늘에서 빛의 번개가 떨어진다.' },
    { id: 'mguard', name: '매직 프로텍션', cost: 55, mp: 18, range: 6, tgt: 'self', buff: 'mguard', n: 3, mv: 'raise', col: '#e6c8ff', desc: '3턴 동안 6칸 안 아군이 받는 마법 피해가 절반이 된다.' },
    { id: 'fist', name: '홀리 피스트', cost: 80, mp: 22, range: 3, tgt: 'enemy', area: 1, heavy: 1, mult: 1.9, mv: 'slam', look: 'quake', col: '#ffe9a0', desc: '빛나는 돌주먹이 3×3칸을 내리찍는다.' },
    { id: 'quick', name: '퀵', cost: 30, mp: 25, range: 2, tgt: 'self', cd: 4, mv: 'raise', col: '#ffd23f', desc: '나와 2칸 안 아군의 틱을 30 채운다.' },
    { id: 'ragnarok', name: '라그나로크', cost: 90, mp: 36, range: 3, tgt: 'around', shape: 'dia', heavy: 1, mult: 2.7, st: { sunder: 2 }, pay: .25, cd: 3, mv: 'slam', look: 'holy', col: '#fff1a8', desc: '내 체력 25%를 태워 둘레 24칸에 종말의 빛을 내린다.' },
    { id: 'hlight', name: '홀리 라이트닝', cost: 85, mp: 40, range: 5, tgt: 'enemy', area: 1, heavy: 1, mult: 2.9, cd: 2, mv: 'cast', look: 'holy', col: '#fff1a8', desc: '빛의 번개가 3×3칸에 쏟아진다.' },
    { id: 'impact', name: '성광 충격파', cost: 90, mp: 48, range: 4, tgt: 'enemy', area: 2, heavy: 1, mult: 2.5, st: { sunder: 2 }, cd: 3, mv: 'slam', look: 'holy', col: '#fff6d0', desc: '빛의 충격파가 5×5칸을 짓누른다.' },
    { id: 'sanctuary', name: '성역', tier: 9, cost: 90, mp: 40, range: 0, tgt: 'self', cd: 4, mv: 'raise', desc: '모든 아군의 체력을 60% 회복하고, 쓰러진 아군을 일으킨다.' }]
};
const SK_AWAKE = { id: 'awake', name: '어웨이크', cost: 25, mp: 24, range: 0, tgt: 'self', buff: 'awake', n: 5, cd: 5, mv: 'raise', col: '#ffd23f', desc: '5턴 동안 공격이 25%, 방어가 15%, 치명타가 10% 오른다. (모든 병종 공용)' };
/* 직접 고르지 않았을 때 들고 나가는 순서. 앞에서부터 배운 것 다섯을 쓴다 */
const SK_REC = {
  inf: ['awake', 'thunderblade', 'dawnblade', 'laststand', 'soulcrash', 'guard', 'whirl', 'sonic', 'ram', 'smash', 'kiai', 'berserk'],
  pike: ['awake', 'flamespear', 'buster', 'clone', 'xspear', 'twin', 'armorbreak', 'storm', 'disarm', 'feint', 'clearmind', 'counter'],
  cav: ['awake', 'pegasus', 'strike', 'skycharge', 'lancerain', 'tbreak', 'gallop', 'hundred', 'thunderspear', 'sure', 'lcharge', 'calm'],
  arc: ['awake', 'snake', 'blastarrow', 'rain', 'frostarrow', 'soulbreak', 'double', 'piercing', 'backstep', 'web', 'heartbreak', 'sniper'],
  mage: ['awake', 'aurora', 'hellfire', 'meteor', 'fire', 'icebreak', 'frost', 'missile', 'chain', 'gravity', 'spirit', 'teleport'],
  priest: ['heal', 'sanctuary', 'bless', 'quick', 'impact', 'hlight', 'cure', 'smite', 'fist', 'mguard', 'ragnarok', 'quake', 'awake']
};
function skNums(sk) {
  const out = [];
  if (sk.mult) out.push('피해 ' + Math.round(sk.mult * 100) + '%' + (sk.hits ? ' × ' + sk.hits : ''));
  for (const k in sk.st) out.push((sk.p ? Math.round(sk.p * 100) + '% 확률로 ' : '') + ST[k].n + ' ' + sk.st[k] + '턴');
  return out.length ? ' (' + out.join(' · ') + ')' : '';
}
for (const k in CLASSES) {
  const L = CLASSES[k].skills = SKILLS[k].slice(); L.splice(9, 0, Object.assign({}, SK_AWAKE));
  L.forEach((s, i) => { s.tier = s.tier || i + 1; s.desc += skNums(s); });
}
function skLoad(c) {      // 전투에 들고 나갈 다섯. c.sk 는 사람이 고른 순서이고, 빈 자리는 추천 순서로 채운다
  const mine = Array.isArray(c.sk), all = CLASSES[c.cls].skills.filter(s => c.tier >= s.tier);
  const L = (mine ? c.sk : []).concat(SK_REC[c.cls]).map(id => all.find(s => s.id === id)).filter((s, i, a) => s && a.indexOf(s) === i).slice(0, SK_SLOT);
  return mine ? L : L.sort((a, b) => a.tier - b.tier);
}
function skSlots(c) { const L = skLoad(c); return L.concat(CLASSES[c.cls].skills.filter(s => s.tier > c.tier)).slice(0, SK_SLOT); }      // 단추 다섯 칸: 모자라면 다음에 배울 것을 잠근 채로
function tierGain(cls, tier) {      // 그 단으로 성장하면 얻는 것
  const m = CLASSES[cls].main.map(k => STAT_NAME[k]).join('·');
  return '모든 능력 +1 (' + m + ' +2)\n새 스킬 · ' + CLASSES[cls].skills.filter(s => s.tier === tier).map(s => s.name).join(' · ') + (tier === 6 || tier === 11 ? ' · 틱 한도 +10' : '');
}
