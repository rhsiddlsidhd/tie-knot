# CI gates

## Pull request 게이트

`static.yml`과 `test.yml`은 수동으로도 실행할 수 있다. `static.yml`의 `build`는 수동 실행에서만 동작한다.

- `static.yml`의 `lint` job은 `npm run format:check` → `npm run lint`(ESLint) → `npm run lint:barrels` → `npm run lint:component-shape` → `npm run lint:app-structure` → 짝 테스트 검사 → `npm run test:scripts` 순으로 실행한다. 마지막 단계는 검사기 자체의 회귀 테스트다.
- PR에서는 이벤트의 `pull_request.base.sha`를 `BASE_SHA`로 받아 `npm run check:test-pairs -- --base "$BASE_SHA"`를 실행한다. 기준 목록에 추가되거나 중복된 경로도 실패로 처리한다. 기준 커밋에 목록 자체가 없으면 증가 검사만 생략한다. 수동 실행은 `npm run check:test-pairs`로 현재 위반과 목록의 일치 여부만 확인한다. [실패 진단과 기준 목록 관리](../../scripts/README.md)를 참고한다.
- `tsc` job은 `npm run tsc`로 Next.js 타입을 먼저 생성한 뒤 TypeScript를 검사한다.
- `test.yml`은 Playwright core가 재시도 후에만 통과해도 실패로 처리한다. 실패한 실행의 `playwright-results` 아티팩트에 보고서와 테스트 결과가 7일 동안 보관된다.

포맷 검사에서 파일이 빠지면 `.prettierignore`를 확인한다. 생성된 `.agents/`, 공유 스킬 원본, 로컬 워크트리, 테스트 산출물과 작업 기록은 검사에서 제외된다.

## 선택 검사

- `contract.yml`의 월요일 03시(KST) 예약은 UTC 기준 일요일 18시로 표시된다. PR에서 실행이 보이지 않으면 workflow의 `paths`와 변경 경로를 대조한다.
- `smoke.yml`은 저장소 변수 `SMOKE_BASE_URL`을 지정하지 않으면 테스트에 정의한 운영 URL을 사용한다.
- 실패한 실행의 링크는 `notify` job이 만든 Issue에 남는다. 포크 PR은 secrets와 쓰기 권한이 제한돼 `contract.yml`의 `notify`가 실행되지 않으므로 Actions에서 직접 확인한다.

## 필수 체크 변경

- 새 검사는 `dev` 대상 PR에서 연속 10회 코드와 무관한 실패가 없으면 필수 체크에 추가한다.
- 코드와 무관한 실패가 반복되면 필수 체크에서 빼고 원인을 Issue로 등록한다. 검사 실행은 유지한다.

## 브랜치 보호

`dev`와 `main` 모두 최신 기준 브랜치 반영, 관리자 포함 적용, 선형 히스토리, 대화 해결을 요구하며 force-push와 삭제를 허용하지 않는다.

저장소 workflow의 `pull_request.branches`는 `dev`와 `main`을 모두 포함한다 — `main`으로 직접 PR하는 sync 등도 필수 체크가 정상적으로 생성된다.

브랜치 보호는 GitHub 저장소 설정이므로 문서만으로 강제되지 않는다. workflow job 이름을 바꾸거나 추가·삭제할 때는 `dev`와 `main`의 required status checks도 같은 변경에서 동기화하고, 새 PR에서 체크가 실제 생성되는지 확인한다.
