#!/usr/bin/env python3
"""A100 서버에서 뽑은 그림(1024×1024 한 장에 하나)을 게임 크기로 줄여 art/ 에 넣는다. 원본은 <gen>/<종류>/<이름>/<번호>.png
  python3 tools/pic-sheet.py <gen 폴더> [char mon npc obj floor bg] [--only 이름,이름] [--out art]
  char  inf1.webp ...        기본 자세 + 동작 여섯(w1 w2 up mid hit hurt)
  mon   m_wolf.webp ...      서 있는 자세 + 공격 자세
        p_ember1.webp ...    펫 셋 × 세 단계
  npc   n_chief.webp ...     서 있는 자세
  obj   o_tree.webp, o_house_shop.webp ...
  bg    b_temple.webp        이야기 배경
  floor f_town-grass.webp    8×8칸을 덮는 바닥, c_meadow.webp 전투 땅의 절벽. 네 변이 이어지게 다듬는다
고른 번호는 <gen>/../../keep/all.json 의 pick 을 따른다(없으면 0). 필요: opencv-python-headless numpy"""
import argparse, concurrent.futures, glob, json, os, sys
import cv2, numpy as np
from importlib.machinery import SourceFileLoader
HERE = os.path.dirname(os.path.abspath(__file__)); A = argparse.ArgumentParser(); A.add_argument('gen'); A.add_argument('kinds', nargs='*', default=[]); A.add_argument('--only', default=''); A.add_argument('--out', default=os.path.join(HERE, '..', 'art')); a = A.parse_args()
argv, sys.argv = sys.argv, ['art-sheet']; S = SourceFileLoader('sheet', os.path.join(HERE, 'art-sheet.py')).load_module(); sys.argv = argv
REF = json.load(open(os.path.join(HERE, 'ref', 'meta.json'))); MOVES = ['w1', 'w2', 'up', 'mid', 'hit', 'hurt']; CFG = os.path.join(a.gen, '..', '..', 'keep', 'all.json'); PICK = json.load(open(CFG)).get('pick', {}) if os.path.exists(CFG) else {}
# 사람 꼴의 키(게임 단위). 아군은 30, 기병은 35
TALL = dict(leafsw=24, gobS=23, gobP=23, gobM=24, gobchief=52, skelS=27, skelP=27, skelR=34, lizP=27, lizS=27, lizR=34, witch=30, dkS=29, dkP=29, dkA=28, dkH=28, dkR=36, dkcap=32, wraith=64, darklord=58, chief=28, shop=29, smith=30, trainer=30, pet=28, inn=29, kid=22, girl2=27, granpa=27,
            moss=25, glow=29, berry=27, forgem=31, miner=27, gem=29, coal=31, ferry=30, fisher=28, pedlar=28, lake=29, guard=34, page=31, bishop=28, book=29, flower=26, porter=30, lady=30)
# 밑그림 없이 새로 그린 짐승(후보 1번부터)의 그림 높이. 나는 것은 발밑을 조금 띄운다
NEWH = dict(dog=14, blob=14, kingblob=33, slimelord=50, nox=50, rabbit=21, acorn=19, bee=17, bat=16, cbat=16, moth=17, garg=33, shroom=19, wolf=20, wolfking=40, golem=25, cgolem=46, wisp=20, toad=14, gtoad=28, marshlord=48); AIR = {'bee', 'bat', 'cbat', 'moth', 'garg', 'wisp', 'nox'}
NEWO = dict(tree=31, tree2=30, treeD=32, pine=34, pine2=33, bush=13, bushD=13)      # 새로 그린 나무
BIGO = dict(board=7 / 5.2, way=7 / 5.8)      # 그림 마을의 사람에 견주어 작아서 키운 사물
PX = {'idle': 340 / 30, 'move': 7.5, 'mon': 8, 'npc': 8, 'obj': 7}      # 게임 1단위를 몇 픽셀로 남기나


def src(kind, name, n=None): k = kind + '/' + name; return os.path.join(a.gen, k, str(PICK.get(k, 0) if n is None else n) + '.png')
def read(f): return CUT.pop(f).result() if f in CUT else cut(f)
def cut(f):      # 배경을 지우고 몸통과 가까운 조각만 남긴다: 그림(BGRA), 잘라 낸 자리 x0 y0
    x, al = S.key_out(cv2.imread(f)); H, W = al.shape; n, L, st, _ = cv2.connectedComponentsWithStats((al > .35).astype(np.uint8), connectivity=8); big = 1 + int(np.argmax(st[1:, 4])); d = cv2.distanceTransform((L != big).astype(np.uint8), cv2.DIST_L2, 3); m = L == big
    for i in range(1, n):
        if i != big and st[i, 4] >= 14:
            q = L == i
            if d[q].min() < H * .12: m |= q
    m = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)); ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; return np.dstack([x[y0:y1, x0:x1], (al * m)[y0:y1, x0:x1] * 255]).astype(np.float32), x0, y0
def body(g):      # 무기를 뺀 몸: 발 가운데 x, 발바닥 y, 키, 머리 x
    k = 31; by, bx = np.where(cv2.morphologyEx((g[..., 3] > 128).astype(np.uint8), cv2.MORPH_OPEN, np.ones((k, k), np.uint8))); foot = by.max() + 1; hh = foot - by.min(); low = bx[by > foot - hh * .1]; mid = np.median(bx); top = by[np.abs(bx - mid) < hh * .16].min(); h = foot - top; hx = np.median(bx[(by >= top) & (by < top + h * .22) & (np.abs(bx - mid) < h * .3)]); return (low.min() + low.max()) / 2, foot, h, hx
def part(n, g, ax, ay, px, want):      # px: 원본의 1단위 픽셀 → want 로 줄인다
    k = min(1, want / px); return n, S.scale(g, k), ax * k, ay * k, px * k
def like(g, ref):      # 몬스터는 자세를 바꿔 그리면 색이 진해지므로 기본 그림의 밝기와 대비로 되돌린다. 캐릭터는 망토 넓이에 색이 흔들려서 그린 색 그대로 쓴다
    a, b = (cv2.cvtColor(q[..., :3] / 255, cv2.COLOR_BGR2LAB) for q in (g, ref)); m, n = g[..., 3] > 200, ref[..., 3] > 200
    for i in range(3): r = float(np.clip(b[n][:, i].std() / max(a[m][:, i].std(), 1), .7, 1.15)); a[..., i] = (a[..., i] - a[m][:, i].mean()) * r + b[n][:, i].mean()
    return np.dstack([np.clip(cv2.cvtColor(a, cv2.COLOR_LAB2BGR), 0, 1) * 255, g[..., 3]]).astype(np.float32)
def point(g, ax, ay, px): x = np.where((g[..., 3] > 128).any(0))[0].max(); y = np.where(g[:, x - 6:x + 1, 3] > 128)[0].mean(); return [round((x - ax) / px, 1), round((y - ay) / px, 1)]      # 찌른 창끝 자리
def refbox(k): r = cv2.imread(os.path.join(HERE, 'ref', k + '.webp'), cv2.IMREAD_UNCHANGED); ys, xs = np.where(r[..., 3] > 128); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
def fit(k, g):      # 밑그림과 같은 물건이므로 테두리 상자를 맞대어 크기와 발 자리를 옮긴다
    x0, y0, x1, y1 = refbox(k); px, fx, fy = REF[k][:3]; h, w = g.shape[:2]; r = (w / (x1 - x0) * h / (y1 - y0)) ** .5; return w * (fx - x0) / (x1 - x0), h * (fy - y0) / (y1 - y0), px * r
def tile(f, n, size, unit):      # 가운데와 반 바퀴 민 그림을 섞어 네 변을 잇는다
    im = cv2.imread(f).astype(np.float32); H, W = im.shape[:2]; lo = cv2.GaussianBlur(im, (0, 0), W / 9, borderType=cv2.BORDER_REFLECT); im = im * (im.mean((0, 1)) / np.maximum(lo, 8)) ** .85      # 한쪽만 밝으면 이어 붙였을 때 얼룩이 되풀이된다
    r = np.roll(np.roll(im, H // 2, 0), W // 2, 1); e = lambda n: np.clip((np.minimum(np.arange(n), np.arange(n)[::-1]) / n - .015) / .1, 0, 1); w = np.minimum.outer(e(H), e(W)); w = (w * w * (3 - 2 * w))[..., None]; o = cv2.resize(np.clip(im * w + r * (1 - w), 0, 255), (size, size), interpolation=cv2.INTER_AREA).astype(np.uint8)
    cv2.imwrite(os.path.join(a.out, n + '.webp'), o, [cv2.IMWRITE_WEBP_QUALITY, 84]); meta[n] = dict(u=unit); done.setdefault('floor', []).append(1)
def pack(name, parts, **m): meta[name] = m; S.save(a.out, meta, name, parts)


os.makedirs(a.out, exist_ok=True); F = os.path.join(a.out, 'meta.json'); meta = json.load(open(F)) if os.path.exists(F) else {}; only = set(filter(None, a.only.split(','))); want = lambda k, n: (not a.kinds or k in a.kinds) and (not only or n in only); done = {}
CUT = {}; pool = concurrent.futures.ProcessPoolExecutor(min(12, max(2, (os.cpu_count() or 4) // 2))); MARK = os.path.join(a.gen, '.packed.json'); mark = json.load(open(MARK)) if os.path.exists(MARK) else {}; SAME = set()      # 캐릭터는 지난번과 원본이 같으면 건너뛴다
for kind, tag in [('char', 'char'), ('mon', 'mon'), ('npc', 'npc'), ('obj', 'obj'), ('house', 'obj')]:      # 배경 지우기가 느려서 여럿이 나눠 한다
    for d in sorted(glob.glob(os.path.join(a.gen, kind, '*'))):
        n = os.path.basename(d)
        if kind == 'obj' and (n.startswith('house_') or n in ('well', 'lamp', 'anvil', 'dummy', 'fence', 'nest')): continue      # 그림 마을(t_*)이 대신한다
        if want(tag, n):
            L = [src(kind, n)] + ([src('move/' + n, f"{PICK.get('char/' + n, 0)}-{q}", 0) for q in MOVES] if kind == 'char' else [src('monatk/' + n, str(PICK.get('mon/' + n, 0)), 0)] if kind == 'mon' else [])
            if kind == 'char':
                k = os.path.abspath(a.out) + '/' + n; sig = [[f, os.path.getmtime(f)] for f in L + [__file__] if os.path.exists(f)]
                if mark.get(k) == sig and n in meta and os.path.exists(os.path.join(a.out, n + '.webp')): SAME.add(n); continue
                mark[k] = sig
            for f in L:
                if os.path.exists(f): CUT[f] = pool.submit(cut, f)
for who in ['inf', 'pike', 'cav', 'arc', 'mage', 'priest', 'girl', 'inff', 'pikef', 'cavf', 'arcf', 'magef', 'priestf', 'girlm']:      # 끝에 f: 여자 모습, girlm: 남자 리에나
    cav = who[:3] == 'cav'
    for t in range(1, 13):
        n = who + str(t); f = src('char', n)
        if not want('char', n) or not os.path.exists(f) or n in SAME: continue
        g, *_ = read(f); ax, foot, h, hx = body(g); u = 35 if cav else 30; px = h / u; s0 = PICK.get('char/' + n, 0); P = [part('idle', g, ax, foot, px, PX['idle'])]; tip = None
        for q in MOVES:
            p = src(f'move/{n}', f'{s0}-{q}', 0)
            if os.path.exists(p): g2 = read(p)[0]; ax2, f2, h2, _ = body(g2); P.append(part(q, g2, ax2, f2, px, PX['move'])); tip = tip or q == 'hit' and who[:3] in ('pik', 'cav') and point(g2, ax2, f2, px)
        pack(n, P, h=u, face=[round((hx - ax) / px, 1), round(-u * (.77 if cav else .69), 1), round(u * (.16 if cav else .215), 1)], **({'tip': tip} if tip else {})); done.setdefault('char', []).append(len(P))
for k in list(REF) + ['mon/dog'] + ['npc/' + n for n in TALL if 'npc/' + n not in REF and os.path.isdir(os.path.join(a.gen, 'npc', n))]:      # 강아지와 새 마을 사람은 밑그림이 없다
    kind, name = k.split('/'); tag = {'mon': 'mon', 'npc': 'npc', 'house': 'obj', 'obj': 'obj', 'floor': 'floor'}[kind]; f = src(kind, name)
    if not want(tag, name) or not os.path.exists(f): continue
    if kind == 'floor': continue      # 바닥은 tools/ground.py 가 지역마다 한 장으로 만든다
    g, *_ = read(f); n = {'mon': 'm_', 'npc': 'n_', 'house': 'o_house_', 'obj': 'o_'}[kind] + name
    if name in TALL and kind in ('mon', 'npc'): ax, ay, h, _ = body(g); u = TALL[name]; px = h / u
    elif name in NEWH and PICK.get(k, 0): h, w = g.shape[:2]; px = h / NEWH[name]; col = g[..., 3].sum(0); ax = float((col * np.arange(w)).sum() / col.sum()); ay = h + (2.5 * px * max(1, NEWH[name] / 30) if name in AIR else -.03 * h); u = None
    elif kind == 'obj' and PICK.get(k, 0):      # 글로만 새로 그린 사물: 키와 발 자리는 코드로 그린 것을 따른다
        h, w = g.shape[:2]; x0, y0, x1, y1 = refbox(k); rp, fx, fy = REF[k][:3]; u = None; px = h / NEWO[name] if name in NEWO else max(h * rp / (y1 - y0), w * rp / (x1 - x0) / 1.2)
        if name in NEWO: low = np.where(g[int(h * .8):int(h * .93), :, 3].max(0) > 128)[0]; ax, ay = (low.min() + low.max()) / 2, h * .97
        else: ax, ay = w * (fx - x0) / (x1 - x0), h - (y1 - fy) / rp * px
    else: ax, ay, px = fit(k, g); u = None
    if kind == 'obj': px /= BIGO.get(name, 1)
    big = px * 0 + min(PX[tag], 380 * px / g.shape[0] if g.shape[0] / px > 47 else 99); P = [part('idle', g, ax, ay, px, big)]
    if kind == 'mon':
        p = src(f'monatk/{name}', str(PICK.get(k, 0)), 0)
        if os.path.exists(p): g2 = like(read(p)[0], g); P.append(part('hit', g2, *(body(g2)[:2] if u else (g2.shape[1] * ax / g.shape[1], g2.shape[0] * ay / g.shape[0])), px, big))
    pack(n, P, **({'h': u} if u else {})); done.setdefault(tag, []).append(len(P))
for th in ['meadow', 'forest', 'marsh', 'mine', 'citadel', 'abyss']:      # 전투 땅의 절벽
    f = src('cliff', th)
    if want('floor', th) and os.path.exists(f): tile(f, 'c_' + th, 576, 144)
PETH = {'ember': [11, 14, 18], 'dew': [10, 15, 19], 'pebble': [9, 13, 18]}
for pet in PETH:
    for i, u in enumerate(PETH[pet]):
        n = pet + str(i + 1); f = src('pet', n)
        if want('mon', n) and os.path.exists(f): g, *_ = read(f); h, w = g.shape[:2]; pack('p_' + n, [part('idle', g, w / 2, h * .98, h / u, 8)]); done.setdefault('pet', []).append(1)
for f in sorted(glob.glob(os.path.join(a.gen, 'bg', '*'))):      # 이야기 배경: 화면을 꽉 채우게 잘라 쓴다
    n = os.path.basename(f); f = src('bg', n)
    if want('bg', n) and os.path.exists(f): cv2.imwrite(os.path.join(a.out, 'b_' + n + '.webp'), cv2.resize(cv2.imread(f), (1100, 1100), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 80]); meta['b_' + n] = {}; done.setdefault('bg', []).append(1)
json.dump(meta, open(F, 'w'), separators=(',', ':'), default=float); json.dump(mark, open(MARK, 'w')); print({k: f'{len(v)}개 {sum(v)}장' for k, v in done.items()}, round(sum(os.path.getsize(os.path.join(a.out, f)) for f in os.listdir(a.out) if f.endswith('.webp')) / 1e6, 1), 'MB')
