#!/usr/bin/env python3
"""마을 사람의 짧은 영상(단색 배경)을 게임용 움직임 한 장으로: python3 tools/npc-anim.py <gen 폴더> [이름,이름] [--out art]
  영상은 <gen>/npc/<이름>/<동작>-<씨앗>.mp4, 첫 장면은 <gen>/npc/<이름>/<그림>.png 를 그대로 쓴 것이라 크기와 발 자리를 그 그림에서 잰다.
  나오는 것: nm_<이름>.webp 와 meta.json 의 {"h": 키, "m": {동작: {"r": [x, y, 칸너비, 칸높이, ax, ay, px, 한 줄의 칸 수], "n": 장 수, "fps": 빠르기, "how": loop|pong|once, ...}}}
  일의 박자가 중요한 사람(대장장이, 교관)은 "how": "seq" 와 "q": [[장, 밀리초], …], "hit": 내려친 때(밀리초), "at": 불꽃이 튀는 자리(발에서 게임 단위)
필요: opencv-python-headless numpy"""
import argparse, concurrent.futures, json, os, sys
import cv2, numpy as np
from importlib.machinery import SourceFileLoader
HERE = os.path.dirname(os.path.abspath(__file__)); argv, sys.argv = sys.argv, ['art-sheet']; S = SourceFileLoader('sheet', os.path.join(HERE, 'art-sheet.py')).load_module(); sys.argv = argv
PX = 6      # 게임 1단위를 몇 픽셀로 남기나(화면 코드가 굽는 배율과 같다)
TALL = dict(chief=28, shop=29, smith=30, trainer=30, pet=28, inn=29, kid=22, girl2=27, granpa=27, moss=25, glow=29, berry=27, forgem=31, miner=27, gem=29, coal=31, ferry=30, fisher=28, pedlar=28, lake=29, guard=34, page=31, bishop=28, book=29, flower=26, porter=30, lady=30)      # pic-sheet.py 의 TALL 과 같다
#  동작: (영상, 첫 그림, 처음, 끝, 몇 장마다, 빠르기, 방식, 덧붙일 것). how: loop 처음으로 이어짐, pong 갔다가 되돌아옴, once 한 번 하고 쉼(rest: 쉬는 초), step: 걸음 한 바퀴에 나아가는 게임 단위
ACT = {
    'chief': {'work': ('idle-1', '0', 0, 62, 2, 8, 'once', dict(rest=3))},
    'pet': {'work': ('idle-1', '0', 12, 76, 2, 8, 'pong', {})},
    'shop': {'work': ('idle-1', '0', 0, 72, 2, 8, 'pong', {})},
    'inn': {'work': ('t1', '0', 0, 80, 2, 8, 'pong', {})},
    'kid': {'walk': ('run-1', '0', 0, 0, 1, 16, 'loop', dict(step=26))},
    'girl2': {'walk': ('walk-1', '0', 0, 0, 1, 16, 'loop', dict(step=15))},
    'granpa': {'walk': ('walk-1', '0', 0, 0, 1, 16, 'loop', dict(step=9))},
    'porter': {'walk': ('walk-1', 's1', 0, 0, 1, 16, 'loop', dict(step=15))},
    'lady': {'walk': ('walk-1', 's1', 0, 0, 1, 16, 'loop', dict(step=11))},
}
for w in 'moss glow berry forgem miner gem coal ferry fisher pedlar lake guard page bishop book flower'.split(): ACT[w] = {'work': ('idle-1', {'berry': 's2', 'flower': 's6'}.get(w, 's1'), 0, 48, 2, 8, 'pong', {})}
LOOSE = {'fisher': 14}
#  박자: 영상 토막(이름: (영상, 쓸 장들))을 [토막, 몇째 장부터, 몇째 장까지, 모두 몇 밀리초(, 'ease' 처음과 끝을 천천히, 'step3' 세 장마다, 'hit' 이 줄이 시작될 때 내려친다)] 차례로 튼다
R = lambda a, b, s=1: list(range(a, b, s))
SEQ = {
    'smith': dict(still='hit', body=(388, 940, 735), at=[12.7, -13.5], clips={'A': ('lift-1', R(0, 19))}, q=[['A', 0, 18, 1050, 'ease'], ['A', 18, 18, 220], ['A', 16, 1, 150, 'step3'], ['A', 0, 0, 80, 'hit'], ['A', 1, 3, 100], ['A', 2, 0, 100], ['A', 0, 0, 380]]),
    'trainer': dict(still='rest', clips={'U': ('up-1', R(0, 4) + R(6, 13)), 'H': ('hit-1', R(1, 11) + [16]), 'B': ('back-1', R(0, 26, 2) + [29, 32])}, q=[['U', 0, 0, 1600], ['U', 0, 10, 760, 'ease'], ['U', 10, 10, 300], ['H', 0, 9, 210], ['H', 10, 10, 480, 'hit'], ['B', 0, 14, 1150, 'ease'], ['B', 14, 14, 900]]),
}


def frames(f):
    c = cv2.VideoCapture(f); L = []
    while True:
        ok, x = c.read()
        if not ok: return L
        L.append(x)
def body(al, k):      # 무기·지팡이를 뺀 몸: 발 가운데 x, 발바닥 y, 키
    by, bx = np.where(cv2.morphologyEx((al > .5).astype(np.uint8), cv2.MORPH_OPEN, np.ones((k, k), np.uint8))); foot = by.max() + 1; h = foot - by.min(); low = bx[by > foot - h * .1]; mid = np.median(bx); top = by[np.abs(bx - mid) < h * .16].min(); return (low.min() + low.max()) / 2, foot, foot - top
def box(A, k):      # 모든 장을 덮는 네모. 줄인 뒤에도 둘레에 한 줄은 비게 둔다(옆 칸과 섞이지 않게)
    ys, xs = np.where(A); p = int(2 / k) + 1; return max(0, xs.min() - p), xs.max() + 1 + p, max(0, ys.min() - p), ys.max() + 1 + p
def cut(im, loose=0):      # 배경을 지우고, 몸통과 떨어진 부스러기를 버린다. loose: 이만큼 큰 조각은 남긴다(낚싯줄 끝의 물고기)
    x, al = S.key_out(im); n, L, st, _ = cv2.connectedComponentsWithStats((al > .35).astype(np.uint8), connectivity=8); big = 1 + int(np.argmax(st[1:, 4])); keep = cv2.dilate(((st[L, 4] >= loose) & (L > 0) if loose else L == big).astype(np.uint8), np.ones((3, 3), np.uint8)); return np.dstack([x, al * keep * 255]).astype(np.float32)
def small(im): return cv2.resize(im, (96, 96), interpolation=cv2.INTER_AREA).astype(np.float32)
def cycle(F, a=14, lo=8, hi=44):      # 걸음 한 바퀴: 처음 장과 가장 닮은 장으로 이어지는 토막. 움직임이 없는 토막은 고르지 않는다
    q = [small(f) for f in F]; best = None; move = np.mean([np.abs(q[i + 1] - q[i]).mean() for i in range(a, len(q) - 1)])
    for i in range(a, len(q) - lo):
        for j in range(i + lo, min(len(q) - 1, i + hi)):
            d = np.abs(q[i] - q[j]).mean() + np.abs(q[i + 1] - q[j + 1]).mean() if j + 1 < len(q) else 1e9; far = max(np.abs(q[i] - q[k]).mean() for k in range(i, j)); s = d / move - .25 * min(far / move, 6) + (j - i) * .004
            if best is None or s < best[0]: best = (s, i, j, d / move, far / move)
    return best


def seq(gen, who):      # 박자가 있는 일
    D = SEQ[who]; st = cv2.imread(f'{gen}/npc/{who}/{D["still"]}.png'); _, al = S.key_out(st); ax, ay, h = D.get('body') or body(al, 31); cell, at, k0 = [], {}, None
    for c, (clip, I) in D['clips'].items(): F = frames(f'{gen}/npc/{who}/{clip}.mp4'); k0 = F[0].shape[0] / st.shape[0]; at[c] = len(cell); cell += [cut(F[min(i, len(F) - 1)]) for i in I]
    q, t, hit = [], 0, None
    for c, i, j, ms, *more in D['q']:
        if 'hit' in more: hit = t
        L = list(range(i, j + (1 if j >= i else -1), (1 if j >= i else -1) * (3 if 'step3' in more else 1))); w = [1 + .8 * np.cos(2 * np.pi * k / max(1, len(L) - 1)) if 'ease' in more else 1 for k in range(len(L))]; d = [max(16, round(ms * v / sum(w))) for v in w]; q += [[at[c] + n, v] for n, v in zip(L, d)]; t += sum(d)
    return cell, ax * k0, ay * k0, h / TALL[who] * k0, dict(how='seq', q=q, hit=hit, len=t, **({'at': D['at']} if 'at' in D else {}))


def make(gen, out, meta, who):
    parts, m = [], {}
    if who in SEQ:
        cell, ax, ay, px, more = seq(gen, who); A = np.max([c[..., 3] for c in cell], 0) > 40; k = PX / px; x0, x1, y0, y1 = box(A, k)
        G = [S.scale(c[y0:y1, x0:x1], k) for c in cell]; parts.append(('work', G, (ax - x0) * k, (ay - y0) * k)); m['work'] = dict(n=len(G), fps=0, **more)
    for act, (clip, still, a, b, step, fps, how, more) in ACT.get(who, {}).items():
        F = frames(f'{gen}/npc/{who}/{clip}.mp4'); st = cv2.imread(f'{gen}/npc/{who}/{still}.png'); k0 = F[0].shape[0] / st.shape[0]; _, al = S.key_out(st); ax, ay, h = body(al, 31); px = h / TALL[who] * k0; ax, ay = ax * k0, ay * k0
        if act == 'walk' and not b: s, a, b, d, far = cycle(F); print(f'  {who} {act}: {a}~{b} ({b - a}장) 이음새 {d:.2f}, 가장 다른 장 {far:.2f}')
        I = list(range(a, b, step)); cell = [cut(F[i], LOOSE.get(who, 0)) for i in I]; A = np.max([c[..., 3] for c in cell], 0) > 40; k = PX / px; x0, x1, y0, y1 = box(A, k)
        G = [S.scale(c[y0:y1, x0:x1], k) for c in cell]; parts.append((act, G, (ax - x0) * k, (ay - y0) * k)); m[act] = dict(n=len(G), fps=round(fps, 2), how=how, **more)
    W = 2048; y = 0; L = []
    for act, G, ax, ay in parts:
        h, w = G[0].shape[:2]; cols = min(len(G), W // (w + 2)); m[act]['r'] = [0, y, w, h, round(ax, 1), round(ay, 1), PX, cols]
        for i, g in enumerate(G): L.append((i % cols * (w + 2), y + i // cols * (h + 2), g))
        y += (len(G) + cols - 1) // cols * (h + 2)
    o = np.zeros((y, max(x + g.shape[1] for x, _, g in L), 4), np.uint8)
    for x, yy, g in L: o[yy:yy + g.shape[0], x:x + g.shape[1]] = g
    f = f'{out}/nm_{who}.webp'; cv2.imwrite(f, o, [cv2.IMWRITE_WEBP_QUALITY, 86]); return who, dict(h=TALL[who], m=m), os.path.getsize(f), o.shape


if __name__ == '__main__':
    A = argparse.ArgumentParser(); A.add_argument('gen'); A.add_argument('who', nargs='?', default=','.join(list(ACT) + list(SEQ))); A.add_argument('--out', default=os.path.join(HERE, '..', 'art')); a = A.parse_args(); F = os.path.join(a.out, 'meta.json'); meta = json.load(open(F)) if os.path.exists(F) else {}
    with concurrent.futures.ProcessPoolExecutor(6) as ex:
        for who, m, size, shape in ex.map(make, *zip(*[(a.gen, a.out, None, w) for w in a.who.split(',')])): meta['nm_' + who] = m; print(who, {k: (v['n'], v['how']) for k, v in m['m'].items()}, f'{size / 1e3:.0f}KB', shape[:2])
    json.dump(meta, open(F, 'w'), ensure_ascii=False, separators=(',', ':'))
