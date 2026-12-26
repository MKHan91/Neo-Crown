#!/usr/bin/env python3
"""전직 그림 시트 한 장을 단별로 잘라 art/ 에 넣는다.
  python3 tools/art-sheet.py 시트.png inf 1 --grid 3x2          # 보병 1~6단
  python3 tools/art-sheet.py 시트.png inf 7 --grid 3x2 --flip   # 왼쪽을 보는 그림이면 뒤집는다
배경은 테두리에서 가장 흔한 단색으로 보고 지운다. 필요: pip install opencv-python-headless numpy
"""
import argparse, json, os, sys
import cv2, numpy as np
A = argparse.ArgumentParser(); A.add_argument('sheet'); A.add_argument('cls', choices=['inf', 'pike', 'cav', 'arc', 'mage', 'priest']); A.add_argument('first', type=int)
A.add_argument('--grid', default='3x2'); A.add_argument('--flip', action='store_true'); A.add_argument('--out', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')); a = A.parse_args()
cols, rows = map(int, a.grid.split('x')); im = cv2.imread(a.sheet)
if im is None: sys.exit('그림을 읽지 못했습니다: ' + a.sheet)
H, W = im.shape[:2]; up = max(1, round(420 * rows / H)); im = cv2.resize(im, None, fx=up, fy=up, interpolation=cv2.INTER_CUBIC); H, W = im.shape[:2]
lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); edge = np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]); bg = np.median(edge, axis=0)
key = np.hypot(*(bg[1:] - 128)) > 60; d = cv2.GaussianBlur(np.sqrt(((lab - bg) ** 2 * [.6, 1.4, 1.4]).sum(2)), (0, 0), .8).astype(np.float32); lo, hi = (30, 95) if key else (7, 24)
if key:      # 마젠타·초록 배경: 몸속 빈틈과, 배경색이 어두워진 바닥 그림자까지 지운다
    v, b = lab[..., 1:] - 128, bg[1:] - 128; c = np.hypot(v[..., 0], v[..., 1]); same = (v @ b) / np.maximum(c * np.hypot(*b), 1) > .97; d = np.where(same & (c > .3 * np.hypot(*b)), np.minimum(d, np.maximum(0, (.75 - c / np.hypot(*b))) * 140), d).astype(np.float32); out = d < hi
else:                     # 옅은 배경: 바깥과 이어진 곳만 지운다(밝은 갑옷이 뚫리지 않게)
    n, L = cv2.connectedComponents((d < lo + 4).astype(np.uint8), connectivity=4); rim = np.unique(np.concatenate([L[0], L[-1], L[:, 0], L[:, -1]])); out = np.isin(L, rim[rim > 0])
near = cv2.dilate(out.astype(np.uint8), np.ones((2 * up + 1,) * 2, np.uint8)) > 0; al = np.ones((H, W), np.float32); al[near] = np.clip((d[near] - lo) / (hi - lo), 0, 1); al[out & (d < lo + 4)] = 0
bgc = cv2.cvtColor(np.uint8([[bg]]), cv2.COLOR_LAB2BGR)[0, 0].astype(np.float32); t = np.maximum(al, .1)[..., None]; col = np.where(al[..., None] > .98, im, np.clip((im - (1 - t) * bgc) / t, 0, 255)).astype(np.uint8)
n, L, st, ct = cv2.connectedComponentsWithStats((al > .5).astype(np.uint8), connectivity=8); cw, ch = W / cols, H / rows; cells = {}
for i in range(1, n):
    if st[i, 4] > cw * ch * .0008: cells.setdefault((min(rows - 1, int(ct[i][1] // ch)), min(cols - 1, int(ct[i][0] // cw))), []).append(i)
cut = []
for r in range(rows):
    for c in range(cols):
        ids = cells.get((r, c))
        if not ids or max(st[i, 4] for i in ids) < cw * ch * .04: sys.exit(f'{r + 1}번째 줄 {c + 1}번째 칸에서 캐릭터를 찾지 못했습니다. 칸 수(--grid)를 확인하세요.')
        m = cv2.dilate(np.isin(L, ids).astype(np.uint8), np.ones((2 * up + 1,) * 2, np.uint8)); ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        rgba = np.dstack([col[y0:y1, x0:x1], (al * m * 255)[y0:y1, x0:x1].astype(np.uint8)]);  rgba = rgba[:, ::-1].copy() if a.flip else rgba
        k = max(3, int((y1 - y0) * .035)) | 1; body = cv2.morphologyEx((rgba[..., 3] > 128).astype(np.uint8), cv2.MORPH_OPEN, np.ones((k, k), np.uint8)); by, bx = np.where(body)      # 무기처럼 가는 것은 빼고 몸만 잰다
        foot = by.max() + 1; low = bx[by > foot - (foot - by.min()) * .1]; ax = (low.min() + low.max()) / 2; mid = by[np.abs(bx - np.median(bx)) < (foot - by.min()) * .16]; top = mid.min(); cut.append((rgba, float(ax), int(foot), int(foot - top), float(np.median(bx[(by >= top) & (by < top + (foot - top) * .22) & (np.abs(bx - np.median(bx)) < (foot - top) * .3)]))))
size = float(np.median([c[3] for c in cut])); unit = 35 if a.cls == 'cav' else 30; k = min(1, 360 / size); meta = {}; os.makedirs(a.out, exist_ok=True); f = os.path.join(a.out, 'meta.json')
if os.path.exists(f): meta = json.load(open(f))
for j, (g, ax, ay, bh, hx) in enumerate(cut):
    p = g.astype(np.float32); p[..., :3] *= p[..., 3:] / 255; p = cv2.resize(p, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else p; p[..., :3] = np.clip(p[..., :3] / np.maximum(p[..., 3:] / 255, .004), 0, 255)
    name = a.cls + str(a.first + j); cv2.imwrite(os.path.join(a.out, name + '.webp'), p.astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); px = size * k / unit; h = round(bh * k / px, 1)
    meta[name] = dict(ax=round(ax * k, 1), ay=round(ay * k, 1), px=round(px, 2), h=h, face=[round((hx - ax) * k / px, 1), round(-h * .84, 1), round(h * .19, 1)]); print(name, p.shape[1], 'x', p.shape[0], '키', h)
json.dump(meta, open(f, 'w'), indent=1)
