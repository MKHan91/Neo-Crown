// 그림 자리표(meta.json)를 game.js 한 줄로 내고, 그림 파일을 build/art/ 로 옮긴다: node tools/art-embed.js [폴더]
const fs = require('fs'), path = require('path'), dir = process.argv[2] || path.join(__dirname, '..', 'art'), out = path.join(__dirname, '..', 'build', 'art'), f = path.join(dir, 'meta.json');
const meta = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); for (const k in meta) fs.copyFileSync(path.join(dir, k + '.webp'), path.join(out, k + '.webp'));
for (const d of ['title', 'gear']) if (fs.existsSync(path.join(dir, d))) fs.cpSync(path.join(dir, d), path.join(out, d), { recursive: true });      // 첫 화면 그림, 장비 그림
const talk = {}, td = path.join(dir, 'talk');      // 대화 장면의 큰 인물: talk/<이름>-<표정>.webp
if (fs.existsSync(td)) for (const n of fs.readdirSync(td).sort()) { const m = n.match(/^(\w+)-(\w+)\.webp$/); if (!m) continue; (talk[m[1]] = talk[m[1]] || []).push(m[2]); fs.mkdirSync(path.join(out, 'talk'), { recursive: true }); fs.copyFileSync(path.join(td, n), path.join(out, 'talk', n)); }
const read = p => fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {}, copy = (sub, re) => { const p = path.join(dir, sub); if (fs.existsSync(p)) { fs.mkdirSync(path.join(out, sub), { recursive: true }); for (const n of fs.readdirSync(p)) if (re.test(n)) fs.copyFileSync(path.join(p, n), path.join(out, sub, n)); } return read(path.join(p, 'meta.json')); };
const face = copy('face', /\.webp$/);      // 눈·입 조각: face/<이름>.webp, 자리는 face/meta.json
const film = read(process.argv[2] ? path.join(dir, 'film', 'meta.json') : path.join(__dirname, '..', 'build', 'film', 'meta.json'));      // 이야기 영상: 크기가 커서 build/film/ 한 곳에만 둔다(<컷>.webp·mp4). meta.json = { 컷: [초, 세로 화면에서 볼 가로 자리 %] }
console.log('const TALK_FACE = ' + JSON.stringify(face) + ';');
console.log('const FILM_ART = ' + JSON.stringify(film) + ';');
console.log('const TALK_ART = ' + JSON.stringify(talk) + ';');
console.log('const ART_META = ' + JSON.stringify(meta) + ';');
