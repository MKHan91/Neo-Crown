#!/usr/bin/env python3
"""들판과 보스 땅의 바닥을 한 장의 그림으로 만든다. 칸 무늬를 이어 붙이지 않으므로 네모난 이음매가 없다.
  1) python tools/ground.py ctl  <지도 자료.json> <나갈 폴더>      칸 지도 → 길·물·벽을 둥글게 다듬은 밑그림(그림 모델에게 줄 것)
  2) python tools/ground.py pack <gen/all> [지역 …] [--out art]     고른 그림(tools/ref/ground.json) → art/g_<지역>.webp 과 자리표
지도 자료는 keep/mapdata.cjs 가 만든 {maps:{id:{w,h,theme,tiles,…}}} 이다. 위에서 곧게 내려다본 땅이고, 나무·바위는 게임이 위에 세운다.
벽은 게임과 같은 자리에 둔다: 윗면은 반 칸 위로 올라가 있고, 아래가 트인 곳에 반 칸 높이의 앞면이 보인다."""
import base64, concurrent.futures, json, os, sys
import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); GRASS, GRASS2, PATH, WATER, STONE, CAVE, FLOOR, CARPET, WOOD, WALL = range(10)
TEX = os.environ.get('TEX', os.path.join(HERE, 'ref', 'tex'))      # 밑그림에만 쓰는 옛 칸 무늬(f_*.webp, c_*.webp). 없으면 색만 칠한다
LAP = 8      # 조각끼리 겹치는 칸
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


def ctl(m, out, fit=None):
    w, h, T = m['w'], m['h'], np.array(m['tiles'], np.uint8).reshape(m['h'], m['w']); W, H = fit or size(w, h); px, py = W / w, H / h; L = LOOK[m['theme']]; r = np.random.default_rng(7)
    def noise(cell, amp): n = r.standard_normal((int(h / cell) + 3, int(w / cell) + 3)).astype(np.float32); return cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC) * amp
    gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); wx, wy = gx + noise(1.1, .1) * px, gy + noise(1.1, .1) * py
    def mask(on, soft, lift=0, cut=.5):      # 칸 → 둥근 덩어리. 지도 밖은 가장자리 칸과 같다고 본다
        a = np.pad(on.astype(np.float32), 3, mode='edge'); a = cv2.resize(a, (round((w + 6) * px), round((h + 6) * py)), interpolation=cv2.INTER_NEAREST); a = cv2.GaussianBlur(a, (0, 0), soft * px) if soft else a
        a = cv2.remap(a, wx + 3 * px, wy + 3 * py + lift * py, cv2.INTER_LINEAR) if soft else a[round(3 * py + lift * py):round(3 * py + lift * py) + H, round(3 * px):round(3 * px) + W]
        return np.clip((a - cut) * (px * .9 if soft else 99) + .5, 0, 1)
    P = lambda kind, col, k=.75: tex(f"{'c' if kind == 'face' else 'f'}_{m['theme']}" + ('' if kind == 'face' else '-' + kind), W, H, px, col, k)
    def put(im, a, col): return im * (1 - a[..., None]) + (rgb(col) if isinstance(col, str) else col) * a[..., None]
    grow = lambda a, n: cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * n + 1, 2 * n + 1)))
    floor = 'grass' if (T <= GRASS2).any() else 'cave' if (T == CAVE).any() else 'floor'; im = P(floor, L['base'], .38 if floor == 'grass' else .75); im = put(im, cv2.GaussianBlur(mask(T == GRASS2, .7), (0, 0), px * .3) * .55, L['base2'])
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
        sh = np.zeros_like(full); s = int(py * .35); sh[s:] = full[:-s]; im = put(im, cv2.GaussianBlur(np.maximum(sh, full), (0, 0), px * .12) * .45, '#1c1830'); im = put(im, full, P('face', L['face'])); im = put(im, top, P(floor, L['top'], .6)); im = put(im, np.clip(cv2.dilate(top, np.ones((3, 3))) - cv2.erode(top, np.ones((3, 3))), 0, 1) * .7, '#201a34')
        if not soft:
            for k in range(1, 3): Y = np.zeros_like(full); q = int(n * k / 3); Y[q:] = top[:-q]; im = put(im, np.clip(full - Y, 0, 1) * 0 + (np.abs(cv2.Sobel(Y, cv2.CV_32F, 0, 1)) > .5).astype(np.float32) * (full - top).clip(0, 1) * .5, '#171326')
    im = cv2.cvtColor(np.clip(im, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
    if out: cv2.imwrite(out, im)
    return im


def join(m, files, whole):      # 네 조각을 잇는다: 큰 색은 한 번에 칠한 전체 그림(whole)에서, 붓 결은 조각에서 가져오고, 겹친 자리에서는 두 그림이 가장 닮은 곳을 따라 자른다
    w, h = m['w'], m['h']; B = 1.6 * UP
    if len(files) == 1: return cv2.resize(cv2.imread(files[0]), (w * UP, h * UP), interpolation=cv2.INTER_AREA).astype(np.float32)
    low = lambda a, k=1.0: cv2.GaussianBlur(a, (0, 0), B * k); P = parts(m); base = None if whole is None else low(cv2.resize(whole, (w * UP, h * UP), interpolation=cv2.INTER_AREA).astype(np.float32)); im = []
    for (_, x, y, a, b), f in zip(P, files):
        q = cv2.resize(cv2.imread(f), (a * UP, b * UP), interpolation=cv2.INTER_AREA).astype(np.float32); im.append(q if base is None else q + (base[y * UP:(y + b) * UP, x * UP:(x + a) * UP] - low(q)) * .8)
    def seam(A, C):      # 가로로 겹친 두 그림(높이 같음)을 위에서 아래로 자르는 길
        d = np.abs(A - C).sum(2); d = cv2.GaussianBlur(d, (0, 0), 2); n, k = d.shape; c = d.copy(); back = np.zeros((n, k), np.int32)
        for i in range(1, n):
            p = np.pad(c[i - 1], 1, constant_values=1e12); s3 = np.stack([p[:-2], p[1:-1], p[2:]]); j = s3.argmin(0); back[i] = j - 1; c[i] += s3.min(0)
        x = int(c[-1].argmin()); M = np.zeros((n, k), np.float32)
        for i in range(n - 1, -1, -1): M[i, :x] = 1; x = min(k - 1, max(0, x + back[i, x]))
        return cv2.GaussianBlur(M, (0, 0), 2.2)[..., None]
    def side(A, C, over): M = seam(A[:, -over:], C[:, :over]); return np.concatenate([A[:, :-over], A[:, -over:] * M + C[:, :over] * (1 - M), C[:, over:]], 1)
    a, b = P[0][3], P[0][4]; ox, oy = (2 * a - w) * UP, (2 * b - h) * UP; T, D = side(im[0], im[1], ox), side(im[2], im[3], ox); return side(T.transpose(1, 0, 2), D.transpose(1, 0, 2), oy).transpose(1, 0, 2)


def lip(im, m):      # 풀빛(어두운 것, 밝은 것): 전투에서 턱 위로 늘어지는 풀에 쓴다
    a = cv2.resize(im, (m['w'] * 8, m['h'] * 8), interpolation=cv2.INTER_AREA); t = np.kron(np.array(m['tiles']).reshape(m['h'], m['w']), np.ones((8, 8), int)); p = a[t <= GRASS2] if (t <= GRASS2).any() else a.reshape(-1, 3); v = p.sum(1).argsort(); hx = lambda q: '#%02x%02x%02x' % tuple(int(x) for x in q[::-1]); return [hx(p[v[:len(v) // 3]].mean(0)), hx(p[v[-len(v) // 3:]].mean(0))]


if __name__ == '__main__':
    A = sys.argv[1:]
    PK = json.load(open(os.path.join(HERE, 'ref', 'ground.json')))
    if A[0] == 'ctl':
        os.makedirs(A[2], exist_ok=True)
        def one(k, m):
            ctl(m, f'{A[2]}/{k}.png'); P = parts(m); w0 = PK.get(k); w0 = cv2.imread(os.path.join(A[2], '..', '..', w0[0] if isinstance(w0, list) else w0)) if w0 else None
            if len(P) > 1:
                W, H = size(P[0][3], P[0][4]); a, b = P[0][3], P[0][4]; big = ctl(m, None, (round(m['w'] * W / a), round(m['h'] * H / b)))
                if w0 is not None: low = lambda q: cv2.GaussianBlur(q.astype(np.float32), (0, 0), .8 * W / a); big = np.clip(big + .9 * (low(cv2.resize(w0, big.shape[1::-1], interpolation=cv2.INTER_CUBIC)) - low(big)), 0, 255).astype(np.uint8)      # 먼저 칠한 전체 그림의 색을 입힌다. 조각끼리 색이 이어진다
                for n, x, y, _, _ in P: X, Y = round(x * W / a), round(y * H / b); cv2.imwrite(f'{A[2]}/{k}{n}.png', cv2.copyMakeBorder(big[Y:Y + H, X:X + W], 0, max(0, Y + H - big.shape[0]), 0, max(0, X + W - big.shape[1]), cv2.BORDER_REPLICATE))
            return k, len(P), size(P[0][3], P[0][4])
        with concurrent.futures.ThreadPoolExecutor(8) as X: [print(*r) for r in X.map(lambda q: one(*q), json.load(open(A[1]))['maps'].items())]
    else:      # pack: 고른 그림 = {지역: 그림} 또는 {지역: [전체 그림, 조각 0, 1, 2, 3]}
        out = A[A.index('--out') + 1] if '--out' in A else os.path.join(HERE, '..', 'art'); gen = A[1]; pick = PK; D = json.load(open(os.path.join(gen, '..', 'maps.json')))['maps']; F = os.path.join(out, 'meta.json'); tot = 0
        only = [a for a in A[2:] if not a.startswith('--') and a != out]; new = {}
        for k, p in pick.items():
            if only and k not in only: continue
            m = D[k]; p = p if isinstance(p, list) else [None, p]; big = lambda q: next((f for f in (os.path.join(gen, '..', 'grounds', q.replace('/', '_')),) if os.path.exists(f)), os.path.join(gen, q)); im = np.clip(join(m, [big(q) for q in p[1:]], cv2.imread(os.path.join(gen, p[0])) if p[0] else None), 0, 255).astype(np.uint8); f = f'{out}/g_{k}.webp'; cv2.imwrite(f, im, [cv2.IMWRITE_WEBP_QUALITY, 70])
            t = cv2.imencode('.webp', cv2.resize(im, (64, round(64 * m['h'] / m['w'])), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 60])[1]; new['g_' + k] = {'lip': lip(im, m), 'tiny': base64.b64encode(t.tobytes()).decode()}; tot += os.path.getsize(f); print(k, im.shape[1::-1], os.path.getsize(f) // 1024, 'KB', new['g_' + k]['lip'])
        M = json.load(open(F)) if os.path.exists(F) else {}; M.update(new); json.dump(M, open(F, 'w'), separators=(',', ':')); print('sum', tot // 1024, 'KB')
