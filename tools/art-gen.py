#!/usr/bin/env python3
"""GPU 서버에서 전직 동작 그림을 뽑는다 (Qwen-Image-Edit-2511, Apache 2.0, VRAM 48GB 이상).
  python3 tools/art-gen.py gen  cav 1                  # 기병 1~3단: 자세 넷 × 후보 8장. 멈췄다 다시 해도 이어서 뽑는다
  python3 tools/art-gen.py gen  cav                    # 기병 1~12단 전부
  python3 tools/art-gen.py pick cav 1 3105 2210 0417   # gen/cav1~3.jpg 를 보고 단마다 걷기1·걷기2·치켜들기·휘두르기의 후보 번호
자세 견본은 그 단 → 같은 병종 → 보병 순서로 이미 있는 동작 그림에서 찾고, 없으면 글로만 시킨다.
필요: pip install torch transformers accelerate pillow opencv-python-headless numpy git+https://github.com/huggingface/diffusers
"""
import argparse, json, os, subprocess, sys, time
from PIL import Image, ImageChops, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
SIZE, UNIT, FOOT = 1024, 17, (450, 900)      # 그림 한 변, 게임 1칸 단위의 픽셀, 발 가운데 자리
SHRINK = 2 / 3      # 시트에 넣을 때: 몸 키가 기본 자세와 같은 340px 쯤이 된다
MOVES = ['w1', 'w2', 'up', 'hit']
GREEN = {'mage', 'priest', 'girl'}      # 보라·분홍 옷은 마젠타 배경과 섞인다
WALK = ['walking, wide step: front leg far forward with the heel down, back leg stretched behind', 'walking, passing step: legs close together, back knee lifted and bent']
STAFF = ['casting wind-up: feet planted, the staff raised high overhead in one hand', 'casting: leaning forward, arm fully extended, the staff thrust forward to the right']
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
    other = [] if name == 'cav' or (name == 'arc' and pose in ('up', 'hit')) else ['inf1']
    return next((k for k in [f'{name}{tier}', *same, *other] if pose in meta[k]['f']), None)


def gen(a, meta):
    import torch
    from diffusers import QwenImageEditPlusPipeline
    bg, color = ('#00ff00', 'pure green (#00FF00)') if a.name in GREEN else ('#ff00ff', 'pure magenta (#FF00FF)')
    tiers = range(a.first, a.first + 3) if a.first else range(1, 13)
    path = lambda t, p, s: os.path.join(a.gen, f'{a.name}{t}', f'{p}-{s}.png')
    todo = [(t, i, s) for t in tiers for i in range(4) for s in range(a.seeds) if not os.path.exists(path(t, MOVES[i], s))]
    if todo: pipe = QwenImageEditPlusPipeline.from_pretrained(a.model, torch_dtype=torch.bfloat16).to('cuda'); pipe.set_progress_bar_config(disable=True)
    t0 = time.time()
    for n, (t, i, s) in enumerate(todo, 1):
        pose = MOVES[i]; ref = pose_from(meta, a.name, t, pose); images = [place(a, meta, f'{a.name}{t}', 'idle', bg)]
        prompt = f'Redraw the character of Picture 1 in a new pose: {POSES[a.name][i]}. Keep exactly the same face, hair, costume, colors, weapon, body proportions, body size, ground level and painterly art style, facing right. The whole figure and the whole weapon stay inside the picture. Flat solid {color} background, no shadow, no text, no motion lines, no effects.'
        if ref:      # 흑백으로 넣어 견본의 옷 색이 옮지 않게 한다
            images.append(place(a, meta, ref, pose, '#808080').convert('L').convert('RGB')); prompt += ' Picture 2 shows only the body pose to copy; ignore its face, clothes and weapon.'
        with torch.inference_mode():
            im = pipe(image=images, prompt=prompt, negative_prompt=' ', true_cfg_scale=4.0, guidance_scale=1.0, num_inference_steps=40, height=SIZE, width=SIZE, generator=torch.manual_seed(s)).images[0]
        f = path(t, pose, s); os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f + '.tmp', 'PNG'); os.replace(f + '.tmp', f)
        print(f'{n}/{len(todo)} {a.name}{t} {pose}-{s}  남은 시간 약 {(time.time() - t0) / n * (len(todo) - n) / 60:.0f}분', flush=True)
    for t in tiers:      # 고르기 쉽게 한 장으로: 맨 왼쪽은 기본 자세, 줄은 자세, 칸은 후보 번호
        q = 320; S = Image.new('RGB', (q * (a.seeds + 1), q * 4)); d = ImageDraw.Draw(S)
        for i, p in enumerate(MOVES):
            S.paste(place(a, meta, f'{a.name}{t}', 'idle', bg).resize((q, q)), (0, i * q))
            for s in range(a.seeds): S.paste(Image.open(path(t, p, s)).resize((q, q)), ((s + 1) * q, i * q)); d.text(((s + 1) * q + 8, i * q + 4), f'{p} {s}', fill='black', font_size=28)
        S.save(os.path.join(a.gen, f'{a.name}{t}.jpg'), quality=90); print('후보 모음:', os.path.join(a.gen, f'{a.name}{t}.jpg'))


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
    A = argparse.ArgumentParser(); A.add_argument('do', choices=['gen', 'pick']); A.add_argument('name', choices=list(POSES)); A.add_argument('first', type=int, nargs='?', choices=[1, 4, 7, 10]); A.add_argument('picks', nargs='*')
    A.add_argument('--seeds', type=int, default=8, choices=range(1, 11), metavar='1~10'); A.add_argument('--model', default='Qwen/Qwen-Image-Edit-2511')
    A.add_argument('--art', default=os.path.join(HERE, '..', 'art')); A.add_argument('--gen', default=os.path.join(HERE, '..', 'gen'))
    a = A.parse_args()
    if a.do == 'pick': pick(a)
    else: gen(a, json.load(open(os.path.join(a.art, 'meta.json'))))
