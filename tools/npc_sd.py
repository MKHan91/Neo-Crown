#!/usr/bin/env python3
"""마을 사람을 주인공과 같은 등신(머리가 키의 4할)으로 맞춘다. 새로 그리지 않고, 서 있는 그림(n_)과 움직임(nm_)의 머리를 키우고 몸을 줄여 부드럽게 휜다.
  python3 tools/npc_sd.py [이름…]      pic-sheet.py 나 npc-anim.py 로 주민을 다시 넣은 다음에 돌린다. 이미 맞춘 그림(자리표의 sd)은 건너뛴다
SD 의 값은 발 자리에서 잰 게임 단위(위가 +)이고, 주민의 그림을 새로 그리면 다시 잰다. 처음부터 머리가 큰 사람(moss glow miner ferry fisher book shop trainer kid girl2)은 여기에 없다. 필요: opencv-python-headless numpy"""
import json, math, os, sys
import cv2, numpy as np
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
#  목 x, 턱 y, 머리 가운데 x·y, 머리 반너비·반높이, 배율: 머리, 몸 세로, 몸 가로
SD = {
    'chief': (0, 18.6, -.6, 23.2, 5.2, 5.4, 1.34, .85, .97), 'inn': (.3, 21.2, -.6, 25, 5.2, 4.4, 1.5, .78, .98), 'pet': (.3, 19, 0, 23.5, 5, 4.8, 1.32, .84, .98), 'smith': (.5, 20.6, .7, 25.3, 4.4, 5.1, 1.34, .86, 1), 'granpa': (2.5, 18.5, 3, 23, 4.6, 4.8, 1.4, .84, .95),
    'berry': (.2, 17.9, 0, 22.5, 5.3, 5, 1.25, .88, .98), 'forgem': (.3, 21.6, -.3, 26.6, 4.9, 5.3, 1.36, .82, .98), 'gem': (.3, 19, -.6, 23.8, 5.3, 5.6, 1.28, .86, .98), 'coal': (.2, 18.8, -.3, 25, 6, 6.6, 1.15, .9, 1), 'porter': (1, 23.2, 1, 28.4, 5.4, 5.4, 1.36, .79, .98), 'pedlar': (.4, 19.2, .2, 23.9, 4.8, 4.9, 1.32, .85, .98),
    'lake': (.3, 20.8, 0, 25.2, 4.8, 4.7, 1.42, .8, .98), 'lady': (2.2, 21.2, -1, 25, 9.5, 8.5, 1.6, .78, .97), 'page': (.6, 22.6, .4, 27.2, 4.6, 4.9, 1.48, .78, .98), 'guard': (.4, 21.8, -1.8, 27.6, 7.4, 7, 1.32, .82, .97), 'bishop': (1, 20, .2, 24.4, 5.2, 4.8, 1.42, .82, .98), 'flower': (.2, 17.3, .2, 22.2, 6.4, 5, 1.2, .88, .98)}
HOLD = {'chief': (5, 14.5, 0), 'gem': (5, 14.5, 0), 'guard': (5.2, 17, -.11), 'coal': (4.7, 14, 0)}      # 손에 든 것이 머리에 끌려가 휘지 않게: 이 x 오른쪽, 이 y 위(끝은 위로 갈수록 x 가 옮겨 가는 기울기)
LAYER = {'smith'}      # 팔이 머리 위로 지나간다: 몸을 먼저 휘고, 키운 머리를 그 위에 덮는다
FOLLOW = {'page'}      # 고개를 깊이 숙인다: 머리를 첫 장이 아니라 바로 앞 장과 견주어 따라간다
LIMIT = {'smith': (1.3, .6)}      # 머리가 이만큼만 움직인다. 팔을 머리로 잘못 보지 않게


def cell(s, r, i): x, y, w, h = r[:4]; n = r[7] if len(r) > 7 else 1; x += i % n * (w + 2); y += i // n * (h + 2); return s[y:y + h, x:x + w]
def take(im, x, y, ax, ay, px):      # 단위 자리 x, y 의 색을 떠 온다. 투명한 둘레가 검게 번지지 않게 투명도를 곱해서 뜬다
    p = im.astype(np.float32); p[..., :3] *= p[..., 3:] / 255; q = np.clip(cv2.remap(p, (x * px + ax - .5).astype(np.float32), (ay - y * px - .5).astype(np.float32), cv2.INTER_CUBIC), 0, 255); a = q[..., 3:]; q[..., :3] = np.where(a > 0, q[..., :3] * 255 / np.maximum(a, 1), 0); return q
def u8(q): return np.clip(q, 0, 255).astype(np.uint8)
def over(a, b): A, B = a.astype(np.float32), b.astype(np.float32); p, q = B[..., 3:] / 255, A[..., 3:] / 255; o = p + q * (1 - p); return u8(np.dstack([(B[..., :3] * p + A[..., :3] * q * (1 - p)) / np.maximum(o, 1e-4), o * 255]).round())      # b 를 a 위에
def room(im, ax, ay, px, P):      # 나올 그림의 단위 자리표와 발 자리
    nx, ny, cx, cy, rw, rh, hs, bv, bh = P; h, w = im.shape[:2]; L, U = ax / px * max(bh, 1) + 9, ny * bv + (ay / px - ny) * hs + 1.5; X, Y = np.meshgrid((np.arange(math.ceil((L + (w - ax) / px * max(bh, 1) + 9) * px)) + .5) / px - L, U - (np.arange(math.ceil((U + (h - ay) / px + .4) * px)) + .5) / px); return X, Y, L * px, U * px
def body(im, ax, ay, px, P, arm=0):      # 머리에 끌리지 않는 몸. arm: 이 높이 위의 팔은 커진 머리만큼 올리고 뒤로 밀어, 망치가 머리에 가리지 않게
    nx, ny, cx, cy, rw, rh, hs, bv, bh = P; X, Y, ox, oy = room(im, ax, ay, px, P); x, y = X / bh, Y / bv
    if arm: a = ny * bv; b = a + (arm - ny) * hs; y = np.where(Y <= a, y, np.where(Y <= b, ny + (Y - a) / hs, arm + (Y - b) / .92)); x = np.where((X < nx * bh) & (y > ny), nx + (X - nx * bh) / ((1 + .3 * np.clip((y - ny) / 3, 0, 1)) * bh), x)
    return u8(take(im, x, y, ax, ay, px)), ox, oy
def warp(im, ax, ay, px, P):      # 머리와 몸 사이를 부드럽게 잇는 휨. 나올 자리마다 원래 자리를 되짚어 찾는다
    nx, ny, cx, cy, rw, rh, hs, bv, bh = P; X, Y, ox, oy = room(im, ax, ay, px, P); X, Y = X.astype(np.float32), Y.astype(np.float32); up = Y > ny * bv
    def go(x, y): d = np.sqrt(((x - cx) / rw) ** 2 + ((y - cy) / rh) ** 2); t = np.clip((d - 1) / .75, 0, 1); g = 1 - t * t * (3 - 2 * t); g = np.where(y < ny, g * np.clip(1 - (ny - y) / 3.2, 0, 1), g); return (nx * bh + (x - nx) * hs) * g + x * bh * (1 - g), (ny * bv + (y - ny) * hs) * g + y * bv * (1 - g)
    y = np.where(up, ny + (Y - ny * bv) / hs, Y / bv).astype(np.float32); x = np.where(up, nx + (X - nx * bh) / hs, X / bh).astype(np.float32)
    for _ in range(60): fx, fy = go(x, y); x -= np.clip((fx - X) * .45, -.6, .6); y -= np.clip((fy - Y) * .45, -.6, .6)
    return u8(take(im, x, y, ax, ay, px)), ox, oy
def one(who, im, ax, ay, px, dx=0, dy=0):      # 한 장. dx, dy: 머리가 첫 장보다 움직인 만큼
    nx, ny, cx, cy, *k = SD[who]; P = nx + dx, ny + dy, cx + dx, cy + dy, *k; nx, ny, cx, cy, rw, rh, hs, bv, bh = P
    if who in LAYER: b, ox, oy = body(im, ax, ay, px, P, cy + rh - .4); X, Y, *_ = room(im, ax, ay, px, P); x, y = nx + (X - nx * bh) / hs, ny + (Y - ny * bv) / hs; q = take(im, x, y, ax, ay, px); q[..., 3] *= np.clip((1.06 - np.sqrt(((x - cx) / rw) ** 2 + ((y - cy) / rh) ** 2)) / .12, 0, 1); return over(b, u8(q)), ox, oy
    if who not in HOLD: return warp(im, ax, ay, px, P)
    x0, y0, s = HOLD[who]; h, w = im.shape[:2]; X, Y = (np.arange(w) + .5 - ax) / px, (ay - np.arange(h)[:, None] - .5) / px; m = ((X > x0 + dx + s * (Y - y0)) & (Y > y0))[..., None]; a, ox, oy = warp(im * ~m, ax, ay, px, P); return over(body(im * m, ax, ay, px, P)[0], a), ox, oy
def track(who, L, ax, ay, px):      # 장마다 머리가 첫 장에서 얼마나 움직였나(단위)
    nx, ny, cx, cy, rw, rh = SD[who][:6]; e = int(6 * px); F = [cv2.copyMakeBorder((c[..., :3].astype(np.float32) * c[..., 3:] / 255 + 200 * (1 - c[..., 3:].astype(np.float32) / 255)).astype(np.uint8), e, e, e, e, cv2.BORDER_CONSTANT, value=(200, 200, 200)) for c in L]
    x0, x1, y0, y1 = int(ax + (cx - rw) * px) + e, int(ax + (cx + rw) * px) + e, int(ay - (cy + rh) * px) + e, int(ay - ny * px) + e; w, h = x1 - x0, y1 - y0; X, Y, out, near = x0, y0, [(0, 0)], who in FOLLOW; sx, sy = [int((2.6 if near else v) * px) for v in LIMIT.get(who, (5, 5))]
    for a, b in zip(F, F[1:]):
        if not near: X, Y, a = x0, y0, F[0]
        u, v = max(0, X - sx), max(0, Y - sy); *_, (mx, my) = cv2.minMaxLoc(cv2.matchTemplate(b[v:Y + h + sy, u:X + w + sx], a[Y:Y + h, X:X + w], cv2.TM_CCOEFF_NORMED)); X, Y = u + mx, v + my; out.append((round((X - x0) / px, 2), round((y0 - Y) / px, 2)))
    return out
def trim(L, ox, oy): ys, xs = np.where(np.max([c[..., 3] for c in L], 0) > 8); x, y = max(0, xs.min() - 1), max(0, ys.min() - 1); return [c[y:ys.max() + 2, x:xs.max() + 2] for c in L], round(ox - x, 1), round(oy - y, 1)      # 모든 장에 공통인 빈 둘레를 잘라 낸다
def still(who, s, m): r = m['f']['idle']; c, ox, oy = one(who, cell(s, r, 0), *r[4:7]); [c], ox, oy = trim([c], ox, oy); m['f']['idle'] = [0, 0, c.shape[1], c.shape[0], ox, oy, r[6]]; return c
def moves(who, s, m):
    rows, y = [], 0
    for A in m['m'].values():
        r = A['r']; L = [cell(s, r, i) for i in range(A['n'])]; C = [one(who, c, *r[4:7], *d) for c, d in zip(L, track(who, L, *r[4:7]))]; U = max(c[2] for c in C); D = max(c[0].shape[0] - c[2] for c in C)      # 머리가 오르내리면 위 여백이 달라진다: 발 자리를 맞춘다
        L = [cv2.copyMakeBorder(c, t, max(0, math.ceil(U + D) - t - c.shape[0]), 0, 0, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0)) for c, _, oy in C for t in [round(U - oy)]]; h = min(c.shape[0] for c in L); L, ox, oy = trim([c[:h] for c in L], C[0][1], U); h, w = L[0].shape[:2]; n = 2016 // (w + 2)
        S = np.zeros(((len(L) + n - 1) // n * (h + 2) - 2, n * (w + 2) - 2, 4), np.uint8); [cell(S, [0, 0, w, h, 0, 0, 0, n], i).__setitem__(..., c) for i, c in enumerate(L)]; A['r'] = [0, y, w, h, ox, oy, r[6], n]; rows.append(S); y += S.shape[0] + 2
        if 'at' in A: A['at'] = [round(A['at'][0] * SD[who][8], 1), round(A['at'][1] * SD[who][7], 1)]
    Z = np.zeros((y - 2, max(a.shape[1] for a in rows), 4), np.uint8); y = 0
    for a in rows: Z[y:y + a.shape[0], :a.shape[1]] = a; y += a.shape[0] + 2
    return Z


if __name__ == '__main__':
    F = os.path.join(ART, 'meta.json'); meta = json.load(open(F))
    for who, k in SD.items():
        for name, make, q in (('n_' + who, still, 92), ('nm_' + who, moves, 88)):
            if (sys.argv[1:] and who not in sys.argv[1:]) or name not in meta or 'sd' in meta[name]: continue
            f = os.path.join(ART, name + '.webp'); m = meta[name]; im = make(who, cv2.imread(f, cv2.IMREAD_UNCHANGED), m); m['h'] = round(k[1] * k[7] + (m['h'] - k[1]) * k[6], 1); m['sd'] = 1; cv2.imwrite(f, im, [cv2.IMWRITE_WEBP_QUALITY, q]); print(name, im.shape[1::-1], os.path.getsize(f) // 1000, 'KB')
    json.dump(meta, open(F, 'w'), ensure_ascii=False, separators=(',', ':'))
