#!/usr/bin/env python3
"""전직 그림 시트를 단별로 잘라 art/ 에 넣는다. 단마다 <이름><단>.webp 한 장 = 기본 자세 + 동작 네 장.
  python3 tools/art-sheet.py look  시트.png inf 1              # 가로 3 × 세로 2: 보병 1~6단의 기본 자세
  python3 tools/art-sheet.py moves 시트.png inf 1              # 가로 4 × 세로 3: 1~3단의 걷기 두 장, 치켜든 자세, 휘두른 자세
배경은 테두리에서 가장 흔한 단색(마젠타·초록 권장)으로 보고 지운다. 왼쪽을 보는 그림이면 --flip.
필요: pip install opencv-python-headless numpy
"""
import argparse, json, os, sys
import cv2, numpy as np
A = argparse.ArgumentParser(); A.add_argument('kind', choices=['look', 'moves']); A.add_argument('sheet'); A.add_argument('name', choices=['inf', 'pike', 'cav', 'arc', 'mage', 'priest', 'girl']); A.add_argument('first', type=int)
A.add_argument('--flip', action='store_true'); A.add_argument('--out', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art'))
MOVES = ['w1', 'w2', 'up', 'hit']; UNIT = {'cav': 35}; TALL = 340      # 기본 자세의 몸 키(픽셀 상한)


def key_out(im):      # 배경을 지운 색과 투명도
    H, W = im.shape[:2]; lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); edge = np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]); bg = np.median(edge, axis=0); b = bg[1:] - 128; bc = np.hypot(*b)
    d = cv2.GaussianBlur(np.sqrt(((lab - bg) ** 2 * [.6, 1.4, 1.4]).sum(2)), (0, 0), .7).astype(np.float32); bgr = cv2.cvtColor(np.uint8([[bg]]), cv2.COLOR_LAB2BGR)[0, 0].astype(np.float32); x = im.astype(np.float32)
    if bc < 60:      # 옅은 배경: 바깥과 이어진 곳만 지운다(밝은 갑옷이 뚫리지 않게)
        n, L = cv2.connectedComponents((d < 11).astype(np.uint8), connectivity=4); rim = np.unique(np.concatenate([L[0], L[-1], L[:, 0], L[:, -1]])); out = np.isin(L, rim[rim > 0]); al = np.ones((H, W), np.float32); near = cv2.dilate(out.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; al[near] = np.clip((d[near] - 7) / 17, 0, 1); al[out] = 0; return x, al
    v = lab[..., 1:] - 128; c = np.hypot(v[..., 0], v[..., 1]); same = (v @ b) / np.maximum(c * bc, 1) > .97; d = np.where(same & (c > .3 * bc), np.minimum(d, np.maximum(0, .75 - c / bc) * 140), d).astype(np.float32)      # 배경색이 어두워지거나 옅어진 것(그림자·표시)도 배경
    al = np.clip((d - 30) / 65, 0, 1); near = cv2.dilate((al < .5).astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1) > 0; al = np.where(near, al, 1.0).astype(np.float32); al[d < 34] = 0
    t = np.maximum(al, .12)[..., None]; x = np.where(al[..., None] > .98, x, np.clip((x - (1 - t) * bgr) / t, 0, 255)); band = cv2.GaussianBlur((al < .5).astype(np.float32), (0, 0), 5); w = np.clip(band * 4, 0, 1)      # 가장자리에 밴 배경색을 뺀다
    if b[0] > 0: s = np.maximum(0, np.minimum(x[..., 0], x[..., 2]) - x[..., 1]) * w; x[..., 0] -= s; x[..., 2] -= s * .8
    else: x[..., 1] -= np.maximum(0, x[..., 1] - np.maximum(x[..., 0], x[..., 2])) * w
    return np.clip(x, 0, 255), al


def figures(path, cols, rows, flip):      # 칸마다: 그림(BGRA), 발 가운데 x, 발바닥 y, 몸 키, 머리 x
    im = cv2.imread(path)
    if im is None: sys.exit('그림을 읽지 못했습니다: ' + path)
    x, al = key_out(im); H, W = al.shape; cw, ch = W / cols, H / rows; n, L, st, ct = cv2.connectedComponentsWithStats((al > .4).astype(np.uint8), connectivity=8); big = {}
    for i in range(1, n):
        if st[i, 4] > cw * ch * .04: big.setdefault((min(rows - 1, int(ct[i][1] // ch)), min(cols - 1, int(ct[i][0] // cw))), []).append(i)
    if len(big) < cols * rows: sys.exit(f'{path}: 캐릭터가 {cols * rows}명이어야 하는데 {len(big)}칸에서만 찾았습니다.')
    own = {i: k for k, ids in big.items() for i in ids}; dist = {k: cv2.distanceTransform((~np.isin(L, ids)).astype(np.uint8), cv2.DIST_L2, 3) for k, ids in big.items()}      # 떨어진 불꽃·깃털은 가장 가까운 사람 것으로
    for i in range(1, n):
        if i in own or st[i, 4] < 12: continue
        ys, xs = np.where(L[st[i, 1]:st[i, 1] + st[i, 3], st[i, 0]:st[i, 0] + st[i, 2]] == i); ys += st[i, 1]; xs += st[i, 0]; k = min(dist, key=lambda q: dist[q][ys, xs].min())
        if dist[k][ys, xs].min() < ch * .2: own[i] = k
    out = []
    for r in range(rows):
        for c in range(cols):
            m = cv2.dilate(np.isin(L, [i for i, k in own.items() if k == (r, c)]).astype(np.uint8), np.ones((3, 3), np.uint8)); ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            g = np.dstack([x[y0:y1, x0:x1], (al * m)[y0:y1, x0:x1] * 255]).astype(np.float32); g = g[:, ::-1].copy() if flip else g; k = max(3, int(ch * .03)) | 1; by, bx = np.where(cv2.morphologyEx((g[..., 3] > 128).astype(np.uint8), cv2.MORPH_OPEN, np.ones((k, k), np.uint8)))      # 무기처럼 가는 것은 빼고 몸만 잰다
            foot = by.max() + 1; hh = foot - by.min(); low = bx[by > foot - hh * .1]; mid = np.median(bx); top = by[np.abs(bx - mid) < hh * .16].min(); h = foot - top; hx = np.median(bx[(by >= top) & (by < top + h * .22) & (np.abs(bx - mid) < h * .3)]); out.append((g, (low.min() + low.max()) / 2, foot, h, hx))
    return out


def scale(g, k):      # 투명한 곳의 색이 번지지 않게 줄인다
    p = g.copy(); p[..., :3] *= p[..., 3:] / 255; p = cv2.resize(p, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else p; p[..., :3] = np.clip(p[..., :3] / np.maximum(p[..., 3:] / 255, .004), 0, 255); return p.astype(np.uint8)


def save(out, meta, name, parts):      # parts: [(이름, 그림, ax, ay, px)] 를 가로로 이어 한 장으로
    H = max(p[1].shape[0] for p in parts); W = sum(p[1].shape[1] + 2 for p in parts); S = np.zeros((H, W, 4), np.uint8); x = 0; m = meta[name]; m['f'] = {}
    for n, g, ax, ay, px in parts: S[:g.shape[0], x:x + g.shape[1]] = g; m['f'][n] = [x, 0, g.shape[1], g.shape[0], round(ax, 1), round(ay, 1), round(px, 3)]; x += g.shape[1] + 2
    cv2.imwrite(os.path.join(out, name + '.webp'), S, [cv2.IMWRITE_WEBP_QUALITY, 90])


if __name__ == '__main__':
    a = A.parse_args(); os.makedirs(a.out, exist_ok=True); f = os.path.join(a.out, 'meta.json'); meta = json.load(open(f)) if os.path.exists(f) else {}; unit = UNIT.get(a.name, 30)
    if a.kind == 'look':
        F = figures(a.sheet, 3, 2, a.flip); size = float(np.median([q[3] for q in F])); k = min(1, TALL / size); px = size * k / unit
        for j, (g, ax, ay, bh, hx) in enumerate(F):
            name = a.name + str(a.first + j); h = round(bh * k / px, 1); meta[name] = dict(h=h, face=[round((hx - ax) * k / px, 1), round(-h * .84, 1), round(h * .19, 1)]); save(a.out, meta, name, [('idle', scale(g, k), ax * k, ay * k, px)]); print(name, '키', h)
    else:
        F = figures(a.sheet, 4, 3, a.flip)
        for r in range(3):
            name = a.name + str(a.first + r); m = meta[name]; S = cv2.imread(os.path.join(a.out, name + '.webp'), cv2.IMREAD_UNCHANGED); q = m['f']['idle']; row = F[r * 4:r * 4 + 4]; px = max(row[0][3], row[1][3]) / m['h']      # 걷는 자세의 키를 기본 자세에 맞춘다
            save(a.out, meta, name, [('idle', S[:q[3], q[0]:q[0] + q[2]], q[4], q[5], q[6])] + [(MOVES[i], scale(g, 1), ax, ay, px) for i, (g, ax, ay, bh, hx) in enumerate(row)]); print(name, '동작', round(px, 2))
    json.dump(meta, open(f, 'w'), separators=(',', ':'), default=float)
