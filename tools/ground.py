#!/usr/bin/env python3
"""들판과 보스 땅의 바닥을 한 장의 그림으로 만든다. 칸 무늬를 이어 붙이지 않으므로 네모난 이음매가 없다.
  1) python tools/ground.py ctl  <지도 자료.json> <나갈 폴더>      칸 지도 → 길·물·벽을 둥글게 다듬은 밑그림(그림 모델에게 줄 것)
  1') python tools/ground.py flat <지도 자료.json> <나갈 폴더> 지역 …   풀이 하나도 없는 색 밑그림(숲·초원·습지). 큰 풀이 그려지지 않게 하려면 여기서 시작한다
  2) python tools/ground.py pack <gen/all> [지역 …] [--out art]     고른 그림(tools/ref/ground.json) → art/g_<지역>.webp 과 자리표
     풀·길·물의 색만 칠한 그림(이름이 a…, q…)에는 작은 풀과 꽃을 심는다. 낱장과 크기는 tools/ref/deco.json, 심는 자리는 아래 PLANT
  3) python tools/ground.py deco <gen/all> 나올.jpg 낱장.png …       낱장 모음을 잘라 번호를 붙여 본다(deco.json 을 고를 때)
지도 자료는 keep/mapdata.cjs 가 만든 {maps:{id:{w,h,theme,tiles,…}}} 이다. 위에서 곧게 내려다본 땅이고, 나무·바위는 게임이 위에 세운다.
벽은 게임과 같은 자리에 둔다: 윗면은 반 칸 위로 올라가 있고, 아래가 트인 곳에 반 칸 높이의 앞면이 보인다."""
import base64, concurrent.futures, json, os, sys
import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); GRASS, GRASS2, PATH, WATER, STONE, CAVE, FLOOR, CARPET, WOOD, WALL = range(10)
TEX = os.environ.get('TEX', os.path.join(HERE, 'ref', 'tex'))      # 밑그림에만 쓰는 옛 칸 무늬(f_*.webp, c_*.webp). 없으면 색만 칠한다
LAP = 8      # 조각끼리 겹치는 칸
PATCH = {      # 옛 무늬 없이 색만으로 만드는 밑그림(flat): 밝은 풀, 짙은 풀, 나무 그늘, 길
    'forest': ('#a9c974', '#5d9450', '#3d7547', '#c4a274'), 'meadow': ('#cdeb86', '#83c653', '#5aa84c', '#ecc88c'), 'marsh': ('#b7b87a', '#6f8a52', '#566f4e', '#b39f78'), 'mine': ('#b3adc4', '#857e9b', '#6a6382', '#d3ba92', '#b3a097', '#5f5468'),      # 뒤의 둘은 바위 윗면과 앞면
}
BASE = {'forest': '#7fae5e', 'meadow': '#a6da6c', 'marsh': '#93a35f', 'mine': '#9c95ae'}
AREA = 2.08e6; UP = 72      # 밑그림의 넓이(px), 게임에 넣을 때 한 칸의 px
LOOK = {      # 밑그림 색: 풀 둘, 길, 길섶, 물, 기슭, 벽 윗면, 앞면
    'meadow': dict(base='#86bb58', base2='#6fa648', path='#e3c48f', rim='#b98f5a', water='#62b4dd', bank='#8c7a52'),
    'forest': dict(base='#6f9e55', base2='#5b8947', path='#b99a6b', rim='#7d6242', water='#3f8fae', bank='#5a5a3c'),
    'marsh': dict(base='#7f9660', base2='#6f7f4e', path='#a3946d', rim='#6d5f45', water='#4b9390', bank='#585a3e'),
    'mine': dict(base='#8a84a0', base2='#7d7794', path='#a79c98', rim='#6d6480', top='#5b5570', face='#3a3450'),
    'citadel': dict(base='#7d8bab', base2='#7384a6', carpet='#a83a40', gold='#e0b45a', top='#5b678a', face='#38405e', grid=2),
    'abyss': dict(base='#8573ad', base2='#7a69a4', carpet='#5a3a92', gold='#c9b6f0', top='#5c4c88', face='#352a5a', grid=2),
}


def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def tex(name, W, H, px, col, k=.75):      # 옛 칸 무늬를 어긋나게 겹쳐 되풀이가 안 보이게 깐다. 그림 모델이 크기를 알아보라고 까는 것이라 결만 남으면 된다
    f = os.path.join(TEX, name + '.webp')
    if not os.path.exists(f): return np.zeros((H, W, 3), np.float32) + rgb(col)
    t = cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2RGB).astype(np.float32); u = max(8, round(px * (8 if name[0] == 'f' else 9))); t = cv2.resize(t, (u, u), interpolation=cv2.INTER_AREA); lay = lambda a, dx, dy: np.tile(np.roll(a, (dy, dx), (0, 1)), (H // u + 1, W // u + 1, 1))[:H, :W]
    r = np.random.default_rng(len(name)); n = cv2.resize(r.standard_normal((H // u * 3 + 4, W // u * 3 + 4)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); a = np.clip(n * 3 + .5, 0, 1)[..., None]; im = lay(t, 0, 0) * a + lay(t[:, ::-1], u // 3, u // 2) * (1 - a); return np.clip(rgb(col) + (im - t.mean((0, 1))) * k, 0, 255)


def size(w, h):
    k = (AREA / (w * h)) ** .5; return round(w * k / 16) * 16, round(h * k / 16) * 16


def parts(m):      # 넓은 지도는 네 조각으로 나눠 두 배 촘촘하게 칠한다. 서로 겹치는 자리에서 잇는다 → [(이름, x, y, 너비, 높이)] (칸)
    w, h = m['w'], m['h']; a, b = (w + LAP + 1) // 2, (h + LAP + 1) // 2; return [('', 0, 0, w, h)] if w < 30 else [('_' + str(i), x, y, a, b) for i, (x, y) in enumerate([(0, 0), (w - a, 0), (0, h - b), (w - a, h - b)])]


def ctl(m, out, fit=None, flat=False, pic=None):      # pic = (바닥 그림, 바위 윗면 그림): 밑그림 대신 그 그림들을 벽 모양대로 잘라 붙인다
    w, h, T = m['w'], m['h'], np.array(m['tiles'], np.uint8).reshape(m['h'], m['w']); W, H = fit or size(w, h); T = np.where(T == PATH, CAVE, T) if flat and w < 30 and m['theme'] == 'mine' else T; px, py = W / w, H / h; L = LOOK[m['theme']]; r = np.random.default_rng(7)
    def noise(cell, amp): n = r.standard_normal((int(h / cell) + 3, int(w / cell) + 3)).astype(np.float32); return cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC) * amp
    gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); wx, wy = gx + noise(1.1, .1) * px, gy + noise(1.1, .1) * py
    def mask(on, soft, lift=0, cut=.5):      # 칸 → 둥근 덩어리. 지도 밖은 가장자리 칸과 같다고 본다
        a = np.pad(on.astype(np.float32), 3, mode='edge'); a = cv2.resize(a, (round((w + 6) * px), round((h + 6) * py)), interpolation=cv2.INTER_NEAREST); a = cv2.GaussianBlur(a, (0, 0), soft * px) if soft else a
        a = cv2.remap(a, wx + 3 * px, wy + 3 * py + lift * py, cv2.INTER_LINEAR) if soft else a[round(3 * py + lift * py):round(3 * py + lift * py) + H, round(3 * px):round(3 * px) + W]
        return np.clip((a - cut) * (px * .9 if soft else 99) + .5, 0, 1)
    P = lambda kind, col, k=.75: tex(f"{'c' if kind == 'face' else 'f'}_{m['theme']}" + ('' if kind == 'face' else '-' + kind), W, H, px, col, k)
    def put(im, a, col): return im * (1 - a[..., None]) + (rgb(col) if isinstance(col, str) else col) * a[..., None]
    grow = lambda a, n: cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * n + 1, 2 * n + 1)))
    floor = 'grass' if (T <= GRASS2).any() else 'cave' if (T == CAVE).any() else 'floor'; im = P(floor, L['base'], .38 if floor == 'grass' else .75); im = put(im, cv2.GaussianBlur(mask(T == GRASS2, .7), (0, 0), px * .3) * (.25 if flat else .55), L['base2'])
    if flat:      # 넓은 색 얼룩과 나무 그늘
        lite, deep, dark, road, *rock = PATCH[m['theme']]; L = dict(L, **(dict(top=rock[0], face=rock[1]) if rock else {}), path=road, rim=road, bank='#%02x%02x%02x' % tuple(int(v * .8) for v in rgb(road))); im = np.zeros((H, W, 3), np.float32) + rgb(BASE[m['theme']]); soft = lambda a: cv2.GaussianBlur(a, (0, 0), px * 1.3); im = put(im, soft(np.clip(noise(5, .7), 0, .7)), lite); im = put(im, soft(np.clip(noise(4.5, .5), 0, .5)), deep); d = np.zeros((h, w), np.float32)
        for t, x, y in m['objs']: d[int(y), int(x)] += t in ('tree', 'tree2', 'treeD', 'pine', 'pine2', 'dead')
        im = put(im, np.clip(cv2.GaussianBlur(cv2.resize(d, (W, H), interpolation=cv2.INTER_LINEAR), (0, 0), 1.1 * px) * 1.1 - .08, 0, .62), dark)
    if pic: pic = [cv2.cvtColor(cv2.resize(q, (W, H), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB).astype(np.float32) for q in pic]; im = pic[0]
    if 'grid' in L:
        g = L['grid']; d = np.minimum(np.abs((gx / px / g + .5) % 1 - .5) * g * px, np.abs((gy / py / g + .5) % 1 - .5) * g * py); im = put(im, np.clip(1.8 - d, 0, 1) * .7, '#39405c')
    if (T == PATH).any() or (T == WOOD).any(): a = mask((T == PATH) | (T == WOOD), .62, cut=.42); im = put(im, grow(a, max(2, int(px * .07))), L['rim']); im = put(im, a, P('path', L['path']))
    if (T == WATER).any(): a = mask((T == WATER) | (T == WOOD), .42, cut=.47); im = put(im, grow(a, max(3, int(px * .15))), L['bank']); im = put(im, a, P('water', L['water']))
    for y, x in zip(*np.where(T == WOOD)):      # 다리의 널
        X, Y = round(x * px), round(y * py); im[Y:round((y + 1) * py), X:round((x + 1) * px)] = rgb('#a8743f')
        for k in range(4): im[round((y + k / 4) * py):round((y + k / 4) * py) + 2, X:round((x + 1) * px)] = rgb('#5a3a20')
    if (T == CARPET).any():
        c = np.where((T == CARPET).any(0))[0]; a = mask(T == CARPET, 0); e = cv2.erode(a, np.ones((1, max(3, int(px * .3))))); im = put(im, a, L['gold']); im = put(im, e, P('carpet', L['carpet'], .4))
    if (T == WALL).any():
        soft = .45 if m['theme'] == 'mine' else 0; W1 = T == WALL; top = mask(W1, soft, .5) if soft else mask(W1, 0, .5); n = int(py * .5); full = top.copy()
        for k in range(1, n + 1): full[k:] = np.maximum(full[k:], top[:-k])
        sh = np.zeros_like(full); s = int(py * .35); sh[s:] = full[:-s]; im = put(im, cv2.GaussianBlur(np.maximum(sh, full), (0, 0), px * .12) * .45, '#1c1830'); im = put(im, full, pic[1] * [.36, .33, .42] if pic else P('face', L['face'])); im = put(im, top, pic[1] if pic else P(floor, L['top'], .6)); im = put(im, np.clip(cv2.dilate(top, np.ones((3, 3))) - cv2.erode(top, np.ones((3, 3))), 0, 1) * .7, '#201a34')
        if not soft:
            for k in range(1, 3): Y = np.zeros_like(full); q = int(n * k / 3); Y[q:] = top[:-q]; im = put(im, np.clip(full - Y, 0, 1) * 0 + (np.abs(cv2.Sobel(Y, cv2.CV_32F, 0, 1)) > .5).astype(np.float32) * (full - top).clip(0, 1) * .5, '#171326')
    im = cv2.cvtColor(np.clip(im, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
    if out: cv2.imwrite(out, im)
    return im


def fit(im, m, x, y, a, b):      # 그림 모델은 그림을 반 칸쯤 밀거나 늘여 놓는다. 길·물·벽이 제 칸에 오게 되돌린다. im = (x, y) 칸에서 시작하는 a×b 칸짜리 그림
    Q = 12; T = np.array(m['tiles'], np.uint8).reshape(m['h'], m['w'])[y:y + b, x:x + a]; K = [k for k in ((GRASS, GRASS2, CAVE), (PATH,), (WATER,), (WALL,)) if np.isin(T, k).sum() > 6]
    if len(K) < 2: return im
    big = np.kron(T, np.ones((Q, Q), np.uint8)); rock = big == WALL; rock[:-Q // 2] |= rock[Q // 2:].copy(); big[rock] = WALL; soft = lambda q: cv2.GaussianBlur(q.astype(np.float32), (0, 0), Q * .45); far = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (4 * Q + 1, 4 * Q + 1))
    lab = cv2.cvtColor(cv2.resize(im, big.shape[::-1], interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2LAB).astype(np.float32) * [.6, 1, 1]; on = [np.isin(big, k) for k in K]; mid = []
    for o in on: e = cv2.erode(o.astype(np.uint8), np.ones((Q + 7, Q + 7), np.uint8)) > 0; mid.append(np.median(lab[e if e.sum() > 60 else o], 0))
    kind = np.argmin([np.where(cv2.dilate(o.astype(np.uint8), far) > 0, ((lab - c) ** 2).sum(-1), 1e9) for o, c in zip(on, mid)], 0).astype(np.uint8); n = np.array([[o.sum() ** .5] for o in on]); c0 = (np.array(mid) * n).sum(0) / n.sum(); v = np.linalg.svd((mid - c0) * n ** .5)[2][0]; w = [{PATH: 1, WATER: 2.2, WALL: 2.2}.get(k[0], 0) for k in K]
    A = [sum(soft(o) * k for o, k in zip(on, w)), sum(soft(o) * float((c - c0) @ v) for o, c in zip(on, mid)).astype(np.float32)]; B = [sum(soft(kind == i) * k for i, k in enumerate(w)), soft((lab - c0) @ v)]      # 땅 종류로 한 번, 색으로 한 번 맞춰 보고 칸과 더 겹치는 쪽을 쓴다
    def score(M): q = cv2.warpAffine(kind, M, kind.shape[::-1], flags=cv2.INTER_NEAREST | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT_101); return np.mean([((q == i) & o).sum() / ((q == i) | o).sum() for i, o in enumerate(on)])
    I = np.eye(2, 3, dtype=np.float32); p = np.float32([[0, 0, 1], [a * Q, 0, 1], [0, b * Q, 1], [a * Q, b * Q, 1]]); first = best = score(I); out = I
    for t, q in zip(A, B):
        for how, most in ((cv2.MOTION_AFFINE, 2.4), (cv2.MOTION_TRANSLATION, 1.5)):
            try: _, M = cv2.findTransformECC(t, q, I.copy(), how, (3, 200, 1e-6), None, 5)
            except cv2.error: continue
            if np.abs(p @ M.T - p[:, :2]).max() / Q < most and score(M) > best + .004: best = score(M); out = M.copy()
    print(f'  맞춤 {np.abs(p @ out.T - p[:, :2]).max() / Q:.2f}칸 {first:.2f}→{best:.2f}', end=''); out[:, 2] *= im.shape[1] / a / Q; return cv2.warpAffine(im, out, im.shape[1::-1], flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT_101)


def join(m, files, whole):      # 네 조각을 잇는다: 큰 색은 한 번에 칠한 전체 그림(whole)에서, 붓 결은 조각에서 가져오고, 겹친 자리에서는 두 그림이 가장 닮은 곳을 따라 자른다
    w, h = m['w'], m['h']; B = 1.6 * UP
    if len(files) == 1: return fit(cv2.resize(cv2.imread(files[0]), (w * UP, h * UP), interpolation=cv2.INTER_AREA), m, 0, 0, w, h).astype(np.float32)
    low = lambda a, k=1.0: cv2.GaussianBlur(a, (0, 0), B * k); P = parts(m); base = None if whole is None else low(cv2.resize(whole, (w * UP, h * UP), interpolation=cv2.INTER_AREA).astype(np.float32)); im = []
    for (_, x, y, a, b), f in zip(P, files):
        q = fit(cv2.resize(cv2.imread(f), (a * UP, b * UP), interpolation=cv2.INTER_AREA), m, x, y, a, b).astype(np.float32); im.append(q if base is None else q + (base[y * UP:(y + b) * UP, x * UP:(x + a) * UP] - low(q)) * .8)
    def seam(A, C):      # 가로로 겹친 두 그림(높이 같음)을 위에서 아래로 자르는 길
        d = np.abs(A - C).sum(2); d = cv2.GaussianBlur(d, (0, 0), 2); n, k = d.shape; c = d.copy(); back = np.zeros((n, k), np.int32)
        for i in range(1, n):
            p = np.pad(c[i - 1], 1, constant_values=1e12); s3 = np.stack([p[:-2], p[1:-1], p[2:]]); j = s3.argmin(0); back[i] = j - 1; c[i] += s3.min(0)
        x = int(c[-1].argmin()); M = np.zeros((n, k), np.float32)
        for i in range(n - 1, -1, -1): M[i, :x] = 1; x = min(k - 1, max(0, x + back[i, x]))
        return cv2.GaussianBlur(M, (0, 0), 2.2)[..., None]
    def side(A, C, over): M = seam(A[:, -over:], C[:, :over]); return np.concatenate([A[:, :-over], A[:, -over:] * M + C[:, :over] * (1 - M), C[:, over:]], 1)
    a, b = P[0][3], P[0][4]; ox, oy = (2 * a - w) * UP, (2 * b - h) * UP; T, D = side(im[0], im[1], ox), side(im[2], im[3], ox); return side(T.transpose(1, 0, 2), D.transpose(1, 0, 2), oy).transpose(1, 0, 2)


def scoop(im, ok, w, h, seed):      # 칠한 그림에서 한 가지 땅(ok, 한 칸 4×4)의 결을 떠서 w×h 칸을 채운다. 네 칸짜리 조각을 뒤집어 가며 부드럽게 겹친다
    n = 4; q = 4; r = np.random.default_rng(seed); S = cv2.boxFilter(ok.astype(np.float32), -1, (n * q, n * q), anchor=(0, 0), normalize=True, borderType=cv2.BORDER_CONSTANT); at = np.argwhere(S > .999); k = n * UP; g = np.minimum(1, 1.6 * np.sin(np.linspace(.02, np.pi - .02, k))); g = np.outer(g, g)
    out = np.zeros(((h + 2 * n) * UP, (w + 2 * n) * UP, 3), np.float32); W = out[..., :1].copy(); mean = np.mean([im[y * UP // q:y * UP // q + k, x * UP // q:x * UP // q + k].mean((0, 1)) for y, x in at[::9]], 0)
    for y in np.arange(0, h + n, 1.5):
        for x in np.arange(0, w + n, 1.5):
            b, a = at[r.integers(len(at))] * UP // q; c = im[b:b + k, a:a + k][::r.choice([1, -1]), ::r.choice([1, -1])].astype(np.float32); c = c + (mean - c.mean((0, 1))) * .6; e = cv2.resize(r.random((7, 7)).astype(np.float32), (k, k), interpolation=cv2.INTER_CUBIC); e = (g * np.clip(e, .05, 1))[..., None] ** 5; Y, X = int((y + r.random()) * UP), int((x + r.random()) * UP); out[Y:Y + k, X:X + k] += (c * e)[:out.shape[0] - Y, :out.shape[1] - X]; W[Y:Y + k, X:X + k] += e[:out.shape[0] - Y, :out.shape[1] - X]
    return np.clip((out / np.maximum(W, 1e-9))[n * UP:(n + h) * UP, n * UP:(n + w) * UP], 0, 255).astype(np.uint8)


# ── 작은 풀·꽃·조약돌 심기. 바닥을 한 번에 칠하면 풀과 낙엽이 사람 머리만큼 커진다. 바탕에는 색만 두고, 작은 것은 따로 그려 제 크기로 심는다
#  무엇을(낱장 종류) 어디에(grass 풀밭 전체, tree 나무 둘레, patch 꽃밭, edge 길섶, path 길, shore 물가, water 물 위, wall 바위 밑) 한 칸에 몇 개
PLANT = {
    'forest': [('tuft', 'edge', .7), ('tuft', 'grass', .3), ('clover', 'grass', .1), ('fern', 'tree', .22), ('flower', 'patch', .9), ('leaf', 'tree', .55), ('leaf', 'grass', .1), ('mush', 'tree', .05), ('twig', 'tree', .05), ('stone', 'path', .28), ('stones', 'path', .08), ('stone', 'shore', .5), ('reed', 'shore', .5), ('lily', 'water', .5)],
    'meadow': [('tuft', 'edge', .8), ('tuft', 'grass', .3), ('clover', 'grass', .1), ('daisy', 'patch', 1.0), ('flower', 'patch2', 1.0), ('stone', 'path', .3), ('stones', 'path', .08), ('stone', 'shore', .8), ('reed', 'shore', .4), ('lily', 'water', .4)],
    'marsh': [('tuft', 'edge', .7), ('wet', 'grass', .25), ('wet', 'shore', .6), ('moss', 'grass', .08), ('moss', 'tree', .12), ('flower', 'patch', .8), ('reed', 'shore', .7), ('fern', 'tree', .1), ('stone', 'path', .28), ('stones', 'path', .08), ('twig', 'grass', .05), ('lily', 'water', .6)],
    'mine': [('stone', 'path', .35), ('stones', 'path', .1), ('stone', 'grass', .16), ('rubble', 'wall', .3), ('crystal', 'wall', .22), ('stones', 'wall', .15), ('plank', 'grass', .03)],
}
SOFT = {'tuft', 'wet', 'clover', 'fern', 'moss', 'reed'}; FLAT = {'leaf', 'lily', 'stone', 'stones', 'twig'}      # 땅빛에 물들일 것, 바닥에 붙은 것


def sheet(f):      # 낱장 모음에서 하나씩 잘라 낸다 → [BGRA], 왼쪽 위부터
    import importlib.util as iu; q = iu.spec_from_file_location('s', os.path.join(HERE, 'art-sheet.py')); S = iu.module_from_spec(q); q.loader.exec_module(S)
    x, al = S.key_out(cv2.imread(f)); H, W = al.shape; k = max(3, W // 110); n, L, st, ct = cv2.connectedComponentsWithStats(cv2.dilate((al > .35).astype(np.uint8), np.ones((k, k), np.uint8)), connectivity=8); o = []
    for i in range(1, n):
        a, b, w, h, _ = st[i]
        if w * h < (W * .035) ** 2 or a <= 1 or b <= 1 or a + w >= W - 1 or b + h >= H - 1: continue
        m = (L[b:b + h, a:a + w] == i) * al[b:b + h, a:a + w]; o.append((round((ct[i][1] / H) * 4 - .5), ct[i][0], np.dstack([x[b:b + h, a:a + w], m * 255]).astype(np.float32)))
    return [q[2] for q in sorted(o, key=lambda q: q[:2])]


def plant(im, m, gen, seed=5):
    R = json.load(open(os.path.join(HERE, 'ref', 'deco.json'))); T = np.array(m['tiles'], np.uint8).reshape(m['h'], m['w']); H, W = T.shape; r = np.random.default_rng(seed); Q = 12; kit = {}
    for f, use in R[m['theme']].items():      # 종류: ([그림 …], 크기(칸))
        P = sheet(os.path.join(gen, f))
        for name, (ids, size) in use.items(): kit.setdefault(name.split(':')[0], []).extend((P[i], size) for i in ids if i < len(P))
    lab = cv2.cvtColor(cv2.resize(im, (W * Q, H * Q), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2LAB).astype(np.float32); big = np.kron(T, np.ones((Q, Q), np.uint8)); near = lambda a, n: cv2.distanceTransform((~a).astype(np.uint8), cv2.DIST_L2, 5) < n * Q; rock = big == WALL; rock[:-Q // 2] |= rock[Q // 2:].copy(); K = {'grass': (big <= GRASS2) | (big == CAVE) & ~rock, 'path': (big == PATH) & ~rock, 'water': big == WATER, 'wood': big == WOOD}; dist = []
    for k, a in K.items():      # 칠한 그림에서 풀·길·물이 어디인지 색으로 알아낸다(그림은 칸보다 둥글다)
        if not a.any(): dist.append(np.full(big.shape, 1e9)); continue
        e = cv2.erode(a.astype(np.uint8), np.ones((Q, Q), np.uint8)) > 0; e = e if e.sum() > 50 else a; dist.append(np.where(near(a, .9), (((lab - np.median(lab[e], 0)) * [.7, 1.2, 1.2]) ** 2).sum(-1), 1e9))
    kind = cv2.medianBlur(np.argmin(dist, 0).astype(np.uint8), 5); g, p, w, wood = [kind == i for i in range(4)]; g &= ~near(K['wood'], .3); d = lambda a: cv2.distanceTransform((~a).astype(np.uint8), cv2.DIST_L2, 5) / Q if a.any() else np.full(big.shape, 99.)
    tr = np.zeros(big.shape, bool)
    for t, x, y in m['objs']:
        if t in ('tree', 'tree2', 'treeD', 'pine', 'pine2', 'dead', 'stump'): tr[min(H * Q - 1, int((y + .8) * Q)), min(W * Q - 1, int((x + .5) * Q))] = 1
    dt, dp, dw, dg = d(tr), d(p), d(w), d(g); nz = lambda c: cv2.resize(r.random((H // c + 3, W // c + 3)).astype(np.float32), (W * Q, H * Q), interpolation=cv2.INTER_CUBIC); n1, n2, n3 = nz(4), nz(4), nz(3); dr = d(rock); land = g & (dp > .1) & (dw > .22) & (dr > .3); p &= dr > .3
    Z = {'wall': land * (dr < .95) * 1., 'grass': land * (.35 + n3), 'tree': land * np.clip(1.5 - np.abs(dt - .8), 0, 1), 'patch': land * np.clip((n1 - .66) * 6, 0, 1), 'patch2': land * np.clip((n2 - .7) * 6, 0, 1), 'edge': (g & (dp < .55)) * 1. + (g & (dw < .6) & (dw > .1)) * .6, 'path': p * np.clip((dg - .1) * 3, .25, 1), 'shore': (g & (dw < .42)) * 1., 'water': w * np.clip((d(~w) - .55) * 3, 0, 1) * np.clip((n2 - .45) * 5, 0, 1)}
    put = []; cell = {}; gray = cv2.GaussianBlur(im, (0, 0), UP * .5); mean = cv2.cvtColor(np.uint8([[np.median(im[::9, ::9].reshape(-1, 3), 0)]]), cv2.COLOR_BGR2LAB)[0, 0].astype(np.float32)
    for name, where, dens in PLANT[m['theme']]:
        if name not in kit: continue
        spots = np.flatnonzero(Z[where] > 0); todo = [None] * int(dens * len(spots) / Q / Q)
        while todo:
            q = todo.pop(); at = spots[r.integers(len(spots))]; y, x = ((at // (W * Q) + r.random()) / Q, (at % (W * Q) + r.random()) / Q) if q is None else q; y, x = min(max(y, 0), H - .1), min(max(x, 0), W - .01); z = Z[where][int(y * Q), int(x * Q)]
            if (r.random() > z) if q is None else (z <= 0): continue
            if q is None and name in ('tuft', 'wet', 'flower', 'daisy', 'clover', 'lily') and r.random() < .55: todo += [(y + r.normal() * .3, x + r.normal() * .55) for _ in range(r.integers(1, 5))]      # 무더기로 난다
            pic, size = kit[name][r.integers(len(kit[name]))]; size = size * (.82 + .36 * r.random()); c = (int(x), int(y)); gap = .3 if name in ('leaf', 'stone', 'tuft', 'wet', 'flower', 'daisy') else .42
            if any((x - a) ** 2 + (y - b) ** 2 < (gap * (size + q)) ** 2 for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b, q in cell.get((c[0] + i, c[1] + j), ())): continue
            cell.setdefault(c, []).append((x, y, size)); put.append((y, x, name, pic, size, r.random() < .5, r.random() * 360 if name in ('leaf', 'twig') else 0))
    out = im.astype(np.float32); n = {}
    for y, x, name, pic, size, flip, turn in sorted(put, key=lambda q: (q[2] not in FLAT, q[0])):
        a = pic[:, ::-1] if flip else pic; h, w0 = a.shape[:2]; k = size * UP / (h * w0) ** .5; a = np.dstack([a[..., :3] * (a[..., 3:] / 255), a[..., 3]])      # 투명도를 곱한 채로 줄인다
        if turn: c = int(np.hypot(h, w0)) + 2; M = cv2.getRotationMatrix2D((w0 / 2, h / 2), turn, k); s = int(c * k) + 2; M[:, 2] += [s / 2 - w0 / 2, s / 2 - h / 2]; a = cv2.warpAffine(cv2.GaussianBlur(a, (0, 0), max(.1, .4 / k - .3)), M, (s, s), flags=cv2.INTER_LINEAR)
        else: a = cv2.resize(a, (max(2, round(w0 * k)), max(2, round(h * k))), interpolation=cv2.INTER_AREA)
        a = np.pad(a, ((8, 8), (8, 8), (0, 0))); h, w0 = a.shape[:2]; X, Y = int(x * UP - w0 / 2), int(y * UP - (h / 2 if turn or name in FLAT else h * .9)); x0, y0, x1, y1 = max(0, X), max(0, Y), min(W * UP, X + w0), min(H * UP, Y + h)
        if x1 - x0 < 4 or y1 - y0 < 4: continue
        a = a[y0 - Y:y1 - Y, x0 - X:x1 - X]; al = a[..., 3:] / 255; c = np.clip(a[..., :3] / np.maximum(al, .02), 0, 255); gc = cv2.cvtColor(np.uint8([[gray[(y0 + y1) // 2, (x0 + x1) // 2]]]), cv2.COLOR_BGR2LAB)[0, 0].astype(np.float32); L = cv2.cvtColor(c.astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
        if name in SOFT: L[..., 1:] += (gc[1:] - L[..., 1:]) * .35; L[..., 0] += (gc[0] - L[..., 0]) * .28
        L[..., 0] *= np.clip(gc[0] / max(1, mean[0]), .75, 1.2) ** .6; c = cv2.cvtColor(np.clip(L, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)
        s = np.zeros((h + 12, w0 + 12), np.float32); cv2.ellipse(s, (w0 // 2 + 6, (h // 2 if name in FLAT else h - 12) + 7), (max(2, int((w0 - 16) * .44)), max(2, int((h - 16) * (.36 if name in FLAT else .12)))), 0, 0, 360, 1, -1); s = cv2.GaussianBlur(s, (0, 0), 2.5)[6:6 + h, 6:6 + w0][y0 - Y:y1 - Y, x0 - X:x1 - X, None]
        q = out[y0:y1, x0:x1]; q *= 1 - s * {'lily': .1, 'twig': .05, 'clover': .1}.get(name, .22); out[y0:y1, x0:x1] = q * (1 - al) + c * al; n[name] = n.get(name, 0) + 1
    print('  심음', n); return np.clip(out, 0, 255).astype(np.uint8)


def lip(im, m):      # 풀빛(어두운 것, 밝은 것): 전투에서 턱 위로 늘어지는 풀에 쓴다
    a = cv2.resize(im, (m['w'] * 8, m['h'] * 8), interpolation=cv2.INTER_AREA); t = np.kron(np.array(m['tiles']).reshape(m['h'], m['w']), np.ones((8, 8), int)); p = a[t <= GRASS2] if (t <= GRASS2).any() else a.reshape(-1, 3); v = p.sum(1).argsort(); hx = lambda q: '#%02x%02x%02x' % tuple(int(x) for x in q[::-1]); return [hx(p[v[:len(v) // 3]].mean(0)), hx(p[v[-len(v) // 3:]].mean(0))]


if __name__ == '__main__':
    A = sys.argv[1:]
    PK = json.load(open(os.path.join(HERE, 'ref', 'ground.json')))
    if A[0] == 'flat':      # 색만 있는 밑그림: 전체 한 장과 조각 넷
        os.makedirs(A[2], exist_ok=True); TEX = '/none'
        for k, m in json.load(open(A[1]))['maps'].items():
            if k not in A[3:]: continue
            P = parts(m); W, H = size(P[0][3], P[0][4]); a, b = P[0][3], P[0][4]; big = ctl(m, f'{A[2]}/{k}.png', (round(m['w'] * W / a), round(m['h'] * H / b)), True)
            for n, x, y, _, _ in P: X, Y = round(x * W / a), round(y * H / b); cv2.imwrite(f'{A[2]}/{k}{n}.png', cv2.copyMakeBorder(big[Y:Y + H, X:X + W], 0, max(0, Y + H - big.shape[0]), 0, max(0, X + W - big.shape[1]), cv2.BORDER_REPLICATE))
            print(k, big.shape[1::-1], (W, H))
    elif A[0] == 'ctl':
        os.makedirs(A[2], exist_ok=True)
        def one(k, m):
            ctl(m, f'{A[2]}/{k}.png'); P = parts(m); w0 = PK.get(k); w0 = cv2.imread(os.path.join(A[2], '..', '..', w0[0] if isinstance(w0, list) else w0)) if w0 else None
            if len(P) > 1:
                W, H = size(P[0][3], P[0][4]); a, b = P[0][3], P[0][4]; big = ctl(m, None, (round(m['w'] * W / a), round(m['h'] * H / b)))
                if w0 is not None: low = lambda q: cv2.GaussianBlur(q.astype(np.float32), (0, 0), .8 * W / a); big = np.clip(big + .9 * (low(cv2.resize(w0, big.shape[1::-1], interpolation=cv2.INTER_CUBIC)) - low(big)), 0, 255).astype(np.uint8)      # 먼저 칠한 전체 그림의 색을 입힌다. 조각끼리 색이 이어진다
                for n, x, y, _, _ in P: X, Y = round(x * W / a), round(y * H / b); cv2.imwrite(f'{A[2]}/{k}{n}.png', cv2.copyMakeBorder(big[Y:Y + H, X:X + W], 0, max(0, Y + H - big.shape[0]), 0, max(0, X + W - big.shape[1]), cv2.BORDER_REPLICATE))
            return k, len(P), size(P[0][3], P[0][4])
        with concurrent.futures.ThreadPoolExecutor(8) as X: [print(*r) for r in X.map(lambda q: one(*q), json.load(open(A[1]))['maps'].items())]
    elif A[0] == 'deco':      # 낱장에 번호를 붙여 늘어놓는다: ground.py deco <gen/all> 나올.jpg 낱장.png …
        rows = []
        for f in A[3:]:
            P = sheet(os.path.join(A[1], f)); r = np.full((0, 1500, 3), 150, np.uint8); C = []
            for i, a in enumerate(P):
                k = 130 / max(a.shape[:2]); q = cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); c = np.full((150, 150, 3), (120, 170, 150), np.float32); h, w = q.shape[:2]; al = q[..., 3:] / 255; c[18:18 + h, 10:10 + w] = c[18:18 + h, 10:10 + w] * (1 - al) + q[..., :3] * al; c = c.astype(np.uint8).copy(); cv2.putText(c, str(i), (4, 16), 0, .55, (0, 0, 0), 2); C.append(c)
            C += [np.zeros((150, 150, 3), np.uint8)] * (-len(C) % 10); head = np.zeros((24, 1500, 3), np.uint8); cv2.putText(head, f + ' ' + str(len(P)), (6, 17), 0, .55, (255, 255, 255), 1); rows += [head] + [np.hstack(C[i:i + 10]) for i in range(0, len(C), 10)]
        cv2.imwrite(A[2], np.vstack(rows), [1, 88])
    else:      # pack: 고른 그림 = {지역: 그림} 또는 {지역: [전체 그림, 조각 0, 1, 2, 3]} 또는 {작은 방: "+지역"}(그 지역 그림에서 바닥과 바위 결을 떠서 만든다)
        out = A[A.index('--out') + 1] if '--out' in A else os.path.join(HERE, '..', 'art'); gen = A[1]; pick = PK; D = json.load(open(os.path.join(gen, '..', 'maps.json')))['maps']; F = os.path.join(out, 'meta.json'); tot = 0
        only = [a for a in A[2:] if not a.startswith('--') and a != out]; new = {}
        for k, p in pick.items():
            if only and k not in only: continue
            m = D[k]; z = p[1:] if p[0] == '+' else k; o = D[z]; q = pick[z]; q = q if isinstance(q, list) else [None, q]; big = lambda a: next((f for f in (os.path.join(gen, '..', 'grounds', a.replace('/', '_')),) if os.path.exists(f)), os.path.join(gen, a)); im = np.clip(join(o, [big(a) for a in q[1:]], cv2.imread(os.path.join(gen, q[0])) if q[0] else None), 0, 255).astype(np.uint8)
            if z != k:
                T = np.kron(np.array(o['tiles']).reshape(o['h'], -1), np.ones((4, 4), int)); far = lambda a, d: cv2.distanceTransform(a.astype(np.uint8), cv2.DIST_L2, 5) > d * 4; rock = T == WALL; rock[:-2] |= rock[2:].copy(); im = ctl(m, None, (m['w'] * UP, m['h'] * UP), True, [scoop(im, far(a, d), m['w'], m['h'], i) for i, (a, d) in enumerate((((T == CAVE) & ~rock, .7), (T == WALL, .6)))])
            im = plant(im, m, gen) if m['theme'] in PLANT and any(os.path.basename(a)[0] in 'qa' for a in q[1:]) else im; f = f'{out}/g_{k}.webp'; cv2.imwrite(f, im, [cv2.IMWRITE_WEBP_QUALITY, 70])
            t = cv2.imencode('.webp', cv2.resize(im, (64, round(64 * m['h'] / m['w'])), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 60])[1]; new['g_' + k] = {'lip': lip(im, m), 'tiny': base64.b64encode(t.tobytes()).decode()}; tot += os.path.getsize(f); print(k, im.shape[1::-1], os.path.getsize(f) // 1024, 'KB', new['g_' + k]['lip'])
        M = json.load(open(F)) if os.path.exists(F) else {}; M.update(new); json.dump(M, open(F, 'w'), separators=(',', ':')); print('sum', tot // 1024, 'KB')
