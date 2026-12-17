# 테스트 인프라

이 문서는 Vitest 실행 환경과 공유 자원의 제약을 설명한다. project의 정확한 include/exclude와 worker 값은 `vitest.config.ts`, 공개 명령은 `package.json`을 단일 소스로 삼는다.

## Vitest project

project는 계층이 아니라 실행 환경 단위다. 계층은 Unit(`unit`, `component`)과 Integration(`integration`, `integration-dom`)으로 묶인다. 계층 기준은 `docs/__test/README.md`를 따른다.

- `unit`: actions, core, 서버/순수 adapter, API 경계, 라우트 전용 `_utils/`의 `*.unit.test.ts`와 `tooling/`의 `*.unit.test.mjs`를 Node에서 실행한다.
- `component`: ui, app UI, 브라우저 adapter의 `*.component.test.ts(x)`를 jsdom에서 실행한다.
- `integration-dom`: ui, app UI 옆의 `*.integration.test.ts(x)`를 jsdom에서 실행한다. Hook·컴포넌트 → SWR → fetcher 연결을 MSW로 검증하며 MongoDB를 띄우지 않는다.
- `integration`: `test/integration/`의 `*.integration.test.ts(x)`로 actions/db/services/API와 DB를 관통하는 계약을 실행한다. 단일 replica set을 공유하므로 파일을 직렬 실행한다. jsdom이 필요한 파일은 `@vitest-environment jsdom`을 선언한다.

루트 설정은 `.env`를 읽지 않고 필요한 비밀값을 `test.env`의 테스트 전용 값으로 고정하며, Vite의 `resolve.tsconfigPaths`로 TypeScript alias를 해석한다. `server-only`는 테스트 전용 빈 shim으로 해석하되 제품 코드의 서버 경계는 변경하지 않는다.

## MongoDB

`test/support/setup/mongo-server.ts`의 global setup은 단일 노드 replica set을 하나 띄우고 `MONGO_TEST_URI`를 설정한다. replica set과 WiredTiger는 transaction을 실제 조건에 가깝게 검증하기 위한 제약이다. mongod 버전은 이 setup 파일에서 고정하며 운영 버전 변경 시 함께 검토한다.

여러 DB 테스트 파일이 같은 인스턴스를 공유하므로 integration은 파일을 순차 실행한다. 각 테스트의 `beforeEach`에서 `clearCollections`로 관련 상태를 비운다는 격리 전략은 이 순차 실행을 전제로 한다. DB project의 파일 병렬 실행을 켜면 한 파일의 정리가 다른 파일의 데이터를 지울 수 있다.

## TDD gate와 project 이름

`tooling/tdd-gate/core/resolver.mjs`의 `GATE_TIERS`는 이 설정의 project 이름을 읽는다. 이름이 어긋나면 gate는 오류 없이 꺼지므로 project 이름이나 접미사를 바꿀 때 함께 고친다. `resolver.unit.test.mjs`가 실제 `vitest.config.ts`로 이 회귀를 확인한다. MongoDB를 쓰는 `integration`은 편집할 때마다 실행하기에 무거워 gate에 넣지 않는다.

## 외부 네트워크 차단

모든 project는 `test/support/setup/block-network.ts`를 setup으로 불러온다. 이 setup은 Node 소켓 연결에서 loopback이 아닌 호스트를 차단한다. 제품 코드가 연결 오류를 잡아 처리해도 놓치지 않도록, 차단된 호스트가 있으면 해당 테스트의 `afterEach`에서 실패시킨다.

MSW가 처리한 요청은 소켓을 열지 않고 테스트용 MongoDB는 loopback이므로 영향을 받지 않는다. 실패하면 허용 목록을 늘리지 말고 MSW 또는 adapter 경계에서 요청을 대체한다. 실제 외부 API를 호출하는 contract 설정에는 이 setup을 넣지 않는다.

## E2E 서버와 상태 초기화

`scripts/e2e/server.mjs`는 replica set, fake 외부 서버, Next.js와 함께 `127.0.0.1:3197`에 test-only control server를 띄운다. `POST /reset`은 모든 collection을 비우고 기본 사용자와 상품을 다시 seed한다. `test/e2e/fixtures.ts`의 자동 fixture가 각 테스트 시작 전에 이를 호출하므로 spec은 `@playwright/test`가 아니라 `./fixtures`에서 `test`와 `expect`를 가져온다.

DB 하나를 공유하므로 worker는 로컬과 CI 모두 1개다. 기본 실행은 서버를 매번 새로 띄운다. 로컬 디버깅에서 재사용하려면 `node scripts/e2e/server.mjs`를 먼저 실행하고 `E2E_REUSE_SERVER=1`을 지정한다. 이때 `playwright.config.ts`의 `webServer.env` 값은 직접 넣어야 하며, CI에서는 이 변수를 무시한다.

## 공개 명령

- `npm run test:unit`: Node unit
- `npm run test:component`: jsdom unit
- `npm run test:integration`: `integration`과 `integration-dom`
- `npm test`: 전체 Vitest project
- `npm run test:e2e`: Playwright core 시나리오
- `npm run test:contract`: 실제 외부 API 응답 형식(별도 설정, `npm test`에 미포함)
- `npm run test:smoke`: 배포된 운영 앱 응답(별도 설정, `npm test`에 미포함)

`dbConnect()`는 연결 시점에 테스트 URI를 선택하고 검증해야 한다. 모듈 로드 시점에 DB 환경을 요구하면 MongoDB를 띄우지 않는 unit 테스트도 이 모듈을 그래프에 포함하는 것만으로 실패한다.

## jsdom

`test/support/setup/jsdom-polyfill.ts`는 렌더 cleanup과 jsdom에 없는 브라우저 API를 보완한다. 전역을 변경하므로 setup 진입점에서만 불러오고 `@test/support` 배럴에 export하지 않는다. 폴리필은 브라우저 환경 가드 안에 추가해 Node project를 오염시키지 않는다.

현재 Radix와 파일 입력 테스트에 필요한 Pointer Capture, `scrollIntoView`, `ResizeObserver`, `DataTransfer` 및 파일 목록 동작이 이 setup에 모여 있다. 새 폴리필은 실제 제품 의존성이 요구할 때만 추가한다.

## Factory와 지원 자산

- `test/support/factories/`는 도메인별 유효한 기본 입력을 제공한다.
- schema 필수 필드가 바뀌면 factory 한 곳에서 기본값을 갱신한다.
- `test/support/setup/`은 설정 전용, `test/support/db.ts`는 DB 격리 helper, `test/support/index.ts`는 테스트 코드용 공개 배럴이다.
- `test/support/`에는 테스트 파일을 두지 않는다.
