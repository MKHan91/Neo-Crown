/* ================= 01d web · 별자리(거대한 패시브 트리) =================
   여섯 직업의 자리가 한 하늘에 이어진 별 그물. 직업마다 제 시작 별에서 출발해, 레벨마다 받는 별 1점으로 이어진 별을 하나씩 켠다. 남의 자리까지 건너갈 수도 있다.
   별 넷: t 길(능력치) · s 작은 별 · n 이름 있는 별 · k 운명의 별(크게 얻고 크게 잃는다)
   별자리 한 줄 = 이름|그림|속성|작은 별 효과(/ 로 번갈아)|큰 별 효과. 효과는 '열쇠 값' 을 쉼표로 잇는다. 열쇠는 WK 에 있다.
   저장하는 것은 c.web = 켠 별의 이름표 배열. 이름표(i.7.3 = 보병 자리 일곱째 별자리의 셋째 별)는 순서로 정해지므로, 줄을 지우거나 끼우지 말고 끝에서 바꾼다. */
const WK = {      // 열쇠: [앞말, 뒷말]. 값이 그 사이에 들어간다. ± 는 값의 부호, ∓ 는 그 반대(줄어드는 것이 이로운 것)
  str: ['힘 ±', ''], dex: ['민첩 ±', ''], int: ['지력 ±', ''], vit: ['체력 ±', ''], atk: ['물리 공격 ±', '%'], matk: ['마법 공격 ±', '%'], def: ['방어 ±', '%'], mdef: ['마법 방어 ±', '%'], hp: ['최대 HP ±', '%'], mp: ['최대 MP ±', '%'],
  crit: ['치명타 확률 ±', '%'], cd: ['치명타 피해 ±', '%'], tick: ['턴마다 받는 틱 ±', ''], mv: ['걷는 데 드는 틱 ∓', '%'], cost: ['스킬에 드는 틱 ∓', '%'], mpc: ['MP 소모 ∓', '%'], regen: ['차례마다 HP ', '% 회복'], mreg: ['차례마다 MP ', '% 회복'], leech: ['준 피해의 ', '%만큼 HP 회복'],
  take: ['받는 피해 ∓', '%'], takeM: ['받는 마법 피해 ∓', '%'], eva: ['회피 ±', '%'], heal: ['주는 회복량 ±', '%'], pot: ['물약 효과 ±', '%'], basic: ['평타 피해 ±', '%'], skill: ['스킬 피해 ±', '%'], area: ['여럿을 치는 스킬 피해 ±', '%'], one: ['하나를 치는 스킬 피해 ±', '%'],
  flank: ['포위한 적에게 피해 ±', '%'], boss: ['보스와 강적에게 피해 ±', '%'], first: ['HP가 가득한 적에게 피해 ±', '%'], exec: ['HP 35% 이하인 적에게 피해 ±', '%'], low: ['내 HP가 절반 이하면 피해 ±', '%'], far: ['3칸 이상 떨어진 적에게 피해 ±', '%'], near: ['붙어 있는 적에게 피해 ±', '%'], ill: ['해로운 상태인 적에게 피해 ±', '%'], lone: ['2칸 안에 아군이 없으면 피해 ±', '%'], und: ['언데드에게 피해 ±', '%'],
  dot: ['화상·출혈·중독 피해 ±', '%'], burnC: ['때리면 ', '% 확률로 화상'], bleedC: ['때리면 ', '% 확률로 출혈'], poisC: ['때리면 ', '% 확률로 중독'], slowC: ['때리면 ', '% 확률로 둔화'], stunC: ['때리면 ', '% 확률로 기절'],
  ktick: ['적을 쓰러뜨리면 틱 ±', ''], kheal: ['적을 쓰러뜨리면 HP ', '% 회복'], kmp: ['적을 쓰러뜨리면 MP ', '% 회복'], counter: ['가까이서 맞으면 ', '% 확률로 반격'], thorn: ['맞은 피해의 ', '%를 돌려줌'], aAtk: ['출전한 아군 모두 공격 ±', '%'], aDef: ['출전한 아군 모두 방어 ±', '%'], gold: ['얻는 골드 ±', '%'],
  fire: ['불 스킬 피해 ±', '%'], ice: ['얼음 스킬 피해 ±', '%'], bolt: ['번개 스킬 피해 ±', '%'], holy: ['신성 스킬 피해 ±', '%'], dark: ['어둠 스킬 피해 ±', '%'], wind: ['바람 스킬 피해 ±', '%'], earth: ['대지 스킬 피해 ±', '%'], steel: ['강철 스킬 피해 ±', '%'], blood: ['피 스킬 피해 ±', '%'], poison: ['독 스킬 피해 ±', '%'], arc: ['비전 스킬 피해 ±', '%'], heart: ['마음 스킬 피해 ±', '%'],
  // 운명의 별만 쓰는 것
  noCrit: ['치명타가 나지 않는다', ''], hpCast: ['스킬이 MP 대신 최대 HP를 쓴다', ''], last: ['전투마다 한 번, 쓰러질 공격을 HP 1로 버틴다', ''], mind: ['받는 피해의 ', '%를 MP로 대신 받는다'], m2a: ['마법 공격의 ', '%를 물리 공격에 더한다'], a2m: ['물리 공격의 ', '%를 마법 공격에 더한다'], d2a: ['방어의 ', '%를 물리 공격에 더한다'], rng: ['사거리 ±', '칸'], fury: ['잃은 HP 1%마다 피해 ±', '%'], full: ['HP가 가득하면 피해 ±', '%'], echo: ['', '% 확률로 스킬 타격이 한 번 더 들어간다'], bfree: ['평타에 드는 틱 ∓', '%']
};
const WEB_SRC = {
  inf: { nm: '검의 자리', stat: ['str', 'vit', 'str', 'dex'], c: `
불굴의 방패|shield|steel|def 3/hp 2|def 12,take 3
곧은 검|sword|steel|atk 2/basic 3|atk 7,basic 10
두꺼운 살갗|rock|earth|hp 2/def 3|hp 10,regen 1
불타는 투지|flame|fire|atk 2/fire 3|fire 14,burnC 8
바람 가르기|wave|wind|wind 3/atk 2|wind 14,mv 8
받아치는 자세|counter|steel|def 3/basic 3|counter 12,def 8
훈련장의 아침|dash|steel|str 3/vit 3|str 8,vit 8,basic 6
성문지기|armor|earth|def 3/mdef 3|def 10,mdef 10
피 끓는 심장|heart|blood|hp 2/low 3|low 15,hp 6
강철 숨결|swords|steel|steel 3/skill 2.5|steel 14,crit 2
떨어지는 불기둥|blast|fire|fire 3/area 2.5|fire 12,area 10
용광로|flame|fire|dot 5/burnC 1.5|dot 25,burnC 8
폭풍의 눈|spin|wind|wind 3/area 2.5|area 12,tick 2
열 걸음 돌격|dash|wind|mv 3/one 2.5|one 12,mv 12
버티는 자의 맹세|shield|holy|hp 2/take .6|take 5,hp 8
깃발 아래|flag|holy|hp 2/aAtk .5|aAtk 4,aDef 4
피의 대가|drop|blood|atk 2/leech .3|leech 2,atk 6
가시 갑옷|armor|earth|def 3/thorn 2|thorn 18,def 10
처형대|skull|dark|exec 3/atk 2|exec 18,kheal 4
기사 살해자|swords|blood|boss 2.5/atk 2|boss 14,one 5
번갯불 검무|bolt|bolt|bolt 3/crit .8|bolt 14,stunC 4
포위의 기술|slash2|steel|flank 3/atk 2|flank 16,aAtk 2
급소를 아는 손|star|blood|crit .8/cd 3|crit 4,cd 15
끝나지 않는 싸움|sword|blood|kheal 1/ktick 2|ktick 12,kheal 6`, k: `
유리 검|broken|blood|atk 40,hp -30
흔들리지 않는 손|sword|steel|noCrit 1,atk 25,def 15
마지막 한 사람|skull|blood|last 1,atk -10
움직이는 성벽|armor|earth|d2a 60,mv -40
광전사의 길|drop|blood|fury .7,def -25
평범함의 끝|slash2|steel|basic 60,bfree 25,skill -30` },
  pike: { nm: '창의 자리', stat: ['str', 'dex', 'str', 'vit'], c: `
긴 창의 이치|spear|steel|atk 2/one 2.5|atk 7,first 10
빈틈 찌르기|spears|steel|crit .8/atk 2|crit 4,atk 5
바람개비|spin|wind|wind 3/area 2.5|wind 14,area 6
서릿날|star|ice|ice 3/slowC 1.5|ice 14,slowC 10
발 놀림|boot|wind|mv 3/eva .5|mv 12,eva 3
수련의 땀|dash|steel|str 3/dex 3|str 8,dex 8,basic 6
갑옷 꿰뚫기|armor|blood|atk 2/one 2.5|one 12,boss 6
맑은 물|eye|ice|mp 3/crit .8|crit 3,mreg 3
거북 진형|shield|earth|def 3/hp 2|def 12,hp 6
벌어진 상처|drop|blood|bleedC 1.5/blood 3|bleedC 10,blood 10
뱀의 이빨|snake|poison|poison 3/poisC 1.5|poison 14,poisC 8
피의 회오리|tornado|blood|blood 3/area 2.5|blood 14,leech 1.5
용의 비늘|wing|fire|fire 3/hp 2|fire 14,hp 6
그림자 분신|clone|dark|eva .5/dark 3|eva 4,dark 12
거리의 지배자|scope|steel|far 3/atk 2|far 16,slowC 6
허를 찌르기|mask|dark|first 3/crit .8|first 18,crit 3
깊어지는 독|snake|poison|dot 5/ill 2.5|dot 25,ill 8
되치는 창끝|counter|steel|counter 2/def 3|counter 16,basic 8
눈보라 창술|star|ice|ice 3/skill 2.5|ice 12,skill 7
기병 사냥꾼|spears|steel|boss 2.5/flank 3|boss 12,flank 10
폭풍의 창끝|bolt|bolt|bolt 3/wind 3|bolt 12,wind 12
열 번의 찌르기|spears|steel|basic 3/crit .8|basic 16,ktick 6
숨 고르기|leaf|wind|regen .3/mp 3|regen 1.6,mpc 10
미늘창의 무게|axe|earth|area 2.5/earth 3|area 12,stunC 4`, k: `
한 점에 모은 힘|spear|steel|one 45,area -30
세 칸의 창|scope|wind|rng 1,near -30
피 흘리는 땅|drop|blood|dot 80,crit -10,skill -12
그림자 춤|clone|dark|eva 22,def -40
얼어붙은 마음|star|ice|noCrit 1,ice 45,slowC 20
쉬지 않는 창|spears|steel|cost 18,mpc -40` },
  cav: { nm: '말발굽의 자리', stat: ['str', 'dex', 'vit', 'str'], c: `
말과 한 몸|horse|wind|mv 3/hp 2|mv 10,hp 7
창 겨누기|lance|steel|atk 2/one 2.5|atk 7,one 7
번개 박차|bolt|bolt|bolt 3/mv 3|bolt 14,tick 1
돌격 나팔|note|steel|first 3/atk 2|first 14,aAtk 2
단단한 안장|shield|steel|def 3/hp 2|def 12,hp 5
갈기의 바람|wing|wind|eva .5/mv 3|eva 4,mv 8
기수의 하루|horse|earth|str 3/dex 3|str 8,dex 8,mv 5
먹구름|cloud|bolt|bolt 3/area 2.5|bolt 12,area 8
말발굽 자국|dash|earth|area 2.5/stunC .8|area 10,stunC 4
용맹한 심장|heart|blood|hp 2/low 3|hp 8,low 12
연쇄 번개|chain|bolt|bolt 3/skill 2.5|bolt 14,echo 6
천둥의 창|boltspear|bolt|bolt 3/crit .8|crit 4,bolt 12
바람을 앞질러|wing|wind|mv 3/tick .3|tick 4,mv 12
짓밟기|dash|earth|flank 3/near 2.5|near 14,flank 8
백 번의 창|spears|steel|steel 3/basic 3|steel 14,basic 10
꿰뚫는 별빛|star|holy|holy 3/crit .8|holy 14,cd 12
끝까지 쫓는 자|skull|dark|exec 3/mv 3|exec 18,ktick 8
은빛 마갑|armor|steel|def 3/mdef 3|def 10,mdef 12,take 2
기사단의 맹세|flag|holy|aDef .6/hp 2|aDef 6,aAtk 3
생명의 근원|leaf|wind|regen .3/hp 2|regen 2,hp 5
하늘 돌진|wing|wind|wind 3/one 2.5|wind 14,one 8
용병의 셈법|gem|earth|gold 3/atk 2|gold 25,atk 5
폭풍 전야|cloud|bolt|mp 3/bolt 3|mpc 14,bolt 8
심장을 겨누는 창|lance|blood|crit .8/cd 3|crit 4,cd 16`, k: `
멈추지 않는 말|horse|wind|mv 60,def -25
첫 돌격|lance|steel|first 70,exec -20
벼락을 삼킨 자|bolt|bolt|bolt 45,take -15
외로운 기수|horse|dark|lone 45,aAtk -5
무거운 갑주|armor|earth|def 60,tick -14
피로 달리는 말|drop|blood|hpCast 1,skill 22` },
  arc: { nm: '화살의 자리', stat: ['dex', 'str', 'dex', 'vit'], c: `
매의 눈|eye|wind|far 3/crit .8|crit 4,far 8
팽팽한 시위|arrow|steel|atk 2/basic 3|atk 7,basic 10
사냥꾼의 걸음|boot|wind|mv 3/eva .5|mv 12,eva 2
불화살|flame|fire|fire 3/burnC 1.5|fire 14,burnC 8
서리 깃|snow|ice|ice 3/slowC 1.5|ice 14,slowC 8
숲의 은신|leaf|wind|eva .5/hp 2|eva 4,hp 5
활잡이의 손|arrows|steel|dex 3/str 3|dex 10,str 5,crit 1
독 묻은 촉|snake|poison|poison 3/poisC 1.5|poison 14,poisC 8
가죽 갑옷|armor|earth|def 3/hp 2|def 10,hp 8
바람 타기|wing|wind|wind 3/atk 2|wind 14,tick 1
약점 노리기|scope|blood|cd 3/crit .8|cd 20,crit 2
화살 비|rain|wind|area 2.5/wind 3|area 14,wind 6
별을 쏘는 활|star|arc|skill 2.5/arc 3|skill 10,echo 5
타오르는 숲|blast|fire|dot 5/fire 3|dot 25,fire 8
겨울 사냥|snow|ice|ice 3/ill 2.5|ice 12,ill 10
숨은 덫|net|earth|ill 2.5/slowC 1.5|ill 14,slowC 10
마음을 꿰는 화살|heart|heart|heart 3/one 2.5|heart 16,one 8
첫 발의 무게|arrow|steel|first 3/one 2.5|first 20,one 5
두 번째 화살|arrows|wind|basic 3/tick .3|basic 14,tick 3
거인 사냥|skull|blood|boss 2.5/far 3|boss 14,far 8
영혼 사슬|soul|dark|dark 3/leech .3|dark 14,leech 1.5
맹독의 대가|snake|poison|dot 5/poison 3|dot 22,poison 10
빛의 깃털|gem|holy|holy 3/mp 3|holy 14,mpc 10
사냥의 끝|skull|dark|exec 3/ktick 2|exec 16,ktick 10`, k: `
아득한 사선|scope|wind|rng 2,atk -18
근접 사격|boot|blood|near 55,rng -1
유리 화살촉|broken|blood|cd 70,hp -25
소나기|rain|wind|area 40,one -25
맹독의 왕|snake|poison|dot 90,noCrit 1
한 발의 침묵|arrow|dark|first 60,basic 20,tick -10` },
  mage: { nm: '별의 자리', stat: ['int', 'dex', 'int', 'vit'], c: `
불씨|flame|fire|fire 3/matk 2|fire 14,burnC 8
서리꽃|snow|ice|ice 3/matk 2|ice 14,slowC 8
번개 고리|bolt|bolt|bolt 3/crit .8|bolt 14,stunC 3
깊은 샘|orb|ice|mp 3/mreg .6|mp 14,mreg 2
책 속의 밤|rune|arc|int 3/mp 3|int 12,matk 4
마력의 결|gem|arc|matk 2/skill 2.5|matk 8,skill 5
얇은 장막|shield|arc|mdef 3/hp 2|mdef 14,hp 7
빠른 주문|note|wind|cost .5/mp 3|cost 5,mpc 5
작은 폭발|blast|fire|area 2.5/matk 2|area 12,matk 4
현자의 걸음|portal|wind|mv 3/eva .5|mv 18,eva 3
별똥별|meteor|fire|fire 3/area 2.5|fire 12,area 10
지옥불|hell|fire|dot 5/burnC 1.5|dot 28,burnC 8
눈보라의 심장|swirl|ice|ice 3/area 2.5|ice 14,ill 8
절대영도|snow|ice|slowC 1.5/ice 3|ice 12,slowC 14
폭풍 부르기|tornado|wind|wind 3/bolt 3|wind 14,bolt 10
이어지는 주문|chain|arc|echo 1/skill 2.5|echo 10,skill 5
어둠의 문|portal|dark|dark 3/leech .3|dark 16,leech 1.5
마나 방패|shield|ice|mind 1.5/mp 3|mind 12,mp 8
치명적인 지식|eye|arc|crit .8/cd 3|crit 5,cd 15
정령의 벗|spirit|wind|regen .3/mreg .6|regen 1.5,mreg 2.5
마력 폭주|star|arc|low 3/matk 2|low 16,matk 6
거인을 태우는 불|flame|fire|boss 2.5/fire 3|boss 14,fire 6
하늘의 악보|note|holy|aAtk .5/matk 2|aAtk 4,cost 3
영혼 포식|soul|dark|kmp 2/kheal 1|kmp 12,kheal 5,matk 4`, k: `
유리 지팡이|broken|arc|matk 40,hp -30
마나가 곧 몸|shield|ice|mind 40,hp -20
불의 길|flame|fire|fire 50,ice -50,bolt -30
얼음의 길|snow|ice|ice 50,fire -50,slowC 15
시간을 훔친 자|clock|arc|cost 20,skill -14
마검사|sword|steel|m2a 70,basic 60,rng -2` },
  priest: { nm: '빛의 자리', stat: ['int', 'vit', 'int', 'dex'], c: `
따뜻한 손|heart|heart|heal 3/hp 2|heal 14,hp 5
첫 기도|pray|holy|holy 3/matk 2|holy 14,mreg 1.5
성스러운 책|rune|holy|int 3/vit 3|int 9,vit 7
축복받은 옷|armor|holy|mdef 3/def 3|mdef 12,def 8
메이스 수련|fist|earth|basic 3/matk 2|basic 14,matk 4
맑은 우물|drop|ice|mp 3/mpc 1.5|mp 10,mpc 8
흔들림 없는 믿음|temple|holy|hp 2/take .6|take 4,hp 6
갈라지는 땅|crack|earth|earth 3/area 2.5|earth 14,area 6
빛의 화살|gem|holy|holy 3/one 2.5|holy 12,one 8
새벽 종소리|note|holy|aDef .6/heal 3|aDef 6,heal 8
언데드의 천적|cross|holy|und 4/holy 3|und 25,holy 8
성역|temple|holy|area 2.5/holy 3|holy 12,area 10
천사의 날개|wing|holy|heal 3/mv 3|heal 14,mv 12
순교자의 피|drop|blood|low 3/heal 3|low 14,kheal 5
바위 주먹|fist|earth|earth 3/stunC .8|earth 12,stunC 5
심판의 망치|burst|bolt|bolt 3/boss 2.5|bolt 12,boss 10
깨어나는 생명|leaf|wind|regen .3/heal 3|regen 2,heal 8
모두를 위한 노래|note|heart|aAtk .5/mp 3|aAtk 5,mp 6
빛의 갑주|shield|holy|def 3/hp 2|def 14,takeM 5
고요한 시간|clock|arc|cost .5/mpc 1.5|cost 5,mpc 6
성검의 기억|holysword|steel|steel 3/crit .8|steel 12,crit 4
별의 심판|star|holy|skill 2.5/holy 3|skill 10,cd 12
달빛 순례|boot|wind|mv 3/eva .5|mv 14,eva 4
은총의 샘|plus|heart|pot 5/regen .3|pot 30,regen 1.2`, k: `
피로 드리는 기도|drop|blood|hpCast 1,heal 35
성기사|holysword|steel|m2a 60,def 25,rng -1
침묵의 서약|cross|dark|skill 35,heal -50
모두의 방패|shield|holy|aDef 14,aAtk 5,skill -20
빛에 바친 몸|temple|holy|holy 45,def -30
다시 일어서는 자|heart|holy|last 1,regen 1.5,matk -10` }
};
const WEB_L = { i: 'inf', p: 'pike', c: 'cav', a: 'arc', m: 'mage', h: 'priest' }, WEB_KEY = Object.fromEntries(Object.entries(WEB_L).map(([l, k]) => [k, l]));
const wParse = s => Object.fromEntries(s.split(',').map(p => { const [k, v] = p.trim().split(' '); return [k, +v]; }));
const webFmt = e => Object.keys(e).map(k => { const [a, b] = WK[k], v = e[k]; return !b && !/[±∓]/.test(a) ? a : a.replace('±', v < 0 ? '-' : '+').replace('∓', v < 0 ? '+' : '-') + +Math.abs(v).toFixed(1) + b; });
let _web = null;
function webMap() {      // 별과 이음줄을 자리에 놓는다. 늘 같은 모양이 나온다(난수를 쓰지 않는다)
  if (_web) return _web; const N = {}, E = [], add = (id, o) => { N[id] = Object.assign({ id, to: [] }, o); return id; }, tie = (a, b) => { if (a === b || N[a].to.includes(b)) return; N[a].to.push(b); N[b].to.push(a); E.push([a, b]); }, rad = d => d * Math.PI / 180;
  const at = (a, r) => ({ x: Math.cos(rad(a)) * r, y: Math.sin(rad(a)) * r }), keys = Object.keys(WEB_L), road = { 1: [], 2: [], 3: [] };
  keys.forEach((L, si) => {
    const cls = WEB_L[L], S = WEB_SRC[cls], A = si * 60 - 90; let tn = 0; const cl = S.c.trim().split('\n').map(l => l.split('|')), ks = S.k.trim().split('\n').map(l => l.split('|'));
    const way = (a, r) => { const k = S.stat[tn % S.stat.length]; return add(L + '.t.' + tn++, Object.assign({ t: 't', cls, e: { [k]: 3 }, name: STAT_NAME[k] }, at(A + a, r))); }, line = (from, to, a, rs) => { let p = from; rs.forEach((r, i) => { const q = way(Array.isArray(a) ? a[0] + (a[1] - a[0]) * (i + 1) / (rs.length + 1) : a, r); tie(p, q); p = q; }); if (to) tie(p, to); return p; };
    add(L + '.0', Object.assign({ t: 'o', cls, e: {}, name: S.nm }, at(A, 330)));
    const ring = (n, r, as) => as.map(a => { const id = way(a, r); road[n].push(id); return [a, id]; }), r1 = ring(1, 700, [-30, -20, -10, 0, 10, 20]), r2 = ring(2, 1400, [-30, -22.5, -15, -7.5, 0, 7.5, 15, 22.5]), r3 = ring(3, 2150, [-30, -24, -18, -12, -6, 0, 6, 12, 18, 24]);
    const near = (R, a) => R.reduce((p, q) => Math.abs(q[0] - a) < Math.abs(p[0] - a) ? q : p)[1];
    line(L + '.0', near(r1, 0), 0, [450, 575]); line(near(r1, 0), near(r2, 0), 0, [870, 1045, 1220]); line(near(r2, 0), near(r3, 0), 0, [1590, 1775, 1960]); line(near(r1, -30), near(r2, -30), -30, [930, 1165]); line(near(r2, -30), near(r3, -30), -30, [1650, 1900]);
    for (const s of [-1, 1]) line(near(r2, 22.5 * s), near(r3, 24 * s), [26.2 * s, 26.6 * s], [1650, 1900]);
    // 별자리: 바퀴·부채·마름모·물결 모양을 돌아가며 쓴다
    const spots = [[-10, 890, 1], [10, 890, 1], [-20, 890, 1], [20, 890, 1], [-7.7, 1200, 2], [7.7, 1200, 2], [-15.3, 1200, 2], [15.3, 1200, 2], [-23, 1195, 2], [23, 1195, 2], [-7, 1610, 2], [7, 1610, 2], [-14.2, 1615, 2], [14.2, 1615, 2], [-21, 1610, 2], [21, 1610, 2], [-5.4, 1925, 3], [5.4, 1925, 3], [-11.4, 1925, 3], [11.4, 1925, 3], [-17.4, 1925, 3], [17.4, 1925, 3], [-23, 1925, 3], [23, 1925, 3]], gate = [];
    cl.forEach((q, i) => {
      const [a, r, ri] = spots[i], [name, ic, el, small, big] = q, C = at(A + a, r), R = [r1, r2, r3][ri - 1], rr = [700, 1400, 2150][ri - 1], base = near(R, a), into = Math.atan2(N[base].y - C.y, N[base].x - C.x), sm = small.split('/').map(wParse), id = n => L + '.' + (i + 1) + '.' + n, put = (n, ang, d, big2) => add(id(n), Object.assign({ t: big2 ? 'n' : 's', cls, c: i, ic, el, name: big2 ? name : name + '의 별', e: big2 ? wParse(big) : sm[n % sm.length] }, { x: C.x + Math.cos(into + ang) * d, y: C.y + Math.sin(into + ang) * d }));
      const sh = (i + si) % 4, D = r === 890 ? 50 : 60;
      if (sh === 0) { for (let n = 0; n < 6; n++) { put(n, n * Math.PI / 3, D); if (n) tie(id(n - 1), id(n)); } tie(id(5), id(0)); put(6, 0, 0, 1); tie(id(3), id(6)); }
      else if (sh === 1) { put(0, 0, D); for (let n = 1; n < 6; n++) put(n, (n % 2 ? 1 : -1) * (.75 + .75 * ((n - 1) >> 1)), D); tie(id(0), id(1)); tie(id(0), id(2)); tie(id(1), id(3)); tie(id(2), id(4)); tie(id(3), id(5)); put(6, Math.PI, D * .95, 1); tie(id(5), id(6)); tie(id(4), id(6)); }
      else if (sh === 2) { put(0, 0, D); put(1, 1.57, D * .62); put(2, -1.57, D * .62); put(3, 0, 0); put(4, 2.5, D); put(5, -2.5, D); put(6, Math.PI, D * .85, 1); tie(id(0), id(1)); tie(id(0), id(2)); tie(id(0), id(3)); tie(id(1), id(4)); tie(id(2), id(5)); tie(id(3), id(6)); tie(id(4), id(6)); tie(id(5), id(6)); }
      else { for (let n = 0; n < 6; n++) { put(n, n * 1.02, D * (1 - n * .1)); if (n) tie(id(n - 1), id(n)); } put(6, 0, 0, 1); tie(id(5), id(6)); }
      tie(base, id(0)); gate.push(id);
    });
    [[0, 4], [1, 5], [2, 6], [3, 7], [10, 16], [11, 17], [12, 18], [13, 19], [14, 20], [15, 21]].forEach(([a, b]) => { const far = [1, 2, 3, 4, 5].map(n => [gate[a](n), gate[b]]).map(([p, g]) => [p, [1, 2, 3, 4, 5].map(g).reduce((u, v) => Math.hypot(N[p].x - N[u].x, N[p].y - N[u].y) < Math.hypot(N[p].x - N[v].x, N[p].y - N[v].y) ? u : v)]).reduce((u, v) => Math.hypot(N[u[0]].x - N[u[1]].x, N[u[0]].y - N[u[1]].y) < Math.hypot(N[v[0]].x - N[v[1]].x, N[v[0]].y - N[v[1]].y) ? u : v); tie(far[0], far[1]); });      // 안쪽 별자리와 바깥 별자리를 잇는 샛길
    ks.forEach((q, i) => { const a = [-4.5, 4.5, -13.5, 13.5, -22.5, 22.5][i], p = line(near(r3, a), null, a, [2300, 2430]), k = add(L + '.k.' + i, Object.assign({ t: 'k', cls, ic: q[1], el: q[2], name: q[0], e: wParse(q[3]) }, at(A + a, 2590))); tie(p, k); });
  });
  for (const n in road) road[n].forEach((id, i, a) => tie(id, a[(i + 1) % a.length]));
  const H = keys.map((L, i) => add('o.' + i, Object.assign({ t: 's', cls: '', name: '여명의 별', ic: 'star', el: 'holy', e: [{ hp: 2 }, { atk: 2, matk: 2 }, { def: 3 }, { hp: 2 }, { atk: 2, matk: 2 }, { mdef: 3 }][i] }, at(i * 60 - 90, 110)))); H.forEach((id, i) => { tie(id, H[(i + 1) % 6]); const g = add('o.g' + i, Object.assign({ t: 't', cls: '', name: '체력', e: { vit: 3 } }, at(i * 60 - 90, 215))); tie(id, g); tie(g, keys[i] + '.0'); });
  add('o.c', { t: 'n', cls: '', name: '여명의 심장', ic: 'star', el: 'holy', x: 0, y: 0, e: { tick: 4, atk: 5, matk: 5, hp: 5 } }); tie('o.0', 'o.c'); tie('o.3', 'o.c');
  return _web = { N, E, L: Object.values(N) };
}
const webHome = c => WEB_KEY[c.cls] + '.0';
const WEB_BOSS = 2;      // 시나리오를 처음 이길 때마다 받는 별
function webAll(c, s) { s = s || G.s; return Math.max(0, c.lv - 1) + WEB_BOSS * Object.keys((s && s.flags) || {}).filter(k => /^s\d+$/.test(k) && s.flags[k]).length; }
const webLeft = c => webAll(c) - (c.web ? c.web.length : 0);
function webClean(c, s) {      // 저장을 읽을 때: 없는 별, 시작 별과 끊긴 별, 가진 점수를 넘는 별은 버린다
  const M = webMap().N, want = new Set((Array.isArray(c.web) ? c.web : []).filter(k => M[k] && M[k].t !== 'o')), out = [], q = [webHome(c)], cap = webAll(c, s); for (let i = 0; i < q.length && out.length < cap; i++) for (const k of M[q[i]].to) if (want.delete(k)) { out.push(k); q.push(k); if (out.length >= cap) break; } c.web = out;
}
function webPath(c, id) {      // 켜진 별들에서 그 별까지 가장 짧은 길(켤 순서대로)
  const M = webMap().N, on = new Set(c.web || []); on.add(webHome(c)); if (!M[id] || on.has(id) || M[id].t === 'o') return []; const prev = new Map([[id, null]]), q = [id];
  for (let i = 0; i < q.length; i++) for (const k of M[q[i]].to) { if (on.has(k)) { const out = []; let p = q[i]; while (p) { out.push(p); p = prev.get(p); } return out; } if (!prev.has(k) && M[k].t !== 'o') { prev.set(k, q[i]); q.push(k); } } return [];
}
function webTake(c, id) { const p = webPath(c, id); if (!p.length || p.length > webLeft(c)) return 0; c.web = (c.web || []).concat(p); return p.length; }
function webDrops(c, id) {      // 이 별을 끄면 함께 끊기는 별들
  const M = webMap().N, on = new Set(c.web || []); if (!on.delete(id)) return []; const q = [webHome(c)], ok = new Set(q); for (let i = 0; i < q.length; i++) for (const k of M[q[i]].to) if (on.has(k) && !ok.has(k)) { ok.add(k); q.push(k); } return [id].concat([...on].filter(k => !ok.has(k)));
}
const webFee = c => 20 + c.lv * c.lv;      // 별 하나를 끄는 값
/* 추천대로: 직업마다 정한 별자리와 운명의 별을 차례로 잇는다. (번호는 WEB_SRC 의 줄 번호) */
const WEB_REC = { inf: [2, 1, 5, 7, 6, 10, 9, 3, 15, 13, 19, 23, 20, 16, 17, 14, 22, 24], pike: [1, 2, 6, 7, 5, 3, 9, 15, 13, 23, 20, 16, 12, 19, 14, 22, 21], cav: [2, 1, 3, 7, 5, 4, 8, 10, 12, 11, 13, 16, 24, 15, 20, 17, 18, 21], arc: [1, 2, 7, 10, 9, 3, 6, 11, 12, 13, 18, 19, 20, 24, 14, 15], mage: [6, 1, 5, 9, 7, 2, 4, 8, 11, 16, 13, 19, 21, 22, 24, 18, 20], priest: [1, 2, 3, 9, 7, 5, 10, 4, 12, 19, 17, 18, 22, 11, 20, 13, 16] };
function webAuto(c) { let n = 0; const L = WEB_KEY[c.cls]; for (const i of WEB_REC[c.cls]) { if (webLeft(c) < 1) return n; const id = L + '.' + i + '.6', p = webPath(c, id); if (!p.length) continue; if (p.length <= webLeft(c)) n += webTake(c, id); else { for (const k of p.slice(0, webLeft(c))) { c.web = (c.web || []).concat(k); n++; } return n; } }
  const M = webMap().N; for (let i = 0; i < (c.web || []).length && webLeft(c) > 0; i++) for (const k of M[c.web[i]].to) if (webLeft(c) > 0 && (M[k].t === 's' || M[k].t === 'n') && M[k].cls === c.cls && !c.web.includes(k)) { c.web = c.web.concat(k); n++; }      // 남으면 이웃한 별부터
  return n;
}
const _webE = new WeakMap(), W0 = {};
function webSum(c) {      // 켠 별을 모두 더한 것. 배열이 바뀔 때만 다시 센다
  if (!c || !c.web || !c.web.length) return W0; const m = _webE.get(c.web); if (m) return m; const M = webMap().N, o = {}; for (const id of c.web) { const e = M[id] && M[id].e; for (const k in e) o[k] = (o[k] || 0) + e[k]; } _webE.set(c.web, o); return o;
}
const webOf = u => (u && u.c ? webSum(u.c) : W0), wv = (u, k) => webOf(u)[k] || 0;
const atkCost = u => Math.max(10, Math.round(ATK_COST * (1 - wv(u, 'bfree') / 100)));      // 평타에 드는 틱
function webAura(k) { let n = 0; for (const u of W.units) if (u.kind === 'cmd' && !u.dead) n += wv(u, k); return n; }
