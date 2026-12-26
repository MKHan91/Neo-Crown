// 테스트가 쓰는 경로. 환경 변수나 test/env.local.js(커밋하지 않는 파일)로 바꿀 수 있다.
//   PLAYWRIGHT_PATH  playwright 모듈 위치 (기본: 이 저장소의 node_modules)
//   CHROME_PATH      쓸 크롬 실행 파일 (기본: Playwright 가 내려받은 크로미움)
//   GALMURI_DIR, JUA_DIR  글꼴 패키지 위치 (기본: node_modules). 테스트는 CDN 대신 이 파일들을 쓴다.
const path = require('path');
const root = path.join(__dirname, '..');
let local = {}; try { local = require('./env.local.js'); } catch (e) { }
const pick = (k, d) => process.env[k] || local[k] || d;
module.exports = {
  playwright: () => require(pick('PLAYWRIGHT_PATH', 'playwright')),
  chrome: pick('CHROME_PATH', undefined),
  galmuri: pick('GALMURI_DIR', path.join(root, 'node_modules/galmuri/dist/')),
  jua: pick('JUA_DIR', path.join(root, 'node_modules/@fontsource/jua/')),
};
