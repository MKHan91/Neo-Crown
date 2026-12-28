#!/bin/sh
# 조각 파일을 그대로 이어 붙여 한 장의 index.html 로 만든다 (압축·번들 없음)
set -e
cd "$(dirname "$0")"
node tools/art-embed.js $ART_DIR > build/art.js
cat src/01_core.js src/01b_skills.js src/01d_web.js src/01c_gear.js build/art.js src/02_sprites.js src/02b_softkit.js src/02a_rig.js src/02f_art.js src/02c_softmon.js src/02d_softobj.js src/02e_pic.js src/03_maps.js src/03b_towns.js src/04_engine.js src/04a_vfx.js src/04b_battle.js src/05_render.js src/05b_vfxdraw.js src/05c_iso.js src/05d_win.js src/06_ui.js src/06b_story.js src/06d_player.js src/06e_music.js src/06c_web.js src/07_main.js > build/game.js
node tools/ui-css.js > build/ui.css
{ sed -e '/<!--UI-->/{r build/ui.css' -e 'd}' src/head.html; echo '<script>'; cat build/game.js; echo '</script>'; echo '</body>'; echo '</html>'; } > build/index.html
node --check build/game.js
wc -c build/index.html | awk '{print "index.html bytes:", $1}'
wc -l build/game.js | awk '{print "js lines:", $1}'
