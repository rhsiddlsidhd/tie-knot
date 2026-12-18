# CI gates

## Pull request 게이트

`dev`와 `main`을 대상으로 하는 PR의 필수 체크는 다음 다섯 가지다. 두 workflow 모두 수동으로 실행할 수 있다.

| Workflow     | 체크          | 책임                                                                      |
| ------------ | ------------- | ------------------------------------------------------------------------- |
| `static.yml` | `lint`        | Prettier, ESLint, 배럴·컴포넌트 구조, 짝 테스트 검사와 검사기 자체 테스트 |
| `static.yml` | `tsc`         | Next.js 타입 생성과 TypeScript 검사                                       |
| `test.yml`   | `unit`        | Node와 jsdom 단위 테스트                                                  |
| `test.yml`   | `integration` | MongoDB와 브라우저 데이터 흐름 통합 테스트                                |
| `test.yml`   | `e2e`         | Playwright core. 재시도 후에만 통과한 테스트도 실패 처리                  |

기존 `static` 취합 job은 제거했다. `build`는 `static.yml` 수동 실행 시에만 수행한다.

Prettier의 관리 대상은 `npm run format`과 `npm run format:check`로 통일한다. 생성된 `.agents/`, 로컬 worktree와 테스트 산출물, 작업 기록 및 내보낸 디자인 원본은 `.prettierignore`에서 제외한다.

## 선택 검사

- `contract.yml`은 매주 월요일 03시(KST), 수동 실행, 외부 연동 경로 변경 PR에서 실행한다. 경로와 필요한 secrets는 workflow에서 관리한다.
- `smoke.yml`은 Production 배포 성공과 수동 실행 시 운영 앱을 확인한다. 저장소 변수 `SMOKE_BASE_URL`을 지정하지 않으면 테스트에 정의한 운영 URL을 사용한다.
- 두 검사 모두 실패하면 별도 job이 실행 링크를 담은 Issue를 만든다. 포크 PR은 secrets와 쓰기 권한이 제한되어 contract 실패를 Actions 결과에서 확인한다.

## 필수 체크 변경

- 새 검사는 `dev` 대상 PR에서 연속 10회 코드와 무관한 실패가 없으면 필수 체크에 추가한다.
- 코드와 무관한 실패가 반복되면 필수 체크에서 빼고 원인을 Issue로 등록한다. 검사 실행은 유지한다.

## 브랜치 보호

`dev`와 `main` 모두 최신 기준 브랜치 반영, 관리자 포함 적용, 선형 히스토리, 대화 해결을 요구하며 force-push와 삭제를 허용하지 않는다.

저장소 workflow의 `pull_request.branches`는 `dev`와 `main`을 모두 포함한다 — `main`으로 직접 PR하는 sync 등도 필수 체크가 정상적으로 생성된다.

브랜치 보호는 GitHub 저장소 설정이므로 문서만으로 강제되지 않는다. workflow job 이름을 바꾸거나 추가·삭제할 때는 `dev`와 `main`의 required status checks도 같은 변경에서 동기화하고, 새 PR에서 체크가 실제 생성되는지 확인한다.
