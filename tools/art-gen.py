#!/usr/bin/env python3
"""GPU 서버에서 게임 그림을 뽑는다 (Qwen-Image-Edit-2511, Apache 2.0, VRAM 48GB 이상).
동작: 전직 그림 한 장으로 걷기·공격 자세를 만든다.
  python3 tools/art-gen.py gen  cav 1                  # 기병 1~3단: 자세 넷 × 후보 8장. 멈췄다 다시 해도 이어서 뽑는다
  python3 tools/art-gen.py gen  cav                    # 기병 1~12단 전부
  python3 tools/art-gen.py pick cav 1 3105 2210 0417   # gen/cav1~3.jpg 를 보고 단마다 걷기1·걷기2·치켜들기·휘두르기의 후보 번호
  자세 견본은 그 단 → 같은 병종 → 보병 순서로 이미 있는 동작 그림에서 찾고, 없으면 글로만 시킨다.
디자인: 코드로 그린 몬스터·건물(tools/ref/)을 밑그림 삼아 같은 자리에 일러스트로 다시 칠한다.
  python3 tools/art-gen.py look mon                    # 묶음 전체: mon npc house obj floor
  python3 tools/art-gen.py look char/inf1 char/inf12   # 전직 모습을 새 화풍 3등신으로 다시 디자인
  python3 tools/art-gen.py look mon/wolf 'mon/gob*'    # 골라서. --style 그림.png 로 화풍 견본(견본 속 물건이 옮을 수 있다), --say '영어' 로 덧붙일 말
  python3 tools/art-gen.py take mon/wolf=3 mon/gobS=0  # gen/look-*.jpg 를 보고 고른 후보를 gen/take/ 에 모은다
필요: pip install torch torchvision transformers accelerate pillow opencv-python-headless numpy git+https://github.com/huggingface/diffusers
"""
import argparse, fnmatch, json, os, shutil, subprocess, sys, time
import numpy as np
from PIL import Image, ImageChops, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
SIZE, UNIT, FOOT = 1024, 17, (450, 900)      # 그림 한 변, 게임 1칸 단위의 픽셀, 발 가운데 자리
SHRINK = 2 / 3      # 시트에 넣을 때: 몸 키가 기본 자세와 같은 340px 쯤이 된다
MOVES = ['w1', 'w2', 'up', 'hit']
KEYS = [('#00ff00', 'pure green (#00FF00)'), ('#ff00ff', 'pure magenta (#FF00FF)')]
REF = os.path.join(HERE, 'ref')
STYLE = 'high-density pixel illustration for a fantasy tactical RPG: crisp dark outline, soft two-step cel shading, warm natural colors, sunlight from the upper left, clear shapes that read well at small size'      # 사용자가 고른 화풍 (2026-12-27)
GREEN = {'mage', 'priest', 'girl'}      # 보라·분홍 옷은 마젠타 배경과 섞인다
WALK = ['walking, wide step: front leg far forward with the heel down, back leg stretched behind', 'walking, passing step: legs close together, back knee lifted and bent']
STAFF = ['casting wind-up: feet planted, one arm raised high, holding the staff upright overhead with its head at the top', 'casting: leaning forward, arm fully extended, the staff thrust forward to the right']
POSES = {
    'inf': WALK + ['attack wind-up: feet planted, torso twisted back, sword raised high above and behind the head', 'attack strike: deep lunge forward, arm fully extended, sword slashed forward to the right'],
    'pike': WALK + ['thrust wind-up: feet planted wide, body leaning back, polearm pulled far back at waist height, held horizontally, its head pointing right', 'thrust: deep lunge forward, both arms extended, polearm driven straight forward to the right'],
    'cav': ['riding, the horse trotting with its legs wide apart', 'riding, the horse trotting with its legs close together under the body', 'rider leaning back in the saddle, lance pulled far back, its head pointing right', 'rider leaning forward in the saddle, lance thrust straight forward to the right, horse lunging'],
    'arc': WALK + ['feet planted wide, bowstring drawn fully back to the cheek, arrow aimed to the right', 'arrow just released: string hand open behind the ear, bow arm extended to the right, no arrow on the bow'],
    'mage': WALK + STAFF, 'priest': WALK + STAFF, 'girl': WALK + STAFF,
}


def place(a, meta, k, pose, bg):      # 그림 한 장을 발 자리에 맞춰 단색 배경에 놓는다
    x, y, w, h, ax, ay, px = meta[k]['f'][pose]; s = UNIT / px
    g = Image.open(os.path.join(a.art, k + '.webp')).convert('RGBA').crop((x, y, x + w, y + h)).resize((round(w * s), round(h * s)), Image.LANCZOS)
    c = Image.new('RGBA', (SIZE, SIZE), bg); c.alpha_composite(g, (max(0, round(FOOT[0] - ax * s)), max(0, round(FOOT[1] - ay * s)))); return c.convert('RGB')


def pose_from(meta, name, tier, pose):      # 자세 견본으로 쓸 그림
    same = [k for k in meta if k.rstrip('0123456789') == name]
    other = [] if name == 'cav' or (name in ('arc', *GREEN) and pose in ('up', 'hit')) else ['inf1']      # 보병의 공격 견본을 주면 지팡이 대신 칼을 든다
    return next((k for k in [f'{name}{tier}', *same, *other] if pose in meta[k]['f']), None)


def draw(a, jobs):      # jobs: (저장할 곳, 후보 번호, 넣을 그림들, 시킬 말, 빼라고 할 것). 이미 있는 것은 건너뛴다
    import torch
    from diffusers import QwenImageEditPlusPipeline
    todo = [j for j in jobs if not os.path.exists(j[0])]
    if todo: pipe = QwenImageEditPlusPipeline.from_pretrained(a.model, torch_dtype=torch.bfloat16).to('cuda'); pipe.set_progress_bar_config(disable=True)
    t0 = time.time()
    for n, (f, s, images, prompt, avoid) in enumerate(todo, 1):
        with torch.inference_mode():
            im = pipe(image=images, prompt=prompt, negative_prompt=avoid, true_cfg_scale=4.0, guidance_scale=1.0, num_inference_steps=40, height=SIZE, width=SIZE, generator=torch.manual_seed(s)).images[0]
        os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f + '.tmp', 'PNG'); os.replace(f + '.tmp', f)
        print(f'{n}/{len(todo)} {os.path.relpath(f, a.gen)}  남은 시간 약 {(time.time() - t0) / n * (len(todo) - n) / 60:.0f}분', flush=True)


def board(a, name, rows):      # 고르기 쉽게 한 장으로. rows: (이름, 밑그림, 후보 파일들)
    q = 320; S = Image.new('RGB', (q * (a.seeds + 1), q * len(rows))); d = ImageDraw.Draw(S)
    for i, (label, base, files) in enumerate(rows):
        for c, im in enumerate([base] + [Image.open(f) for f in files]): S.paste(im.convert('RGB').resize((q, q)), (c * q, i * q)); d.text((c * q + 8, i * q + 4), f'{label} {c - 1}' if c else label, fill='black', stroke_width=3, stroke_fill='white', font_size=26)
    f = os.path.join(a.gen, name + '.jpg'); S.save(f, quality=90); print('후보 모음:', f)


def gen(a, meta):
    bg, color = KEYS[a.name not in GREEN]; tiers = range(a.first, a.first + 3) if a.first else range(1, 13)
    path = lambda t, p, s: os.path.join(a.gen, f'{a.name}{t}', f'{p}-{s}.png'); jobs = []
    for t in tiers:
        base = place(a, meta, f'{a.name}{t}', 'idle', bg)
        for i, pose in enumerate(MOVES):
            ref = pose_from(meta, a.name, t, pose); images = [base]
            prompt = f'Redraw the character of Picture 1 in a new pose: {POSES[a.name][i]}. Keep exactly the same face, hair, costume, colors, weapon, body proportions, body size, ground level and painterly art style, facing right. The whole figure and the whole weapon stay inside the picture. Flat solid {color} background, no shadow, no text, no motion lines, no effects.'
            avoid = 'shadow on the ground, glow, magic effects, sparks'
            if ref:      # 흑백으로 넣어 견본의 옷 색이 옮지 않게 한다
                images = [base, place(a, meta, ref, pose, '#808080').convert('L').convert('RGB')]; prompt += ' Picture 2 shows only the body pose to copy; ignore its face, clothes and weapon.'
                if ref.startswith('inf') and a.name != 'inf': prompt += ' The character holds only the weapon of Picture 1, no sword, no shield, and both arms keep the sleeves of Picture 1.'; avoid += ', sword, shield, bracers'
            jobs += [(path(t, pose, s), s, images, prompt, avoid) for s in range(a.seeds)]
    draw(a, jobs)
    for t in tiers: board(a, f'{a.name}{t}', [(p, place(a, meta, f'{a.name}{t}', 'idle', bg), [path(t, p, s) for s in range(a.seeds)]) for p in MOVES])


def look(a, meta):
    refs = json.load(open(os.path.join(REF, 'meta.json'))); refs.update({'char/' + k: None for k in meta if k[-1].isdigit()}); want = [w if '/' in w else w + '/*' for w in a.args]; ids = [k for k in refs if any(fnmatch.fnmatch(k, w) for w in want)]
    if not ids: sys.exit('밑그림이 없습니다. char mon npc house obj floor 나 mon/wolf 처럼 적어 주세요.')
    jobs, rows = [], []
    for k in ids:
        group, name = k.split('/')
        if group == 'char':
            bg, color = KEYS[name.rstrip('0123456789') not in GREEN]; base = place(a, meta, name, 'idle', bg); images = [base]
            prompt = f'Redesign the character of Picture 1 as a {STYLE}. Three heads tall, bold silhouette that shows the class at a glance, natural relaxed standing pose, three-quarter view facing right. Keep the same hair, face, main costume colors, armor rank and weapon. The feet stay at the same ground level. Flat solid {color} background, no ground, no shadow, no text.'
        else: base, images, prompt = repaint(k, refs[k][3])
        if a.style: images = [base, Image.open(a.style).convert('RGB')]; prompt += ' Picture 2 shows only the art style: copy its brushwork, outlines and shading, not its subject or colors.'
        files = [os.path.join(a.gen, 'look', k, f'{s}.png') for s in range(a.seeds)]; jobs += [(f, s, images, f'{prompt} {a.say}'.strip(), 'text, border' if group == 'floor' else 'shadow on the ground, extra weapons, extra limbs, text') for s, f in enumerate(files)]; rows.append((name, base, files))
    draw(a, jobs)
    for n in range(0, len(rows), 6): board(a, f"look-{ids[n].replace('/', '-')}", rows[n:n + 6])


def repaint(k, what):      # 코드로 그린 그림(tools/ref/)을 같은 자리에 다시 칠하는 말
    im = Image.open(os.path.join(REF, k + '.webp')).convert('RGBA'); r, g, b, al = np.asarray(im).astype(int).transpose(2, 0, 1)
    green, purple = ((g > np.maximum(r, b) + 20) & (al > 128)).sum(), ((np.minimum(r, b) > g + 20) & (al > 128)).sum(); bg, color = KEYS[int(green >= purple)]      # 몸 색과 덜 겹치는 배경
    base = Image.alpha_composite(Image.new('RGBA', im.size, bg), im).convert('RGB')
    if k.startswith('floor/'): return base, [base], f'Repaint Picture 1 ({what}) as a hand-painted tactical RPG ground texture seen straight from above: rich natural detail, warm natural colors, even lighting, low contrast so that characters stand out on it. Keep the same colors. The ground fills the whole picture, no objects, no border, no text.'
    return base, [base], f'Repaint Picture 1 ({what}) as a {STYLE}. Keep the same subject, silhouette, pose, equipment, viewpoint, size and position. Flat solid {color} background, no ground, no shadow, no text.'


def take(a):
    out = os.path.join(a.gen, 'take'); os.makedirs(out, exist_ok=True)
    for p in a.args: k, s = p.split('='); shutil.copy(os.path.join(a.gen, 'look', k, s + '.png'), os.path.join(out, k.replace('/', '-') + '.png'))
    print(f'{len(a.args)}장을 모았습니다:', out)


def pick(a):
    if not a.first or len(a.picks) != 3 or any(len(p) != 4 or not p.isdigit() for p in a.picks): sys.exit('첫 단과, 단마다 네 자리 번호 셋을 적어 주세요. 예: pick cav 1 3105 2210 0417')
    G = [Image.open(os.path.join(a.gen, f'{a.name}{a.first + r}', f'{MOVES[c]}-{s}.png')).convert('RGB') for r, p in enumerate(a.picks) for c, s in enumerate(p)]
    B = [ImageChops.difference(g, Image.new('RGB', g.size, g.getpixel((0, 0)))).convert('L').point(lambda v: 255 * (v > 40)).getbbox() for g in G]
    x0, y0 = [max(0, min(b[i] for b in B) - 24) for i in (0, 1)]; x1, y1 = [min(SIZE, max(b[i] for b in B) + 24) for i in (2, 3)]      # 여백이 넓으면 art-sheet.py 가 가는 다리를 무기로 보고 발을 잘못 잰다
    w, h = round((x1 - x0) * SHRINK), round((y1 - y0) * SHRINK); S = Image.new('RGB', (w * 4, h * 3))
    for n, g in enumerate(G): S.paste(g.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS), (n % 4 * w, n // 4 * h))
    f = os.path.join(a.gen, f'{a.name}{a.first}-sheet.png'); S.save(f)
    subprocess.run([sys.executable, os.path.join(HERE, 'art-sheet.py'), 'moves', f, a.name, str(a.first), '--out', a.art], check=True)


if __name__ == '__main__':
    A = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); A.add_argument('do', choices=['gen', 'pick', 'look', 'take']); A.add_argument('args', nargs='+')
    A.add_argument('--seeds', type=int, default=8, choices=range(1, 11), metavar='1~10'); A.add_argument('--style'); A.add_argument('--say', default=''); A.add_argument('--model', default='Qwen/Qwen-Image-Edit-2511')
    A.add_argument('--art', default=os.path.join(HERE, '..', 'art')); A.add_argument('--gen', default=os.path.join(HERE, '..', 'gen'))
    a = A.parse_args(); meta = json.load(open(os.path.join(a.art, 'meta.json')))
    if a.do in ('gen', 'pick'):
        a.name, a.first, a.picks = a.args[0], int(a.args[1]) if a.args[1:] and a.args[1].isdigit() else 0, a.args[2:]
        if a.name not in POSES or (a.args[1:] and a.first not in (1, 4, 7, 10)): sys.exit(f'이름은 {" ".join(POSES)}, 첫 단은 1 4 7 10 가운데 하나입니다.')
    {'gen': lambda: gen(a, meta), 'pick': lambda: pick(a), 'look': lambda: look(a, meta), 'take': lambda: take(a)}[a.do]()
