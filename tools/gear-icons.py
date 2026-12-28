#!/usr/bin/env python3
"""장비 그림 만들기: python3 tools/gear-icons.py   (opencv-python, numpy, cairocffi)
art/gear/<종류>.webp 한 장에 1~12등급이 왼쪽부터 놓인다(한 칸 128×128). one 은 하나뿐인 장신구, use 는 물약과 알이다.
무기, 방패, 갑옷, 신발은 그 단의 캐릭터 그림에서 잘라 쓰고, 캐릭터에게 없는 것은 같은 화풍으로 그린다.
캐릭터 그림(art/inf1.webp …)을 새로 그렸으면 다시 돌린다. 자세나 크기가 달라졌으면 아래 좌표도 고친다."""
import json, os, re, sys
import cv2, numpy as np, cairocffi as cairo
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art'); OUT = os.path.join(ROOT, 'gear')
N, Q = 128, 2; B = 96 * Q      # 한 칸 크기. 그릴 때의 좌표는 0..96 이고 Q 배로 그린다
M = json.load(open(os.path.join(ROOT, 'meta.json'))); _pics = {}

# ---------- 캐릭터 그림에서 자르기 ----------
def pic(k, n):
    if k not in _pics: _pics[k] = cv2.imread(os.path.join(ROOT, k + '.webp'), -1)
    x, y, w, h, ax, ay, px = M[k]['f'][n]; return _pics[k][y:y + h, x:x + w], (ax, ay, px)
def view(k, n, S, x0, x1, y0, y1, deg=0, about=(0, 0)):
    """게임 단위 x0..x1, y0..y1 을 한 단위 S 픽셀로. about 을 축으로 deg 만큼 돌린다. 알파를 미리 곱한 BGRA"""
    c, (ax, ay, px) = pic(k, n); f = S / px; a = np.radians(deg); ca, sa = np.cos(a), np.sin(a)
    q = c.astype(np.float32); q[..., :3] *= q[..., 3:] / 255
    m = np.float32([[f * ca, f * sa, 0], [-f * sa, f * ca, 0]])
    m[:, 2] = np.float32([(about[0] - x0) * S, (y1 - about[1]) * S]) - m[:, :2] @ np.float32([ax + about[0] * px, ay - about[1] * px])
    return cv2.warpAffine(q, m, (round((x1 - x0) * S), round((y1 - y0) * S)), flags=cv2.INTER_CUBIC).clip(0, 255)
def snap(im, P, r=8, bend=.25, hold=.012, out=0, closed=True):
    """꼭짓점 P(픽셀)를 이은 선을 가까운 검은 외곽선에 붙인다. out: 안쪽으로 끌려가지 않게 하는 힘"""
    P = np.float32(P); E = np.vstack([P, P[:1]]) if closed else P; L = []
    for a, b in zip(E[:-1], E[1:]): n = max(1, int(round(np.hypot(*(b - a)) / 1.5))); L += [a + (b - a) * i / n for i in range(n)]
    L = np.float32(L + ([] if closed else [E[-1]])); K = 5
    s = np.vstack([L[-K:], L, L[:K]]) if closed else np.vstack([np.repeat(L[:1], K, 0), L, np.repeat(L[-1:], K, 0)])
    T = s[2 * K:] - s[:-2 * K]; nr = np.stack([T[:, 1], -T[:, 0]], 1); nr /= np.hypot(nr[:, 0], nr[:, 1])[:, None] + 1e-6
    if np.sum(L[:, 0] * np.roll(L[:, 1], -1) - np.roll(L[:, 0], -1) * L[:, 1]) < 0: nr *= -1      # 바깥을 보게
    lum = cv2.GaussianBlur(im[..., :3].max(2) + 255 - im[..., 3], (0, 0), .7); O = np.arange(-r, r + .1, .5, np.float32)
    X, Y = L[:, :1] + nr[:, :1] * O, L[:, 1:] + nr[:, 1:] * O
    C = cv2.remap(lum, X.astype(np.float32), Y.astype(np.float32), cv2.INTER_LINEAR, borderValue=255) / 255 + hold * np.abs(O) + out * np.maximum(0, -O)
    D = C[0].copy(); back = []; d = bend * np.abs(O[:, None] - O[None])
    for c in C[1:]: t = D[None] + d; b = t.argmin(1); back.append(b); D = t[np.arange(len(O)), b] + c
    i = int(D.argmin()); I = [i]
    for b in back[::-1]: i = b[i]; I.append(i)
    return L + nr * (O[I[::-1]] + .6)[:, None]
def poly(shape, P): m = np.zeros(shape[:2], np.uint8); cv2.fillPoly(m, [np.round(np.float32(P) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return m
def keep(im, m): return im * (m[..., None].astype(np.float32) / 255)

# ---------- 그리기 ----------
hexc = lambda s: np.float32([int(s[i:i + 2], 16) for i in (4, 2, 0)])
MAT = {k: v.split() for k, v in dict(      # 외곽선, 그늘, 제 색, 밝은 면, 반짝임
    wood='24130c 5a321d 8d5631 b97d47 dfae70', leather='22100a 512a18 7f4527 a9673c cf9460', dleather='120d0c 2f2522 4a3b35 6b574d 9c8576', iron='181b21 4a515c 7b838f a7afb8 dbe0e5',
    steel='1a1e26 566070 8d98a7 c0c9d2 f3f7fa', silver='1e2230 7a8699 b2bdcb dfe7ee ffffff', gun='101218 31353e 525863 7a828f b9c1cb', dark='08070a 1c1b20 312f37 504e59 8f8d99', grey='121217 35353c 52525b 73737e a9a9b4',
    gold='351905 a85f0e e29b1a fdcb3c fff6b0', cream='34271a b99d6c e4d2a2 f8eecb fffef4', white='26283a a3aac6 d9ddeb f6f8fc ffffff', crimson='20050a 780e1e b8182d e23f48 ff9a92', red='2a0506 9a1216 d8262a f7574b ffb09a', wine='16040a 4a0c1c 74142b 9c2c42 cf6f7c',
    blue='0a1230 1b3a84 2a60bd 4e92e6 b2d6ff', sky='10233a 376492 5b96c6 8bbfe2 d2edfa', navy='060a1c 121d54 1f327c 3a55a8 90aae6', purple='180825 47186a 702c99 9a55c4 d8a6ee', violet='1d0530 6a12a0 a42be0 d06bff f5c8ff', cyan='04262e 0f8a9c 25cfd8 7ff2ee e8ffff',
    green='08200e 1d5c28 2f8f3b 58bd52 b4ea96', lime='18280b 4d7825 7eb03e acd663 e0f5a6', forest='07180f 143f29 1e6039 3b8c57 8dcf9b', mint='0c2c24 4c9f7d 8dd8ae c0f2ce f4fff6', teal='04201f 0c5350 14807a 38b3a6 9be8da', orange='2a0f04 8f3d0e c9641c ee9238 ffd18c',
    fur='1e0f08 4c2a18 70452b 94643f be8f62', wfur='2b3044 b3bcd0 dfe5ef fbfcfe ffffff', page='3a2a1c c2a676 ead8ac f9f0d2 fffdf2', skin='3a1a12 c97f5a f0b48a ffd9b4 fff0dc', void='050407 0b0a0f 131118 1c1a22 26232d', amber='3a1c02 b85f05 f29a12 ffd34a fff8c8', pink='30061e 9a1c5c d93d8c ff7dbb ffd0e8').items()}
def path(g, d, dx=0, dy=0):
    v = [float(x) if re.match(r'[-.\d]', x) else x for x in re.findall(r'[MLCQZ]|-?[\d.]+', d)]; i = 0; op = 'M'; p = (0, 0)
    while i < len(v):
        if isinstance(v[i], str): op = v[i]; i += 1
        if op == 'Z': g.close_path(); continue
        n = {'M': 2, 'L': 2, 'Q': 4, 'C': 6}[op]; a = v[i:i + n]; i += n; a = [x + (dy if j % 2 else dx) for j, x in enumerate(a)]
        if op == 'M': g.move_to(*a); op = 'L'
        elif op == 'L': g.line_to(*a)
        elif op == 'C': g.curve_to(*a)
        else: x, y, X, Y = a; g.curve_to(p[0] + 2 / 3 * (x - p[0]), p[1] + 2 / 3 * (y - p[1]), X + 2 / 3 * (x - X), Y + 2 / 3 * (y - Y), X, Y)
        p = a[-2:]
def ellp(cx, cy, a, b=None, t=0, n=36):
    b = b or a; t = np.radians(t); return 'M' + ' L'.join(f'{cx + a * np.cos(u) * np.cos(t) - b * np.sin(u) * np.sin(t):.2f} {cy + a * np.cos(u) * np.sin(t) + b * np.sin(u) * np.cos(t):.2f}' for u in np.linspace(0, 2 * np.pi, n, endpoint=False)) + ' Z'
def star(cx, cy, r, k=.42, n=5, a0=-90):
    return 'M' + ' L'.join(f'{cx + (r if i % 2 == 0 else r * k) * np.cos(np.radians(a0 + 180 / n * i)):.2f} {cy + (r if i % 2 == 0 else r * k) * np.sin(np.radians(a0 + 180 / n * i)):.2f}' for i in range(2 * n)) + ' Z'
_LT = np.float32([-.52, -.68, .62]); _LT /= np.linalg.norm(_LT); _YY, _XX = np.mgrid[0:B, 0:B].astype(np.float32) / B - .5
class Icon:
    def __init__(s): s.px = 1; s.c = np.zeros((B, B, 4), np.float32); s.m = cairo.Matrix(Q, 0, 0, Q, 0, 0)
    def turn(s, deg, x=48, y=48, k=1): s.m = cairo.Matrix(Q, 0, 0, Q, 0, 0); s.m.translate(x, y); s.m.rotate(np.radians(deg)); s.m.scale(k, k); s.m.translate(-x, -y); return s
    def mask(s, d, flip=False, w=0, dx=0, dy=0, even=False):
        f = cairo.ImageSurface(cairo.FORMAT_A8, B, B); g = cairo.Context(f); g.set_line_join(cairo.LINE_JOIN_ROUND); g.set_line_cap(cairo.LINE_CAP_ROUND)
        if even: g.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
        for m in (0, 1)[:1 + bool(flip)]:
            g.set_matrix(s.m)
            if m: g.translate(96, 0); g.scale(-1, 1)
            path(g, d, dx, dy)
            if w: g.set_line_width(w); g.stroke()
            else: g.fill()
        f.flush(); return np.frombuffer(f.get_data(), np.uint8).reshape(B, f.get_stride())[:, :B].copy()
    def over(s, im, a):      # im: 색(BGR), a: 0..1
        a = a[..., None]; s.c[..., :3] = s.c[..., :3] * (1 - a) + im * a; s.c[..., 3:] = s.c[..., 3:] * (1 - a) + 255 * a
    def part(s, d, mat, flip=False, R=11, grad=.35, spec=1, out=1.3, clip=None, sh=0, w=0, dx=0, dy=0, even=False, tex=None):
        """면 하나: 가장자리가 둥글게 부푼 것처럼 빛을 주고 다섯 톤으로 끊은 뒤 검은 테를 두른다"""
        m = d if isinstance(d, np.ndarray) else s.mask(d, flip, w, dx, dy, even)
        if clip is not None: m = np.minimum(m, clip)
        P = [hexc(h) for h in MAT[mat]]; R *= Q
        if out: k = int(round(out * Q)); s.over(P[0], cv2.GaussianBlur(cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1))), (0, 0), .5).astype(np.float32) / 255 if clip is None else m.astype(np.float32) / 255 * 0)
        t = cv2.distanceTransform((m > 127).astype(np.uint8), cv2.DIST_L2, 5); t = np.minimum(t, R) / R; h = cv2.GaussianBlur(np.sqrt(np.maximum(0, 1 - (1 - t) ** 2)) * R * .8, (0, 0), 1.6)
        gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0, scale=.125), cv2.Sobel(h, cv2.CV_32F, 0, 1, scale=.125); v = (-gx * _LT[0] - gy * _LT[1] + _LT[2]) / np.sqrt(1 + gx * gx + gy * gy)
        v = v - grad * (_XX * .8 + _YY) + sh
        if tex is not None: v = v + tex
        c = np.zeros((B, B, 3), np.float32) + P[1]; c[v > .3] = (P[1] + P[2]) / 2; c[v > .46] = P[2]; c[v > .7] = (P[2] + P[3]) / 2; c[v > .8] = P[3]
        if spec: c[v > 1.0 - .02 * spec] = P[4]
        s.over(c, m.astype(np.float32) / 255); return m
    def line(s, d, col, w=1.2, flip=False, clip=None, a=1, dx=0, dy=0):
        m = s.mask(d, flip, w, dx, dy); m = m if clip is None else np.minimum(m, clip); s.over(hexc(MAT[col[:-1]][int(col[-1])] if col[:-1] in MAT else col), m.astype(np.float32) / 255 * a)
    def fill(s, d, col, flip=False, clip=None, a=1, dx=0, dy=0): s.line(d, col, 0, flip, clip, a, dx, dy)
    def gem(s, x, y, a, b, mat, rim='gold', cut=True, r=1.6):
        for X in ([x] if abs(x - 48) < .1 or cut == 1 else [x, 96 - x]):
            if rim: s.part(ellp(X, y, a + r, b + r), rim, R=3)
            s.part(ellp(X, y, a, b) if cut != 'd' else f'M{X} {y - b} L{X + a} {y} L{X} {y + b} L{X - a} {y} Z', mat, R=6, out=.7); s.fill(ellp(X - a * .32, y - b * .38, max(.8, a * .26), max(.8, b * .22)), 'ffffff', a=.95)
    def glow(s, d, col, r=5, a=.55, flip=False, w=0):      # 이미 그린 것 뒤에 번지는 빛
        m = cv2.GaussianBlur(cv2.dilate(s.mask(d, flip, w), np.ones((5, 5), np.uint8)), (0, 0), r * Q / 2).astype(np.float32) / 255 * a; p = hexc(col); k = 1 - s.c[..., 3:] / 255
        s.c[..., :3] += p * m[..., None] * k; s.c[..., 3:] += 255 * m[..., None] * k
    def put(s, im, m):      # 잘라 낸 그림을 2×3 행렬로 놓는다
        s.px = 0; q = cv2.warpAffine(im, np.float32(m), (B, B), flags=cv2.INTER_AREA if abs(m[0][0]) < .6 else cv2.INTER_LINEAR); s.c = s.c * (1 - q[..., 3:] / 255) + q
    def rim(s, w=1.0, col='140c12', th=150):      # 다 그린 뒤 바깥에 두르는 테
        a = np.clip((s.c[..., 3] - th) / (255 - th), 0, 1); k = int(round(w * Q)); o = cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1))); o = cv2.GaussianBlur(o, (0, 0), .6)[..., None] * (1 - s.c[..., 3:] / 255)
        s.c[..., :3] += hexc(col) * o; s.c[..., 3:] += 255 * o; return s
    def done(s):
        if not s.px: return cv2.resize(s.c, (N, N), interpolation=cv2.INTER_AREA)
        c = cv2.resize(s.c, (64, 64), interpolation=cv2.INTER_AREA); a = c[..., 3:]; k = a > 128; c = np.where(k, c * 255 / np.maximum(a, 1), c * (a < 90)); return cv2.resize(c.astype(np.float32), (N, N), interpolation=cv2.INTER_NEAREST)      # 새로 그린 것은 캐릭터 그림처럼 굵은 점으로

# ---------- 자르는 자리 (view 로 본 픽셀 좌표) ----------
def half(k, b, S, P, c, right, sx=1.2, H=176, whole=False, snapr=8, skin=0):
    """몸통의 반쪽을 잘라 c 를 축으로 뒤집어 붙인다. right: 그림의 오른쪽 절반을 쓴다. whole: 통째로"""
    im = view(k, 'idle', S, *b); d = -7 if right else 7; m = poly(im.shape, snap(im, P if whole else [(P[0][0] + d, P[0][1])] + P + [(P[-1][0] + d, P[-1][1])], r=snapr, closed=whole))
    if skin:      # 가운데에서 skin 픽셀 넘게 떨어진 살색(손, 팔)을 뺀다
        hsv = cv2.cvtColor(np.uint8(np.clip(im[..., :3] / np.maximum(im[..., 3:], 1) * 255, 0, 255)), cv2.COLOR_BGR2HSV); sk = cv2.inRange(hsv, (2, 60, 190), (16, 175, 255)); sk = cv2.morphologyEx(sk, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); sk[:, max(0, c - skin):c + skin] = 0; m[cv2.dilate(sk, np.ones((5, 5), np.uint8)) > 0] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))      # 삐져나온 외곽선 조각
    if not whole: m[:, :c] = m[:, :c] if not right else 0; m[:, c + 1:] = 0 if not right else m[:, c + 1:]
    q = keep(im, m); ys, xs = np.nonzero(m > 60); y0, y1 = ys.min(), ys.max(); f = H / (y1 - y0); I = Icon(); wd = (xs.max() - xs.min()) * (1 if whole else 2) * f * sx; fx = f * sx * min(1, 178 / wd); oy = B / 2 - f * (y0 + y1) / 2
    if whole: I.put(q, [[fx, 0, B / 2 - fx * (xs.min() + xs.max()) / 2], [0, f, oy]]); return I.rim()
    for d in (1, -1): I.put(q, [[fx * d, 0, B / 2 - fx * d * c], [0, f, oy]])
    return I.rim()
HC = {1: .775, 2: .725, 3: .95, 4: .75, 5: -2.3, 6: -.825, 7: -2.05, 8: -2.15, 9: -3.5, 10: -3.7, 11: -.55, 12: -.925}
HB = {1: (.95 - 6), 2: .75 - 6, 3: 1 - 6, 4: .8 - 6, 5: -2.4 - 6, 6: -.75 - 6, 7: -2 - 6, 8: -2.1 - 6, 9: -3.4 - 6, 10: -3.7 - 6, 11: -.5 - 6, 12: -.9 - 6}      # 보는 창의 왼쪽 끝
HEAVY = {1: (118, [(70, 22), (30, 45), (12, 85), (38, 96), (62, 100), (62, 190), (50, 238), (118, 254), (172, 236), (157, 185), (157, 100), (170, 92), (184, 70), (175, 45), (150, 28), (118, 72), (98, 72)]),
    2: (118, [(118, 48), (133, 34), (150, 36), (190, 42), (212, 85), (186, 94), (175, 110), (172, 150), (172, 190), (180, 215), (118, 225)]),
    3: (116, [(116, 42), (140, 33), (165, 38), (200, 55), (212, 88), (182, 96), (172, 120), (170, 165), (178, 238), (116, 250)]),
    4: (118, [(118, 46), (138, 38), (168, 50), (181, 80), (176, 103), (159, 105), (158, 160), (166, 180), (184, 240), (150, 252), (142, 212), (118, 200)]),
    5: (109, [(109, 30), (145, 33), (165, 45), (174, 85), (160, 100), (149, 98), (148, 145), (160, 165), (178, 218), (150, 226), (131, 222), (128, 262), (109, 272)]),
    6: (117, [(117, 42), (150, 24), (180, 50), (191, 88), (165, 110), (160, 150), (168, 165), (190, 215), (165, 235), (140, 228), (117, 240)]),
    7: (113, [(113, 40), (150, 32), (205, 45), (206, 88), (170, 103), (165, 110), (160, 165), (184, 245), (150, 250), (138, 212), (113, 210)]),
    8: (116, [(116, 45), (145, 35), (180, 55), (178, 92), (158, 98), (150, 150), (160, 165), (180, 225), (150, 232), (135, 205), (116, 205)]),
    9: (121, [(121, 45), (150, 28), (170, 55), (176, 95), (152, 105), (150, 165), (175, 185), (187, 238), (165, 246), (140, 240), (121, 268)]),
    10: (121, [(121, 45), (150, 28), (190, 40), (193, 100), (165, 115), (158, 165), (175, 180), (187, 238), (160, 246), (145, 235), (121, 266)]),
    11: (121, [(121, 45), (150, 35), (185, 55), (186, 95), (160, 105), (155, 165), (175, 190), (187, 240), (150, 246), (121, 263)]),
    12: (121, [(121, 45), (150, 30), (195, 55), (199, 95), (170, 105), (165, 165), (190, 185), (195, 235), (165, 242), (121, 263)])}
LIGHT = {1: (134, [(134, 48), (160, 12), (178, 20), (199, 50), (185, 78), (166, 84), (180, 130), (178, 165), (191, 212), (180, 227), (134, 226)]),
    2: (133, [(133, 48), (160, 10), (180, 28), (198, 60), (195, 88), (178, 86), (174, 110), (178, 150), (190, 215), (170, 228), (133, 217)]),
    3: (136, [(136, 48), (160, 8), (185, 20), (199, 50), (190, 66), (176, 82), (178, 130), (182, 165), (193, 217), (185, 230), (136, 216)]),
    4: (135, [(135, 48), (160, 10), (180, 20), (195, 50), (196, 75), (179, 88), (180, 130), (178, 165), (189, 212), (180, 228), (135, 225)]),
    5: (176, [(176, 48), (195, 15), (220, 25), (236, 45), (226, 60), (222, 88), (218, 130), (222, 160), (240, 232), (228, 250), (195, 262), (176, 240)]),
    6: (189, [(189, 48), (212, 15), (235, 28), (246, 58), (232, 76), (235, 130), (235, 165), (244, 217), (225, 226), (212, 208), (189, 246)]),
    7: (134, [(134, 48), (165, 10), (182, 22), (200, 60), (195, 92), (179, 92), (178, 130), (178, 165), (194, 217), (175, 222), (160, 208), (145, 246), (134, 247)]),
    8: (135, [(135, 48), (165, 10), (185, 25), (200, 55), (190, 80), (180, 90), (180, 130), (180, 165), (191, 217), (170, 231), (155, 215), (135, 236)]),
    9: (135, [(135, 48), (165, 10), (182, 22), (205, 60), (195, 92), (179, 92), (178, 130), (178, 165), (194, 217), (175, 222), (160, 208), (145, 246), (135, 247)]),
    10: (179, [(179, 48), (200, 10), (225, 25), (240, 60), (225, 86), (222, 130), (225, 165), (236, 217), (215, 222), (203, 206), (190, 240), (179, 246)]),
    11: (186, [(186, 48), (210, 10), (230, 20), (250, 55), (236, 86), (228, 100), (230, 130), (232, 165), (246, 217), (225, 226), (210, 210), (186, 249)]),
    12: (170, [(170, 48), (190, 15), (215, 20), (236, 50), (235, 78), (216, 82), (215, 130), (215, 165), (226, 217), (205, 223), (193, 206), (170, 248)])}
ROBE = {1: (187, [(187, 84), (165, 50), (100, 55), (75, 120), (45, 200), (60, 210), (108, 212), (112, 235), (100, 264), (140, 273), (187, 272)]),
    2: (193, [(193, 94), (160, 55), (110, 33), (80, 65), (75, 100), (60, 130), (85, 137), (60, 205), (115, 210), (118, 235), (95, 285), (150, 296), (185, 288), (193, 240)]),
    3: (205, [(205, 112), (185, 75), (170, 45), (130, 60), (95, 90), (52, 195), (60, 206), (122, 210), (118, 240), (75, 347), (180, 369), (195, 300), (205, 235)]),
    4: (204, [(204, 58), (180, 28), (150, 30), (110, 60), (88, 95), (100, 105), (62, 195), (75, 206), (125, 210), (122, 240), (80, 347), (110, 361), (187, 366), (196, 300), (204, 225)]),
    5: (199, [(199, 90), (170, 60), (150, 48), (110, 55), (100, 80), (93, 100), (55, 200), (115, 210), (115, 240), (82, 347), (110, 359), (199, 357)]),
    6: (202, [(202, 92), (170, 50), (110, 55), (88, 85), (95, 100), (62, 195), (75, 206), (125, 210), (125, 235), (85, 347), (110, 361), (190, 363), (198, 300), (202, 225)]),
    7: (211, [(211, 80), (170, 60), (130, 38), (103, 60), (110, 95), (80, 130), (65, 160), (72, 201), (135, 212), (132, 240), (95, 347), (120, 361), (192, 366), (204, 280), (211, 215)]),
    8: (200, [(200, 72), (165, 60), (130, 30), (110, 40), (93, 75), (95, 95), (62, 195), (75, 209), (125, 208), (120, 240), (85, 347), (110, 366), (200, 369)]),
    9: (203, [(203, 100), (185, 65), (150, 40), (100, 50), (78, 100), (85, 130), (60, 195), (70, 206), (125, 212), (120, 240), (85, 347), (105, 361), (203, 366)]),
    10: (207, [(207, 87), (180, 70), (165, 35), (110, 40), (93, 70), (110, 90), (70, 180), (65, 196), (125, 207), (118, 235), (80, 347), (110, 361), (207, 366)]),
    11: (237, [(237, 78), (200, 45), (185, 33), (150, 60), (120, 100), (100, 160), (92, 200), (150, 212), (150, 240), (115, 347), (140, 366), (217, 371), (228, 300), (237, 220)]),
    12: (222, [(222, 88), (185, 50), (150, 45), (110, 70), (93, 110), (105, 120), (75, 180), (75, 201), (140, 210), (140, 235), (100, 342), (120, 356), (190, 366), (205, 340), (222, 366)])}
SHIELD = {1: [], 2: [], 3: [], 4: [(-6, 15.4), (-4.3, 14.6), (-2.2, 13.3), (-2.35, 9.3), (-3.2, 7.3), (-4.6, 5.7), (-6.3, 7.6), (-7.2, 9.7), (-7.9, 13.2)],
    5: [(-11.4, 14.6), (-8.8, 13.7), (-6.1, 13.3), (-6.6, 10.3), (-8.3, 7.1), (-10.8, 5.3), (-11.8, 7.5), (-12.2, 10)], 6: [(-7.8, 15.9), (-6.4, 14.6), (-4.3, 13.3), (-4.5, 9.8), (-5.7, 7.2), (-8, 4.8), (-9.8, 7), (-10.8, 9.6), (-11, 13.1), (-9.4, 14.2)],
    7: [(-10.8, 13.2), (-5.6, 11.9), (-7.7, 3.4), (-10.6, 2.1), (-12.3, 4.8)], 8: [(-8.4, 14.4), (-6, 12.8), (-6.2, 9), (-7.6, 6.3), (-9.7, 8), (-10.6, 9.7), (-10.8, 13.5)],
    9: [(-12.1, 12.2), (-9.2, 12.5), (-6.4, 10.5), (-7, 8), (-8.4, 6.2), (-10.9, 5.2), (-12.3, 8), (-12.5, 10.2)], 10: [(-11.2, 12.4), (-8.4, 12.9), (-5.6, 12.3), (-5.7, 9.8), (-6.5, 7), (-8.2, 5.5), (-10.3, 7.4), (-11.4, 10.2)],
    11: [(-10.1, 13), (-5.7, 14), (-2.9, 9.4), (-8.8, 5.4)], 12: [(-8, 16), (-6.6, 13.6), (-4.2, 11.7), (-5.3, 8.6), (-7.2, 5.6), (-9.4, 8.2), (-10.9, 11.5), (-9.2, 13.6)]}
def a_heavy(t): c, P = HEAVY[t]; return half(f'inf{t}', (HB[t], HB[t] + 13, 4, 19), 20, P, c, True, 1.22, whole=t == 1, skin=42)
def a_light(t): c, P = LIGHT[t]; return half(f'arc{t}', (-6, 7, 5, 19), 20, P, c, True, 1.35, skin=26)
def a_robe(t): c, P = ROBE[t]; return half(f'mage{t}', (-9, 4, 0, 20), 20, P, c, False, 1.0, skin=26)
def o_shield(t):
    if t in (8, 11):      # 그림에서는 비스듬히 놓여 있거나 망토에 묻혀 있어 반듯하게 다시 그린다
        I = Icon(); d = 'M48 6 C62 13 74 14 86 13 C88 48 78 74 48 92 C18 74 8 48 10 13 C22 14 34 13 48 6 Z'; I.part(d, 'gold' if t > 8 else 'gun', R=4); m = I.part('M48 12 C60 18 71 19 80 19 C81 48 72 69 48 85 C24 69 15 48 16 19 C25 19 36 18 48 12 Z', 'dark', R=16, grad=.5); I.fill('M48 12 C36 18 25 19 16 19 C15 48 24 69 48 85 Z', 'ffffff', clip=m, a=.07)
        if t == 8: I.line('M48 13 L48 84 M17 40 C34 36 62 36 79 40', 'gold2', 1.5, clip=m); I.gem(48, 38, 5, 5, 'crimson'); return I.rim()
        I.part(star(48, 47, 25), 'gold', R=9); [I.line(f'M48 47 L{48 + 25 * np.cos(np.radians(72 * i - 90)):.1f} {47 + 25 * np.sin(np.radians(72 * i - 90)):.1f}', 'gold1', 1) for i in range(5)]; return I.rim()
    b = (-14, 0, 1, 17); S = 20; im = view(f'inf{t}', 'idle', S, *b); P = SHIELD[t]
    if not P: a = np.radians(9); P = [(-5.55 + 4.9 * np.cos(u) * -np.sin(a) - 3.15 * np.sin(u) * np.cos(a), 10.42 + 4.9 * np.cos(u) * np.cos(a) - 3.15 * np.sin(u) * np.sin(a)) for u in np.linspace(0, 2 * np.pi, 40, endpoint=False)]
    m = poly(im.shape, snap(im, [((x - b[0]) * S, (b[3] - y) * S) for x, y in P], out=.06 if t in (5, 8, 11) else 0)); q = keep(im, m)
    deg = {5: -14, 7: -16, 9: -15}.get(t, 0); a = np.radians(deg); sx = 1.42 if t < 4 else {4: 1.3, 5: 1.12, 6: 1.12, 8: 1.45, 9: 1.1, 10: 1.18, 12: 1.15}.get(t, 1.1); r = np.float32([[np.cos(a) * sx, -np.sin(a) * sx], [np.sin(a), np.cos(a)]])
    ys, xs = np.nonzero(m > 60); p = r @ np.float32([xs, ys]); w, h = np.ptp(p[0]), np.ptp(p[1]); f = min(166 / w, 178 / h); r = r * f; ce = np.float32([(p[0].min() + p[0].max()) / 2, (p[1].min() + p[1].max()) / 2]) * f
    I = Icon(); I.put(q, np.hstack([r, (np.float32([B / 2, B / 2]) - ce)[:, None]])); return I.rim()

# ---------- 무기: 세워 놓고 자른 뒤 자루를 이어 비스듬히 놓는다 ----------
def pole(k, n, about, axis, cut, band, top, boxes, f, ext, sym=False, v0=-12, turn=45, gray=False, drop=None):
    """about: 자루 위의 한 점, axis: 자루의 각도. cut 아래는 band 만큼의 자루를 되풀이해 ext 만큼 늘린다. boxes: 남길 네모 [왼쪽, 오른쪽, 아래, 위]"""
    S, w = 24, 5.6; im = view(k, n, S, about[0] - w, about[0] + w, about[1] + cut, about[1] + top, 90 - axis, about); H, W = im.shape[:2]; m = np.zeros((H, W), np.uint8); X = lambda x: int(round((x + w) * S)); Y = lambda y: int(round((top - y) * S))
    for a, b, c, d in boxes: m[max(0, Y(d)):Y(c), X(a):X(b)] = 255
    im = keep(im, m); c = W // 2
    if gray: im[(im[..., :3].max(2) - im[..., :3].min(2) < 40) & (im[..., :3].max(2) > 80)] = 0      # 배경을 지우다 남은 회색 얼룩
    if drop:      # 뒤에 비친 머리카락과 살: 정한 색(HSV 범위)을 drop[2] 왼쪽에서만 뺀다
        z = cv2.inRange(cv2.cvtColor(np.uint8(np.clip(im[..., :3] / np.maximum(im[..., 3:], 1) * 255, 0, 255)), cv2.COLOR_BGR2HSV), *drop[:2]); z[:, int((drop[2] + w) * S):] = 0; im[cv2.dilate(z, np.ones((3, 3), np.uint8)) > 0] = 0
    a = cv2.dilate((im[..., 3] > 90).astype(np.uint8), np.ones((9, 9), np.uint8)); _, lb, st, _ = cv2.connectedComponentsWithStats(a); im = im * (lb == 1 + st[1:, 4].argmax())[..., None]      # 떨어져 있는 조각은 버린다
    if sym: r = im[:, c:]; im = np.hstack([r[:, ::-1], r])
    nb = int(band * S); r = np.arange(int(ext * S)) % (2 * nb); r = np.where(r < nb, r, 2 * nb - 1 - r); im = np.vstack([im, im[H - 1 - r]])      # 자루의 끝을 접어 잇는다
    ys = np.nonzero(im[..., 3].max(1) > 120)[0]; im = im[ys.min():]; g = f * Q / S; I = Icon().turn(turn); a = np.radians(turn); R2 = np.float32([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]) * g
    p = np.float32([B / 2, B / 2]) + np.float32([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]) @ np.float32([0, (v0 - 48) * Q]) - R2 @ np.float32([c, 0]); I.put(im, np.hstack([R2, p[:, None]])); return I, v0 + im.shape[0] * f / S      # 자루 끝의 자리(세운 좌표)
cap = lambda I, v, mat, w=4.2: I.part(f'M{48 - w} {v - 3} L{48 + w} {v - 3} L{48 + w * .8} {v + 3} Q48 {v + 8} {48 - w * .8} {v + 3} Z', mat, R=4)
SWORD = {1: (4.99, 9.14, -42.3), 2: (4.95, 9.15, -42.5), 3: (4.97, 9.13, -42.2), 4: (4.62, 8.86, -39.9), 5: (1.07, 9.15, -42.9), 6: (3.14, 9.09, -42.5), 7: (2.1, 9.08, -41.8), 8: (1.24, 8.99, -49.3), 9: (.75, 9.28, -41.4), 10: (.68, 9.19, -41.8), 11: (3.64, 9.2, -42.8), 12: (3.35, 9.09, -42.7)}
def tone(I, k, tint, w):      # 캐릭터 그림이 같은 단끼리는 쇠의 빛깔로 나눈다: 밝기 k, 색 tint 를 w 만큼
    a = I.c[..., 3:] / 255; I.c[..., :3] = np.clip(I.c[..., :3] * k * (1 - w) + hexc(tint) * (I.c[..., :3].mean(2, keepdims=True) / 150) * w, 0, 255 * a)
def w_sword(t):
    x, y, ax = SWORD[t]; L = {1: 7.3, 2: 7.3, 3: 7.3, 4: 9.8, 5: 10.2, 6: 10.9, 7: 13.3, 8: 10.2, 9: 10.9, 10: 11, 11: 10.6, 12: 12.7}[t]; blade = 78 + (L - 7.3) * 3.2; f = blade / (L + .1); l, r = {9: (4.6, 1.9), 10: (1.9, 2.2), 11: (1.9, 1.9)}.get(t, (1.35, 1.35))
    I, v = pole(f'inf{t}', 'idle', (x, y), ax, .04, .1, L + .6, [(-2.2, 1.9 if t != 5 else 2.4, 0, 1.3), (-l, r, 1.3, L + .6)], f, 0, v0=48 - (blade + 27) / 2)
    if t in (1, 3): tone(I, *((.8, '9a7650', .5) if t == 1 else (1.16, 'b8cbe6', .3)))
    gm, wr = [('iron', 'leather'), ('iron', 'leather'), ('steel', 'leather'), ('silver', 'blue'), ('gold', 'dleather'), ('steel', 'wine'), ('silver', 'leather'), ('gun', 'dark'), ('gold', 'crimson'), ('gold', 'wood'), ('gold', 'dark'), ('gold', 'white')][t - 1]
    b = Icon().turn(45); m = b.part(f'M44 {v - 3} L52 {v - 3} L51.2 {v + 19} L44.8 {v + 19} Z', wr, R=5); [b.line(f'M43 {v + 3.5 + i * 4.4} L53 {v + 1 + i * 4.4}', wr + '0', 1.1, clip=m) for i in range(4)]; b.part(ellp(48, v + 22, 5.2), gm, R=5)
    if t in (5, 7, 9, 10, 12): b.gem(48, v + 22, 2.4, 2.4, {5: 'crimson', 7: 'blue', 9: 'amber', 10: 'blue', 12: 'crimson'}[t], rim=None)
    b.c = b.c * (1 - I.c[..., 3:] / 255) + I.c; return b.rim()
SPEAR = {1: (6.74, 18.26, 45), 2: (6.76, 18.25, 43.1), 3: (6.67, 18.18, 45), 4: (6.68, 18.32, 44.8), 5: (6.69, 18.17, 44.3), 6: (6.74, 18.26, 45.1), 7: (10.94, 19.52, 42.9), 8: (6.74, 18.26, 44.9), 9: (6.89, 18.41, 44.3), 10: (10.29, 18.9, 47.2), 11: (6.55, 18.05, 44.1), 12: (9.79, 15.89, -4.9)}
def w_spear(t):
    x, y, ax = SPEAR[t]; cut = {7: -3.6, 10: -3.6, 12: -1.15}.get(t, -2.4); top = {7: 8, 10: 9, 12: 7.2, 9: 11.4}.get(t, 10.2); lo = {2: -1.6, 7: 0, 12: -1.2}.get(t, 1.4); side = {2: (-1.1, 3.6), 7: (-4.3, 4.3), 12: (-2, 2)}.get(t, (-1.1, 1.1))
    bx = [(-1.1, 1.1, cut, lo), (*side, lo, 3.4), (-3.4 if t not in (3, 5) else -5, 5, 3.4, top)]; f = {3: 7.6, 5: 6.9, 7: 8, 9: 8, 12: 9.4}.get(t, 8.8); v0, ln = {3: (0, 98), 5: (1, 96), 4: (-6, 108), 7: (-4, 104), 9: (-5, 108)}.get(t, (-10, 115))
    I, v = pole(f'pike{t}', 'up' if t == 12 else 'idle', (x, y), ax, cut, .35 if t == 12 else 1.2, top, bx, f, (ln - (top - cut - .5) * f) / f, v0=v0, drop=((0, 100, 0), (14, 255, 255), -2.6) if t == 7 else None)
    if t in (1, 8): tone(I, *((.8, '9a7650', .4) if t == 1 else (.62, '5a6274', .4)))
    cap(I, v - 1, ['iron', 'iron', 'steel', 'silver', 'gun', 'teal', 'gold', 'gun', 'gold', 'gold', 'gold', 'gold'][t - 1]); return I.rim()
LANCE = {1: (9.84, 26.23, 39.6), 2: (9.55, 26, 39.5), 3: (9.84, 26.23, 39.6), 4: (9.84, 26.24, 39.5), 5: (9.47, 25.92, 39.5), 6: (9.26, 25.76, 39.5), 7: (7.92, 24.8, 40), 8: (9.84, 26.24, 39.5), 9: (9.33, 25.82, 39.5), 10: (9.33, 25.83, 39.8), 11: (9.26, 25.75, 39.4), 12: (10.83, 27.04, 39.8)}
def w_lance(t):
    x, y, ax = LANCE[t]; cut = -1.4 if t != 7 else -2.2; top = {6: 12, 7: 14, 9: 11.8, 10: 11.6, 11: 11.2}.get(t, 10); f = {7: 7}.get(t, 8.4)
    I, v = pole(f'cav{t}', 'idle', (x, y), ax, cut, 1, top, [(-1, 1, cut, 2.6), (-5.2, 5.2, 2.6, top)] if t != 7 else [(-1, 1, cut, -.6), (-2.6, 1.8, -.6, 1.2), (-2, 1.7, 1.2, top)], f, ((116 if t != 12 else 106) - (top - cut - .4) * f) / f, v0=-12 if t != 12 else -3)
    if t in (1, 4): tone(I, *((.8, '9a7650', .4) if t == 1 else (1.15, 'c8d4ea', .25)))
    g, r = [('iron', 'leather'), ('iron', 'orange'), ('steel', 'iron'), ('silver', 'wine'), ('gold', 'blue'), ('crimson', 'gold'), ('silver', 'gold'), ('gun', 'gold'), ('crimson', 'gold'), ('gold', 'amber'), ('dark', 'gold'), ('white', 'gold')][t - 1]
    I.part('M44 72 L52 72 C53 79 57 85 62 88 Q48 94 34 88 C39 85 43 79 44 72 Z', g, R=9); I.line('M35.5 87 Q48 92 60.5 87', r + '3', 1.6); I.part('M43.4 70 L52.6 70 L52.6 74 L43.4 74 Z', r, R=3); cap(I, v - 1, g); return I.rim()
STAFF = {1: (6.93, 18.5, 86.2), 2: (6.93, 18.51, 86.2), 3: (7.22, 17.49, 86.6), 4: (7.36, 18, 87.1), 5: (7.15, 16.49, 88.5), 6: (7.49, 18.17, 86.2), 7: (7.82, 16, 88.5), 8: (7.45, 17.99, 85.9), 9: (7.42, 17.76, 85.9), 10: (7.59, 17.99, 86.8), 11: (9.07, 16.99, 85.2), 12: (8.6, 14.54, 86.5)}
def w_staff(t):
    if t == 12:      # 날개와 겹쳐 있어 새로 그린다
        I = Icon().turn(45); m = I.part('M44.4 24 L51.6 24 L51.6 103 L44.4 103 Z', 'white', R=4); [I.part(f'M42.6 {y} L53.4 {y} L52.4 {y + 5} L43.6 {y + 5} Z', 'gold', R=3) for y in (30, 68, 97)]; I.part('M48 38 C40 36 33 30 31 20 C38 26 44 26 48 26 C52 26 58 26 65 20 C63 30 56 36 48 38 Z', 'gold', R=6)
        I.glow(star(48, 13, 27, .5, 8), 'ffe98a', 7, .8); I.part(star(48, 13, 25, .4, 4, -90), 'amber', R=8, sh=.3); I.part(star(48, 13, 15, .5, 4, -45), 'amber', R=8, sh=.3); I.gem(48, 13, 6, 6, 'cyan'); cap(I, 104, 'gold', 4.6); return I.rim(th=190)
    x, y, ax = STAFF[t]; x, y = x - (y - 14.55) / np.tan(np.radians(ax)), 14.55; base, xl, xr = {1: (7.5, 1.7, 1.8), 2: (7.5, 1.75, 2.2), 3: (5.5, 2.1, 2.3), 4: (6.3, 1.9, 2.2), 5: (6, 1.5, 2), 6: (6.8, 3, 2.6), 7: (5.3, 2.5, 2.8), 8: (6.3, 1.9, 3), 9: (7, 4, 4), 10: (6.3, 4, 4), 11: (1, 1.4, 1.6), 12: (8, 4, 4)}[t]
    top = {1: 12.6, 2: 12.6, 3: 12.7, 4: 12.1, 7: 12.3, 11: 12.4}.get(t, 13.4); f = 7.4
    bx = {3: [(-1, 1, .8, base), (-xl, xr, base, 9.55), (-1.1, xr, 9.55, 10.3), (-1.95, xr, 10.3, top)], 7: [(-1, 1, .8, base), (-2.5, 2.8, base, 9.9), (-1.95, 2.8, 9.9, top)], 8: [(-1.2, 1.2, .8, 8), (-1.75, 3, 8, top)]}.get(t, [(-1, 1, .8, base), (-xl, xr, base, top)])
    I, v = pole(f'mage{t}', 'idle', (x, y), ax, .8, .9 if t not in (5, 11) else 2.4, top, bx, f, ({9: 104, 10: 104}.get(t, 111) - (top - 1.2) * f) / f, sym=t in (6, 9, 10), v0={9: -4, 10: -4, 4: -7, 3: -7}.get(t, -8), gray=t == 5); cap(I, v - 1, ['wood', 'iron', 'silver', 'gold', 'violet', 'silver', 'gold', 'silver', 'gold', 'gold', 'gold', 'gold'][t - 1], 3.8); return I.rim(th=190)
MACE = {1: (6.32, 6.3, 88.8), 2: (6.35, 6.3, 90.1), 3: (6.66, 6.3, 89.8), 4: (8.22, 6.3, 89.9), 5: (8.26, 6.3, 90), 6: (6.53, 6.3, 89.9), 7: (8, 6.3, 89.9), 8: (6.28, 6.3, 90), 9: (6.29, 6.3, 89.9), 10: (8.14, 6.3, 89.9), 11: (8.34, 6.3, 90), 12: (14.86, 17.75, 8)}
def w_mace(t):
    x, y, ax = MACE[t]; y += 8 if t < 12 else 0; xl, xr = {3: (2, 2), 4: (1.7, 1.7), 5: (3, 3), 6: (3.6, 3.6), 7: (2.1, 2.2), 8: (2.1, 3.2), 9: (3, 3), 10: (3, 3), 12: (3.6, 3.6)}.get(t, (1.6, 1.6)); cut, base = (.05, 2) if t < 12 else (-3.3, -2.4)
    f = {8: 8, 5: 10, 6: 8.6, 12: 9.6, 10: 10.4}.get(t, 11); v0, ln = {5: (7, 90), 6: (4, 94), 8: (-3, 103), 10: (-3, 102), 9: (-4, 104), 12: (-3, 102), 4: (-4, 104), 7: (-4, 104)}.get(t, (-7, 109)); top = {1: 5.9, 2: 5.9, 4: 6.05, 7: 6.05, 8: 8.7, 11: 6, 12: 3}.get(t, 6.7); L = {1: 5.6, 2: 5.6, 3: 5.8, 4: 6.1, 5: 5.9, 6: 6.4, 7: 6.1, 8: 8.4, 9: 6.3, 10: 6.3, 11: 5.7, 12: 5.4}[t]; I, v = pole(f'priest{t}', 'idle' if t < 12 else 'hit', (x, y), ax, cut, .55 if t < 12 else .3, top, {4: [(-1, 1, cut, base), (-xl, xr, base, 5.1), (-.8, .8, 5.1, top)], 7: [(-1, 1, cut, base), (-xl, xr, base, 5), (-.8, .8, 5, top)], 8: [(-1, 1, cut, base), (-xl, xr, base, 5.4), (.2, xr, 5.4, top)]}.get(t, [(-1, 1, cut, base), (-xl, xr, base, top)]), f, (ln - L * f) / f, sym=t in (5, 6, 9, 10), v0=v0, drop=((0, 45, 60), (30, 255, 255), 5) if t == 8 else None)
    g, w = [('gold', 'leather'), ('steel', 'leather'), ('silver', 'blue'), ('gold', 'crimson'), ('gold', 'leather'), ('gold', 'white'), ('gold', 'crimson'), ('silver', 'navy'), ('gold', 'crimson'), ('gold', 'wine'), ('gold', 'dark'), ('gold', 'white')][t - 1]
    m = I.part(f'M43 {v - 25} L53 {v - 25} L53 {v - 5} L43 {v - 5} Z', w, R=5); [I.line(f'M42 {v - 20 + i * 5} L54 {v - 23 + i * 5}', w + '0', 1.1, clip=m) for i in range(4)]; I.part(f'M42 {v - 28} L54 {v - 28} L54 {v - 24.5} L42 {v - 24.5} Z', g, R=3); cap(I, v - 1, g, 5.4); return I.rim(th=190)
def w_bow(t):      # 그림의 활은 가늘고 손에 가려져 있어 단마다의 색과 장식을 따라 새로 그린다
    I = Icon().turn(45, x=48 if t != 12 else 54, k=.97 if t != 12 else .88); up = lambda d: re.sub(r'(-?[\d.]+) (-?[\d.]+)', lambda q: f'{q[1]} {96 - float(q[2]):g}', d)      # 아래위로 뒤집기
    mat, tr, gr = [('wood', 'leather', 'leather'), ('leather', 'iron', 'leather'), ('dleather', 'steel', 'wood'), ('silver', 'blue', 'leather'), ('leather', 'gold', 'green'), ('mint', 'green', 'gold'), ('forest', 'silver', 'leather'), ('dark', 'blue', 'dark'), ('crimson', 'gold', 'dleather'), ('gold', 'amber', 'wine'), ('dark', 'gold', 'dark'), ('white', 'gold', 'gold')][t - 1]
    limb = 'M65 42 C72 28 64 12 50 3 C45 -1 45 -6 49 -11 L43 -10 C37 -5 38 1 43 6 C53 16 57 29 55 42 Z' if t != 6 else 'M64 42 L76 36 L66 28 C68 16 60 8 50 2 C46 -1 46 -6 50 -11 L43 -10 C37 -5 38 1 43 6 C49 14 48 24 52 30 L55 42 Z'
    I.line('M45 -3 L45 99', '2a2430', 2.6); I.line('M45 -3 L45 99', 'e8e2d0' if t < 6 else 'fff2b0', 1)
    for f in (str, up):
        m = I.part(f(limb), mat, R=6, sh=.05); I.line(f('M60 41 C65 28 59 15 46 5 C42 2 41 -3 45 -9'), mat + '1', 1, clip=m, a=.7)
        if t > 1: [I.part(f(q), tr, R=3, clip=m, out=0) for q in (['M34 -14 L56 -14 L56 -2 L34 2 Z'] if t < 5 else ['M34 -14 L56 -14 L56 -2 L34 2 Z', 'M50 32 L74 26 L74 33 L50 38 Z'])]
        if t in (5, 7, 9, 11, 12): I.line(f('M60 25 C58 17 53 12 48 8 M63 24 C62 16 58 11 53 7'), 'gold3' if t != 7 else 'silver3', 1.2, clip=m)
        if t in (9, 11, 12): I.part(f({9: 'M66 30 C76 26 76 16 72 8 C70 14 67 15 64 14 C67 20 67 25 65 29 Z', 11: 'M66 30 L78 18 L67 20 L70 8 L61 13 Z', 12: 'M66 34 C80 32 86 22 86 8 C80 16 76 15 72 16 C70 12 66 10 62 10 C66 18 67 26 65 33 Z'}[t]), {9: 'amber', 11: 'gold', 12: 'white'}[t], R=5)
        if t == 4: I.line(f('M61 36 C66 26 60 14 48 6'), 'silver4', 1.3, clip=m)
        if t == 8: I.line(f('M61 36 C66 26 60 14 48 6'), 'sky3', 1.6, clip=m)
    m = I.part('M54 39 L66 39 L67.5 48 L66 57 L54 57 L55.5 48 Z', gr, R=6); [I.line(f'M52 {41 + i * 4.6} L69 {39.5 + i * 4.6}', gr + '0', 1, clip=m) for i in range(4)]
    if t > 1: [I.part(f'M53 {y} L67 {y} L67 {y + 4} L53 {y + 4} Z', tr if t != 8 else 'gun', R=3) for y in (35.5, 56.5)]
    if t > 4: I.gem(61, 48, 4, 4, {5: 'green', 6: 'cyan', 7: 'green', 8: 'blue', 9: 'red', 10: 'blue', 11: 'amber', 12: 'cyan'}[t], cut=1)
    if t in (6, 8, 11, 12): I.glow(limb, {6: '7dffc8', 8: '4aa8ff', 11: 'ffd95a', 12: 'ffeeb0'}[t], 5, .5); I.glow(up(limb), {6: '7dffc8', 8: '4aa8ff', 11: 'ffd95a', 12: 'ffeeb0'}[t], 5, .5)
    return I.rim(th=215)
def paint(k, n, S, b, polys, mat=None, pad=0):      # 신발 한 켤레: 두 짝을 잘라 놓는다. mat: (목, 발) 색을 바꾼다
    im = view(k, n, S, *b); ms = [poly(im.shape, snap(im, P)) for P in polys]
    if mat:
        m = ms[0] | ms[1]; L = im[..., :3].max(2) / np.maximum(im[..., 3], 1); hi, lo = np.percentile(L[m > 200], [97, 6]); q = np.clip((L - lo) / (hi - lo), 0, 1); out = np.zeros_like(im[..., :3])
        for name, sel in zip(mat, (_row(im) < pad, _row(im) >= pad)): c = np.stack([hexc(h) for h in MAT[name]]); out[sel] = np.stack([np.interp(q, [0, .3, .6, .85, 1], c[:, i]) for i in range(3)], -1)[sel]
        im = np.dstack([out * (im[..., 3:] / 255), im[..., 3]]).astype(np.float32)
    e = [(np.nonzero(m.max(0) > 60)[0], np.nonzero(m.max(1) > 60)[0]) for m in ms]; d = e[0][0].max() - e[1][0].min() - 22; x0, x1 = e[0][0].min(), e[1][0].max() + d; y0, y1 = min(e[0][1].min(), e[1][1].min()), e[0][1].max(); I = Icon(); g = min(176 / (x1 - x0), 172 / (y1 - y0))
    for m, sh in ((ms[1], d), (ms[0], 0)): I.put(keep(im, m), [[g, 0, B / 2 - g * ((x0 + x1) / 2 - sh)], [0, g, B / 2 - g * (y0 + y1) / 2]]); I.rim(.6)      # 벌어진 두 짝을 겹쳐 놓는다
    return I
_row = lambda im: np.repeat(np.arange(im.shape[0])[:, None], im.shape[1], 1)
HBOOT = {1: ([(20, 66), (90, 68), (85, 90), (75, 110), (75, 150), (60, 166), (20, 161), (15, 145), (28, 110), (25, 90)], [(138, 62), (205, 65), (200, 90), (190, 100), (228, 130), (225, 146), (150, 140), (148, 90)]),
    2: ([(25, 60), (100, 60), (92, 90), (82, 110), (78, 150), (60, 166), (22, 158), (20, 140), (32, 110), (28, 90)], [(145, 60), (210, 60), (205, 90), (232, 130), (228, 146), (155, 138), (155, 95)]),
    3: ([(30, 45), (55, 35), (85, 45), (88, 80), (82, 110), (80, 150), (60, 166), (22, 158), (20, 140), (32, 110), (30, 75)], [(165, 45), (190, 28), (215, 40), (212, 75), (232, 130), (228, 146), (155, 138), (155, 80)]),
    4: ([(35, 35), (65, 23), (100, 40), (100, 65), (85, 95), (78, 120), (78, 150), (55, 167), (18, 160), (15, 145), (28, 115), (32, 75)], [(140, 38), (175, 20), (202, 35), (195, 60), (195, 105), (235, 130), (232, 147), (145, 140), (148, 75)]),
    5: ([(10, 25), (35, 8), (75, 20), (78, 50), (62, 75), (60, 115), (55, 155), (40, 167), (5, 160), (2, 140), (12, 110), (12, 75)], [(145, 35), (165, 8), (192, 15), (190, 60), (185, 100), (220, 130), (217, 147), (130, 140), (134, 70)]),
    6: ([(35, 50), (55, 27), (90, 38), (88, 60), (75, 80), (70, 110), (62, 150), (45, 167), (10, 160), (8, 145), (20, 110), (25, 70)], [(135, 38), (170, 13), (200, 30), (198, 60), (188, 95), (225, 125), (222, 147), (145, 138), (145, 70)]),
    7: ([(28, 45), (60, 18), (98, 38), (95, 68), (82, 90), (75, 120), (75, 150), (50, 169), (10, 162), (8, 140), (25, 115), (30, 70)], [(140, 40), (185, 13), (205, 35), (200, 70), (195, 100), (237, 130), (235, 148), (145, 138), (150, 70)]),
    8: ([(18, 35), (50, 8), (90, 28), (88, 55), (68, 75), (58, 110), (58, 150), (45, 166), (5, 160), (2, 140), (15, 105), (18, 70)], [(140, 35), (180, 8), (200, 30), (192, 60), (185, 100), (222, 130), (218, 147), (140, 138), (140, 70)]),
    9: ([(20, 45), (45, 12), (85, 20), (85, 55), (78, 70), (72, 110), (65, 150), (45, 167), (8, 162), (5, 140), (18, 110), (20, 70)], [(145, 45), (165, 18), (198, 20), (198, 60), (188, 95), (230, 130), (227, 147), (145, 138), (148, 70)]),
    10: ([(35, 40), (60, 18), (98, 33), (98, 60), (85, 85), (80, 115), (75, 150), (55, 167), (18, 160), (15, 145), (30, 110), (32, 75)], [(155, 40), (175, 8), (210, 18), (208, 55), (198, 95), (238, 130), (235, 147), (150, 138), (152, 70)]),
    11: ([(28, 45), (60, 10), (100, 28), (98, 55), (75, 75), (75, 115), (72, 150), (50, 169), (10, 160), (8, 145), (25, 110), (30, 70)], [(145, 38), (175, 10), (205, 30), (203, 65), (195, 100), (237, 130), (232, 148), (150, 140), (150, 70)]),
    12: ([(42, 30), (70, 13), (102, 30), (100, 60), (80, 85), (78, 115), (72, 150), (55, 169), (20, 162), (15, 145), (32, 110), (35, 65)], [(140, 35), (180, 8), (208, 28), (205, 60), (198, 95), (233, 125), (230, 147), (150, 138), (150, 70)])}
LBOOT = {0: ([(45, 60), (110, 62), (108, 90), (98, 110), (95, 155), (75, 169), (38, 162), (35, 145), (50, 115), (48, 85)], [(155, 55), (218, 52), (218, 75), (210, 100), (258, 125), (255, 148), (165, 140), (165, 85)]),
    4: ([(50, 28), (80, 3), (110, 23), (108, 50), (98, 60), (95, 150), (75, 169), (38, 160), (35, 145), (50, 110), (55, 60)], [(180, 13), (205, 3), (222, 20), (218, 45), (210, 100), (255, 130), (252, 148), (165, 140), (168, 60)]),
    6: ([(65, 60), (125, 62), (122, 90), (112, 110), (112, 155), (90, 169), (55, 162), (52, 145), (65, 115), (65, 85)], [(175, 58), (235, 55), (232, 80), (228, 100), (274, 122), (274, 148), (185, 140), (185, 85)]),
    8: ([(48, 28), (85, 3), (115, 23), (112, 55), (100, 70), (95, 155), (75, 169), (38, 162), (35, 145), (50, 110), (50, 65)], [(165, 28), (200, 3), (220, 13), (215, 60), (212, 100), (255, 130), (252, 148), (165, 140), (165, 70)])}
def b_heavy(t): return paint(f'inf{t}', 'idle', 24, (HB[t], HB[t] + 11, -1, 7.4), [[(x, y + 9.6) for x, y in P] for P in HBOOT[t]]).rim()
def b_light(t):
    own = t in (4, 6, 8); x0 = -4 if t == 6 else -6; I = paint(f'arc{t}' if own else 'arc1', 'idle', 24, (x0, x0 + 13, -1, 7.4), [[(x, y + 9.6) for x, y in P] for P in LBOOT[t if own else 0]],
        None if own else {1: ('leather', 'leather'), 2: ('lime', 'leather'), 3: ('iron', 'dleather'), 5: ('gold', 'forest'), 7: ('silver', 'green'), 9: ('gold', 'green'), 10: ('wfur', 'gold'), 11: ('gold', 'dark'), 12: ('gold', 'white')}[t], 104)
    return I.rim()

# ---------- 새로 그리는 것 ----------
def emblem(I, k, x, y, r, mat='gold', sh=.1):
    P = lambda d: re.sub(r'(-?[\d.]+) (-?[\d.]+)', lambda q: f'{x + float(q[1]) * r / 10:.2f} {y + float(q[2]) * r / 10:.2f}', d); o = dict(R=max(3, r * .4), sh=sh, out=1)
    if k == 'star': I.part(star(x, y, r), mat, **o)
    elif k == 'star4': I.part(star(x, y, r, .36, 4), mat, **o)
    elif k == 'sun': I.part(star(x, y, r, .66, 10), mat, **o); I.part(ellp(x, y, r * .52), mat, R=r * .5, sh=.25, out=.8)
    elif k == 'cross': I.part(P('M-2 -10 L2 -10 L2 -4 L7 -4 L7 0 L2 0 L2 10 L-2 10 L-2 0 L-7 0 L-7 -4 L-2 -4 Z'), mat, **o)
    elif k == 'moon': I.part(P('M3 -10 C-6 -9 -10 -2 -8 4 C-6 10 3 12 9 6 C2 7 -2 3 -2 -2 C-2 -6 0 -9 3 -10 Z'), mat, **o)
    elif k == 'flame': I.part(P('M0 -11 C2 -5 8 -3 7 4 C6 9 3 11 0 11 C-4 11 -8 8 -7 2 C-6 -1 -4 -2 -4 -5 C-2 -4 -1 -4 0 -11 Z'), mat, **o); I.part(P('M0 0 C2 3 4 4 3 7 C2 10 -2 10 -3 7 C-3 4 -1 4 0 0 Z'), 'amber', R=3, out=0, sh=.4)
    elif k == 'crown': I.part(P('M-9 7 L-10 -5 L-5 0 L0 -9 L5 0 L10 -5 L9 7 Z'), mat, **o); [I.gem(x + u * r / 10, y + 4 * r / 10, r * .12, r * .12, c, rim=None) for u, c in ((-5, 'blue'), (0, 'red'), (5, 'blue'))]
    elif k == 'heart': I.part(P('M0 9 C-5 5 -10 0 -9 -5 C-8 -9 -2 -9 0 -4 C2 -9 8 -9 9 -5 C10 0 5 5 0 9 Z'), mat, **o); I.fill(ellp(x - r * .45, y - r * .42, r * .16), 'ffffff', a=.9)
    elif k == 'leaf': I.part(P('M0 -10 C8 -6 8 4 0 10 C-8 4 -8 -6 0 -10 Z'), mat, **o); I.line(P('M0 -6 L0 9'), mat + '1', 1)
    elif k == 'chev': I.part(P('M-10 4 L0 -7 L10 4 L10 9 L0 -1 L-10 9 Z'), mat, **o)
    elif k == 'rune': I.line(P('M-4 -8 L-4 8 M-4 -6 L5 0 L-4 4'), mat + '3', max(1.6, r * .2))
    elif k == 'wing': [I.part(d, mat, **o) for d in (P('M1 6 C10 4 12 -6 11 -12 C8 -7 5 -7 1 -4 Z'), P('M-1 6 C-10 4 -12 -6 -11 -12 C-8 -7 -5 -7 -1 -4 Z'))]
WING = 'M74 48 C88 46 97 30 95 6 C91 12 87 14 83 13 C84 19 80 23 76 23 C77 28 74 31 70 32 Z'
def wings(I, mat='white', dx=0, dy=0): m = I.part(WING, mat, flip=dx == 0, R=7, dx=dx, dy=dy); I.line('M92 14 C90 28 84 38 75 44 M83 17 C83 26 79 34 74 38', mat + '1', 1, flip=dx == 0, clip=m, dx=dx, dy=dy)
def crown(I, mat, gem, y=0, line=None):
    m = I.part(f'M20 {42 + y} L15 {15 + y} L30 {28 + y} L36 {8 + y} L43 {25 + y} L48 {3 + y} L53 {25 + y} L60 {8 + y} L66 {28 + y} L81 {15 + y} L76 {42 + y} C62 {37 + y} 34 {37 + y} 20 {42 + y} Z', mat, R=6)
    if line: I.line(f'M20 {42 + y} L15 {15 + y} L30 {28 + y} L36 {8 + y} L43 {25 + y} L48 {3 + y} L53 {25 + y} L60 {8 + y} L66 {28 + y} L81 {15 + y} L76 {42 + y} C62 {37 + y} 34 {37 + y} 20 {42 + y} Z', line, 2.4, clip=m)
    I.gem(48, 29 + y, 4, 5, gem); I.gem(32, 32 + y, 2.6, 2.6, gem, rim=None, cut=2)
def h_heavy(t):
    I = Icon(); mt, tr = [('iron', 'leather'), ('iron', 'leather'), ('steel', 'iron'), ('silver', 'steel'), ('gun', 'gold'), ('cream', 'gold'), ('silver', 'gold'), ('dark', 'gun'), ('crimson', 'gold'), ('gold', 'amber'), ('dark', 'gold'), ('white', 'gold')][t - 1]; closed = t in (4, 5, 6, 8, 9, 11, 12); low = 4 if t > 9 else 0
    I.turn(0, k=1 if t < 10 else .96); D = lambda y: y + low
    if t in (4, 5): m = I.part('M44 18 C40 4 58 -2 74 5 C90 12 95 32 90 52 C86 40 80 31 71 26 C62 21 52 22 44 18 Z', 'blue' if t == 4 else 'red', R=9); I.line('M50 14 C64 10 80 18 87 38 M54 18 C66 17 76 24 82 32', ('blue' if t == 4 else 'red') + '1', 1.2, clip=m)
    if t == 7: m = I.part('M48 14 C72 8 92 26 90 52 L95 62 L87 66 L89 78 L79 78 L76 89 L66 84 L48 94 L30 84 L20 89 L17 78 L7 78 L9 66 L1 62 L6 52 C4 26 24 8 48 14 Z', 'fur', R=12); I.line('M84 50 L88 60 M80 64 L82 73 M70 74 L71 82 M82 34 L87 44', 'fur0', 1.3, flip=True, clip=m)
    if t == 8: m = I.part('M72 36 C88 34 95 18 88 2 C86 12 78 18 66 22 Z', 'wine', flip=True, R=6); I.line('M88 14 L80 16 M84 24 L76 22', 'wine0', 1.1, flip=True, clip=m)
    if t == 12: wings(I, 'white', 0, 4)
    if t == 9: I.part('M74 50 C86 44 94 30 94 14 L84 24 L80 18 L72 32 Z', 'gold', flip=True, R=5)
    I.part('M24 50 L72 50 L71 80 C60 90 36 90 25 80 Z', 'void', spec=0)
    I.part('M48 14 C69 14 79 29 79 47 L79 56 L17 56 L17 47 C17 29 27 14 48 14 Z', mt, R=20, grad=.5)
    if closed:
        m = I.part('M18 50 L78 50 L76 70 C70 82 58 90 48 93 C38 90 26 82 20 70 Z', mt, R=14, grad=.45); I.line('M26 60 L43 62 L43 66 L27 64 Z', 'void0', 2.6, flip=True); I.line('M48 68 L48 92', mt + '1', 1.4)
        if t in (8, 11): I.line('M31 62.3 L41 63.5', {8: 'red3', 11: 'amber3'}[t], 1.8, flip=True)
        [I.fill(ellp(56 + i * 5, 74 + j * 5 - i, 1.1), 'void0', flip=True) for i in range(3 if t < 9 else 2) for j in range(2)]
        if t in (5, 6, 9, 11, 12): I.line('M18 50 L78 50 L76 70 C70 82 58 90 48 93 C38 90 26 82 20 70 Z', tr + '2', 2.6, clip=m)
        if t == 6: I.line('M48 52 L48 90 M38 71 L58 71', 'gold2', 3, clip=m)
    else:
        I.part('M59 54 L79 52 C80 70 74 82 64 89 L55 80 C60 74 60 64 59 54 Z', 'leather' if t < 3 else mt, flip=True, R=7) if t > 1 else I.part('M68 54 L79 52 L77 72 L70 76 Z', 'leather', flip=True, R=5)
        I.part('M43 50 L53 50 L52 72 L48 78 L44 72 Z', mt if t != 10 else 'gold', R=4)
        if t in (3, 7, 10): I.line('M60 56 C61 66 60 74 56 80', ('steel4' if t == 3 else tr + '3'), 1.2, flip=True)
    if t in (2, 3): I.part('M44.5 11 L51.5 11 L52.5 46 L43.5 46 Z', tr if t == 3 else 'iron', R=3)
    if t in (5, 6, 9): I.part('M44.5 9 L51.5 9 L53 46 L43 46 Z', tr, R=3)
    I.part('M15.5 46 C30 40 66 40 80.5 46 L80 54.5 C66 49 30 49 16 54.5 Z', tr, R=4)
    if t < 4: [I.fill(ellp(x, y, 1.5), 'iron4') for x, y in ((24, 48), (36, 45.6), (60, 45.6), (72, 48))]
    if t in (5, 7, 9): I.gem(48, 45, 4.5, 5.5, {5: 'red', 7: 'amber', 9: 'blue'}[t])
    if t > 9: crown(I, {10: 'gold', 11: 'dark', 12: 'gold'}[t], {10: 'blue', 11: 'amber', 12: 'red'}[t], 6, 'gold2' if t == 11 else None)
    return I.rim()
def h_light(t):
    I = Icon(); mt, tr = [('lime', 'leather'), ('leather', 'green'), ('dleather', 'iron'), ('lime', 'silver'), ('forest', 'gold'), ('sky', 'mint'), ('leather', 'silver'), ('dark', 'blue'), ('green', 'gold'), ('gold', 'wfur'), ('dark', 'gold'), ('white', 'gold')][t - 1]
    I.turn(0, y=96, k=1 if t < 9 else .9)
    if t == 6: I.part('M70 26 C84 22 92 12 92 0 C84 6 76 6 66 14 Z', 'mint', flip=True, R=5); I.line('M88 8 C84 14 78 18 71 20', 'mint1', 1, flip=True)
    if t == 12: wings(I, 'white', 0, 8)
    if t == 5: m = I.part('M72 34 C86 28 96 12 92 -2 C80 2 68 14 66 30 Z', 'white', R=6); I.line('M70 34 C78 22 84 12 90 2 M78 24 L86 20 M74 26 L74 18', 'white1', 1.1, clip=m)
    m = I.part('M48 5 C70 7 82 28 82 52 C82 68 79 80 86 90 C66 97 30 97 10 90 C17 80 14 68 14 52 C14 28 26 7 48 5 Z', mt, R=22, grad=.5)
    I.line('M76 88 C72 74 78 56 74 38 M70 92 C66 84 68 80 66 74 M58 12 C68 18 74 26 76 36', mt + '1', 1.6, flip=True, clip=m)
    if t in (5, 9, 11, 12): I.line('M10 90 C30 97 66 97 86 90', tr + '2', 5, clip=m)
    if t == 8: I.line('M79 86 C76 70 80 50 72 30 M48 6 L48 20', 'sky3', 1.6, flip=True, clip=m)
    if t == 3: [I.fill(ellp(x, y, 1.6), 'iron3', flip=True) for x, y in ((74, 82), (76, 66), (77, 50), (72, 34), (62, 20))]
    o = 'M48 22 C64 23 71 38 69 54 C67 69 58 78 48 82 C38 78 29 69 27 54 C25 38 32 23 48 22 Z'; I.part(o, tr, w=7 if t != 10 else 11, R=4); I.part(o, 'void', out=0, spec=0); I.fill('M30 48 C32 34 40 27 48 27 C56 27 64 34 66 48 C58 40 38 40 30 48 Z', mt + '0', a=.55)
    if t > 1: I.gem(48, 86, 4.5, 4.5, {2: 'iron', 3: 'steel', 4: 'silver', 5: 'green', 6: 'cyan', 7: 'green', 8: 'blue', 9: 'green', 10: 'blue', 11: 'amber', 12: 'red'}[t], 'gold' if t > 4 else 'iron')
    else: I.line('M42 84 L38 95 M54 84 L58 95', 'leather2', 2.4)
    if t == 9: I.line('M17 36 C32 26 64 26 79 36', 'gold0', 6); I.line('M17 36 C32 26 64 26 79 36', 'gold3', 3.4); I.gem(48, 29, 4.5, 6, 'green')
    if t > 9: crown(I, {10: 'gold', 11: 'dark', 12: 'gold'}[t], {10: 'blue', 11: 'amber', 12: 'red'}[t], -8, 'gold2' if t == 11 else None)
    return I.rim()
def h_robe(t):
    mt, gm = [('leather', 'sky'), ('iron', 'purple'), ('silver', 'red'), ('gold', 'purple'), ('dark', 'violet'), ('silver', 'cyan'), ('gold', 'red'), ('silver', 'white'), ('gold', 'purple'), ('gold', 'blue'), ('dark', 'amber'), ('gold', 'blue')][t - 1]
    I = Icon(); dy = 0 if t > 9 else -4; y = 52 + dy; hi = {'dark': 'violet3' if t == 5 else 'gold2'}.get(mt, mt + '4')
    if t == 12: wings(I, 'white', 0, 16)
    I.part(f'M12 {y} C12 {y - 24} 84 {y - 24} 84 {y}', mt, w=5 if t > 2 else 4, sh=-.35, R=3)
    if t > 9:
        d = f'M11 {y} C14 {y + 30} 82 {y + 30} 85 {y} L91 {y - 27} L75 {y - 5} L68 {y - 36} L57 {y - 2} L48 {y - 46} L39 {y - 2} L28 {y - 36} L21 {y - 5} L5 {y - 27} Z'; m = I.part(d, mt, R=8)
        if t == 11: I.line(d, 'gold2', 2.6, clip=m)
        [I.part(ellp(a, b, 3), 'gold' if t != 12 else 'white', R=3) for a, b in ((5, y - 28), (28, y - 37), (48, y - 46), (68, y - 37), (91, y - 28))]; I.line(f'M13 {y + 5} C20 {y + 31} 76 {y + 31} 83 {y + 5}', 'gold1' if t != 11 else 'gold3', 1.6, clip=m); I.gem(48, y + 6, 6, 8, gm, 'gold'); I.gem(27, y + 6, 3.6, 4.6, gm, 'gold', cut=2); return I.rim()
    I.part(f'M12 {y} C12 {y + 29} 84 {y + 29} 84 {y}', mt, w={1: 5, 2: 6}.get(t, 8), R=4); I.line(f'M13 {y + 4} C20 {y + 26} 76 {y + 26} 83 {y + 4}', hi, 1.1, a=.8)
    if t == 1: I.part(f'M48 {y + 24} L51 {y + 40} L45 {y + 40} Z', 'leather', R=3); I.gem(48, y + 22, 6, 6, gm, 'iron'); return I.rim()
    if t == 8: I.part(f'M56 {y - 14} C40 {y - 16} 30 {y - 2} 36 {y + 12} C42 {y + 26} 62 {y + 24} 66 {y + 10} C56 {y + 16} 47 {y + 12} 45 {y + 3} C44 {y - 5} 49 {y - 11} 56 {y - 14} Z', 'silver', R=6); I.gem(24, y + 13, 3, 3, 'cyan', 'silver', cut=2); return I.rim()
    if t > 2: m = I.part(f'M28 {y + 16} C34 {y + 4} 42 {y + 2} 48 {y - {3: 10, 4: 16, 5: 20, 6: 16, 7: 22, 9: 24}[t]} C54 {y + 2} 62 {y + 4} 68 {y + 16} C58 {y + 28} 38 {y + 28} 28 {y + 16} Z', mt, R=6)
    if t in (4, 7, 9): I.part(f'M70 {y + 12} C76 {y + 2} 80 {y - 2} 78 {y - 12} C86 {y - 6} 88 {y + 4} 82 {y + 10} Z', mt, flip=True, R=4)
    if t == 5: I.part(f'M68 {y + 12} L80 {y - 14} L82 {y + 6} Z', 'violet', flip=True, R=4)
    I.gem(48, y + (22 if t == 2 else 10), {2: 5, 9: 7}.get(t, 6), {2: 6, 9: 11, 7: 10, 5: 11}.get(t, 8), gm, mt if mt != 'dark' else 'violet', cut='d' if t in (5, 9) else True)
    if t == 6: emblem(I, 'star4', 48, y - 14, 10, 'cyan')
    if t > 5: I.gem(25, y + 16, 3, 3.6, gm, mt, cut=2); I.part(ellp(48, y + 31, 3, 5), gm, R=3)
    return I.rim()
def hand(t, kind, mt, tr, gm, cf):
    I = Icon().turn(14, y=38, k=.92); hv = kind == 'heavy'; rb = kind == 'robe'; F = [(27, 21, 10), (37.5, 11, 10.5), (48.5, 12, 10.5), (59.5, 20, 9.5)]; g = 0 if not rb else 1
    I.part('M64 66 L68 47 C75 41 80 33 86 34 C92 37 87 50 76 64 Z', mt, R=6)
    for x, y, w in F:
        m = I.part(f'M{x + g} 48 L{x + g} {y + 4} Q{x + w / 2} {y - 5} {x + w - g} {y + 4} L{x + w - g} 48 Z', mt, R=5)
        if hv: I.line(f'M{x - 1} {y + 12} L{x + w + 1} {y + 12} M{x - 1} {y + 21} L{x + w + 1} {y + 21}', mt + '0', 1.3, clip=m)
        elif t in (2, 4, 7, 9, 11, 12) and not rb: I.part(f'M{x} 0 L{x + w} 0 L{x + w} {y + 8} L{x} {y + 8} Z', tr, R=3, out=0, clip=m); I.line(f'M{x} {y + 8} L{x + w} {y + 8}', mt + '0', 1, clip=m)
    m = I.part('M27 44 C40 40 58 40 69.5 45 L68 70 L30 70 Z', mt, R=11)
    if hv: I.part('M25.5 50 C38 45 58 45 70.5 51 L70 40 C58 34 38 34 26 39 Z', tr if t > 3 else mt, R=5); [I.fill(ellp(x, y, 1.4), 'iron4' if t < 5 else 'gold4') for x, y in ((32, 43.5), (43, 41.6), (54, 41.8), (64.5, 44.5))]
    elif not rb: I.part('M30 58 L68 60 L67.6 66 L30 65 Z', tr, R=3); I.part('M44 56 L53 56 L53 67 L44 67 Z', 'iron' if t < 5 else 'gold', R=3)
    else: I.line('M40 46 L42 62 M48.5 45 L48.5 64 M57 46 L55 62', tr + ('3' if t > 2 else '1'), 1.1, clip=m)
    w = 0 if not rb else -3; m = I.part(f'M{22 - w} 92 C36 98 60 98 {75 + w} 92 L69 66 C58 63 40 63 28.5 66 Z', cf, R=10)
    I.line(f'M{22 - w} 92 C36 98 60 98 {75 + w} 92', tr + '2', 6 if hv or rb else 4, clip=m)
    if hv: I.part('M27 71 C40 67 58 67 70.5 71 L69.5 65 C58 62 40 62 28 65 Z', tr, R=3); I.line('M37 72 L34 90 M60 72 L63 90', cf + '1', 1.2, clip=m)
    elif not rb: I.line('M42 70 L56 77 M56 70 L42 77 M41 79 L57 86 M57 79 L41 86', 'page2' if t < 5 else tr + '3', 1.6, clip=m)
    else: I.part('M29 70 C40 66 58 66 69 70 L68.6 65 C58 62 40 62 29 65 Z', tr, R=3)
    if gm: I.gem(48.5, 80 if hv or rb else 47, 5, 5.5, gm, 'gold' if t not in (4, 6, 8) else 'silver')
    if t == 12: I.part('M70 80 C82 78 92 68 92 54 C86 60 78 60 71 66 Z', 'white', R=5); I.part('M26 80 C14 78 4 68 4 54 C10 60 18 60 25 66 Z', 'white', R=5)
    return I.rim()
def g_heavy(t): return hand(t, 'heavy', *[('leather', 'iron', None, 'leather'), ('iron', 'leather', None, 'leather'), ('steel', 'iron', None, 'steel'), ('silver', 'steel', 'blue', 'silver'), ('gun', 'gold', 'red', 'gun'), ('cream', 'gold', 'red', 'cream'), ('silver', 'gold', 'amber', 'silver'), ('dark', 'gun', 'red', 'dark'), ('crimson', 'gold', 'blue', 'crimson'), ('gold', 'amber', 'blue', 'gold'), ('dark', 'gold', 'amber', 'dark'), ('white', 'gold', 'red', 'white')][t - 1])
def g_light(t): return hand(t, 'light', *[('leather', 'dleather', None, 'leather'), ('leather', 'green', None, 'dleather'), ('dleather', 'iron', None, 'dleather'), ('leather', 'silver', None, 'silver'), ('forest', 'gold', None, 'leather'), ('mint', 'teal', 'cyan', 'mint'), ('forest', 'silver', None, 'leather'), ('dark', 'blue', 'blue', 'dark'), ('green', 'gold', 'green', 'dleather'), ('gold', 'wfur', 'blue', 'gold'), ('dark', 'gold', 'amber', 'dark'), ('white', 'gold', 'red', 'white')][t - 1])
def g_robe(t): return hand(t, 'robe', *[('sky', 'leather', None, 'sky'), ('purple', 'leather', None, 'purple'), ('blue', 'silver', 'red', 'blue'), ('purple', 'gold', 'purple', 'purple'), ('dark', 'violet', 'violet', 'dark'), ('navy', 'silver', 'cyan', 'navy'), ('wine', 'gold', 'red', 'crimson'), ('grey', 'silver', 'white', 'grey'), ('purple', 'gold', 'purple', 'crimson'), ('amber', 'purple', 'blue', 'amber'), ('dark', 'gold', 'amber', 'dark'), ('white', 'gold', 'blue', 'white')][t - 1])
def b_robe(t):
    mt, tr, gm = [('sky', 'leather', None), ('purple', 'leather', None), ('blue', 'silver', 'red'), ('purple', 'gold', 'purple'), ('dark', 'violet', 'violet'), ('navy', 'silver', 'cyan'), ('wine', 'gold', 'red'), ('grey', 'silver', 'white'), ('purple', 'gold', 'amber'), ('amber', 'purple', 'blue'), ('dark', 'gold', 'amber'), ('white', 'gold', 'blue')][t - 1]; I = Icon().turn(0, x=42, y=52, k=.93)
    d = 'M16 46 C22 41 34 41 40 46 C44 56 56 63 70 62 C80 61 86 56 87 48 C95 52 96 66 88 74 C82 80 74 81 66 81 L20 81 C13 81 11 74 12 67 Z'
    for dx, dy, s in ((4, -22, -.18), (-2, 6, 0)):
        if t == 12: I.part('M18 50 C6 46 0 34 2 20 C8 28 14 28 20 34 C24 40 24 46 22 52 Z', 'white', R=5, dx=dx, dy=dy, sh=s)
        m = I.part(d, mt, R=13, dx=dx, dy=dy, sh=s); I.line('M10 79 L92 79', 'leather1' if t < 5 else tr + '1', 5, clip=m, dx=dx, dy=dy); I.part('M14 49 C22 43 34 43 42 49 L42 55 C34 49 22 49 13 55 Z', tr, R=3, dx=dx, dy=dy, sh=s); I.fill('M18 47 C24 44 32 44 38 47 C32 49.5 24 49.5 18 47 Z', 'void1', dx=dx, dy=dy)
        if t > 2: I.line('M44 57 C54 66 68 68 80 64', tr + '3', 1.6, clip=m, dx=dx, dy=dy)
        if t > 5: I.line('M20 72 C30 66 36 74 46 70 C54 67 60 74 70 71', tr + '3', 1.2, clip=m, dx=dx, dy=dy)
        if t > 3: I.part(ellp(88 + dx, 47 + dy, 3), tr, R=3)
        if gm: I.gem(50 + dx, 63 + dy, 4.5, 4.5, gm, tr if tr != 'violet' else 'gun')
    return I.rim()
def o_buckler(t):
    I = Icon(); mt, tr, gm = [('wood', 'wood', None), ('leather', 'iron', None), ('steel', 'iron', None), ('silver', 'forest', 'green'), ('gun', 'gold', 'amber'), ('teal', 'silver', 'green'), ('steel', 'gold', 'amber'), ('dark', 'gold', 'red'), ('green', 'gold', 'red'), ('gold', 'wfur', 'blue'), ('dark', 'gold', 'amber'), ('white', 'gold', 'red')][t - 1]
    if t in (7, 9, 11, 12): I.part(star(48, 48, 47.5, .8, {7: 8, 9: 12, 11: 10, 12: 8}[t]), tr, R=5)
    r = 43 if t not in (7, 9, 11, 12) else 38; I.part(ellp(48, 48, r), tr, R=5); m = I.part(ellp(48, 48, r - 7), mt, R=26, grad=.55)
    if t == 1: I.line('M26 10 L26 90 M41 8 L41 90 M56 8 L56 90 M71 10 L71 90', 'wood0', 1.4, clip=m); I.line('M33 24 L33 40 M48 60 L48 80 M64 20 L64 34 M20 40 L20 56', 'wood1', 1, clip=m)
    if t == 2: I.line('M48 8 L48 88 M8 48 L88 48', 'iron1', 7, clip=m); I.line('M48 8 L48 88 M8 48 L88 48', 'iron2', 4.4, clip=m)
    if t in (3, 5, 7): [I.line(f'M48 48 L{48 + 40 * np.cos(a):.1f} {48 + 40 * np.sin(a):.1f}', mt + '1', 1.4, clip=m) for a in np.linspace(0, 2 * np.pi, 12, endpoint=False)]
    if t == 4: I.part(star(48, 48, 32, .5, 8), 'silver', R=6, sh=.1)
    if t == 6: [I.line(ellp(12 + i * 9 + (j % 2) * 4.5, 14 + j * 8, 5.4), 'teal0', 1.1, clip=m, a=.8) for j in range(10) for i in range(9)]
    if t in (8, 9, 11, 12): I.line(ellp(48, 48, r - 13), tr + '2', 1.8, clip=m); [I.line(f'M{48 + 16 * np.cos(a):.1f} {48 + 16 * np.sin(a):.1f} L{48 + (r - 13) * np.cos(a):.1f} {48 + (r - 13) * np.sin(a):.1f}', tr + '2', 1.6, clip=m) for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)]
    if t == 10: I.part(star(48, 48, 33, .7, 12), 'amber', R=6)
    [I.part(ellp(48 + (r - 3.4) * np.cos(a), 48 + (r - 3.4) * np.sin(a), 1.9), 'iron' if t < 4 else 'white' if tr != 'wfur' else 'gold', R=2, out=.6) for a in np.linspace(.26, 2 * np.pi + .26, 8 if t < 4 else 12, endpoint=False)]
    I.part(ellp(48, 48, 13), tr if t != 10 else 'gold', R=9); (I.gem(48, 48, 7, 7, gm, None) if gm else I.part(ellp(48, 48, 7.5), 'iron' if t < 3 else 'silver', R=7)); return I.rim()
def o_kite(t):
    I = Icon(); mt, sc, tr, em = [('wood', 'orange', 'leather', None), ('leather', 'orange', 'iron', 'chev'), ('steel', 'wine', 'iron', 'chev'), ('silver', 'crimson', 'silver', 'cross'), ('blue', 'navy', 'gold', 'star'), ('crimson', 'wine', 'silver', 'gem'), ('silver', 'crimson', 'gold', 'crown'), ('dark', 'gun', 'blue', 'moon'), ('crimson', 'wine', 'gold', 'flame'), ('gold', 'amber', 'white', 'sun'), ('dark', 'forest', 'gold', 'crown'), ('white', 'cream', 'gold', 'wing')][t - 1]
    I.turn(0, k=1 if t < 12 else .88)
    if t == 12: wings(I, 'white', 0, 8)
    I.part('M48 2 C63 2 78 7 84 13 C86 44 72 75 48 95 C24 75 10 44 12 13 C18 7 33 2 48 2 Z', tr, R=5); m = I.part('M48 9 C61 9 72 13 77 18 C78 44 66 70 48 86 C30 70 18 44 19 18 C24 13 35 9 48 9 Z', mt, R=22, grad=.5)
    if t == 1: I.line('M34 6 L34 90 M48 6 L48 90 M62 6 L62 90', 'wood0', 1.4, clip=m); I.part('M10 36 L86 36 L86 46 L10 46 Z', 'orange', clip=m, out=0, R=5)
    elif t in (3, 4, 7, 10): I.part('M48 0 L90 0 L90 96 L48 96 Z', sc, clip=m, out=0, R=30, grad=.6); I.line('M48 6 L48 90', tr + '1', 1.2, clip=m)
    elif t in (5, 6, 8, 9, 11, 12): I.part('M48 0 L90 0 L90 42 L48 42 Z', sc, clip=m, out=0, R=30); I.part('M6 42 L48 42 L48 96 L6 96 Z', sc, clip=m, out=0, R=30); I.line('M48 6 L48 90 M10 42 L86 42', tr + '2', 1.6, clip=m)
    if t > 7: I.line('M48 13 C60 13 69 16 73 20 C74 44 63 66 48 80 C33 66 22 44 23 20 C27 16 36 13 48 13 Z', tr + '3', 1.2, clip=m)
    if em == 'gem': I.gem(48, 42, 11, 15, 'red', 'silver', cut='d')
    elif em: emblem(I, em, 48, 44, {'chev': 20, 'cross': 23, 'star': 20, 'crown': 20, 'moon': 19, 'flame': 21, 'sun': 22, 'wing': 21}[em], {2: 'orange', 3: 'silver', 4: 'gold', 8: 'silver', 9: 'amber', 10: 'white'}.get(t, 'gold'))
    if t == 12: I.gem(48, 48, 6, 8, 'red')
    if t < 4: [I.part(ellp(x, y, 2), 'iron', R=2, out=.6) for x, y in ((16, 20), (80, 20), (22, 48), (74, 48), (36, 74), (60, 74))]
    return I.rim()
def o_quiver(t):
    I = Icon().turn(32, x=44, y=47, k=.86); mt, tr, fl = [('leather', 'dleather', 'grey'), ('leather', 'lime', 'white'), ('dleather', 'iron', 'red'), ('leather', 'silver', 'lime'), ('forest', 'gold', 'white'), ('mint', 'teal', 'cyan'), ('forest', 'silver', 'orange'), ('dark', 'blue', 'sky'), ('green', 'gold', 'red'), ('gold', 'wfur', 'blue'), ('dark', 'gold', 'amber'), ('white', 'gold', 'crimson')][t - 1]
    d = 'M37 40 C10 40 6 84 38 96'; I.line(d, 'leather0', 5.4); I.line(d, 'leather3' if t < 9 else tr + '3', 2.8); I.part('M12 62 L22 60 L24 70 L14 72 Z', 'iron' if t < 5 else 'gold', R=3)
    for x, y in ((40, -4), (57, -2), (48, -11), (36, 7), (61, 9), (49, 3)):
        e = 48 + (x - 48) * .6; I.line(f'M{x} {y + 6} L{e:.1f} 40', 'wood0', 3.6); I.line(f'M{x} {y + 6} L{e:.1f} 40', 'wood3', 1.6); m = I.part(f'M{x} {y - 4} L{x + 5.5} {y + 2} L{x + 5} {y + 20} L{x} {y + 15} L{x - 5} {y + 20} L{x - 5.5} {y + 2} Z', fl, R=4); I.line(f'M{x} {y - 3} L{x} {y + 16}', fl + '1', 1.1, clip=m)
    m = I.part('M33 36 C38 41 60 41 65 36 L61 98 C56 104 42 104 37 98 Z', mt, R=14, grad=.5); I.line('M40 48 L42 92', mt + '3', 1.3, clip=m, a=.7)
    if t < 4: I.line('M57 48 L55 88', 'page2', 1.2, clip=m); I.line('M54 52 L60 54 M54 60 L60 62 M53.5 68 L59 70 M53 76 L58 78', 'page2', 1.3, clip=m)
    I.part('M31.5 34 C37 41 61 41 66.5 34 L66 45 C60 51 38 51 32.5 45 Z', tr, R=4); I.part('M35.4 84 C41 89 57 89 62.8 84 L62 96 C57 102 41 102 36.2 96 Z', tr, R=4)
    if t > 4: emblem(I, {5: 'leaf', 6: 'leaf', 7: 'leaf', 8: 'star4', 9: 'flame', 10: 'sun', 11: 'crown', 12: 'star4'}[t], 48.8, 66, 11 if t != 8 else 13, {6: 'green', 7: 'silver', 8: 'sky', 9: 'amber', 10: 'white'}.get(t, 'gold'))
    if t in (9, 10, 12): I.gem(49, 44, 3.2, 3.2, {9: 'green', 10: 'blue', 12: 'red'}[t])
    return I.rim()
def book(t, mt, tr, em, em_m, holy):
    I = Icon().turn(-9 if not holy else 8, x=50, y=48 if not holy else 40, k=.96 if not holy else .9); I.part('M20 14 L84 14 L84 90 L20 90 Z', mt, R=5, sh=-.25); m = I.part('M20 12 L81 12 L81 86 L20 86 Z', 'page' if t < 7 or not holy else 'amber', R=4); [I.line(f'M20 {80 + i * 2.4} L82 {80 + i * 2.4} M{75 + i * 2.4} 12 L{75 + i * 2.4} 84', 'page1', .8, clip=m) for i in range(3)]
    if holy: I.part('M52 78 L62 78 L62 98 L57 92 L52 98 Z', 'red' if mt not in ('crimson', 'red') else 'blue', R=4)
    if t == 12: I.glow('M12 6 L73 6 L73 80 L12 80 Z', 'ffeeb0', 8, .5)
    m = I.part('M14 6 L71 6 Q74 6 74 9 L74 77 Q74 80 71 80 L14 80 Q11 80 11 77 L11 9 Q11 6 14 6 Z', mt, R=9, grad=.5); I.part('M11 6 L21 6 L21 80 L11 80 Z', mt, clip=m, out=0, R=6, sh=-.2); I.line('M21.6 5 L21.6 81', mt + '0', 1.5, clip=m)
    if t > 2: I.line('M26.5 10.5 L69.5 10.5 L69.5 75.5 L26.5 75.5 Z', tr + '2', 1.6, clip=m)
    if t > 1: [(I.part(d, tr, R=4, clip=m, out=0), I.line(l, tr + '0', 1.2, clip=m)) for d, l in (('M58 6 L75 6 L75 22 Z', 'M58 6 L75 22'), ('M75 64 L75 81 L58 81 Z', 'M75 64 L58 81'))]; [I.part(f'M9 {y} L22 {y} L22 {y + 5} L9 {y + 5} Z', tr, R=3) for y in (16, 65)]
    x, y = 47.5, 43
    if holy: (I.part(ellp(x, y, 19), tr, w=3, R=2, out=.9) if t > 5 else 0); emblem(I, 'cross', x, y + 2, 23 if t < 6 else 24, em_m, .15); (I.gem(x, y - 2.5, 3.6, 3.6, em, rim=None) if em else 0)
    else:
        if t > 2: I.part(ellp(x, y, 16.5), tr, R=5); I.part(ellp(x, y, 12.5), 'void' if t != 12 else 'white', R=9, spec=0)
        if em == 'gem': I.gem(x, y, 7 if t > 2 else 8, 9 if t > 2 else 10, em_m, tr if t > 1 else 'leather', cut='d' if t != 2 else True)
        else: emblem(I, em, x, y, 12.5, em_m, .2)
        I.part('M70 36 L86 38 L86 50 L70 50 Z', tr if t > 1 else 'leather', R=4); I.fill(ellp(80, 44, 1.8), tr + '0' if t > 1 else 'leather0')
    return I.rim(th=150 if t != 12 else 215)
def o_tome(t): return book(t, *[('leather', 'leather', 'gem', 'sky'), ('purple', 'iron', 'gem', 'cyan'), ('blue', 'silver', 'flame', 'red'), ('purple', 'gold', 'gem', 'violet'), ('dark', 'violet', 'rune', 'violet'), ('navy', 'silver', 'star', 'cyan'), ('crimson', 'gold', 'gem', 'red'), ('grey', 'silver', 'moon', 'silver'), ('purple', 'gold', 'sun', 'amber'), ('amber', 'purple', 'gem', 'amber'), ('dark', 'gold', 'crown', 'gold'), ('white', 'gold', 'star4', 'amber')][t - 1], False)
def o_scripture(t): return book(t, *[('leather', 'leather', None, 'wood'), ('blue', 'iron', None, 'silver'), ('white', 'blue', None, 'blue'), ('crimson', 'gold', None, 'gold'), ('cream', 'gold', None, 'gold'), ('white', 'gold', 'red', 'gold'), ('red', 'gold', 'blue', 'gold'), ('navy', 'silver', 'cyan', 'silver'), ('crimson', 'gold', 'amber', 'white'), ('gold', 'crimson', 'blue', 'white'), ('dark', 'gold', 'amber', 'gold'), ('white', 'gold', 'cyan', 'gold')][t - 1], True)
STAT = {'str': ('red', 'flame'), 'dex': ('green', 'leaf'), 'int': ('blue', 'star4'), 'vit': ('pink', 'heart')}
def brace(t, st):
    gm, em = STAT[st]; mt, tr = [('leather', 'leather'), ('iron', 'leather'), ('steel', 'iron'), ('silver', 'steel'), ('gun', 'gold'), ('cream', 'gold'), ('silver', 'gold'), ('dark', 'gun'), ('crimson', 'gold'), ('gold', 'amber'), ('dark', 'gold'), ('white', 'gold')][t - 1]; I = Icon()
    if t == 12: wings(I, 'white', 0, 8)
    h = 3 if t < 4 else 0; O, N_ = ellp(48, 51, 38, 29), ellp(48, 44 + h / 2, 29 + h, 17 + h); I.part(N_, mt, R=6, sh=-.45); I.c *= 1 - I.mask(ellp(48, 51 + h, 28 + h, 15 + h))[..., None].astype(np.float32) / 255      # 안쪽 벽
    m = I.part(O + ' ' + N_, mt, R=9, even=True)
    if t > 1: I.line(ellp(48, 51, 36.4, 27.4) + ' ' + ellp(48, 44 + h / 2, 31 + h, 19 + h), tr + ('2' if t > 4 else '1'), 2.2, clip=m)
    if t == 1: I.line('M18 58 L24 66 M25 65 L32 72 M64 72 L71 65 M72 66 L78 58', 'leather0', 1.4)
    y = 71
    if t > 4: I.gem(22, 62, 3.4, 3.4, gm, tr, cut=2)
    if t > 8: I.part(f'M48 {y - 24} L60 {y - 10} L70 {y - 8} L62 {y + 4} L48 {y + 17} L34 {y + 4} L26 {y - 8} L36 {y - 10} Z', tr, R=6)
    r = 9 if t < 5 else 11; I.part(ellp(48, y, r + 3), tr if t > 1 else 'iron', R=5); I.part(ellp(48, y, r), 'void', spec=0, out=.6); emblem(I, em, 48, y, r * .95, gm, .15); return I.rim()
def c_str(t): return brace(t, 'str')
def c_dex(t): return brace(t, 'dex')
def c_int(t): return brace(t, 'int')
def c_vit(t): return brace(t, 'vit')
def band(st):      # 완장: 천을 두른 팔띠
    gm, em = STAT[st]; I = Icon(); I.part('M14 34 C14 18 82 18 82 34 L82 44 C82 28 14 28 14 44 Z', gm, sh=-.4, R=8); m = I.part('M12 34 C16 52 80 52 84 34 L84 68 C80 88 16 88 12 68 Z', gm, R=16, grad=.5); [I.line(f'M11 {y} C16 {y + 19} 80 {y + 19} 85 {y}', 'gold0', 5.4, clip=m) or I.line(f'M11 {y} C16 {y + 19} 80 {y + 19} 85 {y}', 'gold3', 3, clip=m) for y in (38.5, 65)]
    I.part('M66 80 L78 76 L84 94 L76 91 L70 96 Z', gm, R=5); I.part(ellp(48, 65, 16), 'gold', R=6); I.part(ellp(48, 65, 12), 'white', R=9); emblem(I, em, 48, 65, 10.5, gm, .1); return I.rim()
def feather():
    I = Icon().turn(38); m = I.part('M48 -8 C62 2 68 22 66 44 C65 58 60 70 51 80 L45 80 C35 70 30 56 31 42 C32 20 38 4 48 -8 Z', 'fur', R=12, grad=.3); I.part('M28 -12 L70 -12 L70 14 L48 22 L28 12 Z', 'dleather', clip=m, out=0, R=8)
    I.part('M28 46 L48 58 L70 44 L70 58 L48 70 L28 60 Z', 'page', clip=m, out=0, R=6); I.line('M66 30 L50 40 M31 34 L46 44 M64 54 L50 62 M32 56 L46 66 M60 12 L50 20 M36 14 L46 22', 'fur0', 1.2, clip=m); I.part('M46.4 -2 L49.6 -2 L50.6 104 L47 104 Z', 'page', R=2, out=1); I.part('M42 78 L55 78 L54 88 L43 88 Z', 'gold', R=4); I.gem(48.5, 83, 3, 3, 'red', rim=None); return I.rim()
def clock():
    I = Icon(); I.part('M14 48 C14 10 82 10 82 48 C82 86 14 86 14 48', 'leather', w=11, R=5); I.part(star(48, 54, 37, .84, 12), 'gold', R=6); I.part(ellp(48, 54, 27), 'gold', R=5, sh=-.1); m = I.part(ellp(48, 54, 22.5), 'page', R=16)
    [I.line(f'M{48 + 18 * np.cos(a):.1f} {54 + 18 * np.sin(a):.1f} L{48 + 21 * np.cos(a):.1f} {54 + 21 * np.sin(a):.1f}', 'fur0', 2) for a in np.linspace(0, 2 * np.pi, 12, endpoint=False)]; I.line('M48 54 L48 39 M48 54 L59 60', 'navy0', 3.2); I.part(ellp(48, 54, 3.2), 'blue', R=3); return I.rim()
def dawn():
    I = Icon(); I.turn(0, k=.94, y=60); wings(I, 'white', 0, 6); I.turn(0); I.part('M34 4 L62 4 L58 22 L38 22 Z', 'blue', R=6); I.part(star(48, 56, 40, .74, 16), 'gold', R=6); I.part(ellp(48, 56, 28), 'gold', R=5); m = I.part(ellp(48, 56, 23.5), 'navy', R=16)
    I.part(star(48, 66, 26, .5, 14), 'amber', clip=m, out=0, R=6, sh=.15); I.part(ellp(48, 66, 12), 'amber', clip=m, out=0, R=10, sh=.35); I.part('M20 66 C34 60 62 60 76 66 L76 84 L20 84 Z', 'blue', clip=m, out=0, R=8); I.gem(48, 21, 5, 5, 'red'); return I.rim()
def potion(liq, big):      # big: 0 작은 병, 1 큰 병, 2 특제
    I = Icon().turn(8, k=.92 + .06 * (big > 0)); body = ellp(48, 60, 28, 27) if not big else 'M38 34 C36 40 16 48 16 66 C16 82 28 92 48 92 C68 92 80 82 80 66 C80 48 60 40 58 34 Z' if big == 1 else 'M39 32 C38 40 14 40 12 58 C11 74 34 84 48 95 C62 84 85 74 84 58 C82 40 58 40 57 32 Z'
    I.part('M38 6 L58 6 L56.5 20 L39.5 20 Z', 'wood' if not big else 'gold', R=5); I.part('M40 18 L56 18 L56 40 L40 40 Z', 'sky', R=4, sh=.35); m = I.part(body, 'sky', R=12, sh=.35); q = I.part(body, 'void', clip=cv2.erode(m, np.ones((9, 9), np.uint8)), out=0, spec=0); I.part(body, liq, clip=np.minimum(q, I.mask('M0 54 C20 48 40 60 60 54 C74 50 84 52 96 54 L96 100 L0 100 Z')), out=0, R=18, sh=.12); I.fill('M0 0 L96 0 L96 54 C84 52 74 50 60 54 C40 60 20 48 0 54 Z', 'd2edfa', clip=q, a=.9)
    I.line('M6 54 C20 48 40 60 60 54 C74 50 84 52 90 54', liq + '4', 1.8, clip=q); [I.fill(ellp(x, y, r), liq + '4', clip=q, a=.85) for x, y, r in ((40, 70, 2.6), (56, 78, 3.2), (60, 64, 1.8), (46, 84, 1.8))]; I.line('M27 58 C28 50 32 46 38 43', 'ffffff', 4, clip=m, a=.95)
    I.part('M36.5 19 L59.5 19 L59.5 26 L36.5 26 Z', 'leather' if not big else 'gold', R=3)
    if big == 2: I.gem(48, 48, 4.6, 5.4, 'pink'); emblem(I, 'star4', 76, 22, 9, 'amber', .3); emblem(I, 'star4', 18, 34, 6, 'amber', .3)
    return I.rim()
def fruit():
    I = Icon(); I.line('M48 32 C48 22 52 14 60 10', 'wood0', 8); I.line('M48 32 C48 22 52 14 60 10', 'wood2', 4.6); I.part('M50 24 C56 10 74 6 88 12 C82 26 66 32 50 24 Z', 'green', R=7); I.line('M54 23 C64 20 74 16 84 13', 'green1', 1.3)
    I.part('M48 32 C58 22 86 26 86 54 C86 78 66 94 48 90 C30 94 10 78 10 54 C10 26 38 22 48 32 Z', 'amber', R=22, grad=.45, sh=.1); I.part(star(48, 60, 21, .8, 9), 'gold', R=5); I.part(ellp(48, 60, 12.5), 'page', R=8); I.line('M48 60 L48 51.5 M48 60 L54 63', 'navy0', 2.8); I.fill(ellp(25, 45, 4.5, 6.5, 25), 'fff8c8', a=.95); return I.rim()
def scroll():
    I = Icon().turn(-10, k=.86); I.part('M20 18 L78 18 L76 78 L22 78 Z', 'page', R=14, sh=-.05); [I.line(f'M31 {y} L{w} {y}', 'fur2', 2.4) for y, w in ((36, 66), (45, 62), (54, 66), (63, 50))]
    for y in (13, 82): I.part(f'M12 {y - 7} L86 {y - 7} L86 {y + 7} L12 {y + 7} Z', 'page', R=6); [I.part(ellp(x, y, 5, 8.6), 'gold', R=4) for x in (11, 87)]
    I.part('M58 66 L68 66 L72 92 L65 88 L60 93 Z', 'crimson', R=4); I.part(star(63, 64, 11.5, .86, 10), 'red', R=6); emblem(I, 'star', 63, 64, 5.5, 'gold', .2); return I.rim()
def egg(mt, sp, k):
    I = Icon().turn(7, k=.98); d = 'M48 6 C68 6 82 38 80 60 C78 80 64 91 48 91 C32 91 18 80 16 60 C14 38 28 6 48 6 Z'; m = I.part(d, mt, R=26, grad=.45, sh=.08)
    if k == 'ember': I.part('M10 66 L24 54 L31 66 L41 50 L49 65 L58 49 L66 64 L74 52 L90 66 L90 100 L10 100 Z', sp, clip=m, out=0, R=14); I.line('M10 66 L24 54 L31 66 L41 50 L49 65 L58 49 L66 64 L74 52 L90 66', 'amber3', 2.4, clip=m); [I.part(ellp(x, y, r), sp, R=4, out=0) for x, y, r in ((40, 28, 5), (59, 36, 4), (30, 42, 3.4))]
    elif k == 'dew': [I.part(f'M{x} {y - r * 1.7} C{x + r * .5} {y - r * .6} {x + r} {y - r * .2} {x + r} {y + r * .3} C{x + r} {y + r * 1.2} {x - r} {y + r * 1.2} {x - r} {y + r * .3} C{x - r} {y - r * .2} {x - r * .5} {y - r * .6} {x} {y - r * 1.7} Z', sp, R=5, out=.7) for x, y, r in ((38, 40, 7), (60, 34, 5), (56, 62, 9), (32, 68, 6), (70, 76, 4.6))]
    else: [I.part(q, sp, clip=m, out=0, R=6) for q in ('M24 40 L38 30 L48 42 L40 56 L26 54 Z', 'M56 58 L72 50 L84 60 L74 76 L58 74 Z', 'M34 72 L48 68 L52 82 L40 94 L28 84 Z', 'M54 14 L66 20 L64 32 L52 28 Z')]; I.line('M24 40 L38 30 L48 42 L40 56 L26 54 Z M56 58 L72 50 L84 60 L74 76 L58 74 Z M34 72 L48 68 L52 82 L40 94 L28 84 Z', mt + '0', 1.3, clip=m)
    I.fill(ellp(34, 26, 4, 8, 24), 'ffffff', a=.9); return I.rim()
USE = [lambda: potion('red', 0), lambda: potion('red', 1), lambda: potion('pink', 2), lambda: potion('blue', 0), lambda: potion('blue', 1), fruit, scroll, lambda: egg('orange', 'red', 'ember'), lambda: egg('sky', 'blue', 'dew'), lambda: egg('iron', 'grey', 'pebble')]      # art/gear/use.webp 의 차례. src/06_ui.js 의 USE_ICON 과 같은 차례
ONE = [lambda: band('str'), lambda: band('dex'), lambda: band('int'), lambda: band('vit'), feather, clock, dawn]      # art/gear/one.webp 의 차례. src/01c_gear.js 의 ACC 와 같은 차례
KINDS = [f'{a}_{b}' for a, bs in (('w', 'sword spear lance bow staff mace'), ('o', 'shield buckler kite quiver tome scripture'), ('h', 'heavy light robe'), ('a', 'heavy light robe'), ('g', 'heavy light robe'), ('b', 'heavy light robe'), ('c', 'str dex int vit')) for b in bs.split()]
def row(ims):
    z = np.hstack(ims); a = z[..., 3:]; return np.dstack([np.where(a > 0, z[..., :3] * 255 / np.maximum(a, 1), 0), a]).clip(0, 255).round().astype(np.uint8)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); total = 0
    for k in KINDS + ['one', 'use']:
        ims = [f() for f in (ONE if k == 'one' else USE)] if k in ('one', 'use') else [globals()[k](t) for t in range(1, 13)]; f = os.path.join(OUT, k + '.webp'); cv2.imwrite(f, row([i.done() for i in ims]), [cv2.IMWRITE_WEBP_QUALITY, 90]); total += os.path.getsize(f)
    print(len(KINDS) * 12 + len(ONE) + len(USE), '장', total // 1024, 'KB')
