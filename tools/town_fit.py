#!/usr/bin/env python3
"""마을 그림의 집과 물건을 사람 크기(03b_towns.js 의 TOWN_K)에 맞춘다. 같은 그림에서 집만 오려 문이 사람 키의 1.15배쯤 되게 키우고, 사람보다 큰 술통과 허수아비는 줄인다. 걷는 땅과 가림막도 함께 옮긴다.
  python3 tools/town_fit.py [마을 이름…]      그림 원본(gen)이 없는 곳에서 art/ 의 그림에 바로 맞춘다
town.py 는 마을을 넣을 때 알아서 부르므로 따로 돌리지 않는다. 한 번 맞춘 마을(자리표의 fit)은 건너뛴다. 필요: opencv-python-headless numpy
맞출 것은 tools/towns/<마을>.json 의 fit 에 있다. 좌표는 그 파일의 다른 값과 같은 1664×1248 의 px. 그림을 새로 뽑으면 이 표도 다시 적는다.
  house  [이름, 배율, 원본의 바닥 모서리, 새 자리, {with: 함께 옮길 물건, ex: 함께 옮길 모양(계단·상자)}] 를 뒤에 있는 집부터
  small  [이름 또는 모양, 배율] 발 자리는 그대로 두고 줄인다. 1 이면 새 집 앞에 다시 또렷하게 얹기만 한다
  paint  줄인 물건 뒤로 드러난 자리를 다시 칠한다. [모양, 빛깔을 떠 올 곳] 또는 줄 [점, 점, 굵기]
  shut   이 y 위로는 걷지 못한다(멀리 있는 건물 옆에 서면 사람이 거인처럼 보인다)"""
import base64, json, os, sys
import cv2, numpy as np
CELL = 4      # 걷는 땅 한 눈의 단위


def fit(src, P, names, F):      # src: 게임에 넣을 큰 그림, P: 그 자리표, names: 가림막(P['occ'])의 이름. 새 그림과 새 자리표를 돌려준다
    H, W = src.shape[:2]; U = W / (P['w'] * 16); k = U / P['px']; O = dict(zip(names, P['occ'])); ell = lambda a, b: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (a, b))
    pt = lambda q: np.array([q[0] * k, (q[1] - P['top']) * k]); shape = lambda p: np.round([pt(q) for q in p]).astype(np.int32); of = lambda n: [np.round(np.array(p).reshape(-1, 2) * U).astype(np.int32) for p in O[n]['p']] if isinstance(n, str) else [shape(n)]
    def mask(polys):      # 겹친 모양을 한 번에 칠하면 겹친 데가 뚫린다
        a = np.zeros((H, W), np.uint8); [cv2.fillPoly(a, [p], 255, cv2.LINE_AA) for p in polys]; return a
    def mix(dst, top, m): a = cv2.merge([m] * 3).astype(np.float32) / 255; dst[:] = (dst * (1 - a) + top * a + .5).astype(np.uint8)
    def heal(im, m, w):      # 집이 있던 땅은 둘레의 풀빛으로 메운다
        m = cv2.dilate(m, np.ones((w, w), np.uint8)); h = (W // 2, H // 2); b = cv2.inpaint(cv2.resize(im, h, interpolation=cv2.INTER_AREA), cv2.resize(m, h, interpolation=cv2.INTER_NEAREST), 4, cv2.INPAINT_TELEA); mix(im, cv2.resize(b, (W, H), interpolation=cv2.INTER_CUBIC), cv2.GaussianBlur(m, (0, 0), 2))
    def paste(m, f, a, b): M = np.float32([[f, 0, b[0] - f * a[0]], [0, f, b[1] - f * a[1]]]); mix(out, cv2.warpAffine(src, M, (W, H), flags=cv2.INTER_CUBIC if f > 1 else cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE), cv2.warpAffine(m, M, (W, H))); return M
    def move(o, f, a, b):      # 가림막의 모양과 바닥선
        a, b = a / U, b / U; p = [[round(float(v), 1) for q in np.array(L).reshape(-1, 2) for v in b + f * (q - a)] for L in o['p']]; y = lambda v: round(float(b[1] + f * (v - a[1])), 1)
        if not isinstance(o['b'], list): return {**o, 'b': y(o['b']), 'p': p}
        x0, X0, X1 = min(min(L[::2]) for L in o['p']), min(min(L[::2]) for L in p), max(max(L[::2]) for L in p); st = round(P['px'] * CELL) / P['px']; at = lambda j: o['b'][int(np.clip((a[0] + (X0 + CELL * j + CELL / 2 - b[0]) / f - x0) / st, 0, len(o['b']) - 1))]
        return {**o, 'b': [y(at(j)) if at(j) > 0 else 0 for j in range(int((X1 - X0) // CELL) + 1)], 'p': p}
    out = src.copy(); new = dict(O); sil = np.zeros((H, W), np.uint8); L = [(n, f, pt(a), pt(b), (o or [{}])[0]) for n, f, a, b, *o in F.get('house', [])]; body = lambda n, o: of(n) + [p for q in o.get('with', []) for p in of(q)]; ex = lambda o: [shape(p) for p in o.get('ex', [])]
    if L: heal(out, mask([p for n, _, _, _, o in L for p in body(n, o) + ex(o)]), 13)
    for n, f, a, b, o in L:
        M = paste(mask(body(n, o) + ex(o)), f, a, b); sil = np.maximum(sil, cv2.warpAffine(mask(body(n, o)), M, (W, H)))
        for q in [n] + o.get('with', []): new[q] = move(O[q], f, a, b)
    S = [(n, f, np.array([(q[:, 0].min() + q[:, 0].max()) / 2, q[:, 1].max()])) for n, f in F.get('small', []) for q in [np.concatenate(of(n))]]
    if S: heal(out, mask([p for n, _, _ in S for p in of(n)]), 11)
    for q in F.get('paint', []):
        if len(q) == 3: cv2.line(out, *[tuple(int(v) for v in np.round(pt(p))) for p in q[:2]], (6, 8, 10), q[2], cv2.LINE_AA); continue
        x, y = np.round(pt(q[1])).astype(int); mix(out, src[y - 2:y + 3, x - 2:x + 3].reshape(-1, 3).mean(0), mask([shape(q[0])]))
    for n, f, a in S:
        paste(mask(of(n)), f, a, a)
        if isinstance(n, str): new[n] = move(O[n], f, a, a)
    w, h = P['w'] * 16 // CELL, P['h'] * 16 // CELL; g = np.unpackbits(np.frombuffer(base64.b64decode(P['walk']), np.uint8))[:w * h].reshape(h, w).copy(); e = int(U * 1.6); g[cv2.resize((cv2.dilate(sil, ell(2 * e + 1, e + 1)) > 60).astype(np.float32), (w, h), interpolation=cv2.INTER_AREA) > .45] = 0      # 넓어진 집 밑은 걷지 못한다
    if 'shut' in F: g[:int((F['shut'] - P['top']) / P['px'] / CELL)] = 0
    return out, {**P, 'walk': base64.b64encode(np.packbits(g.ravel()).tobytes()).decode(), 'occ': [new[n] for n in names], 'fit': 1}


def tiny(big): return base64.b64encode(cv2.imencode('.webp', cv2.resize(big, (72, int(72 * big.shape[0] / big.shape[1])), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 60])[1]).decode()


if __name__ == '__main__':
    HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.join(HERE, '..', 'art'); meta = json.load(open(os.path.join(ART, 'meta.json')))
    for f in sorted(os.listdir(os.path.join(HERE, 'towns'))):
        k = f[:-5]; D = json.load(open(os.path.join(HERE, 'towns', f))); P = meta['t_' + k]; pic = os.path.join(ART, f't_{k}.webp')
        if (sys.argv[1:] and k not in sys.argv[1:]) or 'fit' not in D or 'fit' in P: continue
        assert len(D['obj']) == len(P['occ']), k + ': 자리표와 가림막 수가 다르다'; big, P = fit(cv2.imread(pic), P, list(D['obj']), D['fit']); P['tiny'] = tiny(big); meta['t_' + k] = P; cv2.imwrite(pic, big, [cv2.IMWRITE_WEBP_QUALITY, 82]); print(k, '맞춤', os.path.getsize(pic) // 1000, 'KB')
    json.dump(meta, open(os.path.join(ART, 'meta.json'), 'w'), separators=(',', ':'))
