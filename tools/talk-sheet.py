#!/usr/bin/env python3
"""대화 장면의 큰 인물: 단색 배경(초록 또는 자홍)으로 뽑은 1024×1280 그림을 오려 내고 색을 맞춰 줄인다.
  python3 tools/talk-sheet.py <나갈 폴더> <이름-표정>[@배율]=<그림.png> ...   → <나갈 폴더>/<이름-표정>.webp
색 맞추기: 새까만 선은 따뜻한 갈색으로, 진한 색은 조금 바랜 색으로, 중간 그늘에는 옅은 연보라. 필요: opencv-python-headless numpy pillow"""
import concurrent.futures, os, sys
import cv2, numpy as np
from PIL import Image
W, H = 640, 800


def key(x):      # 배경색이 얼마나 섞였나로 투명도를 정하고, 가장자리에 밴 배경색을 뺀다
    e = np.concatenate([x[:40, :60].reshape(-1, 3), x[:40, -60:].reshape(-1, 3), x[200:600, :12].reshape(-1, 3)]); b = np.median(e, 0); green = b[1] > max(b[0], b[2]); r, g, u = x[..., 0], x[..., 1], x[..., 2]
    s = g - np.maximum(r, u) if green else np.minimum(r, u) - g; s0 = float(b[1] - max(b[0], b[2]) if green else min(b[0], b[2]) - b[1]); al = np.clip(1 - (s - s0 * .16) / (s0 * .62), 0, 1)
    d = np.abs(x - b).max(-1); al = np.where(d < 26, 0, al)
    far = cv2.distanceTransform((d >= 26).astype(np.uint8), cv2.DIST_L2, 5); n, lab = cv2.connectedComponents((al < .995).astype(np.uint8)); m = np.full(n, 1e9); np.minimum.at(m, lab.ravel(), far.ravel()); m[0] = 0; al = np.where((m > 16)[lab], 1, al)      # 배경에서 떨어진 안쪽은 배경이 아니라 제 색이다(자홍 배경 앞의 보랏빛 눈동자)
    f = cv2.blur(x, (9, 9)); flat = (np.abs(x - f).max(-1) < 7).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(flat); h, w = al.shape      # 아래 모서리에 가끔 생기는 밋밋한 회색 네모(그림 엔진의 얼룩)
    for i in range(1, n):
        X, Y, A, C, S = st[i]
        if S > 250 and S > A * C * .8 and Y + C > h - 90 and (X + A > w - 110 or X < 110) and max(A, C) < 130: al[max(0, Y - 7):Y + C + 7, max(0, X - 7):X + A + 7] = 0
    n, lab, st, _ = cv2.connectedComponentsWithStats((al > .5).astype(np.uint8)); keep = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 9000]); near = cv2.dilate(keep.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; al = np.where(near, al, 0)
    a = al[..., None]; y = np.where(a > .02, (x - b * (1 - a)) / np.maximum(a, .02), x); lim = np.maximum(y[..., 0], y[..., 2]) + 6 if green else None      # 배경색을 덜어 낸 제 색
    if green: y[..., 1] = np.where(al < .995, np.minimum(y[..., 1], lim), y[..., 1])
    else: m = y[..., 1] + 26; edge = al < .995; y[..., 0] = np.where(edge & (np.minimum(y[..., 0], y[..., 2]) > m), m, y[..., 0]); y[..., 2] = np.where(edge & (y[..., 2] > m), m, y[..., 2])
    if green:      # 마법 빛무리: 초록 배경이 배어 청록 원판이 되므로 푸른빛으로 바꾸고 옅게 푼다
        q = (al < .97) & (al > .02) & (u > r + 45) & (g > r + 45) & (np.minimum(g, u) > 95); q = cv2.GaussianBlur(q.astype(np.float32), (0, 0), 3) * (al < .97); w = q[..., None]; y = y * (1 - w) + np.array([150, 225, 255]) * w; al = al * (1 - q) + np.clip(al, 0, 1) ** 1.8 * .75 * q
    return np.clip(y, 0, 255), al
def tone(x):
    x = x / 255; l = (x * [.3, .59, .11]).sum(-1, keepdims=True); x = l + (x - l) * .86; d = np.clip(1 - l / .62, 0, 1) ** 1.25; x = x + np.array([.335, .235, .25]) * d * (1 - x) * .92
    m = np.clip(1 - np.abs(l - .55) / .3, 0, 1); return np.clip((x + np.array([0, -.006, .022]) * m) * [1, .992, .975], 0, 1) * 255
def one(job):
    name, f = job; name, _, k = name.partition('@'); k = float(k or 1); x, al = key(np.asarray(Image.open(f).convert('RGB')).astype(np.float32)); x = tone(x); p = np.dstack([x * al[..., None], al * 255]).astype(np.float32); p = cv2.resize(p, (W, H), interpolation=cv2.INTER_AREA)
    if k != 1: p = cv2.warpAffine(p, np.float32([[k, 0, W * (1 - k) / 2], [0, k, H * (1 - k)]]), (W, H), flags=cv2.INTER_AREA)      # 발치를 붙인 채 인물 크기를 맞춘다
    a = np.maximum(p[..., 3:], 1) / 255; p[..., :3] = np.clip(p[..., :3] / a, 0, 255); q = os.path.join(sys.argv[1], name + '.webp'); Image.fromarray(np.clip(p, 0, 255).astype(np.uint8)).save(q, quality=82, alpha_quality=90, method=6); return name, os.path.getsize(q)


if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True); cv2.setNumThreads(2)
    with concurrent.futures.ProcessPoolExecutor(6) as ex: R = list(ex.map(one, [a.split('=', 1) for a in sys.argv[2:]]))
    print(len(R), '장', round(sum(s for _, s in R) / 1e6, 2), 'MB')
