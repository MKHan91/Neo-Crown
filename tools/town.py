#!/usr/bin/env python3
"""그림 한 장으로 된 마을을 게임에 넣는다: 걸을 수 있는 땅, 사람을 가리는 물건, 원근을 art/meta.json 의 t_<마을> 에, 그림을 art/t_<마을>.webp 에 적는다.
  python3 tools/town.py <gen 폴더> [마을 이름…] [--cut] [--view 폴더] [--big 그림폴더] [--out art]
자리표 원본은 tools/towns/<마을>.json 이고 좌표는 모두 그림을 그린 크기(1664×1248)의 px.
  pic    고른 그림(gen 폴더 기준)            tiles  [가로, 세로] 칸 수. 한 칸은 16 단위
  tall   [[y, 사람 키 px], [y, 사람 키 px]]   먼 곳의 사람은 작게
  walk   걸을 수 있는 땅(다각형들)            block  그 안의 못 가는 곳      over  마지막에 다시 여는 곳(다리 위)
  obj    앞에 서서 사람을 가리는 물건. box·p·n 은 오려낼 자리(SAM 2 에게 주는 네모, 짚은 점, 뺄 점), poly 는 손으로 적은 모양
         base "col" 바닥선이 기운 집·담(칸마다 아래 끝) · "tree" 밑동만 땅에 닿은 것 · 숫자 그 높이    free 1 이면 길을 막지 않는다    npc 누르면 말을 걸 사람
  water  물결이 반짝일 물(다각형들)
--cut 은 물건을 새로 오린다(A100 서버, transformers 의 Sam2). 결과는 <gen>/../towns/<마을>.cut.json 에 남겨 두고 다시 쓴다. 필요: opencv-python-headless numpy"""
import argparse, base64, json, os
import cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); A = argparse.ArgumentParser(); A.add_argument('gen'); A.add_argument('ids', nargs='*'); A.add_argument('--cut', action='store_true'); A.add_argument('--view'); A.add_argument('--big'); A.add_argument('--out', default=os.path.join(HERE, '..', 'art')); a = A.parse_args()
KEEP = os.path.join(a.gen, '..', 'towns'); os.makedirs(KEEP, exist_ok=True); BIG_W, Q, CELL = 2880, 80, 4      # 게임에 넣는 그림의 너비, 화질, 걷는 땅 한 눈의 단위


def cutter():      # SAM 2: 네모나 점을 주면 그 물건의 모양을 돌려준다
    import torch, glob
    from PIL import Image
    from transformers import Sam2Model, Sam2Processor
    P = sorted(glob.glob(os.path.join(os.environ.get('HF_HOME', os.path.expanduser('~/.cache/huggingface')), 'hub', 'models--facebook--sam2.1-hiera-large', 'snapshots', '*')))[-1]; torch.set_num_threads(16); m, pr = Sam2Model.from_pretrained(P).eval(), Sam2Processor.from_pretrained(P)
    def run(pic, objs):
        im = Image.open(pic).convert('RGB'); out = {}
        with torch.inference_mode(): E = m.get_image_embeddings(pr(images=im, return_tensors='pt')['pixel_values'])
        for k, o in objs.items():
            pts = o.get('p', []) + o.get('n', []); kw = {}
            if pts: kw = dict(input_points=[[pts]], input_labels=[[[1] * len(o.get('p', [])) + [0] * len(o.get('n', []))]])
            if 'box' in o: kw['input_boxes'] = [[o['box']]]
            q = pr(images=im, return_tensors='pt', **kw)
            with torch.inference_mode(): r = m(image_embeddings=E, multimask_output='pick' in o, **{n: v for n, v in q.items() if n.startswith('input_')})
            g = (pr.post_process_masks(r.pred_masks, q['original_sizes'])[0][0].numpy()[o.get('pick', 0)] > 0).astype(np.uint8); g = cv2.morphologyEx(cv2.morphologyEx(g, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
            C = [c for c in cv2.findContours(g, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0] if cv2.contourArea(c) > max(60, .02 * g.sum())]; out[k] = [cv2.approxPolyDP(c, 1.2, True)[:, 0].tolist() for c in C]
        return out
    return run


def fill(shape, polys, v=1):
    g = np.zeros(shape, np.uint8)
    for p in polys:
        if isinstance(p, dict): x, y, rx, ry = p['e']; cv2.ellipse(g, (int(x), int(y)), (int(rx), int(ry)), 0, 0, 360, v, -1)      # {"e": [가운데 x, y, 반지름 가로, 세로]}
        else: cv2.fillPoly(g, [np.array(p, np.int32)], v)
    return g


def pack(k, D, C, meta):
    im = cv2.imread(os.path.join(a.gen, D['pic'])); H, W = im.shape[:2]; tw, th = D['tiles']; u = W / (tw * 16); hh = int(round(th * 16 * u)); top = max(0, H - hh); (ya, ha), (yb, hb) = D['tall']      # u: 1단위가 몇 px. 세로가 남으면 위를 자른다
    tall = lambda y: max(12, ha + (y - ya) * (hb - ha) / (yb - ya)); walk = fill((H, W), D['walk']); foot = np.zeros((H, W), np.uint8); occ = []
    for n, o in D['obj'].items():
        polys = [o['poly']] if 'poly' in o else C.get(n, [])
        if not polys: print('  !', n, '모양이 없습니다'); continue
        g = fill((H, W), polys); ys, xs = np.where(g); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); base = o.get('base', 'col')
        if base == 'tree':      # 밑동 둘레만 막는다
            low = xs[ys > y1 - max(4, (y1 - y0) * .06)]; base = int(y1 - (y1 - y0) * .015); (not o.get('free')) and cv2.ellipse(foot, (int(low.mean()), int(y1 - 2)), (int((low.max() - low.min()) / 2 + tall(y1) * .1), int(tall(y1) * .1)), 0, 0, 360, 1, -1)
        elif not o.get('free'): foot |= g
        if base == 'col': st = max(1, int(round(u * CELL))); cols = [int(np.where(g[:, x0:x1 + 1][:, i:i + st].any(1))[0].max()) if g[:, x0:x1 + 1][:, i:i + st].any() else 0 for i in range(0, x1 - x0 + 1, st)]; base = [round((c - top) / u, 1) for c in cols]
        else: base = round((base - top) / u, 1)
        occ.append({'b': base, 'p': [[round(v, 1) for q in p for v in (q[0] / u, (q[1] - top) / u)] for p in polys], **({'n': o['npc']} if 'npc' in o else {})})
    ok = walk & ~fill((H, W), D.get('block', [])) & ~foot & 1; ok = ok.astype(np.uint8); e = max(3, int(round(u * 1.6))); ok = cv2.erode(ok, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * e + 1, e + 1))); ok |= fill((H, W), D.get('over', []))
    gw, gh = tw * 16 // CELL, th * 16 // CELL; cell = cv2.resize(ok[top:].astype(np.float32), (gw, gh), interpolation=cv2.INTER_AREA) > .55; bits = base64.b64encode(np.packbits(cell.ravel()).tobytes()).decode()
    src = os.path.join(a.big or os.path.join(KEEP), k + '.png'); big = cv2.imread(src) if os.path.exists(src) else im; r = big.shape[1] / W; big = big[int(round(top * r)):]; h2 = int(round(th * 16 * BIG_W / (tw * 16))); big = cv2.resize(big, (BIG_W, h2), interpolation=cv2.INTER_AREA if big.shape[1] >= BIG_W else cv2.INTER_CUBIC); cv2.imwrite(os.path.join(a.out, f't_{k}.webp'), big, [cv2.IMWRITE_WEBP_QUALITY, D.get('q', Q)])
    tiny = base64.b64encode(cv2.imencode('.webp', cv2.resize(big, (72, int(72 * h2 / BIG_W)), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 60])[1]).decode(); s = lambda y: round(tall(y) / u / 30, 3)      # 사람은 30단위
    wat = [[round(v, 1) for q in p for v in (q[0] / u, (q[1] - top) / u)] for p in D.get('water', [])]
    meta['t_' + k] = {'w': tw, 'h': th, 'px': round(u, 4), 'top': top, 'sc': [round((ya - top) / u, 1), s(ya), round((yb - top) / u, 1), s(yb)], 'walk': bits, 'occ': occ, 'tiny': tiny, **({'water': wat} if wat else {})}
    print(k, f'{tw}×{th}칸', f'{len(occ)}개가 가린다', f'땅 {cell.mean():.0%}', f"{os.path.getsize(os.path.join(a.out, f't_{k}.webp')) / 1e3:.0f} KB", f"자리표 {len(json.dumps(meta['t_' + k])) / 1e3:.1f} KB")
    if a.view:      # 눈으로 확인: 초록 = 걷는 땅, 줄 = 가림막, 네모 = 그 자리 사람 키
        v = im.copy(); g = cv2.resize(cell.astype(np.uint8), (W, H - top), interpolation=cv2.INTER_NEAREST); q = v[top:]; q[g > 0] = (q[g > 0] * .55 + np.array([80, 255, 80]) * .45).astype(np.uint8); rng = np.random.RandomState(5)
        for n, o in D['obj'].items():
            col = tuple(int(c) for c in rng.randint(80, 255, 3))
            for p in ([o['poly']] if 'poly' in o else C.get(n, [])): cv2.polylines(v, [np.array(p, np.int32)], True, col, 2); cv2.putText(v, n, tuple(int(c) for c in np.array(p).mean(0) - [18, 0]), 0, .5, (0, 0, 0), 3); cv2.putText(v, n, tuple(int(c) for c in np.array(p).mean(0) - [18, 0]), 0, .5, (255, 255, 255), 1)
        for n, (x, y) in D.get('mark', {}).items(): t = tall(y); cv2.rectangle(v, (int(x - t * .28), int(y - t)), (int(x + t * .28), int(y)), (0, 0, 255), 2); cv2.putText(v, n, (int(x - t * .28), int(y - t - 3)), 0, .5, (0, 0, 0), 3); cv2.putText(v, n, (int(x - t * .28), int(y - t - 3)), 0, .5, (0, 255, 255), 1)
        os.makedirs(a.view, exist_ok=True); cv2.imwrite(os.path.join(a.view, k + '.jpg'), v, [cv2.IMWRITE_JPEG_QUALITY, 90])


F = os.path.join(a.out, 'meta.json'); meta = json.load(open(F)) if os.path.exists(F) else {}; run = None
for f in sorted(os.listdir(os.path.join(HERE, 'towns'))):
    k = f[:-5]
    if a.ids and k not in a.ids: continue
    D = json.load(open(os.path.join(HERE, 'towns', f))); cf = os.path.join(KEEP, k + '.cut.json'); C = json.load(open(cf)) if os.path.exists(cf) else {}; todo = {n: o for n, o in D['obj'].items() if 'poly' not in o and (a.cut or C.get('_' + n) != [o.get(q) for q in ('box', 'p', 'n', 'pick')])}
    if todo: run = run or cutter(); C.update(run(os.path.join(a.gen, D['pic']), todo)); C.update({'_' + n: [o.get(q) for q in ('box', 'p', 'n', 'pick')] for n, o in todo.items()}); json.dump(C, open(cf, 'w'))
    pack(k, D, C, meta)
json.dump(meta, open(F, 'w'), separators=(',', ':'), default=float)
