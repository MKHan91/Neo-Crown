# NeoCrown 작업 규칙

## 순서

일 하나를 이슈 하나, PR 하나, 코드 리뷰 하나, 커밋 하나로 묶는다. `main`에는 PR을 거친 것만 넣는다.

1. **pull**: `git pull`로 최신을 받는다.
2. **코드 리뷰**: 새로 받은 변경과 이번에 손댈 코드를 읽고 버그를 찾는다.
3. **이슈 등록**: 이번에 할 일과 리뷰에서 찾은 버그를 올린다.
4. **수정**: 이슈마다 `main`에서 가지를 새로 따서 고친다. 가지 이름은 `issue-번호`.
5. **PR**: 가지를 push하고 PR을 연다.
6. **다시 코드 리뷰**: PR에서 바뀐 곳을 읽고 그 PR에 리뷰를 남긴다. 이번에 생긴 버그는 같은 가지에서 고치고, 전부터 있던 버그는 새 이슈로 올린다.
7. **테스트**: `npm test`가 모두 통과해야 한다. 통과한 뒤에 코드를 또 고쳤으면 다시 돌린다.
8. **합치기**: 그사이 `main`이 바뀌었으면 받아서 다시 테스트하고, 커밋 하나로 줄여 합친다.
9. **완료**: 이슈에 댓글을 달고 닫는다.

## 이슈

게임에서 고칠 것이 나오면 GitHub 이슈로 올리고, 해결하면 완료로 닫는다. 이슈와 댓글은 한국어로 쓴다. 저장소가 공개라서 누구나 읽으므로 토큰, 서버 주소, 개인 정보는 적지 않는다.

1. 고치기 전에 열린 이슈를 보고(`gh issue list`), 같은 것이 없으면 새로 올린다. 고칠 것 하나에 이슈 하나.
   - 제목: 게임에서 겪는 일을 한 문장으로.
   - 본문: **증상**, **원인**, **할 일**(체크 목록).
   - 라벨: 잘못된 것은 `bug`, 바꾸거나 더하는 것은 `enhancement`.
   - `gh issue create --title "제목" --body-file 본문.md --label bug`
2. 커밋 제목 끝에 이슈 번호를 단다. 예: `들판 지도를 매끈하게 그림 (#2)`
3. PR을 `main`에 합친 다음, 고친 내용과 확인하지 못한 것을 댓글로 적고 닫는다. 덜 고쳤으면 닫지 않는다.
   - `gh issue close 2 --reason completed --comment "댓글"`

## PR과 코드 리뷰

1. PR 하나에 이슈 하나만 담는다. 제목에는 커밋 제목처럼 무엇을 했는지 쓰고, 본문에는 이슈 번호, **바꾼 것**, **확인한 것**, **확인하지 못한 것**을 적는다.
   - `gh pr create --base main --head issue-2 --title "제목 (#2)" --body-file 본문.md`
2. 리뷰에는 무엇을 읽었는지, 찾은 버그가 어느 파일의 몇째 줄에 있는지, 어떻게 했는지를 적는다. 찾은 것이 없으면 없다고 적는다. 읽지 않고 남기지 않는다.
   - `gh pr review 3 --comment --body-file 리뷰.md` (자기 PR은 승인할 수 없어 의견으로 남긴다)
3. 합칠 때는 가지의 커밋을 하나로 줄여 그 커밋을 그대로 `main`에 넣는다. `gh pr merge`나 웹의 합치기 단추는 커밋 작성자를 프로필 이름으로 바꾸므로 쓰지 않는다.

   ```sh
   git switch issue-2
   git pull --no-rebase --no-edit origin main    # 빼먹으면 그사이 main에 올라온 것이 되돌려진다
   git reset --soft origin/main && git commit -m "제목 (#2)"
   git log -1 --format='%an, %cn'                # 둘 다 MKHan91이어야 한다
   git push --force-with-lease origin issue-2    # PR의 커밋도 같은 것으로 맞춘다
   git push origin issue-2:main                  # PR이 저절로 합쳐짐으로 바뀐다
   gh pr view 3 --json state                     # MERGED인지 본 다음 가지를 지운다
   git switch main && git pull --ff-only && git branch -D issue-2 && git push origin --delete issue-2
   ```

   `main`에 넣는 push가 거절되면 그사이 다른 것이 올라온 것이다. 강제로 올리지 말고 pull부터 다시 한다.

## `gh`가 막힐 때

`gh issue`나 `gh pr`이 GraphQL 오류로 막히는 곳(클라우드 세션)에서는 `gh api repos/MKHan91/Neo-Crown/issues`와 `gh api repos/MKHan91/Neo-Crown/pulls`를 쓴다. `gh`가 없거나 로그인되어 있지 않으면 사용자에게 `gh auth login`을 부탁하고, 올리지 못한 이슈와 PR의 내용은 답변에 적는다.
