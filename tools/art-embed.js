// 그림 자리표(meta.json)를 game.js 한 줄로 내고, 그림 파일을 build/art/ 로 옮긴다: node tools/art-embed.js [폴더]
const fs = require('fs'), path = require('path'), dir = process.argv[2] || path.join(__dirname, '..', 'art'), out = path.join(__dirname, '..', 'build', 'art'), f = path.join(dir, 'meta.json');
const meta = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); for (const k in meta) fs.copyFileSync(path.join(dir, k + '.webp'), path.join(out, k + '.webp'));
for (const d of ['title', 'gear']) if (fs.existsSync(path.join(dir, d))) fs.cpSync(path.join(dir, d), path.join(out, d), { recursive: true });      // 첫 화면 그림, 장비 그림
const talk = {}, td = path.join(dir, 'talk');      // 대화 장면의 큰 인물: talk/<이름>-<표정>.webp
if (fs.existsSync(td)) for (const n of fs.readdirSync(td).sort()) { const m = n.match(/^(\w+)-(\w+)\.webp$/); if (!m) continue; (talk[m[1]] = talk[m[1]] || []).push(m[2]); fs.mkdirSync(path.join(out, 'talk'), { recursive: true }); fs.copyFileSync(path.join(td, n), path.join(out, 'talk', n)); }
console.log('const TALK_ART = ' + JSON.stringify(talk) + ';');
console.log('const ART_META = ' + JSON.stringify(meta) + ';');
