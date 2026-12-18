# 검사 스크립트

[실행 명령](../README.md#scripts)과 [CI 실행 순서](../docs/validation/ci-gates.md)를 참고한다. 실패한 단계와 로그에 표시된 경로를 먼저 확인한다.

## 앱과 컴포넌트 구조

- [check-app-structure.mjs](check-app-structure.mjs)는 `src/app`에서 밑줄로 시작하는 폴더를 `_components`, `_hooks`, `_utils`, `_constants`, `_types`로 제한하고 `route.ts`가 `src/app/api/` 아래에 있는지 확인한다. 오류 경로의 폴더 이름이나 핸들러 위치를 수정한다. 형제 세그먼트 간 import와 Toaster 위치는 검사 범위 밖이다.
- [check-component-tier-shape.mjs](check-component-tier-shape.mjs)는 `src/ui/components`의 `ui`·`atoms` 아래에서 하위 폴더를 금지한다. `molecules`·`organisms`·`templates`는 전환기에 기존 컴포넌트 폴더와 직속 파일을 모두 허용한다. 직속 파일 오류가 나면 컴포넌트가 `PascalCase.tsx` 형식이고 테스트의 대상이 같은 폴더에 있는지 확인한다. ESLint는 기존 폴더명과 컴포넌트 파일명의 대응을 검사하고, 전환기에는 `atoms` 파일명에 kebab-case와 PascalCase를 모두 허용한다.
- [check-no-barrels.mjs](check-no-barrels.mjs)는 `src/` 아래의 `index.ts`·`index.tsx`를 찾는다. 전환기에는 `src/ui/components/{molecules,organisms,templates}/{Component}/`에서 `export { X, type Y } from "./{Component}";` 형태의 한 줄만 허용한다. `export *`, 다른 경로, 추가 문장이 있으면 실패한다. 배럴을 제거할 때는 소비자의 import도 정의 파일로 바꾼다.
- [no-same-tier-import.mjs](no-same-tier-import.mjs)는 ESLint에 연결된 규칙이다. `atoms`와 `templates`에서 상대 경로나 `@/`로 같은 계층을 가져오거나 재수출하면 실패한다. 동적 import도 문자열 경로면 검사한다. 테스트가 자기 대상을 참조하거나 전환기 배럴이 같은 이름의 파일을 재수출할 때는 예외다. 실패하면 실제 대상 경로와 계층을 확인한다. `molecules`·`organisms`의 같은 계층 조합은 허용되며 순환 의존은 별도로 검사한다.

## 짝 테스트와 기준 목록

[check-test-pairs.mjs](check-test-pairs.mjs)는 `src/`의 TypeScript 소스와 같은 폴더에서 `<target>.test.ts(x)` 또는 `<target>.integration.test.ts(x)`를 찾는다. 확장자를 뺀 이름이 정확히 일치해야 한다. 테스트 실행과 수집 여부는 별도로 확인한다.

- 선언 파일, `.spec`·`.contract.test`·`.smoke.test` 파일은 탐색에서 제외한다. `src/app`의 화면 특수 파일(`page`, `layout`, `loading`, `error`, `global-error`, `not-found`, `template`, `default`)과 `src/ui/components/ui/`의 원본에는 짝을 요구하지 않는다.
- 타입·단순 상수 선언과 import·export만 있는 파일은 구문 트리로 구분한다. 함수나 검증 로직이 들어가면 짝이 필요하다. `route.ts`와 `index.ts`는 재수출만 해도 검사 대상이다.

[기준 목록](test-pairs-baseline.json)은 기존 위반 경로를 기록하며 해소한 만큼 줄인다.

1. **신규**가 표시되면 짝 없는 소스에 테스트를 추가한다. 고아 테스트는 대상 파일을 이동하거나 이름을 바꿀 때 함께 옮겼는지 확인한다. 같은 이름의 `.ts`와 `.tsx`가 모두 있으면 대상이 중복되므로 이름을 구분한다.
2. **해소**가 표시되면 신규 위반을 먼저 해결한 뒤 `npm run check:test-pairs -- --update-baseline`으로 해소된 경로를 삭제한다. `npm run check:test-pairs`를 다시 실행해 현재 위반과 목록이 일치하는지 확인한다.
3. **기준 목록 증가**는 PR의 `--base` 검사에서 잡는다. 기준 브랜치에 없던 경로를 추가하거나 중복으로 적으면 전체 건수가 줄어도 실패한다. 새 경로를 목록에서 빼고 실제 짝을 복구한다. 비교용 JSON이 있으면 `--base-file <파일>`로도 확인할 수 있다. `--base`와 동시에 쓸 수 없다.

## 검사기 회귀 테스트

`npm run test:scripts`는 Node 테스트 러너로 `scripts/*.test.mjs`를 실행한다. 앱 구조, 컴포넌트 구조, ESLint, 짝 검사 중 실패한 테스트 이름과 입력 경로를 확인한다. 짝 검사기만 다시 실행할 때는 `npm run test:test-pairs`를 쓴다.

## Playwright 서버

Playwright는 `node scripts/e2e/server.mjs`로 테스트용 애플리케이션을 실행한다.
