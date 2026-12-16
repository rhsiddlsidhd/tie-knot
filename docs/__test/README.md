# Test Conventions

이 디렉터리는 프로젝트의 테스트를 **어떻게 설계하고 작성하는지** 정의한다.

테스트 실행 여부나 CI 통과 기준은 CI configuration에서 관리하며, 이 문서는 테스트 코드의 설계 원칙과 작성 방법을 정의하는 것을 목적으로 한다.

## Key Files

| File             | Test Type   | Tool                           | Purpose                                                  |
| ---------------- | ----------- | ------------------------------ | -------------------------------------------------------- |
| `unit.md`        | Unit        | Vitest                         | 제품 모듈을 직접 실행하고 collaborator를 격리해 검증     |
| `component.md`   | Component   | Vitest + Testing Library       | React runtime의 UI·Hook behavior와 interaction 검증      |
| `integration.md` | Integration | Vitest + mongodb-memory-server | Next.js 서버 코드와 실제 MongoDB 데이터 계층의 결합 검증 |
| `e2e.md`         | E2E         | Playwright Test                | 실제 browser·server·DB를 통과하는 핵심 사용자 목표 검증  |

## Test Pyramid

테스트는 가능한 한 아래 계층의 책임에 따라 작성한다.

```text
             E2E
        ─────────────
         Integration
      ─────────────────
          Component
    ─────────────────────
             Unit
  ─────────────────────────
```

하위 레이어일수록 빠르고 좁은 범위를 검증하며, 상위 레이어일수록 실제 시스템에 가까운 환경에서 더 넓은 behavior를 검증한다.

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

각 테스트 레이어는 자신의 책임을 넘어서 검증하지 않는다.

- Unit → 제품 모듈을 직접 실행하고 외부 collaborator를 격리한 behavior
- Component → React runtime에서 관찰하는 UI·Hook behavior
- Integration → 제품 서버·데이터 코드 ↔ 실제 Mongoose ↔ 격리된 MongoDB의 계약
- E2E → 실제 browser·app server·DB를 통과하는 핵심 사용자 목표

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

경계와 조합은 그 규칙을 소유한 가장 낮은 레이어에서 검증한다. 기한 조회처럼 규칙이 DB query에
있으면 Integration이 담당한다.

### 11. Test File Naming, Location, and Command

파일명, 위치, 실행 명령은 이 문서에서 공통으로 관리한다.

| Test Type   | File Name                                                           | Location               | Command                    |
| ----------- | ------------------------------------------------------------------- | ---------------------- | -------------------------- |
| Unit        | `<target>.unit.test.ts`                                             | 대상 코드 옆 `src/`    | `npm run test:unit`        |
| Component   | `<target>.component.test.ts` 또는 `<target>.component.test.tsx`     | UI 대상 코드 옆 `src/` | `npm run test:component`   |
| Integration | `<target>.integration.test.ts` 또는 `<target>.integration.test.tsx` | `test/integration/`    | `npm run test:integration` |
| E2E         | `<scenario>.spec.ts`                                                | `test/e2e/`            | `npm run test:e2e`         |

위 표는 일반 4-Scope의 기본 명령을 정의한다. 실제 외부 서비스·Production build처럼 명시적으로
분리한 opt-in contract와 smoke는 해당 개별 문서가 파일, config와 별도 명령을 정의하며 기본
명령과 CI gate에 포함하지 않는다. 실제 외부 API의 응답 형식은 [`contract.md`](contract.md)를 따른다.

Examples:

```text
calculate-price.unit.test.ts
LoginForm.component.test.tsx
order.integration.test.ts
checkout.spec.ts
```

Vitest의 정확한 수집 범위와 실행 환경은 [`vitest.config.ts`](../../vitest.config.ts),
공개 명령은 [`package.json`](../../package.json)에서 이 규칙과 일치하도록 관리한다.
Node에서 직접 실행되는 프로젝트 도구는 대상 옆 `tooling/`에
`<target>.unit.test.mjs`로 두며 `npm run test:unit`에서 함께 실행한다.
공용 setup, DB helper, factory는 `test/support/`에 두며 테스트 파일은 두지 않는다.
하나의 테스트 파일에는 하나의 Test Type만 둔다. 같은 사용자 시나리오라도 Integration,
Component, E2E의 관찰 대상은 각각의 파일에서 독립적으로 준비하고 검증한다.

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
| 버그 수정 | 원인이 있는 레이어에 재현 테스트를 먼저 작성하고, 실패를 확인한 뒤 수정한다                     |
| 요구 변경 | 기대값을 새 요구사항으로 먼저 바꾸고 구현한다                                                   |
| 리팩터링  | 기존 테스트를 변경 전후에 실행한다. 보호가 부족하면 현재 동작을 기록하는 테스트를 먼저 추가한다 |

## Choosing a Test Type

새로운 테스트를 작성할 때는 가장 좁은 범위의 테스트 레이어를 우선 선택한다.

```text
React rendering, 실제 DB와 network 없이 하나의 제품 모듈을 직접 검증하는가?
        ↓ Yes
       Unit

React runtime과 jsdom이 필요한 UI·Hook behavior인가?
        ↓ Yes
    Component

제품 서버·데이터 코드가 실제 Mongoose와 격리된 MongoDB를 통과하며 경계의 계약을 검증하는가?
        ↓ Yes
   Integration

실제 browser·app server·DB를 통과해야 하는 핵심 사용자 목표인가?
        ↓ Yes
      E2E
```

MongoDB를 실제로 사용한다는 사실만으로는 Integration이 되지 않는다. React 렌더링과
사용자 관찰 결과는 Component, 실제 URL·네트워크·브라우저 흐름은 E2E로 분류한다.

상위 레이어 테스트로 하위 레이어의 모든 behavior를 반복해서 검증하지 않는다.
