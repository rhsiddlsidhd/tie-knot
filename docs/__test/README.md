# Test Conventions

이 디렉터리는 프로젝트의 테스트를 **어떻게 설계하고 작성하는지** 정의한다.

테스트 실행 여부나 CI 통과 기준은 CI configuration에서 관리하며, 이 문서는 테스트 코드의 설계 원칙과 작성 방법을 정의하는 것을 목적으로 한다.

## Key Files

| File             | Layer               | Tool                                    | Purpose                                                       |
| ---------------- | ------------------- | --------------------------------------- | ------------------------------------------------------------- |
| `unit.md`        | Unit                | Vitest                                  | 제품 모듈을 직접 실행하고 collaborator를 격리해 검증          |
| `component.md`   | Unit (jsdom)        | Vitest + Testing Library                | Unit 중 React runtime이 필요한 UI·Hook behavior 검증          |
| `integration.md` | Integration         | Vitest + mongodb-memory-server 또는 MSW | 서버 코드와 실제 MongoDB, 또는 브라우저 data flow의 연결 검증 |
| `e2e.md`         | E2E                 | Playwright Test                         | 실제 browser·server·DB를 통과하는 핵심 사용자 목표 검증       |
| `contract.md`    | 계층 밖의 정기 검사 | Vitest                                  | 실제 외부 API의 현재 응답 형식 검증                           |
| `smoke.md`       | 계층 밖의 정기 검사 | Vitest                                  | 배포된 운영 앱의 핵심 화면·조회 API 응답 확인                 |

## Test Layers

테스트 계층은 **Unit, Integration, E2E** 세 개다. 이 구분은 이 프로젝트가 정한 기준이다. UI 컴포넌트
테스트를 별도 계층으로 두는 자료도 있으므로 외부 문서의 용어와 그대로 대응시키지 않는다.

| Layer       | 진짜로 실행하는 것                                                   | 대체하는 경계                                                   |
| ----------- | -------------------------------------------------------------------- | --------------------------------------------------------------- |
| Unit        | 하나의 공개 behavior를 소유한 함수, Action, Hook 또는 UI 진입점      | Service, Action, Router, `fetch`, SWR, 외부 SDK                 |
| Integration | 서버·데이터 코드 + 실제 MongoDB, 또는 Hook·Component → SWR → fetcher | 외부 서비스. 브라우저 data flow에서는 앱 API의 HTTP 응답도 포함 |
| E2E         | 실제 browser + Next.js server + MongoDB                              | 외부 서비스                                                     |

기본값은 Unit이다. 하위 컴포넌트를 함께 렌더링하거나 여러 내부 모듈이 참여해도 하나의 공개 behavior를
검증하면 Unit이다. Integration은 위 표의 두 연결 중 하나가 검증 대상일 때만 선택한다.

`component`는 계층이 아니라 **Unit 계층의 jsdom 실행 환경 이름**이다. 파일 접미사와 명령에 이 이름을
쓰는 이유는 Node Unit과 환경이 다르기 때문이다.

하위 계층일수록 빠르고 좁은 범위를, 상위 계층일수록 실제 시스템에 가까운 환경에서 더 넓은 behavior를
검증한다.

## Test Doubles

진짜 대신 쓰는 것을 통틀어 **대역(test double)**이라고 한다. 문서와 주석에서는 역할에 맞는 이름을 쓴다.

| 대역 | 역할                                                      | 이 프로젝트의 예                                    |
| ---- | --------------------------------------------------------- | --------------------------------------------------- |
| stub | 준비한 응답을 돌려준다                                    | `vi.fn().mockResolvedValue(...)`, MSW handler       |
| spy  | 호출을 기록하고 테스트가 나중에 확인한다                  | `vi.fn()` + `expect(...).toHaveBeenCalledWith(...)` |
| mock | 받을 호출의 기대를 미리 정하고 그대로 호출됐는지 검증한다 | 사용하지 않는다                                     |
| fake | 간단하지만 실제로 동작하는 구현이다                       | E2E의 local fake server                             |

- Vitest의 `vi.mock`과 `vi.fn`은 도구 이름이다. 이 도구로 만든 대역은 대부분 stub이나 spy다.
- 결과를 관찰할 수 있으면 stub으로 응답을 준비하고 결과를 검증한다. 호출 자체가 공개 계약일 때만 spy로
  호출 인자와 시점을 확인한다.
- **대역의 종류와 유무는 계층을 결정하지 않는다.** 무엇을 진짜로 실행하고 무엇을 검증하는지로 나눈다.
- 대역은 앱이 준비된 응답을 처리하는지만 증명한다. 외부 서비스의 현재 응답은
  [`contract.md`](contract.md)가 확인한다.

## Common Conventions

### 1. Behavior over Implementation

구현 방법이 아니라 외부에서 관찰할 수 있는 behavior를 검증한다.

### 2. One Test, One Responsibility

하나의 테스트는 하나의 독립적인 behavior 또는 business rule을 검증한다.

### 3. Test Isolation

각 테스트는 다른 테스트의 실행 결과나 순서에 의존하지 않는다.

### 4. Deterministic Tests

동일한 조건에서 반복 실행해도 동일한 결과를 만들어야 한다.

시간, 랜덤 값, 외부 시스템 등 비결정적인 요소는 테스트 목적에 맞게 통제한다.

### 5. Explicit Test Boundaries

각 테스트 계층은 자신의 책임을 넘어서 검증하지 않는다. 경계는 [Test Layers](#test-layers)를 따른다.

### 6. Arrange → Act → Assert

테스트는 기본적으로 다음 구조를 따른다.

```text
Arrange
  ↓
Act
  ↓
Assert
```

### 7. Readability over Cleverness

테스트 코드는 짧고 영리한 코드보다 의도가 명확한 코드를 우선한다.

### 8. Test Names Describe Behavior

테스트 이름은 구현이 아니라 검증하는 behavior를 설명한다.

```ts
it("유효한 이메일이면 사용자를 생성한다");
it("존재하지 않는 사용자를 조회하면 404를 반환한다");
```

### 9. Expected Values Come from Requirements

정책 수치의 기대값과 경계 입력은 앱 상수를 import하지 않고 요구사항의 값을 직접 적는다. 앱 상수로
기대값을 계산하면 상수가 잘못 바뀌어도 테스트가 따라가며 통과한다.

```ts
expect(isValidPageLimit(50)).toBe(true);
expect(isValidPageLimit(51)).toBe(false);
```

정책이 의도적으로 바뀌었을 때만 기대값을 함께 바꾼다. 카테고리·상태 같은 식별자와, 검증 대상이
아닌 Arrange의 데이터 양에는 앱 상수를 사용할 수 있다.

### 10. Tests Must Detect the Error

테스트는 걱정하는 오류가 생겼을 때 실패해야 한다. 커버리지 수치로 이를 대신하지 않는다.

- 금액·수량·기한처럼 경계가 있는 규칙은 경계 직전, 정각, 직후를 검증한다. 멀리 떨어진 두 값만
  쓰면 경계가 잘못 옮겨져도 통과한다.
- 여러 조건이 모두 필요한 규칙은 모두 만족하는 사례 하나와, 조건을 하나씩만 어긴 사례를 둔다. 조건
  사이에 별도 규칙이 있으면 그 조합을 추가한다.
- 중요한 정책은 제품 코드를 일부러 틀리게 바꿔 테스트가 실패하는지 확인하고 원복한다.

경계와 조합은 그 규칙을 소유한 가장 낮은 계층에서 검증한다. 기한 조회처럼 규칙이 DB query에
있으면 Integration이 담당한다.

### 11. Test File Naming, Location, and Command

파일명, 위치, 실행 명령은 이 문서에서 공통으로 관리한다.

| Layer                            | File Name                            | Location               | Command                    |
| -------------------------------- | ------------------------------------ | ---------------------- | -------------------------- |
| Unit                             | `<target>.unit.test.ts`              | 대상 코드 옆 `src/`    | `npm run test:unit`        |
| Unit (jsdom)                     | `<target>.component.test.{ts,tsx}`   | UI 대상 코드 옆 `src/` | `npm run test:component`   |
| Integration (MongoDB)            | `<target>.integration.test.{ts,tsx}` | `test/integration/`    | `npm run test:integration` |
| Integration (브라우저 data flow) | `<target>.integration.test.{ts,tsx}` | UI 대상 코드 옆 `src/` | `npm run test:integration` |
| E2E                              | `<scenario>.spec.ts`                 | `test/e2e/`            | `npm run test:e2e`         |

위 표는 세 계층의 기본 명령을 정의한다. 실제 외부 서비스·Production build처럼 명시적으로
분리한 opt-in contract와 smoke는 해당 개별 문서가 파일, config와 별도 명령을 정의하며 기본
명령과 CI gate에 포함하지 않는다. 실제 외부 API의 응답 형식은 [`contract.md`](contract.md)를 따른다.

Examples:

```text
calculate-price.unit.test.ts
LoginForm.component.test.tsx
useAuth.integration.test.tsx
order.integration.test.ts
checkout.spec.ts
```

Vitest의 정확한 수집 범위와 실행 환경은 [`vitest.config.ts`](../../vitest.config.ts),
공개 명령은 [`package.json`](../../package.json)에서 이 규칙과 일치하도록 관리한다.
Node에서 직접 실행되는 프로젝트 도구는 대상 옆 `tooling/`에
`<target>.unit.test.mjs`로 두며 `npm run test:unit`에서 함께 실행한다.
공용 setup, DB helper, factory는 `test/support/`에 두며 테스트 파일은 두지 않는다.
하나의 테스트 파일에는 하나의 계층만 둔다. 같은 사용자 시나리오라도 Unit, Integration, E2E의 관찰
대상은 각각의 파일에서 독립적으로 준비하고 검증한다.

## Test-first Workflow

1. 새 동작은 테스트를 먼저 작성하고 한 번에 한 동작씩 구현한다.
2. 구현 전에 테스트가 **예상한 이유로** 실패하는지 실패 메시지를 읽어 확인한다. 기대값과 실제값의
   차이로 실패해야 한다. 모듈 없음, 오타, 환경 오류로 실패했다면 실행 가능한 상태로 만든 뒤 다시
   확인한다.
3. 통과시키는 만큼 구현하고, 통과 상태에서 구조를 정리한다.

TDD gate는 테스트가 실패했다는 사실만 확인하고 실패 원인은 판정하지 않는다. 원인 확인은 작성자의
책임이다.

| 변경      | 테스트                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------- |
| 버그 수정 | 원인이 있는 계층에 재현 테스트를 먼저 작성하고, 실패를 확인한 뒤 수정한다                       |
| 요구 변경 | 기대값을 새 요구사항으로 먼저 바꾸고 구현한다                                                   |
| 리팩터링  | 기존 테스트를 변경 전후에 실행한다. 보호가 부족하면 현재 동작을 기록하는 테스트를 먼저 추가한다 |

## Choosing a Layer

가장 좁은 범위의 계층을 우선 선택한다.

```text
실제 browser·app server·DB를 통과해야 하는 핵심 사용자 목표인가?
        ↓ Yes: E2E
        ↓ No
서버·데이터 코드와 실제 MongoDB 사이의 계약을 검증하는가?
        ↓ Yes: Integration (test/integration/)
        ↓ No
Hook·Component → SWR → fetcher 연결 자체를, HTTP 응답만 대체해 검증하는가?
        ↓ Yes: Integration (대상 코드 옆)
        ↓ No
Unit. React runtime이 필요하면 component, 아니면 unit 접미사를 쓴다.
```

판정이 헷갈리는 경우는 다음과 같이 정한다.

| 사례                                                           | 계층 | 이유                                        |
| -------------------------------------------------------------- | ---- | ------------------------------------------- |
| 서버 adapter가 `fetch`를 stub하고 요청 구성과 응답 처리를 검증 | Unit | adapter 하나의 behavior다                   |
| `fetcher` 함수만 직접 호출                                     | Unit | SWR·Hook과의 연결이 없다                    |
| `swr`이나 custom Hook을 대체하고 화면을 렌더링                 | Unit | 연결의 한쪽을 대체해 연결을 증명하지 않는다 |
| Server Action을 대체하고 form 입력부터 화면 상태까지 검증      | Unit | 하나의 UI 진입점이 소유한 behavior다        |

MongoDB를 실제로 사용한다는 사실만으로 Integration이 되지 않는다. 실제 URL·네트워크·브라우저 흐름은
E2E로 분류한다.

상위 계층 테스트로 하위 계층의 모든 behavior를 반복해서 검증하지 않는다.
