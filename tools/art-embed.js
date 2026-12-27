// 그림 자리표(meta.json)를 game.js 한 줄로 내고, 그림 파일을 build/art/ 로 옮긴다: node tools/art-embed.js [폴더]
const fs = require('fs'), path = require('path'), dir = process.argv[2] || path.join(__dirname, '..', 'art'), out = path.join(__dirname, '..', 'build', 'art'), f = path.join(dir, 'meta.json');
const meta = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); for (const k in meta) fs.copyFileSync(path.join(dir, k + '.webp'), path.join(out, k + '.webp'));
if (fs.existsSync(path.join(dir, 'title'))) fs.cpSync(path.join(dir, 'title'), path.join(out, 'title'), { recursive: true });      // 첫 화면 그림
console.log('const ART_META = ' + JSON.stringify(meta) + ';');
