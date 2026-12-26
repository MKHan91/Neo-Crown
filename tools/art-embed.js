// art/ 의 그림과 meta.json 을 game.js 에 넣을 한 줄로 바꾼다: node tools/art-embed.js [폴더]
const fs = require('fs'), path = require('path'), dir = process.argv[2] || path.join(__dirname, '..', 'art'), f = path.join(dir, 'meta.json');
const meta = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
for (const k in meta) meta[k].src = 'data:image/webp;base64,' + fs.readFileSync(path.join(dir, k + '.webp')).toString('base64');
console.log('const ART_SRC = ' + JSON.stringify(meta) + ';');
