#!/usr/bin/env python3
"""claude.ai 게임 페이지에 올릴 폴더 만들기: sh build.sh && python3 tools/page.py  →  page/   (opencv-python, numpy, ffmpeg)
페이지 한 판에는 파일이 512개, 모두 256MB까지만 들어간다. 대화 그림과 컷의 첫 그림은 큰 그림 한 장에 여럿을 모아 붙이고 컷의 영상은 조금 더 압축하면서 하나로 이어 붙여 page/pack/ 에 넣은 뒤,
그 자리를 index.html 의 PACK 에 적는다(src/06d_player.js 의 fileUrl 이 읽는다). 함께 나오는 컷끼리 모아, 하나를 받으면 다음 컷까지 와 있게 한다. 남녀가 다른 짝 컷은 따로 모아 안 볼 것을 받지 않게 한다."""
import json, os, re, shutil, subprocess, sys, tempfile
import cv2, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); B, out = os.path.join(R, 'build'), os.path.join(R, 'page'); at = lambda f: os.path.join(B, f)
film = json.load(open(at('film/meta.json'))); story = open(os.path.join(R, 'src', '06b_story.js'), encoding='utf-8').read(); PACK = {}; shutil.rmtree(out, True); os.makedirs(os.path.join(out, 'pack'))
pos = {k: m.start() for k in film if (m := re.search("'~" + k + "[{!*']", story))}; base = lambda k: k if k in pos else k[:-1] if k[:-1] in pos else k
main = sorted((k for k in film if base(k) == k), key=lambda k: pos.get(k, 1e9)); pair = sorted((k for k in film if base(k) != k), key=lambda k: pos[base(k)])
def sheets(name, L, cols, most, q):      # 그림 most 장씩 cols 칸으로
    for i in range(0, len(L), most):
        I = [cv2.imread(at(f), -1) for f in L[i:i + most]]; w = max(m.shape[1] for m in I); rows = [I[j:j + cols] for j in range(0, len(I), cols)]; H = [max(m.shape[0] for m in r) for r in rows]
        z = np.zeros((sum(H), w * min(cols, len(I)), I[0].shape[2]), np.uint8); n = f'{name}{i // most}.webp'
        for j, m in enumerate(I): y, x = sum(H[:j // cols]), j % cols * w; z[y:y + m.shape[0], x:x + m.shape[1]] = m; PACK[L[i + j]] = [n, x, y, m.shape[1], m.shape[0]]
        cv2.imwrite(os.path.join(out, 'pack', n), z, [cv2.IMWRITE_WEBP_QUALITY, q])
def frames(f): return int(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', f]).decode().strip(', \n'))
def reels(name, L, most):      # 원본 크기로 most 바이트까지 이어 붙인다. 모두 초당 16장이다
    G = [[]]; z = 0
    for k in L:
        s = os.path.getsize(at(f'film/{k}.mp4'))
        if G[-1] and z + s > most: G.append([]); z = 0
        G[-1].append(k); z += s
    for i, g in enumerate(G):
        n = f'{name}{i}.mp4'; t = 0; key = []      # key: 컷이 시작하는 곳과 되풀이하는 곳. 거기로 건너뛸 때 멈칫하지 않게 온전한 그림을 둔다
        for k in g:
            c = frames(at(f'film/{k}.mp4'))
            if abs(c / 16 - film[k][0]) > .1: sys.exit('초당 16장이 아닌 영상: ' + k)
            PACK[f'film/{k}.mp4'] = [n, round(t / 16, 4), round(c / 16, 4)]; key += [t / 16] + [t / 16 + x for x in film[k][3:] if x]; t += c
        with tempfile.NamedTemporaryFile('w', suffix='.txt') as f:
            f.write(''.join(f"file '{os.path.abspath(at(f'film/{k}.mp4'))}'\n" for k in g)); f.flush(); subprocess.check_call(['ffmpeg', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', f.name, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '31', '-pix_fmt', 'yuv420p', '-force_key_frames', ','.join(map(str, key)), '-movflags', '+faststart', os.path.join(out, 'pack', n)])
        if frames(os.path.join(out, 'pack', n)) != t: sys.exit('이어 붙인 영상의 장수가 다름: ' + n)
ls = lambda d: [f'art/{d}/{f}' for f in sorted(os.listdir(at('art/' + d))) if f.endswith('.webp')]
sheets('face', ls('face'), 7, 28, 92); sheets('talk', ls('talk'), 4, 12, 90)
for n, L in (('s', main), ('t', pair)): sheets(n, [f'film/{k}.webp' for k in L], 2, 8, 75); reels(n, [k for k in L if film[k][0]], 4.2e6)
shutil.copytree(at('art'), os.path.join(out, 'art'), ignore=lambda d, F: [f for f in F if f in ('talk', 'face') and os.path.basename(d) == 'art'])
html = open(at('index.html'), encoding='utf-8').read(); key = 'const PACK = {}'
if html.count(key) != 1: sys.exit('PACK 자리를 찾지 못함')
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(html.replace(key, 'const PACK = ' + json.dumps(PACK, separators=(',', ':'))))
S = [os.path.getsize(os.path.join(d, f)) for d, _, F in os.walk(out) for f in F]; print('파일', len(S), '모두', round(sum(S) / 2 ** 20), 'MB')
if len(S) > 512 or sum(S) > 256 * 2 ** 20: sys.exit('페이지 한 판(파일 512개, 256MB)을 넘음')
