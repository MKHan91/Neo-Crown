/* ================= 06b story · 이야기: 대본, 배경, 대화 장면 =================
   줄 하나가 대사 하나다.  '|글' 해설 · 'hero.sad|글' 인물.표정 · 'girl.sad?|글' 이름을 ??? 로 · '=이름|글' 그림 없는 목소리
   '@room' 배경 바꾸기 · '@' 배경 없이 지금 지도 위에서 · '!evo2' 효과음 · '%uni' 교복으로, '%gear' 지금 차림으로
   {siel?소녀가:소년이} 는 그 동료의 성별을 따른다 (여자:남자). {n} 주인공 이름, {n은} {n이} {n을} {n아} 는 받침에 맞춰 바뀐다. {무기를} 은 주인공이 든 무기. */
const CAST = {      // 이야기마다 만나는 동료. 주인공과 직업이 겹치면 alt 로 바뀐다
  girl: { name: '리에나', cls: () => 'priest', ch: 1 },
  kai: { name: '카이', cls: m => m.cls === 'pike' ? 'cav' : 'pike', ch: 2 },
  fin: { name: '핀', cls: m => m.cls === 'arc' ? 'inf' : 'arc', ch: 3 },
  noa: { name: '노아', cls: m => m.cls === 'mage' ? 'inf' : 'mage', ch: 4 },
  leon: { name: '레온', cls: m => m.cls === 'cav' || m.cls === 'pike' ? 'inf' : 'cav', ch: 5 },
  siel: { name: '시엘', cls: m => m.cls === 'priest' ? 'inf' : 'priest', ch: 6 },
};
function storyJoin(who, quiet) {      // 새 동료는 주인공의 레벨과 상관없이 레벨 1에서 시작한다
  const s = G.s, d = CAST[who]; if (s.cmd.length >= ROSTER || s.cmd.some(c => c.who === who)) return null;
  const c = freshCmd(d.name, d.cls(s.cmd[0]), 1); c.who = who; c.sex = SEX_OF(c.cls); joinParty(c);
  if (!quiet) uiBanner(josa(d.name, '이', '가') + ' 동료가 되었다!', CLASSES[c.cls].name + ' · Lv.1'); uiLog(josa(d.name, '이', '가') + ' 동료가 되었습니다. (' + CLASSES[c.cls].name + ' Lv.1)', 'gold'); sfx('level'); return c;
}
function storyMeet(who) { const c = storyJoin(who, true); if (c) sexWin(c, null, josa(c.name, '이', '가') + ' 동료가 되었다!'); }      // 먼저 합류시키고 모습을 묻는다: 묻는 사이에 창을 닫아도 동료를 잃지 않게
const storySex = who => { if (!CAST[who]) return undefined; const c = G.s.cmd.find(x => x.who === who); return c ? c.sex : SEX_OF(CAST[who].cls(G.s.cmd[0])); };
const talkName = (who, sex) => who + (who === 'girl' ? (sex === 'm' ? 'm' : '') : (sex === 'f' ? 'f' : ''));      // 큰 인물 그림의 이름
const inTown = () => W.mode === 'town', inField = () => W.mode === 'field';
/* when: 여기까지 왔나 · at: 어디서 나오나. pre_ 는 보스전이 열리는 순간 scnBegin 이 부른다 */
const STORY = [
  {
    id: 'pro', title: '프롤로그 · 새벽 두 시', bgm: 'dark', when: () => true, after: () => storyMeet('girl'), lines: [
      '%uni', '@room', '|새벽 두 시. 방 안에 켜진 것은 모니터 하나뿐이다.',
      'hero.sad|오늘 발표, 또 망쳤다. 이름이 불리는 순간 목소리가 안 나왔어.',
      'hero.sad|짝이 대신 읽어 줬는데… 고맙다는 말도 못 했고.',
      '|{n은} 열일곱, 고등학교 2학년. 교실에서는 없는 사람처럼 지내고, 게임 속에서만 용감하다.',
      'hero.smile|그래도 여기서는 내가 용사니까. NeoCrown, 이어하기.',
      '|그때, 한 번도 본 적 없는 소녀가 화면 속에서 고개를 들었다.',
      'girl.sad?|…들리나요? 제발, 누구라도.',
      'hero.wow|뭐지? 새 이벤트인가?',
      'girl.sad?|이쪽의 밤이 끝나지 않아요. 왕관이 당신을 골랐어요. 손을, 잡아 주세요.',
      'hero.scared|어? 잠깐만. 화면이 왜… 으, 으아아악!',
      '!evo1', '@warp', '|빛이 방을 삼켰다.',
      '!evo2', '@temple', '|차가운 돌바닥. 낯선 하늘에는 별만 가득하다.',
      'girl.wow?|…됐다. 정말로 됐어!',
      'hero.scared|누, 누구세요? 여기 어디예요?',
      'girl.smile|저는 리에나. 해오름 신전의 견습 신관이에요. 그쪽을 부른 사람이고요.',
      'girl.sad|여기는 백 년째 해가 뜨지 않는 땅이에요. 칠흑의 군주가 시간을 붙들어 버렸거든요.',
      'girl.calm|멈춘 시간을 다시 움직일 수 있는 건, 새벽의 왕관 네오크라운이 고른 용사뿐이에요.',
      'hero.scared|사람 잘못 고르셨어요. 저 그런 거 아니에요. 발표도 못 하는데요.',
      'girl.wow|발표…? 그건 어떤 마물인가요?',
      'hero.shut|…비슷한 거예요.',
      'girl.sad|미안해요. 묻지도 않고 불러서. 밤이 끝나면 돌아가는 문이 열려요. 그때까지는 제가 꼭 지킬게요.',
      'hero.calm|…그쪽은 안 무서워요?',
      'girl.smile|무서워요. 저도 열일곱이거든요. 그러니까 둘이면 조금 낫지 않을까요?',
      '|웃고 있는 그 애의 손이 떨리고 있었다. {n은} 그걸 봐 버렸다.',
      'hero.shut|…마을까지만요. 일단, 마을까지만 같이 갈게요.',
      '%gear', '!swap', '|발치에 놓인 {무기를} 집어 들자, 교복이 낯선 여행복으로 바뀌었다.',
    ]
  },
  {
    id: 'first', title: '제1장 · 겁쟁이 용사', when: s => !!s.seen.meadow, at: inField, after: () => zoneTips(W.map.id), lines: [
      '@', 'hero.scared|저기요. 저 초록색 거… 움직이는데요.',
      'girl.smile|말랑이예요. 이 근처에서 제일 약한 마물이고요.',
      'hero.scared|방금 눈이 마주쳤어요. 어떡해요.',
      'girl.calm|용사님, 숨부터 쉬어요. 이쪽 세계의 싸움은 번갈아 움직여요. 우리 차례에는 저쪽도 기다려 준답니다.',
      'hero.wow|…기다려 준다고요?',
      'girl.smile|네. 그러니까 서두르지 않아도 돼요. 겁이 나면, 겁나는 만큼 오래 생각하면 되는 거예요.',
      'hero.calm|오래 생각하는 거라면… 그건, 나도 할 수 있을지도.',
    ]
  },
  {
    id: 'win1', title: '제1장 · 첫 승리', when: s => s.kills > 0, at: inField, lines: [
      '@', 'hero.wow|…이겼어?',
      'girl.joy|이겼어요, 용사님!',
      '|손이 아직도 떨린다. 그런데 이상하게, 웃음이 났다.',
      'hero.smile|게임에서는 백 번도 넘게 해 본 건데. 진짜로는 심장이 이렇게 뛰는구나.',
      'girl.calm|무서워서요? 아니면 신나서요?',
      'hero.blush|…둘 다요. 저기, 저 언덕 너머에는 뭐가 있어요?',
      'girl.wow|어라. 마을까지만 가신다던 분이.',
      'hero.blush|아, 아니 그냥! 궁금해서요.',
      '|그게 모험심이라는 것을, {n은} 아직 몰랐다.',
    ]
  },
  {
    id: 'pre_s0', title: '제1장 · 초원의 폭군', bgm: 'boss', when: s => !!s.flags.s0, lines: [
      '@', '*slimelord|뿌우우우우!',
      'hero.scared|저거… 말랑이라면서요. 제일 약하다면서요!',
      'girl.wow|저, 저렇게 큰 건 저도 처음 봐요!',
      '|땅이 울렸다. 집채만 한 말랑이가 천천히 이쪽으로 굴러오고 있었다.',
      'hero.sad|돌아갈까요. …아니, 뒤는 마을이구나.',
      'girl.brave|제가 옆에 있을게요. 넘어지면 일으켜 드릴게요.',
      'hero.brave|…그럼, 넘어질 때까지는 해 볼게요.',
    ]
  },
  {
    id: 'post_s0', title: '제1장 · 끈적한 승리', bgm: 'town', when: s => !!s.flags.s0, at: inTown, lines: [
      '@camp', '|둘은 온몸이 끈적끈적했다. 아무도 먼저 말을 꺼내지 못하다가, 동시에 웃음이 터졌다.',
      'girl.joy|용사님 머리에 아직 붙어 있어요!',
      'hero.joy|리에나 씨도요! 소매 봐요, 소매.',
      'hero.calm|…이상해요. 무서웠는데, 지금은 또 하라면 할 수 있을 것 같아요.',
      'girl.smile|그런 걸 뭐라고 하는지 아세요?',
      'hero.wow|뭐라고 하는데요?',
      'girl.smile|저도 몰라요. 그래도 좋은 말일 거예요.',
      '|동쪽 숲으로 가는 길이 열려 있었다.',
    ]
  },
  {
    id: 'tier2', title: '제1장 · 한 걸음', when: s => s.cmd[0].tier >= 2, at: inTown, lines: [
      '@', 'trainer.calm|자세가 잡혔군. 처음 왔을 때는 무기를 거꾸로 들고 있더니.',
      'hero.blush|그건… 비밀로 해 주세요.',
      'trainer.calm|하나만 묻지. 아직도 무섭나?',
      'hero.sad|네. 매번요.',
      'trainer.smile|좋아. 무섭지 않다는 녀석이 제일 먼저 쓰러지는 법이다.',
      'trainer.calm|무서운 채로 한 걸음 나가는 것. 그걸 용기라고 부르는 거다. 넌 이미 하고 있어.',
    ]
  },
  {
    id: 'kai', title: '제2장 · 숲의 친구', when: s => !!s.seen.forest, at: inField, after: () => storyMeet('kai'), lines: [
      '@grove', '|숲 안쪽에서 비명이 들렸다. 아니, 자세히 들으니 웃음소리였다.',
      'kai.joy?|어이, 거기 둘! 뛰어! 뒤에 고블린이, 하하, 엄청 많아!',
      'hero.scared|왜 웃으면서 도망쳐요?!',
      'kai.joy?|울면서 뛰면 숨차잖아!',
      '|셋은 한참을 달렸다. 덤불에 처박히고 나서야 발소리가 멀어졌다.',
      'kai.smile|살았다. 나는 카이. 용병 지망생이고 열일곱. 너는?',
      'hero.calm|{n}… 이에요. 저도 열일곱.',
      'kai.joy|동갑이네! 그럼 말 놔. 친구 하자.',
      'hero.wow|…친구가, 그렇게 쉽게 돼?',
      'kai.wow|그럼 어렵게 해야 돼?',
      'girl.smile|맞는 말인데요, 그거.',
      'hero.blush|…그럼, 잘 부탁해. 카이.',
      '|누군가를 친구라고 불러 본 것은 아주 오랜만이었다.',
    ]
  },
  {
    id: 'pre_s1', title: '제2장 · 숲의 족장', bgm: 'boss', when: s => !!s.flags.s1, lines: [
      '@', '*gobchief|크륵. 작은 것들이 또 왔다. 뜯어 먹을 것도 없겠군.',
      'hero.scared|크, 크다….',
      'kai.smile|야, 너 다리 떨린다.',
      'hero.sad|너도 떨고 있잖아.',
      'kai.joy|나는 몸 푸는 거고!',
      'girl.brave|두 사람 뒤에는 제가 있어요. 다쳐도 몇 번이고 고쳐 드릴게요.',
      'hero.brave|…내가 앞에 설게.',
    ]
  },
  {
    id: 'post_s1', title: '제2장 · 모닥불', bgm: 'town', when: s => !!s.flags.s1, at: inTown, lines: [
      '@camp', '|그날 밤, 셋은 모닥불 앞에서 딱딱한 빵을 나눠 먹었다.',
      'kai.calm|아까 족장이 나한테 휘두를 때 말이야. 너 왜 뛰어들었어?',
      'hero.calm|몰라. 생각하기 전에 몸이 나갔어.',
      'kai.sad|바보냐. 죽을 뻔했잖아.',
      'hero.calm|친구라며.',
      '|카이는 한참 말이 없었다.',
      'kai.shut|…나, 원래 있던 용병단에서 도망쳤어. 무서워서. 그 뒤로 웃는 연습만 했지. 안 무서운 척하려고.',
      'hero.smile|나는 도망 안 쳐 본 적이 없는데.',
      'kai.joy|푸하하! 그럼 우리 둘 다, 이제부터네.',
      'girl.smile|두 분, 얼굴이 빨개요.',
      'kai.blush|불 때문이거든!',
    ]
  },
  {
    id: 'fin', title: '제3장 · 어둠 속의 화살', when: s => !!s.seen.mine, at: inField, after: () => storyMeet('fin'), lines: [
      '@tunnel', '|갱도 안쪽에서 무언가 날아와, {n의} 귀 옆 기둥에 꽂혔다. 화살이었다.',
      'fin.calm?|움직이지 마. 네 어깨에 동굴박쥐가 앉아 있었어.',
      'hero.scared|어, 어, 어깨에요?!',
      'fin.smile?|지금은 없어. 화살이 데려갔으니까.',
      'kai.wow|이 어둠 속에서 그게 보여?',
      'fin.calm|나는 핀. 여기서 태어났거든. 불이 없으면 귀로 봐.',
      'fin.sad|이 갱도에 할아버지가 계셔. 백 년째 길을 지키는 바보 기사.',
      'girl.sad|…망령 기사가, 할아버지라고요?',
      'fin.calm|할아버지의 할아버지의, 뭐 그쯤. 이제 그만 쉬게 해 드리고 싶어. 나 혼자서는 못 하겠더라.',
      'hero.calm|혼자서 못 하겠다는 말, 나도 이제야 할 줄 알게 됐는데.',
      'hero.smile|같이 가요. 우리도 잘 못 하지만, 여럿이거든요.',
      'fin.smile|…여럿이라. 그거, 듣기 좋네.',
    ]
  },
  {
    id: 'pre_s2', title: '제3장 · 도망친 기사', bgm: 'boss', when: s => !!s.flags.s2, lines: [
      '@', '*wraith|돌아가라. 이 길을 지키지 못한 자는 나 하나로 족하다.',
      'girl.sad|백 년 전, 이 길을 맡았던 기사예요. 군주가 쳐들어온 날 단 한 번 도망쳤고… 그 밤부터 해가 뜨지 않았대요.',
      '*wraith|그렇다. 나는 도망쳤다. 그리고 백 년을 같은 자리에 서 있다.',
      'hero.sad|…그 기분, 알 것 같아요. 저도 맨날 도망쳤으니까. 교실에서도, 사람들한테서도.',
      '*wraith|그렇다면 어째서 여기 서 있느냐.',
      'hero.brave|이번에는 뒤에 친구들이 있어서요.',
      'fin.brave|할아버지. 제가 모시러 왔어요.',
      '*wraith|…보여 다오. 네가 물러서지 않는 것을.',
    ]
  },
  {
    id: 'post_s2', title: '제3장 · 떨리는 목소리', bgm: 'town', when: s => !!s.flags.s2, at: inTown, lines: [
      '@temple', '|기사는 쓰러지며 투구를 벗었다. 그 안의 얼굴은 웃고 있었다.',
      '=망령 기사|한 번 도망쳤다고, 영원히 겁쟁이인 것은 아니었구나. 고맙다, 소년.',
      '|일행은 그의 검을 해오름 신전 뜰에 묻어 주었다.',
      'fin.cry|…푹 주무세요. 길은, 제가 볼게요.',
      'hero.calm|나, 돌아가면 발표 다시 해 보려고. 목소리가 떨려도.',
      'girl.smile|발표라는 마물, 이번에는 이길 수 있겠네요.',
      'hero.smile|응. 용기가 안 무서운 게 아니라는 거, 이제 알겠어.',
      'girl.sad|…돌아가면, 이요.',
      'hero.wow|어?',
      'girl.smile|아무것도 아니에요. 얼른 가요, 용사님!',
    ]
  },
  {
    id: 'noa', title: '제4장 · 거꾸로 매달린 마법사', when: s => !!s.seen.marsh, at: inField, after: () => storyMeet('noa'), lines: [
      '@snare', '|안개 속 나무에 누군가 거꾸로 매달려 있었다. 책을 읽으면서.',
      'noa.calm?|아, 마침 잘 왔어. 다음 장 좀 넘겨 줄래? 손이 안 닿아서.',
      'hero.wow|…내려 달라는 게 먼저 아니에요?',
      'noa.smile?|덫에 걸린 지 이틀째야. 급한 순서대로 하는 거지.',
      'kai.joy|나 얘 마음에 들어.',
      'noa.calm|노아야. 습지 마녀의 하나뿐인 제자. 선생님은 백 년의 밤에 홀려서, 이제 나를 못 알아보시지만.',
      'girl.sad|혼자서 선생님을 되돌릴 방법을 찾고 있었던 거예요?',
      'noa.sad|책에는 없더라. 삼천 권을 봤는데.',
      'noa.calm|그래서 결론을 냈어. 답이 책에 없으면, 밖에 있는 거야. 너희를 따라가 볼래.',
      'hero.smile|우리도 답은 없는데.',
      'noa.smile|괜찮아. 같이 찾으면 색인이 두 배로 빨라지거든.',
    ]
  },
  {
    id: 'pre_s3', title: '제4장 · 안개 속의 목소리', bgm: 'boss', when: s => !!s.flags.s3, lines: [
      '@', '*marshlord|보인다… 너희가 가장 무서워하는 것이.',
      '%uni', '@fog', '|안개가 교실이 되었다. 모두가 {n을} 보고 있다. 목소리가 나오지 않는다.',
      'hero.scared|또… 이거야.',
      '=리에나의 목소리|용사님! 어디 있어요? 안 보여요…!',
      '|그 애의 목소리가 멀어진다. 떨고 있다. 신전에서 처음 본, 그 손처럼.',
      'hero.brave|리에나! 나 여기 있어!',
      '%gear', '@', '!evo2', '|살면서 낸 가장 큰 목소리였다. 안개가 갈라졌다.',
      'girl.cry|…찾았다.',
      'kai.joy|둘이 손은 언제까지 잡고 있을 건데? 저 녀석 화났어!',
      'hero.blush|아, 앗!',
    ]
  },
  {
    id: 'post_s3', title: '제4장 · 이름', bgm: 'town', when: s => !!s.flags.s3, at: inTown, lines: [
      '@camp', '|늪을 벗어난 밤. 카이는 일찌감치 코를 골았다.',
      'hero.calm|안개 속에서, 뭐 봤어?',
      'girl.sad|빈 신전요. 저 혼자 남은. 스승님도 친구들도 모두 밤에 삼켜졌거든요.',
      'girl.calm|그래서 그날 빌었어요. 누구라도 좋으니 와 달라고.',
      'hero.sad|그런데 온 게 나라서, 실망했지.',
      'girl.calm|네. 조금.',
      'hero.wow|…진짜로?',
      'girl.joy|처음 사흘만요.',
      'girl.blush|지금은 그쪽이라서 다행이라고 생각해요. …{n아}.',
      'hero.blush|방금, 이름 불렀어.',
      'girl.blush|동갑인데 안 돼? 말도 놓을래.',
      'hero.blush|돼. 완전 돼.',
      '|둘은 오래 별을 보았다. 심장이 뛰었지만, 이번에는 무서워서가 아니었다.',
    ]
  },
  {
    id: 'citadel', title: '제5장 · 돌아가는 문', bgm: 'dark', when: s => !!s.seen.citadel, at: inField, lines: [
      '@', 'girl.sad|할 말이 있어. 군주를 쓰러뜨리면 시간이 다시 흐르고, 문이 열려. 네가 돌아갈 수 있는 문이, 딱 한 번.',
      'hero.sad|…너는?',
      'girl.smile|나는 이쪽 사람이잖아.',
      'kai.shut|…나, 저쪽 망보고 올게.',
      'hero.shut|지금은 생각 안 할래. 같이 이기는 것만 생각할래.',
      'girl.smile|응. 그게 {n답}다.',
    ]
  },
  {
    id: 'leon', title: '제5장 · 창을 내린 기사', when: s => !!s.seen.citadel, at: inField, after: () => storyMeet('leon'), lines: [
      '@gate', '|성문 앞에 검은 갑옷의 {leon?소녀가:소년이} 서 있었다. 혼자였고, 창끝이 떨리고 있었다.',
      'leon.brave?|멈춰라! 더 다가오면… 다가오면, 찌른다!',
      'hero.calm|떨고 있네요.',
      'leon.sad?|…안 떤다.',
      'hero.smile|나도 매번 그렇게 말했는데. 안 떤다고.',
      '|긴 침묵 끝에, {leon?소녀는:소년은} 창을 내렸다.',
      'leon.sad|레온이다. 흑철 기사단의 막내. 어제, 마을에 불을 지르라는 명령을 받았다. 나는… 못 했다.',
      'kai.calm|잘했네.',
      'leon.wow|잘했다고? 명령을 어겼는데?',
      'kai.smile|나는 무서워서 도망쳤고, 너는 옳아서 멈춘 거잖아. 네가 나보다 낫다.',
      'girl.smile|갈 곳이 없으면, 우리랑 가요. 여기는 다들 어딘가에서 온 사람들이에요.',
      'leon.brave|…이번에는, 내가 고른 깃발 아래에서 싸우겠다.',
    ]
  },
  {
    id: 'pre_s4', title: '제5장 · 칠흑의 군주', bgm: 'boss', when: s => !!s.flags.s4, lines: [
      '@', '*darklord|또 용사인가. 떨고 있구나, 아이야.',
      'hero.sad|네. 떨려요.',
      '*darklord|나도 떨었다. 새벽이 오면 사랑하는 이가 떠날 운명이었지. 그래서 밤을 붙들었다. 멈춘 시간 속에서는 아무도 떠나지 않으니까.',
      'girl.sad|그래서, 백 년을….',
      '*darklord|해가 뜨면 너도 저 아이와 헤어진다. 무기를 내려놓아라. 이 밤 속에서 영원히 함께 있거라.',
      '|{n은} 리에나를 보았다. 그리고 고개를 저었다.',
      'hero.sad|헤어지는 거, 무서워요. 지금까지 중에 제일요.',
      'hero.brave|그래도 리에나한테 아침을 보여 주고 싶어요. 그 마음이 더 커요.',
      'girl.cry|{n아}….',
      'kai.smile|들었지, 아저씨? 우리 용사 원래 이래. 겁은 많은데, 안 비켜.',
      'hero.brave|가자. 다 같이!',
    ]
  },
  {
    id: 'end', title: '제5장 · 새벽', bgm: 'town', when: s => !!s.flags.s4, at: inTown, after: () => uiEnding(), lines: [
      '@dawn', '|백 년 만에, 지평선이 붉어졌다.',
      '=칠흑의 군주|따뜻하군…. 그 사람이 좋아하던 빛이다.',
      '|군주는 빛 속에서 천천히 흩어졌다.',
      'kai.cry|야, 이거 뭐야. 눈부셔서 눈물 나잖아.',
      'girl.wow|이게… 아침이구나.',
      '|신전 쪽 하늘에 문이 열렸다. 그 너머로, 모니터 불빛이 켜진 작은 방이 보였다.',
      'girl.cry|가야지. 발표, 해야 하잖아.',
      'hero.blush|리에나. 나, 너 좋아해. …목소리 안 떨렸지?',
      'girl.cry|떨렸어. 엄청.',
      'girl.blush|…나도, 좋아해.',
      '!boss', '|그때 문틀에 금이 갔다. 성채 아래에서 검은 바람이 새어 나왔다.',
      'girl.scared|심연…! 군주가 시간을 붙들어 막고 있던 게, 이거였어.',
      'kai.sad|지금 가면 문은 닫혀. 남으면, 언제 또 열릴지 몰라.',
      '|예전의 {n라}면 벌써 문으로 뛰어들었을 것이다.',
      'hero.smile|발표는 좀 늦는다고 해 둬야겠다.',
      'girl.wow|…뭐?',
      'hero.brave|처음에는 불려 왔지만, 이번에는 내가 고르는 거야. 나, 용사 할래.',
    ]
  },
  {
    id: 'siel', title: '제6장 · 심연의 등불지기', when: s => !!s.seen.abyss, at: inField, after: () => storyMeet('siel'), lines: [
      '@hall', '|끝없는 회랑에 작은 등불 하나가 떠 있었다. 등불 아래, 하얀 머리의 {siel?소녀가:소년이} 앉아 있었다.',
      'siel.calm?|손님이네요. 백 년 만이에요.',
      'hero.wow|여기서, 백 년을 혼자 있었어요?',
      'siel.smile|시엘이라고 해요. 이 불이 꺼지면 녹스가 깨어나거든요. 누군가는 지켜야 했어요.',
      'girl.sad|신전의 옛 기록에서 봤어요. 스스로 심연에 내려간 신관이 있었다고….',
      'siel.calm|그런데 이제 기름이 다 됐어요. 오늘이 마지막 밤이에요.',
      'siel.sad|무섭지는 않은데, 조금 아쉬워요. 아침을 못 보고 가는 게.',
      'hero.brave|그럼 보러 가요. 지키는 거 말고, 이번에는 끝내러.',
      'siel.wow|…끝낸다는 생각은, 한 번도 못 해 봤어요.',
      'kai.joy|우리 용사가 원래 그래. 겁은 제일 많으면서 말은 제일 커.',
      'siel.smile|좋아요. 등불은 두고 갈게요. 여러분이 더 밝으니까.',
    ]
  },
  {
    id: 'pre_s5', title: '제6장 · 밤을 먹는 자', bgm: 'boss', when: s => !!s.flags.s5, lines: [
      '@', '*nox|배가 고프다. 새벽을 다오.',
      'siel.scared|깨어났어요…! 군주도, 백 년의 밤도, 전부 저것이 꾼 꿈이었어요.',
      '*nox|어린 것. 네 두려움은 달구나. 처음 이 땅에 왔을 때부터 맡고 있었다.',
      'hero.calm|맞아. 나는 지금도 무서워.',
      'hero.brave|그런데 이상하지. 무서울 때마다 옆에 한 명씩 늘었어.',
      'girl.brave|하나.', 'kai.brave|둘.', 'siel.brave|…그리고, 저까지요.',
      'hero.brave|그러니까 이건 못 줘. 우리 아침이거든.',
    ]
  },
  {
    id: 'post_s5', title: '제6장 · 첫 번째 아침', bgm: 'town', when: s => !!s.flags.s5, at: inTown, lines: [
      '@dawn', '|녹스의 눈이 감기자, 심연의 천장이 갈라지며 빛이 쏟아졌다.',
      'siel.cry|이게… 아침이군요. 생각보다 훨씬, 눈부셔요.',
      'kai.smile|처음 보는 녀석은 다들 울더라. 나도 그랬고.',
      'girl.smile|{n이} 약속을 지켰네.',
      'hero.blush|혼자서는 하나도 못 지켰을 거야.',
      '|여럿이 나란히 앉아 해가 다 뜰 때까지 말없이 바라보았다.',
    ]
  },
  {
    id: 'epi', title: '에필로그 · 다녀와', bgm: 'town', when: s => s.q.i >= QUESTS.length, lines: [
      '@temple', '|심연의 마지막 틈이 닫히던 날, 문이 다시 열렸다. 이번에는 금 간 곳 하나 없이.',
      'kai.cry|가서 안 돌아오면 쫓아간다. 진짜로.',
      'hero.joy|너라면 그럴 것 같아.',
      'girl.smile|이거 가져가. 새벽의 왕관 조각. 양쪽에 하나씩 있으면 길이 이어진대.',
      'hero.smile|그럼 이건, 작별이 아니네.',
      'girl.blush|응. ‘다녀와’야.',
      '%uni', '!evo2', '@class', '|아침의 교실. 시계는 그날로부터 하루밖에 지나 있지 않았다.',
      '=선생님|다음 발표는… {n}.',
      '|심장이 뛴다. 손도 떨린다. 전부 그대로였다.',
      'hero.brave|네. 제가 하겠습니다.',
      '|그는 일어섰다. 무서운 채로, 한 걸음 앞으로.',
      '|주머니 속에서 작은 왕관 조각이 따뜻하게 빛났다.',
      '=리에나의 목소리|…들려? 이번 주말에, 데리러 갈게.',
      'hero.blush|응. 잘 들려.',
    ]
  },
];

/* ---------- 배경: 화면 크기에 맞춰 코드로 그린다. u = 짧은 변의 1% ---------- */
function bgSky(g, w, h, cols, stars) {
  const gr = g.createLinearGradient(0, 0, 0, h); cols.forEach(([t, c]) => gr.addColorStop(t, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = mulberry32(77), u = Math.min(w, h) / 100;
  for (let i = 0; i < (stars || 0); i++) { g.globalAlpha = .3 + r() * .7; g.fillStyle = r() < .3 ? '#ffe9a0' : '#ffffff'; const k = (.15 + r() * .35) * u; sEll(g, r() * w, r() * h * .55, k, k); g.fill(); } g.globalAlpha = 1;
}
function bgCircle(g, x, y, rx, ry, col, lw) {      // 소환진
  g.save(); g.strokeStyle = col; g.lineWidth = lw;
  for (const k of [1, .86, .5]) { g.beginPath(); g.ellipse(x, y, rx * k, ry * k, 0, 0, 6.2832); g.stroke(); }
  for (const a0 of [0, 1.0472]) { g.beginPath(); for (let i = 0; i <= 3; i++) { const a = a0 + i * 2.0944; g.lineTo(x + Math.cos(a) * rx * .86, y + Math.sin(a) * ry * .86); } g.stroke(); }
  g.restore();
}
const BG = {
  room(g, w, h) {
    const u = Math.min(w, h) / 100, R = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); }, dx = w / 2, dy = h * .5;
    bgSky(g, w, h, [[0, '#15132b'], [.6, '#211d42'], [1, '#0e0c1e']]);
    R(0, h * .66, w, h * .34, '#120f22');
    R(dx + 16 * u, dy - 52 * u, 27 * u, 32 * u, '#0c0b1c'); R(dx + 17.5 * u, dy - 50.5 * u, 24 * u, 29 * u, '#28356e'); sEll(g, dx + 34 * u, dy - 43 * u, 3.6 * u, 3.6 * u); g.fillStyle = '#fff3c8'; g.fill(); R(dx + 29 * u, dy - 51 * u, 1.1 * u, 30 * u, '#0c0b1c'); R(dx + 17 * u, dy - 37 * u, 25 * u, 1.1 * u, '#0c0b1c');
    R(dx - 45 * u, dy - 44 * u, 26 * u, 1.6 * u, '#3b2f4c'); R(dx - 45 * u, dy - 26 * u, 26 * u, 1.6 * u, '#3b2f4c');
    ['#7a3f5a', '#4a5a8a', '#8a6a3a', '#3f6a5a', '#6a4a8a', '#8a4a3a'].forEach((c, i) => { R(dx - (43 - i * 3.6) * u, dy - (55 - i % 3) * u, 3 * u, (11 - i % 3) * u, c); R(dx - (41 - i * 3.4) * u, dy - (36 - (i * 2) % 3) * u, 2.8 * u, (10 - (i * 2) % 3) * u, shade(c, .8)); });
    sGlow(g, dx, dy, 62 * u, '#8a7aff', .5);
    R(dx - 40 * u, dy + 20 * u, 80 * u, 4 * u, '#4a3850'); R(dx - 37 * u, dy + 24 * u, 4 * u, 40 * u, '#35283c'); R(dx + 33 * u, dy + 24 * u, 4 * u, 40 * u, '#35283c');
    R(dx - 3 * u, dy + 13 * u, 6 * u, 7 * u, '#1a1828'); R(dx - 23 * u, dy - 16 * u, 46 * u, 30 * u, '#1a1828');
    const sc = g.createLinearGradient(0, dy - 14 * u, 0, dy + 12 * u); [[0, '#2c1d58'], [.5, '#cf5a68'], [.8, '#ffb45a'], [1, '#3a2258']].forEach(([t, c]) => sc.addColorStop(t, c)); g.fillStyle = sc; g.fillRect(dx - 21.5 * u, dy - 14.5 * u, 43 * u, 27 * u);
    g.fillStyle = '#fff3c8'; g.font = 7 * u + 'px ' + SFONT; g.textAlign = 'center'; g.fillText('NeoCrown', dx, dy - 1 * u);
    sEll(g, dx + 27 * u, dy + 17.5 * u, 2.6 * u, 2.6 * u); g.fillStyle = '#c7343f'; g.fill();
  },
  warp(g, w, h) {
    const u = Math.min(w, h) / 100, x = w / 2, y = h * .42; bgSky(g, w, h, [[0, '#2a1458'], [1, '#160a30']]);
    g.save(); g.translate(x, y); const r = mulberry32(5); for (let i = 0; i < 40; i++) { const a = r() * 6.283, b = .02 + r() * .05; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 200 * u, Math.sin(a) * 200 * u); g.lineTo(Math.cos(a + b) * 200 * u, Math.sin(a + b) * 200 * u); g.closePath(); g.fillStyle = rgba(r() < .5 ? '#ffd86a' : '#c9a2ff', .12 + r() * .25); g.fill(); } g.restore();
    sGlow(g, x, y, 80 * u, '#ffe9a0', .95); sGlow(g, x, y, 34 * u, '#ffffff', 1); bgCircle(g, x, y, 42 * u, 42 * u, 'rgba(255,240,190,.9)', .7 * u);
  },
  temple(g, w, h) {
    const u = Math.min(w, h) / 100, y = h * .62; bgSky(g, w, h, [[0, '#0f1238'], [.6, '#26306a'], [1, '#121433']], 110);
    sGlow(g, w * .5, h * .16, 40 * u, '#cfe0ff', .5); sEll(g, w * .5, h * .16, 7 * u, 7 * u); g.fillStyle = '#f4f7ff'; g.fill();
    const fl = g.createLinearGradient(0, y - 8 * u, 0, h); fl.addColorStop(0, '#4a5288'); fl.addColorStop(1, '#171a3a'); g.fillStyle = fl; g.fillRect(0, y - 8 * u, w, h);
    for (const q of [-1, 1]) for (const [k, s] of [[.27, .7], [.46, 1]]) { const px = w / 2 + q * w * k, pw = 11 * u * s, top = y - 70 * u * s; const p = g.createLinearGradient(px - pw / 2, 0, px + pw / 2, 0); p.addColorStop(0, '#5a6298'); p.addColorStop(.4, '#8a94c8'); p.addColorStop(1, '#343a68'); g.fillStyle = p; g.fillRect(px - pw / 2, top, pw, 70 * u * s); g.fillStyle = '#9aa4d4'; g.fillRect(px - pw * .7, top - 3 * u * s, pw * 1.4, 4 * u * s); g.fillRect(px - pw * .7, y - 3 * u * s, pw * 1.4, 4 * u * s); }
    sGlow(g, w / 2, y + 6 * u, 46 * u, '#ffe9a0', .4); bgCircle(g, w / 2, y + 6 * u, 38 * u, 10 * u, 'rgba(255,233,160,.8)', .6 * u);
  },
  camp(g, w, h) {
    const u = Math.min(w, h) / 100, y = h * .62, r = mulberry32(12); bgSky(g, w, h, [[0, '#0d1030'], [.6, '#1f2756'], [1, '#0d1024']], 150);
    for (const [col, k, off] of [['#141a3c', 1, 0], ['#0c1026', 1.35, 6]]) for (let x = -10 * u; x < w + 12 * u; x += (9 + r() * 6) * u) { const th = (30 + r() * 22) * u * k, tw = th * .42; for (let i = 0; i < 3; i++) { sPoly(g, [x, y - th + i * th * .22, x + tw * (.5 + i * .2), y - th * .45 + i * th * .22, x - tw * (.5 + i * .2), y - th * .45 + i * th * .22]); g.fillStyle = col; g.fill(); } }
    g.fillStyle = '#10142c'; g.fillRect(0, y - 2 * u, w, h); sGlow(g, w / 2, y, 62 * u, '#ff9a4a', .6);
    for (const a of [-.3, .3]) { g.save(); g.translate(w / 2, y + 7 * u); g.rotate(a); sPoly(g, [-11 * u, -1.6 * u, 11 * u, -1.6 * u, 11 * u, 1.6 * u, -11 * u, 1.6 * u], 1.4 * u); g.fillStyle = '#5a3a26'; g.fill(); g.restore(); }
    for (const [c, k] of [['#e5552e', 1], ['#ff9a3c', .72], ['#ffe07a', .42]]) { const f = 20 * u * k; g.beginPath(); g.moveTo(w / 2, y + 6 * u - f * 1.25); g.bezierCurveTo(w / 2 + f * .2, y + 6 * u - f * .7, w / 2 + f * .62, y + 6 * u - f * .5, w / 2 + f * .4, y + 6 * u); g.lineTo(w / 2 - f * .4, y + 6 * u); g.bezierCurveTo(w / 2 - f * .62, y + 6 * u - f * .5, w / 2 - f * .1, y + 6 * u - f * .6, w / 2, y + 6 * u - f * 1.25); g.fillStyle = c; g.fill(); }
  },
  dawn(g, w, h) {
    const u = Math.min(w, h) / 100, y = h * .5; bgSky(g, w, h, [[0, '#4a5fae'], [.25, '#c98bb0'], [.42, '#ffb08a'], [.55, '#ffe9a8'], [1, '#ffd27a']]);
    sGlow(g, w / 2, y, 90 * u, '#fff3c0', .9); sEll(g, w / 2, y, 15 * u, 15 * u); g.fillStyle = '#fffdf0'; g.fill();
    for (const [b, a, p, c0, c1] of [[y + 2 * u, 3, 1, '#c98a8a', '#8a6a9a'], [y + 9 * u, 4, 3, '#7fa06a', '#4f7a5a'], [y + 20 * u, 3, 5, '#5f9a5a', '#2f5f4a']]) { g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, b + Math.sin(x / (17 * u) + p) * a * u); g.lineTo(w, h); g.closePath(); const q = g.createLinearGradient(0, b - a * u, 0, b + 40 * u); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fill(); }
  },
  class(g, w, h) {
    const u = Math.min(w, h) / 100, y = h * .62, R = (x, yy, a, b, c) => { g.fillStyle = c; g.fillRect(x, yy, a, b); };
    bgSky(g, w, h, [[0, '#fff3d8'], [.6, '#f7e2b8'], [1, '#c99a5e']]); R(0, y, w, h, '#b98a55');
    R(w / 2 - 34 * u, y - 62 * u, 68 * u, 34 * u, '#8a5f3a'); R(w / 2 - 32.4 * u, y - 60.4 * u, 64.8 * u, 30.8 * u, '#2f5f4a');
    g.fillStyle = 'rgba(255,255,255,.8)'; g.font = 6 * u + 'px ' + SFONT; g.textAlign = 'center'; g.fillText('오늘의 발표', w / 2, y - 43 * u);
    for (const q of [-1, 1]) { const x = w / 2 + q * 50 * u - 9 * u; R(x, y - 66 * u, 18 * u, 42 * u, '#ffffff'); const s = g.createLinearGradient(0, y - 64 * u, 0, y - 26 * u); s.addColorStop(0, '#8fd0ff'); s.addColorStop(1, '#e8f6ff'); g.fillStyle = s; g.fillRect(x + 1.4 * u, y - 64.6 * u, 15.2 * u, 39 * u); R(x + 8.2 * u, y - 66 * u, 1.6 * u, 42 * u, '#ffffff'); }
    for (let i = -2; i <= 2; i++) { const x = w / 2 + i * 27 * u; R(x - 10 * u, y - 8 * u, 20 * u, 3 * u, '#d9a868'); R(x - 9 * u, y - 5 * u, 1.6 * u, 16 * u, '#8a6a4a'); R(x + 7.4 * u, y - 5 * u, 1.6 * u, 16 * u, '#8a6a4a'); }
  },
  fog(g, w, h) { BG.class(g, w, h); g.fillStyle = 'rgba(24,46,52,.8)'; g.fillRect(0, 0, w, h); const u = Math.min(w, h) / 100, r = mulberry32(3); for (let i = 0; i < 9; i++) { sGlow(g, r() * w, r() * h * .7, (20 + r() * 26) * u, '#a8d8cc', .22); } for (let i = -3; i <= 3; i++) for (const q of [-1, 1]) { sEll(g, w / 2 + i * 15 * u + q * 2.2 * u, h * (.34 + .05 * (i & 1)), 1.2 * u, .7 * u); g.fillStyle = '#eafff6'; g.fill(); } },
};

/* ---------- 대화 장면 ---------- */
const STY = { on: false, sc: null, i: 0, uni: false, txt: '', n: 0, raf: 0, done: null };
function storyText(t) {
  const c = G.s.cmd[0], n = c.name, J = { 은: ['은', '는'], 이: ['이', '가'], 을: ['을', '를'], 아: ['아', '야'], 답: ['답', '답'], 라: ['이라', '라'], 의: ['의', '의'] };
  return t.replace(/\{(\w+)\?([^:}]*):([^}]*)\}/g, (_, w, f, m) => storySex(w) === 'f' ? f : m).replace('{무기를}', josa(gearInfo(c.eq.w.id).name, '을', '를')).replace(/\{n(.?)\}/g, (_, k) => k ? josa(n, J[k][0], J[k][1]) : n);
}
function storyLook(who, ex) {      // 대화할 때는 투구를 벗고 말에서 내린다
  const s = G.s, c = who === 'hero' ? s.cmd[0] : s.cmd.find(x => x.who === who); let o;
  if (who === 'hero' && STY.uni) o = Object.assign({ art: ART.uni && ART.uni.ok ? ART.uni : null, artK: ex, hero: 1, uniform: 1, cloth: '#33406a', trim: '#2a3558', legs: '#5a6078', boots: '#2a2630', head: [] }, WHO_LOOK.hero);
  else if (CAST[who] || who === 'hero') { o = cmdLook(c ? c.cls : CAST[who].cls(s.cmd[0]), c ? c.tier : s.cmd[0].tier, who, storySex(who)); o.head = o.head.filter(k => !['helm', 'crest', 'hood', 'hat', 'hatgem', 'mitre'].includes(k)); if (o.rider) { o.rider = 0; o.weapon = 'spear'; } }
  else o = Object.assign({}, SNPC[who]);
  if (who === 'hero') STY.ex = ex; o.expr = ex; return o;
}
/* 대화할 때는 전투용 작은 인물 대신 실제 비율로 그린 큰 인물(art/talk/<이름>-<표정>.webp, 허벅지 위까지)이 나온다. 아래쪽은 대화 상자가 가린다.
   그 표정이 없으면 calm, 그 인물의 그림이 아예 없거나 아직 안 왔으면 작은 인물을 대신 세운다. */
const TALK = {};
function talkKey(who, ex) { const n = who === 'hero' && STY.uni ? 'uni' : talkName(who, storySex(who)), L = TALK_ART[n]; return L ? n + '-' + (L.includes(ex) ? ex : 'calm') : ''; }
function talkFetch(k) {
  if (!k || TALK[k]) return; const im = TALK[k] = new Image();
  im.onload = () => { im.ok = true; for (const q of ['l', 'r']) if (STY.on && STY['k' + q] === k && !$('st-' + q).hidden) storyBody(q, k); }; im.src = 'art/talk/' + k + '.webp';
}
function storyBody(side, k) {
  const im = TALK[k], cv = $('st-' + side), g = cv.getContext('2d'); cv.width = im.width; cv.height = im.height; cv.classList.add('talk');
  if (side === 'r') g.setTransform(-1, 0, 0, 1, cv.width, 0);      // 그림은 모두 오른쪽을 본다. 오른쪽에 설 때만 뒤집는다
  g.drawImage(im, 0, 0); cv.hidden = false;
}
function storyWho(side, who, ex) {
  const k = STY['k' + side] = talkKey(who, ex), sp = storyLook(who, ex); talkFetch(k);
  if (k && TALK[k].ok) storyBody(side, k); else storyPic(side, rigBig(sp, 14));
}
function storyPic(side, sp) {
  const cv = $('st-' + side); cv.width = 448; cv.height = 518; cv.classList.remove('talk'); const k = Math.min(cv.width / sp.w, cv.height / sp.h), g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); if (side === 'r') g.setTransform(-1, 0, 0, 1, cv.width, 0);      // 오른쪽 인물은 왼쪽을 본다
  g.drawImage(sp.c, (cv.width - sp.w * k) / 2, cv.height - sp.h * k, sp.w * k, sp.h * k); cv.hidden = false;
}
function storyBg(id, late) {      // late: 그림이 뒤늦게 왔다. 서 있는 인물은 그대로
  if (!late) $('st-l').hidden = $('st-r').hidden = true;      // 자리가 바뀌면 인물도 새로 등장한다
  const cv = $('st-bg'), el = $('story'), d = Math.min(window.devicePixelRatio || 1, 2), a = id && picOf('b_' + id), on = !!(a || BG[id]); STY.bg = id; el.classList.toggle('map', !on); cv.hidden = !on; if (!on) return;      // 그림도 코드 그림도 없으면 지금 지도 위에서
  cv.width = Math.round(el.clientWidth * d); cv.height = Math.round(el.clientHeight * d); const g = cv.getContext('2d'); if (!a) { BG[id](g, cv.width, cv.height); return; }
  const w = a.im.width, h = a.im.height, k = Math.max(cv.width / w, cv.height / h); g.imageSmoothingQuality = 'high'; g.drawImage(a.im, (cv.width - w * k) / 2, (cv.height - h * k) * .42, w * k, h * k);      // 화면을 꽉 채운다
}
function storyPlay(sc, done) {
  Object.assign(STY, { on: true, sc, i: -1, uni: false, kl: '', kr: '', done: done || null });
  for (const l of sc.lines) { if (l[0] === '@' && l[1]) picOf('b_' + l.slice(1)); const m = l.match(/^(\w+)\.(\w+)\??\|/); if (l[0] === '%') STY.uni = l === '%uni'; else if (m) talkFetch(talkKey(m[1], m[2])); } STY.uni = false;      // 이 장면에 나올 그림을 미리 받는다
  G.paused++; W.intent = null; IN.down = false;
  $('st-title').textContent = sc.title; $('story').hidden = false; $('hud').style.visibility = 'hidden'; $('turnb').hidden = true; if (sc.bgm) bgmPlay(sc.bgm); storyNext();
}
function storyNext() {
  if (!STY.on) return;
  if (STY.n < STY.txt.length) { STY.n = STY.txt.length; storyType(); return; }      // 글자가 나오는 중이면 한꺼번에 보여 준다
  let l; while ((l = STY.sc.lines[++STY.i]) != null) {
    if (l[0] === '@') storyBg(l.slice(1)); else if (l[0] === '!') sfx(l.slice(1)); else if (l[0] === '%') { STY.uni = l === '%uni'; if (!$('st-l').hidden) storyWho('l', 'hero', 'calm'); } else break;
  }
  if (l == null) { storyEnd(); return; }
  const p = l.indexOf('|'), tag = l.slice(0, p); let name = '', side = '';
  if (tag[0] === '=') name = tag.slice(1);
  else if (tag[0] === '*') { const id = tag.slice(1); name = MON[id].name; side = 'r'; STY.kr = ''; storyPic(side, softMon(id).fr[0]); }
  else if (tag) {
    const m = tag.match(/^(\w+)\.(\w+)(\??)$/), who = m[1]; side = who === 'hero' ? 'l' : 'r'; storyWho(side, who, m[2]);
    name = m[3] ? '???' : (who === 'hero' ? G.s.cmd[0].name : (CAST[who] || NPCS[who]).name);
  }
  if (side === 'r') $('st-r').classList.toggle('big', tag[0] === '*');
  for (const q of ['l', 'r']) $('st-' + q).classList.toggle('on', q === side);
  $('st-name').textContent = name; $('st-name').hidden = !name; $('st-box').classList.toggle('narr', !tag);
  STY.txt = storyText(l.slice(p + 1)); STY.n = FEEL.calm ? STY.txt.length : 0; STY.t0 = performance.now(); storyType();
}
function storyType() {
  cancelAnimationFrame(STY.raf); if (!STY.on) return;
  if (STY.n < STY.txt.length) { STY.n = Math.min(STY.txt.length, Math.floor((performance.now() - STY.t0) / 26)); STY.raf = requestAnimationFrame(storyType); }
  $('st-text').textContent = STY.txt.slice(0, STY.n); $('st-box').classList.toggle('full', STY.n >= STY.txt.length);
}
function storyHide() { STY.on = false; $('story').hidden = true; $('hud').style.visibility = ''; }
function storyEnd() {
  const sc = STY.sc, done = STY.done; if (!STY.on) return;
  STY.txt = ''; STY.n = 0; cancelAnimationFrame(STY.raf); storyHide(); G.paused = Math.max(0, G.paused - 1);
  G.s.story[sc.id] = 1; if (sc.bgm) bgmPlay(W.map.def.bgm); if (sc.after) sc.after(); if (done) done(); hudDirty(); G.dirty = true; saveGame(true);
}
function storyCheck() {      // 손이 빈 순간마다: 볼 차례인 장면이 있으면 튼다. 여러 장면이 밀려 있으면(예전 저장) 장소를 따지지 않고 앞에서부터 이어서
  if (STY.on || B.on || !W.ctrl || W.mode === 'scn' || W.grace > 1) return;
  const L = STORY.filter(x => !G.s.story[x.id] && x.when(G.s)); if (L.length && (L.length > 1 || !L[0].at || L[0].at())) storyPlay(L[0]);
}
