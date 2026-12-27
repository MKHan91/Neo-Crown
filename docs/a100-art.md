# A100 서버에서 게임 그림 뽑기: Claude Code 작업 지시서

이 문서는 GPU 서버에서 이 레포를 연 Claude Code에게 주는 지시서다. 목표는 캐릭터 동작, 몬스터, 마을, 바닥 그림을 Qwen-Image-Edit-2511로 뽑아 게임에 넣고 push하는 것이다. Gemini는 쓰지 않는다.

한 단계를 마칠 때마다 맨 아래 "진행 상황"을 고쳐 커밋한다. 새 대화로 이어받으면 거기서부터 계속한다.

## 지금 할 일: 캐릭터 디자인부터 새로 (사용자 결정, 2026-12-27)

아래 1~4단계보다 이 절이 먼저다. 사용자가 캐릭터 디자인과 움직임을 새로 하기로 했다. 돌고 있는 동작 뽑기는 멈춘다. 이미 뽑은 후보는 지우지 않는다.

**화풍:** 3등신, 또렷한 어두운 외곽선, 두 단계 셀 음영, 촘촘한 도트와 일러스트의 중간, 햇빛 드는 따뜻한 색, 윤곽만으로 병종을 알아볼 수 있는 모습. 도구의 `STYLE`에 들어 있다. 다른 게임의 이름, 캐릭터, 화면 캡처를 프롬프트나 견본에 넣지 않는다.

1. 보병의 가장 수수한 모습과 가장 화려한 모습을 함께 뽑아 화풍이 양쪽에서 통하는지 본다. **후보 모음을 보여 주고 사용자의 답을 기다린다.**
   ```sh
   python3 tools/art-gen.py look char/inf1 char/inf12 --seeds 4      # gen/look-char-inf1.jpg
   ```
2. 정해지면 보병 1단 한 명으로 동작을 만든다: 걷기 4장(왼발, 모임, 오른발, 모임), 공격 5장(준비, 치켜들기, 휘두르는 중, 맞는 순간, 돌아오기), 맞기 1장. 도구와 게임은 아직 네 자세만 안다. 사용자가 클로드 대화에서 도구를 고쳐 올릴 때까지 기다린다.
3. 한 명이 게임에서 자연스러우면 나머지 병종과 단으로 넓힌다.

**시점은 정해졌다(2026-12-27):** 전투만 사선 시점이고(`src/05c_iso.js`, 땅과 절벽은 코드가 그린다), 마을과 필드는 지금처럼 위에서 본다. 그래서 건물과 바닥(3·4단계)은 지금 밑그림 각도 그대로 뽑으면 된다. 몬스터(2단계)와 건물·바닥은 캐릭터 화풍이 정해진 다음에 한다.

## 지킬 것

- **사용자 확인을 받고 넘어갈 곳은 세 군데다.** ① 마법사 1~3단 첫 결과 ② 몬스터 세 마리의 화풍 ③ 여관 한 채의 화풍. 후보 모음 그림의 경로와 네가 고른 번호, 고른 이유를 짧게 알리고 답을 기다린다. 나머지 후보는 직접 보고 고른다.
- **그림을 고를 때는 반드시 후보 모음 jpg를 열어서 본다.** 안 보고 번호를 정하지 않는다. 작아서 판단이 안 되면 원본 png를 연다.
- **push는 묻지 말고 한다.** 작성자는 MKHan91 하나만 나와야 한다. 커밋 메시지에 Co-Authored-By를 넣지 않는다(`.claude/settings.json`에도 꺼 두었다).
- **push 전에 `git pull --rebase origin main`.** 다른 대화도 이 레포에 push한다. `art/` 그림이 겹치면 덮어쓰지 말고 사용자에게 어느 쪽을 쓸지 묻는다.
- **지금 `art/`의 그림으로 모델을 학습하지 않는다.** Gemini로 만든 그림이고, 구글 약관이 생성물을 모델 개발에 쓰는 것을 금지한다. 입력 그림으로 넣는 것은 지금 도구가 하는 대로 한다.
- **공용 서버일 수 있다.** `nvidia-smi`로 빈 카드를 골라 `CUDA_VISIBLE_DEVICES`로 지정한다. 남의 프로세스는 건드리지 않는다. 빈 카드가 없으면 사용자에게 알린다.
- **그림은 모두 `tools/art-gen.py` 한 가지 방법으로 뽑는다(사용자 결정, 2026-12-27).** 순서는 직업별 1~12단 → 몬스터 → 마을 사람(NPC) → 마을이다. 섞여 나온 무기, 그림자, 빛 효과는 제외어로 막는다. 단계마다 첫 결과에서 문제가 보이면 전부 돌리기 전에 도구를 고친다.
- **뽑은 그림은 GitHub에 올리지 않는다(사용자 결정, 2026-12-27. 용량 때문).** 후보는 서버의 `gen/`에만 두고, 사용자가 지우라고 할 때까지 지우지 않는다. `art-candidates/`에는 처음 올린 12장만 있고 더 넣지 않는다. 게임이 읽는 첫 화면 그림 셋(`art/title/`)은 사용자가 승인해 올렸다.

## 준비

데이터 디렉토리(`$DATA`)는 사용자가 알려 준다. 여유 공간이 100GB쯤 있는지 `df -h`로 확인한다. 모델이 약 58GB다.

```sh
export DATA=<데이터 디렉토리>
mkdir -p $DATA/hf $DATA/gen
export HF_HOME=$DATA/hf PIP_CACHE_DIR=$DATA/pip      # 새 셸마다 필요하다
python3 -m venv $DATA/venv && . $DATA/venv/bin/activate
ln -s $DATA/gen gen                                  # 레포 맨 위에서. gen 이 이미 있으면 내용을 옮기고 지운 뒤에
pip install torch torchvision transformers accelerate pillow opencv-python-headless numpy git+https://github.com/huggingface/diffusers
git config user.name MKHan91
git config user.email 35263213+MKHan91@users.noreply.github.com
python3 test/art-gen.py                              # GPU 없이 도구가 도는지 확인. ok 가 일곱 줄 나온다
npm install && npx playwright install chromium       # 게임 테스트용
```

- `torch.cuda.is_available()`이 거짓이면 서버의 CUDA 드라이버에 맞는 torch를 다시 깐다.
- Playwright 크로미움이 시스템 라이브러리 때문에 안 뜨고 sudo도 없으면, 게임 테스트를 못 했다고 사용자에게 분명히 말한다.
- `git push --dry-run`으로 GitHub 인증을 미리 확인한다. 안 되면 사용자에게 로그인을 부탁한다. 토큰을 채팅에 붙여 달라고 하지 않는다.

뽑는 명령은 오래 걸린다. `tmux`나 `nohup`으로 띄우고 로그를 본다. 이미 있는 후보는 건너뛰므로 끊기면 같은 명령을 다시 실행한다. 먼저 `--seeds 1`로 한 번 돌려 메모리와 장당 시간을 확인한다.

## 1단계: 캐릭터 동작

이름은 `mage priest girl arc pike cav`, 첫 단은 `1 4 7 10`이다. 보병은 끝났고 창병은 4단부터다.

```sh
python3 tools/art-gen.py gen mage 1                      # gen/mage1.jpg ~ mage3.jpg
python3 tools/art-gen.py pick mage 1 3105 2210 0417      # 단마다 걷기1·걷기2·치켜들기·휘두르기의 후보 번호
sh build.sh
```

고르는 기준:
1. 얼굴, 머리, 옷, 무기가 맨 왼쪽 기본 자세와 같다.
2. 자세 견본의 칼이나 방패가 섞이지 않았다.
3. 몸 크기와 발 높이가 기본 자세와 비슷하고, 무기가 잘리지 않았다.
4. 걷기 두 장의 다리 모양이 서로 다르다.
5. 배경이 한 가지 색이고 그림자가 없다.

쓸 만한 후보가 없으면 그 자세의 png를 지우고 `POSES`의 문장을 고치거나, `pose_from`이 그 병종에 견본을 주지 않게 하거나, `--seeds 10`으로 늘린다.

`pick` 다음에는 `art/<이름><단>.webp`를 열어 다리나 무기가 잘리지 않았는지 본다.

순서: 마법사 1 → **사용자 확인 ①** → 마법사·신관·리에나 나머지 → 궁병 → 창병 4·7·10 → 기병. 기병은 동작 견본이 없으면 글로만 시키므로 가장 어렵다. 시작하기 전에 `git pull`을 해서 다른 대화가 기병 동작을 넣었는지 본다. 있으면 도구가 저절로 견본으로 쓴다.

## 2단계: 몬스터와 보스 (40종)

`tools/ref/`에 있는 지금 게임 그림을 밑그림으로 깔고 일러스트로 다시 칠한다.

```sh
python3 tools/art-gen.py look mon/wolf mon/gobS mon/gobchief --seeds 2      # gen/look-mon-wolf.jpg
python3 tools/art-gen.py look mon --seeds 2                                 # 확인 ② 뒤에 전부
python3 tools/art-gen.py take mon/wolf=0 mon/gobS=1                         # 고른 것을 gen/take/ 로
```

- 세 마리를 뽑고 **사용자 확인 ②**를 받은 뒤 전부 돌린다.
- `--say 'darker and more menacing'`처럼 영어로 덧붙일 수 있다.
- 화풍 견본(`--style`)은 처음에는 쓰지 않는다. 마법사에게 보병 견본을 줬더니 칼과 방패가 옮았다. 몬스터끼리 화풍이 눈에 띄게 다를 때만, 고른 그림을 `--style`로 주고 견본 속 물건이 옮지 않는지 본다.
- 말이나 `--style`을 바꿔 앞의 세 마리도 다시 뽑으려면 `gen/look/mon/<이름>` 폴더를 지운다.
- 심연의 몬스터 일곱(`ab…`)은 흑철 몬스터 그림에 색만 입히므로 뽑지 않는다.
- 게임에 몬스터가 새로 생겼으면 `node tools/art-ref.js`가 빠진 이름을 알려 준다. `SAY`에 영어 설명을 더하고 다시 실행한다.

고르는 기준: 무엇인지 한눈에 보이고, 밑그림과 자세·크기·자리가 같고, 아군 그림(`art/inf5.webp`)과 나란히 놓아도 어색하지 않다.

## 3단계: 마을 (건물 5채, 사람 9명)

```sh
python3 tools/art-gen.py look npc --seeds 2
python3 tools/art-gen.py look house/inn --seeds 2
python3 tools/art-gen.py look house --seeds 2          # 확인 ③ 뒤에
```

여관을 뽑고 **사용자 확인 ③**을 받은 뒤 나머지를 돌린다. 굴뚝, 깃대, 창문 자리가 밑그림과 같아야 한다. 연기·깃발·불빛은 게임이 `HFX`의 좌표에 따로 그린다.

## 4단계: 사물 30개, 바닥 19종

```sh
python3 tools/art-gen.py look obj --seeds 2
python3 tools/art-gen.py look floor --seeds 2
```

바닥은 무늬가 약하고 밝기가 고른 것을 고른다. 그 위의 캐릭터가 잘 보여야 한다. 한 장이 게임의 여덟 칸 × 여덟 칸이다.

## 게임에 넣기

1단계는 `pick`과 `build.sh`로 끝난다. **2~4단계 그림을 게임이 읽는 기능은 아직 없다.** 2단계 그림을 고른 뒤에 만든다.

- 지금 코드 그림이 나오는 곳: 몬스터 `softMon`, 마을 사람 `softNpc`(`src/02c_softmon.js`), 건물과 사물 `softObj`, 바닥 `bakeGroundSoft`(`src/02d_softobj.js`).
- 아군 그림이 하는 방식을 따른다: `src/02f_art.js`의 `artFetch`, `artSprite`, `artPose`. 그림이 아직 안 왔으면 지금의 코드 그림을 그대로 보여 준다.
- 크기와 발 자리: `tools/ref/meta.json`의 `[px, x, y, 설명]`. 1024px 그림에서 게임 1px의 크기와 발밑 가운데의 좌표다.
- 배경 지우기는 `tools/art-sheet.py`의 `key_out`을 쓴다. 게임에 넣을 때는 화면에 나오는 크기에 맞게 줄여 webp로 저장한다.
- 빌드는 `tools/art-embed.js`가 `art/meta.json`에 있는 그림만 옮긴다. 새 그림도 거치게 한다.
- 몬스터는 한 장을 기울이고 흔들어 움직인다. 코드 그림의 상태(`idle walk atk cast hurt`)를 모두 받아야 한다. `tint`가 있는 심연 몬스터도 확인한다.
- 바닥은 이어 붙였을 때 이음매가 보이지 않게 가장자리를 다듬고, `bakeGroundSoft`의 둥근 경계 모양은 그대로 둔다.
- 그림마다 화면에서 필요할 때 내려받는다. 처음 화면이 늦어지면 안 된다.

## 묶음마다 확인하고 올리기

```sh
sh build.sh && npm test && python3 test/art-gen.py
git add -A && git status --short      # gen 이 없는지 본다
git commit -m "<무엇을 바꿨는지 한국어로>"
git pull --rebase origin main && git push origin HEAD:main
```

- rebase로 새 커밋이 들어왔으면 `sh build.sh`를 다시 하고 테스트한 뒤 push한다.
- 테스트가 찍은 `test/out/`의 화면을 열어, 새 그림이 제 크기와 자리에 나오는지 본다.
- `README.md`의 그림 설명(어떤 그림을 무엇으로 만들었는지)도 같이 고친다.

## 진행 상황

- [x] 준비
- [ ] 새 디자인: 보병 1단과 12단 후보 (사용자 확인)
- [ ] 새 디자인: 보병 1단 동작 10장, 게임에서 확인
- [ ] 1단계: 마법사 1~3단 (확인 ①). 새 디자인으로 바꾸기로 해서 멈춤. 예전 디자인에서 알아낸 것:
  - 보병 견본을 그대로 주면 지팡이 대신 칼과 방패를 든다. 그래서 마법사·신관·리에나는 걷기만 보병 견본을 쓰고, 치켜들기와 휘두르기는 글로만 시킨다. 도구에 넣어 두었다.
  - 걷기에서 왼팔에 보병의 짧은 소매와 보호대가 섞이는 후보가 있다. 고를 때 본다.
  - A100 80GB에서 메모리 59GB, 견본이 있는 그림은 장당 2분 40초, 없는 그림은 1분 반쯤 걸린다.
  - 후보 원본(`gen/`)은 뽑은 서버에만 있다. 다른 서버에서 이어받으면 준비부터 하고, 아직 고르지 않은 후보는 다시 뽑는다.
- [ ] 1단계: 마법사 4~12, 신관, 리에나, 궁병, 창병 4~12, 기병
- [ ] 2단계: 세 마리 화풍 (확인 ②)
- [ ] 2단계: 몬스터 40종 고르기, 게임이 읽는 기능, 넣기
- [ ] 3단계: 여관 (확인 ③), 건물, 마을 사람 넣기
- [ ] 4단계: 사물, 바닥 넣기
