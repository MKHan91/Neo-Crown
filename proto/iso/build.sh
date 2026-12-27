#!/bin/sh
# 사선 시점 시험판을 만든다: 본편을 빌드한 뒤 그리는 부분만 바꿔 붙인다. 결과는 build/iso/
set -e
cd "$(dirname "$0")/../.."
sh build.sh
rm -rf build/iso; mkdir -p build/iso/art
{ sed '/claude:search/d; s#<title>NeoCrown</title>#<title>NeoCrown 사선 시점 시험판</title><meta name="claude:search" content="NeoCrown 전투를 사선(쿼터뷰) 시점으로 그려 본 시험판입니다. 언덕과 절벽, 폭포가 있는 초원에서 지휘관 넷이 몬스터 넷과 턴제 격자 전투를 한 판 벌입니다. 파란 칸을 눌러 움직이고 적을 눌러 공격합니다. 택틱스류 SRPG의 전투 화면과 비슷합니다.">#' src/head.html; echo '<script>'; cat build/game.js proto/iso/iso.js; echo '</script>'; echo '</body>'; echo '</html>'; } > build/iso/index.html
for k in inf3 pike3 arc3 mage3; do cp "art/$k.webp" build/iso/art/; done
cat build/game.js proto/iso/iso.js > build/iso-check.js; node --check build/iso-check.js; rm build/iso-check.js
echo "build/iso ready"
