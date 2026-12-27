#!/usr/bin/env python3
"""tools/art-gen.py 를 GPU 없이 확인: 모델 자리에 기본 자세를 그대로 돌려주는 가짜를 넣고 뽑기 → 이어 뽑기 → 고르기까지."""
import json, os, runpy, shutil, sys, tempfile, types
from contextlib import nullcontext

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); TOOL = os.path.join(ROOT, 'tools', 'art-gen.py'); REFS = json.load(open(os.path.join(ROOT, 'tools', 'ref', 'meta.json'))); calls = []


class Fake:
    @classmethod
    def from_pretrained(cls, *a, **k): return cls()
    def to(self, d): return self
    def set_progress_bar_config(self, **k): pass
    def __call__(self, image, prompt, **k): assert ('no sword' in prompt) == ('sword' in k['negative_prompt']); calls.append((len(image), prompt)); return types.SimpleNamespace(images=[image[0].resize((k['width'], k['height']))])


sys.modules['torch'] = types.SimpleNamespace(bfloat16=0, inference_mode=nullcontext, manual_seed=int)
sys.modules['diffusers'] = types.SimpleNamespace(QwenImageEditPlusPipeline=Fake)
tmp = tempfile.mkdtemp(); art = os.path.join(tmp, 'art'); shutil.copytree(os.path.join(ROOT, 'art'), art); f = os.path.join(art, 'meta.json')
meta = json.load(open(f))      # 동작 그림이 아직 없는 때로 되돌려, 그림이 다 찬 뒤에도 같은 결과가 나오게 한다
for k in meta:
    if 'f' in meta[k] and k.rstrip('0123456789') not in ('inf', 'uni'): meta[k]['f'] = {'idle': meta[k]['f']['idle']}
json.dump(meta, open(f, 'w'))


def run(*a): sys.argv = [TOOL, *a, '--art', art, '--gen', os.path.join(tmp, 'gen')]; runpy.run_path(TOOL, run_name='__main__')


try:
    for name, refs in [('cav', 0), ('arc', 12), ('mage', 12), ('pike', 24), ('girl', 12)]:      # 견본이 붙어야 하는 장수: 기병은 없음, 궁병과 지팡이를 든 셋은 걷기만
        calls.clear(); run('gen', name, '10', '--seeds', '2'); assert len(calls) == 24, (name, len(calls)); assert sum(n == 2 for n, _ in calls) == refs, (name, calls)
        assert all(('Picture 2' in p) == (n == 2) for n, p in calls); assert os.path.exists(os.path.join(tmp, 'gen', name + '12.jpg'))
        os.remove(os.path.join(tmp, 'gen', name + '11', 'up-1.png')); calls.clear(); run('gen', name, '10', '--seeds', '2'); assert len(calls) == 1, '이어 뽑기'
        run('pick', name, '10', '0101', '1010', '0000'); m = json.load(open(f))
        for t in (10, 11, 12):
            q = m[f'{name}{t}']; idle, w1 = q['f']['idle'], q['f']['w1']; assert list(q['f']) == ['idle', 'w1', 'w2', 'up', 'hit'], (name, t, q)
            assert abs(w1[3] / w1[6] - idle[3] / idle[6]) < 2.5, (name, t, '기본 자세와 크기가 다름', idle, w1)
        print('ok', name)
    try: run('pick', 'cav', '1', '31', '2210', '0417'); raise AssertionError('잘못된 번호를 받아들임')
    except SystemExit as e: assert '네 자리' in str(e); print('ok 잘못된 번호')
    calls.clear(); run('look', 'mon/wolf', 'mon/gob*', 'house/inn', 'floor/town*', '--seeds', '2', '--say', 'EXTRA'); n = sum(1 for k in REFS if k == 'mon/wolf' or k.startswith(('mon/gob', 'floor/town')) or k == 'house/inn')
    assert len(calls) == n * 2 and all(p.endswith('EXTRA') for _, p in calls); assert all(c == 1 for c, _ in calls), '화풍 견본은 --style 을 줄 때만'
    assert 'magenta' in next(p for _, p in calls if 'goblin with a dagger' in p) and 'pure green' in next(p for _, p in calls if 'goblin shaman' in p), '배경색 고르기'
    calls.clear(); run('look', 'char/inf1', 'char/mage12', '--seeds', '2'); assert len(calls) == 4 and ['magenta' in p for _, p in calls] == [True, True, False, False] and all('Three heads tall' in p for _, p in calls), '전직 모습 다시 디자인'
    calls.clear(); run('look', 'house/inn', '--seeds', '3', '--style', os.path.join(tmp, 'gen', 'look', 'mon', 'wolf', '0.png')); assert [c for c, _ in calls] == [2], '화풍 견본을 준 이어 뽑기'
    run('take', 'mon/wolf=1', 'house/inn=2'); assert sorted(os.listdir(os.path.join(tmp, 'gen', 'take'))) == ['house-inn.png', 'mon-wolf.png']; print('ok 디자인')
finally: shutil.rmtree(tmp)
