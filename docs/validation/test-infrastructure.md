# 테스트 인프라

[Vitest 설정](../../vitest.config.ts)은 `test.env`에 테스트 전용 비밀값을 고정하고 Vite의 `resolve.tsconfigPaths`로 TypeScript 별칭을 해석한다. `server-only`는 테스트에서만 빈 모듈로 대체된다. 실행 명령은 [루트 README](../../README.md#scripts)에 정리돼 있다.

## MongoDB

`test/support/setup/mongo-server.ts`가 `MONGO_TEST_URI`에 단일 노드 replica set의 주소를 넣는다. standalone에서는 트랜잭션을 시작할 수 없고, 트랜잭션에 필요한 저널링은 WiredTiger가 제공한다. 패키지 업데이트로 테스트 DB 버전이 바뀌지 않도록 mongod 버전은 이 파일에 고정돼 있다.

`integration-db`가 파일을 직렬로 실행하는 이유는 DB를 공유하기 때문이다. 한 파일의 `beforeEach`가 `clearCollections`를 호출하면 병렬 실행 중인 다른 파일의 데이터까지 지울 수 있다.

연결 오류는 발생 지점에 따라 원인이 다르다.

- `dbConnect()`는 실제 연결 직전에 URI를 결정한다. 모듈을 불러올 때 검사하면 DB를 쓰지 않는 테스트도 import만으로 실패한다. Vitest에서 `MONGO_TEST_URI`가 없다는 오류가 나면 `globalSetup` 실행 여부를 확인한다.
- `setup/block-mongo.ts`에서 거부된 연결은 URI를 주입해도 실패한다. Mongoose가 별도 버전의 드라이버를 포함할 수 있어 Mongoose 내부와 독립 MongoDB 드라이버 양쪽의 연결을 차단한다.

## 짝 테스트 검사와 실행 결과

`npm run check:test-pairs`가 통과해도 Vitest에서 테스트가 수집되지 않을 수 있다. 검사기는 경로와 파일명만 비교하므로 수집 누락은 해당 project의 `include`와 `exclude`에서 확인한다. `npm run test:scripts`는 임시 디렉터리에서 실행하는 짝 검사기 테스트를 포함해 스크립트 전체를 검증한다.

## 외부 네트워크 차단

`test/support/setup/block-network.ts`는 Node 소켓에서 loopback 이외의 호스트로 향하는 연결을 차단한다. 제품 코드가 연결 오류를 처리해도 `afterEach`가 차단 기록을 보고 테스트를 실패시킨다. MSW가 처리한 요청은 소켓을 열지 않고 테스트용 MongoDB는 loopback을 사용한다.

## E2E 서버와 상태 초기화

`scripts/e2e/server.mjs`는 replica set, 외부 서비스 대역, Next.js와 함께 `127.0.0.1:3197`에 제어 서버를 띄운다. `POST /reset`을 호출하고 204 응답을 확인하는 자동 fixture는 [test/e2e/fixtures.ts](../../test/e2e/fixtures.ts)의 `test`에 연결돼 있다. Playwright 기본 `test`로 실행하면 이 초기화가 빠진다.

기본 실행은 서버를 매번 새로 띄운다. 로컬 디버깅에서 재사용하려면 `playwright.config.ts`의 `webServer.env` 값을 직접 설정해 `node scripts/e2e/server.mjs`를 먼저 실행하고, 테스트 실행 시 `E2E_REUSE_SERVER=1`을 지정한다. CI에서는 이 변수를 무시한다.

## jsdom

`test/support/setup/integration-dom.ts`는 상대 경로 요청을 `http://localhost` 기준으로 변환한다. MSW 핸들러는 테스트가 끝날 때 초기화된다. SWR이 요청 오류를 처리해도 미처리 요청은 `afterEach`에서 실패로 드러난다. [TestSWR](../../test/support/browser.tsx)는 렌더 트리마다 별도 캐시를 제공해 같은 키의 이전 응답이나 진행 중인 요청이 다음 테스트에 섞이는 일을 막는다.

`test/support/setup/jsdom-polyfill.ts`는 렌더링을 정리하고 Radix와 파일 입력에 필요한 Pointer Capture, `scrollIntoView`, `ResizeObserver`, `DataTransfer` 등을 보완한다. 전역 객체를 변경하므로 브라우저 환경에서만 초기화한다.

## Factory와 지원 자산

`test/support/factories/`는 도메인별로 유효한 기본 입력을 제공한다. 스키마 변경 뒤 여러 테스트에서 같은 필수 필드 오류가 나면 해당 factory의 기본값을 확인한다.

## Actions 슬림화에서 제거한 중복

bcrypt·JWT·Cloudinary·DB 호출이 서비스로 이동한 뒤에도 Action 테스트 21개 파일은 사라진 내부 호출을 직접 mock하고 있었다. 서비스 통합 테스트와 Playwright가 해당 동작을 검증하므로 중복된 파일을 제거했다.
