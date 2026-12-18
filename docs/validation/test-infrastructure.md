# 테스트 인프라

이 문서는 Vitest 실행 환경과 공유 자원의 제약을 설명한다. project의 정확한 include/exclude와 worker 값은 `vitest.config.ts`, 공개 명령은 `package.json`을 단일 소스로 삼는다.

루트 설정은 `.env`를 읽지 않고 필요한 비밀값을 `test.env`의 테스트 전용 값으로 고정하며, Vite의 `resolve.tsconfigPaths`로 TypeScript alias를 해석한다. `server-only`는 테스트 전용 빈 shim으로 해석하되 제품 코드의 서버 경계는 변경하지 않는다.

## MongoDB

`test/support/setup/mongo-server.ts`의 global setup은 `integration-db`에서만 단일 노드 replica set을 하나 띄우고 `MONGO_TEST_URI`를 설정한다. replica set과 WiredTiger는 transaction을 실제 조건에 가깝게 검증하기 위한 제약이다. mongod 버전은 이 setup 파일에서 고정하며 운영 버전 변경 시 함께 검토한다.

두 unit project의 `setup/block-mongo.ts`는 URI 주입 여부와 무관하게 Mongoose와 직접 사용하는 MongoDB 드라이버의 연결을 차단한다.

여러 파일이 같은 DB를 공유하므로 파일을 순차 실행한다. 각 테스트의 `beforeEach`에서 `clearCollections`로 데이터를 비울 때 병렬로 실행 중인 다른 파일의 데이터까지 지울 수 있기 때문이다.

## 짝 테스트 검사

`npm run check:test-pairs`는 소스와 테스트의 위치·파일명을 검사한다. Vitest의 수집 여부와 테스트 실행 결과는 별도로 확인한다. 검사기 자체는 `npm run test:test-pairs`로 임시 디렉터리에서 검증한다.

## 외부 네트워크 차단

기본 네 project는 `test/support/setup/block-network.ts`를 setup으로 불러온다. 이 setup은 Node 소켓 연결에서 loopback이 아닌 호스트를 차단한다. 제품 코드가 연결 오류를 잡아 처리해도 놓치지 않도록, 차단된 호스트가 있으면 해당 테스트의 `afterEach`에서 실패시킨다.

MSW가 처리한 요청은 소켓을 열지 않고 테스트용 MongoDB는 loopback이므로 영향을 받지 않는다.

## E2E 서버와 상태 초기화

`scripts/e2e/server.mjs`는 replica set, fake 외부 서버, Next.js와 함께 `127.0.0.1:3197`에 test-only control server를 띄운다. `POST /reset`은 모든 collection을 비우고 기본 사용자와 상품을 다시 seed한다. `test/e2e/fixtures.ts`의 자동 fixture가 각 테스트 시작 전에 이를 호출하므로 spec은 `@playwright/test`가 아니라 `./fixtures`에서 `test`와 `expect`를 가져온다.

DB 하나를 공유하므로 worker는 로컬과 CI 모두 1개다. 기본 실행은 서버를 매번 새로 띄운다. 로컬 디버깅에서 재사용하려면 `node scripts/e2e/server.mjs`를 먼저 실행하고 `E2E_REUSE_SERVER=1`을 지정한다. 이때 `playwright.config.ts`의 `webServer.env` 값은 직접 넣어야 하며, CI에서는 이 변수를 무시한다.

## 공개 명령

- `npm run test:unit`은 `unit-node`와 `unit-jsdom`을 실행한다.
- `npm run test:integration`은 `integration-db`와 `integration-dom`을 실행한다.
- `npm test`는 위 네 project를 모두 실행한다.
- `npm run test:e2e`: Playwright core 시나리오
- `npm run test:contract`: 실제 외부 API 응답 형식
- `npm run test:smoke`: 배포된 운영 앱 응답

`dbConnect()`는 연결 시점에 테스트 URI를 선택하고 검증해야 한다. 모듈 로드 시점에 DB 환경을 요구하면 MongoDB를 띄우지 않는 unit 테스트도 이 모듈을 그래프에 포함하는 것만으로 실패한다.

## jsdom

`integration-dom`은 `test/support/setup/integration-dom.ts`에서 MSW를 시작하고 매 테스트 후 핸들러를 초기화한다. 처리되지 않은 요청은 앱이 오류를 흡수해도 실패한다. `@test/support/browser`에서 `server`를 가져와 `beforeEach`에서 응답을 등록하고, `TestSWR`로 렌더를 감싸 테스트마다 새 캐시를 사용한다.

`test/support/setup/jsdom-polyfill.ts`는 렌더 cleanup과 jsdom에 없는 브라우저 API를 보완한다. 전역을 변경하므로 setup 진입점에서만 불러오고 `@test/support` 배럴에 export하지 않는다. 폴리필은 브라우저 환경 가드 안에 추가해 Node project를 오염시키지 않는다.

현재 Radix와 파일 입력 테스트에 필요한 Pointer Capture, `scrollIntoView`, `ResizeObserver`, `DataTransfer` 및 파일 목록 동작이 이 setup에 모여 있다. 새 폴리필은 실제 제품 의존성이 요구할 때만 추가한다.

## Factory와 지원 자산

- `test/support/factories/`는 도메인별 유효한 기본 입력을 제공한다.
- schema 필수 필드가 바뀌면 factory 한 곳에서 기본값을 갱신한다.
