#!/usr/bin/env node
/* 읽는 대본 만들기: node tools/script.js  →  docs/story/script.md
   말을 고치는 곳은 src/06b_story.js 하나다. 고친 다음에 이것을 돌리면 문서가 따라온다. --check 는 둘이 다르면 실패한다. */
const fs = require('fs'), path = require('path'), vm = require('vm'), at = f => path.join(__dirname, '..', f);
const src = f => fs.readFileSync(at('src/' + f), 'utf8'), box = vm.createContext({ uiEnding() { }, zoneTips() { } });
vm.runInContext(src('06b_story.js') + '\n;this.S = { STORY, STORY_WHO, CAST, J_NAME };', box); const { STORY, STORY_WHO, CAST, J_NAME } = box.S;
const core = src('01_core.js'), nameOf = id => (core.match(new RegExp('\\n  ' + id + ": \\{\\s*name: '([^']+)'")) || [])[1];
const HERO = '라무';      // 받침이 없는 이름
const FIGHT = {      // 장면 바로 뒤에 들어가는 싸움
  first: '전투 · 말랑이와 첫 싸움', pre_s0: '보스전 · 대왕 말랑이', march: '전투 · 더사이더와 첫 대결', pre_s1: '보스전 · 고블린 족장', pre_s2: '보스전 · 망령 기사', pre_s3: '보스전 · 늪의 군주',
  pre_s4: '보스전 · 검은 갑옷의 왕', pre_s5: '보스전 · 마왕 (싸우는 도중에 다음 장면이 나온다)', mid_s5: '보스전 · 마왕과 마지막 싸움'
};
const say = t => t.replace(/\{(\w+)\?([^:}]*):([^}]*)\}/g, (_, w, f, m) => m).replace('{무기를}', '무기를').replace('{이에요}', '예요').replace(/\{n([^}]*)\}/g, (_, k) => { if (k && !J_NAME[k]) throw new Error('모르는 조사 {n' + k + '}'); return HERO + (k ? J_NAME[k][1] : ''); });
const who = w => w === 'hero' ? HERO : CAST[w] ? CAST[w].name : say(STORY_WHO[w] || nameOf(w) || (() => { throw new Error('이름을 모르는 사람 ' + w); })());
const out = [`# NeoCrown 대본

${STORY.length}장면의 이야기 전문이다. \`src/06b_story.js\`에서 만들어 낸 글이라 손으로 고치지 않는다. 말을 고칠 때는 그 파일을 고치고 \`node tools/script.js\`를 돌린다.

- 【 】는 장소나 싸움이 들어가는 자리, 〈 〉는 장면 안의 작은 제목이다. \`???\`는 아직 이름이 밝혀지지 않은 사람이다.
- 주인공 이름은 플레이어가 바꿀 수 있다. 여기서는 기본 이름 ${HERO}로 적었다.`]; let ch = '';
for (const sc of STORY) {
  const [a, b] = sc.title.split(' · '); if (a !== ch) out.push('## ' + (ch = a)); out.push('### ' + b);
  for (const l of sc.lines) {
    const c = l[0], i = l.indexOf('|'), t = say(l.slice(i + 1)); let m;
    if (c === '/') out.push('*【 ' + say(l.slice(1)) + ' 】*'); else if (c === '&') out.push('**〈' + say(l.slice(1)) + '〉**'); else if (c === '|') out.push(t);
    else if (c === '#') out.push(t.split('\n').map(x => '> ' + x).join('\n>\n')); else if (c === '=') out.push('**' + say(l.slice(1, i)) + ':** ' + t); else if (c === '*') out.push('**' + who(l.slice(1, i)) + ':** ' + t);
    else if (m = l.match(/^(\w+)\.\w+(\?|=[^<|]+)?<?\|/)) out.push('**' + (m[2] === '?' ? '???' : m[2] ? m[2].slice(1) : who(m[1])) + ':** ' + t); else if (!/^[~@^+!$%]/.test(l)) throw new Error('모르는 줄 ' + l);
  }
  if (FIGHT[sc.id]) out.push('*【 ' + FIGHT[sc.id] + ' 】*');
}
const md = out.join('\n\n') + '\n', f = at('docs/story/script.md');
if (process.argv[2] === '--check') { if (fs.readFileSync(f, 'utf8') !== md) { console.error('docs/story/script.md 가 대본과 다르다. node tools/script.js 를 돌린다'); process.exit(1); } console.log('같다'); }
else { fs.writeFileSync(f, md); console.log(STORY.length + '장면, ' + md.length + '자 → docs/story/script.md'); }
