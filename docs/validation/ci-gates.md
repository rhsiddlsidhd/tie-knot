# CI gates

## Pull request 게이트

`static.yml`과 `test.yml`은 수동으로도 실행할 수 있다. `static.yml`의 `build`는 수동 실행에서만 동작한다.

- `static.yml`에서 포맷, ESLint, 배럴·컴포넌트 구조와 짝 테스트 검사기 자체를 점검한다. TypeScript 검사 전에 Next.js 타입을 생성한다.
- `test.yml`의 Playwright core는 재시도 후에만 통과한 테스트도 실패로 처리한다.

Prettier의 관리 대상은 `npm run format`과 `npm run format:check`로 통일한다. 생성된 `.agents/`, 로컬 worktree와 테스트 산출물, 작업 기록 및 내보낸 디자인 원본은 `.prettierignore`에서 제외한다.

## 선택 검사

- `contract.yml`의 예약 시각은 월요일 03시(KST)다. 대상 경로와 필요한 secrets는 workflow에서 관리한다.
- `smoke.yml`은 저장소 변수 `SMOKE_BASE_URL`을 지정하지 않으면 테스트에 정의한 운영 URL을 사용한다.
- 실패 시 별도 job이 생성한 Issue에서 실행 링크를 확인한다. 포크 PR은 secrets와 쓰기 권한이 제한되므로 contract 결과를 Actions에서 직접 확인한다.

## 필수 체크 변경

- 새 검사는 `dev` 대상 PR에서 연속 10회 코드와 무관한 실패가 없으면 필수 체크에 추가한다.
- 코드와 무관한 실패가 반복되면 필수 체크에서 빼고 원인을 Issue로 등록한다. 검사 실행은 유지한다.

## 브랜치 보호

`dev`와 `main` 모두 최신 기준 브랜치 반영, 관리자 포함 적용, 선형 히스토리, 대화 해결을 요구하며 force-push와 삭제를 허용하지 않는다.

저장소 workflow의 `pull_request.branches`는 `dev`와 `main`을 모두 포함한다 — `main`으로 직접 PR하는 sync 등도 필수 체크가 정상적으로 생성된다.

브랜치 보호는 GitHub 저장소 설정이므로 문서만으로 강제되지 않는다. workflow job 이름을 바꾸거나 추가·삭제할 때는 `dev`와 `main`의 required status checks도 같은 변경에서 동기화하고, 새 PR에서 체크가 실제 생성되는지 확인한다.
