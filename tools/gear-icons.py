#!/usr/bin/env python3
"""장비 그림 만들기: python3 tools/gear-icons.py   (opencv-python, numpy, cairocffi)
art/gear/<종류>.webp 한 장에 1~12등급이 왼쪽부터 놓인다(한 칸 128×128). one 은 하나뿐인 장신구, use 는 물약과 알이다.
무기, 방패, 갑옷, 신발은 그 단의 캐릭터 그림에서 잘라 쓰고, 캐릭터에게 없는 것은 같은 화풍으로 그린다.
캐릭터 그림(art/inf1.webp …)을 새로 그렸으면 다시 돌린다. 1~11단은 한 직업의 자세가 같아 자르는 자리도 하나이고 12단만 따로 적는다. 자세가 달라졌으면 아래 좌표도 고친다."""
import json, os, re, sys
import cv2, numpy as np, cairocffi as cairo
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art'); OUT = os.path.join(ROOT, 'gear')
N, Q = 128, 2; B = 96 * Q      # 한 칸 크기. 그릴 때의 좌표는 0..96 이고 Q 배로 그린다
M = json.load(open(os.path.join(ROOT, 'meta.json'))); _pics = {}
MOVE = dict(inf11=1.64, pike11=2.89, arc10=1.35, arc11=1.75, mage11=1.47, priest2=-.16, priest3=1.46, priest4=1.09, priest5=.96, priest6=1.54, priest7=1.13, priest8=.89, priest9=.77, priest10=.95, priest11=1.09)      # 1단보다 이만큼 오른쪽에 놓인 그림

# ---------- 캐릭터 그림에서 자르기 ----------
def pic(k, n):
    if k not in _pics: _pics[k] = cv2.imread(os.path.join(ROOT, k + '.webp'), -1)
    x, y, w, h, ax, ay, px = M[k]['f'][n]; return _pics[k][y:y + h, x:x + w], (ax + MOVE.get(k, 0) * px, ay, px)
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
    def __init__(s): s.c = np.zeros((B, B, 4), np.float32); s.m = cairo.Matrix(Q, 0, 0, Q, 0, 0)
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
        q = cv2.warpAffine(im, np.float32(m), (B, B), flags=cv2.INTER_AREA if abs(m[0][0]) < .6 else cv2.INTER_LINEAR); s.c = s.c * (1 - q[..., 3:] / 255) + q
    def rim(s, w=1.0, col='140c12', th=150):      # 다 그린 뒤 바깥에 두르는 테
        a = np.clip((s.c[..., 3] - th) / (255 - th), 0, 1); k = int(round(w * Q)); o = cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1))); o = cv2.GaussianBlur(o, (0, 0), .6)[..., None] * (1 - s.c[..., 3:] / 255)
        s.c[..., :3] += hexc(col) * o; s.c[..., 3:] += 255 * o; return s
    def done(s): return cv2.resize(s.c, (N, N), interpolation=cv2.INTER_AREA)

# ---------- 자르는 자리 (게임 단위. 왼쪽 -, 위 +) ----------
def cut(k, n, S, P, r=.4, bend=.25, closed=True, pad=1.2, out=0):
    """꼭짓점 P 로 두른 자리를 가까운 검은 외곽선에 맞춰 자른다. 돌려주는 것: 그림, 마스크, 그림 왼쪽 위의 게임 단위 자리"""
    x0, x1 = min(x for x, _ in P) - pad, max(x for x, _ in P) + pad; y0, y1 = min(y for _, y in P) - pad, max(y for _, y in P) + pad
    im = view(k, n, S, x0, x1, y0, y1); L = [((x - x0) * S, (y1 - y) * S) for x, y in P]; return im, poly(im.shape, snap(im, L, r=r * S, bend=bend, out=out, closed=closed)), (x0, y1)
def half(k, P, c, sx=1.2, H=176, S=24, left=False, r=.35, back=False):
    """몸통의 반쪽(P 의 첫 점과 끝 점은 가운데 줄 x=c 위)을 잘라 뒤집어 붙인다. left: 그림의 왼쪽 반. 살색(목, 손)은 뺀다"""
    d = .5 if left else -.5; im, m, (x0, y1) = cut(k, 'idle', S, [(c + d, P[0][1])] + P + [(c + d, P[-1][1])], r, closed=False); cx = int(round((c - x0) * S))
    if left: im, m, cx = im[:, ::-1], m[:, ::-1].copy(), im.shape[1] - 1 - cx
    hsv = cv2.cvtColor(np.uint8(np.clip(im[..., :3] / np.maximum(im[..., 3:], 1) * 255, 0, 255)), cv2.COLOR_BGR2HSV); sk = cv2.morphologyEx(cv2.inRange(hsv, (5, 28, 215), (18, 115, 255)), cv2.MORPH_OPEN, np.ones((4, 4), np.uint8)); m[cv2.dilate(sk, np.ones((7, 7), np.uint8)) > 0] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))); m[:, :cx] = 0      # 삐져나온 외곽선 조각
    if back:      # 앞이 트인 옷: 트임 사이로 안쪽 천이 보인다
        dim = im[m > 200][:, :3].mean(0) * .32; first = np.where((m > 128).any(1), (m > 128).argmax(1), 0); low = np.nonzero(m[:, cx + 2] > 128)[0].max()
        for y in range(low, len(m)): f0 = first[y]; e = f0 - cx > 1; im[y, cx:f0 + 3] = [*dim, 255] if e else im[y, cx:f0 + 3]; m[y, cx:f0 + 3] = 255 if e else m[y, cx:f0 + 3]
    q = keep(im, m); ys, xs = np.nonzero(m > 60); y0, y9 = ys.min(), ys.max(); f = H / (y9 - y0); fx = f * min(sx, 178 / (2 * (xs.max() - cx) * f)); oy = B / 2 - f * (y0 + y9) / 2; I = Icon()
    for d in (1, -1): I.put(q, [[fx * d, 0, B / 2 - fx * d * cx], [0, f, oy]])
    return I.rim()
_HV = lambda a, b, d: [(1.05, 15.9), (2, 16.35), a, b, d, (3.7, 13.6), (3, 13.4), (2.7, 11.6), (3, 10), (3.5, 8.2), (2.3, 7.8), (1.05, 7.9)]
HV = _HV((2.9, 16.35), (3.6, 15.5), (4, 14.4))
HEAVY = {1: [(1.05, 15.9), (2, 16.4), (2.9, 15.3), (3.5, 14.2), (3.3, 13.8), (2.9, 13.4), (2.6, 11.6), (3, 9.6), (3.4, 8.3), (1.05, 7.8)], 7: _HV((3.2, 16.2), (4.4, 15.4), (4.3, 14.3)), 10: _HV((3.2, 16.4), (4.2, 15.4), (4.4, 14.3)), 11: _HV((3.2, 16.4), (3.9, 15.5), (4.4, 14.6)),
    12: [(5.35, 15.2), (4.3, 15.6), (3.4, 16.5), (1.5, 16.8), (.2, 16), (-.7, 15.2), (-1, 14.5), (-.8, 13.9), (.8, 13.2), (1.7, 13.9), (1.8, 12.8), (2.4, 12.2), (2.3, 10.8), (1.7, 10.5), (.6, 8.1), (2.5, 7.6), (3.5, 7.7), (4, 8.8), (4.1, 7), (5.35, 5.9)]}
def a_heavy(t): return half(f'inf{t}', HEAVY.get(t, HV), 1.05 if t < 12 else 5.35, 1.3 if t < 12 else 1.05, left=t == 12)
LT = [(1, 15.4), (2.2, 16.3), (3.3, 15.2), (3.7, 14), (2.9, 13.3), (2.55, 11.6), (2.8, 10), (3.2, 8.1), (1, 7.7)]
LIGHT = {12: [(3.6, 15.1), (2.4, 15.4), (1.7, 16.4), (.8, 17), (-.6, 17), (-1.7, 16.1), (-2, 15), (-2, 13.9), (-.6, 13.4), (.2, 13.8), (.4, 12.6), (1.2, 12.2), (.4, 11.8), (.3, 10.8), (-1, 7.3), (1.3, 7.8), (1.9, 9.6), (1.9, 7.7), (3.6, 6.7)]}
def a_light(t): return half(f'arc{t}', LIGHT.get(t, LT), 1 if t < 12 else 3.6, 1.4 if t < 12 else 1.1, left=t == 12)
RB = [(1, 16.2), (2.1, 16.6), (3.2, 15.8), (5.9, 13.8), (5.95, 10.3), (3.5, 11.2), (3.4, 9), (4.4, 4.2), (2.4, 3), (1.5, 8.6), (1, 9)]
ROBE = {1: RB[:6] + [(2.7, 11.4), (3, 9.6), (3.35, 8), (1, 7.7)], 2: RB[:7] + [(3.85, 5.7), (1.9, 5.3), (1.2, 7.6), (1, 7.8)], 3: RB[:7] + [(4.9, 3.6), (3.2, 2.3), (1.6, 8.6), (1, 9)],
    12: [(3.9, 14.6), (4.9, 16.7), (5.3, 15.9), (5.9, 16.4), (6.8, 16.1), (7.3, 14.9), (7.7, 14), (7.5, 13.3), (8.7, 13.2), (8.8, 11.6), (6.2, 11.9), (5.4, 11.6), (5.4, 10.2), (8.1, 5.3), (7.9, 4.5), (6.2, 3.3), (5, 9.9), (3.9, 9.7)]}
def a_robe(t): return half(f'mage{t}', ROBE.get(t, RB), 1 if t < 12 else 3.9, 1.35, back=t > 1)
RND = [(-3.45 + 2.75 * np.cos(u), 11.75 + 3.4 * np.sin(u)) for u in np.linspace(0, 2 * np.pi, 40, endpoint=False)]
KITE = [(-5.75, 12.8), (-5.7, 14.6), (-4.4, 14.9), (-3, 15.45), (-1.8, 14.4), (-.35, 13.7), (-.6, 11.4), (-1.5, 9.5), (-4.1, 7.45), (-5.2, 9.3), (-5.8, 11.2)]
SHIELD = {1: RND, 2: RND, 6: [(-5.7, 12.6), (-5.65, 13.9), (-4.4, 14.4), (-3, 15.35), (-1.8, 14.1), (-.35, 13.4), (-.45, 12.2), (-.8, 10.9), (-1.7, 9.2), (-4.1, 7.45), (-5.2, 9.3), (-5.7, 11.2)], 7: [(-5.75, 13), (-5.6, 14.5), (-1.15, 13.5), (-1.45, 10), (-1.75, 7.8), (-2.2, 7.4), (-4.2, 6.1), (-6.05, 7.7), (-5.9, 11)],
    11: [(-5.7, 12.4), (-5.65, 13.75), (-4.4, 14.3), (-3.1, 15.15), (-1.9, 14.1), (-.45, 13.4), (-.6, 11.5), (-1.5, 9.5), (-4.1, 7.35), (-5.2, 9.2), (-5.75, 11)]}
def o_shield(t, S=24):
    if t == 12:      # 12단은 대검을 두 손으로 들어 그림에 방패가 없다. 갑옷의 색과 별을 따라 새로 그린다
        I = Icon(); wings(I, 'gold', 0, 4); I.part('M48 4 C61 11 72 13 83 12 C86 46 76 72 48 92 C20 72 10 46 13 12 C24 13 35 11 48 4 Z', 'gold', R=5); m = I.part('M48 12 C59 18 68 20 76 19 C78 46 69 67 48 83 C27 67 18 46 20 19 C28 20 37 18 48 12 Z', 'white', R=15, grad=.45); I.fill('M48 12 C37 18 28 20 20 19 C18 46 27 67 48 83 Z', '3a4468', clip=m, a=.13)
        I.part(star(48, 48, 22), 'gold', R=8, sh=.1); [I.line(f'M48 48 L{48 + 22 * np.cos(np.radians(72 * i - 90)):.1f} {48 + 22 * np.sin(np.radians(72 * i - 90)):.1f}', 'gold1', 1) for i in range(5)]; I.gem(48, 48, 5, 5, 'crimson', rim=None); I.gem(48, 17, 4, 4.6, 'crimson'); return I.rim()
    im, m, _ = cut(f'inf{t}', 'idle', S, SHIELD.get(t, KITE), .3, 1.2, out=.12); q = keep(im, m); a = np.radians({1: 0, 2: 0, 7: -8}.get(t, 8)); r = np.float32([[np.cos(a) * 1.12, -np.sin(a) * 1.12], [np.sin(a), np.cos(a)]])
    ys, xs = np.nonzero(m > 60); p = r @ np.float32([xs, ys]); f = min(170 / np.ptp(p[0]), 180 / np.ptp(p[1])); r = r * f; ce = np.float32([(p[0].min() + p[0].max()) / 2, (p[1].min() + p[1].max()) / 2]) * f
    I = Icon(); I.put(q, np.hstack([r, (np.float32([B / 2, B / 2]) - ce)[:, None]])); return I.rim()

def helm(S=20):
    """12단 보병이 쓰고 있는 투구: 얼굴이 있던 자리는 비워 어둡게 둔다"""
    P = [(-4.4, 27.6), (-3.3, 24.6), (-2.6, 22.8), (-1.2, 22.1), (-1.6, 20), (1.2, 16.9), (2.6, 16.3), (2.4, 20.6), (1.2, 22.8), (4.3, 23.2), (6.9, 21.9), (9.6, 23), (9, 19.5), (9.3, 17.6), (10, 16.6), (10.6, 18.5), (10.5, 22), (12, 23.4), (12.9, 27.8), (11, 26.4), (10.4, 27), (9.4, 28.6), (9.9, 30.5), (8.2, 33.2), (6.9, 32), (7, 30), (5.7, 30.6), (5.6, 33.6), (3.2, 36), (-1, 35.4), (-4.3, 32.5), (-7, 30.3), (-11.7, 28.6), (-11.9, 24.4), (-10.9, 22.2), (-8, 24.2), (-6.4, 23.2), (-3.6, 25)]
    F = [(1.4, 23.2), (4.3, 23.8), (6.9, 22.6), (10, 23.4), (10.4, 20), (9.8, 17.4), (8.6, 17.2), (6, 16.9), (3.6, 17), (2.2, 17.2), (2, 20.6)]; im, m, (x0, y1) = cut('inf12', 'idle', S, P, .3); a = poly(im.shape, [((x - x0) * S, (y1 - y) * S) for x, y in F]); k = (a / 255.)[..., None]
    q = keep(im, m); d = np.zeros_like(im); d[..., :3] = hexc(MAT['void'][1]); d[..., 3] = 255; q = d * k * (1 - q[..., 3:] / 255) + q; ys, xs = np.nonzero(np.maximum(a, m) > 60); f = 180 / max(np.ptp(xs), np.ptp(ys)); I = Icon(); I.put(q, [[f, 0, B / 2 - f * (xs.min() + xs.max()) / 2], [0, f, B / 2 - f * (ys.min() + ys.max()) / 2]]); return I.rim()

# ---------- 무기: 세워 놓고 머리만 자른 뒤 자루를 그려 이어 비스듬히 놓는다 ----------
def head(k, about, axis, top, boxes, f, sym=0, v0=-12, turn=45, n='idle', S=24):
    """about: 자루 위의 한 점, axis: 자루의 각도. boxes: 남길 네모 [왼쪽, 오른쪽, 아래, 위](세운 좌표). sym: 1 오른쪽, -1 왼쪽 반을 뒤집어 붙인다. 돌려주는 것: 그림과 잘린 자리의 높이"""
    lo = min(b[2] for b in boxes); w = max(max(-a, b) for a, b, _, _ in boxes) + .6; im = view(k, n, S, about[0] - w, about[0] + w, about[1] + lo, about[1] + top, 90 - axis, about); H, W = im.shape[:2]; m = np.zeros((H, W), np.uint8); X = lambda x: int(round((x + w) * S)); Y = lambda y: int(round((top - y) * S)); c = W // 2
    for a, b, y0, y1 in boxes: m[max(0, Y(y1)):Y(y0), X(a):X(b)] = 255
    im = keep(im, m)
    if sym: r = im[:, c:] if sym > 0 else im[:, :c][:, ::-1]; im = np.hstack([r[:, ::-1], r]); c = r.shape[1]
    _, lb, st, _ = cv2.connectedComponentsWithStats(cv2.dilate((im[..., 3] > 90).astype(np.uint8), np.ones((7, 7), np.uint8))); im = im * (lb == 1 + st[1:, 4].argmax())[..., None]      # 떨어져 있는 조각(머리카락, 말의 귀)은 버린다
    ys = np.nonzero(im[..., 3].max(1) > 120)[0]; im = im[ys.min():]; g = f * Q / S; I = Icon().turn(turn); a = np.radians(turn); R2 = np.float32([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]); p = np.float32([B / 2, B / 2]) + R2 @ np.float32([0, (v0 - 48) * Q]) - R2 @ np.float32([c, 0]) * g
    I.put(im, np.hstack([R2 * g, p[:, None]])); return I, v0 + im.shape[0] * f / S
def under(I, draw):      # 머리 밑에 자루를 그려 넣는다
    b = Icon().turn(45); draw(b); b.c = b.c * (1 - I.c[..., 3:] / 255) + I.c; return b.rim()
cap = lambda I, v, mat, w=4.2: I.part(f'M{48 - w} {v - 3} L{48 + w} {v - 3} L{48 + w * .8} {v + 3} Q48 {v + 8} {48 - w * .8} {v + 3} Z', mat, R=4)
rod = lambda I, a, b, mat, w=3.4: I.part(f'M{48 - w} {a} L{48 + w} {a} L{48 + w} {b} L{48 - w} {b} Z', mat, R=5)
ring = lambda I, v, mat, w=4.8, h=4: I.part(f'M{48 - w} {v} L{48 + w} {v} L{48 + w} {v + h} L{48 - w} {v + h} Z', mat, R=3)
def wrap(I, a, b, mat, w=4.4): m = rod(I, a, b, mat, w); [I.line(f'M{47 - w} {y + 1.6} L{49 + w} {y - 1.2}', mat + '0', 1.1, clip=m) for y in np.arange(a + 3, b, 4.4)]
def tone(I, k, tint, w):      # 캐릭터 그림이 같은 단끼리는 쇠의 빛깔로 나눈다: 밝기 k, 색 tint 를 w 만큼
    a = I.c[..., 3:] / 255; I.c[..., :3] = np.clip(I.c[..., :3] * k * (1 - w) + hexc(tint) * (I.c[..., :3].mean(2, keepdims=True) / 150) * w, 0, 255 * a)
def w_sword(t):
    if t < 12: I, v = head(f'inf{t}', (5.6, 9.25), -36.5, 10.6, [(-1.6, 1.6, -.45, .6), (-2.1 if t == 9 else -1.05, 1.6 if t == 9 else 1.05, .6, 10.6)], 8.3)
    else: I, v = head('inf12', (14.3, 15.4), 53.2, 19, [(-4.1, 4.1, -1.1, 2.6), (-2.7, 2.7, 2.6, 19)], 4.5, v0=-14)
    if t == 1: tone(I, .84, '9a7650', .35)
    if t == 3: tone(I, 1.12, 'b8cbe6', .25)
    gm, wr = [('iron', 'leather'), ('iron', 'dleather'), ('steel', 'leather'), ('silver', 'navy'), ('gold', 'wine'), ('gold', 'wine'), ('silver', 'blue'), ('gun', 'dark'), ('gold', 'crimson'), ('gold', 'navy'), ('gold', 'dark'), ('gold', 'dark')][t - 1]
    def d(b): wrap(b, v - 4, v + 17, wr, 3.6); b.part(ellp(48, v + 19.5, 5), gm, R=5); t in (5, 6, 7, 9, 10, 12) and b.gem(48, v + 19.5, 2.3, 2.3, {5: 'crimson', 6: 'crimson', 7: 'blue', 9: 'amber', 10: 'blue', 12: 'crimson'}[t], rim=None)
    return under(I, d)
def w_spear(t):
    if t == 12: I, v = head('pike12', (5.5, 15.3), 146.1, 31, [(-5, 0, 12.4, 31)], 4.7, -1, v0=-13)
    else:      # 오른쪽 아래는 머리카락에 가린다. 좌우가 같은 도끼와 갈래창은 왼쪽 반을 뒤집어 붙이고, 나머지는 머리카락이 닿지 않는 데까지만 자른다
        lo = {1: 2, 2: 1.9, 3: 1, 4: 1.1, 5: .2, 7: .5, 9: 1.5}.get(t, 1.6); two = t in (3, 4, 5, 7, 11); I, v = head(f'pike{t}', (-5.5, 22), 147, 12, [(-.75, .75, lo, 2.4), (-5, 0 if two else 1.9, max(lo, 0) if t in (5, 7) else 2.2, 12)] + ([] if two else [(0, 5, 3.9, 12)]), {3: 6.6, 4: 6.6, 5: 6, 7: 6.6}.get(t, 7.6), -1 if two else 0, v0={3: -3, 4: -4, 5: -3, 7: -7, 9: -10}.get(t, -12))
    if t == 1: tone(I, .84, '9a7650', .35)
    st, g = [('dleather', 'iron'), ('dleather', 'iron'), ('leather', 'steel'), ('dleather', 'silver'), ('dleather', 'gold'), ('teal', 'silver'), ('dleather', 'gold'), ('dark', 'gun'), ('dleather', 'gold'), ('gold', 'wine'), ('gold', 'dark'), ('navy', 'gold')][t - 1]
    def d(b): rod(b, v - 5, 103, st); ring(b, 84, g); cap(b, 101, g); t == 2 and b.part('M44 80 L52 80 C55 88 53 96 48 102 C43 96 41 88 44 80 Z', 'crimson', R=5)
    return under(I, d)
def w_lance(t):
    if t == 12: I, v = head('cav12', (6.5, 20), 33.5, 26.5, [(-.95, .95, 1.4, 8), (-4.6, 4.6, 8, 26.5)], 4.3, v0=-14)
    else: I, v = head(f'cav{t}', (7, 20.4), 33.5, 13, [(-.75, .75, .3, 4), (-3 if t in (7, 9) else -1.2, 4.2, 4, 13)], 7.4 if t != 2 else 7, v0=-12 if t != 2 else -8)
    if t == 1: tone(I, .84, '9a7650', .35)
    if t == 4: tone(I, 1.12, 'c8d4ea', .2)
    g, r = [('iron', 'leather'), ('iron', 'orange'), ('steel', 'iron'), ('silver', 'wine'), ('gold', 'blue'), ('crimson', 'gold'), ('silver', 'gold'), ('gun', 'gold'), ('crimson', 'gold'), ('gold', 'amber'), ('dark', 'gold'), ('gold', 'blue')][t - 1]
    def d(b): rod(b, v - 5, 100, {5: 'blue', 8: 'dark', 10: 'gold', 11: 'gold', 12: 'navy'}.get(t, 'dleather' if t != 3 else 'steel'), 3.2); b.part('M44 72 L52 72 C53 79 57 85 62 88 Q48 94 34 88 C39 85 43 79 44 72 Z', g, R=9); b.line('M35.5 87 Q48 92 60.5 87', r + '3', 1.6); ring(b, 70, r); cap(b, 101, g)
    J = under(I, d); return J
MIR = {1: .1, 2: .05, 3: .3, 4: .1, 5: .1, 6: .55, 7: .35, 8: .15, 9: .35, 10: .15, 11: .15}      # 머리의 가운데. 왼쪽 반은 머리카락에 가려 있어 오른쪽 반을 뒤집어 붙인다
def w_staff(t):
    if t == 12: I, v = head('mage12', (10.5, 17), 79.5, 21.5, [(-6.4, 6.6, 9.9, 21.5)], 4.6, v0=-11)
    else: c = MIR[t]; a = np.radians(86.5 - 90); I, v = head(f'mage{t}', (7.65 + c * np.cos(a), 16 + c * np.sin(a)), 86.5, 10.4, [(0, 2.9, 3 if t != 7 else 2.6, 10.4)], 7.4, 1, v0=-11 if t != 3 else -13)
    st, g = [('leather', 'leather'), ('leather', 'iron'), ('steel', 'blue'), ('wood', 'gold'), ('dleather', 'purple'), ('steel', 'navy'), ('leather', 'gold'), ('steel', 'gun'), ('leather', 'gold'), ('gold', 'purple'), ('dleather', 'gold'), ('navy', 'gold')][t - 1]
    def d(b): rod(b, v - 6, 103, st); t > 2 and ring(b, v + 6, g); t > 2 and ring(b, 82, g); cap(b, 101, g); t == 12 and b.part(f'M40 {v - 5} L56 {v - 5} L52 {v + 5} L44 {v + 5} Z', 'gold', R=4)
    return under(I, d)
def w_mace(t):
    if t == 12: I, v = head('priest12', (9.6, 14), 81, 24.6, [(-1, 1, 7, 11.8), (-4, 6.4, 11.8, 14.2), (-6.6, 6.6, 14.2, 24.6)], 4.7, v0=-13)
    else: s = {5: .06, 6: .12, 7: .02}.get(t); I, v = head(f'priest{t}', (5.7 + (s or 0), 14.4), 83.5, 6.8, [(-.8, .8, -.4, .6), (-.8 if s is None else 0, .8, .6, 2.2), (-.45 if t in (2, 3, 4, 9) else -1.5 if t == 8 else -1.72 if s is None else 0, .55 if t == 9 else 3.9, 1.4, {2: 4.85, 3: 5, 4: 5.15, 8: 4.95, 9: 5.75}.get(t, 5.4)), (-1.72 if t == 9 else -1.5, 0, 1.4, 3.2 if t in (2, 3, 4, 9) else 1.4), (-1.5, 0, 1.4, {2: 4.3, 3: 4.85, 4: 4.85, 9: 4.85}.get(t, 1.4)), (0, 3.6, 1.4, 4.25)], {1: 9.6, 2: 8.6, 6: 9}.get(t, 10), 1 if s is not None else 0, v0={2: -1, 5: -4, 6: -1, 4: -9}.get(t, -11))
    g, w, st = [('gold', 'leather', 'wood'), ('steel', 'dleather', 'dleather'), ('silver', 'blue', 'silver'), ('gold', 'crimson', 'wood'), ('gold', 'leather', 'gold'), ('gold', 'wine', 'gold'), ('gold', 'crimson', 'wood'), ('silver', 'navy', 'silver'), ('gold', 'crimson', 'gold'), ('gold', 'wine', 'gold'), ('gold', 'dark', 'gold'), ('gold', 'sky', 'gun')][t - 1]
    def d(b): rod(b, v - 5, 80, st); ring(b, 70, g); wrap(b, 74, 98, w); cap(b, 100, g, 5.2)
    return under(I, d)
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
def paint(k, polys, mat=None, pad=(3.2, 3.9), S=24):      # 신발 한 켤레: 두 짝을 잘라 놓는다. mat: (목, 발) 색을 바꾼다. pad: 짝마다 목과 발이 나뉘는 높이
    A = sum(polys, []); x0, x1, y0, y1 = min(x for x, _ in A) - 1, max(x for x, _ in A) + 1, min(y for _, y in A) - 1, max(y for _, y in A) + 1; im = view(k, 'idle', S, x0, x1, y0, y1); ms = [poly(im.shape, snap(im, [((x - x0) * S, (y1 - y) * S) for x, y in P], r=.35 * S)) for P in polys]
    if mat:
        L = im[..., :3].max(2) / np.maximum(im[..., 3], 1); hi, lo = np.percentile(L[(ms[0] | ms[1]) > 200], [97, 6]); q = np.clip((L - lo) / (hi - lo), 0, 1); o = np.zeros_like(im[..., :3]); row = np.repeat(np.arange(im.shape[0])[:, None], im.shape[1], 1)
        for m, p in zip(ms, pad):
            for name, sel in zip(mat, (row < (y1 - p) * S, row >= (y1 - p) * S)): sel = sel & (m > 0); c = np.stack([hexc(h) for h in MAT[name]]); o[sel] = np.stack([np.interp(q, [0, .3, .6, .85, 1], c[:, i]) for i in range(3)], -1)[sel]
        im = np.dstack([o * (im[..., 3:] / 255), im[..., 3]]).astype(np.float32)
    e = [(np.nonzero(m.max(0) > 60)[0], np.nonzero(m.max(1) > 60)[0]) for m in ms]; d = e[0][0].max() - e[1][0].min() - 22; x0, x1 = e[0][0].min(), e[1][0].max() + d; y0, y1 = min(e[0][1].min(), e[1][1].min()), e[0][1].max(); I = Icon(); g = min(176 / (x1 - x0), 172 / (y1 - y0))
    for m, sh in ((ms[1], d), (ms[0], 0)): I.put(keep(im, m), [[g, 0, B / 2 - g * ((x0 + x1) / 2 - sh)], [0, g, B / 2 - g * (y0 + y1) / 2]]); I.rim(.6)      # 벌어진 두 짝을 겹쳐 놓는다
    return I
_F, _K = [(-2.1, 2.2), (-2.2, .6), (-3, .05), (-4.1, .4), (-4.1, 1.4), (-3.6, 3)], [(2.7, 3.5), (4.2, 2.6), (4.2, 1.9), (3, 1.65), (.9, 2.1)]
LOW = ([(-3.55, 3.95), (-1.75, 3.7)] + _F, [(.9, 4.5), (2.7, 4.6)] + _K)
TALL = ([(-2.6, 6.6), (-.85, 6.35), (-.9, 4.6), (-2, 2.2), (-2.1, .5), (-3, 0), (-4.1, .5), (-4.1, 1.5), (-3.5, 3), (-2.7, 5)], [(1.3, 6.8), (2.8, 6.9), (3.2, 6), (2.8, 4), (2.7, 3.3), (4.2, 2.6), (4.3, 1.9), (3, 1.65), (1, 2), (1.1, 3.6)])
HBOOT = {1: LOW, 2: ([(-3.5, 4.9), (-1.3, 4.5), (-1.5, 3.7)] + _F, [(.7, 5.4), (2.9, 5.4), (2.9, 4.5)] + _K),
    12: ([(.9, 6.3), (1.8, 6.9), (3, 6.7), (3.4, 5.8), (3.1, 4.2), (2.6, 3), (2.3, 2.2), (2.1, .8), (1.2, .25), (-.2, .4), (-.4, 1.3), (.1, 2.4), (.4, 3.8), (.5, 4.7), (.8, 5.5)], [(5, 5.6), (6.2, 6.1), (7.3, 7), (7.7, 6.7), (7.6, 5.2), (7.1, 4), (7, 3.1), (8.3, 2.3), (8.9, 1.6), (8.6, 1.1), (6, 1.1), (5, 1.6), (5, 3)])}
LBOOT = {2: ([(-3.3, 5.9), (-1.1, 5.3), (-1.3, 4.2)] + _F + [(-3.7, 4.4)], [(.8, 6.9), (3.1, 7), (3.1, 5), (2.8, 4.6)] + _K + [(.8, 4.8)]), 4: TALL, 6: TALL, 8: TALL,
    12: ([(-1, 6), (.9, 6.8), (1.5, 5.4), (.6, 4.2), (.1, 2.8), (-.1, 1.8), (-.3, .5), (-1.2, .1), (-2, .5), (-2, 1.7), (-1.5, 2.7), (-1.2, 4), (-1, 5.2)], [(3.9, 5.8), (5.4, 7), (5.7, 6.2), (5.4, 5), (5, 4), (5.1, 3), (6.3, 2.7), (6.7, 2), (5.7, 1.6), (3.6, 1.9), (3.1, 2.5), (3.3, 3.5), (3.3, 5.2)])}
DYE = {3: ('iron', 'dleather'), 5: ('gold', 'forest'), 7: ('silver', 'green'), 9: ('gold', 'green'), 10: ('wfur', 'gold'), 11: ('gold', 'dark')}      # 그림에서는 모두 같은 갈색 장화라 그 단의 옷 빛깔로 물들인다
def b_heavy(t): return paint(f'inf{t}', HBOOT.get(t, TALL)).rim()
def b_light(t): return paint(f'arc{t}', LBOOT.get(t, LOW), DYE.get(t)).rim()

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
    if t == 12: return helm()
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
